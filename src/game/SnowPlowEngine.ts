import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ProceduralAudio } from './audio';
import {
  TruckRig,
  createAlpineBuilding,
  createContactShadowTexture,
  createOuterValleyBackdrop,
  createOverdriveCrateMesh,
  createPineTreesInstanced,
  createSnowdriftMesh,
  createSnowplowTruck,
  createStreetLamps,
  createTownBaseTexture,
  createTownMonument,
  createTownTerrainMesh,
  createWoodenBridge,
} from './models';
import { SnowField } from './snowField';
import {
  GARAGE_PAD,
  ObstacleCollider,
  SNOW_WORLD_SPAN,
  TOWN_BRIDGES,
  TOWN_BUILDINGS,
  TOWN_LAMPS,
  WORLD_PLAY_BOUND,
  generateDriftPositions,
  generateTownLayout,
} from './townMap';
import {
  GameHudSnapshot,
  GameScreen,
  PersistentSave,
  ShiftConfig,
  ShiftMission,
  TRUCK_PAINTS,
  UPGRADE_DEFINITIONS,
  UpgradeKey,
  VEHICLES,
  VehicleDefinition,
  VehicleId,
  createDefaultSave,
  getShiftConfig,
  getUpgradeCost,
  loadSave,
  persistSave,
} from './types';

interface SnowParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  isGold: boolean;
}

interface Flake {
  x: number;
  y: number;
  z: number;
  speed: number;
  swayPhase: number;
  scale: number;
}

interface SmokePuff {
  x: number;
  y: number;
  z: number;
  age: number;
  maxAge: number;
  originX: number;
  originZ: number;
  originY: number;
}

interface BonusDrift {
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  isGolden: boolean;
  bobPhase: number;
}

