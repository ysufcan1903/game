import { ModeId, ModSlot, UpgradeKey, VehicleId } from './types';

export type LanguageCode = 'tr' | 'en' | 'az' | 'de' | 'ru' | 'es';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  short: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'tr', label: 'Türkçe', short: 'TR' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'az', label: 'Azərbaycanca', short: 'AZ' },
  { code: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'es', label: 'Español', short: 'ES' },
];

export function detectDefaultLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') return 'tr';
  const lang = (navigator.language || 'tr').toLowerCase();
  if (lang.startsWith('tr')) return 'tr';
  if (lang.startsWith('az')) return 'az';
  if (lang.startsWith('de')) return 'de';
  if (lang.startsWith('ru')) return 'ru';
  if (lang.startsWith('es')) return 'es';
  return 'en';
}

export interface FrostcrestStrings {
  gameTitle: string;
  subtitle: string;
  selectModeHeading: string;
  startShiftBtn: string;
  garageBtn: string;
  languageLabel: string;
  controlsDesktop: string;
  controlsMobile: string;

  clearedLabel: string;
  moundsLabel: string;
  coinsLabel: string;
  comboLabel: string;
  speedUnit: string;
  timeLabel: string;
  waveLabel: (n: number) => string;
  nitroLabel: string;
  missionsTitle: string;
  pauseBtn: string;
  shopBtn: string;
  beaconBtn: string;
  driftTag: string;

  gasBtn: string;
  reverseBtn: string;
  driftBtn: string;
  nitroBtn: string;

  driftComboBanner: (combo: number, coins: number) => string;
  moundClearedBanner: (coins: number) => string;
  waveClearedBanner: (wave: number, bonus: number) => string;
  missionDoneBanner: (label: string, reward: number) => string;
  stormReseedBanner: (wave: number) => string;

  missionClearCells: (n: number) => string;
  missionDriftCoins: (n: number) => string;
  missionMounds: (n: number) => string;

  pausedTitle: string;
  resumeBtn: string;
  restartBtn: string;
  backToLobbyBtn: string;

  shiftDoneTitle: string;
  clearedStat: string;
  earnedStat: string;
  bestClearedStat: string;
  nextShiftBtn: string;

  garageTitle: string;
  backToWorldBtn: string;
  tabVehicles: string;
  tabPaints: string;
  tabUpgrades: string;
  tabMods: string;

  equipped: string;
  selectBtn: string;
  previewBtn: string;
  previewingLabel: string;
  buyBtn: (cost: string) => string;
  upgradeBtn: (cost: string) => string;
  maxed: string;
  tierLabel: (n: number) => string;
  levelLabel: (cur: number, max: number) => string;
  statSpeed: string;
  statBlade: string;
  statPower: string;
  statPayout: (pct: number) => string;

  modes: Record<ModeId, { name: string; surface: string; desc: string }>;
  vehicles: Record<VehicleId, { name: string; desc: string }>;
  paints: Record<string, { name: string; quality: string }>;
  upgrades: Record<UpgradeKey, { name: string; desc: string }>;
  modSlots: Record<ModSlot, string>;
  mods: Record<string, string>;
}

const UPGRADES_EN: Record<UpgradeKey, { name: string; desc: string }> = {
  bladeWidth: { name: 'Blade & Brush Width', desc: 'Sweeps wider paths on every pass' },
  enginePower: { name: 'Diesel Torque & Speed', desc: 'Pushes faster through deep drifts' },
  clearForce: { name: 'Deep Layer Cutters', desc: 'Slices dense snow, mud, and dust faster' },
  coinYield: { name: 'Municipal Pay Scale', desc: 'Raises payout per cleared surface' },
  turboBoost: { name: 'Twin-Scroll Nitro Tank', desc: 'Extends turbo boost duration' },
  turboRegen: { name: 'Intercooler Recovery', desc: 'Refills turbo energy faster' },
  tireGrip: { name: 'Studded All-Terrain Tread', desc: 'Controls slides on mud, water, and ice' },
  suspension: { name: 'Hydropneumatic Suspension', desc: 'Smooth cornering stability at top speed' },
  magnetRadius: { name: 'Side-Wing Vacuum Pull', desc: 'Draws edge debris into the blade' },
  driftCombo: { name: 'Drift Combo Timer', desc: 'Holds drift streak multipliers longer' },
  heaterCore: { name: 'Thermal Melt Core', desc: 'Auto-melts frost & thin patches around rig' },
  brakingForce: { name: 'ABS Air Brakes', desc: 'Shortens stopping distance before obstacles' },
  steeringResponse: { name: 'Hydraulic Steering', desc: 'Sharper turn-in around town buildings' },
  pileBonus: { name: 'Deep Mound Harvester', desc: 'Bonus cash from clearing large mounds' },
  shiftDuration: { name: 'Auxiliary Fuel Tank', desc: 'Adds extra seconds to every shift' },
  missionBonus: { name: 'Contract Commission', desc: 'Increases shift mission cash payouts' },
  comboMultiplier: { name: 'Combo Ceiling Boost', desc: 'Raises maximum drift combo multiplier' },
  headlightBeam: { name: 'Aero Fairing & Beams', desc: 'Reduces heavy drift resistance' },
};

