export type GameScreen = 'title' | 'playing' | 'paused' | 'shop' | 'shiftComplete' | 'shiftFailed';

export type UpgradeKey =
  | 'bladeWidth'
  | 'enginePower'
  | 'driftTires'
  | 'saltSpreader'
  | 'turboBoost'
  | 'driftMagnet'
  | 'heatedChassis'
  | 'shiftClock';

export type VehicleId =
  | 'alpine-rig'
  | 'mini-keivan'
  | 'snow-buggy'
  | 'rally-coupe'
  | 'ranger-suv'
  | 'vintage-tractor'
  | 'summit-unimog'
  | 'arctic-van'
  | 'half-track'
  | 'glacier-titan'
  | 'snowcat-groomer'
  | 'aurora-supercar'
  | 'mammoth-dump'
  | 'cryo-hover';

export interface VehicleDefinition {
  id: VehicleId;
  name: string;
  category: 'Utility' | 'Drift' | 'Crawler' | 'Heavy' | 'Exotic';
  tagline: string;
  cost: number;
  speedMult: number;
  bladeBonusMeters: number;
  driftComboMult: number;
  coinMult: number;
  snowDragMult: number;
  turnMult: number;
  statsSummary: string;
}

export interface UpgradeDefinition {
  key: UpgradeKey;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  statLabel: (level: number) => string;
}

export interface TruckPaint {
  id: string;
  name: string;
  hex: string;
  accentHex: string;
  cost: number;
}

export interface ShiftConfig {
  shiftNumber: number;
  title: string;
  subtitle: string;
  durationSec: number;
  targetPercent: number;
  snowDepth: number;
  driftCount: number;
  goldenDriftCount: number;
  overdriveCrateCount: number;
  payoutMultiplier: number;
  skyHex: string;
  fogHex: string;
  sunHex: string;
  sunIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  snowfallIntensity: number;
}

export interface ShiftMission {
  id: string;
  label: string;
  current: number;
  target: number;
  rewardCoins: number;
  completed: boolean;
}

export interface GameHudSnapshot {
  screen: GameScreen;
  shiftNumber: number;
  shiftTitle: string;
  timeRemaining: number;
  clearedPercent: number;
  targetPercent: number;
  coins: number;
  totalCoinsEarned: number;
  comboMultiplier: number;
  comboPoints: number;
  comboTimerRatio: number;
  isDrifting: boolean;
  boostCharge: number;
  isBoosting: boolean;
  overdriveRemaining: number;
  speedKmh: number;
  nearGarage: boolean;
  driftsSmashed: number;
  totalDrifts: number;
  lastShiftBonus: number;
  lastShiftPerfection: boolean;
  muted: boolean;
  missions: ShiftMission[];
  eventBanner: string | null;
  activeVehicleName: string;
}

export interface UpgradeLevels {
  bladeWidth: number;
  enginePower: number;
  driftTires: number;
  saltSpreader: number;
  turboBoost: number;
  driftMagnet: number;
  heatedChassis: number;
  shiftClock: number;
}

export interface CareerStats {
  shiftsCompleted: number;
  driftsSmashed: number;
  bestCombo: number;
  cratesCollected: number;
}

export interface PersistentSave {
  coins: number;
  totalCoinsEarned: number;
  highestShift: number;
  upgrades: UpgradeLevels;
  selectedPaint: string;
  unlockedPaints: string[];
  selectedVehicle: VehicleId;
  unlockedVehicles: VehicleId[];
  muted: boolean;
  stats: CareerStats;
}

