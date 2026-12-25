export type LanguageCode = 'tr' | 'en' | 'de' | 'ru' | 'az' | 'es';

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
  if (typeof navigator === 'undefined') return 'en';
  const lang = (navigator.language || 'en').toLowerCase();
  if (lang.startsWith('tr')) return 'tr';
  if (lang.startsWith('az')) return 'az';
  if (lang.startsWith('de')) return 'de';
  if (lang.startsWith('ru')) return 'ru';
  if (lang.startsWith('es')) return 'es';
  return 'en';
}

export interface UiStrings {
  gameTitle: string;
  selectMode: string;
  startShift: (n: number) => string;
  startFirstShift: string;
  garageAndMods: string;
  languageLabel: string;
  titleSubtitle: string;
  pcHint: string;
  mobileHint: string;
  shiftLabel: (n: number) => string;
  pilesLabel: string;
  contractsLabel: string;
  coinsLabel: string;
  shopBtn: string;
  pauseBtn: string;
  hornBtn: string;
  boostLabel: string;
  driftLabel: string;
  comboLabel: string;
  gasBtn: string;
  revBtn: string;
  driftBtn: string;
  boostBtn: string;
  atGarageHint: string;
  overdriveBanner: (sec: string) => string;
  garageTitle: string;
  rigsOwned: (owned: number, total: number) => string;
  coinsTopUp: string;
  tabVehicles: (n: number) => string;
  tabUpgrades: (n: number) => string;
  tabMods: string;
  tabModes: string;
  tabStore: string;
  filterAll: string;
  equipped: string;
  drive: string;
  buy: (cost: string) => string;
  upgrade: (cost: string) => string;
  maxed: string;
  activeMode: string;
  playMode: string;
  ownedEquip: string;
  owned: string;
  backToRoad: string;
  modesHeading: string;
  paintsHeading: string;
  careerHeading: string;
  shiftsCleared: string;
  pilesSmashed: string;
  bestCombo: string;
  cratesGrabbed: string;
  iapNoticeTitle: string;
  iapNoticeBody: string;
  getPack: (price: string) => string;
  activeForever: string;
  sandboxHeader: string;
  cancel: string;
  confirmTest: string;
  packActivated: (name: string, coins: string) => string;
  pausedTitle: string;
  clearedWord: string;
  resumeShift: string;
  restartShift: string;
  resetCareer: string;
  shiftComplete: string;
  perfectionTitle: string;
  modeCleared: (name: string) => string;
  clearedStat: string;
  shiftBonusStat: string;
  totalCoinsStat: string;
  nextShift: (n: number) => string;
  shiftFailedTitle: string;
  roadsBlocked: string;
  failedDesc: (pct: number, map: string, target: number, coins: number) => string;
  retryShift: (n: number) => string;
  targetClearedBanner: string;
  contractDoneBanner: (label: string, reward: number) => string;
  goldenPileBanner: (reward: number) => string;
  overdrivePickupBanner: (dur: string) => string;
  missionPiles: (n: number, noun: string) => string;
  missionCombo: (x: string) => string;
  missionClear: (pct: number) => string;
  missionCrates: (n: number) => string;
  doneWord: string;
  payMultLabel: (mult: string) => string;
  modes: Record<string, { name: string; debris: string; tagline: string; pileNoun: string }>;
  modSlots: Record<string, string>;
}

