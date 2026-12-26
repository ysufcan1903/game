import { LanguageCode, detectDefaultLanguage } from './i18n';

export type ModeId = 'snow' | 'mud' | 'sand' | 'water' | 'dust' | 'ice';

export type VehicleArchetype =
  | 'quad'
  | 'kei'
  | 'suv'
  | 'pickup'
  | 'dually'
  | 'tractor'
  | 'skidsteer'
  | 'unimog'
  | 'sweeper'
  | 'grader'
  | 'dozer'
  | 'loader'
  | 'dump'
  | 'hydrovac'
  | 'crash'
  | 'halftrack'
  | 'snowcat'
  | 'blower'
  | 'mining'
  | 'titan';

export type VehicleId =
  | 'rig_quad'
  | 'rig_kei'
  | 'rig_suv'
  | 'rig_pickup'
  | 'rig_dually'
  | 'rig_tractor'
  | 'rig_skidsteer'
  | 'rig_unimog'
  | 'rig_sweeper'
  | 'rig_grader'
  | 'rig_dozer'
  | 'rig_loader'
  | 'rig_dump'
  | 'rig_hydrovac'
  | 'rig_crash'
  | 'rig_halftrack'
  | 'rig_snowcat'
  | 'rig_blower'
  | 'rig_mining'
  | 'rig_titan';

export interface VehicleSpec {
  id: VehicleId;
  archetype: VehicleArchetype;
  price: number;
  baseSpeed: number;
  bladeWidth: number;
  clearPower: number;
  turnSpeed: number;
  driftGrip: number;
  payoutBonusPct: number;
  collisionRadius: number;
  accentHex: string;
  bodyHex: string;
}