export const VEHICLES: VehicleDefinition[] = [
  {
    id: 'alpine-rig',
    name: 'Frostcrest 4x4',
    category: 'Utility',
    tagline: 'Reliable mountain pickup with balanced torque and crisp handling.',
    cost: 0,
    speedMult: 1.0,
    bladeBonusMeters: 0,
    driftComboMult: 1.0,
    coinMult: 1.0,
    snowDragMult: 1.0,
    turnMult: 1.0,
    statsSummary: 'Balanced · 4x4',
  },
  {
    id: 'mini-keivan',
    name: 'Alpine Kei Mini-Plow',
    category: 'Utility',
    tagline: 'Featherweight cab-over micro truck with razor-sharp alley turning.',
    cost: 120,
    speedMult: 1.08,
    bladeBonusMeters: 0.05,
    driftComboMult: 1.15,
    coinMult: 1.12,
    snowDragMult: 0.92,
    turnMult: 1.24,
    statsSummary: '+24% Turn · +12% Coins',
  },
  {
    id: 'snow-buggy',
    name: 'Powder Baja Buggy',
    category: 'Drift',
    tagline: 'Open roll-cage snow buggy tuned for wild sideways powerslides.',
    cost: 185,
    speedMult: 1.16,
    bladeBonusMeters: 0.1,
    driftComboMult: 1.35,
    coinMult: 1.1,
    snowDragMult: 0.85,
    turnMult: 1.2,
    statsSummary: '+16% Speed · +35% Drift Combo',
  },
  {
    id: 'rally-coupe',
    name: 'Timberline Drift Coupe',
    category: 'Drift',
    tagline: 'Wide-fender AWD rally fastback with quad spotlight pod & wing.',
    cost: 260,
    speedMult: 1.22,
    bladeBonusMeters: 0.18,
    driftComboMult: 1.42,
    coinMult: 1.14,
    snowDragMult: 0.78,
    turnMult: 1.18,
    statsSummary: '+22% Speed · +42% Drift Combo',
  },
  {
    id: 'ranger-suv',
    name: 'Ridgewood Trail SUV',
    category: 'Utility',
    tagline: 'Armored mountain patrol SUV with expedition rack and wide V-blade.',
    cost: 340,
    speedMult: 1.12,
    bladeBonusMeters: 0.42,
    driftComboMult: 1.18,
    coinMult: 1.2,
    snowDragMult: 0.55,
    turnMult: 1.06,
    statsSummary: '+0.42m Blade · +20% Coins',
  },
  {
    id: 'vintage-tractor',
    name: 'Heritage Farm Tractor',
    category: 'Crawler',
    tagline: 'Tall rear-lugged alpine tractor that shrugs off knee-deep drifts.',
    cost: 410,
    speedMult: 1.04,
    bladeBonusMeters: 0.62,
    driftComboMult: 1.15,
    coinMult: 1.24,
    snowDragMult: 0.3,
    turnMult: 1.12,
    statsSummary: '+0.62m Blade · -70% Snow Drag',
  },
  {
    id: 'summit-unimog',
    name: 'Summit Unimog',
    category: 'Crawler',
    tagline: 'High-clearance cab-over expedition crawler with heated brine drum.',
    cost: 490,
    speedMult: 1.14,
    bladeBonusMeters: 0.68,
    driftComboMult: 1.2,
    coinMult: 1.28,
    snowDragMult: 0.28,
    turnMult: 1.04,
    statsSummary: '+0.68m Blade · +28% Coins',
  },
  {
    id: 'arctic-van',
    name: 'Blizzard Rescue Van',
    category: 'Utility',
    tagline: 'Heavy-duty winter response van with dual salt sprayers & amber bar.',
    cost: 575,
    speedMult: 1.18,
    bladeBonusMeters: 0.58,
    driftComboMult: 1.25,
    coinMult: 1.35,
    snowDragMult: 0.36,
    turnMult: 1.05,
    statsSummary: '+18% Speed · +35% Coins',
  },
  {
    id: 'half-track',
    name: 'Tundra Half-Track',
    category: 'Crawler',
    tagline: 'Steered front skis & rear caterpillar treads built for storm ridges.',
    cost: 680,
    speedMult: 1.2,
    bladeBonusMeters: 0.82,
    driftComboMult: 1.28,
    coinMult: 1.34,
    snowDragMult: 0.16,
    turnMult: 1.08,
    statsSummary: '+0.82m Blade · Tracked Grip',
  },
  {
    id: 'glacier-titan',
    name: 'Glacier Titan 6x6',
    category: 'Heavy',
    tagline: 'Six-wheel alpine flagship with twin beacons and heavy dozer blade.',
    cost: 800,
    speedMult: 1.25,
    bladeBonusMeters: 0.92,
    driftComboMult: 1.26,
    coinMult: 1.4,
    snowDragMult: 0.2,
    turnMult: 1.0,
    statsSummary: '+25% Speed · +0.92m Blade',
  },
  {
    id: 'snowcat-groomer',
    name: 'Piste Snowcat Groomer',
    category: 'Heavy',
    tagline: 'Dual-track ski slope groomer with colossal hydraulic wing plow.',
    cost: 960,
    speedMult: 1.18,
    bladeBonusMeters: 1.24,
    driftComboMult: 1.3,
    coinMult: 1.48,
    snowDragMult: 0.08,
    turnMult: 1.14,
    statsSummary: '+1.24m Blade · +48% Coins',
  },
  {
    id: 'aurora-supercar',
    name: 'Aurora GT-Snow',
    category: 'Exotic',
    tagline: 'Mid-engine winter supercar with carbon wedge plow & insane drift pace.',
    cost: 1180,
    speedMult: 1.42,
    bladeBonusMeters: 0.68,
    driftComboMult: 1.65,
    coinMult: 1.45,
    snowDragMult: 0.24,
    turnMult: 1.26,
    statsSummary: '+42% Speed · +65% Drift Combo',
  },
  {
    id: 'mammoth-dump',
    name: 'Mammoth Quarry Dozer',
    category: 'Heavy',
    tagline: 'Colossal alpine mining hauler with an industrial-wide snow scoop.',
    cost: 1450,
    speedMult: 1.24,
    bladeBonusMeters: 1.45,
    driftComboMult: 1.32,
    coinMult: 1.65,
    snowDragMult: 0.05,
    turnMult: 0.98,
    statsSummary: '+1.45m Blade · +65% Coins',
  },
  {
    id: 'cryo-hover',
    name: 'Cryo-Jet Hover Rig',
    category: 'Exotic',
    tagline: 'Twin-turbine thermal snow skimmer — zero snow drag and blistering speed.',
    cost: 1850,
    speedMult: 1.48,
    bladeBonusMeters: 1.35,
    driftComboMult: 1.75,
    coinMult: 1.85,
    snowDragMult: 0.0,
    turnMult: 1.32,
    statsSummary: '+48% Speed · 0 Drag · +85% Coins',
  },
];

