import {
  BusinessDef,
  CharacterPreset,
  CityInfo,
  ClothingItem,
  FlyoverBridgeSpec,
  InteriorDoorDef,
  LandmarkPOI,
  MissionDefinition,
  PropertyDef,
  RoadSegment,
  VehicleSpec,
  VehicleType,
} from './types';

export const WORLD_HALF_SIZE = 2400;

export const CITIES: CityInfo[] = [
  {
    id: 'ayodhya',
    name: 'Ayodhya',
    tagline: 'Sacred Capital · Ram Mandir & Saryu Ghats',
    centerX: 0,
    centerZ: -250,
    radius: 420,
    accentColor: '#F59E0B',
  },
  {
    id: 'lucknow',
    name: 'Lucknow',
    tagline: 'City of Nawabs · Heritage Arches & Gomti Towers',
    centerX: -1450,
    centerZ: -450,
    radius: 430,
    accentColor: '#38BDF8',
  },
  {
    id: 'ambedkarnagar',
    name: 'Ambedkar Nagar',
    tagline: 'Akbarpur Looms & Tanda River Corridor',
    centerX: 1450,
    centerZ: -150,
    radius: 380,
    accentColor: '#34D399',
  },
  {
    id: 'sultanpur',
    name: 'Sultanpur',
    tagline: 'Gomti Bend · Clock Chowk & Grand Bazaar',
    centerX: 0,
    centerZ: 1250,
    radius: 390,
    accentColor: '#FB923C',
  },
  {
    id: 'amethi',
    name: 'Amethi',
    tagline: 'Heartland Farms · Rajgarh Chowk & Mandi',
    centerX: -1350,
    centerZ: 1200,
    radius: 360,
    accentColor: '#A3E635',
  },
];

// Rivers run East-West so highways cross cleanly over full-span bridges
export const RIVERS = [
  { id: 'saryu', name: 'Saryu River', zCenter: -760, halfWidth: 72 },
  { id: 'gomti', name: 'Gomti River', zCenter: 740, halfWidth: 66 },
];

export const FLYOVERS_AND_BRIDGES: FlyoverBridgeSpec[] = [
  // Saryu Maha-Setu Bridge (Ayodhya North Highway)
  {
    id: 'saryu_ayodhya_bridge',
    x1: 0,
    z1: -920,
    x2: 0,
    z2: -600,
    width: 28,
    peakHeight: 7.5,
    rampFraction: 0.28,
    isBridgeOverWater: true,
  },
  // Saryu East Bridge (North of Ambedkar Nagar)
  {
    id: 'saryu_tanda_bridge',
    x1: 1450,
    z1: -920,
    x2: 1450,
    z2: -600,
    width: 24,
    peakHeight: 7.0,
    rampFraction: 0.28,
    isBridgeOverWater: true,
  },
  // Gomti Central Bridge (Ayodhya–Sultanpur NH-330)
  {
    id: 'gomti_sultanpur_bridge',
    x1: 0,
    z1: 580,
    x2: 0,
    z2: 900,
    width: 28,
    peakHeight: 7.2,
    rampFraction: 0.28,
    isBridgeOverWater: true,
  },
  // Gomti West Bridge (Lucknow–Amethi Corridor)
  {
    id: 'gomti_west_bridge',
    x1: -1400,
    z1: 580,
    x2: -1400,
    z2: 900,
    width: 24,
    peakHeight: 6.8,
    rampFraction: 0.28,
    isBridgeOverWater: true,
  },
  // Gomti East Bridge (Ambedkar Nagar–Sultanpur Expressway)
  {
    id: 'gomti_east_bridge',
    x1: 1450,
    z1: 580,
    x2: 1450,
    z2: 900,
    width: 24,
    peakHeight: 6.8,
    rampFraction: 0.28,
    isBridgeOverWater: true,
  },
  // Purvanchal Interchange Flyover (between Ayodhya & Gomti River)
  {
    id: 'purvanchal_flyover',
    x1: -240,
    z1: 240,
    x2: 240,
    z2: 240,
    width: 22,
    peakHeight: 8.5,
    rampFraction: 0.3,
    isBridgeOverWater: false,
  },
  // Lucknow Gomti Nagar Flyover
  {
    id: 'lucknow_flyover',
    x1: -1720,
    z1: -250,
    x2: -1160,
    z2: -250,
    width: 22,
    peakHeight: 8.0,
    rampFraction: 0.28,
    isBridgeOverWater: false,
  },
];

export const ROAD_SEGMENTS: RoadSegment[] = [
  // Primary North-South Highway (North Farms -> Saryu -> Ayodhya -> Sultanpur -> South)
  { id: 'nh330_n', x1: 0, z1: -1450, x2: 0, z2: 1700, width: 26, lanes: 4, kind: 'highway' },

  // East-West NH-27 (Lucknow -> Ayodhya -> Ambedkar Nagar)
  { id: 'nh27_main', x1: -1850, z1: -250, x2: 1850, z2: -250, width: 26, lanes: 4, kind: 'highway' },

  // Lucknow City Connector & Northern Boulevard
  { id: 'lko_ns', x1: -1450, z1: -850, x2: -1450, z2: 120, width: 22, lanes: 4, kind: 'city' },
  { id: 'lko_ew_n', x1: -1780, z1: -550, x2: -1100, z2: -550, width: 18, lanes: 2, kind: 'city' },
  { id: 'lko_ew_s', x1: -1780, z1: 0, x2: -1100, z2: 0, width: 18, lanes: 2, kind: 'city' },
  { id: 'lko_west_ave', x1: -1720, z1: -700, x2: -1720, z2: 50, width: 16, lanes: 2, kind: 'city' },
  { id: 'lko_east_ave', x1: -1180, z1: -700, x2: -1180, z2: 50, width: 16, lanes: 2, kind: 'city' },

  // Western Highway (Lucknow -> Gomti West Bridge -> Amethi)
  { id: 'west_corr', x1: -1400, z1: -250, x2: -1400, z2: 1550, width: 24, lanes: 4, kind: 'highway' },

  // Southern Highway (Amethi -> Sultanpur -> East Junction)
  { id: 'south_hwy', x1: -1750, z1: 1250, x2: 1450, z2: 1250, width: 24, lanes: 4, kind: 'highway' },

  // Eastern Purvanchal Highway (South Junction -> Gomti East Bridge -> Ambedkar Nagar -> Saryu East)
  { id: 'east_corr', x1: 1450, z1: -1200, x2: 1450, z2: 1250, width: 24, lanes: 4, kind: 'highway' },

  // Ayodhya City Grid
  { id: 'ayo_ew_bazaar', x1: -360, z1: -80, x2: 360, z2: -80, width: 18, lanes: 2, kind: 'city' },
  { id: 'ayo_ew_temple', x1: -360, z1: -420, x2: 360, z2: -420, width: 18, lanes: 2, kind: 'city' },
  { id: 'ayo_ew_ghat', x1: -420, z1: -620, x2: 420, z2: -620, width: 16, lanes: 2, kind: 'city' },
  { id: 'ayo_ns_west', x1: -220, z1: -620, x2: -220, z2: 120, width: 16, lanes: 2, kind: 'city' },
  { id: 'ayo_ns_east', x1: 220, z1: -620, x2: 220, z2: 120, width: 16, lanes: 2, kind: 'city' },
  { id: 'ayo_south_ring', x1: -360, z1: 100, x2: 360, z2: 100, width: 18, lanes: 2, kind: 'city' },

  // Purvanchal Interchange Cross Road
  { id: 'interchange_ew', x1: -650, z1: 240, x2: 650, z2: 240, width: 18, lanes: 2, kind: 'highway' },

  // Ambedkar Nagar City Grid
  { id: 'amb_ew_1', x1: 1120, z1: -20, x2: 1780, z2: -20, width: 18, lanes: 2, kind: 'city' },
  { id: 'amb_ew_2', x1: 1120, z1: -420, x2: 1780, z2: -420, width: 16, lanes: 2, kind: 'city' },
  { id: 'amb_ns_w', x1: 1240, z1: -460, x2: 1240, z2: 160, width: 16, lanes: 2, kind: 'city' },
  { id: 'amb_ns_e', x1: 1660, z1: -460, x2: 1660, z2: 160, width: 16, lanes: 2, kind: 'city' },

  // Sultanpur City Grid
  { id: 'sul_ew_n', x1: -340, z1: 1050, x2: 340, z2: 1050, width: 18, lanes: 2, kind: 'city' },
  { id: 'sul_ew_s', x1: -340, z1: 1450, x2: 340, z2: 1450, width: 18, lanes: 2, kind: 'city' },
  { id: 'sul_ns_w', x1: -210, z1: 980, x2: -210, z2: 1520, width: 16, lanes: 2, kind: 'city' },
  { id: 'sul_ns_e', x1: 210, z1: 980, x2: 210, z2: 1520, width: 16, lanes: 2, kind: 'city' },

  // Amethi City Grid
  { id: 'ame_ew_n', x1: -1680, z1: 1060, x2: -1020, z2: 1060, width: 16, lanes: 2, kind: 'city' },
  { id: 'ame_ew_s', x1: -1680, z1: 1420, x2: -1020, z2: 1420, width: 16, lanes: 2, kind: 'city' },
  { id: 'ame_ns_w', x1: -1580, z1: 980, x2: -1580, z2: 1500, width: 16, lanes: 2, kind: 'city' },
  { id: 'ame_ns_e', x1: -1150, z1: 980, x2: -1150, z2: 1500, width: 16, lanes: 2, kind: 'city' },

  // Rural Village Roads connecting farms & countryside
  { id: 'vil_nw_road', x1: -1450, z1: -1150, x2: 1450, z2: -1150, width: 12, lanes: 2, kind: 'village' },
  { id: 'vil_mid_west', x1: -1400, z1: 350, x2: -550, z2: 350, width: 11, lanes: 2, kind: 'village' },
  { id: 'vil_mid_east', x1: 550, z1: 350, x2: 1450, z2: 350, width: 11, lanes: 2, kind: 'village' },
  { id: 'vil_mid_conn', x1: -720, z1: -250, x2: -720, z2: 1250, width: 11, lanes: 2, kind: 'village' },
  { id: 'vil_east_conn', x1: 720, z1: -250, x2: 720, z2: 1250, width: 11, lanes: 2, kind: 'village' },
];

