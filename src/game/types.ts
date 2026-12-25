import { LanguageCode, detectDefaultLanguage } from './i18n';

export type GameScreen = 'title' | 'playing' | 'paused' | 'shop' | 'shiftComplete' | 'shiftFailed';

export type MapId = 'alpine' | 'desert' | 'mud' | 'flood' | 'quarry' | 'volcano';

export type UpgradeKey =
  | 'bladeWidth'
  | 'enginePower'
  | 'driftTires'
  | 'saltSpreader'
  | 'turboBoost'
  | 'driftMagnet'
  | 'heatedChassis'
  | 'shiftClock'
  | 'suspension'
  | 'coinMultiplier'
  | 'overdriveDuration'
  | 'bladeArmor';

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

export type RimStyleId = 'stock' | 'chrome-dish' | 'gold-rally' | 'cyan-turbine';
export type UnderglowId = 'none' | 'ice-blue' | 'amber-fire' | 'emerald-aurora' | 'crimson-pulse';
export type BladeSkinId = 'standard' | 'hazard-stripes' | 'chrome-steel' | 'obsidian-gold';
export type RoofModId = 'beacon' | 'led-bar' | 'twin-horns' | 'spoiler-wing';
export type ExhaustModId = 'standard' | 'frost-mist' | 'turbo-flame';

export interface VehicleMods {
  rimStyle: RimStyleId;
  underglow: UnderglowId;
  bladeSkin: BladeSkinId;
  roofMod: RoofModId;
  exhaustMod: ExhaustModId;
}

export type ModSlot = keyof VehicleMods;

export interface ModOption<T extends string = string> {
  id: T;
  slot: ModSlot;
  name: string;
  description: string;
  cost: number;
  swatchHex?: string;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  debrisName: string;
  tagline: string;
  cost: number;
  payoutBonusMult: number;
  dragMult: number;
  skyHex: string;
  fogHex: string;
  sunHex: string;
  sunIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  particleHex: number;
  sprayHex: number;
  badgeColor: string;
}

export interface IapPackDefinition {
  id: string;
  sku: string;
  name: string;
  description: string;
  priceLabel: string;
  coinsGrant: number;
  grantsVip?: boolean;
  grantsUnderglow?: UnderglowId;
  highlight?: string;
}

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
  language: LanguageCode;
  mapId: MapId;
  mapName: string;
  debrisName: string;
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
  suspension: number;
  coinMultiplier: number;
  overdriveDuration: number;
  bladeArmor: number;
}

export interface CareerStats {
  shiftsCompleted: number;
  driftsSmashed: number;
  bestCombo: number;
  cratesCollected: number;
}

export interface PersistentSave {
  language: LanguageCode;
  coins: number;
  totalCoinsEarned: number;
  highestShift: number;
  selectedMap: MapId;
  unlockedMaps: MapId[];
  upgrades: UpgradeLevels;
  selectedPaint: string;
  unlockedPaints: string[];
  selectedVehicle: VehicleId;
  unlockedVehicles: VehicleId[];
  mods: VehicleMods;
  unlockedMods: string[];
  vipPass: boolean;
  purchasedIapIds: string[];
  muted: boolean;
  stats: CareerStats;
}