export const UPGRADE_DEFINITIONS: UpgradeDefinition[] = [
  {
    key: 'bladeWidth',
    name: 'Wide-Angle V-Blade',
    description: 'Extends hydraulic side wings on your plow for wider snow paths.',
    maxLevel: 6,
    baseCost: 80,
    costMultiplier: 1.62,
    statLabel: (lvl) => `${(2.8 + (lvl - 1) * 0.55).toFixed(1)}m blade`,
  },
  {
    key: 'enginePower',
    name: 'Alpine Diesel V8',
    description: 'Higher top speed, quicker acceleration, and stronger deep-drift push.',
    maxLevel: 6,
    baseCost: 85,
    costMultiplier: 1.62,
    statLabel: (lvl) => `+${(lvl - 1) * 14}% power`,
  },
  {
    key: 'driftTires',
    name: 'Studded Drift Tires',
    description: 'Sharper turn bite, silky slides, and faster drift combo multipliers.',
    maxLevel: 6,
    baseCost: 75,
    costMultiplier: 1.58,
    statLabel: (lvl) => `+${(lvl - 1) * 25}% combo rate`,
  },
  {
    key: 'saltSpreader',
    name: 'Heated Salt Spreader',
    description: 'Melts extra snow around the rear axle and increases coin payouts.',
    maxLevel: 6,
    baseCost: 95,
    costMultiplier: 1.65,
    statLabel: (lvl) => `+${(lvl - 1) * 22}% coin value`,
  },
  {
    key: 'turboBoost',
    name: 'Nitro Snow-Blower',
    description: 'Supercharges Boost thrust and speeds up turbo recharge.',
    maxLevel: 5,
    baseCost: 110,
    costMultiplier: 1.7,
    statLabel: (lvl) => `${Math.round(42 + (lvl - 1) * 16)}% boost thrust`,
  },
  {
    key: 'driftMagnet',
    name: 'Snow-Magnet Vacuum',
    description: 'Pulls nearby bonus snowdrifts & canisters in wider, and extends combo timer.',
    maxLevel: 5,
    baseCost: 105,
    costMultiplier: 1.68,
    statLabel: (lvl) => `+${(lvl - 1) * 0.7}m pull · +${((lvl - 1) * 0.4).toFixed(1)}s combo`,
  },
  {
    key: 'heatedChassis',
    name: 'Thermal Defrost Bumper',
    description: 'Radiates heat to melt snow edges passively and cuts deep-snow drag.',
    maxLevel: 5,
    baseCost: 115,
    costMultiplier: 1.7,
    statLabel: (lvl) => `-${Math.min(72, (lvl - 1) * 18)}% snow drag`,
  },
  {
    key: 'shiftClock',
    name: 'Auxiliary Fuel & Overtime',
    description: 'Adds +8 seconds to every shift timer and increases shift completion bonuses.',
    maxLevel: 5,
    baseCost: 120,
    costMultiplier: 1.72,
    statLabel: (lvl) => `+${(lvl - 1) * 8}s shift · +${(lvl - 1) * 15}% bonus`,
  },
];