export const LANDMARKS: LandmarkPOI[] = [
  // Ayodhya
  {
    id: 'ram_mandir',
    name: 'Shri Ram Mandir Complex',
    city: 'ayodhya',
    category: 'temple',
    x: 0,
    z: -480,
    description: 'Monumental Nagara-style sandstone temple complex with carved spires and illuminated courtyard.',
  },
  {
    id: 'saryu_ghat',
    name: 'Saryu Ram Ki Paidi Ghat',
    city: 'ayodhya',
    category: 'heritage',
    x: -140,
    z: -660,
    description: 'Stepped riverside ghats along the sacred Saryu River.',
  },
  {
    id: 'ayodhya_station',
    name: 'Ayodhya Dham Junction',
    city: 'ayodhya',
    category: 'station',
    x: 280,
    z: -130,
    description: 'Main railway terminal serving the capital city.',
  },
  {
    id: 'ayodhya_clothing',
    name: 'Avadh Threads Boutique',
    city: 'ayodhya',
    category: 'clothing',
    x: -140,
    z: -110,
    description: 'Purchase shirts, jackets, jeans, watches, sunglasses, and hats.',
  },
  {
    id: 'ayodhya_garage',
    name: 'Saryu Customs Garage',
    city: 'ayodhya',
    category: 'garage',
    x: 150,
    z: 45,
    description: 'Paint, rims, and performance upgrades for your rides.',
  },
  {
    id: 'ayodhya_petrol',
    name: 'Bharat Fuel & Dhaba',
    city: 'ayodhya',
    category: 'petrol',
    x: -260,
    z: 45,
    description: 'Highway petrol pump and roadside eatery.',
  },

  // Lucknow
  {
    id: 'lucknow_imambara',
    name: 'Rumi Darwaza & Imambara',
    city: 'lucknow',
    category: 'heritage',
    x: -1450,
    z: -620,
    description: 'Iconic Nawabi ceremonial gateway and vaulted courtyard.',
  },
  {
    id: 'lucknow_charbagh',
    name: 'Charbagh Railway Terminal',
    city: 'lucknow',
    category: 'station',
    x: -1650,
    z: -330,
    description: 'Grand red-and-cream domed railway station.',
  },
  {
    id: 'lucknow_hazratganj',
    name: 'Hazratganj Fashion Arcade',
    city: 'lucknow',
    category: 'clothing',
    x: -1310,
    z: -190,
    description: 'Upscale clothing street and café boulevard.',
  },
  {
    id: 'lucknow_garage',
    name: 'Gomti Performance Garage',
    city: 'lucknow',
    category: 'garage',
    x: -1240,
    z: -480,
    description: 'Luxury vehicle tuning and showroom.',
  },
  {
    id: 'lucknow_park',
    name: 'Janeshwar Eco Park',
    city: 'lucknow',
    category: 'park',
    x: -1580,
    z: -70,
    description: 'Expansive green city park with walking paths.',
  },

  // Ambedkar Nagar
  {
    id: 'ambedkar_chowk',
    name: 'Akbarpur Textile Chowk',
    city: 'ambedkarnagar',
    category: 'market',
    x: 1450,
    z: -140,
    description: 'Bustling textile trading hub and bazaar.',
  },
  {
    id: 'ambedkar_station',
    name: 'Akbarpur Junction',
    city: 'ambedkarnagar',
    category: 'station',
    x: 1610,
    z: -310,
    description: 'Regional rail hub connecting East UP.',
  },
  {
    id: 'ambedkar_garage',
    name: 'Tanda Auto Works',
    city: 'ambedkarnagar',
    category: 'garage',
    x: 1300,
    z: 40,
    description: 'Heavy trucks, SUVs, and custom paint bay.',
  },
  {
    id: 'ambedkar_clothing',
    name: 'Loom & Loom Outfitters',
    city: 'ambedkarnagar',
    category: 'clothing',
    x: 1580,
    z: 40,
    description: 'Traditional and street apparel store.',
  },

  // Sultanpur
  {
    id: 'sultanpur_chowk',
    name: 'Sultanpur Clock Tower',
    city: 'sultanpur',
    category: 'heritage',
    x: 0,
    z: 1250,
    description: 'Historic central crossroads and market plaza.',
  },
  {
    id: 'sultanpur_station',
    name: 'Sultanpur Junction',
    city: 'sultanpur',
    category: 'station',
    x: 270,
    z: 1120,
    description: 'Major railway station near the Gomti bend.',
  },
  {
    id: 'sultanpur_garage',
    name: 'Gomti Valley Garage',
    city: 'sultanpur',
    category: 'garage',
    x: -150,
    z: 1120,
    description: 'Full repair and customization shop.',
  },
  {
    id: 'sultanpur_petrol',
    name: 'Sultanpur Highway Fuel',
    city: 'sultanpur',
    category: 'petrol',
    x: -260,
    z: 1380,
    description: '24-hour petrol pump and highway rest stop.',
  },

  // Amethi
  {
    id: 'amethi_chowk',
    name: 'Rajgarh Bazaar & Mandi',
    city: 'amethi',
    category: 'market',
    x: -1350,
    z: 1200,
    description: 'Grain mandi, sweet shops, and town square.',
  },
  {
    id: 'amethi_station',
    name: 'Amethi Railway Station',
    city: 'amethi',
    category: 'station',
    x: -1620,
    z: 1130,
    description: 'Town rail terminal surrounded by farmland.',
  },
  {
    id: 'amethi_dhaba',
    name: 'Awadh Spice Dhaba',
    city: 'amethi',
    category: 'restaurant',
    x: -1200,
    z: 1360,
    description: 'Highway restaurant famous for local cuisine.',
  },
  {
    id: 'bikapur_village',
    name: 'Bikapur Farm Village',
    city: 'ayodhya',
    category: 'village',
    x: -720,
    z: 350,
    description: 'Quiet farming settlement with mango groves and wheat fields.',
  },
  {
    id: 'gosainganj_village',
    name: 'Gosainganj Village',
    city: 'ambedkarnagar',
    category: 'village',
    x: 720,
    z: 350,
    description: 'Rural agricultural cluster along the eastern link road.',
  },

  // --- HOSPITALS, POLICE STATIONS, FIRE STATIONS & SHOWROOMS (ALL 5 CITIES) ---
  // Ayodhya Emergency & Commercial Services
  {
    id: 'ayodhya_hospital',
    name: 'Ayodhya District Hospital',
    city: 'ayodhya',
    category: 'hospital',
    x: -140,
    z: -330,
    description: '24/7 Emergency trauma center, ICU wards, and ambulance bay.',
    enterableType: 'hospital',
  },
  {
    id: 'ayodhya_police',
    name: 'Ayodhya Kotwali Police HQ',
    city: 'ayodhya',
    category: 'police',
    x: 140,
    z: -330,
    description: 'UP-112 dispatch hub, holding cells, and traffic command.',
    enterableType: 'police_station',
  },
  {
    id: 'ayodhya_fire',
    name: 'Ayodhya Agni Fire Station',
    city: 'ayodhya',
    category: 'fire',
    x: 260,
    z: -330,
    description: 'Fire tender depot and rapid emergency rescue headquarters.',
    enterableType: 'fire_station',
  },
  {
    id: 'ayodhya_showroom',
    name: 'Avadh Motors Mega Showroom',
    city: 'ayodhya',
    category: 'showroom',
    x: 150,
    z: -115,
    description: 'Browse and buy from 156 original cars, bikes, trucks & SUVs.',
    enterableType: 'showroom',
  },

  // Lucknow Emergency & Services
  {
    id: 'lucknow_hospital',
    name: 'Gomti Medicity Hospital',
    city: 'lucknow',
    category: 'hospital',
    x: -1580,
    z: -480,
    description: 'Multi-specialty medical institute with trauma center.',
    enterableType: 'hospital',
  },
  {
    id: 'lucknow_police',
    name: 'Hazratganj Police Station',
    city: 'lucknow',
    category: 'police',
    x: -1310,
    z: -340,
    description: 'Metropolitan police headquarters and interceptor depot.',
    enterableType: 'police_station',
  },
  {
    id: 'lucknow_fire',
    name: 'Lucknow Central Fire Brigade',
    city: 'lucknow',
    category: 'fire',
    x: -1580,
    z: -195,
    description: 'Urban ladder & foam tender station.',
    enterableType: 'fire_station',
  },
  {
    id: 'lucknow_showroom',
    name: 'Nawabi Exotics Showroom',
    city: 'lucknow',
    category: 'showroom',
    x: -1245,
    z: -185,
    description: 'Supercars, luxury limousines, and bespoke EVs.',
    enterableType: 'showroom',
  },

  // Ambedkar Nagar Emergency & Services
  {
    id: 'ambedkar_hospital',
    name: 'Akbarpur Civil Hospital',
    city: 'ambedkarnagar',
    category: 'hospital',
    x: 1320,
    z: -320,
    description: 'District emergency & ambulance headquarters.',
    enterableType: 'hospital',
  },
  {
    id: 'ambedkar_police',
    name: 'Akbarpur Police Kotwali',
    city: 'ambedkarnagar',
    category: 'police',
    x: 1560,
    z: -160,
    description: 'Eastern corridor patrol & law enforcement station.',
    enterableType: 'police_station',
  },
  {
    id: 'ambedkar_fire',
    name: 'Tanda Fire & Rescue',
    city: 'ambedkarnagar',
    category: 'fire',
    x: 1320,
    z: -160,
    description: 'Industrial textile belt fire brigade.',
    enterableType: 'fire_station',
  },

  // Sultanpur Emergency & Services
  {
    id: 'sultanpur_hospital',
    name: 'Sultanpur District Hospital',
    city: 'sultanpur',
    category: 'hospital',
    x: -150,
    z: 1340,
    description: 'Gomti bend regional hospital and ICU.',
    enterableType: 'hospital',
  },
  {
    id: 'sultanpur_police',
    name: 'Sultanpur Sadar Police Station',
    city: 'sultanpur',
    category: 'police',
    x: 150,
    z: 1120,
    description: 'Highway patrol & Sultanpur district command.',
    enterableType: 'police_station',
  },
  {
    id: 'sultanpur_fire',
    name: 'Sultanpur Fire Station',
    city: 'sultanpur',
    category: 'fire',
    x: 150,
    z: 1340,
    description: 'Fire rescue tenders and emergency crew.',
    enterableType: 'fire_station',
  },

  // Amethi Emergency & Services
  {
    id: 'amethi_hospital',
    name: 'Amethi Community Hospital',
    city: 'amethi',
    category: 'hospital',
    x: -1490,
    z: 1320,
    description: 'Rural emergency trauma care & 108 ambulance base.',
    enterableType: 'hospital',
  },
  {
    id: 'amethi_police',
    name: 'Amethi Thana Police',
    city: 'amethi',
    category: 'police',
    x: -1270,
    z: 1140,
    description: 'District police outpost & highway patrol.',
    enterableType: 'police_station',
  },
  {
    id: 'amethi_fire',
    name: 'Amethi Fire Unit',
    city: 'amethi',
    category: 'fire',
    x: -1490,
    z: 1140,
    description: 'Brushfire & agricultural rescue station.',
    enterableType: 'fire_station',
  },
];