const DICT: Record<LanguageCode, UiStrings> = {
  tr: {
    gameTitle: 'Frostcrest Plow',
    selectMode: 'Temizlik Modunu Seç (6 Mod)',
    startShift: (n) => `${n}. Vardiyayı Başlat`,
    startFirstShift: 'Oyuna Başla',
    garageAndMods: 'Garaj & Mağaza',
    languageLabel: 'Dil',
    titleSubtitle:
      'Kar, çöl kumu, kurak çamur, sel suyu, taş ocağı tozu ve volkanik kül temizle. Zorlu ekonomide para biriktir, araçları modifiye et!',
    pcHint: 'WASD / Yön: Sür · Boşluk: Drift · Shift: Turbo · H: Korna · B: Garaj · Esc: Durdur',
    mobileHint: 'Gaz + Direksiyon ile sür · Sağ üstten Durdur veya Garajı aç',
    shiftLabel: (n) => `Vardiya ${n}`,
    pilesLabel: 'Yığın',
    contractsLabel: 'Görev',
    coinsLabel: 'Para',
    shopBtn: 'Garaj',
    pauseBtn: 'Durdur',
    hornBtn: 'Korna',
    boostLabel: 'Turbo',
    driftLabel: 'DRİFT',
    comboLabel: 'KOMBO',
    gasBtn: 'Gaz',
    revBtn: 'Geri',
    driftBtn: 'Drift',
    boostBtn: 'Turbo',
    atGarageHint: 'Garajdasın · Yükseltme ve Modifiye için Garaja gir',
    overdriveBanner: (s) => `SÜPER GÜÇ · ${s}sn`,
    garageTitle: 'Garaj, Modifiye & Mağaza',
    rigsOwned: (o, t) => `${o}/${t} Araç Açık`,
    coinsTopUp: 'Para (+ Paket Al)',
    tabVehicles: (n) => `Araçlar (${n})`,
    tabUpgrades: (n) => `Yükseltme (${n})`,
    tabMods: 'Modifiye',
    tabModes: 'Modlar & Boya',
    tabStore: 'Mağaza (IAP)',
    filterAll: 'Tümü',
    equipped: 'Seçili',
    drive: 'Seç & Sür',
    buy: (c) => `Al · $${c}`,
    upgrade: (c) => `Yükselt · $${c}`,
    maxed: 'Son Seviye',
    activeMode: 'Aktif Mod',
    playMode: 'Bu Modda Oyna',
    ownedEquip: 'Sahipsin · Tak',
    owned: 'Açık',
    backToRoad: 'Yola Dön',
    modesHeading: 'Oyun Modları (6 Farklı Zemin & Atık)',
    paintsHeading: 'Araç Boyaları',
    careerHeading: 'Kariyer İstatistikleri',
    shiftsCleared: 'Biten Vardiya',
    pilesSmashed: 'Temizlenen Yığın',
    bestCombo: 'En İyi Kombo',
    cratesGrabbed: 'Güç Kutusu',
    iapNoticeTitle: 'Play Store Satın Alma (Test Modu Hazır):',
    iapNoticeBody:
      'Tüm paketler Google Play SKU kodlarına bağlıdır. Önizleme ve test aşamasında gerçek ücret alınmaz.',
    getPack: (p) => `Satın Al · ${p}`,
    activeForever: 'Kalıcı Aktif',
    sandboxHeader: 'Google Play Faturalandırma · Test Önizleme',
    cancel: 'İptal',
    confirmTest: 'Onayla (Test Modu)',
    packActivated: (name, coins) => `${name} etkinleştirildi! +$${coins}`,
    pausedTitle: 'Oyun Durduruldu',
    clearedWord: 'temizlendi',
    resumeShift: 'Devam Et',
    restartShift: 'Bölümü Yeniden Başlat',
    resetCareer: 'Kariyeri Sıfırla',
    shiftComplete: 'Vardiya Tamamlandı',
    perfectionTitle: '%100 Kusursuz Temizlik!',
    modeCleared: (name) => `${name} Temizlendi`,
    clearedStat: 'Temizlenen',
    shiftBonusStat: 'Ödül',
    totalCoinsStat: 'Toplam Para',
    nextShift: (n) => `${n}. Vardiyaya Geç`,
    shiftFailedTitle: 'Süre Doldu',
    roadsBlocked: 'Yollar Hâlâ Kapalı',
    failedDesc: (pct, map, target, coins) =>
      `${map} haritasında %${pct} temizledin (hedef %${target}). Kazandığın $${coins} sende kaldı!`,
    retryShift: (n) => `${n}. Vardiyayı Tekrar Dene`,
    targetClearedBanner: 'Hedef Tamamlandı! %100 Bonus için temizlemeye devam et!',
    contractDoneBanner: (label, reward) => `Görev Tamam: ${label} (+$${reward})`,
    goldenPileBanner: (reward) => `Altın Dev Yığın! +$${reward} & +5.5sn`,
    overdrivePickupBanner: (dur) => `SÜPER MOD! ${dur}sn Hızlı Temizlik & 1.5x Para`,
    missionPiles: (n, noun) => `${n} ${noun} Temizle`,
    missionCombo: (x) => `x${x} Drift Kombosu Yap`,
    missionClear: (pct) => `Yolların %${pct} kadarını aç`,
    missionCrates: (n) => `${n} Güç Kutusu Topla`,
    doneWord: 'Bitti',
    payMultLabel: (m) => `${m}x Kazanç`,
    modes: {
      alpine: { name: 'Kar Kasabası', debris: 'Kar Temizleme', tagline: 'Dağ kasabası yollarını ve donmuş dere köprülerini kardan temizle.', pileNoun: 'Kar Yığını' },
      desert: { name: 'Çöl Kumu', debris: 'Kum Fırtınası', tagline: 'Kavurucu kırmızı kanyon yollarını kaplayan kalın altın çöl kumlarını küre.', pileNoun: 'Kum Tepesi' },
      mud: { name: 'Kurak Çamur', debris: 'Ağır Çamur', tagline: 'Kurak çorak düzlüklerdeki yapışkan ve ağır çamur tabakasını kazı!', pileNoun: 'Çamur Yığını' },
      flood: { name: 'Sel & Su Baskını', debris: 'Su Tahliyesi', tagline: 'Sahil yollarını basan sel sularını güçlü su bıçağıyla sıyırıp temizle!', pileNoun: 'Su Birikintisi' },
      quarry: { name: 'Taş Ocağı', debris: 'Kül & Çakıl', tagline: 'Ağır sanayi sahasındaki kurum, kömür tozu ve çakıl yığınlarını temizle.', pileNoun: 'Çakıl Yığını' },
      volcano: { name: 'Volkanik Sırt', debris: 'Volkan Külü', tagline: 'Lav vadisindeki bazalt yolları kaplayan sıcak gri kül ve közleri süpür.', pileNoun: 'Kül Yığını' },
    },
    modSlots: {
      rimStyle: 'Jant & Palet Göbeği',
      underglow: 'Araç Altı Neon Işık',
      bladeSkin: 'Ön Bıçak Kaplaması',
      roofMod: 'Tavan Modifiyesi',
      exhaustMod: 'Egzoz & Drift İzi',
    },
  },
  en: {
    gameTitle: 'Frostcrest Plow',
    selectMode: 'Choose Cleanup Mode (6 Modes)',
    startShift: (n) => `Start Shift ${n}`,
    startFirstShift: 'Play Now',
    garageAndMods: 'Garage & Store',
    languageLabel: 'Language',
    titleSubtitle:
      'Clear alpine snow, desert sand, arid mud, floodwater, quarry gravel, and volcanic ash. Grind tough shifts to afford elite rigs & mods!',
    pcHint: 'WASD / Arrows: Drive · Space: Drift · Shift: Boost · H: Horn · B: Garage · Esc: Pause',
    mobileHint: 'Hold Gas + Steer to drive · Tap Pause or Shop at top-right anytime',
    shiftLabel: (n) => `Shift ${n}`,
    pilesLabel: 'Piles',
    contractsLabel: 'Contracts',
    coinsLabel: 'Coins',
    shopBtn: 'Shop',
    pauseBtn: 'Pause',
    hornBtn: 'Horn',
    boostLabel: 'Boost',
    driftLabel: 'DRIFT',
    comboLabel: 'COMBO',
    gasBtn: 'Gas',
    revBtn: 'Rev',
    driftBtn: 'Drift',
    boostBtn: 'Boost',
    atGarageHint: 'At Garage · Open Shop for Upgrades & Mods',
    overdriveBanner: (s) => `CRYO OVERDRIVE · ${s}s`,
    garageTitle: 'Garage, Mods & Store',
    rigsOwned: (o, t) => `${o}/${t} Vehicles Owned`,
    coinsTopUp: 'Coins (+ Top Up)',
    tabVehicles: (n) => `Vehicles (${n})`,
    tabUpgrades: (n) => `Upgrades (${n})`,
    tabMods: 'Customize',
    tabModes: 'Modes & Paint',
    tabStore: 'Store (IAP)',
    filterAll: 'All',
    equipped: 'Equipped',
    drive: 'Drive',
    buy: (c) => `Buy · $${c}`,
    upgrade: (c) => `Upgrade · $${c}`,
    maxed: 'Maxed',
    activeMode: 'Active Mode',
    playMode: 'Select Mode',
    ownedEquip: 'Owned · Equip',
    owned: 'Owned',
    backToRoad: 'Back to Road',
    modesHeading: '6 Cleanup Modes & Surfaces',
    paintsHeading: 'Cab Paint Finishes',
    careerHeading: 'Career Record',
    shiftsCleared: 'Shifts Cleared',
    pilesSmashed: 'Piles Cleared',
    bestCombo: 'Best Combo',
    cratesGrabbed: 'Overdrive Crates',
    iapNoticeTitle: 'Play Store Billing (Test Mode Ready):',
    iapNoticeBody:
      'All bundles map to Google Play SKUs. Preview mode uses safe sandbox confirmation with zero charge.',
    getPack: (p) => `Get · ${p}`,
    activeForever: 'Active Forever',
    sandboxHeader: 'Google Play Billing · Sandbox Preview',
    cancel: 'Cancel',
    confirmTest: 'Confirm (Test Mode)',
    packActivated: (name, coins) => `${name} activated! +$${coins}`,
    pausedTitle: 'Shift Paused',
    clearedWord: 'cleared',
    resumeShift: 'Resume Shift',
    restartShift: 'Restart Shift',
    resetCareer: 'Reset Career Progress',
    shiftComplete: 'Shift Complete',
    perfectionTitle: '100% Perfection Bonus!',
    modeCleared: (name) => `${name} Cleared`,
    clearedStat: 'Cleared',
    shiftBonusStat: 'Bonus',
    totalCoinsStat: 'Total Coins',
    nextShift: (n) => `Start Shift ${n}`,
    shiftFailedTitle: 'Time Up',
    roadsBlocked: 'Roads Still Blocked',
    failedDesc: (pct, map, target, coins) =>
      `You cleared ${pct}% of ${map} (${target}% needed) and kept all $${coins} earned.`,
    retryShift: (n) => `Retry Shift ${n}`,
    targetClearedBanner: 'Target Cleared! Keep clearing for 100% Perfection Bonus!',
    contractDoneBanner: (label, reward) => `Contract Complete: ${label} (+$${reward})`,
    goldenPileBanner: (reward) => `Golden Mega-Pile! +$${reward} & +5.5s`,
    overdrivePickupBanner: (dur) => `OVERDRIVE! ${dur}s Turbo Clear & 1.5x Coins`,
    missionPiles: (n, noun) => `Clear ${n} ${noun}`,
    missionCombo: (x) => `Hit x${x} Drift Combo`,
    missionClear: (pct) => `Clear ${pct}% of Roads`,
    missionCrates: (n) => `Grab ${n} Overdrive Crates`,
    doneWord: 'Done',
    payMultLabel: (m) => `${m}x Pay`,
    modes: {
      alpine: { name: 'Snowy Village', debris: 'Powder Snow', tagline: 'Mountain village streets and frozen bridges buried in fresh snow.', pileNoun: 'Snowdrifts' },
      desert: { name: 'Desert Dunes', debris: 'Desert Sand', tagline: 'Sun-baked canyon highways covered in golden desert sand dunes.', pileNoun: 'Sand Dunes' },
      mud: { name: 'Arid Mud Flats', debris: 'Thick Mud', tagline: 'Heavy, sticky brown mud slabs across cracked badlands roads.', pileNoun: 'Mud Mounds' },
      flood: { name: 'Flood Harbor', debris: 'Floodwater', tagline: 'Sweep coastal floodwater sheets off waterfront piers with your hydro-blade!', pileNoun: 'Water Pools' },
      quarry: { name: 'Industrial Quarry', debris: 'Soot & Gravel', tagline: 'Heavy freight depots covered in coal ash, soot, and gravel piles.', pileNoun: 'Gravel Piles' },
      volcano: { name: 'Volcanic Ridge', debris: 'Volcanic Ash', tagline: 'Basalt switchbacks blanketed in charcoal ash and glowing cinders.', pileNoun: 'Ash Piles' },
    },
    modSlots: {
      rimStyle: 'Wheel & Track Hubs',
      underglow: 'Chassis Underglow Neon',
      bladeSkin: 'Plow Blade Skin',
      roofMod: 'Roof Equipment',
      exhaustMod: 'Drift & Boost Trail',
    },
  },
  az: {
    gameTitle: 'Frostcrest Plow',
    selectMode: 'Təmizləmə Rejimini Seç (6 Rejim)',
    startShift: (n) => `${n}-ci Növbəni Başlat`,
    startFirstShift: 'Oyuna Başla',
    garageAndMods: 'Qaraj & Mağaza',
    languageLabel: 'Dil',
    titleSubtitle:
      'Qar, səhra qumu, quraq palçıq, sel suyu, daş karxanası tozu və vulkan külü təmizlə. Pul yığ, bahalı maşınlar və modifikasiyalar al!',
    pcHint: 'WASD / Oxlar: Sür · Boşluq: Drift · Shift: Turbo · H: Siqnal · B: Qaraj',
    mobileHint: 'Qaz + Sükan ilə sür · Sağ üstdən Pauza və ya Qarajı aç',
    shiftLabel: (n) => `Növbə ${n}`,
    pilesLabel: 'Yığın',
    contractsLabel: 'Tapşırıq',
    coinsLabel: 'Pul',
    shopBtn: 'Qaraj',
    pauseBtn: 'Pauza',
    hornBtn: 'Siqnal',
    boostLabel: 'Turbo',
    driftLabel: 'DRİFT',
    comboLabel: 'KOMBO',
    gasBtn: 'Qaz',
    revBtn: 'Geri',
    driftBtn: 'Drift',
    boostBtn: 'Turbo',
    atGarageHint: 'Qarajdasan · Yeniləmələr üçün Qarajı aç',
    overdriveBanner: (s) => `SUPER GÜC · ${s}s`,
    garageTitle: 'Qaraj, Modifiye & Mağaza',
    rigsOwned: (o, t) => `${o}/${t} Maşın Açıq`,
    coinsTopUp: 'Pul (+ Paket Al)',
    tabVehicles: (n) => `Maşınlar (${n})`,
    tabUpgrades: (n) => `Gücləndirmə (${n})`,
    tabMods: 'Modifiye',
    tabModes: 'Rejimlər & Rəng',
    tabStore: 'Mağaza (IAP)',
    filterAll: 'Hamısı',
    equipped: 'Seçili',
    drive: 'Sür',
    buy: (c) => `Al · $${c}`,
    upgrade: (c) => `Yüksəlt · $${c}`,
    maxed: 'Maksimum',
    activeMode: 'Aktiv Rejim',
    playMode: 'Bu Rejimdə Oyna',
    ownedEquip: 'Açıq · Tax',
    owned: 'Açıq',
    backToRoad: 'Yola Qayıt',
    modesHeading: '6 Təmizləmə Rejimi və Səthlər',
    paintsHeading: 'Kabin Rəngləri',
    careerHeading: 'Karyera Statistikası',
    shiftsCleared: 'Bitmiş Növbə',
    pilesSmashed: 'Təmizlənən Yığın',
    bestCombo: 'Ən Yaxşı Kombo',
    cratesGrabbed: 'Güc Qutusu',
    iapNoticeTitle: 'Play Store Ödənişi (Test Rejimi):',
    iapNoticeBody:
      'Bütün paketlər Google Play SKU kodlarına bağlıdır. Sınaq rejimində ödəniş tutulmur.',
    getPack: (p) => `Al · ${p}`,
    activeForever: 'Daimi Aktiv',
    sandboxHeader: 'Google Play Billing · Test Önizləmə',
    cancel: 'Ləğv et',
    confirmTest: 'Təsdiqlə (Test)',
    packActivated: (name, coins) => `${name} aktiv edildi! +$${coins}`,
    pausedTitle: 'Oyun Dayandırıldı',
    clearedWord: 'təmizləndi',
    resumeShift: 'Davam Et',
    restartShift: 'Yenidən Başla',
    resetCareer: 'Karyeranı Sıfırla',
    shiftComplete: 'Növbə Tamamlandı',
    perfectionTitle: '100% Mükəmməl Təmizlik!',
    modeCleared: (name) => `${name} Təmizləndi`,
    clearedStat: 'Təmizlənən',
    shiftBonusStat: 'Mükafat',
    totalCoinsStat: 'Ümumi Pul',
    nextShift: (n) => `${n}-ci Növbəyə Keç`,
    shiftFailedTitle: 'Vaxt Bitdi',
    roadsBlocked: 'Yollar Hələ Bağlıdır',
    failedDesc: (pct, map, target, coins) =>
      `${map} xəritəsində ${pct}% təmizlədin (hədəf ${target}%). Qazandığın $${coins} qaldı!`,
    retryShift: (n) => `${n}-ci Növbəni Təkrarla`,
    targetClearedBanner: 'Hədəf Tamamlandı! 100% Bonus üçün davam et!',
    contractDoneBanner: (label, reward) => `Tapşırıq Bitdi: ${label} (+$${reward})`,
    goldenPileBanner: (reward) => `Qızıl Böyük Yığın! +$${reward} & +5.5s`,
    overdrivePickupBanner: (dur) => `SUPER REJİM! ${dur}s Sürətli Təmizlik`,
    missionPiles: (n, noun) => `${n} ${noun} Təmizlə`,
    missionCombo: (x) => `x${x} Drift Kombosu Et`,
    missionClear: (pct) => `Yolların ${pct}%-ni aç`,
    missionCrates: (n) => `${n} Güc Qutusu Topla`,
    doneWord: 'Bitdi',
    payMultLabel: (m) => `${m}x Gəlir`,
    modes: {
      alpine: { name: 'Qarlı Kənd', debris: 'Qar Təmizləmə', tagline: 'Dağ kəndi yollarını və körpüləri təzə qardan təmizlə.', pileNoun: 'Qar Yığını' },
      desert: { name: 'Səhra Qumu', debris: 'Qum Fırtınası', tagline: 'Qırmızı kanyon yollarını örtən qızılı səhra qumlarını kürə.', pileNoun: 'Qum Təpəsi' },
      mud: { name: 'Quraq Palçıq', debris: 'Ağır Palçıq', tagline: 'Quraq düzənliklərdəki qalın və ağır palçıq qatını qazı.', pileNoun: 'Palçıq Yığını' },
      flood: { name: 'Sel & Su Basqını', debris: 'Su Təxliyəsi', tagline: 'Sahil yollarını basan sel sularını xüsusi bıçaqla sıyırıb aç.', pileNoun: 'Su Gölməçəsi' },
      quarry: { name: 'Daş Karxanası', debris: 'Kül & Çınqıl', tagline: 'Sənaye sahəsindəki kömür tozu, his və çınqıl yığınlarını təmizlə.', pileNoun: 'Çınqıl Yığını' },
      volcano: { name: 'Vulkanik Zirvə', debris: 'Vulkan Külü', tagline: 'Bazalt yolları örtən isti kül və köz qatını süpür.', pileNoun: 'Kül Yığını' },
    },
    modSlots: {
      rimStyle: 'Disklər və Tırtıllar',
      underglow: 'Alt Neon İşıq',
      bladeSkin: 'Bıçaq Örtüyü',
      roofMod: 'Dam Avadanlığı',
      exhaustMod: 'Drift və Turbo İzi',
    },
  },
  de: {
    gameTitle: 'Frostcrest Plow',
    selectMode: 'Modus Wählen (6 Modi)',
    startShift: (n) => `Schicht ${n} Starten`,
    startFirstShift: 'Jetzt Spielen',
    garageAndMods: 'Garage & Shop',
    languageLabel: 'Sprache',
    titleSubtitle:
      'Räume Bergschnee, Wüstensand, Schlamm, Hochwasser, Kies und Vulkanasche. Verdiene Münzen für schwere Trucks & Tuning!',
    pcHint: 'WASD / Pfeile: Fahren · Leertaste: Drift · Shift: Turbo · H: Hupe · B: Shop',
    mobileHint: 'Gas + Lenkung halten · Pause oder Shop oben rechts',
    shiftLabel: (n) => `Schicht ${n}`,
    pilesLabel: 'Haufen',
    contractsLabel: 'Aufträge',
    coinsLabel: 'Münzen',
    shopBtn: 'Shop',
    pauseBtn: 'Pause',
    hornBtn: 'Hupe',
    boostLabel: 'Turbo',
    driftLabel: 'DRIFT',
    comboLabel: 'KOMBO',
    gasBtn: 'Gas',
    revBtn: 'Rück',
    driftBtn: 'Drift',
    boostBtn: 'Turbo',
    atGarageHint: 'In der Garage · Shop für Upgrades öffnen',
    overdriveBanner: (s) => `OVERDRIVE · ${s}s`,
    garageTitle: 'Garage, Tuning & Store',
    rigsOwned: (o, t) => `${o}/${t} Fahrzeuge`,
    coinsTopUp: 'Münzen (+ Laden)',
    tabVehicles: (n) => `Fahrzeuge (${n})`,
    tabUpgrades: (n) => `Upgrades (${n})`,
    tabMods: 'Tuning',
    tabModes: 'Modi & Lack',
    tabStore: 'Store (IAP)',
    filterAll: 'Alle',
    equipped: 'Aktiv',
    drive: 'Fahren',
    buy: (c) => `Kaufen · $${c}`,
    upgrade: (c) => `Upgrade · $${c}`,
    maxed: 'Max',
    activeMode: 'Aktiver Modus',
    playMode: 'Modus Wählen',
    ownedEquip: 'Besitz · Ausrüsten',
    owned: 'Besitz',
    backToRoad: 'Zurück',
    modesHeading: '6 Räum-Modi & Untergründe',
    paintsHeading: 'Lackierungen',
    careerHeading: 'Karriere-Statistik',
    shiftsCleared: 'Schichten',
    pilesSmashed: 'Haufen Geräumt',
    bestCombo: 'Beste Kombo',
    cratesGrabbed: 'Boost-Kisten',
    iapNoticeTitle: 'Play Store Billing (Testmodus):',
    iapNoticeBody:
      'Alle Pakete sind mit Google-Play-SKUs verknüpft. Im Testmodus erfolgt keine echte Abbuchung.',
    getPack: (p) => `Holen · ${p}`,
    activeForever: 'Dauerhaft Aktiv',
    sandboxHeader: 'Google Play Billing · Test-Vorschau',
    cancel: 'Abbrechen',
    confirmTest: 'Bestätigen (Test)',
    packActivated: (name, coins) => `${name} aktiviert! +$${coins}`,
    pausedTitle: 'Pausiert',
    clearedWord: 'geräumt',
    resumeShift: 'Weiterfahren',
    restartShift: 'Neu Starten',
    resetCareer: 'Karriere Zurücksetzen',
    shiftComplete: 'Schicht Geschafft',
    perfectionTitle: '100% Perfekt Geräumt!',
    modeCleared: (name) => `${name} Geräumt`,
    clearedStat: 'Geräumt',
    shiftBonusStat: 'Bonus',
    totalCoinsStat: 'Münzen',
    nextShift: (n) => `Schicht ${n} Starten`,
    shiftFailedTitle: 'Zeit Abgelaufen',
    roadsBlocked: 'Straßen Noch Blockiert',
    failedDesc: (pct, map, target, coins) =>
      `Du hast ${pct}% von ${map} geräumt (${target}% nötig) und $${coins} behalten.`,
    retryShift: (n) => `Schicht ${n} Wiederholen`,
    targetClearedBanner: 'Ziel Erreicht! Weiter für 100% Bonus!',
    contractDoneBanner: (label, reward) => `Auftrag Erfüllt: ${label} (+$${reward})`,
    goldenPileBanner: (reward) => `Goldener Haufen! +$${reward} & +5.5s`,
    overdrivePickupBanner: (dur) => `OVERDRIVE! ${dur}s Turbo-Räumung & 1.5x Geld`,
    missionPiles: (n, noun) => `${n} ${noun} Räumen`,
    missionCombo: (x) => `x${x} Drift-Kombo`,
    missionClear: (pct) => `${pct}% der Straßen Räumen`,
    missionCrates: (n) => `${n} Kisten Sammeln`,
    doneWord: 'Fertig',
    payMultLabel: (m) => `${m}x Lohn`,
    modes: {
      alpine: { name: 'Schneedorf', debris: 'Pulverschnee', tagline: 'Bergdorfstraßen und Brücken vom frischen Schnee befreien.', pileNoun: 'Schneewehen' },
      desert: { name: 'Wüstendünen', debris: 'Wüstensand', tagline: 'Heiße Canyon-Highways unter goldenen Sanddünen freiräumen.', pileNoun: 'Sanddünen' },
      mud: { name: 'Trockenschlamm', debris: 'Dicker Schlamm', tagline: 'Zähen, schweren Lehmschlamm von rissigen Pisten schieben.', pileNoun: 'Schlammhügel' },
      flood: { name: 'Hochwasserhafen', debris: 'Flutwasser', tagline: 'Überflutete Küstenstraßen mit dem Wasserschild trockenlegen!', pileNoun: 'Wasserlachen' },
      quarry: { name: 'Steinbruch', debris: 'Ruß & Schotter', tagline: 'Industriehöfe von Kohlenstaub, Schlacke und Kies befreien.', pileNoun: 'Kieshaufen' },
      volcano: { name: 'Vulkanrücken', debris: 'Vulkanasche', tagline: 'Basaltstraßen von heißer Vulkanasche und Glut befreien.', pileNoun: 'Aschehügel' },
    },
    modSlots: {
      rimStyle: 'Felgen & Ketten',
      underglow: 'Unterboden-Neon',
      bladeSkin: 'Schild-Design',
      roofMod: 'Dach-Zubehör',
      exhaustMod: 'Drift- & Abgas-Spur',
    },
  },
  ru: {
    gameTitle: 'Frostcrest Plow',
    selectMode: 'Выбор режима (6 режимов)',
    startShift: (n) => `Начать смену ${n}`,
    startFirstShift: 'Играть',
    garageAndMods: 'Гараж и Магазин',
    languageLabel: 'Язык',
    titleSubtitle:
      'Убирайте снег, пустынный песок, густую грязь, паводковую воду, гравий и вулканический пепел. Копите монеты на мощную технику!',
    pcHint: 'WASD / Стрелки: Газ · Пробел: Дрифт · Shift: Ускорение · H: Сигнал · B: Гараж',
    mobileHint: 'Удерживайте Газ и Руль · Пауза и Гараж в правом верхнем углу',
    shiftLabel: (n) => `Смена ${n}`,
    pilesLabel: 'Кучи',
    contractsLabel: 'Задачи',
    coinsLabel: 'Монеты',
    shopBtn: 'Гараж',
    pauseBtn: 'Пауза',
    hornBtn: 'Сигнал',
    boostLabel: 'Турбо',
    driftLabel: 'ДРИФТ',
    comboLabel: 'КОМБО',
    gasBtn: 'Газ',
    revBtn: 'Назад',
    driftBtn: 'Дрифт',
    boostBtn: 'Турбо',
    atGarageHint: 'У гаража · Откройте магазин для улучшений',
    overdriveBanner: (s) => `ФОРСАЖ · ${s}с`,
    garageTitle: 'Гараж, Тюнинг и Магазин',
    rigsOwned: (o, t) => `${o}/${t} машин открыто`,
    coinsTopUp: 'Монеты (+ Пополнить)',
    tabVehicles: (n) => `Машины (${n})`,
    tabUpgrades: (n) => `Улучшения (${n})`,
    tabMods: 'Тюнинг',
    tabModes: 'Режимы и Цвет',
    tabStore: 'Магазин (IAP)',
    filterAll: 'Все',
    equipped: 'Выбрано',
    drive: 'Выбрать',
    buy: (c) => `Купить · $${c}`,
    upgrade: (c) => `Улучшить · $${c}`,
    maxed: 'Макс.',
    activeMode: 'Активен',
    playMode: 'Выбрать режим',
    ownedEquip: 'Есть · Надеть',
    owned: 'Открыто',
    backToRoad: 'На дорогу',
    modesHeading: '6 режимов уборки и покрытий',
    paintsHeading: 'Покраска кабины',
    careerHeading: 'Карьера',
    shiftsCleared: 'Смен пройдено',
    pilesSmashed: 'Куч убрано',
    bestCombo: 'Лучшее комбо',
    cratesGrabbed: 'Ящиков форсажа',
    iapNoticeTitle: 'Оплата Play Store (Тестовый режим):',
    iapNoticeBody:
      'Пакеты привязаны к SKU Google Play. В режиме предпросмотра списание не производится.',
    getPack: (p) => `Купить · ${p}`,
    activeForever: 'Навсегда',
    sandboxHeader: 'Google Play Billing · Тестовый режим',
    cancel: 'Отмена',
    confirmTest: 'Подтвердить (Тест)',
    packActivated: (name, coins) => `${name} активирован! +$${coins}`,
    pausedTitle: 'Пауза',
    clearedWord: 'очищено',
    resumeShift: 'Продолжить',
    restartShift: 'Начать заново',
    resetCareer: 'Сбросить прогресс',
    shiftComplete: 'Смена завершена',
    perfectionTitle: '100% Идеальная уборка!',
    modeCleared: (name) => `${name} очищен`,
    clearedStat: 'Убрано',
    shiftBonusStat: 'Бонус',
    totalCoinsStat: 'Всего монет',
    nextShift: (n) => `Смена ${n}`,
    shiftFailedTitle: 'Время вышло',
    roadsBlocked: 'Дороги ещё завалены',
    failedDesc: (pct, map, target, coins) =>
      `Очищено ${pct}% карты ${map} (нужно ${target}%). Ваши $${coins} сохранены!`,
    retryShift: (n) => `Повторить смену ${n}`,
    targetClearedBanner: 'Цель достигнута! Добейте до 100% ради бонуса!',
    contractDoneBanner: (label, reward) => `Задача выполнена: ${label} (+$${reward})`,
    goldenPileBanner: (reward) => `Золотая куча! +$${reward} и +5.5с`,
    overdrivePickupBanner: (dur) => `ФОРСАЖ! ${dur}с турбо-уборка и 1.5x монет`,
    missionPiles: (n, noun) => `Убрать ${n} (${noun})`,
    missionCombo: (x) => `Сделать x${x} Дрифт-комбо`,
    missionClear: (pct) => `Очистить ${pct}% дорог`,
    missionCrates: (n) => `Собрать ${n} ящ. форсажа`,
    doneWord: 'Готово',
    payMultLabel: (m) => `${m}x Доход`,
    modes: {
      alpine: { name: 'Снежная деревня', debris: 'Снег', tagline: 'Горные улицы и мосты под толстым слоем свежего снега.', pileNoun: 'Сугробы' },
      desert: { name: 'Пустыня Дюн', debris: 'Песок', tagline: 'Раскалённые трассы каньона, занесённые золотыми барханами.', pileNoun: 'Барханы' },
      mud: { name: 'Сухая топь', debris: 'Густая грязь', tagline: 'Вязкая тяжёлая грязь на растрескавшихся равнинах.', pileNoun: 'Грязевые кучи' },
      flood: { name: 'Затопленный порт', debris: 'Вода / Потоп', tagline: 'Сгоняйте потоки воды с прибрежных пирсов гидроотвалом!', pileNoun: 'Лужи воды' },
      quarry: { name: 'Карьер', debris: 'Сажа и гравий', tagline: 'Промышленная площадка в угольной пыли, саже и щебне.', pileNoun: 'Кучи гравия' },
      volcano: { name: 'Вулканический склон', debris: 'Пепел', tagline: 'Базальтовые дороги, засыпанные горячим вулканическим пеплом.', pileNoun: 'Кучи пепла' },
    },
    modSlots: {
      rimStyle: 'Диски и катки',
      underglow: 'Неон под днищем',
      bladeSkin: 'Раскраска отвала',
      roofMod: 'Тюнинг крыши',
      exhaustMod: 'Эффект дрифта',
    },
  },
  es: {
    gameTitle: 'Frostcrest Plow',
    selectMode: 'Elige Modo (6 Modos)',
    startShift: (n) => `Iniciar Turno ${n}`,
    startFirstShift: 'Jugar Ahora',
    garageAndMods: 'Garaje y Tienda',
    languageLabel: 'Idioma',
    titleSubtitle:
      'Limpia nieve alpina, arena del desierto, barro seco, agua de inundación, grava y ceniza volcánica. ¡Ahorra para desbloquear máquinas épicas!',
    pcHint: 'WASD / Flechas: Conducir · Espacio: Derrape · Shift: Turbo · H: Claxon · B: Garaje',
    mobileHint: 'Usa Gas y Volante · Pausa o Garaje arriba a la derecha',
    shiftLabel: (n) => `Turno ${n}`,
    pilesLabel: 'Montones',
    contractsLabel: 'Contratos',
    coinsLabel: 'Monedas',
    shopBtn: 'Garaje',
    pauseBtn: 'Pausa',
    hornBtn: 'Claxon',
    boostLabel: 'Turbo',
    driftLabel: 'DRIFT',
    comboLabel: 'COMBO',
    gasBtn: 'Gas',
    revBtn: 'Atrás',
    driftBtn: 'Drift',
    boostBtn: 'Turbo',
    atGarageHint: 'En el Garaje · Abre la tienda para mejorar',
    overdriveBanner: (s) => `SOBREMARCHA · ${s}s`,
    garageTitle: 'Garaje, Tuning y Tienda',
    rigsOwned: (o, t) => `${o}/${t} Vehículos`,
    coinsTopUp: 'Monedas (+ Recargar)',
    tabVehicles: (n) => `Vehículos (${n})`,
    tabUpgrades: (n) => `Mejoras (${n})`,
    tabMods: 'Tuning',
    tabModes: 'Modos y Pintura',
    tabStore: 'Tienda (IAP)',
    filterAll: 'Todos',
    equipped: 'Activo',
    drive: 'Usar',
    buy: (c) => `Comprar · $${c}`,
    upgrade: (c) => `Mejorar · $${c}`,
    maxed: 'Máx.',
    activeMode: 'Modo Activo',
    playMode: 'Seleccionar',
    ownedEquip: 'Tuyo · Equipar',
    owned: 'Tuyo',
    backToRoad: 'Volver',
    modesHeading: '6 Modos de Limpieza y Superficies',
    paintsHeading: 'Pinturas de Cabina',
    careerHeading: 'Carrera',
    shiftsCleared: 'Turnos Completados',
    pilesSmashed: 'Montones Limpios',
    bestCombo: 'Mejor Combo',
    cratesGrabbed: 'Cajas Turbo',
    iapNoticeTitle: 'Google Play Billing (Modo Prueba):',
    iapNoticeBody:
      'Los paquetes usan SKUs de Play Store. En vista previa no se realiza ningún cobro real.',
    getPack: (p) => `Obtener · ${p}`,
    activeForever: 'Activo Siempre',
    sandboxHeader: 'Google Play Billing · Prueba',
    cancel: 'Cancelar',
    confirmTest: 'Confirmar (Prueba)',
    packActivated: (name, coins) => `¡${name} activado! +$${coins}`,
    pausedTitle: 'En Pausa',
    clearedWord: 'limpio',
    resumeShift: 'Continuar',
    restartShift: 'Reiniciar Turno',
    resetCareer: 'Reiniciar Progreso',
    shiftComplete: 'Turno Completado',
    perfectionTitle: '¡100% Limpieza Perfecta!',
    modeCleared: (name) => `${name} Despejado`,
    clearedStat: 'Limpio',
    shiftBonusStat: 'Bono',
    totalCoinsStat: 'Total Monedas',
    nextShift: (n) => `Turno ${n}`,
    shiftFailedTitle: 'Tiempo Agotado',
    roadsBlocked: 'Caminos Bloqueados',
    failedDesc: (pct, map, target, coins) =>
      `Limpiaste ${pct}% de ${map} (${target}% requerido) y conservaste $${coins}.`,
    retryShift: (n) => `Reintentar Turno ${n}`,
    targetClearedBanner: '¡Meta Cumplida! Sigue limpiando para el bono del 100%!',
    contractDoneBanner: (label, reward) => `Contrato Cumplido: ${label} (+$${reward})`,
    goldenPileBanner: (reward) => `¡Montón Dorado! +$${reward} y +5.5s`,
    overdrivePickupBanner: (dur) => `¡TURBO EXTREMO! ${dur}s y 1.5x Monedas`,
    missionPiles: (n, noun) => `Limpiar ${n} (${noun})`,
    missionCombo: (x) => `Lograr Combo x${x}`,
    missionClear: (pct) => `Despejar ${pct}% de vías`,
    missionCrates: (n) => `Recoger ${n} Cajas Turbo`,
    doneWord: 'Listo',
    payMultLabel: (m) => `${m}x Pago`,
    modes: {
      alpine: { name: 'Aldea Nevada', debris: 'Nieve', tagline: 'Calles de montaña y puentes cubiertos de nieve fresca.', pileNoun: 'Montones de nieve' },
      desert: { name: 'Dunas del Desierto', debris: 'Arena', tagline: 'Carreteras del cañón cubiertas de arena dorada.', pileNoun: 'Dunas de arena' },
      mud: { name: 'Barrizal Árido', debris: 'Barro Espeso', tagline: 'Lodo espeso y pesado sobre caminos secos y agrietados.', pileNoun: 'Montones de barro' },
      flood: { name: 'Puerto Inundado', debris: 'Agua / Inundación', tagline: 'Despeja el agua de las avenidas costeras con tu pala hidráulica.', pileNoun: 'Charcos' },
      quarry: { name: 'Cantera Industrial', debris: 'Hollín y Grava', tagline: 'Patios de carga cubiertos de ceniza, hollín y grava.', pileNoun: 'Montones de grava' },
      volcano: { name: 'Cresta Volcánica', debris: 'Ceniza Volcánica', tagline: 'Caminos de basalto bajo ceniza gris y brasas.', pileNoun: 'Montones de ceniza' },
    },
    modSlots: {
      rimStyle: 'Llantas y Orugas',
      underglow: 'Neón Inferior',
      bladeSkin: 'Diseño de Pala',
      roofMod: 'Equipo de Techo',
      exhaustMod: 'Estela de Drift',
    },
  },
};

export function getStrings(lang: LanguageCode): UiStrings {
  return DICT[lang] ?? DICT.en;
}
