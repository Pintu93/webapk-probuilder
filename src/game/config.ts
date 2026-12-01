import type { BiomeId, HeroId, SkinId, VehicleId } from '../lib/firestoreStore.ts';

export const WORLD_SIZE = 1280;
export const HALF_WORLD = WORLD_SIZE / 2;

export interface LandmarkDef {
  name: string;
  x: number;
  z: number;
  loreTag: string;
}

export const LANDMARKS: LandmarkDef[] = [
  { name: 'CLOCK TOWER', x: 0, z: 0, loreTag: 'Central sandstone belfry and grand stone citadel' },
  { name: 'PEAK MANOR', x: 0, z: -290, loreTag: 'High-altitude Mediterranean estate and hedge maze' },
  { name: 'FACTORY', x: -300, z: 0, loreTag: 'Industrial concrete foundry, quad fuel silos & cranes' },
  { name: 'POWER PLANT', x: 295, z: -285, loreTag: 'Colossal twin hyperbolic cooling towers & turbines' },
  { name: 'RIM NAM VILLAGE', x: 290, z: 290, loreTag: 'Turquoise stilt harbor, timber piers & palm shore' },
];

export interface HeroConfig {
  id: HeroId;
  name: string;
  tag: string;
  perk: string;
  color: string;
}

export const HEROES: HeroConfig[] = [
  { id: 'cyber_frost', name: 'CYBER FROST', tag: 'MYTHIC', perk: '+10% Sprint Velocity', color: '#38bdf8' },
  { id: 'royal_dj', name: 'ROYAL DJ', tag: 'LEGENDARY', perk: 'Passive HP Regeneration', color: '#f59e0b' },
  { id: 'blue_phantom', name: 'BLUE PHANTOM', tag: 'CYBER', perk: '-12% Incoming Bullet Damage', color: '#22d3ee' },
  { id: 'crimson_ember', name: 'CRIMSON EMBER', tag: 'FIRE', perk: '+12% Weapon Reload Speed', color: '#f43f5e' },
  { id: 'vanguard_recon', name: 'VANGUARD RECON', tag: 'TACTICAL', perk: 'Classic Tropical Commando', color: '#84cc16' },
  { id: 'aero_bot', name: 'AERO BOT', tag: 'ANDROID', perk: 'Precision Stabilizer & Cyber Optics', color: '#38bdf8' },
  { id: 'alien_nova', name: 'ZORAX ALIEN', tag: 'COSMIC', perk: 'Low-Gravity Jump & Plasma Core', color: '#34d399' },
  { id: 'crimson_titan', name: 'CRIMSON TITAN', tag: 'MECH', perk: '+25 Heavy Exo-Armor Plating', color: '#ef4444' },
  { id: 'maya_mechanic', name: 'MAYA MECHANIC', tag: 'ENGINEER', perk: '+20% Vehicle Repair & Loot Speed', color: '#facc15' },
  { id: 'sakura_rose', name: 'SAKURA ROSE', tag: 'ROYAL', perk: 'Fast Medkit Recovery', color: '#f472b6' },
  { id: 'blossom_valkyrie', name: 'BLOSSOM VALKYRIE', tag: 'MYTHIC', perk: 'Frost Rifle Mastery & Agility', color: '#e879f9' },
  { id: 'ribbon_nova', name: 'RIBBON NOVA', tag: 'STAR', perk: 'Quick ADS & Flank Mobility', color: '#60a5fa' },
];

export type VehicleMobility = 'land' | 'air' | 'magic_air' | 'water';

export interface VehicleConfig {
  id: VehicleId;
  name: string;
  type: string;
  mobility: VehicleMobility;
  maxSpeed: number;
  accel: number;
  turn: number;
  armor: number;
  special: string;
  color: string;
}