export const PROPERTIES: PropertyDef[] = [
  {
    id: 'prop_ayodhya_apt',
    name: 'Saryu Residency Apartment',
    city: 'ayodhya',
    kind: 'apartment',
    price: 8500,
    x: -290,
    z: -155,
    garageSlots: 2,
    description: 'Modern 2BHK apartment overlooking Ayodhya market avenue with private bedroom & lounge.',
  },
  {
    id: 'prop_ayodhya_house',
    name: 'Hanuman Bagh Courtyard Villa',
    city: 'ayodhya',
    kind: 'house',
    price: 22000,
    x: -290,
    z: -315,
    garageSlots: 4,
    description: 'Spacious Awadhi sandstone house with living hall, kitchen, bedroom & 4-car garage.',
  },
  {
    id: 'prop_ayodhya_mansion',
    name: 'Ram-Setu Royal Mansion',
    city: 'ayodhya',
    kind: 'mansion',
    price: 58000,
    x: 290,
    z: -320,
    garageSlots: 8,
    description: 'Grand estate near Saryu ghats with marble hall, customizable decor & luxury garage.',
  },
  {
    id: 'prop_lucknow_penthouse',
    name: 'Gomti Crest Penthouse',
    city: 'lucknow',
    kind: 'apartment',
    price: 26000,
    x: -1245,
    z: -330,
    garageSlots: 3,
    description: 'High-rise luxury suite in Lucknow with skyline lighting controls.',
  },
  {
    id: 'prop_lucknow_haveli',
    name: 'Nawabi Heritage Haveli',
    city: 'lucknow',
    kind: 'mansion',
    price: 68000,
    x: -1655,
    z: -620,
    garageSlots: 8,
    description: 'Restored palace estate near Rumi Darwaza with grand courtyard & ballroom.',
  },
  {
    id: 'prop_ambedkar_house',
    name: 'Akbarpur Loom House',
    city: 'ambedkarnagar',
    kind: 'house',
    price: 15000,
    x: 1360,
    z: 90,
    garageSlots: 3,
    description: 'Comfortable merchant residence with kitchen, bedroom & workshop bay.',
  },
  {
    id: 'prop_sultanpur_villa',
    name: 'Gomti Bend River Villa',
    city: 'sultanpur',
    kind: 'house',
    price: 19000,
    x: -290,
    z: 1200,
    garageSlots: 4,
    description: 'Quiet riverside family villa minutes from Clock Chowk.',
  },
  {
    id: 'prop_amethi_farmhouse',
    name: 'Rajgarh Manor Farmhouse',
    city: 'amethi',
    kind: 'house',
    price: 14000,
    x: -1270,
    z: 1340,
    garageSlots: 4,
    description: 'Peaceful countryside manor surrounded by golden wheat fields.',
  },
];

