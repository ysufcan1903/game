export type GameScreen = 'title' | 'playing' | 'paused' | 'shop' | 'shiftComplete' | 'shiftFailed';

export type UpgradeKey = 'bladeWidth' | 'enginePower' | 'driftTires' | 'saltSpreader' | 'turboBoost';

export type VehicleId = 'alpine-rig' | 'rally-coupe' | 'summit-unimog' | 'glacier-titan';

export interface VehicleDefinition {
  id: VehicleId;
  name: string;
  tagline: string;
  cost: number;
  speedMult: number;
  bladeBonusMeters: number;
  driftComboMult: number;
  coinMult: number;
  snowDragMult: number;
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
  speedKmh: number;
  nearGarage: boolean;
  driftsSmashed: number;
  totalDrifts: number;
  lastShiftBonus: number;
  lastShiftPerfection: boolean;
  muted: boolean;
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
}

export interface UpgradeLevels {
  bladeWidth: number;
  enginePower: number;
  driftTires: number;
  saltSpreader: number;
  turboBoost: number;
}

export const VEHICLES: VehicleDefinition[] = [
  {
    id: 'alpine-rig',
    name: 'Frostcrest 4x4',
    tagline: 'Reliable mountain pickup with balanced torque and crisp handling.',
    cost: 0,
    speedMult: 1.0,
    bladeBonusMeters: 0,
    driftComboMult: 1.0,
    coinMult: 1.0,
    snowDragMult: 1.0,
    statsSummary: 'Balanced · 4x4',
  },
  {
    id: 'rally-coupe',
    name: 'Timberline Drift Coupe',
    tagline: 'Wide-fender AWD rally coupe built for long sideways snow slides.',
    cost: 260,
    speedMult: 1.18,
    bladeBonusMeters: 0.15,
    driftComboMult: 1.3,
    coinMult: 1.08,
    snowDragMult: 0.85,
    statsSummary: '+18% Speed · +30% Drift Combo',
  },
  {
    id: 'summit-unimog',
    name: 'Summit Unimog',
    tagline: 'High-clearance cab-over crawler that powers straight through deep drifts.',
    cost: 480,
    speedMult: 1.08,
    bladeBonusMeters: 0.55,
    driftComboMult: 1.12,
    coinMult: 1.18,
    snowDragMult: 0.35,
    statsSummary: '+0.55m Blade · +18% Coins',
  },
  {
    id: 'glacier-titan',
    name: 'Glacier Titan 6x6',
    tagline: 'Six-wheel alpine flagship with twin beacons and oversized dozer blade.',
    cost: 780,
    speedMult: 1.24,
    bladeBonusMeters: 0.85,
    driftComboMult: 1.22,
    coinMult: 1.28,
    snowDragMult: 0.25,
    statsSummary: '+24% Speed · +0.85m Blade · +28% Coins',
  },
];

export const UPGRADE_DEFINITIONS: UpgradeDefinition[] = [
  {
    key: 'bladeWidth',
    name: 'Wide-Angle V-Blade',
    description: 'Extends hydraulic side wings on your plow for wider snow paths.',
    maxLevel: 5,
    baseCost: 85,
    costMultiplier: 1.65,
    statLabel: (lvl) => `${(2.8 + (lvl - 1) * 0.55).toFixed(1)}m blade`,
  },
  {
    key: 'enginePower',
    name: 'Alpine Diesel V8',
    description: 'Higher top speed, quicker acceleration, and stronger deep-drift push.',
    maxLevel: 5,
    baseCost: 90,
    costMultiplier: 1.65,
    statLabel: (lvl) => `${Math.round(18 + (lvl - 1) * 3.2)} km/h base`,
  },
  {
    key: 'driftTires',
    name: 'Studded Drift Tires',
    description: 'Sharper turn bite, silky slides, and faster drift combo multipliers.',
    maxLevel: 5,
    baseCost: 80,
    costMultiplier: 1.6,
    statLabel: (lvl) => `+${(lvl - 1) * 25}% combo rate`,
  },
  {
    key: 'saltSpreader',
    name: 'Heated Salt Spreader',
    description: 'Melts extra snow around the rear axle and increases coin payouts.',
    maxLevel: 5,
    baseCost: 100,
    costMultiplier: 1.7,
    statLabel: (lvl) => `+${(lvl - 1) * 22}% coin value`,
  },
  {
    key: 'turboBoost',
    name: 'Nitro Snow-Blower',
    description: 'Supercharges Shift boost thrust and cuts turbo recharge time.',
    maxLevel: 4,
    baseCost: 120,
    costMultiplier: 1.75,
    statLabel: (lvl) => `${Math.round(45 + (lvl - 1) * 18)}% boost thrust`,
  },
];

export const TRUCK_PAINTS: TruckPaint[] = [
  { id: 'alpine-red', name: 'Alpine Red', hex: '#d6342c', accentHex: '#f59e0b', cost: 0 },
  { id: 'timber-amber', name: 'Timber Amber', hex: '#d97706', accentHex: '#fef3c7', cost: 140 },
  { id: 'glacier-teal', name: 'Glacier Teal', hex: '#0d9488', accentHex: '#fbbf24', cost: 220 },
  { id: 'spruce-navy', name: 'Midnight Spruce', hex: '#1e3a5f', accentHex: '#f97316', cost: 320 },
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
    driftCount: 14,
    payoutMultiplier: 1.3,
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
    driftCount: 18,
    payoutMultiplier: 1.65,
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
    driftCount: 22,
    payoutMultiplier: 2.1,
    skyHex: '#183442',
    fogHex: '#1e3e4d',
    sunHex: '#a7f3d0',
    sunIntensity: 1.65,
    hemiSkyHex: '#5eead4',
    hemiGroundHex: '#253547',
    hemiIntensity: 0.95,
    snowfallIntensity: 1.15,
  },
];

export function getShiftConfig(shiftNumber: number): ShiftConfig {
  const idx = (shiftNumber - 1) % SHIFTS.length;
  const cycle = Math.floor((shiftNumber - 1) / SHIFTS.length);
  const base = SHIFTS[idx];
  return {
    ...base,
    shiftNumber,
    targetPercent: Math.min(92, base.targetPercent + cycle * 3),
    payoutMultiplier: Number((base.payoutMultiplier * (1 + cycle * 0.45)).toFixed(2)),
  };
}

export function getUpgradeCost(def: UpgradeDefinition, currentLevel: number): number {
  if (currentLevel >= def.maxLevel) return 0;
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, currentLevel - 1));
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
    },
    selectedPaint: 'alpine-red',
    unlockedPaints: ['alpine-red'],
    selectedVehicle: 'alpine-rig',
    unlockedVehicles: ['alpine-rig'],
    muted: false,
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