export const MAPS: MapDefinition[] = [
  {
    id: 'alpine',
    name: 'Snowy Village',
    debrisName: 'Powder Snow',
    tagline: 'Cozy mountain chalets, frozen creek bridges, and fresh morning snow.',
    cost: 0,
    payoutBonusMult: 1.0,
    dragMult: 1.0,
    skyHex: '#c7ddf0',
    fogHex: '#cde1f2',
    sunHex: '#fff0d4',
    sunIntensity: 2.3,
    hemiSkyHex: '#a5ccf0',
    hemiGroundHex: '#596b80',
    hemiIntensity: 1.05,
    particleHex: 0xf8fbff,
    sprayHex: 0xf2f8ff,
    badgeColor: '#38bdf8',
  },
  {
    id: 'desert',
    name: 'Desert Dunes',
    debrisName: 'Desert Sand',
    tagline: 'Sun-baked red rock canyon highways buried under thick golden sand.',
    cost: 0,
    payoutBonusMult: 1.15,
    dragMult: 1.1,
    skyHex: '#e6b896',
    fogHex: '#dfb191',
    sunHex: '#ffd7a1',
    sunIntensity: 2.55,
    hemiSkyHex: '#fde68a',
    hemiGroundHex: '#7c4a34',
    hemiIntensity: 1.0,
    particleHex: 0xf5d0a9,
    sprayHex: 0xe6b87d,
    badgeColor: '#f59e0b',
  },
  {
    id: 'mud',
    name: 'Arid Mud Flats',
    debrisName: 'Thick Mud',
    tagline: 'Cracked badlands coated in sticky, heavy brown mud slabs.',
    cost: 0,
    payoutBonusMult: 1.25,
    dragMult: 1.38,
    skyHex: '#c8a78c',
    fogHex: '#c09f84',
    sunHex: '#ffcf96',
    sunIntensity: 2.35,
    hemiSkyHex: '#e7c6a5',
    hemiGroundHex: '#543b2a',
    hemiIntensity: 0.98,
    particleHex: 0xc2a183,
    sprayHex: 0x6b4b35,
    badgeColor: '#b45309',
  },
  {
    id: 'flood',
    name: 'Flood Harbor',
    debrisName: 'Floodwater',
    tagline: 'Sweep shimmering coastal floodwater off waterfront streets!',
    cost: 0,
    payoutBonusMult: 1.3,
    dragMult: 0.92,
    skyHex: '#8ab8d6',
    fogHex: '#92bfd9',
    sunHex: '#e0f2fe',
    sunIntensity: 2.2,
    hemiSkyHex: '#7dd3fc',
    hemiGroundHex: '#33526e',
    hemiIntensity: 1.08,
    particleHex: 0xbae6fd,
    sprayHex: 0x38bdf8,
    badgeColor: '#0ea5e9',
  },
  {
    id: 'quarry',
    name: 'Industrial Quarry',
    debrisName: 'Soot & Gravel',
    tagline: 'Heavy steel depots buried under coal soot, slag, and gravel.',
    cost: 0,
    payoutBonusMult: 1.4,
    dragMult: 1.24,
    skyHex: '#4b5563',
    fogHex: '#525c6b',
    sunHex: '#fed7aa',
    sunIntensity: 2.0,
    hemiSkyHex: '#94a3b8',
    hemiGroundHex: '#374151',
    hemiIntensity: 0.95,
    particleHex: 0xcbd5e1,
    sprayHex: 0x78716c,
    badgeColor: '#94a3b8',
  },
  {
    id: 'volcano',
    name: 'Volcanic Ridge',
    debrisName: 'Volcanic Ash',
    tagline: 'Obsidian switchbacks covered in volcanic ash and glowing embers.',
    cost: 0,
    payoutBonusMult: 1.55,
    dragMult: 1.3,
    skyHex: '#2e2429',
    fogHex: '#382a30',
    sunHex: '#fb923c',
    sunIntensity: 2.05,
    hemiSkyHex: '#fca5a5',
    hemiGroundHex: '#291d1d',
    hemiIntensity: 0.92,
    particleHex: 0xfb923c,
    sprayHex: 0x4b4746,
    badgeColor: '#f43f5e',
  },
];