interface OverdriveCrate {
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  phase: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SnowPlowEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: GameHudSnapshot) => void;
  private onContextIssue: (lost: boolean) => void;

  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.OrthographicCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.FogExp2;

  private snowField!: SnowField;
  private truck!: TruckRig;
  private contactShadowTex!: THREE.CanvasTexture;
  private audio = new ProceduralAudio();

  private colliders: ObstacleCollider[] = [];
  private bonusDrifts: BonusDrift[] = [];
  private overdriveCrates: OverdriveCrate[] = [];
  private driftGroup = new THREE.Group();
  private crateGroup = new THREE.Group();
  private garageRing!: THREE.Mesh;

  // Particle pools
  private sprayInst!: THREE.InstancedMesh;
  private sprayPool: SnowParticle[] = [];
  private flakeInst!: THREE.InstancedMesh;
  private flakes: Flake[] = [];
  private smokeInst!: THREE.InstancedMesh;
  private smokePuffs: SmokePuff[] = [];

  // Persistent state & current shift
  private save: PersistentSave;
  private screen: GameScreen = 'title';
  private shiftConfig: ShiftConfig;
  private timeRemaining = 95;
  private shiftEndHandled = false;
  private lastShiftBonus = 0;
  private lastShiftPerfection = false;
  private targetMilestoneShown = false;

  // Vehicle physics state
  private posX = -22;
  private posZ = -10;
  private vx = 0;
  private vz = 0;
  private heading = Math.PI * 0.5; // facing East onto Main/North spur
  private steerAngle = 0;
  private wheelSpin = 0;
  private bodyRoll = 0;
  private bodyPitch = 0;
  private squashY = 1;
  private boostCharge = 100;
  private isBoosting = false;
  private overdriveRemaining = 0;
  private isDrifting = false;
  private wasDrifting = false;
  private hitstopTimer = 0;
  private shakeIntensity = 0;

  // Combo, Missions & Event Banner state
  private comboMultiplier = 1;
  private comboPoints = 0;
  private comboTimer = 0;
  private comboMaxTime = 2.6;
  private comboChimeStep = 0;
  private missions: ShiftMission[] = [];
  private cellsClearedInShift = 0;
  private cratesCollectedInShift = 0;
  private maxComboInShift = 1;
  private eventBanner: string | null = null;
  private eventBannerTimer = 0;

  // Offscreen mini-map buffer
  private radarBufferCanvas: HTMLCanvasElement;
  private radarBufferCtx: CanvasRenderingContext2D;
  private radarImgData: ImageData;

  // Camera damping state
  private camTargetX = -12;
  private camTargetZ = 0;
  private camFrustumHeight = 25;
  private titleOrbitAngle = 0.65;

  // Input state
  private keysHeld = new Set<string>();
  private touchInput = { throttle: 0, steer: 0, handbrake: false, boost: false };
  private frameId = 0;
  private lastTime = performance.now();
  private lastHudPush = 0;
  private disposed = false;
  private elapsed = 0;

  // Reusable scratch objects (zero GC)
  private readonly _dummy = new THREE.Object3D();
  private readonly _color = new THREE.Color();
  private readonly _camPos = new THREE.Vector3();
  private readonly _isoDir = new THREE.Vector3(1, 0.88, 1).normalize();

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundResize: () => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: GameHudSnapshot) => void,
    onContextIssue: (lost: boolean) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextIssue = onContextIssue;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.save = loadSave();
    this.audio.setMuted(this.save.muted);
    this.shiftConfig = getShiftConfig(this.save.highestShift);

    this.radarBufferCanvas = document.createElement('canvas');
    this.radarBufferCanvas.width = 80;
    this.radarBufferCanvas.height = 80;
    this.radarBufferCtx = this.radarBufferCanvas.getContext('2d')!;
    this.radarImgData = this.radarBufferCtx.createImageData(80, 80);

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.handleBlur.bind(this);
    this.boundResize = this.handleResize.bind(this);

    this.initScene();
    this.setupShift(this.save.highestShift, false);
    this.attachEvents();
    this.pushHudSnapshot(true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.scheduleNextFrame();
  }

  private initScene(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.onContextIssue(true);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.onContextIssue(false);
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.shiftConfig.skyHex);
    this.fog = new THREE.FogExp2(this.shiftConfig.fogHex, 0.0068);
    this.scene.fog = this.fog;

    // Mandatory studio environment map for metallic/clearcoat reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Orthographic Isometric Camera
    const halfH = this.camFrustumHeight * 0.5;
    this.camera = new THREE.OrthographicCamera(
      -halfH * aspect,
      halfH * aspect,
      halfH,
      -halfH,
      1,
      240,
    );
    this.camera.position.set(42, 38, 42);
    this.camera.lookAt(0, 0, 0);

    // Warm Key Sun + Cool Hemisphere Fill
    this.hemiLight = new THREE.HemisphereLight(
      this.shiftConfig.hemiSkyHex,
      this.shiftConfig.hemiGroundHex,
      this.shiftConfig.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(this.shiftConfig.sunHex, this.shiftConfig.sunIntensity);
    this.sunLight.position.set(36, 52, 26);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 140;
    const d = 48;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // SnowField & Town Terrain
    this.snowField = new SnowField();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const baseTex = createTownBaseTexture(maxAniso);
    const terrainMesh = createTownTerrainMesh(baseTex, this.snowField.texture);
    this.scene.add(terrainMesh);
    this.scene.add(createOuterValleyBackdrop(maxAniso));

    // Buildings, Monument, Bridges, Streetlamps, Pines
    const { trees, colliders } = generateTownLayout();
    this.colliders = colliders;

    for (const b of TOWN_BUILDINGS) {
      this.scene.add(createAlpineBuilding(b));
    }
    this.scene.add(createTownMonument());
    for (const br of TOWN_BRIDGES) {
      this.scene.add(createWoodenBridge(br));
    }
    this.scene.add(createStreetLamps(TOWN_LAMPS));
    this.scene.add(createPineTreesInstanced(trees));

    // Glowing Garage Service Ring
    this.garageRing = new THREE.Mesh(
      new THREE.RingGeometry(3.5, 4.1, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    );
    this.garageRing.rotation.x = -Math.PI / 2;
    this.garageRing.position.set(GARAGE_PAD.x, 0.07, GARAGE_PAD.z);
    this.scene.add(this.garageRing);

    // Bonus snowdrifts & Overdrive crates containers
    this.scene.add(this.driftGroup);
    this.scene.add(this.crateGroup);

    // Hero Snowplow Truck
    this.contactShadowTex = createContactShadowTexture();
    this.rebuildTruckRig();

    // Pooled InstancedMesh Particle Systems
    this.initParticlePools();
  }

  private initParticlePools(): void {
    // 1. Snow spray / chunks + gold bonus pops (180 instances)
    const sprayGeo = new THREE.DodecahedronGeometry(0.18, 0);
    const sprayMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.75,
      metalness: 0.05,
    });
    const sprayMax = 180;
    this.sprayInst = new THREE.InstancedMesh(sprayGeo, sprayMat, sprayMax);
    this.sprayInst.frustumCulled = false;
    this.sprayInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(sprayMax * 3), 3);
    for (let i = 0; i < sprayMax; i++) {
      this.sprayPool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        isGold: false,
      });
      this._dummy.position.set(0, -50, 0);
      this._dummy.scale.setScalar(0.001);
      this._dummy.updateMatrix();
      this.sprayInst.setMatrixAt(i, this._dummy.matrix);
      this.sprayInst.setColorAt(i, this._color.setHex(0xf4f9ff));
    }
    this.sprayInst.instanceMatrix.needsUpdate = true;
    this.sprayInst.instanceColor.needsUpdate = true;
    this.scene.add(this.sprayInst);

    // 2. Falling alpine snowflakes (300 instances)
    const flakeGeo = new THREE.OctahedronGeometry(0.11, 0);
    const flakeMat = new THREE.MeshBasicMaterial({
      color: 0xf8fbff,
      transparent: true,
      opacity: 0.82,
    });
    const flakeCount = 300;
    this.flakeInst = new THREE.InstancedMesh(flakeGeo, flakeMat, flakeCount);
    this.flakeInst.frustumCulled = false;
    for (let i = 0; i < flakeCount; i++) {
      this.flakes.push({
        x: (Math.random() - 0.5) * 85,
        y: Math.random() * 24,
        z: (Math.random() - 0.5) * 85,
        speed: 2.2 + Math.random() * 2.4,
        swayPhase: Math.random() * Math.PI * 2,
        scale: 0.65 + Math.random() * 0.85,
      });
    }
    this.scene.add(this.flakeInst);

    // 3. Cozy chimney smoke puffs (42 instances)
    const smokeGeo = new THREE.DodecahedronGeometry(0.32, 1);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 1,
      transparent: true,
      opacity: 0.45,
    });
    const chimneyOrigins = TOWN_BUILDINGS.slice(0, 7).map((b) => {
      const cos = Math.cos(b.rotationY);
      const sin = Math.sin(b.rotationY);
      const lx = b.width * 0.28;
      const lz = -b.depth * 0.18;
      return {
        x: b.x + lx * cos + lz * sin,
        y: 0.55 + b.height * 0.58 + b.height * 0.5 * 0.55 + 0.9,
        z: b.z - lx * sin + lz * cos,
      };
    });
    const smokeCount = chimneyOrigins.length * 6;
    this.smokeInst = new THREE.InstancedMesh(smokeGeo, smokeMat, smokeCount);
    this.smokeInst.frustumCulled = false;
    for (let i = 0; i < smokeCount; i++) {
      const origin = chimneyOrigins[i % chimneyOrigins.length];
      this.smokePuffs.push({
        x: origin.x,
        y: origin.y,
        z: origin.z,
        age: (i / smokeCount) * 3.6,
        maxAge: 3.6,
        originX: origin.x,
        originY: origin.y,
        originZ: origin.z,
      });
    }
    this.scene.add(this.smokeInst);
  }

  private showBanner(text: string, duration = 2.4): void {
    this.eventBanner = text;
    this.eventBannerTimer = duration;
  }

  private buildShiftMissions(shiftNum: number, driftTotal: number, crateTotal: number): ShiftMission[] {
    const rewardBase = Math.round(55 * this.shiftConfig.payoutMultiplier);
    const driftGoal = Math.min(driftTotal, Math.max(4, Math.round(driftTotal * 0.55)));
    const comboGoal = Math.min(5.0, Number((2.2 + Math.min(5, shiftNum - 1) * 0.35).toFixed(1)));
    const clearGoal = Math.min(95, this.shiftConfig.targetPercent + 8);
    const crateGoal = Math.min(crateTotal, 2);

    const pool: ShiftMission[] = [
      {
        id: 'drifts',
        label: `Smash ${driftGoal} Snowdrifts`,
        current: 0,
        target: driftGoal,
        rewardCoins: rewardBase,
        completed: false,
      },
      {
        id: 'combo',
        label: `Hit x${comboGoal.toFixed(1)} Drift Combo`,
        current: 1,
        target: comboGoal,
        rewardCoins: Math.round(rewardBase * 1.15),
        completed: false,
      },
      {
        id: 'clear',
        label: `Clear ${clearGoal}% of Roads`,
        current: 0,
        target: clearGoal,
        rewardCoins: Math.round(rewardBase * 1.3),
        completed: false,
      },
      {
        id: 'crates',
        label: `Grab ${crateGoal} Overdrive Crates`,
        current: 0,
        target: crateGoal,
        rewardCoins: rewardBase,
        completed: false,
      },
    ];

    // Rotate 3 missions cleanly per shift
    const offset = (shiftNum - 1) % pool.length;
    return [
      pool[offset % pool.length],
      pool[(offset + 1) % pool.length],
      pool[(offset + 2) % pool.length],
    ];
  }

  private setupShift(shiftNum: number, resetCamera: boolean): void {
    this.shiftConfig = getShiftConfig(shiftNum);
    const extraTime = (this.save.upgrades.shiftClock - 1) * 8;
    this.timeRemaining = this.shiftConfig.durationSec + extraTime;
    this.shiftEndHandled = false;
    this.lastShiftBonus = 0;
    this.lastShiftPerfection = false;
    this.targetMilestoneShown = false;
    this.overdriveRemaining = 0;
    this.cellsClearedInShift = 0;
    this.cratesCollectedInShift = 0;
    this.maxComboInShift = 1;
    this.eventBanner = null;
    this.eventBannerTimer = 0;

    // Atmosphere & lighting for this shift
    (this.scene.background as THREE.Color).set(this.shiftConfig.skyHex);
    this.fog.color.set(this.shiftConfig.fogHex);
    this.sunLight.color.set(this.shiftConfig.sunHex);
    this.sunLight.intensity = this.shiftConfig.sunIntensity;
    this.hemiLight.color.set(this.shiftConfig.hemiSkyHex);
    this.hemiLight.groundColor.set(this.shiftConfig.hemiGroundHex);
    this.hemiLight.intensity = this.shiftConfig.hemiIntensity;

    const nightFactor = shiftNum % 3 === 0 ? 1.55 : 0.75;
    this.truck.headlightLeft.intensity = 3.2 * nightFactor;
    this.truck.headlightRight.intensity = 3.2 * nightFactor;

    // Snow grid reset
    this.snowField.resetForShift(this.shiftConfig.snowDepth);

    // Clear old bonus drifts & crates
    while (this.driftGroup.children.length > 0) {
      this.driftGroup.remove(this.driftGroup.children[0]);
    }
    while (this.crateGroup.children.length > 0) {
      this.crateGroup.remove(this.crateGroup.children[0]);
    }
    this.bonusDrifts = [];
    this.overdriveCrates = [];

    const totalSpawns =
      this.shiftConfig.driftCount + this.shiftConfig.goldenDriftCount + this.shiftConfig.overdriveCrateCount;
    const allCoords = generateDriftPositions(totalSpawns, shiftNum);
    const driftCoords = allCoords.slice(0, this.shiftConfig.driftCount + this.shiftConfig.goldenDriftCount);
    const crateCoords = allCoords.slice(driftCoords.length);

    driftCoords.forEach((c, idx) => {
      const isGolden = idx < this.shiftConfig.goldenDriftCount;
      const mesh = createSnowdriftMesh(isGolden);
      mesh.position.set(c.x, 0.12, c.z);
      this.driftGroup.add(mesh);
      this.bonusDrifts.push({
        mesh,
        x: c.x,
        z: c.z,
        collected: false,
        isGolden,
        bobPhase: Math.random() * Math.PI * 2,
      });
    });

    crateCoords.forEach((c) => {
      const mesh = createOverdriveCrateMesh();
      mesh.position.set(c.x, 0.08, c.z);
      this.crateGroup.add(mesh);
      this.overdriveCrates.push({
        mesh,
        x: c.x,
        z: c.z,
        collected: false,
        phase: Math.random() * Math.PI * 2,
      });
    });

    this.missions = this.buildShiftMissions(
      shiftNum,
      this.bonusDrifts.length,
      this.overdriveCrates.length,
    );

    // Place truck right outside the Plow Garage facing onto the road
    this.posX = -22;
    this.posZ = -15;
    this.vx = 0;
    this.vz = 0;
    this.heading = Math.PI * 0.5;
    this.steerAngle = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.squashY = 1;
    this.boostCharge = 100;
    this.isBoosting = false;
    this.isDrifting = false;
    this.wasDrifting = false;
    this.comboMultiplier = 1;
    this.comboPoints = 0;
    this.comboTimer = 0;
    this.comboChimeStep = 0;
    this.comboMaxTime = 2.6 + (this.save.upgrades.driftMagnet - 1) * 0.4;

    this.truck.root.position.set(this.posX, 0, this.posZ);
    this.truck.root.rotation.y = this.heading;

    if (resetCamera) {
      this.camTargetX = this.posX;
      this.camTargetZ = this.posZ;
    }
  }

  public startNewShift(shiftNum?: number): void {
    this.audio.ensureStarted();
    const targetShift = shiftNum ?? this.save.highestShift;
    this.setupShift(targetShift, true);
    this.screen = 'playing';
    this.pushHudSnapshot(true);
  }

  public setScreen(next: GameScreen): void {
    this.audio.ensureStarted();
    this.screen = next;
    if (next !== 'playing') {
      this.keysHeld.clear();
      this.touchInput.throttle = 0;
      this.touchInput.steer = 0;
      this.touchInput.handbrake = false;
      this.touchInput.boost = false;
      this.audio.updateContinuous(false, 0, 0, 0, false);
    }
    this.pushHudSnapshot(true);
  }

  public togglePause(): void {
    if (this.screen === 'playing') {
      this.setScreen('paused');
    } else if (this.screen === 'paused' || this.screen === 'shop') {
      this.setScreen('playing');
    }
  }

  public toggleShop(): void {
    if (this.screen === 'playing') {
      this.setScreen('shop');
    } else if (this.screen === 'shop') {
      this.setScreen('playing');
    }
  }

  public toggleMute(): void {
    this.audio.ensureStarted();
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    persistSave(this.save);
    this.pushHudSnapshot(true);
  }

  public buyUpgrade(key: UpgradeKey): boolean {
    this.audio.ensureStarted();
    const def = UPGRADE_DEFINITIONS.find((u) => u.key === key);
    if (!def) return false;
    const currentLvl = this.save.upgrades[key];
    if (currentLvl >= def.maxLevel) return false;
    const cost = getUpgradeCost(def, currentLvl);
    if (this.save.coins < cost) return false;

    this.save.coins -= cost;
    this.save.upgrades[key] = currentLvl + 1;
    if (key === 'bladeWidth') {
      this.truck.setBladeLevel(this.save.upgrades.bladeWidth);
    }
    persistSave(this.save);
    this.audio.playUpgradePurchase();
    this.pushHudSnapshot(true);
    return true;
  }

  private rebuildTruckRig(): void {
    if (this.truck) {
      this.scene.remove(this.truck.root);
      this.truck.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          const mat = m.material;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat?.dispose();
        }
      });
    }
    const paint = TRUCK_PAINTS.find((p) => p.id === this.save.selectedPaint) ?? TRUCK_PAINTS[0];
    this.truck = createSnowplowTruck(
      this.save.selectedVehicle,
      paint.hex,
      paint.accentHex,
      this.contactShadowTex,
    );
    this.truck.setBladeLevel(this.save.upgrades.bladeWidth);
    this.truck.root.position.set(this.posX, 0, this.posZ);
    this.truck.root.rotation.y = this.heading;
    const nightFactor =
      this.shiftConfig.shiftNumber % 4 === 3 || this.shiftConfig.shiftNumber % 4 === 0 ? 1.55 : 0.7;
    this.truck.headlightLeft.intensity = 3.2 * nightFactor;
    this.truck.headlightRight.intensity = 3.2 * nightFactor;
    this.scene.add(this.truck.root);
  }

  private getActiveVehicleDef(): VehicleDefinition {
    return VEHICLES.find((v) => v.id === this.save.selectedVehicle) ?? VEHICLES[0];
  }

  public selectOrBuyVehicle(vehicleId: VehicleId): boolean {
    this.audio.ensureStarted();
    const vehicle = VEHICLES.find((v) => v.id === vehicleId);
    if (!vehicle) return false;

    if (!this.save.unlockedVehicles.includes(vehicleId)) {
      if (this.save.coins < vehicle.cost) return false;
      this.save.coins -= vehicle.cost;
      this.save.unlockedVehicles.push(vehicleId);
      this.audio.playUpgradePurchase();
    } else {
      this.audio.playComboTick(5);
    }

    this.save.selectedVehicle = vehicleId;
    this.rebuildTruckRig();
    persistSave(this.save);
    this.pushHudSnapshot(true);
    return true;
  }

  public selectOrBuyPaint(paintId: string): boolean {
    this.audio.ensureStarted();
    const paint = TRUCK_PAINTS.find((p) => p.id === paintId);
    if (!paint) return false;

    if (!this.save.unlockedPaints.includes(paintId)) {
      if (this.save.coins < paint.cost) return false;
      this.save.coins -= paint.cost;
      this.save.unlockedPaints.push(paintId);
      this.audio.playUpgradePurchase();
    } else {
      this.audio.playComboTick(4);
    }

    this.save.selectedPaint = paintId;
    this.truck.setPaint(paint.hex, paint.accentHex);
    persistSave(this.save);
    this.pushHudSnapshot(true);
    return true;
  }

  public resetCareerProgress(): void {
    const muted = this.save.muted;
    this.save = createDefaultSave();
    this.save.muted = muted;
    this.rebuildTruckRig();
    persistSave(this.save);
    this.startNewShift(1);
  }

  public getSaveSnapshot(): PersistentSave {
    return {
      ...this.save,
      upgrades: { ...this.save.upgrades },
      unlockedPaints: [...this.save.unlockedPaints],
      unlockedVehicles: [...this.save.unlockedVehicles],
      stats: { ...this.save.stats },
    };
  }

  private attachEvents(): void {
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    window.addEventListener('resize', this.boundResize);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (this.screen === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startNewShift(this.save.highestShift);
      return;
    }

    if (code === 'Escape') {
      if (this.screen === 'playing' || this.screen === 'paused' || this.screen === 'shop') {
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyB' || code === 'Tab') {
      if (this.screen === 'playing' || this.screen === 'shop') {
        e.preventDefault();
        this.toggleShop();
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'KeyH' && this.screen === 'playing') {
      this.audio.ensureStarted();
      this.audio.playHorn();
    }

    if (this.screen === 'playing') {
      this.audio.ensureStarted();
    }

    this.keysHeld.add(code);
  }

  public setTouchInput(
    partial: Partial<{ throttle: number; steer: number; handbrake: boolean; boost: boolean }>,
  ): void {
    this.audio.ensureStarted();
    Object.assign(this.touchInput, partial);
  }

  public honkHorn(): void {
    this.audio.ensureStarted();
    this.audio.playHorn();
    this.squashY = 0.91;
    this.spawnSprayBurst(this.posX, 0.85, this.posZ, 10, false);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  private handleBlur(): void {
    this.keysHeld.clear();
    this.touchInput.throttle = 0;
    this.touchInput.steer = 0;
    this.touchInput.handbrake = false;
    this.touchInput.boost = false;
    this.audio.updateContinuous(false, 0, 0, 0, false);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height);
    this.updateCameraProjection(width / height);
  }

  private updateCameraProjection(aspect: number): void {
    const minAspect = 1.05;
    const scaleUp = aspect < minAspect ? minAspect / Math.max(0.42, aspect) : 1;
    const halfH = this.camFrustumHeight * 0.5 * scaleUp;
    this.camera.left = -halfH * aspect;
    this.camera.right = halfH * aspect;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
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

  private tick(): void {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    if (this.screen === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.stepGameplay(dt);
      }
    } else {
      this.stepIdleVisuals(dt);
    }

    this.stepParticles(dt);
    this.stepCamera(dt);
    this.snowField.syncTextureIfNeeded();

    this.renderer.render(this.scene, this.camera);

    if (now - this.lastHudPush > 75) {
      this.pushHudSnapshot(false);
    }

    this.scheduleNextFrame();
  }

  private stepIdleVisuals(dt: number): void {
    this.titleOrbitAngle += dt * 0.14;
    this.truck.beaconPivot.rotation.y += dt * 5.2;
    this.garageRing.rotation.z += dt * 0.6;
    for (const bd of this.bonusDrifts) {
      if (!bd.collected) {
        bd.mesh.children[bd.mesh.children.length - 1].rotation.y += dt * 2.1;
      }
    }
    for (const cr of this.overdriveCrates) {
      if (!cr.collected) {
        cr.mesh.children[cr.mesh.children.length - 1].rotation.z += dt * 2.4;
      }
    }
  }

  private updateMissions(clearedPct: number, driftsSmashed: number): void {
    for (const m of this.missions) {
      if (m.completed) continue;
      if (m.id === 'drifts') m.current = driftsSmashed;
      else if (m.id === 'combo') m.current = Number(this.maxComboInShift.toFixed(1));
      else if (m.id === 'clear') m.current = Math.round(clearedPct);
      else if (m.id === 'crates') m.current = this.cratesCollectedInShift;

      if (m.current >= m.target) {
        m.completed = true;
        this.addCoins(m.rewardCoins);
        this.audio.playComboBank(3.5);
        this.showBanner(`Contract Complete: ${m.label} (+$${m.rewardCoins})`, 2.6);
      }
    }
  }

  private stepGameplay(dt: number): void {
    // Event banner timer
    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= dt;
      if (this.eventBannerTimer <= 0) {
        this.eventBanner = null;
      }
    }

    // Overdrive timer
    if (this.overdriveRemaining > 0) {
      this.overdriveRemaining = Math.max(0, this.overdriveRemaining - dt);
    }

    // Shift clock countdown
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    const clearedPct = this.snowField.getClearedPercent();

    if (!this.targetMilestoneShown && clearedPct >= this.shiftConfig.targetPercent) {
      this.targetMilestoneShown = true;
      this.audio.playComboBank(3.2);
      this.showBanner('Target Cleared! Keep plowing for 100% Perfection Bonus', 3.0);
    }

    if (clearedPct >= 99.4 && !this.shiftEndHandled) {
      this.finishShift(true, true);
      return;
    }

    if (this.timeRemaining <= 0 && !this.shiftEndHandled) {
      const passed = clearedPct >= this.shiftConfig.targetPercent;
      this.finishShift(passed, clearedPct >= 99.0);
      return;
    }

    // Inputs (keyboard + multi-touch combined)
    const keyThrottle =
      (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
      (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0);
    const keySteer =
      (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') ? 1 : 0) -
      (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') ? 1 : 0);
    const throttle = Math.max(-1, Math.min(1, keyThrottle + this.touchInput.throttle));
    const steerInput = Math.max(-1, Math.min(1, keySteer + this.touchInput.steer));
    const handbrake = this.keysHeld.has('Space') || this.touchInput.handbrake;
    const wantBoost =
      this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.touchInput.boost;

    // Upgrade & Vehicle stats
    const vehicle = this.getActiveVehicleDef();
    const engineLvl = this.save.upgrades.enginePower;
    const tireLvl = this.save.upgrades.driftTires;
    const bladeLvl = this.save.upgrades.bladeWidth;
    const saltLvl = this.save.upgrades.saltSpreader;
    const turboLvl = this.save.upgrades.turboBoost;
    const magnetLvl = this.save.upgrades.driftMagnet;
    const heatLvl = this.save.upgrades.heatedChassis;
    const inOverdrive = this.overdriveRemaining > 0;

    this.comboMaxTime = 2.6 + (magnetLvl - 1) * 0.4;

    const overdriveSpeedMult = inOverdrive ? 1.24 : 1.0;
    const maxSpeed = (16.5 + (engineLvl - 1) * 2.2) * vehicle.speedMult * overdriveSpeedMult;
    const accelRate = (24 + (engineLvl - 1) * 4.2) * vehicle.speedMult * overdriveSpeedMult;
    const bladeHalfWidth = 1.42 + (bladeLvl - 1) * 0.28 + vehicle.bladeBonusMeters * 0.5 + (inOverdrive ? 0.35 : 0);

    // Turbo boost handling
    if (wantBoost && (this.boostCharge > 2 || inOverdrive) && throttle >= 0) {
      this.isBoosting = true;
      if (!inOverdrive) {
        this.boostCharge = Math.max(0, this.boostCharge - dt * 34);
      }
    } else {
      this.isBoosting = false;
      const recharge = 12 + (turboLvl - 1) * 4.5;
      this.boostCharge = Math.min(100, this.boostCharge + dt * recharge);
    }

    const boostMult = this.isBoosting || inOverdrive ? 1.42 + (turboLvl - 1) * 0.14 : 1.0;

    // Vehicle forward/right axes
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    const rx = Math.cos(this.heading);
    const rz = -Math.sin(this.heading);

    // Decompose velocity into forward & lateral components
    let forwardSpeed = this.vx * fx + this.vz * fz;
    let lateralSpeed = this.vx * rx + this.vz * rz;

    // Snow resistance reduced by engine, heatedChassis, and vehicle crawler/hover spec
    const noseX = this.posX + fx * 2.45;
    const noseZ = this.posZ + fz * 2.45;
    const snowAhead = this.snowField.getSnowAtWorld(noseX, noseZ);
    const heatDragFactor = Math.max(0.25, 1 - (heatLvl - 1) * 0.18);
    const snowDrag =
      snowAhead *
      Math.max(0.0, (0.24 - (engineLvl - 1) * 0.032) * vehicle.snowDragMult * heatDragFactor);

    // Apply throttle & braking
    if (throttle > 0) {
      forwardSpeed += accelRate * boostMult * dt;
    } else if (throttle < 0) {
      if (forwardSpeed > 1.2) {
        forwardSpeed -= accelRate * 1.45 * dt;
      } else {
        forwardSpeed -= accelRate * 0.72 * dt;
      }
    } else {
      forwardSpeed *= Math.exp(-3.4 * dt);
    }

    if ((this.isBoosting || inOverdrive) && throttle === 0 && !handbrake) {
      forwardSpeed += accelRate * 0.9 * boostMult * dt;
    }

    forwardSpeed *= Math.exp(-snowDrag * dt);
    const capSpeed = maxSpeed * boostMult;
    forwardSpeed = Math.max(-capSpeed * 0.45, Math.min(capSpeed, forwardSpeed));

    // Steering & Drift Dynamics
    const speedFactor = Math.min(1, Math.hypot(this.vx, this.vz) / 4.0);
    const reverseSign = forwardSpeed >= -0.4 ? 1 : -1;
    const baseTurnRate = (2.65 + (tireLvl - 1) * 0.18) * vehicle.turnMult;
    const driftTurnBonus = handbrake ? 1.38 : 1.0;

    if (Math.abs(steerInput) > 0.01 && speedFactor > 0.04) {
      this.heading += steerInput * baseTurnRate * driftTurnBonus * speedFactor * reverseSign * dt;
    }

    // Recompute axes after heading rotation
    const nfx = Math.sin(this.heading);
    const nfz = Math.cos(this.heading);
    const nrx = Math.cos(this.heading);
    const nrz = -Math.sin(this.heading);

    // Reconstruct world velocity before lateral tire friction
    // Note: heading changed, so old velocity naturally produces lateral slip!
    const worldSpeed = Math.hypot(this.vx, this.vz);
    const prevVelX = this.vx;
    const prevVelZ = this.vz;

    // Blend heading alignment based on grip (low grip when handbraking or hard cornering at speed)
    const normalGrip = 8.5 + (tireLvl - 1) * 0.85;
    const driftGrip = 2.0 + (tireLvl - 1) * 0.2;
    const hardCorner = Math.abs(steerInput) > 0.5 && worldSpeed > 10.5;
    const lateralGrip = handbrake || hardCorner ? driftGrip : normalGrip;

    const currentForward = prevVelX * nfx + prevVelZ * nfz;
    const currentLateral = prevVelX * nrx + prevVelZ * nrz;

    // Blend forward speed smoothly with throttle change
    const nextForward = THREE.MathUtils.lerp(currentForward, forwardSpeed, Math.min(1, dt * 14));
    const nextLateral = currentLateral * Math.exp(-lateralGrip * dt);

    this.vx = nfx * nextForward + nrx * nextLateral;
    this.vz = nfz * nextForward + nrz * nextLateral;

    // Integrate position
    this.posX += this.vx * dt;
    this.posZ += this.vz * dt;

    // Soft world play boundaries
    if (this.posX < -WORLD_PLAY_BOUND) {
      this.posX = -WORLD_PLAY_BOUND;
      this.vx = Math.abs(this.vx) * 0.35;
    } else if (this.posX > WORLD_PLAY_BOUND) {
      this.posX = WORLD_PLAY_BOUND;
      this.vx = -Math.abs(this.vx) * 0.35;
    }
    if (this.posZ < -WORLD_PLAY_BOUND) {
      this.posZ = -WORLD_PLAY_BOUND;
      this.vz = Math.abs(this.vz) * 0.35;
    } else if (this.posZ > WORLD_PLAY_BOUND) {
      this.posZ = WORLD_PLAY_BOUND;
      this.vz = -Math.abs(this.vz) * 0.35;
    }

    // Resolve obstacle collisions smoothly
    const truckRadius = 1.55;
    for (const c of this.colliders) {
      const dx = this.posX - c.x;
      const dz = this.posZ - c.z;
      const minDist = truckRadius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = minDist - dist;
        this.posX += nx * overlap;
        this.posZ += nz * overlap;

        const vn = this.vx * nx + this.vz * nz;
        if (vn < 0) {
          const impact = Math.abs(vn);
          this.vx -= nx * vn * 1.32;
          this.vz -= nz * vn * 1.32;
          this.vx *= 0.82;
          this.vz *= 0.82;
          if (impact > 3.5) {
            this.shakeIntensity = Math.min(0.65, this.shakeIntensity + impact * 0.032);
            this.audio.playBump(Math.min(1, impact / 12));
            this.spawnSprayBurst(this.posX - nx * 1.2, 0.7, this.posZ - nz * 1.2, 7, false);
          }
        }
      }
    }

    // Detect drift state
    const slipSpeed = Math.abs(nextLateral);
    const totalSpeed = Math.hypot(this.vx, this.vz);
    this.isDrifting = slipSpeed > 2.25 && totalSpeed > 5.0;

    // Mini exit surge when releasing a sustained drift
    if (this.wasDrifting && !this.isDrifting && !handbrake && totalSpeed > 6.0) {
      this.vx += nfx * 3.2;
      this.vz += nfz * 3.2;
    }
    this.wasDrifting = this.isDrifting;

    // Plow Snow along front blade & Salt behind rear axle & Heated Chassis aura
    const bladeX = this.posX + nfx * 2.55;
    const bladeZ = this.posZ + nfz * 2.55;
    const rearX = this.posX - nfx * 1.85;
    const rearZ = this.posZ - nfz * 1.85;

    const clearRes = this.snowField.plowBlade(
      bladeX,
      bladeZ,
      nrx,
      nrz,
      nfx,
      nfz,
      bladeHalfWidth,
      saltLvl + (inOverdrive ? 1 : 0),
      rearX,
      rearZ,
      heatLvl + (inOverdrive ? 2 : 0),
    );
    this.cellsClearedInShift += clearRes.cellsCleared;

    this.snowField.decaySalt(dt);

    // Stamp tire tracks when moving fast or drifting
    if (totalSpeed > 3.5) {
      this.snowField.stampTireTrack(rearX + nrx * 0.9, rearZ + nrz * 0.9, 0.4);
      this.snowField.stampTireTrack(rearX - nrx * 0.9, rearZ - nrz * 0.9, 0.4);
    }

    // Magnet pickup bonus radius
    const magnetBonus = (magnetLvl - 1) * 0.7;

    // Check bonus snowdrift smashing (Standard & Golden Super-Drifts)
    let smashedCount = 0;
    for (const bd of this.bonusDrifts) {
      if (bd.collected) {
        smashedCount++;
        continue;
      }
      bd.bobPhase += dt * 3;
      bd.mesh.children[bd.mesh.children.length - 1].rotation.y += dt * (bd.isGolden ? 3.5 : 2.4);
      const distToBlade = Math.hypot(bladeX - bd.x, bladeZ - bd.z);
      const distToBody = Math.hypot(this.posX - bd.x, this.posZ - bd.z);
      if (distToBlade < bladeHalfWidth + 1.2 + magnetBonus || distToBody < 2.2 + magnetBonus) {
        bd.collected = true;
        smashedCount++;
        bd.mesh.visible = false;
        this.save.stats.driftsSmashed += 1;
        this.hitstopTimer = bd.isGolden ? 0.05 : 0.036;
        this.shakeIntensity = Math.min(0.9, this.shakeIntensity + (bd.isGolden ? 0.65 : 0.42));
        this.squashY = 0.82;
        this.timeRemaining += bd.isGolden ? 5.5 : 3.5;
        this.boostCharge = Math.min(100, this.boostCharge + (bd.isGolden ? 45 : 28));

        const baseGold = bd.isGolden ? 105 : 35;
        const bonusCoins = Math.round(
          (baseGold + (saltLvl - 1) * 8) *
            this.shiftConfig.payoutMultiplier *
            vehicle.coinMult *
            Math.max(1, this.comboMultiplier),
        );
        this.addCoins(bonusCoins);
        this.comboTimer = this.comboMaxTime;
        this.comboMultiplier = Math.min(6.0, Number((this.comboMultiplier + (bd.isGolden ? 0.9 : 0.5)).toFixed(1)));
        this.maxComboInShift = Math.max(this.maxComboInShift, this.comboMultiplier);
        this.save.stats.bestCombo = Math.max(this.save.stats.bestCombo, this.comboMultiplier);
        this.comboPoints += bonusCoins;

        this.spawnSprayBurst(bd.x, 0.65, bd.z, bd.isGolden ? 36 : 24, true);
        this.audio.playDriftSmash();
        if (bd.isGolden) {
          this.showBanner(`Golden Super-Drift! +$${bonusCoins} & +5.5s`, 2.1);
        }
      }
    }

    // Check Overdrive Nitro Crates
    for (const cr of this.overdriveCrates) {
      if (cr.collected) continue;
      cr.phase += dt * 3;
      const ring = cr.mesh.children[cr.mesh.children.length - 1];
      ring.rotation.z += dt * 2.8;
      ring.position.y = 1.25 + Math.sin(cr.phase) * 0.12;
      const dist = Math.hypot(this.posX - cr.x, this.posZ - cr.z);
      if (dist < 2.3 + magnetBonus || Math.hypot(bladeX - cr.x, bladeZ - cr.z) < bladeHalfWidth + 1.1) {
        cr.collected = true;
        cr.mesh.visible = false;
        this.cratesCollectedInShift++;
        this.save.stats.cratesCollected += 1;
        this.overdriveRemaining = 6.5;
        this.boostCharge = 100;
        this.squashY = 0.85;
        this.shakeIntensity = Math.min(0.8, this.shakeIntensity + 0.35);
        this.spawnSprayBurst(cr.x, 0.8, cr.z, 24, true);
        this.audio.playUpgradePurchase();
        this.showBanner('CRYO OVERDRIVE! 6.5s Turbo Melt & 1.5x Coins', 2.4);
      }
    }

    // Combo & Coin calculation from plowed snow
    const overdriveCoinMult = inOverdrive ? 1.5 : 1.0;
    const saltBonusMult = (1 + (saltLvl - 1) * 0.22) * vehicle.coinMult * overdriveCoinMult;
    const tireComboBonus = (1 + (tireLvl - 1) * 0.25) * vehicle.driftComboMult;

    if (clearRes.cellsCleared > 0 || this.isDrifting) {
      if (clearRes.cellsCleared > 0) {
        this.comboTimer = this.comboMaxTime;
        const rate = (this.isDrifting ? 0.042 : 0.012) * tireComboBonus;
        const prevStep = Math.floor(this.comboMultiplier * 2);
        this.comboMultiplier = Math.min(6.0, Number((this.comboMultiplier + clearRes.cellsCleared * rate).toFixed(2)));
        this.maxComboInShift = Math.max(this.maxComboInShift, this.comboMultiplier);
        this.save.stats.bestCombo = Math.max(this.save.stats.bestCombo, this.comboMultiplier);
        const nextStep = Math.floor(this.comboMultiplier * 2);
        if (nextStep > prevStep) {
          this.comboChimeStep++;
          this.audio.playComboTick(this.comboChimeStep);
        }

        const rawCoins = clearRes.coinsEarned * saltBonusMult * this.shiftConfig.payoutMultiplier;
        const multipliedCoins = rawCoins * this.comboMultiplier;
        this.comboPoints += multipliedCoins;
        this.addCoins(multipliedCoins);
      } else if (this.isDrifting && this.comboTimer > 0) {
        this.comboTimer = Math.min(this.comboMaxTime, this.comboTimer + dt * 0.35);
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        if (this.comboMultiplier >= 2.0) {
          this.audio.playComboBank(this.comboMultiplier);
        }
        this.comboMultiplier = 1;
        this.comboPoints = 0;
        this.comboTimer = 0;
        this.comboChimeStep = 0;
      }
    }

    this.updateMissions(clearedPct, smashedCount);

    // Visual Snow Spray from blade & rear tires
    if (clearRes.cellsCleared > 0 && totalSpeed > 2.2) {
      const sprayAmt = Math.min(4, Math.ceil(clearRes.cellsCleared / 3));
      for (let i = 0; i < sprayAmt; i++) {
        const side = Math.random() > 0.5 ? 1 : -1;
        this.spawnParticle(
          bladeX + nrx * side * (bladeHalfWidth * 0.72),
          0.35,
          bladeZ + nrz * side * (bladeHalfWidth * 0.72),
          nrx * side * (3.2 + Math.random() * 2.5) + this.vx * 0.3,
          2.6 + Math.random() * 2.2,
          nrz * side * (3.2 + Math.random() * 2.5) + this.vz * 0.3,
          0.45 + Math.random() * 0.25,
          0.18 + Math.random() * 0.14,
          false,
        );
      }
    }

    if (this.isDrifting && Math.random() < 0.75) {
      this.spawnParticle(
        rearX + nrx * (Math.random() > 0.5 ? 0.9 : -0.9),
        0.2,
        rearZ + nrz * (Math.random() > 0.5 ? 0.9 : -0.9),
        -this.vx * 0.25 + (Math.random() - 0.5) * 2.2,
        1.6 + Math.random() * 1.4,
        -this.vz * 0.25 + (Math.random() - 0.5) * 2.2,
        0.38,
        0.16,
        false,
      );
    }

    // Update 3D Truck Transform & Secondary Animation (wheels, roll, pitch, squash, beacon)
    this.truck.root.position.set(this.posX, 0, this.posZ);
    this.truck.root.rotation.y = this.heading;

    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, steerInput * 0.48, 12, dt);
    this.truck.frontLeftPivot.rotation.y = this.steerAngle;
    this.truck.frontRightPivot.rotation.y = this.steerAngle;

    this.wheelSpin += nextForward * dt * 2.1;
    for (const w of this.truck.wheelMeshes) {
      w.rotation.x = this.wheelSpin;
    }

    const targetRoll = -nextLateral * 0.022 - steerInput * speedFactor * 0.045;
    const targetPitch = -throttle * 0.032;
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 10, dt);
    this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, targetPitch, 10, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1.0, 12, dt);

    const invXZ = 1 / Math.sqrt(Math.max(0.7, this.squashY));
    this.truck.chassisGroup.rotation.z = this.bodyRoll;
    this.truck.chassisGroup.rotation.x = this.bodyPitch;
    this.truck.chassisGroup.scale.set(invXZ, this.squashY, invXZ);

    this.truck.beaconPivot.rotation.y += dt * 7.5;
    this.truck.saltSpinner.rotation.y += dt * (saltLvl > 1 ? 14 : 4);

    // Subtle bridge elevation lift when crossing frozen creek bridges
    const onBridge = Math.abs(this.posX - (14.5 + Math.sin(this.posZ * 0.085) * 3.1)) < 4.6 &&
      (Math.abs(this.posZ) < 5.0 || Math.abs(this.posZ - 30) < 4.6 || Math.abs(this.posZ + 30) < 4.6);
    this.truck.root.position.y = THREE.MathUtils.damp(this.truck.root.position.y, onBridge ? 0.14 : 0, 14, dt);

    this.garageRing.rotation.z += dt * 0.9;

    // Continuous Audio modulation
    this.audio.updateContinuous(
      true,
      totalSpeed / 22,
      Math.min(1, clearRes.cellsCleared / 6),
      this.isDrifting ? Math.min(1, slipSpeed / 7) : 0,
      this.isBoosting,
    );
  }

  private addCoins(amount: number): void {
    const whole = Math.floor(amount);
    const frac = amount - whole;
    if (whole > 0 || Math.random() < frac) {
      const add = whole + (Math.random() < frac ? 1 : 0);
      this.save.coins += add;
      this.save.totalCoinsEarned += add;
    }
  }

  private finishShift(passed: boolean, perfection: boolean): void {
    this.shiftEndHandled = true;
    this.keysHeld.clear();
    this.touchInput.throttle = 0;
    this.touchInput.steer = 0;
    this.touchInput.handbrake = false;
    this.touchInput.boost = false;
    this.audio.updateContinuous(false, 0, 0, 0, false);

    if (passed) {
      const clockBonusMult = 1 + (this.save.upgrades.shiftClock - 1) * 0.15;
      const baseBonus = Math.round(90 * this.shiftConfig.payoutMultiplier * clockBonusMult);
      const perfBonus = perfection ? Math.round(110 * this.shiftConfig.payoutMultiplier * clockBonusMult) : 0;
      const totalBonus = baseBonus + perfBonus;
      this.lastShiftBonus = totalBonus;
      this.lastShiftPerfection = perfection;
      this.save.coins += totalBonus;
      this.save.totalCoinsEarned += totalBonus;
      this.save.highestShift = Math.max(this.save.highestShift, this.shiftConfig.shiftNumber + 1);
      this.save.stats.shiftsCompleted += 1;
      persistSave(this.save);
      this.audio.playShiftComplete();
      this.screen = 'shiftComplete';
    } else {
      persistSave(this.save);
      this.audio.playBump(0.8);
      this.screen = 'shiftFailed';
    }
    this.pushHudSnapshot(true);
  }

  private spawnSprayBurst(x: number, y: number, z: number, count: number, goldAccent: boolean): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 3.2 + Math.random() * 5.2;
      this.spawnParticle(
        x,
        y,
        z,
        Math.cos(angle) * speed,
        3.5 + Math.random() * 4.5,
        Math.sin(angle) * speed,
        0.55 + Math.random() * 0.35,
        0.22 + Math.random() * 0.2,
        goldAccent && i % 3 === 0,
      );
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    scale: number,
    isGold: boolean,
  ): void {
    for (let i = 0; i < this.sprayPool.length; i++) {
      const p = this.sprayPool[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = vx;
        p.vy = vy;
        p.vz = vz;
        p.life = maxLife;
        p.maxLife = maxLife;
        p.scale = scale;
        p.isGold = isGold;
        return;
      }
    }
  }

  private stepParticles(dt: number): void {
    // 1. Snow spray & chunks
    let sprayChanged = false;
    for (let i = 0; i < this.sprayPool.length; i++) {
      const p = this.sprayPool[i];
      if (!p.active) continue;
      sprayChanged = true;
      p.life -= dt;
      if (p.life <= 0 || p.y < -0.2) {
        p.active = false;
        this._dummy.position.set(0, -50, 0);
        this._dummy.scale.setScalar(0.001);
        this._dummy.updateMatrix();
        this.sprayInst.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      p.vy -= 14.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.rotation.set(p.life * 4, p.life * 3, 0);
      this._dummy.scale.setScalar(p.scale * (0.4 + ratio * 0.8));
      this._dummy.updateMatrix();
      this.sprayInst.setMatrixAt(i, this._dummy.matrix);
      this.sprayInst.setColorAt(i, this._color.setHex(p.isGold ? 0xfbbf24 : 0xf2f8ff));
    }
    if (sprayChanged) {
      this.sprayInst.instanceMatrix.needsUpdate = true;
      if (this.sprayInst.instanceColor) this.sprayInst.instanceColor.needsUpdate = true;
    }

    // 2. Falling snowflakes
    const activeFlakes = Math.min(this.flakes.length, Math.round(this.flakes.length * this.shiftConfig.snowfallIntensity));
    for (let i = 0; i < this.flakes.length; i++) {
      if (i >= activeFlakes) {
        this._dummy.position.set(0, -50, 0);
        this._dummy.scale.setScalar(0.001);
        this._dummy.updateMatrix();
        this.flakeInst.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      const f = this.flakes[i];
      f.y -= f.speed * dt;
      f.x += Math.sin(this.elapsed * 1.4 + f.swayPhase) * 0.9 * dt;
      f.z += Math.cos(this.elapsed * 1.1 + f.swayPhase) * 0.6 * dt;
      if (f.y < 0.2) {
        f.y = 22 + Math.random() * 4;
        f.x = this.camTargetX + (Math.random() - 0.5) * 75;
        f.z = this.camTargetZ + (Math.random() - 0.5) * 75;
      }
      this._dummy.position.set(f.x, f.y, f.z);
      this._dummy.rotation.set(this.elapsed + f.swayPhase, this.elapsed * 0.7, 0);
      this._dummy.scale.setScalar(f.scale);
      this._dummy.updateMatrix();
      this.flakeInst.setMatrixAt(i, this._dummy.matrix);
    }
    this.flakeInst.instanceMatrix.needsUpdate = true;

    // 3. Chimney smoke puffs
    for (let i = 0; i < this.smokePuffs.length; i++) {
      const s = this.smokePuffs[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.age = 0;
        s.x = s.originX;
        s.y = s.originY;
        s.z = s.originZ;
      }
      const t = s.age / s.maxAge;
      const py = s.originY + t * 5.2;
      const px = s.originX + Math.sin(t * 4 + i) * 0.45 + t * 1.1;
      const pz = s.originZ + Math.cos(t * 3 + i) * 0.35;
      const scale = Math.sin(t * Math.PI) * 1.35 + 0.15;
      this._dummy.position.set(px, py, pz);
      this._dummy.rotation.set(t * 2, t * 1.5, 0);
      this._dummy.scale.setScalar(scale);
      this._dummy.updateMatrix();
      this.smokeInst.setMatrixAt(i, this._dummy.matrix);
    }
    this.smokeInst.instanceMatrix.needsUpdate = true;
  }

  private stepCamera(dt: number): void {
    const aspect = Math.max(0.5, this.container.clientWidth / Math.max(1, this.container.clientHeight));

    if (this.screen === 'title') {
      const targetX = -12 + Math.cos(this.titleOrbitAngle) * 7;
      const targetZ = 0 + Math.sin(this.titleOrbitAngle) * 7;
      this.camTargetX = THREE.MathUtils.damp(this.camTargetX, targetX, 2.5, dt);
      this.camTargetZ = THREE.MathUtils.damp(this.camTargetZ, targetZ, 2.5, dt);
      this.camFrustumHeight = THREE.MathUtils.damp(this.camFrustumHeight, 29, 3, dt);
    } else {
      const lookAheadX = this.posX + this.vx * 0.28;
      const lookAheadZ = this.posZ + this.vz * 0.28;
      this.camTargetX = THREE.MathUtils.damp(this.camTargetX, lookAheadX, 6.5, dt);
      this.camTargetZ = THREE.MathUtils.damp(this.camTargetZ, lookAheadZ, 6.5, dt);

      const speed = Math.hypot(this.vx, this.vz);
      const targetZoom = 23.5 + (speed / 24) * 3.8 + (this.isBoosting ? 1.4 : 0);
      this.camFrustumHeight = THREE.MathUtils.damp(this.camFrustumHeight, targetZoom, 4.5, dt);
    }

    this.updateCameraProjection(aspect);

    // Decaying camera shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.005) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-12 * dt);
    } else {
      this.shakeIntensity = 0;
    }

    const camDist = 66;
    this._camPos.set(
      this.camTargetX + this._isoDir.x * camDist + shakeX,
      this._isoDir.y * camDist + shakeY,
      this.camTargetZ + this._isoDir.z * camDist,
    );
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this.camTargetX + shakeX, 0.4 + shakeY, this.camTargetZ);
  }

  public drawMiniMap(ctx: CanvasRenderingContext2D, size: number): void {
    const bufSize = 80;
    this.snowField.fillRadarPixels(this.radarImgData.data, bufSize);
    this.radarBufferCtx.putImageData(this.radarImgData, 0, 0);

    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.radarBufferCanvas, 0, 0, size, size);

    const toRadar = (w: number) => ((w / SNOW_WORLD_SPAN) + 0.5) * size;

    // Garage pad marker
    const gx = toRadar(GARAGE_PAD.x);
    const gz = toRadar(GARAGE_PAD.z);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(gx, gz, Math.max(3, size * 0.05), 0, Math.PI * 2);
    ctx.stroke();

    // Uncollected snowdrifts
    for (const bd of this.bonusDrifts) {
      if (bd.collected) continue;
      ctx.fillStyle = bd.isGolden ? '#fbbf24' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(toRadar(bd.x), toRadar(bd.z), bd.isGolden ? 2.6 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Overdrive crates
    for (const cr of this.overdriveCrates) {
      if (cr.collected) continue;
      const cx = toRadar(cr.x);
      const cz = toRadar(cr.z);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(cx - 2.2, cz - 2.2, 4.4, 4.4);
    }

    // Player truck triangle
    const px = toRadar(this.posX);
    const pz = toRadar(this.posZ);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-this.heading + Math.PI);
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(3.4, 3.6);
    ctx.lineTo(-3.4, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private pushHudSnapshot(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 70) return;
    this.lastHudPush = now;

    const nearGarage = Math.hypot(this.posX - GARAGE_PAD.x, this.posZ - GARAGE_PAD.z) <= GARAGE_PAD.radius + 1.1;
    const driftsSmashed = this.bonusDrifts.filter((d) => d.collected).length;
    const activeVehicle = this.getActiveVehicleDef();

    this.onHudUpdate({
      screen: this.screen,
      shiftNumber: this.shiftConfig.shiftNumber,
      shiftTitle: this.shiftConfig.title,
      timeRemaining: Math.ceil(this.timeRemaining),
      clearedPercent: Math.round(this.snowField.getClearedPercent()),
      targetPercent: this.shiftConfig.targetPercent,
      coins: Math.floor(this.save.coins),
      totalCoinsEarned: Math.floor(this.save.totalCoinsEarned),
      comboMultiplier: this.comboMultiplier,
      comboPoints: Math.round(this.comboPoints),
      comboTimerRatio: this.comboTimer / this.comboMaxTime,
      isDrifting: this.isDrifting,
      boostCharge: Math.round(this.boostCharge),
      isBoosting: this.isBoosting,
      overdriveRemaining: Number(this.overdriveRemaining.toFixed(1)),
      speedKmh: Math.round(Math.hypot(this.vx, this.vz) * 3.1),
      nearGarage,
      driftsSmashed,
      totalDrifts: this.bonusDrifts.length,
      lastShiftBonus: this.lastShiftBonus,
      lastShiftPerfection: this.lastShiftPerfection,
      muted: this.save.muted,
      missions: this.missions.map((m) => ({ ...m })),
      eventBanner: this.eventBanner,
      activeVehicleName: activeVehicle.name,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    window.removeEventListener('resize', this.boundResize);

    this.audio.dispose();
    this.snowField.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