export const VEHICLES: VehicleConfig[] = [
  { id: 'harvester', name: 'HARVESTER KING', type: 'COMBINE', mobility: 'land', maxSpeed: 28, accel: 17, turn: 1.55, armor: 100, special: 'SPINNING CUTTER REEL & KHET HARVEST', color: '#84cc16' },
  { id: 'backhoe', name: 'TITAN 3CX BACKHOE', type: 'JCB LOADER', mobility: 'land', maxSpeed: 29, accel: 18, turn: 1.85, armor: 95, special: '[SPACE] LIFT FRONT SCOOP', color: '#facc15' },
  { id: 'tractor', name: 'CAPTAIN 280 DX', type: 'TRACTOR', mobility: 'land', maxSpeed: 32, accel: 20, turn: 2.05, armor: 88, special: 'HIGH-TORQUE KHET FARMER', color: '#eab308' },
  { id: 'dumper', name: 'BLAZO X TIPPER', type: 'HEAVY DUMPER', mobility: 'land', maxSpeed: 31, accel: 17, turn: 1.55, armor: 98, special: '[SPACE] LIFT DUMP BED', color: '#f59e0b' },
  { id: 'bus', name: 'CG EXPRESS BUS', type: 'BATTLE BUS', mobility: 'land', maxSpeed: 38, accel: 19, turn: 1.45, armor: 100, special: '[SPACE] TURBO HORN SURGE', color: '#3b82f6' },
  { id: 'train', name: 'CG STEAM EXPRESS', type: 'LOCOMOTIVE', mobility: 'land', maxSpeed: 36, accel: 15, turn: 1.25, armor: 100, special: '[SPACE] STEAM WHISTLE', color: '#dc2626' },
  { id: 'firetruck', name: 'TITAN RESCUE ENGINE', type: 'FIRE TRUCK', mobility: 'land', maxSpeed: 36, accel: 19, turn: 1.65, armor: 96, special: 'FLASHING SIREN BEACONS', color: '#ef4444' },
  { id: 'carbon_v12', name: 'OBSIDIAN CARBON V12', type: 'ROADSTER', mobility: 'land', maxSpeed: 58, accel: 36, turn: 2.35, armor: 72, special: '[SPACE] DRIFT BOOST', color: '#71717a' },
  { id: 'aero_p1', name: 'EMERALD AERO P1', type: 'SUPERCAR', mobility: 'land', maxSpeed: 62, accel: 38, turn: 2.45, armor: 70, special: '[SPACE] AERO DRIFT', color: '#4ade80' },
  { id: 'concept_gt', name: 'APEX CONCEPT GT', type: 'HYPERCAR', mobility: 'land', maxSpeed: 66, accel: 42, turn: 2.5, armor: 75, special: '[SPACE] HYPER DRIFT', color: '#cbd5e1' },
  { id: 'airplane', name: 'SKYHAWK JET', type: 'AIRPLANE', mobility: 'air', maxSpeed: 84, accel: 42, turn: 1.9, armor: 92, special: '[SPACE] ASCEND • [C] DESCEND', color: '#38bdf8' },
  { id: 'helicopter', name: 'APACHE STORM', type: 'HELICOPTER', mobility: 'air', maxSpeed: 56, accel: 30, turn: 2.35, armor: 94, special: '[SPACE] VTOL CLIMB • [C] HOVER DOWN', color: '#10b981' },
  { id: 'ufo_saucer', name: 'XENO UFO SAUCER', type: 'ALIEN UFO', mobility: 'magic_air', maxSpeed: 76, accel: 48, turn: 3.1, armor: 96, special: '[SPACE] ANTI-GRAV THRUST • TRACTOR BEAM', color: '#22d3ee' },
  { id: 'magic_broom', name: 'MAGIC JHADU', type: 'MYTHIC FLY', mobility: 'magic_air', maxSpeed: 64, accel: 40, turn: 2.8, armor: 78, special: '[SPACE] SOAR SKYWARD • STARLIGHT', color: '#f59e0b' },
  { id: 'magic_carpet', name: 'ROYAL MAGIC CARPET', type: 'MYTHIC FLY', mobility: 'magic_air', maxSpeed: 60, accel: 36, turn: 2.65, armor: 82, special: '[SPACE] LEVITATE • ARCANE GLIDE', color: '#ec4899' },
  { id: 'boat', name: 'OCEAN CRUISER', type: 'BOAT', mobility: 'water', maxSpeed: 48, accel: 28, turn: 2.2, armor: 86, special: 'SAMUNDAR & NADI HYDRO BOOST', color: '#06b6d4' },
];

export interface WeaponConfig {
  id: string;
  name: string;
  type: string;
  damage: number;
  fireRate: number;
  magSize: number;
  maxReserve: number;
  reloadTime: number;
  pellets: number;
  spread: number;
  range: number;
  recoil: number;
  auto: boolean;
}

export const WEAPONS: WeaponConfig[] = [
  { id: 'ak47', name: 'AK-47 DRAGON', type: 'ASSAULT RIFLE', damage: 34, fireRate: 0.115, magSize: 30, maxReserve: 180, reloadTime: 1.55, pellets: 1, spread: 0.014, range: 260, recoil: 0.024, auto: true },
  { id: 'awm', name: 'AWM TITAN', type: 'SNIPER RIFLE', damage: 115, fireRate: 0.95, magSize: 5, maxReserve: 35, reloadTime: 2.1, pellets: 1, spread: 0.002, range: 420, recoil: 0.065, auto: false },
  { id: 'm1887', name: 'M1887 BLAZE', type: 'SHOTGUN', damage: 22, fireRate: 0.65, magSize: 6, maxReserve: 48, reloadTime: 1.75, pellets: 7, spread: 0.055, range: 85, recoil: 0.055, auto: false },
];