export const BUSINESSES: BusinessDef[] = [
  {
    id: 'biz_dhaba_chain',
    name: 'Awadh Highway Dhaba Chain',
    city: 'ayodhya',
    price: 12000,
    incomePerCycle: 650,
    description: 'Popular 24-hour eateries across NH-27 and NH-330.',
  },
  {
    id: 'biz_saryu_ferry',
    name: 'Saryu Ghat Boating Co.',
    city: 'ayodhya',
    price: 18000,
    incomePerCycle: 950,
    description: 'Evening pilgrimage cruises and riverfront kiosks.',
  },
  {
    id: 'biz_lucknow_showroom',
    name: 'Hazratganj Luxury Motors',
    city: 'lucknow',
    price: 35000,
    incomePerCycle: 1850,
    description: 'High-end automotive dealership & tuning franchise.',
  },
  {
    id: 'biz_akbarpur_looms',
    name: 'Akbarpur Silk & Textiles',
    city: 'ambedkarnagar',
    price: 22000,
    incomePerCycle: 1150,
    description: 'Regional powerloom textile export hub.',
  },
  {
    id: 'biz_sultanpur_logistics',
    name: 'Gomti Freight & Fleet',
    city: 'sultanpur',
    price: 26000,
    incomePerCycle: 1400,
    description: 'Intercity cargo trucking and warehouse network.',
  },
  {
    id: 'biz_amethi_mandi',
    name: 'Rajgarh Agro Logistics',
    city: 'amethi',
    price: 15000,
    incomePerCycle: 820,
    description: 'Grain storage silos and produce transport syndicate.',
  },
];

export const INTERIOR_DOORS: InteriorDoorDef[] = [
  // Hospitals
  { id: 'door_ayo_hosp', name: 'Ayodhya District Hospital', city: 'ayodhya', kind: 'hospital', x: -140, z: -319, yaw: 0 },
  { id: 'door_lko_hosp', name: 'Gomti Medicity Hospital', city: 'lucknow', kind: 'hospital', x: -1580, z: -469, yaw: 0 },
  { id: 'door_amb_hosp', name: 'Akbarpur Civil Hospital', city: 'ambedkarnagar', kind: 'hospital', x: 1320, z: -309, yaw: 0 },
  { id: 'door_sul_hosp', name: 'Sultanpur District Hospital', city: 'sultanpur', kind: 'hospital', x: -150, z: 1351, yaw: 0 },
  { id: 'door_ame_hosp', name: 'Amethi Community Hospital', city: 'amethi', kind: 'hospital', x: -1490, z: 1331, yaw: 0 },

  // Police Stations
  { id: 'door_ayo_pol', name: 'Ayodhya Kotwali Police HQ', city: 'ayodhya', kind: 'police_station', x: 140, z: -319, yaw: 0 },
  { id: 'door_lko_pol', name: 'Hazratganj Police Station', city: 'lucknow', kind: 'police_station', x: -1310, z: -329, yaw: 0 },
  { id: 'door_amb_pol', name: 'Akbarpur Police Kotwali', city: 'ambedkarnagar', kind: 'police_station', x: 1560, z: -149, yaw: 0 },
  { id: 'door_sul_pol', name: 'Sultanpur Sadar Police', city: 'sultanpur', kind: 'police_station', x: 150, z: 1131, yaw: 0 },
  { id: 'door_ame_pol', name: 'Amethi Thana Police', city: 'amethi', kind: 'police_station', x: -1270, z: 1151, yaw: 0 },

  // Fire Stations
  { id: 'door_ayo_fire', name: 'Ayodhya Agni Fire Station', city: 'ayodhya', kind: 'fire_station', x: 260, z: -319, yaw: 0 },
  { id: 'door_lko_fire', name: 'Lucknow Central Fire Brigade', city: 'lucknow', kind: 'fire_station', x: -1580, z: -184, yaw: 0 },
  { id: 'door_amb_fire', name: 'Tanda Fire & Rescue', city: 'ambedkarnagar', kind: 'fire_station', x: 1320, z: -149, yaw: 0 },
  { id: 'door_sul_fire', name: 'Sultanpur Fire Station', city: 'sultanpur', kind: 'fire_station', x: 150, z: 1351, yaw: 0 },
  { id: 'door_ame_fire', name: 'Amethi Fire Unit', city: 'amethi', kind: 'fire_station', x: -1490, z: 1151, yaw: 0 },

  // Showrooms, Shops & Restaurants
  { id: 'door_ayo_show', name: 'Avadh Motors Showroom', city: 'ayodhya', kind: 'showroom', x: 150, z: -104, yaw: 0 },
  { id: 'door_lko_show', name: 'Nawabi Exotics Showroom', city: 'lucknow', kind: 'showroom', x: -1245, z: -174, yaw: 0 },
  { id: 'door_ayo_cloth', name: 'Avadh Threads Boutique', city: 'ayodhya', kind: 'clothing_store', x: -140, z: -102, yaw: 0 },
  { id: 'door_ayo_gar', name: 'Saryu Customs Garage', city: 'ayodhya', kind: 'garage', x: 150, z: 53, yaw: 0 },
  { id: 'door_ame_dhaba', name: 'Awadh Spice Dhaba', city: 'amethi', kind: 'restaurant', x: -1200, z: 1371, yaw: 0 },
  { id: 'door_ayo_shop', name: 'Hanuman Garhi General Store', city: 'ayodhya', kind: 'shop', x: -75, z: -123, yaw: 0 },

  // Player Houses, Apartments & Mansions (synced with PROPERTIES)
  { id: 'door_prop_ayo_apt', name: 'Saryu Residency Apartment', city: 'ayodhya', kind: 'apartment', x: -290, z: -140, yaw: 0, propertyId: 'prop_ayodhya_apt' },
  { id: 'door_prop_ayo_house', name: 'Hanuman Bagh Courtyard Villa', city: 'ayodhya', kind: 'house', x: -290, z: -299, yaw: 0, propertyId: 'prop_ayodhya_house' },
  { id: 'door_prop_ayo_mans', name: 'Ram-Setu Royal Mansion', city: 'ayodhya', kind: 'mansion', x: 290, z: -304, yaw: 0, propertyId: 'prop_ayodhya_mansion' },
  { id: 'door_prop_lko_pent', name: 'Gomti Crest Penthouse', city: 'lucknow', kind: 'apartment', x: -1245, z: -313, yaw: 0, propertyId: 'prop_lucknow_penthouse' },
  { id: 'door_prop_lko_hav', name: 'Nawabi Heritage Haveli', city: 'lucknow', kind: 'mansion', x: -1655, z: -604, yaw: 0, propertyId: 'prop_lucknow_haveli' },
  { id: 'door_prop_amb_house', name: 'Akbarpur Loom House', city: 'ambedkarnagar', kind: 'house', x: 1360, z: 106, yaw: 0, propertyId: 'prop_ambedkar_house' },
  { id: 'door_prop_sul_villa', name: 'Gomti Bend River Villa', city: 'sultanpur', kind: 'house', x: -290, z: 1215, yaw: 0, propertyId: 'prop_sultanpur_villa' },
  { id: 'door_prop_ame_farm', name: 'Rajgarh Manor Farmhouse', city: 'amethi', kind: 'house', x: -1270, z: 1353, yaw: 0, propertyId: 'prop_amethi_farmhouse' },
];

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 'raghav',
    name: 'Raghav Singh',
    bio: 'Ambitious Ayodhya street strategist rising through Purvanchal’s syndicate and racing circles.',
    originCity: 'Ayodhya',
    skinTone: '#C88D67',
    defaultHair: 'pompadour',
    hairColor: '#1B1817',
    beardStyle: 'stubble',
    buildScale: { shoulder: 1.04, chest: 1.02, height: 1.0 },
  },
  {
    id: 'aarav',
    name: 'Aarav Verma',
    bio: 'Former Gomti expressway tuner with unmatched instincts behind the wheel of sports coupes.',
    originCity: 'Lucknow',
    skinTone: '#D8A27C',
    defaultHair: 'fade',
    hairColor: '#231C18',
    beardStyle: 'clean',
    buildScale: { shoulder: 0.98, chest: 0.98, height: 0.99 },
  },
  {
    id: 'kabir',
    name: 'Kabir Khan',
    bio: 'Heavy-freight operator and enforcer who knows every backroad from Sultanpur to Ambedkar Nagar.',
    originCity: 'Sultanpur',
    skinTone: '#B57B56',
    defaultHair: 'sidepart',
    hairColor: '#171514',
    beardStyle: 'beard',
    buildScale: { shoulder: 1.08, chest: 1.06, height: 1.02 },
  },
];