// Rebalanced high prices so players cannot buy new rigs on their first run!
export const VEHICLES: VehicleDefinition[] = [
  {
    id: 'alpine-rig',
    name: 'Frostcrest 4x4',
    category: 'Utility',
    tagline: 'Reliable starter utility pickup with balanced torque and crisp handling.',
    cost: 0,
    speedMult: 1.0,
    bladeBonusMeters: 0,
    driftComboMult: 1.0,
    coinMult: 1.0,
    snowDragMult: 1.0,
    turnMult: 1.0,
    statsSummary: 'Balanced · 4x4 Pickup',
  },
  {
    id: 'mini-keivan',
    name: 'Alpine Kei Mini',
    category: 'Utility',
    tagline: 'Stubby Japanese cab-over mini truck with razor-sharp alley turning.',
    cost: 1800,
    speedMult: 1.08,
    bladeBonusMeters: 0.08,
    driftComboMult: 1.15,
    coinMult: 1.12,
    snowDragMult: 0.92,
    turnMult: 1.26,
    statsSummary: '+26% Turn · +12% Coins',
  },
  {
    id: 'snow-buggy',
    name: 'Baja Tube Buggy',
    category: 'Drift',
    tagline: 'Open roll-cage desert & snow buggy with giant paddle tires & rear wing.',
    cost: 3400,
    speedMult: 1.18,
    bladeBonusMeters: 0.14,
    driftComboMult: 1.38,
    coinMult: 1.15,
    snowDragMult: 0.84,
    turnMult: 1.22,
    statsSummary: '+18% Speed · +38% Drift Combo',
  },
  {
    id: 'rally-coupe',
    name: 'Timberline Drift Coupe',
    category: 'Drift',
    tagline: 'Wide-fender AWD rally fastback with quad spotlight pod & drift wing.',
    cost: 5800,
    speedMult: 1.24,
    bladeBonusMeters: 0.2,
    driftComboMult: 1.46,
    coinMult: 1.22,
    snowDragMult: 0.76,
    turnMult: 1.2,
    statsSummary: '+24% Speed · +46% Drift Combo',
  },
  {
    id: 'ranger-suv',
    name: 'Ridgewood Trail SUV',
    category: 'Utility',
    tagline: 'Boxy expedition 4x4 SUV with roof rack, rear spare wheel & wide plow.',
    cost: 8500,
    speedMult: 1.14,
    bladeBonusMeters: 0.45,
    driftComboMult: 1.2,
    coinMult: 1.28,
    snowDragMult: 0.55,
    turnMult: 1.08,
    statsSummary: '+0.45m Blade · +28% Coins',
  },
  {
    id: 'vintage-tractor',
    name: 'Heritage Farm Tractor',
    category: 'Crawler',
    tagline: 'Narrow hood & oversized rear tractor tires built for deep mud and sand.',
    cost: 12000,
    speedMult: 1.06,
    bladeBonusMeters: 0.65,
    driftComboMult: 1.18,
    coinMult: 1.35,
    snowDragMult: 0.28,
    turnMult: 1.14,
    statsSummary: '+0.65m Blade · -72% Drag',
  },
  {
    id: 'summit-unimog',
    name: 'Summit Unimog',
    category: 'Crawler',
    tagline: 'High-clearance cab-over expedition rig with snorkel & heated tank.',
    cost: 16500,
    speedMult: 1.16,
    bladeBonusMeters: 0.72,
    driftComboMult: 1.22,
    coinMult: 1.4,
    snowDragMult: 0.25,
    turnMult: 1.06,
    statsSummary: '+0.72m Blade · +40% Coins',
  },
  {
    id: 'arctic-van',
    name: 'Blizzard Rescue Van',
    category: 'Utility',
    tagline: 'Long heavy-duty response van with twin lightbar & high-output sprayers.',
    cost: 22000,
    speedMult: 1.2,
    bladeBonusMeters: 0.64,
    driftComboMult: 1.28,
    coinMult: 1.46,
    snowDragMult: 0.34,
    turnMult: 1.06,
    statsSummary: '+20% Speed · +46% Coins',
  },
  {
    id: 'half-track',
    name: 'Tundra Ski Half-Track',
    category: 'Crawler',
    tagline: 'Steered front steel skis & armored rear caterpillar treads for tough terrain.',
    cost: 29000,
    speedMult: 1.22,
    bladeBonusMeters: 0.86,
    driftComboMult: 1.32,
    coinMult: 1.52,
    snowDragMult: 0.14,
    turnMult: 1.1,
    statsSummary: 'Front Skis + Rear Treads',
  },
  {
    id: 'glacier-titan',
    name: 'Glacier Titan 6x6',
    category: 'Heavy',
    tagline: 'Six-wheel heavy highway hauler with twin sleeper stacks & dozer blade.',
    cost: 38000,
    speedMult: 1.26,
    bladeBonusMeters: 0.96,
    driftComboMult: 1.3,
    coinMult: 1.6,
    snowDragMult: 0.18,
    turnMult: 1.02,
    statsSummary: '+26% Speed · +0.96m Blade',
  },
  {
    id: 'snowcat-groomer',
    name: 'Piste Twin-Track Cat',
    category: 'Heavy',
    tagline: 'Wide dual-caterpillar slope groomer with massive blade & rear tiller.',
    cost: 49000,
    speedMult: 1.2,
    bladeBonusMeters: 1.28,
    driftComboMult: 1.34,
    coinMult: 1.7,
    snowDragMult: 0.08,
    turnMult: 1.16,
    statsSummary: '+1.28m Blade · +70% Coins',
  },
  {
    id: 'aurora-supercar',
    name: 'Aurora Hyper-Wedge',
    category: 'Exotic',
    tagline: 'Ultra-low mid-engine supercar with aero canards & extreme drift speed.',
    cost: 62000,
    speedMult: 1.44,
    bladeBonusMeters: 0.72,
    driftComboMult: 1.72,
    coinMult: 1.78,
    snowDragMult: 0.22,
    turnMult: 1.28,
    statsSummary: '+44% Speed · +72% Drift Combo',
  },
  {
    id: 'mammoth-dump',
    name: 'Mammoth Quarry Hauler',
    category: 'Heavy',
    tagline: 'Colossal mining dump truck with angled rock bucket & widest scraper.',
    cost: 80000,
    speedMult: 1.25,
    bladeBonusMeters: 1.48,
    driftComboMult: 1.36,
    coinMult: 1.92,
    snowDragMult: 0.05,
    turnMult: 1.0,
    statsSummary: '+1.48m Blade · +92% Coins',
  },
  {
    id: 'cryo-hover',
    name: 'Cryo-Jet Hovercraft',
    category: 'Exotic',
    tagline: 'Wheel-less air-cushion skimmer with twin jet turbines & zero terrain drag.',
    cost: 110000,
    speedMult: 1.52,
    bladeBonusMeters: 1.38,
    driftComboMult: 1.85,
    coinMult: 2.15,
    snowDragMult: 0.0,
    turnMult: 1.34,
    statsSummary: '+52% Speed · 0 Drag · +115% Coins',
  },
];

