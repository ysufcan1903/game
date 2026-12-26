import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FrostcrestAudio } from './audio';
import { LanguageCode, getFrostcrestStrings } from './i18n';
import {
  GameSettings,
  GameState,
  LevelConfig,
  MAX_LEVEL,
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
  createSeededRng,
  getLevelConfig,
  getUpgradeCost,
  loadSave,
  writeSave,
} from './types';
import { BuiltRig, buildVehicleModel } from './vehicleModels';
import { ObstacleBox, RoadRect, buildWorldEnvironment } from './worldBuilder';

export interface TouchInputState {
  steer: number;
  throttle: number;
  reverse: number;
  drift: boolean;
  nitro: boolean;
}

interface CollectibleMound {
  x: number;
  z: number;
  amount: number; // 0 .. 1
  radius: number;
  rotY: number;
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
  isHyper: boolean;
}

const ALPHA_RES = 1024;
const MASK_RES = 128;
const MAX_MOUNDS = 36;
const MAX_MEGA_MOUNDS = 6;
const MAX_PARTICLES = 220;
const MAX_WEATHER_FLAKES = 260;
const RIG_WORLD_SCALE = 1.28;

// Pre-allocated math helpers (zero per-frame GC allocations)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();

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
 * Smooth grounded dome geometry with base pinned at y = 0 (no jagged flicker or sinking).
 */