export const VEHICLE_CATALOG: VehicleSpec[] = [
  { id: 'rig_quad', archetype: 'quad', price: 0, baseSpeed: 13.0, bladeWidth: 2.5, clearPower: 0.95, turnSpeed: 3.1, driftGrip: 0.91, payoutBonusPct: 0, collisionRadius: 1.25, bodyHex: '#e11d48', accentHex: '#f59e0b' },
  { id: 'rig_kei', archetype: 'kei', price: 8500, baseSpeed: 14.2, bladeWidth: 2.9, clearPower: 1.1, turnSpeed: 3.05, driftGrip: 0.9, payoutBonusPct: 10, collisionRadius: 1.45, bodyHex: '#f8fafc', accentHex: '#0284c7' },
  { id: 'rig_suv', archetype: 'suv', price: 22000, baseSpeed: 15.6, bladeWidth: 3.2, clearPower: 1.25, turnSpeed: 2.95, driftGrip: 0.89, payoutBonusPct: 22, collisionRadius: 1.6, bodyHex: '#15803d', accentHex: '#eab308' },
  { id: 'rig_pickup', archetype: 'pickup', price: 48000, baseSpeed: 16.4, bladeWidth: 3.5, clearPower: 1.42, turnSpeed: 2.85, driftGrip: 0.88, payoutBonusPct: 35, collisionRadius: 1.75, bodyHex: '#2563eb', accentHex: '#fbbf24' },
  { id: 'rig_dually', archetype: 'dually', price: 95000, baseSpeed: 16.8, bladeWidth: 3.9, clearPower: 1.65, turnSpeed: 2.75, driftGrip: 0.92, payoutBonusPct: 50, collisionRadius: 1.85, bodyHex: '#b91c1c', accentHex: '#f1f5f9' },
  { id: 'rig_tractor', archetype: 'tractor', price: 165000, baseSpeed: 15.0, bladeWidth: 4.2, clearPower: 1.9, turnSpeed: 2.85, driftGrip: 0.94, payoutBonusPct: 65, collisionRadius: 1.8, bodyHex: '#16a34a', accentHex: '#facc15' },
  { id: 'rig_skidsteer', archetype: 'skidsteer', price: 255000, baseSpeed: 14.6, bladeWidth: 4.4, clearPower: 2.15, turnSpeed: 3.25, driftGrip: 0.96, payoutBonusPct: 82, collisionRadius: 1.55, bodyHex: '#f97316', accentHex: '#1e293b' },
  { id: 'rig_unimog', archetype: 'unimog', price: 380000, baseSpeed: 17.4, bladeWidth: 4.6, clearPower: 2.35, turnSpeed: 2.88, driftGrip: 0.93, payoutBonusPct: 100, collisionRadius: 1.9, bodyHex: '#ea580c', accentHex: '#f8fafc' },
  { id: 'rig_sweeper', archetype: 'sweeper', price: 540000, baseSpeed: 17.8, bladeWidth: 4.9, clearPower: 2.55, turnSpeed: 2.9, driftGrip: 0.91, payoutBonusPct: 120, collisionRadius: 2.0, bodyHex: '#059669', accentHex: '#f59e0b' },
  { id: 'rig_grader', archetype: 'grader', price: 740000, baseSpeed: 18.2, bladeWidth: 5.2, clearPower: 2.8, turnSpeed: 2.7, driftGrip: 0.94, payoutBonusPct: 145, collisionRadius: 2.1, bodyHex: '#eab308', accentHex: '#0f172a' },
  { id: 'rig_dozer', archetype: 'dozer', price: 980000, baseSpeed: 16.5, bladeWidth: 5.4, clearPower: 3.1, turnSpeed: 2.68, driftGrip: 0.97, payoutBonusPct: 170, collisionRadius: 2.05, bodyHex: '#ca8a04', accentHex: '#18181b' },
  { id: 'rig_loader', archetype: 'loader', price: 1280000, baseSpeed: 18.4, bladeWidth: 5.7, clearPower: 3.35, turnSpeed: 2.82, driftGrip: 0.95, payoutBonusPct: 200, collisionRadius: 2.15, bodyHex: '#f59e0b', accentHex: '#334155' },
  { id: 'rig_dump', archetype: 'dump', price: 1650000, baseSpeed: 19.0, bladeWidth: 5.9, clearPower: 3.6, turnSpeed: 2.75, driftGrip: 0.93, payoutBonusPct: 235, collisionRadius: 2.25, bodyHex: '#334155', accentHex: '#fb923c' },
  { id: 'rig_hydrovac', archetype: 'hydrovac', price: 2100000, baseSpeed: 19.4, bladeWidth: 6.1, clearPower: 3.9, turnSpeed: 2.95, driftGrip: 0.94, payoutBonusPct: 270, collisionRadius: 2.25, bodyHex: '#0284c7', accentHex: '#38bdf8' },
  { id: 'rig_crash', archetype: 'crash', price: 2650000, baseSpeed: 21.2, bladeWidth: 6.3, clearPower: 4.15, turnSpeed: 3.05, driftGrip: 0.92, payoutBonusPct: 310, collisionRadius: 2.3, bodyHex: '#dc2626', accentHex: '#fde047' },
  { id: 'rig_halftrack', archetype: 'halftrack', price: 3300000, baseSpeed: 19.8, bladeWidth: 6.6, clearPower: 4.45, turnSpeed: 2.88, driftGrip: 0.97, payoutBonusPct: 355, collisionRadius: 2.35, bodyHex: '#475569', accentHex: '#38bdf8' },
  { id: 'rig_snowcat', archetype: 'snowcat', price: 4100000, baseSpeed: 19.2, bladeWidth: 6.9, clearPower: 4.85, turnSpeed: 3.15, driftGrip: 0.98, payoutBonusPct: 405, collisionRadius: 2.35, bodyHex: '#be123c', accentHex: '#f8fafc' },
  { id: 'rig_blower', archetype: 'blower', price: 5100000, baseSpeed: 20.6, bladeWidth: 7.2, clearPower: 5.25, turnSpeed: 2.88, driftGrip: 0.95, payoutBonusPct: 460, collisionRadius: 2.45, bodyHex: '#b91c1c', accentHex: '#f8fafc' },
  { id: 'rig_mining', archetype: 'mining', price: 6200000, baseSpeed: 20.0, bladeWidth: 7.6, clearPower: 5.7, turnSpeed: 2.75, driftGrip: 0.97, payoutBonusPct: 525, collisionRadius: 2.6, bodyHex: '#eab308', accentHex: '#09090b' },
  { id: 'rig_titan', archetype: 'titan', price: 7800000, baseSpeed: 22.4, bladeWidth: 8.2, clearPower: 6.4, turnSpeed: 3.05, driftGrip: 0.98, payoutBonusPct: 620, collisionRadius: 2.65, bodyHex: '#0f172a', accentHex: '#38bdf8' },
];