// Much higher upgrade prices so upgrades require steady grinding!
export const UPGRADE_DEFINITIONS: UpgradeDefinition[] = [
  {
    key: 'bladeWidth',
    name: 'Wide-Angle V-Blade',
    description: 'Extends hydraulic side wings on your plow for wider clearing paths.',
    maxLevel: 7,
    baseCost: 480,
    costMultiplier: 1.82,
    statLabel: (lvl) => `${(2.8 + (lvl - 1) * 0.52).toFixed(1)}m blade`,
  },
  {
    key: 'enginePower',
    name: 'Twin-Turbo Diesel',
    description: 'Higher top speed, quicker acceleration, and stronger deep-pile push.',
    maxLevel: 7,
    baseCost: 520,
    costMultiplier: 1.82,
    statLabel: (lvl) => `+${(lvl - 1) * 14}% power`,
  },
  {
    key: 'driftTires',
    name: 'All-Terrain Drift Tires',
    description: 'Sharper corner bite, silky slides, and faster drift combo multipliers.',
    maxLevel: 7,
    baseCost: 450,
    costMultiplier: 1.8,
    statLabel: (lvl) => `+${(lvl - 1) * 24}% combo rate`,
  },
  {
    key: 'saltSpreader',
    name: 'Wash & Melt Sprayer',
    description: 'Melts snow or pressure-washes mud, sand & floodwater behind rear axle.',
    maxLevel: 7,
    baseCost: 580,
    costMultiplier: 1.84,
    statLabel: (lvl) => `+${(lvl - 1) * 20}% clear & pay`,
  },
  {
    key: 'turboBoost',
    name: 'Nitro Blower',
    description: 'Supercharges Boost thrust and cuts turbo recharge wait.',
    maxLevel: 6,
    baseCost: 620,
    costMultiplier: 1.85,
    statLabel: (lvl) => `${Math.round(42 + (lvl - 1) * 15)}% thrust`,
  },
  {
    key: 'driftMagnet',
    name: 'Debris Magnet Vacuum',
    description: 'Pulls bonus piles & Overdrive crates from further and extends combo timer.',
    maxLevel: 6,
    baseCost: 600,
    costMultiplier: 1.85,
    statLabel: (lvl) => `+${(lvl - 1) * 0.65}m pull`,
  },
  {
    key: 'heatedChassis',
    name: 'Thermal Air-Jet Skirt',
    description: 'Blasts heat & compressed air around the chassis to melt edges and cut drag.',
    maxLevel: 6,
    baseCost: 660,
    costMultiplier: 1.86,
    statLabel: (lvl) => `-${Math.min(75, (lvl - 1) * 15)}% drag`,
  },
  {
    key: 'shiftClock',
    name: 'Auxiliary Fuel Tank',
    description: 'Adds +8 seconds to every shift timer and increases completion payouts.',
    maxLevel: 6,
    baseCost: 700,
    costMultiplier: 1.86,
    statLabel: (lvl) => `+${(lvl - 1) * 8}s shift`,
  },
  {
    key: 'suspension',
    name: 'Hydraulic Air Suspension',
    description: 'Improves handling grip, bump recovery, and drift-exit speed burst.',
    maxLevel: 5,
    baseCost: 740,
    costMultiplier: 1.88,
    statLabel: (lvl) => `+${(lvl - 1) * 22}% exit surge`,
  },
  {
    key: 'coinMultiplier',
    name: 'Municipal Contract Bonus',
    description: 'Permanently boosts every coin earned from plowing, drifts, and missions.',
    maxLevel: 6,
    baseCost: 850,
    costMultiplier: 1.9,
    statLabel: (lvl) => `+${(lvl - 1) * 15}% all coins`,
  },
  {
    key: 'overdriveDuration',
    name: 'Cryo-Core Capacitor',
    description: 'Extends Overdrive crate duration and adds +1.5s shift time on pickup.',
    maxLevel: 5,
    baseCost: 780,
    costMultiplier: 1.88,
    statLabel: (lvl) => `${(6.5 + (lvl - 1) * 1.8).toFixed(1)}s overdrive`,
  },
  {
    key: 'bladeArmor',
    name: 'Tungsten Scraper Edge',
    description: 'Boosts bonus pile payouts and speeds up combo multiplier climb.',
    maxLevel: 5,
    baseCost: 820,
    costMultiplier: 1.88,
    statLabel: (lvl) => `+${(lvl - 1) * 22}% pile bonus`,
  },
];

