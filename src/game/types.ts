export type CityId =
  | 'ayodhya'
  | 'sultanpur'
  | 'lucknow'
  | 'amethi'
  | 'ambedkarnagar';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type SensitivityPreset = 'low' | 'medium' | 'high' | 'custom';
export type WeatherType = 'clear' | 'cloudy' | 'fog' | 'rain';
export type CameraViewMode = 'third_person' | 'first_person';
export type HairstyleId = 'fade' | 'pompadour' | 'sidepart' | 'buzz';
export type BeardStyle = 'clean' | 'stubble' | 'beard';

export type ClothingCategory =
  | 'top'
  | 'bottom'
  | 'shoes'
  | 'sunglasses'
  | 'watch'
  | 'hat';

export type TopStyle =
  | 'shirt'
  | 'tshirt'
  | 'jacket'
  | 'kurta_jacket'
  | 'track_jacket'
  | 'kurta_traditional'
  | 'sherwani';

export type BottomStyle = 'jeans' | 'trousers' | 'cargo' | 'dhoti_pajama';
export type ShoesStyle = 'sneakers' | 'boots' | 'trainers' | 'loafers' | 'mojari';
export type SunglassesStyle = 'none' | 'aviator' | 'wayfarer' | 'sport';
export type WatchStyle = 'none' | 'steel' | 'gold' | 'digital';
export type HatStyle = 'none' | 'cap' | 'fedora' | 'flatcap' | 'pagdi';

export interface ClothingItem {
  id: string;
  name: string;
  category: ClothingCategory;
  price: number;
  primaryColor: string;
  secondaryColor?: string;
  styleTag: string;
  topStyle?: TopStyle;
  bottomStyle?: BottomStyle;
  shoesStyle?: ShoesStyle;
  sunglassesStyle?: SunglassesStyle;
  watchStyle?: WatchStyle;
  hatStyle?: HatStyle;
}

export interface CharacterPreset {
  id: string;
  name: string;
  bio: string;
  originCity: string;
  skinTone: string;
  defaultHair: HairstyleId;
  hairColor: string;
  beardStyle: BeardStyle;
  buildScale: { shoulder: number; chest: number; height: number };
}

export interface PlayerAppearance {
  characterId: string;
  hairstyle: HairstyleId;
  hairColor: string;
  beardStyle: BeardStyle;
  skinTone: string;
  topId: string;
  bottomId: string;
  shoesId: string;
  sunglassesId: string;
  watchId: string;
  hatId: string;
}

export type VehicleType =
  | 'sports'
  | 'suv'
  | 'luxury'
  | 'motorcycle'
  | 'bus'
  | 'truck';

export type VehicleCategory =
  | 'Sports Cars'
  | 'Supercars'
  | 'Hypercars'
  | 'Luxury Cars'
  | 'Sedans'
  | 'SUVs'
  | 'Off-Road Vehicles'
  | 'Muscle Cars'
  | 'Classic Cars'
  | 'Racing Cars'
  | 'Electric Cars'
  | 'Motorcycles'
  | 'Superbikes'
  | 'Cruisers'
  | 'Adventure Bikes'
  | 'Dirt Bikes'
  | 'Scooters'
  | 'Buses'
  | 'Trucks'
  | 'Pickups'
  | 'Police Vehicles'
  | 'Ambulances'
  | 'Fire Engines';

export type VehicleBodyTemplate =
  | 'coupe'
  | 'supercar_wedge'
  | 'hyper_aero'
  | 'sedan'
  | 'luxury_limo'
  | 'suv'
  | 'offroad_4x4'
  | 'muscle'
  | 'classic_vintage'
  | 'race_gt'
  | 'ev_sleek'
  | 'sportbike'
  | 'superbike'
  | 'cruiser'
  | 'adv_bike'
  | 'dirtbike'
  | 'scooter'
  | 'bus_city'
  | 'truck_cargo'
  | 'pickup'
  | 'police_cruiser'
  | 'ambulance_van'
  | 'fire_engine';