export interface ModeMapSpec {
  id: ModeId;
  payoutMult: number;
  skyHex: string;
  fogHex: string;
  baseGroundHex: string;
  roadHex: string;
  surfaceHex: string;
  surfaceDeepHex: string;
  particleHex: string;
  friction: number;
  thicknessMult: number;
}

export const MODE_MAPS: ModeMapSpec[] = [
  {
    id: 'snow',
    payoutMult: 1.0,
    skyHex: '#b8d8f0',
    fogHex: '#c6dff2',
    baseGroundHex: '#dde9f5',
    roadHex: '#2f3a48',
    surfaceHex: '#f8fafc',
    surfaceDeepHex: '#dbeafe',
    particleHex: '#ffffff',
    friction: 0.94,
    thicknessMult: 1.0,
  },
  {
    id: 'mud',
    payoutMult: 1.2,
    skyHex: '#8fa399',
    fogHex: '#9baea2',
    baseGroundHex: '#4b5a3a',
    roadHex: '#37332d',
    surfaceHex: '#6b4423',
    surfaceDeepHex: '#452812',
    particleHex: '#7c4d28',
    friction: 0.84,
    thicknessMult: 1.22,
  },
  {
    id: 'sand',
    payoutMult: 1.32,
    skyHex: '#f4c287',
    fogHex: '#edc18b',
    baseGroundHex: '#d49d54',
    roadHex: '#3b3530',
    surfaceHex: '#f3c677',
    surfaceDeepHex: '#cf9237',
    particleHex: '#fde68a',
    friction: 0.9,
    thicknessMult: 1.18,
  },
  {
    id: 'water',
    payoutMult: 1.44,
    skyHex: '#82b9d9',
    fogHex: '#94c3dd',
    baseGroundHex: '#4c5d6b',
    roadHex: '#232e3b',
    surfaceHex: '#38bdf8',
    surfaceDeepHex: '#0284c7',
    particleHex: '#bae6fd',
    friction: 0.87,
    thicknessMult: 1.14,
  },
  {
    id: 'dust',
    payoutMult: 1.58,
    skyHex: '#d09474',
    fogHex: '#c89479',
    baseGroundHex: '#884c35',
    roadHex: '#2a2321',
    surfaceHex: '#c56b45',
    surfaceDeepHex: '#8f4328',
    particleHex: '#e79873',
    friction: 0.92,
    thicknessMult: 1.32,
  },
  {
    id: 'ice',
    payoutMult: 1.8,
    skyHex: '#79a1d0',
    fogHex: '#8bb0d8',
    baseGroundHex: '#b4d0e9',
    roadHex: '#1c2633',
    surfaceHex: '#a5f3fc',
    surfaceDeepHex: '#0ea5e9',
    particleHex: '#cffafe',
    friction: 0.77,
    thicknessMult: 1.45,
  },
];

export interface PaintFinish {
  id: string;
  tier: number;
  hex: string;
  trimHex: string;
  price: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
}

export const PAINT_CATALOG: PaintFinish[] = [
  { id: 'primer_slate', tier: 1, hex: '#64748b', trimHex: '#334155', price: 0, roughness: 0.85, metalness: 0.08, clearcoat: 0 },
  { id: 'alpine_red', tier: 2, hex: '#dc2626', trimHex: '#f8fafc', price: 6500, roughness: 0.42, metalness: 0.15, clearcoat: 0.35 },
  { id: 'cobalt_work', tier: 3, hex: '#2563eb', trimHex: '#fbbf24', price: 18500, roughness: 0.28, metalness: 0.35, clearcoat: 0.65 },
  { id: 'caterpillar_gold', tier: 4, hex: '#eab308', trimHex: '#0f172a', price: 42000, roughness: 0.22, metalness: 0.55, clearcoat: 0.8 },
  { id: 'emerald_metallic', tier: 5, hex: '#059669', trimHex: '#e2e8f0', price: 88000, roughness: 0.16, metalness: 0.72, clearcoat: 0.9 },
  { id: 'obsidian_stealth', tier: 6, hex: '#18181b', trimHex: '#ef4444', price: 165000, roughness: 0.32, metalness: 0.78, clearcoat: 0.5 },
  { id: 'chrome_platinum', tier: 7, hex: '#e2e8f0', trimHex: '#0284c7', price: 320000, roughness: 0.08, metalness: 0.98, clearcoat: 1.0 },
  { id: 'solar_gold_24k', tier: 8, hex: '#f59e0b', trimHex: '#7c2d12', price: 640000, roughness: 0.1, metalness: 0.95, clearcoat: 1.0 },
];