const UPGRADES_TR: Record<UpgradeKey, { name: string; desc: string }> = {
  bladeWidth: { name: 'Bıçak & Fırça Genişliği', desc: 'Her geçişte daha geniş şerit temizler' },
  enginePower: { name: 'Dizel Tork & Hız', desc: 'Kalın yığınlarda hız kesmeden ilerler' },
  clearForce: { name: 'Ağır Kazıma Gücü', desc: 'Derin kar, çamur ve tozu hızlı kazır' },
  coinYield: { name: 'Belediye Ödül Çarpanı', desc: 'Temizleme başına kazanılan parayı artırır' },
  turboBoost: { name: 'Çift Turbo Kapasitesi', desc: 'Turbo itiş süresini uzatır' },
  turboRegen: { name: 'İntercooler Dolum Hızı', desc: 'Turbo barını çok daha hızlı doldurur' },
  tireGrip: { name: 'Çivili Arazi Lastiği', desc: 'Çamur, su ve buzda yol tutuşunu artırır' },
  suspension: { name: 'Hidrolik Süspansiyon', desc: 'Yüksek hızda gövde dengesini korur' },
  magnetRadius: { name: 'Yan Vakum Çekicisi', desc: 'Kenardaki artık kar ve tozu bıçağa çeker' },
  driftCombo: { name: 'Drift Kombo Süresi', desc: 'Kombo çarpanını daha uzun süre tutar' },
  heaterCore: { name: 'Termal Eritme Çekirdeği', desc: 'Aracın çevresindeki buz ve tabakayı eritir' },
  brakingForce: { name: 'ABS Havalı Frenler', desc: 'Bina ve engellerin önünde hızlı durdurur' },
  steeringResponse: { name: 'Hidrolik Direksiyon', desc: 'Dar sokaklarda keskin manevra sağlar' },
  pileBonus: { name: 'Yığın Hasat Çarpanı', desc: 'Büyük kar/toz yığınlarından ekstra para verir' },
  shiftDuration: { name: 'Ek Yakıt Deposu', desc: 'Vardiya süresini her seviyede uzatır' },
  missionBonus: { name: 'Sözleşme Primi', desc: 'Vardiya görev ödüllerini kalıcı artırır' },
  comboMultiplier: { name: 'Kombo Tavanı', desc: 'Maksimum drift kombo katsayısını yükseltir' },
  headlightBeam: { name: 'Aero Kaporta & Far', desc: 'Kalın yığın direncini ve sürtünmeyi azaltır' },
};

const VEHICLES_EN: Record<VehicleId, { name: string; desc: string }> = {
  rig_quad: { name: 'Polaris 4x4 Utility ATV', desc: 'Compact starter 4x4 quad with angled V-blade' },
  rig_kei: { name: 'Alpine Kei Mini-Truck', desc: 'Nimble cab-over utility truck with drop bed' },
  rig_suv: { name: 'Nordic Trailblazer SUV', desc: '4x4 station wagon with roof rack and front plow' },
  rig_pickup: { name: 'Sierra HD 4x4 Pickup', desc: 'Heavy crew-cab pickup with bed salt hopper' },
  rig_dually: { name: 'Kodiak 3500 Dually', desc: 'Dual-rear-wheel work truck with wide straight plow' },
  rig_tractor: { name: 'Valtra Arctic Tractor', desc: 'High-torque farm tractor with wide front scraper' },
  rig_skidsteer: { name: 'Bobcat Tracked Skid-Steer', desc: 'Compact steel-tracked loader for tight alleys' },
  rig_unimog: { name: 'Unimog U500 Municipal', desc: 'High-clearance portal-axle truck with twin strobes' },
  rig_sweeper: { name: 'DuneSweeper 6x6 Brush', desc: 'Six-wheel street sweeper with spinning brush' },
  rig_grader: { name: 'Cat 14M Motor Grader', desc: 'Long-wheelbase 6x6 articulated surface grader' },
  rig_dozer: { name: 'Timberwolf D8 Crawler', desc: 'Heavy steel-tracked bulldozer with curved U-blade' },
  rig_loader: { name: 'Volvo L150 Wheel Loader', desc: 'Oversized off-road tires with deep scoop bucket' },
  rig_dump: { name: 'Kamaz 6x6 Plow Dump', desc: 'Armored municipal dump truck with brine tank' },
  rig_hydrovac: { name: 'HydroVac 8x4 Suction', desc: 'Twin-turbine industrial water & mud vacuum rig' },
  rig_crash: { name: 'Rosenbauer Panther 6x6', desc: 'Airport crash tender with wide sweep wing' },
  rig_halftrack: { name: 'Bison Half-Track Rig', desc: 'Steered front axle with twin heavy rear tracks' },
  rig_snowcat: { name: 'Hagglunds Arctic Snowcat', desc: 'Quad-track extreme alpine carrier with mega-blade' },
  rig_blower: { name: 'Oshkosh Rotary Blower', desc: 'Industrial twin-auger snow & sand thrower' },
  rig_mining: { name: 'Belaz Quarry Hauler', desc: 'Colossal quarry dump converted with giant V-dozer' },
  rig_titan: { name: 'Frostcrest Titan X10', desc: 'Flagship 8x8 Leviathan with tri-wing turbine plow' },
};