export const MOD_OPTIONS: ModOption[] = [
  { id: 'stock', slot: 'rimStyle', name: 'Factory Steel', description: 'Original rugged steel rims.', cost: 0, swatchHex: '#94a3b8' },
  { id: 'chrome-dish', slot: 'rimStyle', name: 'Mirror Chrome', description: 'Polished deep-dish chrome hubs.', cost: 650, swatchHex: '#e2e8f0' },
  { id: 'gold-rally', slot: 'rimStyle', name: 'Gold Rally', description: 'Championship bronze-gold alloy hubs.', cost: 1400, swatchHex: '#f59e0b' },
  { id: 'cyan-turbine', slot: 'rimStyle', name: 'Cryo Neon Rim', description: 'Glowing cyan turbine wheels.', cost: 2600, swatchHex: '#38bdf8' },

  { id: 'none', slot: 'underglow', name: 'No Underglow', description: 'Clean stock underbody.', cost: 0, swatchHex: '#1e293b' },
  { id: 'ice-blue', slot: 'underglow', name: 'Ice Blue Neon', description: 'Cool cyan chassis underglow.', cost: 900, swatchHex: '#38bdf8' },
  { id: 'amber-fire', slot: 'underglow', name: 'Amber Hazard Glow', description: 'Warm amber underbody light.', cost: 1200, swatchHex: '#f59e0b' },
  { id: 'emerald-aurora', slot: 'underglow', name: 'Aurora Green', description: 'Northern lights emerald glow.', cost: 1800, swatchHex: '#34d399' },
  { id: 'crimson-pulse', slot: 'underglow', name: 'Crimson Flame', description: 'Aggressive red racing glow.', cost: 2400, swatchHex: '#f43f5e' },

  { id: 'standard', slot: 'bladeSkin', name: 'Painted Accent', description: 'Matches your cab trim color.', cost: 0, swatchHex: '#f59e0b' },
  { id: 'hazard-stripes', slot: 'bladeSkin', name: 'Hazard Stripes', description: 'High-vis yellow & black chevrons.', cost: 1100, swatchHex: '#eab308' },
  { id: 'chrome-steel', slot: 'bladeSkin', name: 'Mirror Dozer', description: 'Polished stainless steel blade.', cost: 1800, swatchHex: '#e2e8f0' },
  { id: 'obsidian-gold', slot: 'bladeSkin', name: 'Obsidian & Gold', description: 'Stealth black blade with gold edge.', cost: 2900, swatchHex: '#18181b' },

  { id: 'beacon', slot: 'roofMod', name: 'Standard Beacon', description: 'Rotating amber safety strobe.', cost: 0, swatchHex: '#f59e0b' },
  { id: 'led-bar', slot: 'roofMod', name: 'Off-Road LED Bar', description: 'Wide high-output roof lightbar.', cost: 950, swatchHex: '#fef08a' },
  { id: 'twin-horns', slot: 'roofMod', name: 'Chrome Air Horns', description: 'Dual rooftop trucker air horns.', cost: 1500, swatchHex: '#cbd5e1' },
  { id: 'spoiler-wing', slot: 'roofMod', name: 'Carbon Aero Wing', description: 'Aggressive rooftop drift spoiler.', cost: 2300, swatchHex: '#334155' },

  { id: 'standard', slot: 'exhaustMod', name: 'Standard Spray', description: 'Classic plowed debris particles.', cost: 0, swatchHex: '#cbd5e1' },
  { id: 'frost-mist', slot: 'exhaustMod', name: 'Cryo Vapor Trail', description: 'Adds cool cyan mist sparks on drift.', cost: 1200, swatchHex: '#38bdf8' },
  { id: 'turbo-flame', slot: 'exhaustMod', name: 'Gold Nitro Sparks', description: 'Golden ember sparks during boost & drift.', cost: 2500, swatchHex: '#fbbf24' },
];