export const CLOTHING_CATALOG: ClothingItem[] = [
  // Tops: Shirts, T-Shirts, Jackets
  {
    id: 'top_white_shirt',
    name: 'Awadh Crisp Linen Shirt',
    category: 'top',
    price: 0,
    primaryColor: '#EAE6DF',
    secondaryColor: '#C9C2B6',
    styleTag: 'Shirt',
    topStyle: 'shirt',
  },
  {
    id: 'top_black_tee',
    name: 'Obsidian Crew T-Shirt',
    category: 'top',
    price: 450,
    primaryColor: '#1E222B',
    secondaryColor: '#2E3442',
    styleTag: 'T-Shirt',
    topStyle: 'tshirt',
  },
  {
    id: 'top_saffron_polo',
    name: 'Saffron Crest Polo T-Shirt',
    category: 'top',
    price: 650,
    primaryColor: '#D97706',
    secondaryColor: '#F59E0B',
    styleTag: 'T-Shirt',
    topStyle: 'tshirt',
  },
  {
    id: 'top_leather_jacket',
    name: 'Midnight Leather Bomber',
    category: 'top',
    price: 2200,
    primaryColor: '#18181B',
    secondaryColor: '#A16207',
    styleTag: 'Jacket',
    topStyle: 'jacket',
  },
  {
    id: 'top_crimson_track',
    name: 'Hazratganj Track Jacket',
    category: 'top',
    price: 1650,
    primaryColor: '#991B1B',
    secondaryColor: '#F8FAFC',
    styleTag: 'Jacket',
    topStyle: 'track_jacket',
  },
  {
    id: 'top_royal_kurta_jacket',
    name: 'Nawab Bandhgala Jacket',
    category: 'top',
    price: 2800,
    primaryColor: '#1E3A5F',
    secondaryColor: '#D4AF37',
    styleTag: 'Jacket',
    topStyle: 'kurta_jacket',
  },
  {
    id: 'top_saffron_kurta',
    name: 'Ayodhya Silk Festive Kurta',
    category: 'top',
    price: 1450,
    primaryColor: '#EA580C',
    secondaryColor: '#FDE68A',
    styleTag: 'Traditional',
    topStyle: 'kurta_traditional',
  },
  {
    id: 'top_ivory_kurta',
    name: 'Awadh Ivory Chikankari Kurta',
    category: 'top',
    price: 1750,
    primaryColor: '#F5F0E6',
    secondaryColor: '#C59B27',
    styleTag: 'Traditional',
    topStyle: 'kurta_traditional',
  },
  {
    id: 'top_gold_sherwani',
    name: 'Royal Gold Velvet Sherwani',
    category: 'top',
    price: 4200,
    primaryColor: '#7F1D1D',
    secondaryColor: '#F59E0B',
    styleTag: 'Traditional',
    topStyle: 'sherwani',
  },
  {
    id: 'top_emerald_shirt',
    name: 'Gomti Emerald Casual Shirt',
    category: 'top',
    price: 850,
    primaryColor: '#065F46',
    secondaryColor: '#D1FAE5',
    styleTag: 'Shirt',
    topStyle: 'shirt',
  },

  // Bottoms: Jeans, Trousers & Traditional
  {
    id: 'bot_indigo_jeans',
    name: 'Indigo Slim Denim Jeans',
    category: 'bottom',
    price: 0,
    primaryColor: '#243B55',
    secondaryColor: '#1B2D42',
    styleTag: 'Jeans',
    bottomStyle: 'jeans',
  },
  {
    id: 'bot_charcoal_trousers',
    name: 'Charcoal Tailored Trousers',
    category: 'bottom',
    price: 900,
    primaryColor: '#272B33',
    secondaryColor: '#1A1D24',
    styleTag: 'Trousers',
    bottomStyle: 'trousers',
  },
  {
    id: 'bot_khaki_cargo',
    name: 'Sandstone Cargo Trousers',
    category: 'bottom',
    price: 1100,
    primaryColor: '#786B55',
    secondaryColor: '#5C5241',
    styleTag: 'Trousers',
    bottomStyle: 'cargo',
  },
  {
    id: 'bot_black_jeans',
    name: 'Onyx Biker Jeans',
    category: 'bottom',
    price: 1250,
    primaryColor: '#16181D',
    secondaryColor: '#252830',
    styleTag: 'Jeans',
    bottomStyle: 'jeans',
  },
  {
    id: 'bot_ivory_pajama',
    name: 'Silk Churidar Pajama',
    category: 'bottom',
    price: 850,
    primaryColor: '#F3EFE6',
    secondaryColor: '#D4AF37',
    styleTag: 'Traditional',
    bottomStyle: 'dhoti_pajama',
  },
  {
    id: 'bot_saffron_dhoti',
    name: 'Awadh Traditional Dhoti',
    category: 'bottom',
    price: 950,
    primaryColor: '#FEF3C7',
    secondaryColor: '#D97706',
    styleTag: 'Traditional',
    bottomStyle: 'dhoti_pajama',
  },

  // Shoes
  {
    id: 'shoe_white_sneakers',
    name: 'Clean Court Sneakers',
    category: 'shoes',
    price: 0,
    primaryColor: '#E5E7EB',
    secondaryColor: '#1F2937',
    styleTag: 'Sneakers',
    shoesStyle: 'sneakers',
  },
  {
    id: 'shoe_tan_boots',
    name: 'Tan Leather Chelsea Boots',
    category: 'shoes',
    price: 1300,
    primaryColor: '#6E4226',
    secondaryColor: '#261810',
    styleTag: 'Boots',
    shoesStyle: 'boots',
  },
  {
    id: 'shoe_onyx_trainers',
    name: 'Stealth Street Trainers',
    category: 'shoes',
    price: 1100,
    primaryColor: '#1F232B',
    secondaryColor: '#F59E0B',
    styleTag: 'Trainers',
    shoesStyle: 'trainers',
  },
  {
    id: 'shoe_espresso_loafers',
    name: 'Nawab Velvet Loafers',
    category: 'shoes',
    price: 1500,
    primaryColor: '#3B2318',
    secondaryColor: '#C59B27',
    styleTag: 'Loafers',
    shoesStyle: 'loafers',
  },
  {
    id: 'shoe_gold_mojari',
    name: 'Royal Embroidered Mojari',
    category: 'shoes',
    price: 1600,
    primaryColor: '#B45309',
    secondaryColor: '#FDE047',
    styleTag: 'Traditional',
    shoesStyle: 'mojari',
  },

  // Sunglasses
  {
    id: 'sunglass_none',
    name: 'No Eyewear',
    category: 'sunglasses',
    price: 0,
    primaryColor: '#94A3B8',
    styleTag: 'None',
    sunglassesStyle: 'none',
  },
  {
    id: 'sunglass_aviator',
    name: 'Gold Frame Aviators',
    category: 'sunglasses',
    price: 750,
    primaryColor: '#D4AF37',
    secondaryColor: '#111827',
    styleTag: 'Aviator',
    sunglassesStyle: 'aviator',
  },
  {
    id: 'sunglass_wayfarer',
    name: 'Obsidian Wayfarers',
    category: 'sunglasses',
    price: 600,
    primaryColor: '#111318',
    secondaryColor: '#0F172A',
    styleTag: 'Wayfarer',
    sunglassesStyle: 'wayfarer',
  },
  {
    id: 'sunglass_amber',
    name: 'Saffron Tint Racing Shades',
    category: 'sunglasses',
    price: 950,
    primaryColor: '#1F2937',
    secondaryColor: '#B45309',
    styleTag: 'Sport',
    sunglassesStyle: 'sport',
  },

  // Watches
  {
    id: 'watch_none',
    name: 'No Watch',
    category: 'watch',
    price: 0,
    primaryColor: '#94A3B8',
    styleTag: 'None',
    watchStyle: 'none',
  },
  {
    id: 'watch_steel',
    name: 'Brushed Steel Chronograph',
    category: 'watch',
    price: 1200,
    primaryColor: '#CBD5E1',
    secondaryColor: '#0F172A',
    styleTag: 'Chrono',
    watchStyle: 'steel',
  },
  {
    id: 'watch_gold',
    name: 'Sovereign Gold Dress Watch',
    category: 'watch',
    price: 3200,
    primaryColor: '#EAB308',
    secondaryColor: '#1E293B',
    styleTag: 'Gold',
    watchStyle: 'gold',
  },
  {
    id: 'watch_digital',
    name: 'Tactical Matte Digital',
    category: 'watch',
    price: 850,
    primaryColor: '#1F2937',
    secondaryColor: '#F59E0B',
    styleTag: 'Sport',
    watchStyle: 'digital',
  },

  // Hats & Headwear
  {
    id: 'hat_none',
    name: 'No Hat',
    category: 'hat',
    price: 0,
    primaryColor: '#94A3B8',
    styleTag: 'None',
    hatStyle: 'none',
  },
  {
    id: 'hat_cap',
    name: 'Ayodhya Royals Cap',
    category: 'hat',
    price: 500,
    primaryColor: '#1E293B',
    secondaryColor: '#F59E0B',
    styleTag: 'Cap',
    hatStyle: 'cap',
  },
  {
    id: 'hat_fedora',
    name: 'Charcoal Wool Fedora',
    category: 'hat',
    price: 1400,
    primaryColor: '#27272A',
    secondaryColor: '#92400E',
    styleTag: 'Fedora',
    hatStyle: 'fedora',
  },
  {
    id: 'hat_flatcap',
    name: 'Heritage Tweed Flat Cap',
    category: 'hat',
    price: 950,
    primaryColor: '#4B3D30',
    secondaryColor: '#2B221B',
    styleTag: 'Flat Cap',
    hatStyle: 'flatcap',
  },
  {
    id: 'hat_saffron_pagdi',
    name: 'Saffron Royal Safa Pagdi',
    category: 'hat',
    price: 1850,
    primaryColor: '#EA580C',
    secondaryColor: '#FACC15',
    styleTag: 'Traditional',
    hatStyle: 'pagdi',
  },
];

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  sports: {
    type: 'sports',
    name: 'Vajra GT Coupe',
    subtitle: 'Twin-Turbo Street Coupe · High Acceleration',
    price: 0,
    maxSpeed: 56, // ~201 km/h
    acceleration: 28,
    braking: 42,
    turnSpeed: 2.35,
    length: 4.5,
    width: 1.95,
    height: 1.28,
    defaultColor: '#DC2626',
  },
  suv: {
    type: 'suv',
    name: 'Sherpa 4x4',
    subtitle: 'All-Terrain Armored SUV · Off-Road Ready',
    price: 0,
    maxSpeed: 43, // ~155 km/h
    acceleration: 20,
    braking: 34,
    turnSpeed: 2.0,
    length: 4.9,
    width: 2.08,
    height: 1.85,
    defaultColor: '#1E293B',
  },
  luxury: {
    type: 'luxury',
    name: 'Nawab Royale',
    subtitle: 'Executive V8 Limousine Sedan',
    price: 0,
    maxSpeed: 49, // ~176 km/h
    acceleration: 22,
    braking: 36,
    turnSpeed: 2.05,
    length: 5.15,
    width: 1.98,
    height: 1.46,
    defaultColor: '#F8FAFC',
  },
  motorcycle: {
    type: 'motorcycle',
    name: 'Tejas 350R',
    subtitle: 'Agile Street Cruiser · Lean Handling',
    price: 0,
    maxSpeed: 52, // ~187 km/h
    acceleration: 31,
    braking: 38,
    turnSpeed: 2.85,
    length: 2.2,
    width: 0.8,
    height: 1.15,
    defaultColor: '#F59E0B',
  },
  bus: {
    type: 'bus',
    name: 'Awadh Express Bus',
    subtitle: 'Intercity Transit Coach',
    price: 0,
    maxSpeed: 31, // ~112 km/h
    acceleration: 11,
    braking: 24,
    turnSpeed: 1.35,
    length: 9.6,
    width: 2.55,
    height: 3.1,
    defaultColor: '#0284C7',
  },
  truck: {
    type: 'truck',
    name: 'Purvanchal Hauler',
    subtitle: 'Heavy Logistics Cargo Truck',
    price: 0,
    maxSpeed: 33, // ~119 km/h
    acceleration: 12,
    braking: 24,
    turnSpeed: 1.4,
    length: 8.2,
    width: 2.5,
    height: 3.25,
    defaultColor: '#B45309',
  },
};