export interface WeaponSkinConfig {
  id: SkinId;
  name: string;
  color: number;
  accent: number;
  emissive: number;
}

export const WEAPON_SKINS: WeaponSkinConfig[] = [
  { id: 'dragon_gold', name: 'DRAGON GOLD', color: 0x1a1e26, accent: 0xd99b26, emissive: 0x452208 },
  { id: 'matte', name: 'TACTICAL MATTE', color: 0x1e2229, accent: 0x475569, emissive: 0x000000 },
  { id: 'cyber_neon', name: 'CYBER NEON', color: 0x111827, accent: 0x06b6d4, emissive: 0x0e4d64 },
  { id: 'crimson_fury', name: 'CRIMSON FURY', color: 0x221216, accent: 0xdc2626, emissive: 0x5c1111 },
];

export interface BiomePreset {
  id: BiomeId;
  name: string;
  skyHex: number;
  fogHex: number;
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  grassHex: number;
  ridgeHex: number;
  shoreHex: number;
  oceanHex: number;
  fogDensity: number;
}

export const BIOMES: Record<BiomeId, BiomePreset> = {
  canyon_gold: {
    id: 'canyon_gold',
    name: 'Vice Sunset',
    skyHex: 0x6992b5,
    fogHex: 0xa4b5c4,
    sunHex: 0xffe9c7,
    sunIntensity: 1.38,
    hemiSkyHex: 0x8bb0d1,
    hemiGroundHex: 0x3b3124,
    hemiIntensity: 0.56,
    grassHex: 0x4d6336,
    ridgeHex: 0x735943,
    shoreHex: 0xc7b48f,
    oceanHex: 0x0d4057,
    fogDensity: 0.0013,
  },
  monsoon_lush: {
    id: 'monsoon_lush',
    name: 'Tropical Noon',
    skyHex: 0x5c89ad,
    fogHex: 0x8da6b8,
    sunHex: 0xfff2de,
    sunIntensity: 1.32,
    hemiSkyHex: 0x97bad6,
    hemiGroundHex: 0x283822,
    hemiIntensity: 0.58,
    grassHex: 0x3a592d,
    ridgeHex: 0x525649,
    shoreHex: 0xbba986,
    oceanHex: 0x0d3b4f,
    fogDensity: 0.00145,
  },
  ember_dusk: {
    id: 'ember_dusk',
    name: 'Golden Dusk',
    skyHex: 0xa8674b,
    fogHex: 0xad8e79,
    sunHex: 0xffac5e,
    sunIntensity: 1.28,
    hemiSkyHex: 0xd9a382,
    hemiGroundHex: 0x362218,
    hemiIntensity: 0.5,
    grassHex: 0x4e542e,
    ridgeHex: 0x6e422e,
    shoreHex: 0xb89369,
    oceanHex: 0x13384a,
    fogDensity: 0.0016,
  },
  night_ops: {
    id: 'night_ops',
    name: 'Miami Night',
    skyHex: 0x0a1220,
    fogHex: 0x0f1a2b,
    sunHex: 0x91b4e8,
    sunIntensity: 0.78,
    hemiSkyHex: 0x3d5c8a,
    hemiGroundHex: 0x131c29,
    hemiIntensity: 0.44,
    grassHex: 0x2a3f2c,
    ridgeHex: 0x353c48,
    shoreHex: 0x5a574d,
    oceanHex: 0x071a2b,
    fogDensity: 0.0018,
  },
};

export function getHeroConfig(id: HeroId): HeroConfig {
  return HEROES.find((h) => h.id === id) ?? HEROES[0];
}

export function getVehicleConfig(id: VehicleId): VehicleConfig {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}

export function getSkinConfig(id: SkinId): WeaponSkinConfig {
  return WEAPON_SKINS.find((s) => s.id === id) ?? WEAPON_SKINS[0];
}

export function getRankForLevel(lvl: number): string {
  if (lvl <= 0) return 'ROOKIE I';
  if (lvl === 1) return 'BRONZE I';
  if (lvl === 2) return 'BRONZE II';
  if (lvl === 3) return 'SILVER I';
  if (lvl === 4) return 'SILVER II';
  if (lvl === 5) return 'GOLD I';
  if (lvl <= 7) return 'PLATINUM';
  if (lvl <= 9) return 'DIAMOND';
  return 'HEROIC';
}

export function getXpForNextLevel(lvl: number): number {
  return 100 + lvl * 50;
}