export const IAP_PACKS: IapPackDefinition[] = [
  {
    id: 'starter_bundle',
    sku: 'com.frostcrest.starter',
    name: 'Starter Plow Bundle',
    description: '4,500 Coins + Ice Blue Underglow mod unlocked immediately.',
    priceLabel: '$0.99',
    coinsGrant: 4500,
    grantsUnderglow: 'ice-blue',
    highlight: 'Best Value',
  },
  {
    id: 'coins_3000',
    sku: 'com.frostcrest.coins_3000',
    name: 'Alpine Coin Crate',
    description: '12,000 Coins to unlock multiple vehicles and core upgrades.',
    priceLabel: '$1.99',
    coinsGrant: 12000,
  },
  {
    id: 'coins_8500',
    sku: 'com.frostcrest.coins_8500',
    name: 'Blizzard Treasury Vault',
    description: '40,000 Coins — unlock Heavy & Exotic machines quickly.',
    priceLabel: '$4.99',
    coinsGrant: 40000,
    highlight: 'Popular',
  },
  {
    id: 'vip_pass',
    sku: 'com.frostcrest.vip_pass',
    name: 'VIP Municipal License',
    description: '+25,000 Coins & Permanent 2x Coin Multiplier on every shift!',
    priceLabel: '$6.99',
    coinsGrant: 25000,
    grantsVip: true,
    highlight: '2x Forever',
  },
];