export interface VehicleModelDef {
  id: string;
  name: string;
  category: VehicleCategory;
  baseType: VehicleType;
  bodyTemplate: VehicleBodyTemplate;
  price: number;
  maxSpeed: number; // m/s
  acceleration: number;
  braking: number;
  turnSpeed: number;
  suspensionStiffness: number; // 0.6 .. 1.6
  tireGrip: number; // 0.6 .. 1.5
  length: number;
  width: number;
  height: number;
  defaultColor: string;
  accentColor: string;
  rimStyle: 'chrome' | 'matte_black' | 'gold';
  spoilerStyle: 'none' | 'lip' | 'gt_wing' | 'split_wing';
  roofFeature: 'none' | 'sunroof' | 'roof_rack' | 'lightbar' | 'beacon' | 'ac_pods';
  hoodStyle: 'clean' | 'vented' | 'blower' | 'stripe';
  exhaustStyle: 'single' | 'dual' | 'quad' | 'stacks';
  bumperStyle: 'street' | 'splitter' | 'bullbar' | 'winch';
  enginePitchHz: number;
  isEmergency?: 'police' | 'ambulance' | 'fire';
  description: string;
}

export interface VehicleSpec {
  type: VehicleType;
  name: string;
  subtitle: string;
  price: number;
  maxSpeed: number;
  acceleration: number;
  braking: number;
  turnSpeed: number;
  length: number;
  width: number;
  height: number;
  defaultColor: string;
}

export interface VehicleCustomization {
  selectedModelId: string;
  ownedModelIds: string[];
  paintColors: Record<string, string>;
  rimStyle: Record<string, 'chrome' | 'matte_black' | 'gold'>;
  engineLevel: Record<string, number>; // 1..3
  headlightTint: Record<string, 'warm' | 'xenon' | 'amber'>;
}

export type MissionCategory =
  | 'exploration'
  | 'racing'
  | 'time_challenge'
  | 'delivery'
  | 'story'
  | 'driving'
  | 'treasure'
  | 'activity'
  | 'emergency'
  | 'social'
  | 'property';

export interface MissionStep {
  label: string;
  x: number;
  z: number;
  radius: number;
  requireVehicle?: VehicleType;
  requireOnFoot?: boolean;
}

export interface MissionDefinition {
  id: string;
  title: string;
  city: CityId;
  category: MissionCategory;
  description: string;
  rewardCash: number;
  rewardRespect: number;
  timeLimitSec?: number;
  suggestedModelId?: string;
  steps: MissionStep[];
}

export interface SensitivitySettings {
  preset: SensitivityPreset;
  overall: number; // 1..100
  horizontal: number; // 1..100
  vertical: number; // 1..100
  characterTurn: number; // 1..100
  vehicleSteer: number; // 1..100
  cameraFollowSmoothness: number; // 1..100
}

export interface AudioMixSettings {
  master: number; // 0..100
  music: number; // 0..100
  effects: number; // 0..100
  environment: number; // 0..100
}

export interface GameSettings {
  graphics: GraphicsQuality;
  virtualJoystick: boolean;
  sensitivity: SensitivitySettings;
  audioMix: AudioMixSettings;
  timeOfDay: number; // 0 .. 24 hours
  autoCycleTime: boolean;
  weather: WeatherType;
  soundEnabled: boolean;
  cameraViewMode: CameraViewMode;
}

export type LandmarkCategory =
  | 'temple'
  | 'market'
  | 'station'
  | 'garage'
  | 'clothing'
  | 'petrol'
  | 'restaurant'
  | 'park'
  | 'heritage'
  | 'village'
  | 'hospital'
  | 'police'
  | 'fire'
  | 'showroom'
  | 'property';

export interface LandmarkPOI {
  id: string;
  name: string;
  city: CityId;
  category: LandmarkCategory;
  x: number;
  z: number;
  description: string;
  enterableType?: InteriorKind;
}

export type InteriorKind =
  | 'house'
  | 'apartment'
  | 'mansion'
  | 'hospital'
  | 'police_station'
  | 'fire_station'
  | 'showroom'
  | 'shop'
  | 'restaurant'
  | 'garage'
  | 'clothing_store';

export interface InteriorDoorDef {
  id: string;
  name: string;
  city: CityId;
  kind: InteriorKind;
  x: number;
  z: number;
  yaw: number;
  propertyId?: string;
}

export interface PropertyDecoration {
  wallColor: string;
  furnitureStyle: 'modern' | 'royal_awadhi' | 'minimal';
  lightPreset: 'warm' | 'bright' | 'chill';
}