export const VEHICLE_PAINTS = [
  { name: 'Crimson Flame', hex: '#DC2626' },
  { name: 'Obsidian Matte', hex: '#14171F' },
  { name: 'Saffron Gold', hex: '#D97706' },
  { name: 'Pearl Ivory', hex: '#F1F5F9' },
  { name: 'Royal Sapphire', hex: '#1D4ED8' },
  { name: 'Emerald Jade', hex: '#047857' },
  { name: 'Gunmetal Steel', hex: '#475569' },
  { name: 'Nawab Maroon', hex: '#7F1D1D' },
];

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'm_ayodhya_patrol',
    title: 'Ayodhya Dawn Circuit',
    city: 'ayodhya',
    category: 'exploration',
    description:
      'Explore the heart of Ayodhya from Hanuman Garhi Bazaar to the Ram Mandir Gate and down to the sacred Saryu Ghats.',
    rewardCash: 1800,
    rewardRespect: 120,
    steps: [
      { label: 'Visit Hanuman Garhi Bazaar', x: -120, z: -100, radius: 18 },
      { label: 'Reach Shri Ram Mandir Main Torana', x: 0, z: -360, radius: 22 },
      { label: 'Walk down to Saryu Ghat Steps', x: -140, z: -640, radius: 22 },
    ],
  },
  {
    id: 'm_saryu_sprint',
    title: 'Saryu Expressway Sprint',
    city: 'ayodhya',
    category: 'racing',
    description:
      'Push your Vajra GT Coupe across the Saryu–Ambedkar corridor in a high-speed checkpoint sprint.',
    rewardCash: 3500,
    rewardRespect: 250,
    timeLimitSec: 120,
    suggestedModelId: 'vajra_gt',
    steps: [
      { label: 'Line up at East NH-27 Gate', x: 260, z: -250, radius: 24 },
      { label: 'Blast past Village Junction', x: 720, z: -250, radius: 28 },
      { label: 'Cross Akbarpur West Gate', x: 1180, z: -250, radius: 28 },
      { label: 'Finish at Akbarpur Textile Chowk', x: 1450, z: -150, radius: 26 },
    ],
  },
  {
    id: 'm_lucknow_courier',
    title: 'Lucknow Spice & Silk Run',
    city: 'lucknow',
    category: 'delivery',
    description:
      'Pick up an urgent merchant consignment near Ayodhya Junction and deliver it cleanly to Hazratganj Arcade in Lucknow.',
    rewardCash: 4200,
    rewardRespect: 300,
    timeLimitSec: 150,
    suggestedModelId: 'sherpa_4x4',
    steps: [
      { label: 'Collect Crates at Ayodhya Dham Station', x: 260, z: -150, radius: 20 },
      { label: 'Cross Gomti Approach at West NH-27', x: -720, z: -250, radius: 28 },
      { label: 'Deliver at Hazratganj Arcade, Lucknow', x: -1310, z: -210, radius: 24 },
    ],
  },
  {
    id: 'm_lucknow_flyover_drift',
    title: 'Gomti Flyover Slalom',
    city: 'lucknow',
    category: 'driving',
    description:
      'Master elevated ramps and tight urban turns across Lucknow’s Gomti Nagar Flyover and Charbagh Boulevard.',
    rewardCash: 3000,
    rewardRespect: 220,
    timeLimitSec: 95,
    suggestedModelId: 'vajra_gt',
    steps: [
      { label: 'Hit the Lucknow Flyover East Ramp', x: -1160, z: -250, radius: 24 },
      { label: 'Clear Flyover Crest', x: -1440, z: -250, radius: 22 },
      { label: 'Loop past Rumi Darwaza Arch', x: -1450, z: -560, radius: 24 },
      { label: 'Stop at Charbagh Terminal', x: -1620, z: -310, radius: 24 },
    ],
  },
  {
    id: 'm_sultanpur_treasure',
    title: 'Sultanpur Brass Relics',
    city: 'sultanpur',
    category: 'treasure',
    description:
      'Track down four antique Awadhi brass artifacts hidden near Sultanpur’s Clock Tower, Gomti Bridge, and Rail Yard.',
    rewardCash: 2800,
    rewardRespect: 200,
    steps: [
      { label: 'Search Gomti South Bank', x: 40, z: 920, radius: 16 },
      { label: 'Inspect Clock Tower Plaza', x: 25, z: 1230, radius: 16 },
      { label: 'Check Sultanpur Junction Platform', x: 240, z: 1140, radius: 16 },
      { label: 'Recover Relic at South Park', x: -170, z: 1410, radius: 16 },
    ],
  },
  {
    id: 'm_amethi_harvest',
    title: 'Amethi Harvest Express',
    city: 'amethi',
    category: 'time_challenge',
    description:
      'Haul grain cargo from Amethi Rajgarh Mandi along the southern highway to Sultanpur Clock Chowk before sunset.',
    rewardCash: 3800,
    rewardRespect: 260,
    timeLimitSec: 130,
    suggestedModelId: 'veh_127',
    steps: [
      { label: 'Load Grain at Rajgarh Mandi, Amethi', x: -1350, z: 1200, radius: 24 },
      { label: 'Pass Mid-South Village Checkpoint', x: -720, z: 1250, radius: 28 },
      { label: 'Unload at Sultanpur Central Chowk', x: 0, z: 1250, radius: 26 },
    ],
  },
  {
    id: 'm_raghav_syndicate_story',
    title: 'Syndicate Deal: Five-City Pact',
    city: 'ambedkarnagar',
    category: 'story',
    description:
      'Raghav meets an informant at Saryu Customs Garage, drives across the Purvanchal Flyover, and seals the trade pact in Ambedkar Nagar.',
    rewardCash: 5500,
    rewardRespect: 450,
    suggestedModelId: 'nawab_royale',
    steps: [
      { label: 'Meet Informant at Saryu Customs Garage', x: 150, z: 45, radius: 18 },
      { label: 'Cross Purvanchal Interchange Flyover', x: 0, z: 240, radius: 24 },
      { label: 'Meet Eastern Broker at Gosainganj', x: 720, z: 350, radius: 24 },
      { label: 'Conclude Pact at Tanda Auto Works', x: 1320, z: 20, radius: 24 },
    ],
  },
  {
    id: 'm_ambedkar_activity',
    title: 'Akbarpur Street Hustle',
    city: 'ambedkarnagar',
    category: 'activity',
    description:
      'Test your stamina on foot across Ambedkar Nagar’s textile bazaars, rail yard, and riverside avenue.',
    rewardCash: 2200,
    rewardRespect: 180,
    steps: [
      { label: 'Check Loom & Loom Outfitters', x: 1580, z: 40, radius: 18, requireOnFoot: true },
      { label: 'Inspect Akbarpur Station Yard', x: 1600, z: -290, radius: 18, requireOnFoot: true },
      { label: 'Reach Saryu East Bridge Ramp', x: 1450, z: -560, radius: 20 },
    ],
  },
  {
    id: 'm_ayodhya_medivac',
    title: '108 Golden Hour Rescue',
    city: 'ayodhya',
    category: 'emergency',
    description:
      'Pilot an Ambulance from Ayodhya District Hospital to the Purvanchal Flyover junction and rush back to Emergency Care.',
    rewardCash: 3400,
    rewardRespect: 280,
    timeLimitSec: 110,
    suggestedModelId: 'ayodhya_ambulance',
    steps: [
      { label: 'Depart Ayodhya District Hospital', x: -140, z: -310, radius: 22 },
      { label: 'Reach Purvanchal Flyover Pickup', x: 0, z: 240, radius: 26 },
      { label: 'Return Patient to Ayodhya Hospital Bay', x: -140, z: -310, radius: 24 },
    ],
  },
  {
    id: 'm_fire_brigade_run',
    title: 'Agni-Rakshak Rapid Response',
    city: 'lucknow',
    category: 'emergency',
    description:
      'Drive the Agni-Rakshak Fire Engine across Lucknow sectors to contain an industrial smoke alert near Janeshwar Park.',
    rewardCash: 3900,
    rewardRespect: 310,
    timeLimitSec: 115,
    suggestedModelId: 'agni_rakshak_fire',
    steps: [
      { label: 'Respond from Lucknow Fire Station', x: -1580, z: -180, radius: 22 },
      { label: 'Inspect Eco Park North Perimeter', x: -1580, z: -70, radius: 24 },
      { label: 'Report to Hazratganj Station', x: -1310, z: -320, radius: 24 },
    ],
  },
  {
    id: 'm_five_city_tour',
    title: 'Grand Purvanchal Highway Rally',
    city: 'ayodhya',
    category: 'racing',
    description:
      'The ultimate five-city endurance drive connecting Ayodhya, Lucknow, Amethi, Sultanpur, and Ambedkar Nagar.',
    rewardCash: 12000,
    rewardRespect: 800,
    suggestedModelId: 'garuda_v10',
    steps: [
      { label: 'Start at Shri Ram Mandir Gate, Ayodhya', x: 0, z: -350, radius: 26 },
      { label: 'Pass Rumi Darwaza, Lucknow', x: -1450, z: -560, radius: 32 },
      { label: 'Check Rajgarh Mandi, Amethi', x: -1350, z: 1200, radius: 32 },
      { label: 'Pass Sultanpur Clock Tower', x: 0, z: 1250, radius: 32 },
      { label: 'Finish at Akbarpur Chowk, Ambedkar Nagar', x: 1450, z: -140, radius: 32 },
    ],
  },
  {
    id: 'm_social_meetup',
    title: 'Brothers of Avadh Cruise',
    city: 'ayodhya',
    category: 'social',
    description:
      'Visit Avadh Threads Boutique, pick up your ride at Saryu Residency, and cruise down to Ram Ki Paidi Ghats.',
    rewardCash: 2500,
    rewardRespect: 220,
    suggestedModelId: 'nawab_royale',
    steps: [
      { label: 'Stop by Avadh Threads Boutique', x: -140, z: -102, radius: 18 },
      { label: 'Check Saryu Residency Entrance', x: -290, z: -140, radius: 22 },
      { label: 'Arrive at Saryu Ram Ki Paidi', x: -140, z: -640, radius: 24 },
    ],
  },
];