export const TRUCK_PAINTS: TruckPaint[] = [
  { id: 'alpine-red', name: 'Alpine Red', hex: '#d6342c', accentHex: '#f59e0b', cost: 0 },
  { id: 'timber-amber', name: 'Timber Amber', hex: '#d97706', accentHex: '#fef3c7', cost: 110 },
  { id: 'glacier-teal', name: 'Glacier Teal', hex: '#0d9488', accentHex: '#fbbf24', cost: 180 },
  { id: 'spruce-navy', name: 'Midnight Spruce', hex: '#1e3a5f', accentHex: '#f97316', cost: 250 },
  { id: 'aurora-violet', name: 'Aurora Violet', hex: '#6d28d9', accentHex: '#38bdf8', cost: 340 },
  { id: 'arctic-pearl', name: 'Arctic Pearl', hex: '#e2e8f0', accentHex: '#ef4444', cost: 420 },
  { id: 'cobalt-rush', name: 'Cobalt Rush', hex: '#2563eb', accentHex: '#facc15', cost: 520 },
  { id: 'molten-gold', name: 'Championship Gold', hex: '#eab308', accentHex: '#0f172a', cost: 680 },
];

export const SHIFTS: ShiftConfig[] = [
  {
    shiftNumber: 1,
    title: 'Crisp Morning Flurry',
    subtitle: 'Clear the main roads and town square before the bakery opens.',
    durationSec: 95,
    targetPercent: 72,
    snowDepth: 0.72,
    driftCount: 10,
    goldenDriftCount: 2,
    overdriveCrateCount: 2,
    payoutMultiplier: 1.0,
    skyHex: '#c7ddf0',
    fogHex: '#cde1f2',
    sunHex: '#fff0d4',
    sunIntensity: 2.35,
    hemiSkyHex: '#a5ccf0',
    hemiGroundHex: '#596b80',
    hemiIntensity: 1.05,
    snowfallIntensity: 0.45,
  },
  {
    shiftNumber: 2,
    title: 'Golden Alpine Dusk',
    subtitle: 'Deeper drifts rolled off the peaks. Keep those drift combos rolling.',
    durationSec: 100,
    targetPercent: 78,
    snowDepth: 0.85,
    driftCount: 13,
    goldenDriftCount: 3,
    overdriveCrateCount: 3,
    payoutMultiplier: 1.35,
    skyHex: '#d9b59c',
    fogHex: '#d4b3a3',
    sunHex: '#ffbe7b',
    sunIntensity: 2.15,
    hemiSkyHex: '#8da9d4',
    hemiGroundHex: '#4f5469',
    hemiIntensity: 0.95,
    snowfallIntensity: 0.65,
  },
  {
    shiftNumber: 3,
    title: 'Lanternlight Blizzard',
    subtitle: 'Cozy cabin windows glow under heavy snowfall. Watch the corners!',
    durationSec: 105,
    targetPercent: 82,
    snowDepth: 0.95,
    driftCount: 16,
    goldenDriftCount: 3,
    overdriveCrateCount: 3,
    payoutMultiplier: 1.75,
    skyHex: '#20324b',
    fogHex: '#253954',
    sunHex: '#9ec5ff',
    sunIntensity: 1.45,
    hemiSkyHex: '#4c6d99',
    hemiGroundHex: '#28364a',
    hemiIntensity: 0.9,
    snowfallIntensity: 1.0,
  },
  {
    shiftNumber: 4,
    title: 'Aurora Summit Storm',
    subtitle: 'Powder packed from end to end. Maximum drift payouts active.',
    durationSec: 110,
    targetPercent: 85,
    snowDepth: 1.0,
    driftCount: 18,
    goldenDriftCount: 4,
    overdriveCrateCount: 4,
    payoutMultiplier: 2.2,
    skyHex: '#183442',
    fogHex: '#1e3e4d',
    sunHex: '#a7f3d0',
    sunIntensity: 1.65,
    hemiSkyHex: '#5eead4',
    hemiGroundHex: '#253547',
    hemiIntensity: 0.95,
    snowfallIntensity: 1.15,
  },
  {
    shiftNumber: 5,
    title: 'Rosy Ridge Sunrise',
    subtitle: 'Alpenglow paints the valley pink as fresh powder blankets every lane.',
    durationSec: 110,
    targetPercent: 86,
    snowDepth: 0.96,
    driftCount: 20,
    goldenDriftCount: 4,
    overdriveCrateCount: 4,
    payoutMultiplier: 2.6,
    skyHex: '#e4b8c8',
    fogHex: '#dfbac7',
    sunHex: '#ffd7ba',
    sunIntensity: 2.2,
    hemiSkyHex: '#f9a8d4',
    hemiGroundHex: '#525270',
    hemiIntensity: 1.0,
    snowfallIntensity: 0.75,
  },
  {
    shiftNumber: 6,
    title: 'Midnight Whiteout',
    subtitle: 'High-stakes nocturnal snow emergency. Headlights & beacons on full!',
    durationSec: 115,
    targetPercent: 88,
    snowDepth: 1.0,
    driftCount: 22,
    goldenDriftCount: 5,
    overdriveCrateCount: 4,
    payoutMultiplier: 3.1,
    skyHex: '#131d2e',
    fogHex: '#182438',
    sunHex: '#bfdbfe',
    sunIntensity: 1.25,
    hemiSkyHex: '#3b5984',
    hemiGroundHex: '#1a2433',
    hemiIntensity: 0.85,
    snowfallIntensity: 1.25,
  },
];