export interface PropertyDef {
  id: string;
  name: string;
  city: CityId;
  kind: 'apartment' | 'house' | 'mansion';
  price: number;
  x: number;
  z: number;
  garageSlots: number;
  description: string;
}

export interface BusinessDef {
  id: string;
  name: string;
  city: CityId;
  price: number;
  incomePerCycle: number;
  description: string;
}

export interface BankTransaction {
  id: string;
  label: string;
  amount: number; // positive = credit, negative = debit
  timestamp: string;
}

export interface ContactProfile {
  id: string;
  name: string;
  phone: string;
  city: CityId;
  role: string;
  personality: string;
  avatarColor: string;
  shirtColor: string;
  friendship: number; // 0..100
  meetupX: number;
  meetupZ: number;
}

export interface PhoneMessage {
  id: string;
  contactId: string;
  sender: 'player' | 'npc';
  text: string;
  time: string;
}

export interface PhonePhoto {
  id: string;
  dataUrl: string;
  caption: string;
  city: string;
  takenAt: string;
}

export interface SocialPost {
  id: string;
  authorName: string;
  authorRole: string;
  city: string;
  caption: string;
  likes: number;
  likedByPlayer?: boolean;
  photoUrl?: string;
}

export interface PhoneNotification {
  id: string;
  title: string;
  body: string;
  time: string;
}

export type CheatCategory =
  | 'Vehicle Spawn'
  | 'Sports & Supercars'
  | 'Bikes & Superbikes'
  | 'Emergency & Heavy'
  | 'Character & Clothing'
  | 'Weather & Time'
  | 'Money & Status'
  | 'Map & Travel'
  | 'Vehicle Upgrades'
  | 'World & Companions'
  | 'Missions & Gameplay';

export interface CheatCodeDef {
  code: string; // '0001'..'0500'
  category: CheatCategory;
  title: string;
  description: string;
  actionType: string;
  payload?: string | number;
}

export interface CityInfo {
  id: CityId;
  name: string;
  tagline: string;
  centerX: number;
  centerZ: number;
  radius: number;
  accentColor: string;
}

export interface RoadSegment {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  lanes: number;
  kind: 'highway' | 'city' | 'village';
}

export interface FlyoverBridgeSpec {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  peakHeight: number;
  rampFraction: number;
  isBridgeOverWater?: boolean;
}

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

export interface GameHudState {
  ready: boolean;
  x: number;
  y: number;
  z: number;
  headingDeg: number;
  currentCityName: string;
  currentDistrict: string;
  health: number; // 0..100
  wantedLevel: number; // 0..5
  activeFireDistanceM: number | null;
  nearFireSpot: boolean;
  activeCompanionName: string | null;
  currentInterior: {
    id: string;
    name: string;
    kind: InteriorKind;
    propertyId?: string;
  } | null;
  nearbyDoor: InteriorDoorDef | null;
  inVehicle: boolean;
  vehicleModelId: string | null;
  vehicleType: VehicleType | null;
  vehicleName: string;
  vehicleHealth: number; // 0..100
  sirensOn: boolean;
  isEmergencyVehicle: boolean;
  speedKmh: number;
  headlightsOn: boolean;
  nearbyVehicleName: string | null;
  nearbyShopType:
    | 'clothing'
    | 'garage'
    | 'restaurant'
    | 'petrol'
    | 'showroom'
    | 'hospital'
    | 'police'
    | 'fire'
    | 'property'
    | null;
  nearbyShopName: string | null;
  isCrouching: boolean;
  isSprinting: boolean;
  stamina: number;
  fps: number;
  timeOfDay: number;
  weather: WeatherType;
  cameraViewMode: CameraViewMode;
  activeMission: {
    id: string;
    title: string;
    stepIndex: number;
    totalSteps: number;
    stepLabel: string;
    targetX: number;
    targetZ: number;
    distanceM: number;
    timeRemainingSec: number | null;
  } | null;
  missionBanner: {
    title: string;
    subtitle: string;
    type: 'success' | 'fail' | 'info';
  } | null;
  waypoint: { x: number; z: number; label: string } | null;
  nearbyTrafficDots: Array<{
    dx: number;
    dz: number;
    kind: 'car' | 'npc' | 'police' | 'ambulance' | 'fire' | 'companion';
  }>;
  ultraSupported: boolean;
}