/**
 * Computes exact ground/road/bridge/flyover height at world (x, z).
 * Ensures player, vehicles, traffic, and camera ride smoothly up ramps and over rivers.
 */
export function getGroundHeight(x: number, z: number): number {
  let maxBridgeY = 0;

  for (const b of FLYOVERS_AND_BRIDGES) {
    const dx = b.x2 - b.x1;
    const dz = b.z2 - b.z1;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 1) continue;
    const len = Math.sqrt(lenSq);
    const ux = dx / len;
    const uz = dz / len;

    const relX = x - b.x1;
    const relZ = z - b.z1;
    const along = relX * ux + relZ * uz;
    const perp = Math.abs(relX * -uz + relZ * ux);

    if (along >= 0 && along <= len && perp <= b.width * 0.52) {
      const t = along / len;
      const rf = b.rampFraction;
      let h = b.peakHeight;
      if (t < rf) {
        const s = t / rf;
        h = b.peakHeight * (s * s * (3 - 2 * s));
      } else if (t > 1 - rf) {
        const s = (1 - t) / rf;
        h = b.peakHeight * (s * s * (3 - 2 * s));
      }
      if (h > maxBridgeY) maxBridgeY = h;
    }
  }

  if (maxBridgeY > 0.05) return maxBridgeY;

  // Riverbeds dip below water surface (y = -0.5)
  for (const r of RIVERS) {
    const dist = Math.abs(z - r.zCenter);
    if (dist < r.halfWidth) {
      const edge = 1 - dist / r.halfWidth;
      return -2.4 * Math.min(1, edge * 2.5);
    }
  }

  // Gentle outer countryside terrain hills outside city zones
  let inCity = false;
  for (const c of CITIES) {
    const d = Math.hypot(x - c.centerX, z - c.centerZ);
    if (d < c.radius + 90) {
      inCity = true;
      break;
    }
  }
  if (inCity) return 0;

  // Keep highways flat
  for (const road of ROAD_SEGMENTS) {
    const dx = road.x2 - road.x1;
    const dz = road.z2 - road.z1;
    const l2 = dx * dx + dz * dz;
    if (l2 < 1) continue;
    const t = Math.max(0, Math.min(1, ((x - road.x1) * dx + (z - road.z1) * dz) / l2));
    const px = road.x1 + t * dx;
    const pz = road.z1 + t * dz;
    if (Math.hypot(x - px, z - pz) < road.width * 0.8) {
      return 0;
    }
  }

  // Subtle rolling hills in deep rural countryside
  const edgeFactor = Math.max(
    0,
    (Math.max(Math.abs(x), Math.abs(z)) - 1750) / 700
  );
  const hill =
    (Math.sin(x * 0.004) * Math.cos(z * 0.004) * 3.5 +
      Math.sin((x + z) * 0.009) * 1.2) *
    Math.min(1.5, 0.25 + edgeFactor * 2.5);
  return Math.max(0, hill);
}

