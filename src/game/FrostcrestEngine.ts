import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FrostcrestAudio } from './audio';
import { LanguageCode, getFrostcrestStrings } from './i18n';
import {
  GameState,
  MODE_MAPS,
  MOD_CATALOG,
  MissionProgress,
  ModeId,
  ModeMapSpec,
  PAINT_CATALOG,
  PersistentSave,
  PlowHudSnapshot,
  UPGRADE_SPECS,
  UpgradeKey,
  VEHICLE_CATALOG,
  VehicleId,
  VehicleSpec,
  getUpgradeCost,
  loadSave,
  writeSave,
} from './types';
import { BuiltRig, buildVehicleModel } from './vehicleModels';

export interface TouchInputState {
  steer: number;
  throttle: number;
  reverse: number;
  drift: boolean;
  nitro: boolean;
}

interface SurfaceCell {
  x: number;
  z: number;
  amount: number;
  maxAmount: number;
  rotY: number;
  scaleJit: number;
  seedOffset: number;
}

interface CollectibleMound {
  x: number;
  z: number;
  amount: number; // 0 .. 1
  radius: number;
  rotY: number;
}

interface ObstacleBox {
  type: 'box' | 'circle';
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  radius: number;
}

interface SprayParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const GRID_RES = 36;
const ARENA_HALF = 36;
const CELL_SIZE = (ARENA_HALF * 2) / GRID_RES;
const MAX_PARTICLES = 180;
const RIG_WORLD_SCALE = 1.28;

// Pre-allocated math helpers (zero per-frame GC allocations)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Generates an organic sculpted mound geometry so snow/mud/sand/dust piles
 * look natural rather than boxy grid cubes.
 */