function createSmoothDomeGeometry(baseRadius: number, height: number, radialSegs = 18): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(baseRadius, radialSegs, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const normY = Math.max(0, y / baseRadius);
    const smoothY = Math.pow(normY, 0.85) * height;
    pos.setXYZ(i, x, smoothY, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createRoadCanvasTexture(roadHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = roadHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = maxAniso;
  return tex;
}

function createTerrainCanvasTexture(baseHex: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.globalAlpha = 0.1;
  ctx.fillStyle = accentHex;
  for (let i = 0; i < 28; i++) {
    const x = (i * 67) % 256;
    const y = (i * 101) % 256;
    const r = 18 + (i % 26);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAniso;
  return tex;
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const abLenSq = abx * abx + abz * abz;
  if (abLenSq <= 0.000001) {
    const dx = px - ax;
    const dz = pz - az;
    return dx * dx + dz * dz;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / abLenSq));
  const cx = ax + t * abx;
  const cz = az + t * abz;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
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
  private surfaceCoverMesh!: THREE.Mesh;
  private alphaCanvas!: HTMLCanvasElement;
  private alphaCtx!: CanvasRenderingContext2D;
  private alphaMapTex!: THREE.CanvasTexture;
  private maskGrid = new Uint8Array(MASK_RES * MASK_RES);
  private roadRects: RoadRect[] = [];

  private moundMesh!: THREE.InstancedMesh;
  private megaMoundMesh!: THREE.InstancedMesh;
  private megaRingMesh!: THREE.InstancedMesh;
  private particleMesh!: THREE.InstancedMesh;
  private weatherPoints!: THREE.Points;
  private weatherPositions = new Float32Array(MAX_WEATHER_FLAKES * 3);
  private weatherSpeeds = new Float32Array(MAX_WEATHER_FLAKES);
  private envTexture: THREE.Texture | null = null;
  private roadTex: THREE.CanvasTexture | null = null;
  private groundTex: THREE.CanvasTexture | null = null;

  // Level & Obstacles
  private levelCfg!: LevelConfig;
  private arenaHalf = 20;
  private obstacles: ObstacleBox[] = [];
  private levelCompleted = false;
  private levelReward = 0;

  // Player Rig
  private rigHolder = new THREE.Group();
  private activeRig: BuiltRig | null = null;
  private posX = 0;
  private posZ = 8;
  private prevPosX = 0;
  private prevPosZ = 8;
  private prevBx = 0;
  private prevBz = 5.5;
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
  private mounds: CollectibleMound[] = [];
  private megaMounds: CollectibleMound[] = [];
  private activeCellCount = 0;
  private clearedCells = 0;
  private moundsClearedCount = 0;
  private runCoins = 0;
  private driftCoinsEarned = 0;
  private combo = 1;
  private comboTimer = 0;
  private comboStepAccum = 0;
  private isDrifting = false;
  private nitroCharge = 100;
  private nitroActive = false;
  private hyperTurboTimer = 0;
  private beaconActive = true;
  private timeRemaining = 70;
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
    isHyper: false,
  }));
  private particleCursor = 0;
  private lastParticleCount = 0;
  private tireSprayAccum = 0;
  private hyperTrailAccum = 0;

  private bannerText: string | null = null;
  private bannerTone: 'gold' | 'cyan' | 'emerald' | 'rose' = 'gold';
  private bannerTimer = 0;

  // Camera smooth state & screen shake
  private camPos = new THREE.Vector3(18, 22, 29);
  private camTarget = new THREE.Vector3(0, 0, 8);
  private currentFov = 38;
  private shakeIntensity = 0;
  private nearestTargetAngle: number | null = null;
  private nearestTargetDist: number | null = null;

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

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.5, 280);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h);
    this.renderer.domElement.className = 'block w-full h-full';

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    this.setupLighting();
    this.scene.add(this.worldGroup);
    this.rigHolder.rotation.order = 'YXZ';
    this.scene.add(this.rigHolder);

    this.buildSurfaceSystems();
    this.buildWeatherSystem();
    this.applyGraphicsSettings();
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
    this.dirLight.position.set(28, 44, 22);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    const d = 48;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 140;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.45);
    rimLight.position.set(-28, 18, -24);
    this.scene.add(rimLight);
  }

  private applyGraphicsSettings() {
    const q = this.save.settings.graphicsQuality;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.dirLight.castShadow = false;
    } else if (q === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.dirLight.castShadow = false;
    } else if (q === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.dirLight.castShadow = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.dirLight.castShadow = true;
    }

    const flakeRatio = q === 'low' ? 0.35 : q === 'medium' ? 0.65 : 1.0;
    if (this.weatherPoints) {
      this.weatherPoints.geometry.setDrawRange(0, Math.round(MAX_WEATHER_FLAKES * flakeRatio));
    }
  }

  private buildSurfaceSystems() {
    // 1. High-Res Dynamic alphaMap Surface Blanket (Zero Grid Boxes, Zero Patterns, Zero Z-Fighting)
    this.alphaCanvas = document.createElement('canvas');
    this.alphaCanvas.width = ALPHA_RES;
    this.alphaCanvas.height = ALPHA_RES;
    this.alphaCtx = this.alphaCanvas.getContext('2d')!;

    this.alphaMapTex = new THREE.CanvasTexture(this.alphaCanvas);
    this.alphaMapTex.minFilter = THREE.LinearFilter;
    this.alphaMapTex.magFilter = THREE.LinearFilter;
    this.alphaMapTex.generateMipmaps = false;

    const coverGeo = new THREE.PlaneGeometry(1, 1);
    coverGeo.rotateX(-Math.PI / 2);
    const coverMat = new THREE.MeshStandardMaterial({
      color: '#f5f8ff',
      alphaMap: this.alphaMapTex,
      transparent: true,
      opacity: 1,
      alphaTest: 0.02,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      roughness: 0.72,
      metalness: 0.02,
    });
    this.surfaceCoverMesh = new THREE.Mesh(coverGeo, coverMat);
    this.surfaceCoverMesh.position.set(0, 0.08, 0);
    this.surfaceCoverMesh.receiveShadow = true;
    this.surfaceCoverMesh.renderOrder = 2;
    this.scene.add(this.surfaceCoverMesh);

    // 2. Smooth Grounded 3D Heap Mounds (sit flush on surface without jitter)
    const moundGeo = createSmoothDomeGeometry(1.42, 1.32, 18);
    const moundMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.65,
      metalness: 0.06,
    });
    this.moundMesh = new THREE.InstancedMesh(moundGeo, moundMat, MAX_MOUNDS);
    this.moundMesh.frustumCulled = false;
    this.moundMesh.castShadow = true;
    this.moundMesh.receiveShadow = true;
    this.scene.add(this.moundMesh);

    // 3. Rare Glowing Mega Mounds (Parlayan Büyük Mega Yığınlar)
    const megaGeo = createSmoothDomeGeometry(2.1, 2.2, 20);
    const megaMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.85,
      roughness: 0.28,
      metalness: 0.25,
    });
    this.megaMoundMesh = new THREE.InstancedMesh(megaGeo, megaMat, MAX_MEGA_MOUNDS);
    this.megaMoundMesh.frustumCulled = false;
    this.megaMoundMesh.castShadow = true;
    this.scene.add(this.megaMoundMesh);

    const ringGeo = new THREE.TorusGeometry(2.2, 0.11, 8, 24);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.78,
    });
    this.megaRingMesh = new THREE.InstancedMesh(ringGeo, ringMat, MAX_MEGA_MOUNDS);
    this.megaRingMesh.frustumCulled = false;
    this.scene.add(this.megaRingMesh);

    // 4. Pooled Spray Particles
    const partGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const partMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.45,
      metalness: 0.15,
    });
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
    this.particleMesh.count = 0;
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);
  }

  private buildWeatherSystem() {
    for (let i = 0; i < MAX_WEATHER_FLAKES; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 90;
      this.weatherPositions[i * 3 + 1] = Math.random() * 24;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
      this.weatherSpeeds[i] = 2.8 + Math.random() * 2.6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 0.34,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(geo, mat);
    this.weatherPoints.frustumCulled = false;
    this.scene.add(this.weatherPoints);
  }

  private disposeGroup(grp: THREE.Group) {
    const disposedMats = new Set<THREE.Material>();
    grp.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (mat && !disposedMats.has(mat)) {
            disposedMats.add(mat);
            const std = mat as THREE.MeshStandardMaterial;
            if (std.map && std.map !== this.roadTex && std.map !== this.groundTex) {
              std.map.dispose();
            }
            mat.dispose();
          }
        }
      }
    });
    grp.clear();
  }

  private getCurrentLevel(): number {
    return this.save.selectedLevels[this.save.selectedMode] ?? 1;
  }

  private rebuildWorldForMode(mode: ModeMapSpec) {
    this.disposeGroup(this.worldGroup);
    this.roadTex?.dispose();
    this.groundTex?.dispose();
    this.obstacles = [];

    this.levelCfg = getLevelConfig(mode, this.getCurrentLevel());
    this.arenaHalf = this.levelCfg.arenaHalf;

    // Update shadow camera span so full level stays crisp
    const shadowHalf = Math.min(62, this.arenaHalf + 10);
    this.dirLight.shadow.camera.left = -shadowHalf;
    this.dirLight.shadow.camera.right = shadowHalf;
    this.dirLight.shadow.camera.top = shadowHalf;
    this.dirLight.shadow.camera.bottom = -shadowHalf;
    this.dirLight.shadow.camera.updateProjectionMatrix();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.roadTex = createRoadCanvasTexture(mode.roadHex, maxAniso);
    this.groundTex = createTerrainCanvasTexture(mode.baseGroundHex, mode.surfaceDeepHex, maxAniso);

    this.scene.background = new THREE.Color(mode.skyHex);
    this.scene.fog = new THREE.FogExp2(mode.fogHex, 0.0068);

    this.hemiLight.color.set(mode.skyHex);
    this.hemiLight.groundColor.set(mode.baseGroundHex);

    // Update weather particle appearance per mode
    const wMat = this.weatherPoints.material as THREE.PointsMaterial;
    if (mode.id === 'snow' || mode.id === 'ice') {
      wMat.color.set('#ffffff');
      wMat.opacity = 0.82;
      wMat.size = 0.36;
    } else if (mode.id === 'sand' || mode.id === 'dust') {
      wMat.color.set(mode.particleHex);
      wMat.opacity = 0.45;
      wMat.size = 0.28;
    } else {
      wMat.color.set('#bae6fd');
      wMat.opacity = 0.34;
      wMat.size = 0.22;
    }

    // Update clean flat cover material properties per mode (zero noise/pattern!)
    const cMat = this.surfaceCoverMesh.material as THREE.MeshStandardMaterial;
    cMat.color.set(mode.surfaceHex);
    if (mode.id === 'water') {
      cMat.opacity = 0.78;
      cMat.roughness = 0.1;
      cMat.metalness = 0.28;
    } else if (mode.id === 'ice') {
      cMat.opacity = 0.86;
      cMat.roughness = 0.18;
      cMat.metalness = 0.22;
    } else if (mode.id === 'mud') {
      cMat.opacity = 1.0;
      cMat.roughness = 0.34;
      cMat.metalness = 0.08;
    } else if (mode.id === 'sand') {
      cMat.opacity = 1.0;
      cMat.roughness = 0.88;
      cMat.metalness = 0.02;
    } else {
      cMat.opacity = 1.0;
      cMat.roughness = 0.72;
      cMat.metalness = 0.02;
    }
    cMat.needsUpdate = true;

    const mMat = this.moundMesh.material as THREE.MeshStandardMaterial;
    mMat.color.set(mode.surfaceHex);
    mMat.transparent = mode.id === 'water' || mode.id === 'ice';
    mMat.opacity = mode.id === 'water' ? 0.84 : mode.id === 'ice' ? 0.9 : 1.0;
    mMat.roughness = mode.id === 'water' ? 0.12 : mode.id === 'mud' ? 0.36 : 0.72;
    mMat.metalness = mode.id === 'water' ? 0.24 : 0.04;
    mMat.needsUpdate = true;

    const built = buildWorldEnvironment(
      mode,
      this.levelCfg,
      this.roadTex,
      this.groundTex,
      this.worldGroup,
      this.obstacles
    );
    this.roadRects = built.roadRects;

    // Scale cover plane smoothly to [-arenaHalf, arenaHalf]
    const span = this.arenaHalf * 2;
    this.surfaceCoverMesh.scale.set(span, 1, span);

    this.populateSurfacePiles(mode);
  }

  private worldToAlphaPx(wx: number): number {
    return ((wx + this.arenaHalf) / (this.arenaHalf * 2)) * ALPHA_RES;
  }

  private isOnRoadRects(x: number, z: number): boolean {
    for (let i = 0; i < this.roadRects.length; i++) {
      const r = this.roadRects[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        return true;
      }
    }
    return false;
  }

  private isInsideObstacle(x: number, z: number, pad = 0.7): boolean {
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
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

  private isOnCoverMask(x: number, z: number): boolean {
    const span = this.arenaHalf * 2;
    const gx = Math.floor(((x + this.arenaHalf) / span) * MASK_RES);
    const gz = Math.floor(((z + this.arenaHalf) / span) * MASK_RES);
    if (gx < 0 || gx >= MASK_RES || gz < 0 || gz >= MASK_RES) return false;
    return this.maskGrid[gz * MASK_RES + gx] === 1;
  }

  private populateSurfacePiles(mode: ModeMapSpec) {
    const rng = createSeededRng(this.levelCfg.seed + 503);
    const span = this.arenaHalf * 2;
    const pxPerMeter = ALPHA_RES / span;

    // 1. Paint crisp white road zones on alphaMap (black outside roads & under obstacles)
    this.alphaCtx.fillStyle = '#000000';
    this.alphaCtx.fillRect(0, 0, ALPHA_RES, ALPHA_RES);

    this.alphaCtx.fillStyle = '#ffffff';
    for (const r of this.roadRects) {
      const x0 = this.worldToAlphaPx(r.minX);
      const y0 = this.worldToAlphaPx(r.minZ);
      const w = (r.maxX - r.minX) * pxPerMeter;
      const h = (r.maxZ - r.minZ) * pxPerMeter;
      this.alphaCtx.fillRect(x0, y0, w, h);
    }

    // Punch clean cutouts under obstacles so cover never clips inside cars/barriers/lamps
    this.alphaCtx.fillStyle = '#000000';
    for (const obs of this.obstacles) {
      if (obs.type === 'box') {
        const pad = 0.45;
        const x0 = this.worldToAlphaPx(obs.x - obs.halfW - pad);
        const y0 = this.worldToAlphaPx(obs.z - obs.halfD - pad);
        const w = (obs.halfW + pad) * 2 * pxPerMeter;
        const h = (obs.halfD + pad) * 2 * pxPerMeter;
        this.alphaCtx.fillRect(x0, y0, w, h);
      } else {
        const cx = this.worldToAlphaPx(obs.x);
        const cy = this.worldToAlphaPx(obs.z);
        const rad = (obs.radius + 0.45) * pxPerMeter;
        this.alphaCtx.beginPath();
        this.alphaCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        this.alphaCtx.fill();
      }
    }

    // Small clean spawn apron right under rig start
    const spX = this.worldToAlphaPx(0);
    const spY = this.worldToAlphaPx(this.levelCfg.spawnZ);
    this.alphaCtx.beginPath();
    this.alphaCtx.arc(spX, spY, 1.9 * pxPerMeter, 0, Math.PI * 2);
    this.alphaCtx.fill();

    this.alphaMapTex.needsUpdate = true;

    // 2. Sync lightweight 128x128 CPU coverage grid for O(1) % cleared & instant target lookup
    this.maskGrid.fill(0);
    this.activeCellCount = 0;
    this.clearedCells = 0;
    const cellStep = span / MASK_RES;
    for (let gz = 0; gz < MASK_RES; gz++) {
      const wz = -this.arenaHalf + (gz + 0.5) * cellStep;
      for (let gx = 0; gx < MASK_RES; gx++) {
        const wx = -this.arenaHalf + (gx + 0.5) * cellStep;
        if (!this.isOnRoadRects(wx, wz)) continue;
        if (this.isInsideObstacle(wx, wz, 0.5)) continue;
        if (Math.hypot(wx, wz - this.levelCfg.spawnZ) < 1.9) continue;
        this.maskGrid[gz * MASK_RES + gx] = 1;
        this.activeCellCount++;
      }
    }

    // 3. Seeded Regular 3D Heap Mounds & Mega Mounds
    this.mounds = [];
    this.megaMounds = [];

    const trySampleRoadSpot = (minClearFromSpawn: number, obstaclePad: number, minMoundSpacing: number): [number, number] | null => {
      for (let attempt = 0; attempt < 40; attempt++) {
        const rect = this.roadRects[Math.floor(rng() * this.roadRects.length)];
        const margin = 1.6;
        if (rect.maxX - rect.minX <= margin * 2 || rect.maxZ - rect.minZ <= margin * 2) continue;
        const rx = rect.minX + margin + rng() * (rect.maxX - rect.minX - margin * 2);
        const rz = rect.minZ + margin + rng() * (rect.maxZ - rect.minZ - margin * 2);
        if (Math.hypot(rx, rz - this.levelCfg.spawnZ) < minClearFromSpawn) continue;
        if (this.isInsideObstacle(rx, rz, obstaclePad)) continue;

        let tooClose = false;
        for (const m of this.mounds) {
          if (Math.hypot(rx - m.x, rz - m.z) < minMoundSpacing) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        for (const mm of this.megaMounds) {
          if (Math.hypot(rx - mm.x, rz - mm.z) < minMoundSpacing + 1.2) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) return [rx, rz];
      }
      return null;
    };

    for (let i = 0; i < Math.min(MAX_MEGA_MOUNDS, this.levelCfg.megaMoundCount); i++) {
      const spot = trySampleRoadSpot(7.0, 2.2, 5.5);
      if (spot) {
        this.megaMounds.push({
          x: spot[0],
          z: spot[1],
          amount: 1.0,
          radius: 2.3,
          rotY: rng() * Math.PI * 2,
        });
      }
    }

    for (let i = 0; i < Math.min(MAX_MOUNDS, this.levelCfg.moundCount); i++) {
      const spot = trySampleRoadSpot(4.8, 1.5, 3.8);
      if (spot) {
        this.mounds.push({
          x: spot[0],
          z: spot[1],
          amount: 1.0,
          radius: 1.6,
          rotY: rng() * Math.PI * 2,
        });
      }
    }

    this.prevPosX = 0;
    this.prevPosZ = this.levelCfg.spawnZ;
    this.prevBx = 0;
    this.prevBz = this.levelCfg.spawnZ - 2.45;

    this.syncMoundInstances();
    this.syncMegaMoundInstances();
    void mode;
  }

  private eraseBrushSegment(ax: number, az: number, bx: number, bz: number, radiusWorld: number): number {
    const span = this.arenaHalf * 2;
    const pxPerMeter = ALPHA_RES / span;
    const axPx = this.worldToAlphaPx(ax);
    const azPx = this.worldToAlphaPx(az);
    const bxPx = this.worldToAlphaPx(bx);
    const bzPx = this.worldToAlphaPx(bz);
    const diamPx = radiusWorld * 2 * pxPerMeter;

    // 1. Paint crisp smooth curved capsule stroke on dynamic alphaMap
    this.alphaCtx.strokeStyle = '#000000';
    this.alphaCtx.fillStyle = '#000000';
    this.alphaCtx.lineWidth = diamPx;
    this.alphaCtx.lineCap = 'round';
    this.alphaCtx.lineJoin = 'round';

    const distPxSq = (bxPx - axPx) * (bxPx - axPx) + (bzPx - azPx) * (bzPx - azPx);
    if (distPxSq < 0.25) {
      this.alphaCtx.beginPath();
      this.alphaCtx.arc(bxPx, bzPx, diamPx * 0.5, 0, Math.PI * 2);
      this.alphaCtx.fill();
    } else {
      this.alphaCtx.beginPath();
      this.alphaCtx.moveTo(axPx, azPx);
      this.alphaCtx.lineTo(bxPx, bzPx);
      this.alphaCtx.stroke();
    }

    // 2. Fast local-AABB update on 128x128 coverage mask
    const cellStep = span / MASK_RES;
    const minX = Math.min(ax, bx) - radiusWorld;
    const maxX = Math.max(ax, bx) + radiusWorld;
    const minZ = Math.min(az, bz) - radiusWorld;
    const maxZ = Math.max(az, bz) + radiusWorld;

    const gx0 = Math.max(0, Math.floor(((minX + this.arenaHalf) / span) * MASK_RES));
    const gx1 = Math.min(MASK_RES - 1, Math.floor(((maxX + this.arenaHalf) / span) * MASK_RES));
    const gz0 = Math.max(0, Math.floor(((minZ + this.arenaHalf) / span) * MASK_RES));
    const gz1 = Math.min(MASK_RES - 1, Math.floor(((maxZ + this.arenaHalf) / span) * MASK_RES));

    const radSq = radiusWorld * radiusWorld;
    let newlyCleared = 0;

    for (let gz = gz0; gz <= gz1; gz++) {
      const wz = -this.arenaHalf + (gz + 0.5) * cellStep;
      const rowOffset = gz * MASK_RES;
      for (let gx = gx0; gx <= gx1; gx++) {
        const idx = rowOffset + gx;
        if (this.maskGrid[idx] !== 1) continue;
        const wx = -this.arenaHalf + (gx + 0.5) * cellStep;
        if (pointToSegmentDistSq(wx, wz, ax, az, bx, bz) <= radSq) {
          this.maskGrid[idx] = 2;
          this.clearedCells++;
          newlyCleared++;
        }
      }
    }

    return newlyCleared;
  }

  private syncMoundInstances() {
    this.moundMesh.count = this.mounds.length;
    for (let i = 0; i < this.mounds.length; i++) {
      const m = this.mounds[i];
      if (m.amount <= 0.04) {
        _dummy.position.set(m.x, -8, m.z);
        _dummy.scale.set(0.001, 0.001, 0.001);
        _dummy.updateMatrix();
        this.moundMesh.setMatrixAt(i, _dummy.matrix);
      } else {
        const sc = 0.36 + m.amount * 0.78;
        _dummy.position.set(m.x, 0.04, m.z);
        _dummy.scale.set(sc, sc * 0.98, sc);
        _dummy.rotation.set(0, m.rotY, 0);
        _dummy.updateMatrix();
        this.moundMesh.setMatrixAt(i, _dummy.matrix);
      }
    }
    this.moundMesh.instanceMatrix.needsUpdate = true;
  }

  private syncMegaMoundInstances() {
    this.megaMoundMesh.count = this.megaMounds.length;
    this.megaRingMesh.count = this.megaMounds.length;
    for (let i = 0; i < this.megaMounds.length; i++) {
      const m = this.megaMounds[i];
      if (m.amount <= 0.04) {
        _dummy.position.set(m.x, -10, m.z);
        _dummy.scale.set(0.001, 0.001, 0.001);
        _dummy.updateMatrix();
        this.megaMoundMesh.setMatrixAt(i, _dummy.matrix);
        this.megaRingMesh.setMatrixAt(i, _dummy.matrix);
      } else {
        const sc = 0.62 + m.amount * 0.54;
        _dummy.position.set(m.x, 0.04, m.z);
        _dummy.scale.set(sc, sc * 1.05, sc);
        _dummy.rotation.set(0, m.rotY, 0);
        _dummy.updateMatrix();
        this.megaMoundMesh.setMatrixAt(i, _dummy.matrix);

        const ringBob = 0.32 + Math.sin(this.elapsedTime * 4 + i) * 0.14;
        const ringScale = 0.95 + Math.sin(this.elapsedTime * 4 + i) * 0.08;
        _dummy.position.set(m.x, ringBob, m.z);
        _dummy.scale.set(ringScale, ringScale, ringScale);
        _dummy.rotation.set(0, this.elapsedTime * 1.5, 0);
        _dummy.updateMatrix();
        this.megaRingMesh.setMatrixAt(i, _dummy.matrix);
      }
    }
    this.megaMoundMesh.instanceMatrix.needsUpdate = true;
    this.megaRingMesh.instanceMatrix.needsUpdate = true;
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
    const lvl = this.levelCfg?.level ?? 1;
    const clearTarget = Math.max(80, Math.round(this.activeCellCount * 0.45));
    const moundTarget = Math.max(3, Math.min(this.mounds.length + this.megaMounds.length, 3 + Math.floor(lvl * 0.12)));
    const driftTarget = 120 + lvl * 8;
    this.activeMissions = [
      { id: 'clear', label: s.missionClearCells(clearTarget), progress: 0, target: clearTarget, reward: 180 + lvl * 8, completed: false },
      { id: 'mounds', label: s.missionMounds(moundTarget), progress: 0, target: moundTarget, reward: 220 + lvl * 10, completed: false },
      { id: 'drift', label: s.missionDriftCoins(driftTarget), progress: 0, target: driftTarget, reward: 260 + lvl * 12, completed: false },
    ];
  }

  private handleResize() {
    const w = Math.max(320, this.container.clientWidth);
    const h = Math.max(240, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.applyGraphicsSettings();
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

  updateSettings(partial: Partial<GameSettings>) {
    this.save.settings = { ...this.save.settings, ...partial };
    writeSave(this.save);
    this.applyGraphicsSettings();
    this.emitHud();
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
    this.rebuildWorldForMode(this.getModeSpec());
    this.posX = 0;
    this.posZ = this.levelCfg.spawnZ;
    this.emitHud();
  }

  selectLevel(level: number) {
    const modeId = this.save.selectedMode;
    const maxUnlocked = this.save.unlockedLevels[modeId] ?? 1;
    const clamped = Math.max(1, Math.min(maxUnlocked, Math.floor(level)));
    this.save.selectedLevels[modeId] = clamped;
    writeSave(this.save);
    this.rebuildWorldForMode(this.getModeSpec());
    this.posX = 0;
    this.posZ = this.levelCfg.spawnZ;
    this.emitHud();
  }

  startNextLevel() {
    const modeId = this.save.selectedMode;
    const cur = this.getCurrentLevel();
    const maxUnlocked = this.save.unlockedLevels[modeId] ?? 1;
    const nextLvl = Math.min(MAX_LEVEL, maxUnlocked, cur + 1);
    this.save.selectedLevels[modeId] = nextLvl;
    writeSave(this.save);
    this.startShift();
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
    this.levelCompleted = false;
    this.levelReward = 0;
    this.gameState = 'playing';

    this.rebuildWorldForMode(this.getModeSpec());

    this.posX = 0;
    this.posZ = this.levelCfg.spawnZ;
    this.prevPosX = this.posX;
    this.prevPosZ = this.posZ;
    this.heading = 0;
    this.prevBx = 0;
    this.prevBz = this.posZ - 2.45;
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
    this.comboStepAccum = 0;
    this.nitroCharge = 100;
    this.nitroActive = false;
    this.hyperTurboTimer = 0;
    this.shakeIntensity = 0;
    this.nearestTargetAngle = null;
    this.nearestTargetDist = null;

    const shiftBonusSec = ((this.save.upgrades.shiftDuration ?? 1) - 1) * 6;
    this.timeRemaining = this.levelCfg.timeLimitSec + shiftBonusSec;

    for (let i = 0; i < this.particlePool.length; i++) {
      this.particlePool[i].active = false;
    }
    this.particleMesh.count = 0;
    this.lastParticleCount = 0;
    this.bannerText = null;
    this.bannerTimer = 0;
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
    this.rebuildWorldForMode(this.getModeSpec());
    this.posX = 0;
    this.posZ = this.levelCfg.spawnZ;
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

  private updateWeather(dt: number) {
    const attr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const mode = this.getModeSpec();
    const driftX = mode.id === 'sand' || mode.id === 'dust' ? 4.2 : 0.7;

    for (let i = 0; i < MAX_WEATHER_FLAKES; i++) {
      const ix = i * 3;
      arr[ix] += driftX * dt;
      arr[ix + 1] -= this.weatherSpeeds[i] * dt;
      if (arr[ix + 1] < 0) {
        arr[ix] = this.posX + (Math.random() - 0.5) * 90;
        arr[ix + 1] = 22 + Math.random() * 4;
        arr[ix + 2] = this.posZ + (Math.random() - 0.5) * 90;
      }
    }
    attr.needsUpdate = true;
  }

  private tick = (now: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedTime += dt;

    this.updateWeather(dt);

    if (this.megaMounds.length > 0) {
      this.syncMegaMoundInstances();
    }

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
      this.currentFov = THREE.MathUtils.damp(this.currentFov, 38, 6, dt);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    } else {
      const ang = this.elapsedTime * 0.14;
      const orbitDist = Math.min(34, this.arenaHalf * 0.95);
      _vec3A.set(Math.sin(ang) * orbitDist, Math.min(26, orbitDist * 0.9), Math.cos(ang) * orbitDist);
      _vec3B.set(0, 0.5, this.levelCfg.spawnZ * 0.45);
      this.camera.position.lerp(_vec3A, 1 - Math.exp(-3 * dt));
      this.camTarget.lerp(_vec3B, 1 - Math.exp(-4 * dt));
      this.camera.lookAt(this.camTarget);
      this.rigHolder.position.set(0, 0, this.levelCfg.spawnZ);
      this.rigHolder.rotation.set(0, 0, 0);
      this.currentFov = THREE.MathUtils.damp(this.currentFov, 38, 6, dt);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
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
    const reverseIn = Math.max(this.keyInput.reverse, this.touchInput.reverse);
    const autoThrottle = this.save.settings.autoGas && reverseIn < 0.05 ? 1 : 0;
    const throttleIn = Math.max(this.keyInput.throttle, this.touchInput.throttle, autoThrottle);
    const wantDrift = this.keyInput.drift || this.touchInput.drift;
    const wantNitro = (this.keyInput.nitro || this.touchInput.nitro) && this.nitroCharge > 2;

    if (this.hyperTurboTimer > 0) {
      this.hyperTurboTimer = Math.max(0, this.hyperTurboTimer - dt);
    }
    const isHyper = this.hyperTurboTimer > 0;

    if (wantNitro) {
      this.nitroActive = true;
      const drainRate = 24 / (1 + ((u.turboBoost ?? 1) - 1) * 0.12);
      this.nitroCharge = Math.max(0, this.nitroCharge - drainRate * dt);
    } else {
      this.nitroActive = false;
      const regen = 6.5 * (1 + ((u.turboRegen ?? 1) - 1) * 0.12);
      this.nitroCharge = Math.min(100, this.nitroCharge + regen * dt);
    }

    // Heavier driving drag when slogging over uncleared mud/thick snow
    const onUncovered = this.isOnCoverMask(this.posX, this.posZ);
    const clearPowerBonus = 1 + ((u.clearForce ?? 1) - 1) * 0.06;
    const mudDrag =
      !isHyper && onUncovered && mode.id === 'mud'
        ? Math.min(0.96, 0.84 + (clearPowerBonus - 1) * 0.25)
        : !isHyper && onUncovered
          ? Math.min(0.98, 0.93 + (clearPowerBonus - 1) * 0.12)
          : 1.0;

    const aeroDragBonus = 1 + ((u.headlightBeam ?? 1) - 1) * 0.025;
    const powerMult = (1 + ((u.enginePower ?? 1) - 1) * 0.065) * aeroDragBonus * mudDrag;
    const speedBoostMult = isHyper ? 2.15 : this.nitroActive ? 1.48 : 1.0;
    const topSpeed = spec.baseSpeed * powerMult * speedBoostMult;
    const forwardSpeed = -(this.velX * Math.sin(this.heading) + this.velZ * Math.cos(this.heading));

    // Smooth steering & drift kinematics
    const gripMult = Math.min(1.0, mode.friction + ((u.tireGrip ?? 1) - 1) * 0.018);
    const steerAgility = 1 + ((u.steeringResponse ?? 1) - 1) * 0.05;
    const activeTurn = spec.turnSpeed * steerAgility * (1 + ((u.suspension ?? 1) - 1) * 0.035) * (wantDrift ? 1.32 : 1.0);
    const speedFactor = Math.min(1, Math.hypot(this.velX, this.velZ) / 4.5);
    const dirSign = reverseIn > throttleIn && forwardSpeed < 0 ? -1 : 1;
    this.currentSteer = THREE.MathUtils.damp(this.currentSteer, steerIn, 11, dt);
    this.heading -= this.currentSteer * activeTurn * (0.35 + speedFactor * 0.65) * dirSign * dt;

    const fx = -Math.sin(this.heading);
    const fz = -Math.cos(this.heading);

    const brakeMult = 1 + ((u.brakingForce ?? 1) - 1) * 0.08;
    const accelBoost = isHyper ? 2.4 : this.nitroActive ? 1.55 : 1.0;
    const effectiveThrottle = isHyper ? Math.max(throttleIn, 0.9) : throttleIn;
    const accelMag = (effectiveThrottle * 28 - reverseIn * 18 * brakeMult) * powerMult * accelBoost;
    this.velX += fx * accelMag * dt;
    this.velZ += fz * accelMag * dt;

    const rx = Math.cos(this.heading);
    const rz = -Math.sin(this.heading);
    const latSpeed = this.velX * rx + this.velZ * rz;
    const latDamp = wantDrift ? 1.6 : 6.8 * gripMult;
    const newLat = latSpeed * Math.exp(-latDamp * dt);
    const fwdVel = this.velX * fx + this.velZ * fz;
    const fwdDamp = effectiveThrottle > 0.05 || reverseIn > 0.05 ? 0.55 : 3.4 * brakeMult;
    const clampedFwd = Math.max(-topSpeed * 0.5, Math.min(topSpeed, fwdVel * Math.exp(-fwdDamp * dt)));

    this.velX = fx * clampedFwd + rx * newLat;
    this.velZ = fz * clampedFwd + rz * newLat;

    this.posX += this.velX * dt;
    this.posZ += this.velZ * dt;

    this.resolveObstacleCollisions(spec.collisionRadius * 1.24);

    const bound = this.arenaHalf - 1.8;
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

    const targetPitch = THREE.MathUtils.clamp((effectiveThrottle - reverseIn) * -0.045, -0.055, 0.055);
    const targetRoll = THREE.MathUtils.clamp(-this.currentSteer * speedFactor * 0.06, -0.07, 0.07);
    this.rigPitch = THREE.MathUtils.damp(this.rigPitch, targetPitch, 8.5, dt);
    this.rigRoll = THREE.MathUtils.damp(this.rigRoll, targetRoll, 8.5, dt);

    // Rear tire kickup + Hyper-Turbo exhaust trail
    if (isHyper) {
      this.hyperTrailAccum += dt;
      if (this.hyperTrailAccum >= 0.018) {
        this.hyperTrailAccum = 0;
        for (const side of [-0.95, 0.95]) {
          this.spawnSpray(
            this.posX - fx * 1.6 + rx * side,
            0.42,
            this.posZ - fz * 1.6 + rz * side,
            -fx * 5.5 + (Math.random() - 0.5) * 3,
            1.8 + Math.random() * 1.8,
            -fz * 5.5 + (Math.random() - 0.5) * 3,
            true
          );
        }
      }
    } else if (speedMag > 6.0) {
      const sprayRate = this.isDrifting ? 0.03 : 0.075;
      this.tireSprayAccum += dt;
      if (this.tireSprayAccum >= sprayRate) {
        this.tireSprayAccum = 0;
        const sideSign = Math.random() < 0.5 ? -1 : 1;
        this.spawnSpray(
          this.posX - fx * 1.4 + rx * sideSign * 0.95,
          0.22,
          this.posZ - fz * 1.4 + rz * sideSign * 0.95,
          -fx * (1.8 + Math.random() * 1.4) + rx * sideSign * 0.9,
          1.4 + Math.random() * 1.2,
          -fz * (1.8 + Math.random() * 1.4) + rz * sideSign * 0.9,
          false
        );
      }
    }

    const driftHoldBonus = 3.0 + ((u.driftCombo ?? 1) - 1) * 0.35;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.comboStepAccum = 0;
      }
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
      const isBraking = reverseIn > 0.05 || (effectiveThrottle < 0.05 && speedMag > 1.8);
      this.activeRig.taillightMaterial.emissiveIntensity = isBraking ? 3.2 : 1.05;
    }

    // Smooth Continuous Curved AlphaMap Blade Erasure
    const bladeDist = 2.45;
    const bx = this.posX + fx * bladeDist;
    const bz = this.posZ + fz * bladeDist;
    const baseBladeRadius =
      spec.bladeWidth * 0.64 * (1 + ((u.bladeWidth ?? 1) - 1) * 0.045) + ((u.magnetRadius ?? 1) - 1) * 0.2;
    const bladeRadius = isHyper ? baseBladeRadius * 2.0 : baseBladeRadius;
    const heaterRadius = (u.heaterCore ?? 1) > 1 ? 2.0 + ((u.heaterCore ?? 1) - 1) * 0.24 : 0;

    let newlyClearedThisFrame = this.eraseBrushSegment(this.prevBx, this.prevBz, bx, bz, bladeRadius);
    if (heaterRadius > 0) {
      newlyClearedThisFrame += this.eraseBrushSegment(this.prevPosX, this.prevPosZ, this.posX, this.posZ, heaterRadius);
    }

    const moved = Math.hypot(bx - this.prevBx, bz - this.prevBz) > 0.015;
    if (moved || newlyClearedThisFrame > 0) {
      this.alphaMapTex.needsUpdate = true;
    }

    this.prevBx = bx;
    this.prevBz = bz;
    this.prevPosX = this.posX;
    this.prevPosZ = this.posZ;

    let activelyClearing = newlyClearedThisFrame > 0;
    if (newlyClearedThisFrame > 0) {
      const burstCount = Math.min(5, Math.max(1, Math.ceil(newlyClearedThisFrame / 5)));
      for (let b = 0; b < burstCount; b++) {
        this.spawnSpray(
          bx + rx * (Math.random() - 0.5) * bladeRadius * 1.4,
          0.32,
          bz + rz * (Math.random() - 0.5) * bladeRadius * 1.4,
          rx * (Math.random() - 0.5) * 6 + fx * 3,
          2.2 + Math.random() * 2.2,
          rz * (Math.random() - 0.5) * 6 + fz * 3,
          isHyper
        );
      }
    }

    // Regular 3D Heap Mounds
    const clearPower = spec.clearPower * (1 + ((u.clearForce ?? 1) - 1) * 0.14) * (isHyper ? 3.2 : 1.0);
    const bladeWing = bladeRadius * 0.68;
    const bxL = bx - rx * bladeWing;
    const bzL = bz - rz * bladeWing;
    const bxR = bx + rx * bladeWing;
    const bzR = bz + rz * bladeWing;

    let moundsDirty = false;
    const maxComboCap = 8 + Math.floor(((u.comboMultiplier ?? 1) - 1) * 1.2);
    const yieldMult =
      (1 + spec.payoutBonusPct / 100) *
      (1 + ((u.coinYield ?? 1) - 1) * 0.1) *
      mode.payoutMult *
      (isHyper ? 1.35 : 1.0);
    const moundBonusMult = 1 + ((u.pileBonus ?? 1) - 1) * 0.16;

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
        m.amount = Math.max(0, m.amount - (isHyper ? 10 : clearPower * (0.9 + speedMag * 0.12) * dt * 2.1));
        moundsDirty = true;
        if (Math.random() < 0.7) {
          this.spawnSpray(
            m.x,
            0.65,
            m.z,
            rx * (Math.random() - 0.5) * 7 + fx * 3.5,
            3.2 + Math.random() * 2.8,
            rz * (Math.random() - 0.5) * 7 + fz * 3.5,
            isHyper
          );
        }
        if (prev > 0.04 && m.amount <= 0.04) {
          m.amount = 0;
          this.moundsClearedCount += 1;
          const bonusCoins = Math.max(8, Math.round(28 * yieldMult * moundBonusMult));
          this.runCoins += bonusCoins;
          this.save.coins += bonusCoins;
          this.save.totalCoinsEarned += bonusCoins;
          this.nitroCharge = Math.min(100, this.nitroCharge + 14);
          this.combo = Math.min(maxComboCap, this.combo + 1);
          this.comboTimer = driftHoldBonus;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
          this.audio.playCoin();
          this.showBanner(s.moundClearedBanner(bonusCoins), 'gold', 1.25);
        }
      }
    }

    // Rare Glowing Mega Mounds -> Triggers 3.8s Hyper-Turbo!
    let megaDirty = false;
    for (let i = 0; i < this.megaMounds.length; i++) {
      const m = this.megaMounds[i];
      if (m.amount <= 0.04) continue;
      const dSq = (m.x - this.posX) * (m.x - this.posX) + (m.z - this.posZ) * (m.z - this.posZ);
      const dBSq = (m.x - bx) * (m.x - bx) + (m.z - bz) * (m.z - bz);
      const hitRad = bladeRadius + m.radius * 0.9;
      if (Math.min(dSq, dBSq) <= hitRad * hitRad) {
        m.amount = 0;
        megaDirty = true;
        this.moundsClearedCount += 1;
        this.hyperTurboTimer = 3.8;
        this.nitroCharge = 100;
        this.shakeIntensity = 0.58;
        this.combo = Math.min(maxComboCap, this.combo + 2);
        this.comboTimer = driftHoldBonus + 1.5;

        const megaBonus = Math.max(95, Math.round(135 * yieldMult * moundBonusMult));
        this.runCoins += megaBonus;
        this.save.coins += megaBonus;
        this.save.totalCoinsEarned += megaBonus;

        for (let k = 0; k < 28; k++) {
          const ang = (k / 28) * Math.PI * 2;
          const spd = 4 + Math.random() * 6.5;
          this.spawnSpray(
            m.x,
            0.85,
            m.z,
            Math.cos(ang) * spd,
            3.5 + Math.random() * 4.0,
            Math.sin(ang) * spd,
            true
          );
        }

        this.audio.playMegaExplosion();
        this.showBanner(s.hyperTurboBanner(megaBonus), 'gold', 2.2);
      }
    }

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
      this.comboStepAccum += newlyClearedThisFrame * (this.isDrifting || isHyper ? 2 : 1);
      if (this.comboStepAccum >= 26) {
        this.comboStepAccum = 0;
        this.combo = Math.min(maxComboCap, this.combo + 1);
      }
      this.comboTimer = driftHoldBonus;
      this.save.bestCombo = Math.max(this.save.bestCombo, this.combo);

      const comboBonusStep = 0.14 + ((u.comboMultiplier ?? 1) - 1) * 0.025;
      // Scale earnings proportionally from 128x128 resolution (~0.55x of old 36x36 count per meter)
      const earned = Math.max(1, Math.round(newlyClearedThisFrame * 0.35 * yieldMult * (1 + (this.combo - 1) * comboBonusStep)));
      this.runCoins += earned;
      this.save.coins += earned;
      this.save.totalCoinsEarned += earned;
      if (this.isDrifting) {
        this.driftCoinsEarned += earned;
        if (this.combo >= 3 && Math.random() < 0.14) {
          this.showBanner(s.driftComboBanner(this.combo, earned), 'cyan', 1.0);
        }
      }
      if (newlyClearedThisFrame >= 2) {
        this.audio.playClearPop(0.85 + Math.min(0.6, this.combo * 0.06));
      }
    }

    if (moundsDirty) {
      this.syncMoundInstances();
    }
    if (megaDirty) {
      this.syncMegaMoundInstances();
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

    // Level Completion Check (>= 97% cleared -> Auto-Clean remaining crumbs & Unlock Next Level!)
    const clearedPct = this.activeCellCount > 0 ? Math.min(100, Math.round((this.clearedCells / this.activeCellCount) * 100)) : 0;
    this.save.bestClearedPct = Math.max(this.save.bestClearedPct, clearedPct);
    if (clearedPct >= 97) {
      this.alphaCtx.fillStyle = '#000000';
      this.alphaCtx.fillRect(0, 0, ALPHA_RES, ALPHA_RES);
      this.alphaMapTex.needsUpdate = true;
      this.clearedCells = this.activeCellCount;

      const reward = Math.round(this.levelCfg.completionReward * (1 + spec.payoutBonusPct / 200));
      this.levelReward = reward;
      this.runCoins += reward;
      this.save.coins += reward;
      this.save.totalCoinsEarned += reward;
      this.save.roundsCompleted += 1;
      this.save.bestClearedPct = 100;

      const curLevel = this.levelCfg.level;
      const curUnlocked = this.save.unlockedLevels[mode.id] ?? 1;
      if (curLevel >= curUnlocked && curUnlocked < MAX_LEVEL) {
        this.save.unlockedLevels[mode.id] = curUnlocked + 1;
      }

      this.levelCompleted = true;
      this.gameState = 'roundComplete';
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
      this.audio.playWaveComplete();
      this.audio.updateEngine(false, 0, false, false, false);
      writeSave(this.save);
      this.emitHud();
      return;
    }

    // Nearest Remaining Target Arrow Calculation when >= 85% cleared
    if (clearedPct >= 85) {
      let bestDistSq = Infinity;
      let bestX = 0;
      let bestZ = 0;
      const span = this.arenaHalf * 2;
      const cellStep = span / MASK_RES;

      for (let gz = 0; gz < MASK_RES; gz += 2) {
        const wz = -this.arenaHalf + (gz + 0.5) * cellStep;
        const rowOffset = gz * MASK_RES;
        for (let gx = 0; gx < MASK_RES; gx += 2) {
          if (this.maskGrid[rowOffset + gx] !== 1) continue;
          const wx = -this.arenaHalf + (gx + 0.5) * cellStep;
          const dSq = (wx - this.posX) * (wx - this.posX) + (wz - this.posZ) * (wz - this.posZ);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestX = wx;
            bestZ = wz;
          }
        }
      }
      for (let i = 0; i < this.mounds.length; i++) {
        const m = this.mounds[i];
        if (m.amount <= 0.04) continue;
        const dSq = (m.x - this.posX) * (m.x - this.posX) + (m.z - this.posZ) * (m.z - this.posZ);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestX = m.x;
          bestZ = m.z;
        }
      }
      if (bestDistSq < Infinity) {
        const dx = bestX - this.posX;
        const dz = bestZ - this.posZ;
        this.camera.getWorldDirection(_camFwd);
        _camFwd.y = 0;
        _camFwd.normalize();
        _camRight.set(-_camFwd.z, 0, _camFwd.x);
        const rightComp = dx * _camRight.x + dz * _camRight.z;
        const fwdComp = dx * _camFwd.x + dz * _camFwd.z;
        this.nearestTargetAngle = Math.atan2(rightComp, fwdComp);
        this.nearestTargetDist = Math.round(Math.sqrt(bestDistSq));
      } else {
        this.nearestTargetAngle = null;
        this.nearestTargetDist = null;
      }
    } else {
      this.nearestTargetAngle = null;
      this.nearestTargetDist = null;
    }

    this.updateParticles(dt, mode.particleHex);

    // Camera Mode Offset + Dynamic Hyper-Turbo FOV Boost + Gentle Screen Shake
    const camMode = this.save.settings.cameraMode;
    const offX = camMode === 'close' ? 13.5 : camMode === 'wide' ? 24.5 : 18.5;
    const offY = camMode === 'close' ? 15.5 : camMode === 'wide' ? 28.5 : 22.0;
    const offZ = camMode === 'close' ? 14.5 : camMode === 'wide' ? 26.0 : 19.5;
    const baseFov = camMode === 'close' ? 40 : camMode === 'wide' ? 42 : 38;
    const targetFov = baseFov + (isHyper ? 11.5 : this.nitroActive ? 4.5 : 0);

    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 7, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 10, dt);
    const sx = this.shakeIntensity > 0.006 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
    const sy = this.shakeIntensity > 0.006 ? (Math.random() - 0.5) * this.shakeIntensity * 0.7 : 0;
    const sz = this.shakeIntensity > 0.006 ? (Math.random() - 0.5) * this.shakeIntensity : 0;

    _vec3A.set(this.posX + offX + sx, offY + sy, this.posZ + offZ + sz);
    _vec3B.set(this.posX + fx * 2.5 + sx * 0.4, 0.6 + sy * 0.4, this.posZ + fz * 2.5 + sz * 0.4);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _vec3A.x, 7.0, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _vec3A.y, 7.0, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _vec3A.z, 7.0, dt);
    this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, _vec3B.x, 9.0, dt);
    this.camTarget.y = THREE.MathUtils.damp(this.camTarget.y, _vec3B.y, 9.0, dt);
    this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, _vec3B.z, 9.0, dt);
    this.camera.lookAt(this.camTarget);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.levelCompleted = false;
      this.levelReward = 0;
      this.gameState = 'roundComplete';
      this.save.roundsCompleted += 1;
      this.audio.updateEngine(false, 0, false, false, false);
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
    this.audio.updateEngine(true, Math.min(1, speedMag / topSpeed), this.nitroActive, isHeavy, isHyper);
  }

  private spawnSpray(x: number, y: number, z: number, vx: number, vy: number, vz: number, isHyper: boolean) {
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
        slot.life = isHyper ? 0.72 : 0.55;
        slot.maxLife = slot.life;
        slot.isHyper = isHyper;
        this.particleCursor = (idx + 1) % MAX_PARTICLES;
        return;
      }
    }
  }

  private updateParticles(dt: number, colorHex: string) {
    let activeCount = 0;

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

      const sc = Math.max(0.18, (p.life / p.maxLife) * (p.isHyper ? 1.45 : 1.0));
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.set(sc, sc, sc);
      _dummy.rotation.set(p.life * 5, p.life * 4, 0);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(activeCount, _dummy.matrix);
      _color.set(p.isHyper ? (activeCount % 2 === 0 ? '#fde047' : '#38bdf8') : colorHex);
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
    const clearedPct =
      this.activeCellCount > 0 ? Math.min(100, Math.round((this.clearedCells / this.activeCellCount) * 100)) : 0;
    const speedKmh = Math.round(Math.hypot(this.velX, this.velZ) * 4.2);
    const level = this.levelCfg?.level ?? this.getCurrentLevel();
    const unlockedLevel = this.save.unlockedLevels[this.save.selectedMode] ?? 1;

    this.onHudUpdate({
      language: this.save.language,
      gameState: this.gameState,
      modeId: this.save.selectedMode,
      level,
      maxLevel: MAX_LEVEL,
      unlockedLevel,
      levelCompleted: this.levelCompleted,
      levelReward: this.levelReward,
      vehicleId: this.save.selectedVehicle,
      previewVehicleId: this.previewVehicleId,
      coins: this.save.coins,
      runCoins: this.runCoins,
      clearedPct,
      targetPct: 97,
      moundsCleared: this.moundsClearedCount,
      moundsTotal: this.mounds.length + this.megaMounds.length,
      speedKmh,
      combo: this.combo,
      comboTimerRatio: Math.max(0, Math.min(1, this.comboTimer / 3.2)),
      drifting: this.isDrifting,
      nitroCharge: Math.round(this.nitroCharge),
      nitroActive: this.nitroActive,
      hyperTurboActive: this.hyperTurboTimer > 0,
      hyperTurboTimeLeft: Number(this.hyperTurboTimer.toFixed(1)),
      nearestTargetAngle: this.nearestTargetAngle,
      nearestTargetDist: this.nearestTargetDist,
      beaconActive: this.beaconActive,
      timeRemaining: Math.ceil(this.timeRemaining),
      stormWave: level,
      muted: this.save.muted,
      activeMissions: this.activeMissions.map((m) => ({ ...m })),
      bannerText: this.bannerText,
      bannerTone: this.bannerTone,
      settings: { ...this.save.settings },
      save: {
        ...this.save,
        unlockedLevels: { ...this.save.unlockedLevels },
        selectedLevels: { ...this.save.selectedLevels },
        upgrades: { ...this.save.upgrades },
        mods: { ...this.save.mods },
        settings: { ...this.save.settings },
      },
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
    this.alphaMapTex.dispose();
    this.surfaceCoverMesh.geometry.dispose();
    (this.surfaceCoverMesh.material as THREE.Material).dispose();
    this.moundMesh.geometry.dispose();
    (this.moundMesh.material as THREE.Material).dispose();
    this.megaMoundMesh.geometry.dispose();
    (this.megaMoundMesh.material as THREE.Material).dispose();
    this.megaRingMesh.geometry.dispose();
    (this.megaRingMesh.material as THREE.Material).dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.weatherPoints.geometry.dispose();
    (this.weatherPoints.material as THREE.Material).dispose();
    this.envTexture?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.audio.dispose();
  }
}