export function getShiftConfig(shiftNumber: number): ShiftConfig {
  const idx = (shiftNumber - 1) % SHIFTS.length;
  const cycle = Math.floor((shiftNumber - 1) / SHIFTS.length);
  const base = SHIFTS[idx];
  return {
    ...base,
    shiftNumber,
    targetPercent: Math.min(94, base.targetPercent + cycle * 2),
    payoutMultiplier: Number((base.payoutMultiplier * (1 + cycle * 0.5)).toFixed(2)),
  };
}

export function getUpgradeCost(def: UpgradeDefinition, currentLevel: number): number {
  if (currentLevel >= def.maxLevel) return 0;
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, currentLevel - 1));
}

export function getDriverRank(stats: CareerStats): { title: string; nextAt: number | null } {
  const s = stats.shiftsCompleted;
  if (s >= 25) return { title: 'Frostcrest Legend', nextAt: null };
  if (s >= 15) return { title: 'Avalanche Commander', nextAt: 25 };
  if (s >= 9) return { title: 'Blizzard Ace', nextAt: 15 };
  if (s >= 5) return { title: 'Alpine Drift Pro', nextAt: 9 };
  if (s >= 2) return { title: 'Snow Patrol Driver', nextAt: 5 };
  return { title: 'Rookie Ploughman', nextAt: 2 };
}