const VEHICLES_TR: Record<VehicleId, { name: string; desc: string }> = {
  rig_quad: { name: 'Polaris 4x4 ATV Kürek', desc: 'Çevik V-bıçaklı başlangıç arazi küreği' },
  rig_kei: { name: 'Alpine Kei Mini Kamyonet', desc: 'Dar sokaklar için düz şasi kompakt kamyonet' },
  rig_suv: { name: 'Nordic Trailblazer 4x4 SUV', desc: 'Tavan sepetli ve ön koruma demirli arazi cipi' },
  rig_pickup: { name: 'Sierra HD 4x4 Pikap', desc: 'Kasa tuz serpicili ağır hizmet çift kabin pikap' },
  rig_dually: { name: 'Kodiak 3500 Çift Teker', desc: 'Arka çift tekerlekli geniş belediye pikabı' },
  rig_tractor: { name: 'Valtra Arktik Traktör', desc: 'Yüksek torklu büyük arka tekerlekli kar traktörü' },
  rig_skidsteer: { name: 'Bobcat Paletli Mini Yükleyici', desc: 'Çelik paletli kıvrak kompakt yükleyici' },
  rig_unimog: { name: 'Unimog U500 Belediye', desc: 'Yüksek şasili her araziye uyumlu özel araç' },
  rig_sweeper: { name: 'DuneSweeper 6x6 Fırça', desc: 'Önden döner silindir fırçalı 6 tekerlekli süpürge' },
  rig_grader: { name: 'Cat 14M Yol Greyderi', desc: 'Uzun şasili 6 tekerlekli profesyonel yol tesviye' },
  rig_dozer: { name: 'Timberwolf D8 Paletli Dozer', desc: 'Çelik paletli dev kavisli bıçaklı ağır dozer' },
  rig_loader: { name: 'Volvo L150 Lastikli Yükleyici', desc: 'Dev arazi lastikli yüksek kapasiteli kepçe' },
  rig_dump: { name: 'Kamaz 6x6 Damperli Kürek', desc: 'Zırhlı kasalı ve tuz tanklı ağır 6x6 kamyon' },
  rig_hydrovac: { name: 'HydroVac 8x4 Vakum Tankeri', desc: 'Çift türbinli endüstriyel su ve çamur emici' },
  rig_crash: { name: 'Rosenbauer Panther 6x6', desc: 'Havalimanı tipi aerodinamik yüksek hızlı dev araç' },
  rig_halftrack: { name: 'Bison Yarı Paletli Kamyon', desc: 'Ön direksiyonlu ve arka dev paletli buz kırıcı' },
  rig_snowcat: { name: 'Hagglunds Dört Palet Kar Kedisi', desc: 'Dört bağımsız paletli ekstrem dağ aracı' },
  rig_blower: { name: 'Oshkosh İkiz Rotor Püskürtücü', desc: 'Çift burgulu dev havalimanı kar ve kum savurucu' },
  rig_mining: { name: 'Belaz Maden Kamyonu Dozeri', desc: 'Devasa V-bıçak takılmış dev maden kamyonu' },
  rig_titan: { name: 'Frostcrest Titan X10', desc: 'Üç parçalı dev kanat bıçaklı 8x8 efsane amiral gemisi' },
};

const PAINTS_TR: Record<string, { name: string; quality: string }> = {
  primer_slate: { name: 'Mat Şantiye Grisi', quality: 'Standart' },
  alpine_red: { name: 'Kurtarma Kırmızısı', quality: 'Temel' },
  cobalt_work: { name: 'Belediye Kobaltı', quality: 'Orta' },
  caterpillar_gold: { name: 'Şantiye Sarısı', quality: 'Metalik' },
  emerald_metallic: { name: 'Orman Zümrüdü', quality: 'Yüksek' },
  obsidian_stealth: { name: 'Gece Siyahı', quality: 'Özel' },
  chrome_platinum: { name: 'Ayna Krom', quality: 'Üst Sınıf' },
  solar_gold_24k: { name: '24K Altın Kaplama', quality: 'Efsanevi' },
};

const PAINTS_EN: Record<string, { name: string; quality: string }> = {
  primer_slate: { name: 'Matte Utility Slate', quality: 'Standard' },
  alpine_red: { name: 'Rescue Red', quality: 'Basic' },
  cobalt_work: { name: 'Municipal Cobalt', quality: 'Mid' },
  caterpillar_gold: { name: 'Quarry Gold', quality: 'Metallic' },
  emerald_metallic: { name: 'Forest Emerald', quality: 'High' },
  obsidian_stealth: { name: 'Stealth Obsidian', quality: 'Custom' },
  chrome_platinum: { name: 'Mirror Chrome', quality: 'Premium' },
  solar_gold_24k: { name: '24K Solar Gold', quality: 'Legendary' },
};

const MODS_TR: Record<string, string> = {
  'blade:steel': 'Standart Çelik',
  'blade:hazard': 'Sarı-Siyah Şerit',
  'blade:carbide': 'Karbür Dişli',
  'blade:tungsten': 'Volfram Zırhlı',
  'blade:titanium': 'Buz Mavi Titanyum',
  'beacon:amber': 'Amber Çakar',
  'beacon:rescue': 'Mavi Kurtarma',
  'beacon:crimson': 'Kırmızı Acil',
  'beacon:emerald': 'Yeşil Servis',
  'beacon:gold': 'Altın Projektör',
  'rimTrim:stock': 'Sade Çelik',
  'rimTrim:amber': 'Amber Şerit',
  'rimTrim:red': 'Kırmızı Beadlock',
  'rimTrim:chrome': 'Parlak Krom',
  'rimTrim:cyan': 'Buz Mavi Neon',
  'exhaust:stock': 'Standart Baca',
  'exhaust:black_matte': 'Mat Siyah Çift',
  'exhaust:chrome': 'Krom İkiz Baca',
  'exhaust:blue_ti': 'Yanık Mavi Titanyum',
  'exhaust:gold': '24K Altın Baca',
};