export const TRUCK_PAINTS: TruckPaint[] = [
  { id: 'alpine-red', name: 'Alpine Red', hex: '#d6342c', accentHex: '#f59e0b', cost: 0 },
  { id: 'timber-amber', name: 'Timber Amber', hex: '#d97706', accentHex: '#fef3c7', cost: 450 },
  { id: 'glacier-teal', name: 'Glacier Teal', hex: '#0d9488', accentHex: '#fbbf24', cost: 750 },
  { id: 'spruce-navy', name: 'Midnight Spruce', hex: '#1e3a5f', accentHex: '#f97316', cost: 1100 },
  { id: 'aurora-violet', name: 'Aurora Violet', hex: '#6d28d9', accentHex: '#38bdf8', cost: 1500 },
  { id: 'arctic-pearl', name: 'Arctic Pearl', hex: '#e2e8f0', accentHex: '#ef4444', cost: 1900 },
  { id: 'cobalt-rush', name: 'Cobalt Rush', hex: '#2563eb', accentHex: '#facc15', cost: 2400 },
  { id: 'molten-gold', name: 'Championship Gold', hex: '#eab308', accentHex: '#0f172a', cost: 3500 },
];

export const SHIFTS: ShiftConfig[] = [
  {
    shiftNumber: 1,
    title: 'Morning Shift',
    subtitle: 'Clear the main avenues and town plaza before rush hour.',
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
    title: 'Golden Dusk',
    subtitle: 'Heavy drifts rolled across the loops. Keep drift combos alive.',
    durationSec: 100,
    targetPercent: 78,
    snowDepth: 0.85,
    driftCount: 13,
    goldenDriftCount: 3,
    overdriveCrateCount: 3,
    payoutMultiplier: 1.25,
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
    title: 'Lanternlight Storm',
    subtitle: 'Heavy weather rolls in with glowing lights and higher payouts.',
    durationSec: 105,
    targetPercent: 82,
    snowDepth: 0.95,
    driftCount: 16,
    goldenDriftCount: 3,
    overdriveCrateCount: 3,
    payoutMultiplier: 1.5,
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
    title: 'Aurora Gale',
    subtitle: 'Dense buildup from end to end. Maximum combo rewards active.',
    durationSec: 110,
    targetPercent: 85,
    snowDepth: 1.0,
    driftCount: 18,
    goldenDriftCount: 4,
    overdriveCrateCount: 4,
    payoutMultiplier: 1.8,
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
    subtitle: 'Alpenglow across every lane as fresh layers settle fast.',
    durationSec: 110,
    targetPercent: 86,
    snowDepth: 0.96,
    driftCount: 20,
    goldenDriftCount: 4,
    overdriveCrateCount: 4,
    payoutMultiplier: 2.1,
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
    title: 'Midnight Emergency',
    subtitle: 'High-stakes nocturnal cleanup. Headlights & beacons on full!',
    durationSec: 115,
    targetPercent: 88,
    snowDepth: 1.0,
    driftCount: 22,
    goldenDriftCount: 5,
    overdriveCrateCount: 4,
    payoutMultiplier: 2.45,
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
    payoutMultiplier: Number((base.payoutMultiplier * (1 + cycle * 0.4)).toFixed(2)),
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

export function modKey(slot: ModSlot, id: string): string {
  return `${slot}:${id}`;
}

const STORAGE_KEY = 'frostcrest_plow_save_v1';
const ALL_MAP_IDS: MapId[] = ['alpine', 'desert', 'mud', 'flood', 'quarry', 'volcano'];

export function createDefaultSave(): PersistentSave {
  return {
    language: detectDefaultLanguage(),
    coins: 0,
    totalCoinsEarned: 0,
    highestShift: 1,
    selectedMap: 'alpine',
    unlockedMaps: [...ALL_MAP_IDS],
    upgrades: {
      bladeWidth: 1,
      enginePower: 1,
      driftTires: 1,
      saltSpreader: 1,
      turboBoost: 1,
      driftMagnet: 1,
      heatedChassis: 1,
      shiftClock: 1,
      suspension: 1,
      coinMultiplier: 1,
      overdriveDuration: 1,
      bladeArmor: 1,
    },
    selectedPaint: 'alpine-red',
    unlockedPaints: ['alpine-red'],
    selectedVehicle: 'alpine-rig',
    unlockedVehicles: ['alpine-rig'],
    mods: {
      rimStyle: 'stock',
      underglow: 'none',
      bladeSkin: 'standard',
      roofMod: 'beacon',
      exhaustMod: 'standard',
    },
    unlockedMods: [
      'rimStyle:stock',
      'underglow:none',
      'bladeSkin:standard',
      'roofMod:beacon',
      'exhaustMod:standard',
    ],
    vipPass: false,
    purchasedIapIds: [],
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
    const parsed = JSON.parse(raw) as Partial<Omit<PersistentSave, 'selectedMap'>> & { selectedMap?: string };
    const def = createDefaultSave();
    const rawMap = parsed.selectedMap === 'canyon' ? 'desert' : parsed.selectedMap;
    const selectedMap: MapId = ALL_MAP_IDS.includes(rawMap as MapId) ? (rawMap as MapId) : def.selectedMap;
    return {
      language: parsed.language ?? def.language,
      coins: typeof parsed.coins === 'number' ? parsed.coins : def.coins,
      totalCoinsEarned: typeof parsed.totalCoinsEarned === 'number' ? parsed.totalCoinsEarned : def.totalCoinsEarned,
      highestShift: typeof parsed.highestShift === 'number' ? parsed.highestShift : def.highestShift,
      selectedMap,
      unlockedMaps: [...ALL_MAP_IDS],
      upgrades: {
        bladeWidth: parsed.upgrades?.bladeWidth ?? 1,
        enginePower: parsed.upgrades?.enginePower ?? 1,
        driftTires: parsed.upgrades?.driftTires ?? 1,
        saltSpreader: parsed.upgrades?.saltSpreader ?? 1,
        turboBoost: parsed.upgrades?.turboBoost ?? 1,
        driftMagnet: parsed.upgrades?.driftMagnet ?? 1,
        heatedChassis: parsed.upgrades?.heatedChassis ?? 1,
        shiftClock: parsed.upgrades?.shiftClock ?? 1,
        suspension: parsed.upgrades?.suspension ?? 1,
        coinMultiplier: parsed.upgrades?.coinMultiplier ?? 1,
        overdriveDuration: parsed.upgrades?.overdriveDuration ?? 1,
        bladeArmor: parsed.upgrades?.bladeArmor ?? 1,
      },
      selectedPaint: parsed.selectedPaint ?? def.selectedPaint,
      unlockedPaints: Array.isArray(parsed.unlockedPaints) && parsed.unlockedPaints.length > 0
        ? parsed.unlockedPaints
        : def.unlockedPaints,
      selectedVehicle: parsed.selectedVehicle ?? def.selectedVehicle,
      unlockedVehicles: Array.isArray(parsed.unlockedVehicles) && parsed.unlockedVehicles.length > 0
        ? parsed.unlockedVehicles
        : def.unlockedVehicles,
      mods: {
        rimStyle: parsed.mods?.rimStyle ?? def.mods.rimStyle,
        underglow: parsed.mods?.underglow ?? def.mods.underglow,
        bladeSkin: parsed.mods?.bladeSkin ?? def.mods.bladeSkin,
        roofMod: parsed.mods?.roofMod ?? def.mods.roofMod,
        exhaustMod: parsed.mods?.exhaustMod ?? def.mods.exhaustMod,
      },
      unlockedMods: Array.isArray(parsed.unlockedMods) && parsed.unlockedMods.length > 0
        ? Array.from(new Set([...def.unlockedMods, ...parsed.unlockedMods]))
        : def.unlockedMods,
      vipPass: Boolean(parsed.vipPass),
      purchasedIapIds: Array.isArray(parsed.purchasedIapIds) ? parsed.purchasedIapIds : [],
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