const STORAGE_KEY = 'frostcrest_plow_save_v1';

export function createDefaultSave(): PersistentSave {
  return {
    coins: 0,
    totalCoinsEarned: 0,
    highestShift: 1,
    upgrades: {
      bladeWidth: 1,
      enginePower: 1,
      driftTires: 1,
      saltSpreader: 1,
      turboBoost: 1,
      driftMagnet: 1,
      heatedChassis: 1,
      shiftClock: 1,
    },
    selectedPaint: 'alpine-red',
    unlockedPaints: ['alpine-red'],
    selectedVehicle: 'alpine-rig',
    unlockedVehicles: ['alpine-rig'],
    muted: false,
    stats: {
      shiftsCompleted: 0,
      driftsSmashed: 0,
      bestCombo: 1,
      cratesCollected: 0,
    },
  };
}

export function loadSave(): PersistentSave {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<PersistentSave>;
    const def = createDefaultSave();
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : def.coins,
      totalCoinsEarned: typeof parsed.totalCoinsEarned === 'number' ? parsed.totalCoinsEarned : def.totalCoinsEarned,
      highestShift: typeof parsed.highestShift === 'number' ? parsed.highestShift : def.highestShift,
      upgrades: {
        bladeWidth: parsed.upgrades?.bladeWidth ?? 1,
        enginePower: parsed.upgrades?.enginePower ?? 1,
        driftTires: parsed.upgrades?.driftTires ?? 1,
        saltSpreader: parsed.upgrades?.saltSpreader ?? 1,
        turboBoost: parsed.upgrades?.turboBoost ?? 1,
        driftMagnet: parsed.upgrades?.driftMagnet ?? 1,
        heatedChassis: parsed.upgrades?.heatedChassis ?? 1,
        shiftClock: parsed.upgrades?.shiftClock ?? 1,
      },
      selectedPaint: parsed.selectedPaint ?? def.selectedPaint,
      unlockedPaints: Array.isArray(parsed.unlockedPaints) && parsed.unlockedPaints.length > 0
        ? parsed.unlockedPaints
        : def.unlockedPaints,
      selectedVehicle: parsed.selectedVehicle ?? def.selectedVehicle,
      unlockedVehicles: Array.isArray(parsed.unlockedVehicles) && parsed.unlockedVehicles.length > 0
        ? parsed.unlockedVehicles
        : def.unlockedVehicles,
      muted: Boolean(parsed.muted),
      stats: {
        shiftsCompleted: parsed.stats?.shiftsCompleted ?? 0,
        driftsSmashed: parsed.stats?.driftsSmashed ?? 0,
        bestCombo: parsed.stats?.bestCombo ?? 1,
        cratesCollected: parsed.stats?.cratesCollected ?? 0,
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: PersistentSave): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}