const MODS_EN: Record<string, string> = {
  'blade:steel': 'Standard Steel',
  'blade:hazard': 'Hazard Stripe',
  'blade:carbide': 'Carbide Tooth',
  'blade:tungsten': 'Tungsten Armor',
  'blade:titanium': 'Ice Titanium',
  'beacon:amber': 'Amber Strobe',
  'beacon:rescue': 'Cyan Rescue',
  'beacon:crimson': 'Crimson Alert',
  'beacon:emerald': 'Emerald Patrol',
  'beacon:gold': 'Solar Flood',
  'rimTrim:stock': 'Stock Steel',
  'rimTrim:amber': 'Amber Ring',
  'rimTrim:red': 'Red Beadlock',
  'rimTrim:chrome': 'Polished Chrome',
  'rimTrim:cyan': 'Ice Neon',
  'exhaust:stock': 'Stock Stack',
  'exhaust:black_matte': 'Matte Black Twin',
  'exhaust:chrome': 'Twin Chrome',
  'exhaust:blue_ti': 'Blued Titanium',
  'exhaust:gold': 'Gold Stack',
};

const DICT: Record<LanguageCode, FrostcrestStrings> = {
  tr: {
    gameTitle: 'FROSTCREST PLOW',
    subtitle: '3D Gerçekçi Kar, Çamur, Kum, Su & Toz Temizleme · Drift Kombosu · 20 İş Aracı',
    selectModeHeading: 'Temizleme Modu & Harita Seç',
    startShiftBtn: 'Temizliğe Başla',
    garageBtn: 'Garaj',
    languageLabel: 'Dil',
    controlsDesktop: 'WASD / Oklar: Sür · Boşluk: Turbo · Shift: Drift · H: Tepe Lambası / Korna',
    controlsMobile: 'Sol: Sanal Joystick · Sağ: Gaz, Geri, Drift & Turbo',
    clearedLabel: 'Temizlenen',
    moundsLabel: 'Yığınlar',
    coinsLabel: 'Para',
    comboLabel: 'Kombo',
    speedUnit: 'km/s',
    timeLabel: 'Süre',
    waveLabel: (n) => `Dalga ${n}`,
    nitroLabel: 'TURBO',
    missionsTitle: 'Vardiya Görevleri',
    pauseBtn: 'Duraklat',
    shopBtn: 'Garaj',
    beaconBtn: 'Tepe Lambası',
    driftTag: 'DRİFT',
    gasBtn: 'Gaz',
    reverseBtn: 'Geri',
    driftBtn: 'Drift',
    nitroBtn: 'Turbo',
    driftComboBanner: (combo, coins) => `Drift x${combo}  +$${coins}`,
    moundClearedBanner: (coins) => `Yığın Toplandı!  +$${coins}`,
    waveClearedBanner: (wave, bonus) => `Bölge %100 Temizlendi! Dalga ${wave} +$${bonus}`,
    missionDoneBanner: (label, reward) => `Görev Tamam: ${label}  +$${reward}`,
    stormReseedBanner: (wave) => `Yeni Dalga ${wave}: Yeni yığınlar oluştu!`,
    missionClearCells: (n) => `${n} birim yüzey temizle`,
    missionDriftCoins: (n) => `Drift ile $${n} kazan`,
    missionMounds: (n) => `${n} büyük yığın topla`,
    pausedTitle: 'Vardiya Duraklatıldı',
    resumeBtn: 'Devam Et',
    restartBtn: 'Yeniden Başla',
    backToLobbyBtn: 'Ana Lobi',
    shiftDoneTitle: 'Vardiya Özeti',
    clearedStat: 'Temizlenen',
    earnedStat: 'Kazanılan Para',
    bestClearedStat: 'En İyi Temizlik',
    nextShiftBtn: 'Yeni Vardiya',
    garageTitle: 'Frostcrest Filo Garajı & Modifiye',
    backToWorldBtn: 'Haritaya Dön',
    tabVehicles: 'Araçlar (20)',
    tabPaints: 'Boya (8)',
    tabUpgrades: 'Yükseltme (18)',
    tabMods: 'Modifiye (20)',
    equipped: 'Seçili',
    selectBtn: 'Kullan',
    previewBtn: 'Önizle',
    previewingLabel: 'Canlı 3D Önizleme',
    buyBtn: (cost) => `Satın Al · ${cost}`,
    upgradeBtn: (cost) => `Yükselt · ${cost}`,
    maxed: 'MAKS 10/10',
    tierLabel: (n) => `Sınıf #${n}`,
    levelLabel: (cur, max) => `Sv. ${cur}/${max}`,
    statSpeed: 'Hız',
    statBlade: 'Genişlik',
    statPower: 'Kazıma',
    statPayout: (pct) => `+%${pct} Kazanç`,
    modes: {
      snow: { name: 'Frostcrest Kar Kasabası', surface: 'Kar', desc: 'Dağ kasabasındaki kar yığınlarını ve kümelerini temizle' },
      mud: { name: 'Bataklık Çamur Vadisi', surface: 'Çamur', desc: 'Yağmur sonrası ağır çamur yığınlarını kazı' },
      sand: { name: 'Kurak Çöl Kanyonu', surface: 'Kum', desc: 'Rüzgarla yola savrulan kum tepelerini süpür' },
      water: { name: 'Sahil Taşkın İskelesi', surface: 'Su', desc: 'Taşkın sularını ve birikintileri vakumla' },
      dust: { name: 'Kızıl Ocak Toz Alanı', surface: 'Toz', desc: 'Maden yolundaki kalın kızıl toz yığınlarını topla' },
      ice: { name: 'Buzul Geçidi', surface: 'Buz', desc: 'Kaygan mavi buz bloklarını yüksek torkla kır' },
    },
    vehicles: VEHICLES_TR,
    paints: PAINTS_TR,
    upgrades: UPGRADES_TR,
    modSlots: { blade: 'Ön Bıçak Tipi', beacon: 'Tepe Lambası', rimTrim: 'Jant Çemberi', exhaust: 'Egzoz Bacası' },
    mods: MODS_TR,
  },
  en: {
    gameTitle: 'FROSTCREST PLOW',
    subtitle: '3D Realistic Snow, Mud, Sand, Floodwater & Dust Clearing · 20 Heavy Rigs',
    selectModeHeading: 'Select Clearing Mode & Map',
    startShiftBtn: 'Start Clearing',
    garageBtn: 'Garage',
    languageLabel: 'Language',
    controlsDesktop: 'WASD / Arrows: Drive · Space: Turbo · Shift: Drift · H: Beacon & Horn',
    controlsMobile: 'Left: Joystick · Right: Gas, Reverse, Drift & Turbo',
    clearedLabel: 'Cleared',
    moundsLabel: 'Mounds',
    coinsLabel: 'Cash',
    comboLabel: 'Combo',
    speedUnit: 'km/h',
    timeLabel: 'Time',
    waveLabel: (n) => `Wave ${n}`,
    nitroLabel: 'TURBO',
    missionsTitle: 'Shift Missions',
    pauseBtn: 'Pause',
    shopBtn: 'Garage',
    beaconBtn: 'Beacons',
    driftTag: 'DRIFT',
    gasBtn: 'Gas',
    reverseBtn: 'Reverse',
    driftBtn: 'Drift',
    nitroBtn: 'Turbo',
    driftComboBanner: (combo, coins) => `Drift x${combo}  +$${coins}`,
    moundClearedBanner: (coins) => `Mound Cleared!  +$${coins}`,
    waveClearedBanner: (wave, bonus) => `Zone Cleared! Wave ${wave} +$${bonus}`,
    missionDoneBanner: (label, reward) => `Mission Done: ${label}  +$${reward}`,
    stormReseedBanner: (wave) => `Wave ${wave}: Fresh surface mounds incoming!`,
    missionClearCells: (n) => `Clear ${n} surface tiles`,
    missionDriftCoins: (n) => `Earn $${n} while drifting`,
    missionMounds: (n) => `Clear ${n} large mounds`,
    pausedTitle: 'Shift Paused',
    resumeBtn: 'Resume',
    restartBtn: 'Restart Shift',
    backToLobbyBtn: 'Main Lobby',
    shiftDoneTitle: 'Shift Complete',
    clearedStat: 'Cleared',
    earnedStat: 'Cash Earned',
    bestClearedStat: 'Best Clear',
    nextShiftBtn: 'Next Shift',
    garageTitle: 'Frostcrest Fleet Garage & Mods',
    backToWorldBtn: 'Back to Map',
    tabVehicles: 'Vehicles (20)',
    tabPaints: 'Paints (8)',
    tabUpgrades: 'Upgrades (18)',
    tabMods: 'Mods (20)',
    equipped: 'Equipped',
    selectBtn: 'Equip',
    previewBtn: 'Preview',
    previewingLabel: 'Live 3D Preview',
    buyBtn: (cost) => `Buy · ${cost}`,
    upgradeBtn: (cost) => `Upgrade · ${cost}`,
    maxed: 'MAX 10/10',
    tierLabel: (n) => `Tier #${n}`,
    levelLabel: (cur, max) => `Lv. ${cur}/${max}`,
    statSpeed: 'Speed',
    statBlade: 'Width',
    statPower: 'Cut',
    statPayout: (pct) => `+${pct}% Cash`,
    modes: {
      snow: { name: 'Frostcrest Snow Village', surface: 'Snow', desc: 'Clear alpine snowdrifts and deep town mounds' },
      mud: { name: 'Sunken Mud Basin', surface: 'Mud', desc: 'Scrape heavy storm clay and mud heaps off roads' },
      sand: { name: 'Sunbaked Canyon', surface: 'Sand', desc: 'Sweep wind-blown desert dunes off highway asphalt' },
      water: { name: 'Harbor Flood Pier', surface: 'Water', desc: 'Vacuum standing floodwater along the waterfront' },
      dust: { name: 'Redrock Quarry Flats', surface: 'Dust', desc: 'Clear thick red volcanic dust mounds on haul roads' },
      ice: { name: 'Glacier Switchbacks', surface: 'Ice', desc: 'Shatter frozen blue ice ridges on mountain passes' },
    },
    vehicles: VEHICLES_EN,
    paints: PAINTS_EN,
    upgrades: UPGRADES_EN,
    modSlots: { blade: 'Front Attachment', beacon: 'Roof Beacon', rimTrim: 'Wheel / Track Trim', exhaust: 'Exhaust Stack' },
    mods: MODS_EN,
  },
  az: {
    gameTitle: 'FROSTCREST PLOW',
    subtitle: '3D Realistik Qar, Palçıq, Qum, Su & Toz Təmizləmə · 20 Texnika',
    selectModeHeading: 'Təmizləmə Rejimi & Xəritə Seç',
    startShiftBtn: 'Təmizliyə Başla',
    garageBtn: 'Qaraj',
    languageLabel: 'Dil',
    controlsDesktop: 'WASD: Sür · Boşluq: Turbo · Shift: Drift · H: İşıq / Siqnal',
    controlsMobile: 'Sol: Joystick · Sağ: Qaz, Geri, Drift & Turbo',
    clearedLabel: 'Təmizlənən',
    moundsLabel: 'Yığınlar',
    coinsLabel: 'Pul',
    comboLabel: 'Kombo',
    speedUnit: 'km/s',
    timeLabel: 'Vaxt',
    waveLabel: (n) => `Dalğa ${n}`,
    nitroLabel: 'TURBO',
    missionsTitle: 'Tapşırıqlar',
    pauseBtn: 'Fasilə',
    shopBtn: 'Qaraj',
    beaconBtn: 'Mayak',
    driftTag: 'DRİFT',
    gasBtn: 'Qaz',
    reverseBtn: 'Geri',
    driftBtn: 'Drift',
    nitroBtn: 'Turbo',
    driftComboBanner: (combo, coins) => `Drift x${combo}  +$${coins}`,
    moundClearedBanner: (coins) => `Yığın Toplandı!  +$${coins}`,
    waveClearedBanner: (wave, bonus) => `Bölgə %100 Təmizləndi! +$${bonus}`,
    missionDoneBanner: (label, reward) => `Tapşırıq: ${label}  +$${reward}`,
    stormReseedBanner: (wave) => `Dalğa ${wave}: Yeni yığınlar yarandı!`,
    missionClearCells: (n) => `${n} sahə təmizlə`,
    missionDriftCoins: (n) => `Drift ilə $${n} qazan`,
    missionMounds: (n) => `${n} böyük yığın topla`,
    pausedTitle: 'Dayandırıldı',
    resumeBtn: 'Davam Et',
    restartBtn: 'Yenidən Başla',
    backToLobbyBtn: 'Ana Menyu',
    shiftDoneTitle: 'Növbə Bitdi',
    clearedStat: 'Təmizlənən',
    earnedStat: 'Qazanılan Pul',
    bestClearedStat: 'Rekord',
    nextShiftBtn: 'Yeni Növbə',
    garageTitle: 'Frostcrest Qaraj & Modifikasiya',
    backToWorldBtn: 'Xəritəyə Qayıt',
    tabVehicles: 'Maşınlar (20)',
    tabPaints: 'Boya (8)',
    tabUpgrades: 'Gücləndirmə (18)',
    tabMods: 'Modifikasiya (20)',
    equipped: 'Seçili',
    selectBtn: 'Seç',
    previewBtn: 'Önbaxış',
    previewingLabel: 'Canlı 3D Önbaxış',
    buyBtn: (cost) => `Al · ${cost}`,
    upgradeBtn: (cost) => `Yüksəlt · ${cost}`,
    maxed: 'MAKS 10/10',
    tierLabel: (n) => `Səviyyə #${n}`,
    levelLabel: (cur, max) => `Sv. ${cur}/${max}`,
    statSpeed: 'Sürət',
    statBlade: 'En',
    statPower: 'Güc',
    statPayout: (pct) => `+%${pct} Pul`,
    modes: {
      snow: { name: 'Frostcrest Qar Şəhərciyi', surface: 'Qar', desc: 'Dağ yollarındakı qar yığınlarını təmizlə' },
      mud: { name: 'Palçıq Vadisi', surface: 'Palçıq', desc: 'Yağışdan sonra ağır palçığı təmizlə' },
      sand: { name: 'Səhra Kanyonu', surface: 'Qum', desc: 'Qalın çöl qumunu yoldan süpür' },
      water: { name: 'Sahil Daşqın Yolu', surface: 'Su', desc: 'Su basmış sahil yolunu qurut' },
      dust: { name: 'Qırmızı Toz Ocağı', surface: 'Toz', desc: 'Mədən yolundakı tozu təmizlə' },
      ice: { name: 'Buzlaq Keçidi', surface: 'Buz', desc: 'Sürüşkən buz qatını qır' },
    },
    vehicles: VEHICLES_TR,
    paints: PAINTS_TR,
    upgrades: UPGRADES_TR,
    modSlots: { blade: 'Ön Bıçaq', beacon: 'Mayak', rimTrim: 'Disk Lenti', exhaust: 'Eqzoz' },
    mods: MODS_TR,
  },
  de: {
    gameTitle: 'FROSTCREST PLOW',
    subtitle: '3D Realistisches Schnee-, Schlamm-, Sand-, Wasser- & Staubräumen · 20 Fahrzeuge',
    selectModeHeading: 'Räummodus & Karte wählen',
    startShiftBtn: 'Schicht starten',
    garageBtn: 'Garage',
    languageLabel: 'Sprache',
    controlsDesktop: 'WASD: Fahren · Leertaste: Turbo · Shift: Drift · H: Rundumleuchte',
    controlsMobile: 'Links: Joystick · Rechts: Gas, Rückwärts, Drift & Turbo',
    clearedLabel: 'Geräumt',
    moundsLabel: 'Haufen',
    coinsLabel: 'Geld',
    comboLabel: 'Kombo',
    speedUnit: 'km/h',
    timeLabel: 'Zeit',
    waveLabel: (n) => `Welle ${n}`,
    nitroLabel: 'TURBO',
    missionsTitle: 'Aufträge',
    pauseBtn: 'Pause',
    shopBtn: 'Garage',
    beaconBtn: 'Leuchte',
    driftTag: 'DRIFT',
    gasBtn: 'Gas',
    reverseBtn: 'Zurück',
    driftBtn: 'Drift',
    nitroBtn: 'Turbo',
    driftComboBanner: (combo, coins) => `Drift x${combo}  +$${coins}`,
    moundClearedBanner: (coins) => `Haufen geräumt!  +$${coins}`,
    waveClearedBanner: (wave, bonus) => `Zone geräumt! Welle ${wave} +$${bonus}`,
    missionDoneBanner: (label, reward) => `Auftrag: ${label}  +$${reward}`,
    stormReseedBanner: (wave) => `Welle ${wave}: Neue Haufen & Ablagerungen!`,
    missionClearCells: (n) => `${n} Felder räumen`,
    missionDriftCoins: (n) => `$${n} durch Drift verdienen`,
    missionMounds: (n) => `${n} große Haufen räumen`,
    pausedTitle: 'Pausiert',
    resumeBtn: 'Weiter',
    restartBtn: 'Neu starten',
    backToLobbyBtn: 'Menü',
    shiftDoneTitle: 'Schicht beendet',
    clearedStat: 'Geräumt',
    earnedStat: 'Verdient',
    bestClearedStat: 'Rekord',
    nextShiftBtn: 'Neue Schicht',
    garageTitle: 'Frostcrest Fuhrpark & Tuning',
    backToWorldBtn: 'Zur Karte',
    tabVehicles: 'Fahrzeuge (20)',
    tabPaints: 'Lacke (8)',
    tabUpgrades: 'Upgrades (18)',
    tabMods: 'Tuning (20)',
    equipped: 'Aktiv',
    selectBtn: 'Wählen',
    previewBtn: 'Vorschau',
    previewingLabel: 'Live-3D-Vorschau',
    buyBtn: (cost) => `Kaufen · ${cost}`,
    upgradeBtn: (cost) => `Tunen · ${cost}`,
    maxed: 'MAX 10/10',
    tierLabel: (n) => `Stufe #${n}`,
    levelLabel: (cur, max) => `St. ${cur}/${max}`,
    statSpeed: 'Tempo',
    statBlade: 'Breite',
    statPower: 'Kraft',
    statPayout: (pct) => `+${pct}% Lohn`,
    modes: {
      snow: { name: 'Frostcrest Schneedorf', surface: 'Schnee', desc: 'Tiefe Schneeverwehungen räumen' },
      mud: { name: 'Schlammbecken-Tal', surface: 'Schlamm', desc: 'Schweren Schlamm abtragen' },
      sand: { name: 'Wüstencanyon', surface: 'Sand', desc: 'Verwehten Wüstensand fegen' },
      water: { name: 'Hafen-Flutkai', surface: 'Wasser', desc: 'Hochwasser absaugen' },
      dust: { name: 'Rotstein-Staubebene', surface: 'Staub', desc: 'Dichten Staub räumen' },
      ice: { name: 'Gletscherpass', surface: 'Eis', desc: 'Blaues Eis aufbrechen' },
    },
    vehicles: VEHICLES_EN,
    paints: PAINTS_EN,
    upgrades: UPGRADES_EN,
    modSlots: { blade: 'Schild', beacon: 'Leuchte', rimTrim: 'Felgen', exhaust: 'Auspuff' },
    mods: MODS_EN,
  },
  ru: {
    gameTitle: 'FROSTCREST PLOW',
    subtitle: '3D Реалистичная Уборка Снега, Грязи, Песка, Воды и Пыли · 20 Машин',
    selectModeHeading: 'Выбор режима и карты',
    startShiftBtn: 'Начать уборку',
    garageBtn: 'Гараж',
    languageLabel: 'Язык',
    controlsDesktop: 'WASD: Езда · Пробел: Турбо · Shift: Дрифт · H: Маяк',
    controlsMobile: 'Слева: Джойстик · Справа: Газ, Задний, Дрифт и Турбо',
    clearedLabel: 'Убрано',
    moundsLabel: 'Сугробы',
    coinsLabel: 'Деньги',
    comboLabel: 'Комбо',
    speedUnit: 'км/ч',
    timeLabel: 'Время',
    waveLabel: (n) => `Волна ${n}`,
    nitroLabel: 'ТУРБО',
    missionsTitle: 'Задания смены',
    pauseBtn: 'Пауза',
    shopBtn: 'Гараж',
    beaconBtn: 'Маяк',
    driftTag: 'ДРИФТ',
    gasBtn: 'Газ',
    reverseBtn: 'Назад',
    driftBtn: 'Дрифт',
    nitroBtn: 'Турбо',
    driftComboBanner: (combo, coins) => `Дрифт x${combo}  +$${coins}`,
    moundClearedBanner: (coins) => `Куча убрана!  +$${coins}`,
    waveClearedBanner: (wave, bonus) => `100% Убрано! Волна ${wave} +$${bonus}`,
    missionDoneBanner: (label, reward) => `Готово: ${label}  +$${reward}`,
    stormReseedBanner: (wave) => `Волна ${wave}: Новые сугробы и заносы!`,
    missionClearCells: (n) => `Убрать ${n} участков`,
    missionDriftCoins: (n) => `Заработать $${n} в дрифте`,
    missionMounds: (n) => `Убрать ${n} больших куч`,
    pausedTitle: 'Пауза',
    resumeBtn: 'Продолжить',
    restartBtn: 'Заново',
    backToLobbyBtn: 'Меню',
    shiftDoneTitle: 'Смена завершена',
    clearedStat: 'Убрано',
    earnedStat: 'Заработано',
    bestClearedStat: 'Рекорд',
    nextShiftBtn: 'Новая смена',
    garageTitle: 'Гараж Спецтехники и Тюнинг',
    backToWorldBtn: 'К карте',
    tabVehicles: 'Техника (20)',
    tabPaints: 'Краска (8)',
    tabUpgrades: 'Улучшения (18)',
    tabMods: 'Тюнинг (20)',
    equipped: 'Выбрано',
    selectBtn: 'Выбрать',
    previewBtn: 'Просмотр',
    previewingLabel: '3D Предпросмотр',
    buyBtn: (cost) => `Купить · ${cost}`,
    upgradeBtn: (cost) => `Улучшить · ${cost}`,
    maxed: 'МАКС 10/10',
    tierLabel: (n) => `Ур. #${n}`,
    levelLabel: (cur, max) => `Ур. ${cur}/${max}`,
    statSpeed: 'Скор.',
    statBlade: 'Шир.',
    statPower: 'Сила',
    statPayout: (pct) => `+${pct}% Доход`,
    modes: {
      snow: { name: 'Снежный Фросткрест', surface: 'Снег', desc: 'Расчистка глубоких сугробов в горах' },
      mud: { name: 'Грязевая Долина', surface: 'Грязь', desc: 'Уборка вязкой грязи после ливня' },
      sand: { name: 'Песчаный Каньон', surface: 'Песок', desc: 'Сметание пустынных барханов' },
      water: { name: 'Затопленный Порт', surface: 'Вода', desc: 'Откачка воды на набережной' },
      dust: { name: 'Красный Карьер', surface: 'Пыль', desc: 'Уборка плотной красной пыли' },
      ice: { name: 'Ледниковый Перевал', surface: 'Лёд', desc: 'Скалывание синего льда' },
    },
    vehicles: VEHICLES_EN,
    paints: PAINTS_EN,
    upgrades: UPGRADES_EN,
    modSlots: { blade: 'Отвал', beacon: 'Маяк', rimTrim: 'Диски', exhaust: 'Выхлоп' },
    mods: MODS_EN,
  },
  es: {
    gameTitle: 'FROSTCREST PLOW',
    subtitle: 'Limpieza 3D Realista de Nieve, Barro, Arena, Agua y Polvo · 20 Vehículos',
    selectModeHeading: 'Elegir Modo y Mapa',
    startShiftBtn: 'Iniciar Limpieza',
    garageBtn: 'Garaje',
    languageLabel: 'Idioma',
    controlsDesktop: 'WASD: Conducir · Espacio: Turbo · Shift: Derrape · H: Baliza',
    controlsMobile: 'Izq: Joystick · Der: Gas, Reversa, Derrape y Turbo',
    clearedLabel: 'Limpiado',
    moundsLabel: 'Montículos',
    coinsLabel: 'Dinero',
    comboLabel: 'Combo',
    speedUnit: 'km/h',
    timeLabel: 'Tiempo',
    waveLabel: (n) => `Oleada ${n}`,
    nitroLabel: 'TURBO',
    missionsTitle: 'Misiones',
    pauseBtn: 'Pausa',
    shopBtn: 'Garaje',
    beaconBtn: 'Baliza',
    driftTag: 'DERRAPE',
    gasBtn: 'Gas',
    reverseBtn: 'Atrás',
    driftBtn: 'Derrape',
    nitroBtn: 'Turbo',
    driftComboBanner: (combo, coins) => `Derrape x${combo}  +$${coins}`,
    moundClearedBanner: (coins) => `¡Montículo limpio!  +$${coins}`,
    waveClearedBanner: (wave, bonus) => `¡Zona limpia! Oleada ${wave} +$${bonus}`,
    missionDoneBanner: (label, reward) => `Misión: ${label}  +$${reward}`,
    stormReseedBanner: (wave) => `Oleada ${wave}: ¡Nuevos montículos!`,
    missionClearCells: (n) => `Limpia ${n} zonas`,
    missionDriftCoins: (n) => `Gana $${n} derrapando`,
    missionMounds: (n) => `Limpia ${n} montículos`,
    pausedTitle: 'En Pausa',
    resumeBtn: 'Reanudar',
    restartBtn: 'Reiniciar',
    backToLobbyBtn: 'Menú',
    shiftDoneTitle: 'Turno Completo',
    clearedStat: 'Limpiado',
    earnedStat: 'Ganado',
    bestClearedStat: 'Récord',
    nextShiftBtn: 'Siguiente Turno',
    garageTitle: 'Garaje Frostcrest y Mejoras',
    backToWorldBtn: 'Volver al Mapa',
    tabVehicles: 'Vehículos (20)',
    tabPaints: 'Pinturas (8)',
    tabUpgrades: 'Mejoras (18)',
    tabMods: 'Mods (20)',
    equipped: 'Equipado',
    selectBtn: 'Usar',
    previewBtn: 'Vista previa',
    previewingLabel: 'Vista 3D en Vivo',
    buyBtn: (cost) => `Comprar · ${cost}`,
    upgradeBtn: (cost) => `Mejorar · ${cost}`,
    maxed: 'MÁX 10/10',
    tierLabel: (n) => `Rango #${n}`,
    levelLabel: (cur, max) => `Nv. ${cur}/${max}`,
    statSpeed: 'Vel.',
    statBlade: 'Ancho',
    statPower: 'Corte',
    statPayout: (pct) => `+${pct}% Dinero`,
    modes: {
      snow: { name: 'Pueblo Nevado Frostcrest', surface: 'Nieve', desc: 'Despeja la nieve en calles alpinas' },
      mud: { name: 'Valle de Barro', surface: 'Barro', desc: 'Limpia el lodo tras la tormenta' },
      sand: { name: 'Cañón de Arena', surface: 'Arena', desc: 'Barre dunas de arena del desierto' },
      water: { name: 'Muelle Inundado', surface: 'Agua', desc: 'Aspira el agua acumulada del puerto' },
      dust: { name: 'Cantera Roja', surface: 'Polvo', desc: 'Limpia capas gruesas de polvo rojo' },
      ice: { name: 'Paso del Glaciar', surface: 'Hielo', desc: 'Rompe láminas de hielo azul' },
    },
    vehicles: VEHICLES_EN,
    paints: PAINTS_EN,
    upgrades: UPGRADES_EN,
    modSlots: { blade: 'Pala Frontal', beacon: 'Baliza', rimTrim: 'Llantas', exhaust: 'Escape' },
    mods: MODS_EN,
  },
};

export function getFrostcrestStrings(lang: LanguageCode): FrostcrestStrings {
  return DICT[lang] ?? DICT.tr;
}