export function getCityAtPosition(x: number, z: number): {
  city: CityInfo | null;
  district: string;
} {
  for (const city of CITIES) {
    const dist = Math.hypot(x - city.centerX, z - city.centerZ);
    if (dist <= city.radius) {
      if (city.id === 'ayodhya') {
        if (z < -340) return { city, district: 'Ram Janmabhoomi Sector' };
        if (z < -120) return { city, district: 'Hanuman Garhi Bazaar' };
        return { city, district: 'Ayodhya Central' };
      }
      if (city.id === 'lucknow') {
        if (z < -420) return { city, district: 'Old Chowk & Rumi Darwaza' };
        return { city, district: 'Hazratganj & Gomti Nagar' };
      }
      if (city.id === 'ambedkarnagar') {
        return { city, district: 'Akbarpur Market Sector' };
      }
      if (city.id === 'sultanpur') {
        return { city, district: 'Sultanpur Clock Chowk' };
      }
      if (city.id === 'amethi') {
        return { city, district: 'Rajgarh Mandi District' };
      }
    }
  }

  for (const r of RIVERS) {
    if (Math.abs(z - r.zCenter) < r.halfWidth + 45) {
      return { city: null, district: `${r.name} Crossing` };
    }
  }

  return { city: null, district: 'Purvanchal Countryside & Highway' };
}