export type UpgradeKey =
  | 'bladeWidth'
  | 'enginePower'
  | 'clearForce'
  | 'coinYield'
  | 'turboBoost'
  | 'turboRegen'
  | 'tireGrip'
  | 'suspension'
  | 'magnetRadius'
  | 'driftCombo'
  | 'heaterCore'
  | 'brakingForce'
  | 'steeringResponse'
  | 'pileBonus'
  | 'shiftDuration'
  | 'missionBonus'
  | 'comboMultiplier'
  | 'headlightBeam';

export interface UpgradeSpec {
  key: UpgradeKey;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
}

export const UPGRADE_SPECS: UpgradeSpec[] = [
  { key: 'bladeWidth', maxLevel: 10, baseCost: 3400, costMultiplier: 1.85 },
  { key: 'enginePower', maxLevel: 10, baseCost: 3200, costMultiplier: 1.84 },
  { key: 'clearForce', maxLevel: 10, baseCost: 3800, costMultiplier: 1.88 },
  { key: 'coinYield', maxLevel: 10, baseCost: 4800, costMultiplier: 1.92 },
  { key: 'turboBoost', maxLevel: 10, baseCost: 3100, costMultiplier: 1.82 },
  { key: 'turboRegen', maxLevel: 10, baseCost: 2900, costMultiplier: 1.82 },
  { key: 'tireGrip', maxLevel: 10, baseCost: 2700, costMultiplier: 1.8 },
  { key: 'suspension', maxLevel: 10, baseCost: 2600, costMultiplier: 1.8 },
  { key: 'magnetRadius', maxLevel: 10, baseCost: 3500, costMultiplier: 1.85 },
  { key: 'driftCombo', maxLevel: 10, baseCost: 3600, costMultiplier: 1.86 },
  { key: 'heaterCore', maxLevel: 10, baseCost: 4400, costMultiplier: 1.9 },
  { key: 'brakingForce', maxLevel: 10, baseCost: 2500, costMultiplier: 1.78 },
  { key: 'steeringResponse', maxLevel: 10, baseCost: 2800, costMultiplier: 1.82 },
  { key: 'pileBonus', maxLevel: 10, baseCost: 4200, costMultiplier: 1.88 },
  { key: 'shiftDuration', maxLevel: 10, baseCost: 3900, costMultiplier: 1.86 },
  { key: 'missionBonus', maxLevel: 10, baseCost: 4500, costMultiplier: 1.9 },
  { key: 'comboMultiplier', maxLevel: 10, baseCost: 5200, costMultiplier: 1.94 },
  { key: 'headlightBeam', maxLevel: 10, baseCost: 3300, costMultiplier: 1.84 },
];

export function getUpgradeCost(spec: UpgradeSpec, currentLevel: number): number {
  if (currentLevel >= spec.maxLevel) return 0;
  return Math.round(spec.baseCost * Math.pow(spec.costMultiplier, currentLevel - 1));
}

export type ModSlot = 'blade' | 'beacon' | 'rimTrim' | 'exhaust';

export interface ModItem {
  id: string;
  slot: ModSlot;
  price: number;
  colorHex: string;
}