function createOrganicPileGeometry(baseRadius: number, height: number, radialSegs = 10): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(baseRadius, radialSegs, 6, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ripple = 1 + 0.14 * Math.sin(x * 3.1 + z * 2.7);
    pos.setXYZ(i, x * ripple, (y / baseRadius) * height * (0.9 + 0.15 * Math.cos(x * 4)), z * ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural asphalt road texture with aggregate grain & subtle center line.
 */
function createRoadCanvasTexture(roadHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = roadHex;
  ctx.fillRect(0, 0, 256, 256);

  // Fine asphalt gravel speckle
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    const lum = (i % 2 === 0) ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.09)';
    ctx.fillStyle = lum;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Procedural organic ground variation texture.
 */
function createTerrainCanvasTexture(baseHex: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.globalAlpha = 0.14;
  ctx.fillStyle = accentHex;
  for (let i = 0; i < 42; i++) {
    const x = (i * 61) % 256;
    const y = (i * 97) % 256;
    const r = 14 + (i % 24);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = maxAniso;
  return tex;
}

export class FrostcrestEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private audio = new FrostcrestAudio();
  private isSoftwareGl: boolean;

  private save: PersistentSave;
  private gameState: GameState = 'title';
  private returnStateFromGarage: GameState = 'title';
  private previewVehicleId: VehicleId | null = null;

  private onHudUpdate: (hud: PlowHudSnapshot) => void;
  private onContextLost: (lost: boolean) => void;

  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsedTime = 0;
  private hudEmitAccum = 0;
  private resizeObs: ResizeObserver;

  // Lighting & Environment
  private dirLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private worldGroup = new THREE.Group();
  private groundMesh!: THREE.Mesh;
  private surfaceMesh!: THREE.InstancedMesh;
  private moundMesh!: THREE.InstancedMesh;
  private particleMesh!: THREE.InstancedMesh;
  private envTexture: THREE.Texture | null = null;
  private roadTex: THREE.CanvasTexture | null = null;
  private groundTex: THREE.CanvasTexture | null = null;

  // World Collision Obstacles
  private obstacles: ObstacleBox[] = [];

  // Player Rig
  private rigHolder = new THREE.Group();
  private activeRig: BuiltRig | null = null;
  private posX = 0;
  private posZ = 10;
  private heading = 0;
  private velX = 0;
  private velZ = 0;
  private driftYawOffset = 0;
  private currentSteer = 0;
  private rigPitch = 0;
  private rigRoll = 0;
  private bladeAnimOffset = 0;

  // Inputs
  private keysDown = new Set<string>();
  private keyInput: TouchInputState = { steer: 0, throttle: 0, reverse: 0, drift: false, nitro: false };
  private touchInput: TouchInputState = { steer: 0, throttle: 0, reverse: 0, drift: false, nitro: false };

  // Gameplay State
  private cells: SurfaceCell[] = [];
  private mounds: CollectibleMound[] = [];
  private activeCellCount = 0;
  private clearedCells = 0;
  private moundsClearedCount = 0;
  private runCoins = 0;
  private driftCoinsEarned = 0;
  private combo = 1;
  private comboTimer = 0;
  private isDrifting = false;
  private nitroCharge = 100;
  private nitroActive = false;
  private beaconActive = true;
  private timeRemaining = 95;
  private stormWave = 1;
  private activeMissions: MissionProgress[] = [];
  private particlePool: SprayParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 0.55,
  }));
  private particleCursor = 0;
  private lastParticleCount = 0;
  private tireSprayAccum = 0;

  private bannerText: string | null = null;
  private bannerTone: 'gold' | 'cyan' | 'emerald' | 'rose' = 'gold';
  private bannerTimer = 0;

  // Camera smooth state
  private camPos = new THREE.Vector3(17, 21, 27);
  private camTarget = new THREE.Vector3(0, 0, 10);

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: PlowHudSnapshot) => void,
    onContextLost: (lost: boolean) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextLost = onContextLost;
    this.save = loadSave();
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();
    const w = Math.max(320, container.clientWidth);
    const h = Math.max(240, container.clientHeight);

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.5, 220);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'block w-full h-full';

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.container.appendChild(this.renderer.domElement);

    // Studio Environment Reflection for metallic vehicles & water/ice
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    this.setupLighting();
    this.scene.add(this.worldGroup);
    this.rigHolder.rotation.order = 'YXZ';
    this.scene.add(this.rigHolder);

    this.buildSurfaceInstancedMeshes();
    this.rebuildWorldForMode(this.getModeSpec());
    this.rebuildPlayerRig();
    this.resetMissions();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.audio.setMuted(this.save.muted);
    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(this.container);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.emitHud();
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.onContextLost(false);
  };

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight('#cde8ff', '#475569', 0.72);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight('#fff5e0', 1.45);
    this.dirLight.position.set(24, 38, 18);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    const d = 44;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 110;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.45);
    rimLight.position.set(-28, 18, -24);
    this.scene.add(rimLight);
  }

  private buildSurfaceInstancedMeshes() {
    // Organic domed snow/mud/sand/dust piles
    const pileGeo = createOrganicPileGeometry(CELL_SIZE * 0.66, 0.52, 9);
    const pileMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.76,
      metalness: 0.05,
    });
    this.surfaceMesh = new THREE.InstancedMesh(pileGeo, pileMat, GRID_RES * GRID_RES);
    this.surfaceMesh.frustumCulled = false;
    this.surfaceMesh.receiveShadow = true;
    this.scene.add(this.surfaceMesh);

    // Large collectible deep mounds (snowbanks, dust heaps, mud drifts)
    const moundGeo = createOrganicPileGeometry(1.45, 1.38, 14);
    const moundMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.64,
      metalness: 0.08,
    });
    this.moundMesh = new THREE.InstancedMesh(moundGeo, moundMat, 24);
    this.moundMesh.frustumCulled = false;
    this.moundMesh.castShadow = true;
    this.moundMesh.receiveShadow = true;
    this.scene.add(this.moundMesh);

    const partGeo = new THREE.DodecahedronGeometry(0.22, 0);
    const partMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.5,
      metalness: 0.1,
    });
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
    this.particleMesh.count = 0;
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);
  }

  private disposeGroup(grp: THREE.Group) {
    grp.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
    grp.clear();
  }

  private rebuildWorldForMode(mode: ModeMapSpec) {
    this.disposeGroup(this.worldGroup);
    this.roadTex?.dispose();
    this.groundTex?.dispose();
    this.obstacles = [];

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.roadTex = createRoadCanvasTexture(mode.roadHex, maxAniso);
    this.groundTex = createTerrainCanvasTexture(mode.baseGroundHex, mode.surfaceDeepHex, maxAniso);

    this.scene.background = new THREE.Color(mode.skyHex);
    this.scene.fog = new THREE.FogExp2(mode.fogHex, 0.0085);

    this.hemiLight.color.set(mode.skyHex);
    this.hemiLight.groundColor.set(mode.baseGroundHex);

    // Wide surrounding natural terrain (no floating void edges)
    const terrainGeo = new THREE.PlaneGeometry(280, 280);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: this.groundTex,
      roughness: mode.id === 'water' || mode.id === 'ice' ? 0.36 : 0.9,
      metalness: mode.id === 'water' ? 0.22 : 0.04,
    });
    this.groundMesh = new THREE.Mesh(terrainGeo, terrainMat);
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.y = -0.04;
    this.groundMesh.receiveShadow = true;
    this.worldGroup.add(this.groundMesh);

    // Paved asphalt cross-roads, Frostcrest plaza & dashed lane markings
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTex,
      roughness: mode.id === 'water' ? 0.35 : 0.82,
      metalness: mode.id === 'water' ? 0.25 : 0.06,
    });
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(24, 0.04, 24), roadMat);
    plaza.position.set(0, 0, 0);
    plaza.receiveShadow = true;
    this.worldGroup.add(plaza);

    const roadNS = new THREE.Mesh(new THREE.BoxGeometry(14, 0.036, 76), roadMat);
    roadNS.position.set(0, 0, 0);
    roadNS.receiveShadow = true;
    this.worldGroup.add(roadNS);

    const roadEW = new THREE.Mesh(new THREE.BoxGeometry(76, 0.036, 14), roadMat);
    roadEW.position.set(0, 0, 0);
    roadEW.receiveShadow = true;
    this.worldGroup.add(roadEW);

    for (const zSide of [-28, 28]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(64, 0.032, 9.5), roadMat);
      strip.position.set(0, 0, zSide);
      strip.receiveShadow = true;
      this.worldGroup.add(strip);
    }
    for (const xSide of [-28, 28]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.032, 64), roadMat);
      strip.position.set(xSide, 0, 0);
      strip.receiveShadow = true;
      this.worldGroup.add(strip);
    }

    // Road lane dashes (polygonOffset prevents z-fighting)
    const stripeMat = new THREE.MeshStandardMaterial({
      color: mode.id === 'snow' || mode.id === 'ice' ? '#fbbf24' : '#e2e8f0',
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    for (let z = -34; z <= 34; z += 5) {
      if (Math.abs(z) < 12) continue;
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 2.2), stripeMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(0, 0.025, z);
      this.worldGroup.add(d);
    }
    for (let x = -34; x <= 34; x += 5) {
      if (Math.abs(x) < 12) continue;
      const d = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.32), stripeMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(x, 0.025, 0);
      this.worldGroup.add(d);
    }

    // Solid Cozy Village Cabins & Service Outposts (with real AABB colliders!)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#7c5c42', roughness: 0.85 });
    const trimStoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
    const roofColor = mode.id === 'snow' || mode.id === 'ice' ? '#f8fafc' : mode.id === 'sand' ? '#d97706' : '#334155';
    const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 });
    const windowMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#fbbf24',
      emissiveIntensity: 1.15,
    });

    const cabinSpots = [
      [-17.5, -17.5],
      [17.5, -17.5],
      [-17.5, 17.5],
      [17.5, 17.5],
    ];
    for (const [cx, cz] of cabinSpots) {
      const cabin = new THREE.Group();
      cabin.position.set(cx, 0, cz);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.45, 5.3), trimStoneMat);
      plinth.position.y = 0.22;
      plinth.receiveShadow = true;
      cabin.add(plinth);

      const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 4.8), wallMat);
      base.position.y = 1.85;
      base.castShadow = true;
      base.receiveShadow = true;
      cabin.add(base);

      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.75), trimStoneMat);
      chimney.position.set(1.6, 4.3, -0.9);
      chimney.castShadow = true;
      cabin.add(chimney);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2.4, 4), roofMat);
      roof.position.y = 4.6;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      cabin.add(roof);

      for (const sideZ of [-2.42, 2.42]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.14), windowMat);
        win.position.set(0, 1.9, sideZ);
        cabin.add(win);
      }

      this.worldGroup.add(cabin);
      this.obstacles.push({
        type: 'box',
        x: cx,
        z: cz,
        halfW: 3.15,
        halfD: 2.75,
        radius: 3.4,
      });
    }

    // Concrete Road Barriers & Wooden Bollards near plaza corners (solid obstacles)
    const barrierMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 });
    const hazardStripMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5 });
    const barrierSpots: [number, number, number][] = [
      [-11.8, -11.8, 0.78],
      [11.8, -11.8, -0.78],
      [-11.8, 11.8, -0.78],
      [11.8, 11.8, 0.78],
      [-12.5, -22.5, 0],
      [12.5, 22.5, 0],
      [-22.5, 12.5, Math.PI / 2],
      [22.5, -12.5, Math.PI / 2],
    ];
    for (const [bx, bz, rot] of barrierSpots) {
      const barrier = new THREE.Group();
      barrier.position.set(bx, 0, bz);
      barrier.rotation.y = rot;
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.7), barrierMat);
      block.position.y = 0.42;
      block.castShadow = true;
      block.receiveShadow = true;
      barrier.add(block);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.74), hazardStripMat);
      top.position.y = 0.82;
      barrier.add(top);
      this.worldGroup.add(barrier);

      this.obstacles.push({
        type: 'circle',
        x: bx,
        z: bz,
        halfW: 1.1,
        halfD: 1.1,
        radius: 1.15,
      });
    }

    // Streetlight poles along main avenues (with solid collision bases)
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.75 });
    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fbbf24',
      emissiveIntensity: 1.5,
    });
    const lampCoords: [number, number][] = [
      [-8.2, -20],
      [8.2, -20],
      [-8.2, 20],
      [8.2, 20],
      [-20, -8.2],
      [20, -8.2],
      [-20, 8.2],
      [20, 8.2],
    ];
    for (const [lx, lz] of lampCoords) {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 4.4, 8), poleMat);
      pole.position.y = 2.2;
      pole.castShadow = true;
      lamp.add(pole);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.32), lampGlowMat);
      bulb.position.set(lx > 0 ? -0.25 : 0.25, 4.35, 0);
      lamp.add(bulb);
      this.worldGroup.add(lamp);
      this.obstacles.push({ type: 'circle', x: lx, z: lz, halfW: 0.35, halfD: 0.35, radius: 0.4 });
    }

    // Natural Outer Perimeter (Pines / Boulders / Mountains) with physical barrier radius
    const propColor = mode.id === 'sand' || mode.id === 'dust' ? '#b45309' : mode.id === 'mud' ? '#3f6212' : '#1e4620';
    const propMat = new THREE.MeshStandardMaterial({ color: propColor, roughness: 0.88 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 });
    const mountainMat = new THREE.MeshStandardMaterial({
      color: mode.id === 'snow' || mode.id === 'ice' ? '#cbd5e1' : mode.surfaceDeepHex,
      roughness: 0.9,
    });

    for (let i = 0; i < 40; i++) {
      const ang = (i / 40) * Math.PI * 2;
      const dist = 41 + (i % 4) * 5.2;
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;
      const scale = 0.85 + ((i * 19) % 10) * 0.04;

      if (mode.id === 'sand' || mode.id === 'dust') {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1 * scale, 0), mountainMat);
        rock.position.set(px, 1.0 * scale, pz);
        rock.castShadow = true;
        this.worldGroup.add(rock);
      } else {
        const tree = new THREE.Group();
        tree.position.set(px, 0, pz);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.36 * scale, 1.6 * scale, 8), trunkMat);
        trunk.position.y = 0.8 * scale;
        tree.add(trunk);
        const crown = new THREE.Mesh(new THREE.ConeGeometry(1.7 * scale, 4.2 * scale, 7), propMat);
        crown.position.y = 3.2 * scale;
        crown.castShadow = true;
        tree.add(crown);
        this.worldGroup.add(tree);
      }
    }

    // Distant Horizon Ridge Peaks
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(14 + (i % 3) * 5, 22 + (i % 4) * 6, 6), mountainMat);
      mtn.position.set(Math.cos(ang) * 88, 10, Math.sin(ang) * 88);
      this.worldGroup.add(mtn);
    }

    this.populateSurfacePiles(mode);
  }

  private isRoadOrPlaza(x: number, z: number): boolean {
    const inPlaza = Math.abs(x) < 11.4 && Math.abs(z) < 11.4;
    const onNS = Math.abs(x) < 6.8 && Math.abs(z) < 34.5;
    const onEW = Math.abs(z) < 6.8 && Math.abs(x) < 34.5;
    const onRingZ = Math.abs(Math.abs(z) - 28) < 4.5 && Math.abs(x) < 31.5;
    const onRingX = Math.abs(Math.abs(x) - 28) < 4.5 && Math.abs(z) < 31.5;
    return inPlaza || onNS || onEW || onRingZ || onRingX;
  }

  private isInsideObstacle(x: number, z: number, pad = 1.1): boolean {
    for (const obs of this.obstacles) {
      if (obs.type === 'box') {
        if (Math.abs(x - obs.x) < obs.halfW + pad && Math.abs(z - obs.z) < obs.halfD + pad) {
          return true;
        }
      } else {
        if (Math.hypot(x - obs.x, z - obs.z) < obs.radius + pad) {
          return true;
        }
      }
    }
    return false;
  }

  private populateSurfacePiles(mode: ModeMapSpec) {
    this.cells = [];
    this.mounds = [];
    this.activeCellCount = 0;
    this.clearedCells = 0;

    for (let gx = 0; gx < GRID_RES; gx++) {
      for (let gz = 0; gz < GRID_RES; gz++) {
        const wx = -ARENA_HALF + (gx + 0.5) * CELL_SIZE;
        const wz = -ARENA_HALF + (gz + 0.5) * CELL_SIZE;
        if (!this.isRoadOrPlaza(wx, wz)) continue;
        if (this.isInsideObstacle(wx, wz, 0.9)) continue;
        if (Math.hypot(wx - 0, wz - 10) < 3.4) continue;

        const waveDepth = (0.72 + Math.random() * 0.52) * mode.thicknessMult * (1 + (this.stormWave - 1) * 0.14);
        this.cells.push({
          x: wx,
          z: wz,
          amount: waveDepth,
          maxAmount: waveDepth,
          rotY: Math.random() * Math.PI * 2,
          scaleJit: 0.9 + Math.random() * 0.25,
          seedOffset: Math.random(),
        });
        this.activeCellCount += 1;
      }
    }

    // Spawn 16 collectible deep snow / dust / mud mounds across roads & town corners
    const moundSpots: [number, number][] = [
      [-5.2, -5.2], [5.2, -5.2], [-5.2, 4.0], [5.2, 4.0],
      [0, -24], [0, 24], [-24, 0], [24, 0],
      [-28, -28], [28, -28], [-28, 28], [28, 28],
      [-15, 28], [15, -28], [28, 15], [-28, -15],
    ];
    for (const [mx, mz] of moundSpots) {
      if (this.isInsideObstacle(mx, mz, 1.3)) continue;
      this.mounds.push({
        x: mx,
        z: mz,
        amount: 1.0,
        radius: 1.65,
        rotY: Math.random() * Math.PI * 2,
      });
    }

    this.syncSurfaceInstances();
    this.syncMoundInstances();
  }

  private syncSurfaceInstances() {
    const mode = this.getModeSpec();
    this.surfaceMesh.count = this.cells.length;
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      if (c.amount <= 0.03) {
        _dummy.position.set(c.x, -8, c.z);
        _dummy.scale.set(0.001, 0.001, 0.001);
        _dummy.updateMatrix();
        this.surfaceMesh.setMatrixAt(i, _dummy.matrix);
      } else {
        const h = Math.max(0.16, c.amount * 0.92);
        const xz = c.scaleJit * (0.72 + Math.min(0.45, c.amount * 0.35));
        _dummy.position.set(c.x, 0.01, c.z);
        _dummy.scale.set(xz, h, xz);
        _dummy.rotation.set(0, c.rotY, 0);
        _dummy.updateMatrix();
        this.surfaceMesh.setMatrixAt(i, _dummy.matrix);

        _color.set(c.seedOffset > 0.44 ? mode.surfaceHex : mode.surfaceDeepHex);
        this.surfaceMesh.setColorAt(i, _color);
      }
    }
    this.surfaceMesh.instanceMatrix.needsUpdate = true;
    if (this.surfaceMesh.instanceColor) {
      this.surfaceMesh.instanceColor.needsUpdate = true;
    }
  }

  private syncMoundInstances() {
    const mode = this.getModeSpec();
    this.moundMesh.count = this.mounds.length;
    for (let i = 0; i < this.mounds.length; i++) {
      const m = this.mounds[i];
      if (m.amount <= 0.04) {
        _dummy.position.set(m.x, -8, m.z);
        _dummy.scale.set(0.001, 0.001, 0.001);
        _dummy.updateMatrix();
        this.moundMesh.setMatrixAt(i, _dummy.matrix);
      } else {
        const sc = 0.4 + m.amount * 0.8;
        _dummy.position.set(m.x, 0.01, m.z);
        _dummy.scale.set(sc, sc * 1.05, sc);
        _dummy.rotation.set(0, m.rotY, 0);
        _dummy.updateMatrix();
        this.moundMesh.setMatrixAt(i, _dummy.matrix);

        _color.set(i % 2 === 0 ? mode.surfaceHex : mode.surfaceDeepHex);
        this.moundMesh.setColorAt(i, _color);
      }
    }
    this.moundMesh.instanceMatrix.needsUpdate = true;
    if (this.moundMesh.instanceColor) {
      this.moundMesh.instanceColor.needsUpdate = true;
    }
  }

  private rebuildPlayerRig() {
    this.disposeGroup(this.rigHolder);
    const vId = this.previewVehicleId ?? this.save.selectedVehicle;
    const spec = VEHICLE_CATALOG.find((v) => v.id === vId) ?? VEHICLE_CATALOG[0];
    const paint = PAINT_CATALOG.find((p) => p.id === this.save.selectedPaint) ?? PAINT_CATALOG[0];
    const bladeBonus = 1 + ((this.save.upgrades.bladeWidth ?? 1) - 1) * 0.045;

    this.activeRig = buildVehicleModel(spec, paint, this.save.mods, bladeBonus);
    this.activeRig.group.scale.setScalar(RIG_WORLD_SCALE);
    this.rigHolder.add(this.activeRig.group);
    this.rigHolder.position.set(this.posX, 0, this.posZ);
    this.rigHolder.rotation.set(0, this.heading, 0);
  }

  private getModeSpec(): ModeMapSpec {
    return MODE_MAPS.find((m) => m.id === this.save.selectedMode) ?? MODE_MAPS[0];
  }

  private getSelectedVehicle(): VehicleSpec {
    return VEHICLE_CATALOG.find((v) => v.id === this.save.selectedVehicle) ?? VEHICLE_CATALOG[0];
  }

  private resetMissions() {
    const s = getFrostcrestStrings(this.save.language);
    this.activeMissions = [
      { id: 'clear', label: s.missionClearCells(180), progress: 0, target: 180, reward: 220, completed: false },
      { id: 'mounds', label: s.missionMounds(6), progress: 0, target: 6, reward: 280, completed: false },
      { id: 'drift', label: s.missionDriftCoins(180), progress: 0, target: 180, reward: 320, completed: false },
    ];
  }

  private handleResize() {
    const w = Math.max(320, this.container.clientWidth);
    const h = Math.max(240, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.gameState !== 'playing') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.keysDown.add(e.code);
    if (e.code === 'KeyH') this.triggerHornBeacon();
    if (e.code === 'Escape' || e.code === 'KeyP') this.pauseGame();
    this.syncKeys();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
    this.syncKeys();
  };

  private syncKeys() {
    const left = this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft');
    const right = this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight');
    const fwd = this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp');
    const rev = this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown');
    const drift = this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight');
    const nitro = this.keysDown.has('Space');
    this.keyInput = {
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      throttle: fwd ? 1 : 0,
      reverse: rev ? 1 : 0,
      drift,
      nitro,
    };
  }

  setTouchInput(input: Partial<TouchInputState>) {
    if (typeof input.steer === 'number') this.touchInput.steer = input.steer;
    if (typeof input.throttle === 'number') this.touchInput.throttle = input.throttle;
    if (typeof input.reverse === 'number') this.touchInput.reverse = input.reverse;
    if (typeof input.drift === 'boolean') this.touchInput.drift = input.drift;
    if (typeof input.nitro === 'boolean') this.touchInput.nitro = input.nitro;
  }

  setLanguage(lang: LanguageCode) {
    this.save.language = lang;
    writeSave(this.save);
    this.resetMissions();
    this.emitHud();
  }

  selectMode(modeId: ModeId) {
    this.save.selectedMode = modeId;
    writeSave(this.save);
    this.stormWave = 1;
    this.rebuildWorldForMode(this.getModeSpec());
    this.emitHud();
  }

  toggleMute() {
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    writeSave(this.save);
    this.emitHud();
  }

  triggerHornBeacon() {
    this.audio.unlock();
    this.beaconActive = !this.beaconActive;
    this.audio.playHorn();
    this.emitHud();
  }

  startShift() {
    this.audio.unlock();
    this.previewVehicleId = null;
    this.gameState = 'playing';
    this.posX = 0;
    this.posZ = 10;
    this.heading = 0;
    this.velX = 0;
    this.velZ = 0;
    this.driftYawOffset = 0;
    this.rigPitch = 0;
    this.rigRoll = 0;
    this.bladeAnimOffset = 0;
    this.runCoins = 0;
    this.driftCoinsEarned = 0;
    this.moundsClearedCount = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.nitroCharge = 100;
    this.nitroActive = false;
    const shiftBonusSec = ((this.save.upgrades.shiftDuration ?? 1) - 1) * 6;
    this.timeRemaining = 95 + shiftBonusSec;
    this.stormWave = 1;
    for (let i = 0; i < this.particlePool.length; i++) {
      this.particlePool[i].active = false;
    }
    this.particleMesh.count = 0;
    this.lastParticleCount = 0;
    this.bannerText = null;
    this.bannerTimer = 0;
    this.rebuildWorldForMode(this.getModeSpec());
    this.rebuildPlayerRig();
    this.resetMissions();
    this.emitHud();
  }

  pauseGame() {
    if (this.gameState !== 'playing') return;
    this.gameState = 'paused';
    this.audio.updateEngine(false, 0, false, false);
    this.emitHud();
  }

  resumeGame() {
    if (this.gameState !== 'paused') return;
    this.audio.unlock();
    this.gameState = 'playing';
    this.emitHud();
  }

  backToTitle() {
    this.previewVehicleId = null;
    this.gameState = 'title';
    this.audio.updateEngine(false, 0, false, false);
    this.rebuildPlayerRig();
    writeSave(this.save);
    this.emitHud();
  }

  openGarage(from: GameState) {
    this.returnStateFromGarage = from;
    this.gameState = 'garage';
    this.audio.updateEngine(false, 0, false, false);
    this.emitHud();
  }

  closeGarage() {
    this.previewVehicleId = null;
    this.rebuildPlayerRig();
    this.gameState = this.returnStateFromGarage === 'paused' ? 'paused' : 'title';
    this.emitHud();
  }

  setPreviewVehicle(id: VehicleId | null) {
    this.previewVehicleId = id;
    this.rebuildPlayerRig();
    this.emitHud();
  }

  buyOrSelectVehicle(id: VehicleId) {
    const spec = VEHICLE_CATALOG.find((v) => v.id === id);
    if (!spec) return;
    if (!this.save.unlockedVehicles.includes(id)) {
      if (this.save.coins < spec.price) return;
      this.save.coins -= spec.price;
      this.save.unlockedVehicles.push(id);
      this.audio.playCoin();
    }
    this.save.selectedVehicle = id;
    this.previewVehicleId = null;
    writeSave(this.save);
    this.rebuildPlayerRig();
    this.emitHud();
  }

  buyOrSelectPaint(id: string) {
    const p = PAINT_CATALOG.find((item) => item.id === id);
    if (!p) return;
    if (!this.save.unlockedPaints.includes(id)) {
      if (this.save.coins < p.price) return;
      this.save.coins -= p.price;
      this.save.unlockedPaints.push(id);
      this.audio.playCoin();
    }
    this.save.selectedPaint = id;
    writeSave(this.save);
    this.rebuildPlayerRig();
    this.emitHud();
  }

  buyUpgrade(key: UpgradeKey) {
    const spec = UPGRADE_SPECS.find((u) => u.key === key);
    if (!spec) return;
    const cur = this.save.upgrades[key] ?? 1;
    if (cur >= spec.maxLevel) return;
    const cost = getUpgradeCost(spec, cur);
    if (this.save.coins < cost) return;
    this.save.coins -= cost;
    this.save.upgrades[key] = cur + 1;
    this.audio.playCoin();
    writeSave(this.save);
    if (key === 'bladeWidth') {
      this.rebuildPlayerRig();
    }
    this.emitHud();
  }

  buyOrSelectMod(id: string) {
    const mod = MOD_CATALOG.find((m) => m.id === id);
    if (!mod) return;
    if (!this.save.unlockedMods.includes(id)) {
      if (this.save.coins < mod.price) return;
      this.save.coins -= mod.price;
      this.save.unlockedMods.push(id);
      this.audio.playCoin();
    }
    this.save.mods[mod.slot] = id;
    writeSave(this.save);
    this.rebuildPlayerRig();
    this.emitHud();
  }

  private showBanner(text: string, tone: 'gold' | 'cyan' | 'emerald' | 'rose', duration = 1.4) {
    this.bannerText = text;
    this.bannerTone = tone;
    this.bannerTimer = duration;
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.tick);
  }

  private afterDraw(cb: () => void) {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (now: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedTime += dt;

    if (this.gameState === 'playing') {
      this.updatePlaying(dt);
    } else if (this.gameState === 'garage') {
      this.rigHolder.position.set(0, 0, 0);
      this.rigHolder.rotation.set(0, this.elapsedTime * 0.55, 0);
      _vec3A.set(7.8, 4.6, 8.2);
      _vec3B.set(0, 0.95, 0);
      this.camera.position.lerp(_vec3A, 1 - Math.exp(-5 * dt));
      this.camTarget.lerp(_vec3B, 1 - Math.exp(-6 * dt));
      this.camera.lookAt(this.camTarget);
    } else {
      const ang = this.elapsedTime * 0.14;
      _vec3A.set(Math.sin(ang) * 24, 21, Math.cos(ang) * 24);
      _vec3B.set(0, 0.5, 4);
      this.camera.position.lerp(_vec3A, 1 - Math.exp(-3 * dt));
      this.camTarget.lerp(_vec3B, 1 - Math.exp(-4 * dt));
      this.camera.lookAt(this.camTarget);
      this.rigHolder.position.set(0, 0, 10);
      this.rigHolder.rotation.set(0, 0, 0);
    }

    if (this.activeRig) {
      const pulse = this.beaconActive ? 0.8 + Math.max(0, Math.sin(this.elapsedTime * 11)) * 1.9 : 0.15;
      this.activeRig.beaconMaterial.emissiveIntensity = pulse;
      if (this.activeRig.frontSpinner) {
        this.activeRig.frontSpinner.rotation.x -= dt * 12;
      }
    }

    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.06) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.frameId = requestAnimationFrame(this.tick);
      });
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private resolveObstacleCollisions(rigRadius: number) {
    for (const obs of this.obstacles) {
      if (obs.type === 'box') {
        const minX = obs.x - obs.halfW;
        const maxX = obs.x + obs.halfW;
        const minZ = obs.z - obs.halfD;
        const maxZ = obs.z + obs.halfD;
        const closestX = Math.max(minX, Math.min(this.posX, maxX));
        const closestZ = Math.max(minZ, Math.min(this.posZ, maxZ));
        const dx = this.posX - closestX;
        const dz = this.posZ - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < rigRadius * rigRadius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const nx = dx / dist;
            const nz = dz / dist;
            const push = rigRadius - dist;
            this.posX += nx * push;
            this.posZ += nz * push;
            const vn = this.velX * nx + this.velZ * nz;
            if (vn < 0) {
              this.velX -= nx * vn * 1.15;
              this.velZ -= nz * vn * 1.15;
            }
          } else {
            this.posZ += rigRadius;
          }
        }
      } else {
        const dx = this.posX - obs.x;
        const dz = this.posZ - obs.z;
        const minDist = rigRadius + obs.radius;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist && dist > 0.0001) {
          const nx = dx / dist;
          const nz = dz / dist;
          this.posX += nx * (minDist - dist);
          this.posZ += nz * (minDist - dist);
          const vn = this.velX * nx + this.velZ * nz;
          if (vn < 0) {
            this.velX -= nx * vn * 1.15;
            this.velZ -= nz * vn * 1.15;
          }
        }
      }
    }
  }

  private updatePlaying(dt: number) {
    const mode = this.getModeSpec();
    const spec = this.getSelectedVehicle();
    const u = this.save.upgrades;
    const s = getFrostcrestStrings(this.save.language);

    const steerIn = Math.max(-1, Math.min(1, this.keyInput.steer + this.touchInput.steer));
    const throttleIn = Math.max(this.keyInput.throttle, this.touchInput.throttle);
    const reverseIn = Math.max(this.keyInput.reverse, this.touchInput.reverse);
    const wantDrift = this.keyInput.drift || this.touchInput.drift;
    const wantNitro = (this.keyInput.nitro || this.touchInput.nitro) && this.nitroCharge > 2;

    if (wantNitro) {
      this.nitroActive = true;
      const drainRate = 24 / (1 + ((u.turboBoost ?? 1) - 1) * 0.12);
      this.nitroCharge = Math.max(0, this.nitroCharge - drainRate * dt);
    } else {
      this.nitroActive = false;
      const regen = 6 * (1 + ((u.turboRegen ?? 1) - 1) * 0.12);
      this.nitroCharge = Math.min(100, this.nitroCharge + regen * dt);
    }

    const aeroDragBonus = 1 + ((u.headlightBeam ?? 1) - 1) * 0.025;
    const powerMult = (1 + ((u.enginePower ?? 1) - 1) * 0.065) * aeroDragBonus;
    const topSpeed = spec.baseSpeed * powerMult * (this.nitroActive ? 1.48 : 1.0);
    const forwardSpeed = -(this.velX * Math.sin(this.heading) + this.velZ * Math.cos(this.heading));

    // Steering & Drift Kinematics (smoothly damped for 60 FPS feel)
    const gripMult = Math.min(1.0, mode.friction + ((u.tireGrip ?? 1) - 1) * 0.015);
    const steerAgility = 1 + ((u.steeringResponse ?? 1) - 1) * 0.05;
    const activeTurn = spec.turnSpeed * steerAgility * (1 + ((u.suspension ?? 1) - 1) * 0.035) * (wantDrift ? 1.32 : 1.0);
    const speedFactor = Math.min(1, Math.hypot(this.velX, this.velZ) / 4.5);
    const dirSign = reverseIn > throttleIn && forwardSpeed < 0 ? -1 : 1;
    this.currentSteer = THREE.MathUtils.damp(this.currentSteer, steerIn, 11, dt);
    this.heading -= this.currentSteer * activeTurn * (0.35 + speedFactor * 0.65) * dirSign * dt;

    const fx = -Math.sin(this.heading);
    const fz = -Math.cos(this.heading);

    const brakeMult = 1 + ((u.brakingForce ?? 1) - 1) * 0.08;
    const accelMag = (throttleIn * 28 - reverseIn * 18 * brakeMult) * powerMult * (this.nitroActive ? 1.55 : 1.0);
    this.velX += fx * accelMag * dt;
    this.velZ += fz * accelMag * dt;

    const rx = Math.cos(this.heading);
    const rz = -Math.sin(this.heading);
    const latSpeed = this.velX * rx + this.velZ * rz;
    const latDamp = wantDrift ? 1.6 : 6.8 * gripMult;
    const newLat = latSpeed * Math.exp(-latDamp * dt);
    const fwdVel = this.velX * fx + this.velZ * fz;
    const fwdDamp = throttleIn > 0.05 || reverseIn > 0.05 ? 0.55 : 3.4 * brakeMult;
    const clampedFwd = Math.max(-topSpeed * 0.5, Math.min(topSpeed, fwdVel * Math.exp(-fwdDamp * dt)));

    this.velX = fx * clampedFwd + rx * newLat;
    this.velZ = fz * clampedFwd + rz * newLat;

    this.posX += this.velX * dt;
    this.posZ += this.velZ * dt;

    // Resolve collisions against houses, concrete barriers, streetlamps & perimeter
    this.resolveObstacleCollisions(spec.collisionRadius * 1.24);

    const bound = 34.0;
    if (Math.abs(this.posX) > bound) {
      this.posX = Math.sign(this.posX) * bound;
      this.velX *= -0.3;
    }
    if (Math.abs(this.posZ) > bound) {
      this.posZ = Math.sign(this.posZ) * bound;
      this.velZ *= -0.3;
    }

    const speedMag = Math.hypot(this.velX, this.velZ);
    this.isDrifting = (wantDrift || Math.abs(newLat) > 2.4) && speedMag > 5.5 && Math.abs(this.currentSteer) > 0.15;
    const targetSlipYaw = this.isDrifting ? -this.currentSteer * 0.24 : 0;
    this.driftYawOffset = THREE.MathUtils.damp(this.driftYawOffset, targetSlipYaw, 10, dt);

    // Smooth body suspension pitch (accel/brake) & roll (cornering)
    const targetPitch = THREE.MathUtils.clamp((throttleIn - reverseIn) * -0.04, -0.05, 0.05);
    const targetRoll = THREE.MathUtils.clamp(-this.currentSteer * speedFactor * 0.06, -0.07, 0.07);
    this.rigPitch = THREE.MathUtils.damp(this.rigPitch, targetPitch, 8.5, dt);
    this.rigRoll = THREE.MathUtils.damp(this.rigRoll, targetRoll, 8.5, dt);

    // Light rear-tire snow/dust kickup while moving fast or drifting
    if (speedMag > 6.0) {
      const sprayRate = this.isDrifting ? 0.03 : 0.07;
      this.tireSprayAccum += dt;
      if (this.tireSprayAccum >= sprayRate) {
        this.tireSprayAccum = 0;
        const sideSign = Math.random() < 0.5 ? -1 : 1;
        const wx = this.posX - fx * 1.4 + rx * sideSign * 0.95;
        const wz = this.posZ - fz * 1.4 + rz * sideSign * 0.95;
        this.spawnSpray(
          wx,
          0.22,
          wz,
          -fx * (1.8 + Math.random() * 1.4) + rx * sideSign * 0.9,
          1.4 + Math.random() * 1.2,
          -fz * (1.8 + Math.random() * 1.4) + rz * sideSign * 0.9
        );
      }
    }

    const driftHoldBonus = 2.8 + ((u.driftCombo ?? 1) - 1) * 0.35;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    this.rigHolder.position.set(this.posX, 0, this.posZ);
    this.rigHolder.rotation.set(this.rigPitch, this.heading + this.driftYawOffset, this.rigRoll);

    if (this.activeRig) {
      for (const fw of this.activeRig.frontWheels) {
        fw.rotation.y = -this.currentSteer * 0.42;
      }
      for (const sw of this.activeRig.spinWheels) {
        sw.rotation.x -= (clampedFwd * dt) / 0.45;
      }
      const isBraking = reverseIn > 0.05 || (throttleIn < 0.05 && speedMag > 1.8);
      this.activeRig.taillightMaterial.emissiveIntensity = isBraking ? 3.2 : 1.05;
    }

    // Widened 3-point Front Blade Surface Clearing + Deep Mounds Clearing (for 1.28x scaled rigs)
    const bladeDist = 2.45;
    const bx = this.posX + fx * bladeDist;
    const bz = this.posZ + fz * bladeDist;
    const bladeRadius =
      (spec.bladeWidth * 0.64) *
      (1 + ((u.bladeWidth ?? 1) - 1) * 0.045) +
      ((u.magnetRadius ?? 1) - 1) * 0.2;
    const bladeRadiusSq = bladeRadius * bladeRadius;
    const bladeWing = bladeRadius * 0.65;
    const bxL = bx - rx * bladeWing;
    const bzL = bz - rz * bladeWing;
    const bxR = bx + rx * bladeWing;
    const bzR = bz + rz * bladeWing;

    const clearPower = spec.clearPower * (1 + ((u.clearForce ?? 1) - 1) * 0.14);
    const heaterRadius = (u.heaterCore ?? 1) > 1 ? 2.1 + ((u.heaterCore ?? 1) - 1) * 0.26 : 0;
    const heaterRadiusSq = heaterRadius * heaterRadius;

    let cellsDirty = false;
    let newlyClearedThisFrame = 0;
    let activelyClearing = false;

    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      if (c.amount <= 0.03) continue;

      const dCSq = (c.x - bx) * (c.x - bx) + (c.z - bz) * (c.z - bz);
      const dLSq = (c.x - bxL) * (c.x - bxL) + (c.z - bzL) * (c.z - bzL);
      const dRSq = (c.x - bxR) * (c.x - bxR) + (c.z - bzR) * (c.z - bzR);
      const minBladeSq = Math.min(dCSq, dLSq, dRSq);
      const dRigSq = heaterRadius > 0 ? (c.x - this.posX) * (c.x - this.posX) + (c.z - this.posZ) * (c.z - this.posZ) : 999999;

      if (minBladeSq <= bladeRadiusSq || dRigSq <= heaterRadiusSq) {
        activelyClearing = true;
        const prev = c.amount;
        const cut = (dRigSq <= heaterRadiusSq ? 1.65 : 1.08) * clearPower * (0.75 + speedMag * 0.13) * dt * 5.6;
        c.amount = Math.max(0, c.amount - cut);
        if (prev > 0.03 && c.amount <= 0.03) {
          c.amount = 0;
          this.clearedCells += 1;
          newlyClearedThisFrame += 1;
          cellsDirty = true;
          this.spawnSpray(
            c.x,
            0.35,
            c.z,
            rx * (Math.random() - 0.5) * 6 + fx * 3,
            2.5 + Math.random() * 2.5,
            rz * (Math.random() - 0.5) * 6 + fz * 3
          );
        } else if (Math.abs(c.amount - prev) > 0.04) {
          cellsDirty = true;
        }
      }
    }

    // Collectible Deep Mounds Check (3-point blade span)
    let moundsDirty = false;
    const maxComboCap = 8 + Math.floor(((u.comboMultiplier ?? 1) - 1) * 1.2);
    const yieldMult =
      (1 + spec.payoutBonusPct / 100) *
      (1 + ((u.coinYield ?? 1) - 1) * 0.1) *
      mode.payoutMult;

    for (let i = 0; i < this.mounds.length; i++) {
      const m = this.mounds[i];
      if (m.amount <= 0.04) continue;
      const dCSq = (m.x - bx) * (m.x - bx) + (m.z - bz) * (m.z - bz);
      const dLSq = (m.x - bxL) * (m.x - bxL) + (m.z - bzL) * (m.z - bzL);
      const dRSq = (m.x - bxR) * (m.x - bxR) + (m.z - bzR) * (m.z - bzR);
      const minDistSq = Math.min(dCSq, dLSq, dRSq);
      const hitRad = bladeRadius + m.radius * 0.72;
      if (minDistSq <= hitRad * hitRad) {
        activelyClearing = true;
        const prev = m.amount;
        m.amount = Math.max(0, m.amount - clearPower * (0.85 + speedMag * 0.11) * dt * 1.85);
        moundsDirty = true;
        if (Math.random() < 0.65) {
          this.spawnSpray(
            m.x,
            0.65,
            m.z,
            rx * (Math.random() - 0.5) * 7 + fx * 3.5,
            3.2 + Math.random() * 2.8,
            rz * (Math.random() - 0.5) * 7 + fz * 3.5
          );
        }
        if (prev > 0.04 && m.amount <= 0.04) {
          m.amount = 0;
          this.moundsClearedCount += 1;
          const moundBonusMult = 1 + ((u.pileBonus ?? 1) - 1) * 0.16;
          const bonusCoins = Math.max(8, Math.round(28 * yieldMult * moundBonusMult));
          this.runCoins += bonusCoins;
          this.save.coins += bonusCoins;
          this.save.totalCoinsEarned += bonusCoins;
          this.nitroCharge = Math.min(100, this.nitroCharge + 14);
          this.audio.playCoin();
          this.showBanner(s.moundClearedBanner(bonusCoins), 'gold', 1.25);
        }
      }
    }

    // Articulated front plow blade vertical & tilt motion
    if (this.activeRig) {
      const targetOffset = activelyClearing ? -0.055 : speedMag > 2 ? 0.035 : 0;
      this.bladeAnimOffset = THREE.MathUtils.damp(this.bladeAnimOffset, targetOffset, 10, dt);
      const chug = activelyClearing ? Math.sin(this.elapsedTime * 28) * 0.015 : 0;
      this.activeRig.bladeMesh.position.y = this.activeRig.bladeRestY + this.bladeAnimOffset + chug;
      this.activeRig.bladeMesh.rotation.z = THREE.MathUtils.damp(
        this.activeRig.bladeMesh.rotation.z,
        activelyClearing ? this.currentSteer * 0.05 : 0,
        9,
        dt
      );
    }

    if (newlyClearedThisFrame > 0) {
      if (this.isDrifting) {
        this.combo = Math.min(maxComboCap, this.combo + (newlyClearedThisFrame >= 2 ? 1 : 0));
        this.comboTimer = driftHoldBonus;
      } else if (this.comboTimer <= 0) {
        this.combo = 1;
      }
      this.save.bestCombo = Math.max(this.save.bestCombo, this.combo);

      const comboBonusStep = 0.14 + ((u.comboMultiplier ?? 1) - 1) * 0.025;
      // Lower base payout per cell (2 coins vs 6 previously) for steady, rewarding progression
      const earned = Math.max(1, Math.round(newlyClearedThisFrame * 2 * yieldMult * (1 + (this.combo - 1) * comboBonusStep)));
      this.runCoins += earned;
      this.save.coins += earned;
      this.save.totalCoinsEarned += earned;
      if (this.isDrifting) {
        this.driftCoinsEarned += earned;
        if (this.combo >= 3 && Math.random() < 0.2) {
          this.showBanner(s.driftComboBanner(this.combo, earned), 'cyan', 1.0);
        }
      }
      this.audio.playClearPop(0.85 + Math.min(0.6, this.combo * 0.06));
    }

    if (cellsDirty) {
      this.syncSurfaceInstances();
    }
    if (moundsDirty) {
      this.syncMoundInstances();
    }

    // Update Missions
    const missionMult = 1 + ((u.missionBonus ?? 1) - 1) * 0.15;
    for (const m of this.activeMissions) {
      if (m.completed) continue;
      if (m.id === 'clear') m.progress = this.clearedCells;
      if (m.id === 'mounds') m.progress = this.moundsClearedCount;
      if (m.id === 'drift') m.progress = this.driftCoinsEarned;
      if (m.progress >= m.target) {
        m.completed = true;
        const reward = Math.round(m.reward * mode.payoutMult * missionMult);
        this.runCoins += reward;
        this.save.coins += reward;
        this.save.totalCoinsEarned += reward;
        this.audio.playCoin();
        this.showBanner(s.missionDoneBanner(m.label, reward), 'emerald', 1.45);
      }
    }

    // Check Wave Completion (>= 95% cleared)
    const clearedPct = this.activeCellCount > 0 ? Math.round((this.clearedCells / this.activeCellCount) * 100) : 0;
    this.save.bestClearedPct = Math.max(this.save.bestClearedPct, clearedPct);
    if (clearedPct >= 95) {
      const waveBonus = Math.round(160 * this.stormWave * mode.payoutMult);
      this.runCoins += waveBonus;
      this.save.coins += waveBonus;
      this.save.totalCoinsEarned += waveBonus;
      this.audio.playWaveComplete();
      this.showBanner(s.waveClearedBanner(this.stormWave, waveBonus), 'gold', 1.8);
      this.stormWave += 1;
      this.timeRemaining = Math.min(140, this.timeRemaining + 32);
      this.populateSurfacePiles(mode);
    }

    this.updateParticles(dt, mode.particleHex);

    // Smooth Isometric Camera Follow (damped, zero snapping)
    _vec3A.set(this.posX + 18.5, 22.0, this.posZ + 19.5);
    _vec3B.set(this.posX + fx * 2.5, 0.6, this.posZ + fz * 2.5);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _vec3A.x, 6.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _vec3A.y, 6.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _vec3A.z, 6.5, dt);
    this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, _vec3B.x, 8.5, dt);
    this.camTarget.y = THREE.MathUtils.damp(this.camTarget.y, _vec3B.y, 8.5, dt);
    this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, _vec3B.z, 8.5, dt);
    this.camera.lookAt(this.camTarget);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.gameState = 'roundComplete';
      this.save.roundsCompleted += 1;
      this.audio.updateEngine(false, 0, false, false);
      writeSave(this.save);
      this.emitHud();
      return;
    }

    const isHeavy =
      spec.archetype === 'dozer' ||
      spec.archetype === 'blower' ||
      spec.archetype === 'sweeper' ||
      spec.archetype === 'mining' ||
      spec.archetype === 'titan';
    this.audio.updateEngine(true, Math.min(1, speedMag / topSpeed), this.nitroActive, isHeavy);
  }

  private spawnSpray(x: number, y: number, z: number, vx: number, vy: number, vz: number) {
    // Zero-allocation circular pool slot lookup
    for (let attempt = 0; attempt < MAX_PARTICLES; attempt++) {
      const idx = (this.particleCursor + attempt) % MAX_PARTICLES;
      const slot = this.particlePool[idx];
      if (!slot.active) {
        slot.active = true;
        slot.x = x;
        slot.y = y;
        slot.z = z;
        slot.vx = vx;
        slot.vy = vy;
        slot.vz = vz;
        slot.life = 0.55;
        slot.maxLife = 0.55;
        this.particleCursor = (idx + 1) % MAX_PARTICLES;
        return;
      }
    }
  }

  private updateParticles(dt: number, colorHex: string) {
    let activeCount = 0;
    _color.set(colorHex);

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particlePool[i];
      if (!p.active) continue;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 11 * dt;
      p.life -= dt;

      if (p.life <= 0 || p.y < 0) {
        p.active = false;
        continue;
      }

      const sc = Math.max(0.15, p.life / p.maxLife);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.set(sc, sc, sc);
      _dummy.rotation.set(p.life * 5, p.life * 4, 0);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(activeCount, _dummy.matrix);
      this.particleMesh.setColorAt(activeCount, _color);
      activeCount++;
    }

    this.particleMesh.count = activeCount;
    if (activeCount > 0 || this.lastParticleCount > 0) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
    this.lastParticleCount = activeCount;
  }

  private emitHud() {
    const clearedPct = this.activeCellCount > 0 ? Math.min(100, Math.round((this.clearedCells / this.activeCellCount) * 100)) : 0;
    const speedKmh = Math.round(Math.hypot(this.velX, this.velZ) * 4.2);
    this.onHudUpdate({
      language: this.save.language,
      gameState: this.gameState,
      modeId: this.save.selectedMode,
      vehicleId: this.save.selectedVehicle,
      previewVehicleId: this.previewVehicleId,
      coins: this.save.coins,
      runCoins: this.runCoins,
      clearedPct,
      targetPct: 95,
      moundsCleared: this.moundsClearedCount,
      moundsTotal: this.mounds.length,
      speedKmh,
      combo: this.combo,
      comboTimerRatio: Math.max(0, Math.min(1, this.comboTimer / 3.2)),
      drifting: this.isDrifting,
      nitroCharge: Math.round(this.nitroCharge),
      nitroActive: this.nitroActive,
      beaconActive: this.beaconActive,
      timeRemaining: Math.ceil(this.timeRemaining),
      stormWave: this.stormWave,
      muted: this.save.muted,
      activeMissions: this.activeMissions.map((m) => ({ ...m })),
      bannerText: this.bannerText,
      bannerTone: this.bannerTone,
      save: { ...this.save, upgrades: { ...this.save.upgrades }, mods: { ...this.save.mods } },
    });
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObs.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.disposeGroup(this.worldGroup);
    this.disposeGroup(this.rigHolder);
    this.roadTex?.dispose();
    this.groundTex?.dispose();
    this.surfaceMesh.geometry.dispose();
    (this.surfaceMesh.material as THREE.Material).dispose();
    this.moundMesh.geometry.dispose();
    (this.moundMesh.material as THREE.Material).dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.envTexture?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.audio.dispose();
  }
}