export const MOD_CATALOG: ModItem[] = [
  { id: 'blade:steel', slot: 'blade', price: 0, colorHex: '#94a3b8' },
  { id: 'blade:hazard', slot: 'blade', price: 8500, colorHex: '#f59e0b' },
  { id: 'blade:carbide', slot: 'blade', price: 26000, colorHex: '#1e293b' },
  { id: 'blade:tungsten', slot: 'blade', price: 64000, colorHex: '#475569' },
  { id: 'blade:titanium', slot: 'blade', price: 135000, colorHex: '#38bdf8' },

  { id: 'beacon:amber', slot: 'beacon', price: 0, colorHex: '#f59e0b' },
  { id: 'beacon:rescue', slot: 'beacon', price: 7500, colorHex: '#38bdf8' },
  { id: 'beacon:crimson', slot: 'beacon', price: 22000, colorHex: '#ef4444' },
  { id: 'beacon:emerald', slot: 'beacon', price: 55000, colorHex: '#10b981' },
  { id: 'beacon:gold', slot: 'beacon', price: 115000, colorHex: '#fde047' },

  { id: 'rimTrim:stock', slot: 'rimTrim', price: 0, colorHex: '#475569' },
  { id: 'rimTrim:amber', slot: 'rimTrim', price: 6500, colorHex: '#f59e0b' },
  { id: 'rimTrim:red', slot: 'rimTrim', price: 19500, colorHex: '#ef4444' },
  { id: 'rimTrim:chrome', slot: 'rimTrim', price: 48000, colorHex: '#e2e8f0' },
  { id: 'rimTrim:cyan', slot: 'rimTrim', price: 105000, colorHex: '#22d3ee' },

  { id: 'exhaust:stock', slot: 'exhaust', price: 0, colorHex: '#64748b' },
  { id: 'exhaust:black_matte', slot: 'exhaust', price: 9000, colorHex: '#18181b' },
  { id: 'exhaust:chrome', slot: 'exhaust', price: 28000, colorHex: '#e2e8f0' },
  { id: 'exhaust:blue_ti', slot: 'exhaust', price: 68000, colorHex: '#38bdf8' },
  { id: 'exhaust:gold', slot: 'exhaust', price: 140000, colorHex: '#f59e0b' },
];

export interface IapPack {
  id: string;
  priceLabel: string;
  coins: number;
  grantsVip?: boolean;
  unlocksVehicle?: VehicleId;
  unlocksPaint?: string;
  featured?: boolean;
}

export const IAP_PACKS: IapPack[] = [
  { id: 'vip_club', priceLabel: '$4.99', coins: 28000, grantsVip: true, featured: true },
  { id: 'starter_coins', priceLabel: '$1.99', coins: 16000 },
  { id: 'heavy_vault', priceLabel: '$4.99', coins: 75000 },
  { id: 'dozer_bundle', priceLabel: '$9.99', coins: 180000, unlocksVehicle: 'rig_dozer', unlocksPaint: 'caterpillar_gold' },
];

export interface MissionProgress {
  id: string;
  label: string;
  progress: number;
  target: number;
  reward: number;
  completed: boolean;
}

export type GameState = 'title' | 'playing' | 'paused' | 'garage' | 'roundComplete';

export interface PersistentSave {
  language: LanguageCode;
  coins: number;
  totalCoinsEarned: number;
  bestClearedPct: number;
  roundsCompleted: number;
  selectedMode: ModeId;
  selectedVehicle: VehicleId;
  unlockedVehicles: VehicleId[];
  selectedPaint: string;
  unlockedPaints: string[];
  upgrades: Record<UpgradeKey, number>;
  mods: Record<ModSlot, string>;
  unlockedMods: string[];
  vipPass: boolean;
  purchasedIapIds: string[];
  muted: boolean;
  bestCombo: number;
}

export interface PlowHudSnapshot {
  language: LanguageCode;
  gameState: GameState;
  modeId: ModeId;
  vehicleId: VehicleId;
  previewVehicleId: VehicleId | null;
  coins: number;
  runCoins: number;
  clearedPct: number;
  targetPct: number;
  moundsCleared: number;
  moundsTotal: number;
  speedKmh: number;
  combo: number;
  comboTimerRatio: number;
  drifting: boolean;
  nitroCharge: number;
  nitroActive: boolean;
  beaconActive: boolean;
  timeRemaining: number;
  stormWave: number;
  muted: boolean;
  vipPass: boolean;
  activeMissions: MissionProgress[];
  bannerText: string | null;
  bannerTone: 'gold' | 'cyan' | 'emerald' | 'rose';
  save: PersistentSave;
}

const STORAGE_KEY = 'frostcrest_plow_save_v2';

export function createDefaultUpgrades(): Record<UpgradeKey, number> {
  return {
    bladeWidth: 1,
    enginePower: 1,
    clearForce: 1,
    coinYield: 1,
    turboBoost: 1,
    turboRegen: 1,
    tireGrip: 1,
    suspension: 1,
    magnetRadius: 1,
    driftCombo: 1,
    heaterCore: 1,
    brakingForce: 1,
    steeringResponse: 1,
    pileBonus: 1,
    shiftDuration: 1,
    missionBonus: 1,
    comboMultiplier: 1,
    headlightBeam: 1,
  };
}

export function createDefaultSave(): PersistentSave {
  return {
    language: detectDefaultLanguage(),
    coins: 250,
    totalCoinsEarned: 250,
    bestClearedPct: 0,
    roundsCompleted: 0,
    selectedMode: 'snow',
    selectedVehicle: 'rig_quad',
    unlockedVehicles: ['rig_quad'],
    selectedPaint: 'primer_slate',
    unlockedPaints: ['primer_slate'],
    upgrades: createDefaultUpgrades(),
    mods: {
      blade: 'blade:steel',
      beacon: 'beacon:amber',
      rimTrim: 'rimTrim:stock',
      exhaust: 'exhaust:stock',
    },
    unlockedMods: ['blade:steel', 'beacon:amber', 'rimTrim:stock', 'exhaust:stock'],
    vipPass: false,
    purchasedIapIds: [],
    muted: false,
    bestCombo: 1,
  };
}

export function loadSave(): PersistentSave {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('frostcrest_plow_save_v1');
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<PersistentSave>;
    const def = createDefaultSave();
    const validModes: ModeId[] = ['snow', 'mud', 'sand', 'water', 'dust', 'ice'];
    const selectedMode: ModeId = validModes.includes(parsed.selectedMode as ModeId)
      ? (parsed.selectedMode as ModeId)
      : def.selectedMode;
    const validVehicles = VEHICLE_CATALOG.map((v) => v.id);
    const selectedVehicle: VehicleId = validVehicles.includes(parsed.selectedVehicle as VehicleId)
      ? (parsed.selectedVehicle as VehicleId)
      : def.selectedVehicle;

    const upgrades = createDefaultUpgrades();
    if (parsed.upgrades) {
      for (const spec of UPGRADE_SPECS) {
        const val = (parsed.upgrades as Record<string, number>)[spec.key];
        if (typeof val === 'number' && Number.isFinite(val)) {
          upgrades[spec.key] = Math.max(1, Math.min(spec.maxLevel, Math.floor(val)));
        }
      }
    }

    return {
      language: parsed.language ?? def.language,
      coins: typeof parsed.coins === 'number' ? parsed.coins : def.coins,
      totalCoinsEarned: typeof parsed.totalCoinsEarned === 'number' ? parsed.totalCoinsEarned : def.totalCoinsEarned,
      bestClearedPct: typeof parsed.bestClearedPct === 'number' ? parsed.bestClearedPct : 0,
      roundsCompleted: typeof parsed.roundsCompleted === 'number' ? parsed.roundsCompleted : 0,
      selectedMode,
      selectedVehicle,
      unlockedVehicles: Array.isArray(parsed.unlockedVehicles) && parsed.unlockedVehicles.length > 0
        ? (parsed.unlockedVehicles.filter((v) => validVehicles.includes(v)) as VehicleId[])
        : def.unlockedVehicles,
      selectedPaint: PAINT_CATALOG.some((p) => p.id === parsed.selectedPaint) ? (parsed.selectedPaint as string) : def.selectedPaint,
      unlockedPaints: Array.isArray(parsed.unlockedPaints) && parsed.unlockedPaints.length > 0 ? parsed.unlockedPaints : def.unlockedPaints,
      upgrades,
      mods: {
        blade: parsed.mods?.blade ?? 'blade:steel',
        beacon: parsed.mods?.beacon ?? 'beacon:amber',
        rimTrim: parsed.mods?.rimTrim ?? 'rimTrim:stock',
        exhaust: parsed.mods?.exhaust ?? 'exhaust:stock',
      },
      unlockedMods: Array.isArray(parsed.unlockedMods) && parsed.unlockedMods.length > 0 ? parsed.unlockedMods : def.unlockedMods,
      vipPass: Boolean(parsed.vipPass),
      purchasedIapIds: Array.isArray(parsed.purchasedIapIds) ? parsed.purchasedIapIds : [],
      muted: Boolean(parsed.muted),
      bestCombo: typeof parsed.bestCombo === 'number' ? parsed.bestCombo : 1,
    };
  } catch {
    return createDefaultSave();
  }
}

export function writeSave(save: PersistentSave): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}
