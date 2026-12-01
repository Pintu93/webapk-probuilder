export type WeaponCategory =
  | 'AR'
  | 'SMG'
  | 'SNIPER'
  | 'SHOTGUN'
  | 'DMR'
  | 'LMG'
  | 'PISTOL'
  | 'SPECIAL'
  | 'FARMING';

export type WeaponArchetype =
  | 'rifle'
  | 'smg'
  | 'sniper'
  | 'shotgun'
  | 'lmg'
  | 'pistol'
  | 'launcher'
  | 'sickle'
  | 'hoe'
  | 'spade'
  | 'pitchfork'
  | 'scythe';

export type ItemRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';

export interface ArsenalWeaponDef {
  id: string;
  name: string;
  category: WeaponCategory;
  archetype: WeaponArchetype;
  rarity: ItemRarity;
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
  melee?: boolean;
  farmingBonus?: boolean;
  primaryColor: number;
  accentColor: number;
}

export interface BagDef {
  id: string;
  name: string;
  level: 1 | 2 | 3;
  rarity: ItemRarity;
  capacityBonus: number; // extra ammo/loot reserve %
  primaryColor: number;
  accentColor: number;
  style: 'tactical' | 'jhola' | 'dragon' | 'jetpack';
}

export interface HelmetDef {
  id: string;
  name: string;
  level: 0 | 1 | 2 | 3;
  rarity: ItemRarity;
  headshotReduction: number; // 0..0.48
  primaryColor: number;
  accentColor: number;
  style: 'none' | 'cap' | 'combat' | 'spetsnaz' | 'samurai' | 'cyber' | 'pagdi' | 'pilot';
}

export interface ArmorDef {
  id: string;
  name: string;
  level: 0 | 1 | 2 | 3;
  rarity: ItemRarity;
  maxArmor: number; // 0..100 shield HP
  damageReduction: number; // 0..0.38
  primaryColor: number;
  accentColor: number;
  style: 'none' | 'light' | 'tactical' | 'heavy' | 'titan' | 'royal';
}

export interface GlooWallSkinDef {
  id: string;
  name: string;
  rarity: ItemRarity;
  hp: number;
  primaryColor: number;
  accentColor: number;
  emissiveColor: number;
}

export interface OutfitDef {
  id: string;
  name: string;
  rarity: ItemRarity;
  tag: string;
  torsoColor: number;
  sleeveColor: number;
  pantsColor: number;
  bootColor: number;
  trimColor: number;
}

export interface EmoteDef {
  id: string;
  name: string;
  rarity: ItemRarity;
  duration: number;
  description: string;
}

export interface PlayerWardrobe {
  weaponSlots: [string, string, string]; // Slot 1 Primary, Slot 2 Secondary, Slot 3 Special/Farming
  bagId: string;
  helmetId: string;
  armorId: string;
  glooSkinId: string;
  outfitId: string;
  equippedEmotes: string[];
}

// =============================================================================
// 104 UNIQUE WEAPONS & FARMING TOOLS ACROSS 9 CATEGORIES
// =============================================================================
interface RawWeaponSeed {
  id: string;
  name: string;
  dmg: number;
  rate: number;
  mag: number;
  res: number;
  rel: number;
  spr: number;
  rng: number;
  rec: number;
  col: number;
  acc: number;
  rar: ItemRarity;
  pel?: number;
  auto?: boolean;
  arch?: WeaponArchetype;
  melee?: boolean;
  farm?: boolean;
}

function buildCategory(
  category: WeaponCategory,
  defaultArch: WeaponArchetype,
  defaultAuto: boolean,
  seeds: RawWeaponSeed[]
): ArsenalWeaponDef[] {
  return seeds.map((s) => ({
    id: s.id,
    name: s.name,
    category,
    archetype: s.arch ?? defaultArch,
    rarity: s.rar,
    damage: s.dmg,
    fireRate: s.rate,
    magSize: s.mag,
    maxReserve: s.res,
    reloadTime: s.rel,
    pellets: s.pel ?? 1,
    spread: s.spr,
    range: s.rng,
    recoil: s.rec,
    auto: s.auto ?? defaultAuto,
    melee: s.melee,
    farmingBonus: s.farm,
    primaryColor: s.col,
    accentColor: s.acc,
  }));
}

const AR_WEAPONS = buildCategory('AR', 'rifle', true, [
  { id: 'ak47_dragon', name: 'AK-47 DRAGON', dmg: 35, rate: 0.112, mag: 30, res: 210, rel: 1.5, spr: 0.014, rng: 265, rec: 0.024, col: 0x1a1e26, acc: 0xf59e0b, rar: 'LEGENDARY' },
  { id: 'm4a1_cyber', name: 'M4A1 CYBER', dmg: 31, rate: 0.098, mag: 32, res: 224, rel: 1.4, spr: 0.011, rng: 275, rec: 0.019, col: 0x111827, acc: 0x06b6d4, rar: 'EPIC' },
  { id: 'scar_titan', name: 'SCAR TITAN', dmg: 32, rate: 0.104, mag: 30, res: 210, rel: 1.42, spr: 0.011, rng: 270, rec: 0.02, col: 0x785d38, acc: 0xfbbf24, rar: 'LEGENDARY' },
  { id: 'groza_bastar', name: 'GROZA BASTAR', dmg: 38, rate: 0.1, mag: 30, res: 210, rel: 1.48, spr: 0.012, rng: 280, rec: 0.022, col: 0x202724, acc: 0x22c55e, rar: 'MYTHIC' },
  { id: 'famas_viper', name: 'FAMAS VIPER', dmg: 30, rate: 0.088, mag: 30, res: 210, rel: 1.38, spr: 0.013, rng: 255, rec: 0.018, col: 0x1e293b, acc: 0x84cc16, rar: 'RARE' },
  { id: 'aug_royal', name: 'AUG ROYAL', dmg: 33, rate: 0.102, mag: 35, res: 210, rel: 1.52, spr: 0.01, rng: 280, rec: 0.019, col: 0x1f2937, acc: 0xeab308, rar: 'EPIC' },
  { id: 'an94_phantom', name: 'AN-94 PHANTOM', dmg: 36, rate: 0.108, mag: 30, res: 210, rel: 1.5, spr: 0.012, rng: 275, rec: 0.021, col: 0x172030, acc: 0x38bdf8, rar: 'EPIC' },
  { id: 'xm8_pulse', name: 'XM8 PULSE', dmg: 31, rate: 0.096, mag: 30, res: 210, rel: 1.35, spr: 0.01, rng: 268, rec: 0.018, col: 0x27272a, acc: 0x2dd4bf, rar: 'RARE' },
  { id: 'm14_fury', name: 'M14 FURY', dmg: 44, rate: 0.17, mag: 20, res: 160, rel: 1.62, spr: 0.009, rng: 310, rec: 0.028, col: 0x2b1d1c, acc: 0xf43f5e, rar: 'EPIC' },
  { id: 'parafal_gold', name: 'PARAFAL GOLD', dmg: 42, rate: 0.145, mag: 30, res: 180, rel: 1.58, spr: 0.012, rng: 295, rec: 0.026, col: 0x2c2415, acc: 0xfacc15, rar: 'LEGENDARY' },
  { id: 'g36c_storm', name: 'G36C STORM', dmg: 32, rate: 0.098, mag: 30, res: 210, rel: 1.4, spr: 0.012, rng: 265, rec: 0.02, col: 0x1f242d, acc: 0x60a5fa, rar: 'RARE' },
  { id: 'kingfisher_cg', name: 'KINGFISHER PRO', dmg: 29, rate: 0.09, mag: 28, res: 196, rel: 1.3, spr: 0.011, rng: 255, rec: 0.017, col: 0x1d2939, acc: 0x34d399, rar: 'RARE' },
  { id: 'akm_crimson', name: 'AKM CRIMSON', dmg: 37, rate: 0.115, mag: 30, res: 210, rel: 1.56, spr: 0.015, rng: 265, rec: 0.025, col: 0x29151a, acc: 0xef4444, rar: 'EPIC' },
  { id: 'qbz95_jade', name: 'QBZ-95 JADE', dmg: 32, rate: 0.102, mag: 30, res: 210, rel: 1.44, spr: 0.011, rng: 270, rec: 0.019, col: 0x14332a, acc: 0x10b981, rar: 'RARE' },
  { id: 'galil_ace', name: 'GALIL ACE-32', dmg: 35, rate: 0.106, mag: 32, res: 224, rel: 1.48, spr: 0.013, rng: 270, rec: 0.022, col: 0x272a30, acc: 0xf97316, rar: 'RARE' },
  { id: 'mk16_recon', name: 'MK16 RECON', dmg: 33, rate: 0.102, mag: 30, res: 210, rel: 1.4, spr: 0.01, rng: 282, rec: 0.018, col: 0x3b3529, acc: 0xd97706, rar: 'EPIC' },
  { id: 'f2000_nova', name: 'F2000 NOVA', dmg: 30, rate: 0.089, mag: 32, res: 224, rel: 1.42, spr: 0.013, rng: 260, rec: 0.019, col: 0x1e1b2e, acc: 0xa855f7, rar: 'EPIC' },
  { id: 'tar21_dune', name: 'TAR-21 DUNE', dmg: 33, rate: 0.095, mag: 30, res: 210, rel: 1.38, spr: 0.012, rng: 265, rec: 0.02, col: 0x574832, acc: 0xf59e0b, rar: 'COMMON' },
  { id: 'honey_badger', name: 'HONEY BADGER', dmg: 34, rate: 0.094, mag: 30, res: 210, rel: 1.32, spr: 0.01, rng: 245, rec: 0.017, col: 0x1f1f23, acc: 0xfbbf24, rar: 'LEGENDARY' },
  { id: 'val_silent', name: 'AS-VAL SHADOW', dmg: 36, rate: 0.088, mag: 25, res: 175, rel: 1.35, spr: 0.01, rng: 240, rec: 0.018, col: 0x14171c, acc: 0x94a3b8, rar: 'MYTHIC' },
]);

const SMG_WEAPONS = buildCategory('SMG', 'smg', true, [
  { id: 'mp40_cobra', name: 'MP40 COBRA', dmg: 25, rate: 0.072, mag: 28, res: 224, rel: 1.25, spr: 0.019, rng: 165, rec: 0.015, col: 0x261216, acc: 0xef4444, rar: 'MYTHIC' },
  { id: 'ump45_neon', name: 'UMP45 NEON', dmg: 28, rate: 0.086, mag: 30, res: 240, rel: 1.32, spr: 0.016, rng: 185, rec: 0.016, col: 0x121926, acc: 0x22d3ee, rar: 'EPIC' },
  { id: 'mp5_shadow', name: 'MP5 SHADOW', dmg: 26, rate: 0.08, mag: 32, res: 256, rel: 1.28, spr: 0.015, rng: 180, rec: 0.014, col: 0x181c22, acc: 0x64748b, rar: 'RARE' },
  { id: 'p90_plasma', name: 'P90 PLASMA', dmg: 24, rate: 0.074, mag: 50, res: 250, rel: 1.55, spr: 0.018, rng: 175, rec: 0.014, col: 0x131d33, acc: 0x38bdf8, rar: 'LEGENDARY' },
  { id: 'vector_dual', name: 'VECTOR APEX', dmg: 23, rate: 0.064, mag: 25, res: 200, rel: 1.2, spr: 0.02, rng: 150, rec: 0.014, col: 0x1e2028, acc: 0xfacc15, rar: 'EPIC' },
  { id: 'thompson_boss', name: 'THOMPSON BOSS', dmg: 29, rate: 0.088, mag: 42, res: 252, rel: 1.5, spr: 0.017, rng: 185, rec: 0.017, col: 0x2b2119, acc: 0xd97706, rar: 'LEGENDARY' },
  { id: 'bizon_frost', name: 'BIZON FROST', dmg: 26, rate: 0.082, mag: 45, res: 270, rel: 1.48, spr: 0.018, rng: 175, rec: 0.015, col: 0x142536, acc: 0x7dd3fc, rar: 'EPIC' },
  { id: 'mac10_spark', name: 'MAC-10 SPARK', dmg: 22, rate: 0.066, mag: 30, res: 210, rel: 1.18, spr: 0.021, rng: 145, rec: 0.015, col: 0x212126, acc: 0xf97316, rar: 'RARE' },
  { id: 'cg90_striker', name: 'CG-90 STRIKER', dmg: 27, rate: 0.078, mag: 36, res: 252, rel: 1.3, spr: 0.016, rng: 185, rec: 0.015, col: 0x1d2a20, acc: 0x84cc16, rar: 'EPIC' },
  { id: 'uzi_gold', name: 'MICRO UZI GOLD', dmg: 21, rate: 0.06, mag: 32, res: 224, rel: 1.15, spr: 0.022, rng: 140, rec: 0.014, col: 0x2c2414, acc: 0xfbbf24, rar: 'LEGENDARY' },
  { id: 'skorpion_evo', name: 'SKORPION EVO', dmg: 25, rate: 0.072, mag: 32, res: 224, rel: 1.28, spr: 0.018, rng: 170, rec: 0.016, col: 0x1e293b, acc: 0xf43f5e, rar: 'RARE' },
  { id: 'kriss_super', name: 'KRISS SUPER-V', dmg: 26, rate: 0.068, mag: 28, res: 224, rel: 1.24, spr: 0.017, rng: 165, rec: 0.013, col: 0x161b26, acc: 0x06b6d4, rar: 'EPIC' },
  { id: 'sten_mk5', name: 'STEN TACTICAL', dmg: 27, rate: 0.09, mag: 32, res: 224, rel: 1.35, spr: 0.019, rng: 170, rec: 0.016, col: 0x2c3035, acc: 0x94a3b8, rar: 'COMMON' },
  { id: 'sterling_mk7', name: 'STERLING MK7', dmg: 28, rate: 0.092, mag: 34, res: 238, rel: 1.36, spr: 0.017, rng: 175, rec: 0.016, col: 0x25282c, acc: 0x38bdf8, rar: 'COMMON' },
  { id: 'grease_m3', name: 'M3 GREASE IRON', dmg: 30, rate: 0.1, mag: 30, res: 210, rel: 1.4, spr: 0.018, rng: 180, rec: 0.018, col: 0x322d27, acc: 0xb45309, rar: 'COMMON' },
  { id: 'ppsh41_fury', name: 'PPSH-41 DRUM', dmg: 24, rate: 0.066, mag: 55, res: 275, rel: 1.65, spr: 0.021, rng: 165, rec: 0.016, col: 0x332018, acc: 0xdc2626, rar: 'LEGENDARY' },
]);

const SNIPER_WEAPONS = buildCategory('SNIPER', 'sniper', false, [
  { id: 'awm_titan', name: 'AWM TITAN', dmg: 120, rate: 0.92, mag: 5, res: 40, rel: 2.0, spr: 0.002, rng: 460, rec: 0.062, col: 0x1f2822, acc: 0xf59e0b, rar: 'MYTHIC' },
  { id: 'kar98k_bastar', name: 'KAR98K BASTAR', dmg: 102, rate: 0.88, mag: 5, res: 40, rel: 1.9, spr: 0.003, rng: 430, rec: 0.056, col: 0x452d1e, acc: 0xd97706, rar: 'EPIC' },
  { id: 'm82b_anti', name: 'M82B ANTI-ARMOR', dmg: 132, rate: 1.05, mag: 8, res: 40, rel: 2.25, spr: 0.002, rng: 480, rec: 0.072, col: 0x181c22, acc: 0xef4444, rar: 'MYTHIC' },
  { id: 'm24_horizon', name: 'M24 HORIZON', dmg: 108, rate: 0.86, mag: 6, res: 42, rel: 1.85, spr: 0.002, rng: 440, rec: 0.055, col: 0x1b2638, acc: 0x38bdf8, rar: 'LEGENDARY' },
  { id: 'barrett_50', name: 'BARRETT .50 CAL', dmg: 140, rate: 1.15, mag: 5, res: 35, rel: 2.35, spr: 0.002, rng: 500, rec: 0.078, col: 0x1c1e24, acc: 0xfacc15, rar: 'MYTHIC' },
  { id: 'svd_dragunov', name: 'SVD DRAGUNOV', dmg: 84, rate: 0.42, mag: 10, res: 60, rel: 1.75, spr: 0.005, rng: 390, rec: 0.044, col: 0x3b2618, acc: 0x22c55e, rar: 'EPIC' },
  { id: 'vsk94_ghost', name: 'VSK-94 GHOST', dmg: 92, rate: 0.65, mag: 8, res: 48, rel: 1.7, spr: 0.004, rng: 400, rec: 0.045, col: 0x161a20, acc: 0x22d3ee, rar: 'EPIC' },
  { id: 'dsr1_viper', name: 'DSR-1 VIPER', dmg: 116, rate: 0.9, mag: 5, res: 40, rel: 1.95, spr: 0.002, rng: 455, rec: 0.06, col: 0x17261f, acc: 0x84cc16, rar: 'LEGENDARY' },
  { id: 'cheytac_m200', name: 'CHEYTAC M200', dmg: 126, rate: 0.98, mag: 7, res: 42, rel: 2.1, spr: 0.001, rng: 490, rec: 0.065, col: 0x262930, acc: 0xe2e8f0, rar: 'MYTHIC' },
  { id: 'mosin_shadow', name: 'MOSIN NAGANT', dmg: 98, rate: 0.85, mag: 5, res: 40, rel: 1.85, spr: 0.003, rng: 420, rec: 0.054, col: 0x4b3322, acc: 0x94a3b8, rar: 'RARE' },
  { id: 'awp_arctic', name: 'AWP ARCTIC', dmg: 122, rate: 0.92, mag: 5, res: 40, rel: 2.0, spr: 0.002, rng: 465, rec: 0.062, col: 0xcbd5e1, acc: 0x0ea5e9, rar: 'LEGENDARY' },
  { id: 'rail_sniper_x1', name: 'RAIL SNIPER X1', dmg: 145, rate: 1.18, mag: 4, res: 32, rel: 2.2, spr: 0.001, rng: 520, rec: 0.07, col: 0x0f172a, acc: 0x06b6d4, rar: 'MYTHIC' },
]);

const SHOTGUN_WEAPONS = buildCategory('SHOTGUN', 'shotgun', false, [
  { id: 'm1887_blaze', name: 'M1887 BLAZE', dmg: 23, rate: 0.62, mag: 6, res: 48, rel: 1.7, spr: 0.052, rng: 88, rec: 0.054, col: 0x261714, acc: 0xf97316, rar: 'LEGENDARY', pel: 7 },
  { id: 'm1014_inferno', name: 'M1014 INFERNO', dmg: 20, rate: 0.38, mag: 8, res: 56, rel: 1.8, spr: 0.058, rng: 82, rec: 0.048, col: 0x241315, acc: 0xef4444, rar: 'EPIC', pel: 7 },
  { id: 'spas12_reaper', name: 'SPAS-12 REAPER', dmg: 22, rate: 0.55, mag: 6, res: 48, rel: 1.75, spr: 0.055, rng: 85, rec: 0.052, col: 0x1a1d24, acc: 0x94a3b8, rar: 'EPIC', pel: 7 },
  { id: 'mag7_thunder', name: 'MAG-7 THUNDER', dmg: 18, rate: 0.34, mag: 8, res: 64, rel: 1.45, spr: 0.054, rng: 80, rec: 0.042, col: 0x172030, acc: 0x38bdf8, rar: 'RARE', pel: 6 },
  { id: 'charge_buster', name: 'CHARGE BUSTER', dmg: 26, rate: 0.72, mag: 4, res: 40, rel: 1.75, spr: 0.044, rng: 96, rec: 0.058, col: 0x132030, acc: 0x22d3ee, rar: 'MYTHIC', pel: 8 },
  { id: 'trogon_tri', name: 'TROGON TRI-SHOT', dmg: 19, rate: 0.3, mag: 12, res: 72, rel: 1.85, spr: 0.056, rng: 84, rec: 0.045, col: 0x1e293b, acc: 0xf59e0b, rar: 'LEGENDARY', pel: 6 },
  { id: 'aa12_storm', name: 'AA-12 AUTO', dmg: 15, rate: 0.24, mag: 12, res: 84, rel: 1.9, spr: 0.062, rng: 78, rec: 0.036, col: 0x272a30, acc: 0x84cc16, rar: 'EPIC', pel: 6, auto: true },
  { id: 'ksg12_gold', name: 'KSG-12 GOLD', dmg: 22, rate: 0.52, mag: 8, res: 56, rel: 1.75, spr: 0.048, rng: 92, rec: 0.048, col: 0x2e2514, acc: 0xfacc15, rar: 'LEGENDARY', pel: 7 },
  { id: 'saiga_12k', name: 'SAIGA-12K', dmg: 18, rate: 0.32, mag: 8, res: 64, rel: 1.65, spr: 0.058, rng: 82, rec: 0.044, col: 0x1e2024, acc: 0xd97706, rar: 'RARE', pel: 6 },
  { id: 'striker_12', name: 'STRIKER-12 DRUM', dmg: 17, rate: 0.3, mag: 12, res: 72, rel: 2.0, spr: 0.062, rng: 78, rec: 0.042, col: 0x22262b, acc: 0xf43f5e, rar: 'RARE', pel: 6 },
  { id: 'mossberg_590', name: 'MOSSBERG 590', dmg: 21, rate: 0.58, mag: 6, res: 48, rel: 1.7, spr: 0.052, rng: 86, rec: 0.05, col: 0x2c2824, acc: 0x94a3b8, rar: 'COMMON', pel: 7 },
  { id: 'desi_double', name: 'DESI DOUBLE-B', dmg: 28, rate: 0.68, mag: 2, res: 40, rel: 1.35, spr: 0.055, rng: 84, rec: 0.062, col: 0x452b1c, acc: 0xf59e0b, rar: 'EPIC', pel: 8 },
]);

const DMR_WEAPONS = buildCategory('DMR', 'sniper', false, [
  { id: 'sks_monarch', name: 'SKS MONARCH', dmg: 56, rate: 0.24, mag: 14, res: 112, rel: 1.65, spr: 0.007, rng: 350, rec: 0.034, col: 0x3c2718, acc: 0xf59e0b, rar: 'EPIC' },
  { id: 'woodpecker_pro', name: 'WOODPECKER PRO', dmg: 64, rate: 0.28, mag: 12, res: 96, rel: 1.6, spr: 0.005, rng: 365, rec: 0.036, col: 0x292524, acc: 0xef4444, rar: 'LEGENDARY' },
  { id: 'ac80_apex', name: 'AC80 APEX', dmg: 68, rate: 0.3, mag: 10, res: 90, rel: 1.62, spr: 0.005, rng: 375, rec: 0.038, col: 0x162230, acc: 0x38bdf8, rar: 'LEGENDARY' },
  { id: 'mini14_recon', name: 'MINI-14 RECON', dmg: 48, rate: 0.18, mag: 20, res: 140, rel: 1.5, spr: 0.007, rng: 340, rec: 0.026, col: 0x272a2e, acc: 0x84cc16, rar: 'RARE' },
  { id: 'mk14_ebr', name: 'MK14 EBR', dmg: 62, rate: 0.24, mag: 15, res: 120, rel: 1.68, spr: 0.006, rng: 365, rec: 0.035, col: 0x232428, acc: 0xfacc15, rar: 'MYTHIC' },
  { id: 'slr_desert', name: 'SLR DESERT', dmg: 60, rate: 0.26, mag: 12, res: 96, rel: 1.65, spr: 0.006, rng: 360, rec: 0.035, col: 0x5c4932, acc: 0xd97706, rar: 'RARE' },
  { id: 'qbu_jungle', name: 'QBU JUNGLE', dmg: 54, rate: 0.22, mag: 14, res: 112, rel: 1.55, spr: 0.006, rng: 350, rec: 0.03, col: 0x1a3322, acc: 0x22c55e, rar: 'RARE' },
  { id: 'g28_tactical', name: 'G28 TACTICAL', dmg: 58, rate: 0.24, mag: 14, res: 112, rel: 1.6, spr: 0.005, rng: 360, rec: 0.032, col: 0x3d3629, acc: 0xfbbf24, rar: 'EPIC' },
  { id: 'm110_sass', name: 'M110 SASS', dmg: 60, rate: 0.25, mag: 15, res: 105, rel: 1.62, spr: 0.005, rng: 370, rec: 0.033, col: 0x272c33, acc: 0x60a5fa, rar: 'EPIC' },
  { id: 'vss_vintorez', name: 'VSS VINTOREZ', dmg: 42, rate: 0.13, mag: 20, res: 160, rel: 1.48, spr: 0.008, rng: 295, rec: 0.022, col: 0x1c1e22, acc: 0x34d399, rar: 'EPIC', auto: true },
]);

const LMG_WEAPONS = buildCategory('LMG', 'lmg', true, [
  { id: 'm249_saw', name: 'M249 SAW', dmg: 35, rate: 0.095, mag: 100, res: 300, rel: 2.5, spr: 0.018, rng: 270, rec: 0.024, col: 0x1f242b, acc: 0xf59e0b, rar: 'LEGENDARY' },
  { id: 'm60_rampage', name: 'M60 RAMPAGE', dmg: 37, rate: 0.105, mag: 75, res: 300, rel: 2.4, spr: 0.018, rng: 275, rec: 0.026, col: 0x232426, acc: 0xef4444, rar: 'EPIC' },
  { id: 'kord_heavy', name: 'KORD HEAVY', dmg: 40, rate: 0.115, mag: 80, res: 240, rel: 2.55, spr: 0.019, rng: 285, rec: 0.028, col: 0x1b212a, acc: 0x38bdf8, rar: 'EPIC' },
  { id: 'pkm_iron', name: 'PKM IRONCLAD', dmg: 39, rate: 0.108, mag: 85, res: 255, rel: 2.48, spr: 0.018, rng: 280, rec: 0.027, col: 0x2b2926, acc: 0xd97706, rar: 'RARE' },
  { id: 'dp28_classic', name: 'DP-28 PAN', dmg: 38, rate: 0.11, mag: 47, res: 235, rel: 2.2, spr: 0.015, rng: 290, rec: 0.024, col: 0x38281c, acc: 0x94a3b8, rar: 'RARE' },
  { id: 'negev_gold', name: 'NEGEV GOLD', dmg: 33, rate: 0.082, mag: 120, res: 360, rel: 2.65, spr: 0.021, rng: 255, rec: 0.022, col: 0x2c2414, acc: 0xfacc15, rar: 'LEGENDARY' },
  { id: 'mg3_blitz', name: 'MG3 BLITZ', dmg: 34, rate: 0.075, mag: 75, res: 300, rel: 2.5, spr: 0.02, rng: 260, rec: 0.025, col: 0x1c1e24, acc: 0x06b6d4, rar: 'MYTHIC' },
  { id: 'rpk74_bastar', name: 'RPK-74 BASTAR', dmg: 36, rate: 0.105, mag: 60, res: 240, rel: 2.0, spr: 0.015, rng: 280, rec: 0.023, col: 0x2d241c, acc: 0x22c55e, rar: 'RARE' },
  { id: 'lewis_mk2', name: 'LEWIS MK2', dmg: 37, rate: 0.112, mag: 65, res: 260, rel: 2.25, spr: 0.017, rng: 270, rec: 0.025, col: 0x2a2d30, acc: 0xf97316, rar: 'COMMON' },
  { id: 'gatling_vulcan', name: 'VULCAN MINIGUN', dmg: 28, rate: 0.058, mag: 150, res: 450, rel: 2.8, spr: 0.026, rng: 240, rec: 0.02, col: 0x171b22, acc: 0xf43f5e, rar: 'MYTHIC' },
]);

const PISTOL_WEAPONS = buildCategory('PISTOL', 'pistol', false, [
  { id: 'deagle_gold', name: 'DESERT EAGLE GOLD', dmg: 58, rate: 0.3, mag: 7, res: 70, rel: 1.25, spr: 0.01, rng: 195, rec: 0.036, col: 0x2e2514, acc: 0xfacc15, rar: 'LEGENDARY' },
  { id: 'm500_revolver', name: 'M500 MAGNUM', dmg: 64, rate: 0.36, mag: 5, res: 55, rel: 1.35, spr: 0.008, rng: 225, rec: 0.042, col: 0x2b2d30, acc: 0xe2e8f0, rar: 'EPIC' },
  { id: 'g18_auto', name: 'G18 RAPID', dmg: 21, rate: 0.08, mag: 20, res: 160, rel: 1.15, spr: 0.022, rng: 135, rec: 0.016, col: 0x1b1e24, acc: 0x38bdf8, rar: 'RARE', auto: true },
  { id: 'usp2_tactical', name: 'USP-2 TACTICAL', dmg: 30, rate: 0.18, mag: 14, res: 112, rel: 1.1, spr: 0.012, rng: 155, rec: 0.02, col: 0x1e2229, acc: 0x94a3b8, rar: 'COMMON' },
  { id: 'm1873_cowboy', name: 'M1873 SAWED-OFF', dmg: 20, rate: 0.45, mag: 2, res: 40, rel: 1.2, spr: 0.055, rng: 72, rec: 0.048, col: 0x452b1c, acc: 0xd97706, rar: 'RARE', pel: 6 },
  { id: 'treatment_pistol', name: 'MED-PISTOL X', dmg: 32, rate: 0.22, mag: 15, res: 105, rel: 1.2, spr: 0.012, rng: 170, rec: 0.018, col: 0x162b26, acc: 0x10b981, rar: 'EPIC' },
  { id: 'flare_gun', name: 'AIRDROP FLARE', dmg: 45, rate: 0.7, mag: 2, res: 12, rel: 1.4, spr: 0.015, rng: 210, rec: 0.035, col: 0x7f1d1d, acc: 0xf97316, rar: 'EPIC' },
  { id: 'plasma_sidearm', name: 'PLASMA PISTOL', dmg: 38, rate: 0.19, mag: 16, res: 128, rel: 1.2, spr: 0.01, rng: 185, rec: 0.02, col: 0x0f172a, acc: 0x06b6d4, rar: 'LEGENDARY' },
  { id: 'beretta_93r', name: 'BERETTA 93R', dmg: 25, rate: 0.1, mag: 20, res: 140, rel: 1.2, spr: 0.016, rng: 155, rec: 0.018, col: 0x20242c, acc: 0xf59e0b, rar: 'RARE', auto: true },
  { id: 'p226_night', name: 'P226 NIGHT-OPS', dmg: 34, rate: 0.2, mag: 15, res: 120, rel: 1.15, spr: 0.011, rng: 165, rec: 0.021, col: 0x14171f, acc: 0x818cf8, rar: 'COMMON' },
]);

const SPECIAL_WEAPONS = buildCategory('SPECIAL', 'launcher', false, [
  { id: 'm79_launcher', name: 'M79 GRENADE', dmg: 115, rate: 1.1, mag: 2, res: 16, rel: 1.9, spr: 0.012, rng: 220, rec: 0.068, col: 0x38281c, acc: 0xf97316, rar: 'LEGENDARY' },
  { id: 'rgs50_rocket', name: 'RGS-50 ROCKET', dmg: 145, rate: 1.35, mag: 2, res: 12, rel: 2.3, spr: 0.01, rng: 280, rec: 0.075, col: 0x1f2937, acc: 0xef4444, rar: 'MYTHIC' },
  { id: 'crossbow_amazon', name: 'AMAZON CROSSBOW', dmg: 98, rate: 0.78, mag: 3, res: 30, rel: 1.6, spr: 0.005, rng: 260, rec: 0.032, col: 0x2f3b22, acc: 0x22c55e, rar: 'EPIC' },
  { id: 'flamethrower_cg', name: 'DRAGON FLAMER', dmg: 24, rate: 0.075, mag: 60, res: 240, rel: 1.9, spr: 0.04, rng: 75, rec: 0.016, col: 0x3b1512, acc: 0xf97316, rar: 'MYTHIC', auto: true },
  { id: 'frost_cannon', name: 'FROST CANNON', dmg: 76, rate: 0.52, mag: 8, res: 48, rel: 1.8, spr: 0.014, rng: 220, rec: 0.04, col: 0x13283d, acc: 0x38bdf8, rar: 'LEGENDARY' },
  { id: 'laser_carbine', name: 'HYPER LASER X', dmg: 38, rate: 0.095, mag: 40, res: 240, rel: 1.5, spr: 0.005, rng: 340, rec: 0.014, col: 0x111827, acc: 0x06b6d4, rar: 'MYTHIC', auto: true },
  { id: 'harpoon_ocean', name: 'OCEAN HARPOON', dmg: 95, rate: 0.8, mag: 3, res: 27, rel: 1.65, spr: 0.008, rng: 230, rec: 0.038, col: 0x143347, acc: 0x2dd4bf, rar: 'EPIC' },
  { id: 'shock_rifle', name: 'TESLA SHOCK', dmg: 48, rate: 0.22, mag: 24, res: 144, rel: 1.55, spr: 0.01, rng: 250, rec: 0.022, col: 0x1e1b38, acc: 0xa855f7, rar: 'LEGENDARY', auto: true },
]);

const FARMING_WEAPONS = buildCategory('FARMING', 'sickle', false, [
  { id: 'farm_daranti', name: 'DARANTI SICKLE', dmg: 68, rate: 0.42, mag: 99, res: 999, rel: 0.5, spr: 0.02, rng: 14, rec: 0.02, col: 0x7c4a26, acc: 0xdbe2ea, rar: 'RARE', arch: 'sickle', melee: true, farm: true },
  { id: 'farm_kudal', name: 'IRON KUDAL HOE', dmg: 76, rate: 0.5, mag: 99, res: 999, rel: 0.5, spr: 0.02, rng: 15, rec: 0.025, col: 0x6b4423, acc: 0x94a3b8, rar: 'RARE', arch: 'hoe', melee: true, farm: true },
  { id: 'farm_fawda', name: 'DESI FAWDA SPADE', dmg: 82, rate: 0.54, mag: 99, res: 999, rel: 0.5, spr: 0.02, rng: 15, rec: 0.028, col: 0x5c3c20, acc: 0xcbd5e1, rar: 'EPIC', arch: 'spade', melee: true, farm: true },
  { id: 'farm_pitchfork', name: 'TRISHUL PITCHFORK', dmg: 78, rate: 0.48, mag: 99, res: 999, rel: 0.5, spr: 0.02, rng: 16, rec: 0.024, col: 0x784925, acc: 0xf59e0b, rar: 'EPIC', arch: 'pitchfork', melee: true, farm: true },
  { id: 'farm_scythe', name: 'GOLDEN SCYTHE', dmg: 96, rate: 0.52, mag: 99, res: 999, rel: 0.5, spr: 0.02, rng: 17, rec: 0.026, col: 0x452b18, acc: 0xfacc15, rar: 'MYTHIC', arch: 'scythe', melee: true, farm: true },
  { id: 'farm_machete', name: 'AMAZON MACHETE', dmg: 74, rate: 0.38, mag: 99, res: 999, rel: 0.5, spr: 0.02, rng: 14, rec: 0.02, col: 0x2a3324, acc: 0x84cc16, rar: 'LEGENDARY', arch: 'sickle', melee: true, farm: true },
]);

export const ARSENAL_WEAPONS: ArsenalWeaponDef[] = [
  ...AR_WEAPONS,
  ...SMG_WEAPONS,
  ...SNIPER_WEAPONS,
  ...SHOTGUN_WEAPONS,
  ...DMR_WEAPONS,
  ...LMG_WEAPONS,
  ...PISTOL_WEAPONS,
  ...SPECIAL_WEAPONS,
  ...FARMING_WEAPONS,
];

export const WEAPON_CATEGORIES: { id: WeaponCategory | 'ALL'; label: string }[] = [
  { id: 'ALL', label: 'ALL (104)' },
  { id: 'AR', label: 'AR' },
  { id: 'SMG', label: 'SMG' },
  { id: 'SNIPER', label: 'SNIPER' },
  { id: 'SHOTGUN', label: 'SHOTGUN' },
  { id: 'DMR', label: 'DMR' },
  { id: 'LMG', label: 'LMG' },
  { id: 'PISTOL', label: 'PISTOL' },
  { id: 'SPECIAL', label: 'SPECIAL' },
  { id: 'FARMING', label: 'FARM TOOLS' },
];

// =============================================================================
// BAGS (BACKPACKS), HELMETS, ARMOR VESTS, GLOO WALLS, CLOTHES & EMOTES
// =============================================================================
export const BAGS: BagDef[] = [
  { id: 'bag_lv1', name: 'SCOUT PACK LV.1', level: 1, rarity: 'COMMON', capacityBonus: 15, primaryColor: 0x4b5338, accentColor: 0x262b1f, style: 'tactical' },
  { id: 'bag_lv2', name: 'RANGER PACK LV.2', level: 2, rarity: 'RARE', capacityBonus: 30, primaryColor: 0x334155, accentColor: 0xf59e0b, style: 'tactical' },
  { id: 'bag_lv3', name: 'COMMANDO PACK LV.3', level: 3, rarity: 'EPIC', capacityBonus: 50, primaryColor: 0x1e242c, accentColor: 0x38bdf8, style: 'tactical' },
  { id: 'bag_kisan', name: 'KISAN JHOLA PACK', level: 2, rarity: 'RARE', capacityBonus: 35, primaryColor: 0xb45309, accentColor: 0xfde68a, style: 'jhola' },
  { id: 'bag_amazon', name: 'AMAZON LEAF PACK', level: 3, rarity: 'EPIC', capacityBonus: 48, primaryColor: 0x1e4d2b, accentColor: 0x84cc16, style: 'tactical' },
  { id: 'bag_dragon', name: 'DRAGON WING PACK', level: 3, rarity: 'LEGENDARY', capacityBonus: 60, primaryColor: 0x7f1d1d, accentColor: 0xfacc15, style: 'dragon' },
  { id: 'bag_cyber_jet', name: 'CYBER THRUSTER PACK', level: 3, rarity: 'MYTHIC', capacityBonus: 65, primaryColor: 0x0f172a, accentColor: 0x06b6d4, style: 'jetpack' },
  { id: 'bag_royal', name: 'ROYAL GOLD PACK', level: 3, rarity: 'MYTHIC', capacityBonus: 65, primaryColor: 0x292116, accentColor: 0xfbbf24, style: 'dragon' },
];

export const HELMETS: HelmetDef[] = [
  { id: 'helm_none', name: 'HERO DEFAULT', level: 0, rarity: 'COMMON', headshotReduction: 0, primaryColor: 0x1e293b, accentColor: 0x64748b, style: 'none' },
  { id: 'helm_lv1', name: 'TACTICAL CAP LV.1', level: 1, rarity: 'COMMON', headshotReduction: 0.16, primaryColor: 0x475569, accentColor: 0xf59e0b, style: 'cap' },
  { id: 'helm_lv2', name: 'COMBAT HELM LV.2', level: 2, rarity: 'RARE', headshotReduction: 0.28, primaryColor: 0x3f4f36, accentColor: 0x1e293b, style: 'combat' },
  { id: 'helm_lv3', name: 'SPETSNAZ VISOR LV.3', level: 3, rarity: 'EPIC', headshotReduction: 0.42, primaryColor: 0x1e242c, accentColor: 0x94a3b8, style: 'spetsnaz' },
  { id: 'helm_pagdi', name: 'ROYAL CG PAGDI', level: 2, rarity: 'LEGENDARY', headshotReduction: 0.34, primaryColor: 0xd97706, accentColor: 0xfef08a, style: 'pagdi' },
  { id: 'helm_pilot', name: 'JET PILOT HELMET', level: 3, rarity: 'EPIC', headshotReduction: 0.4, primaryColor: 0xe2e8f0, accentColor: 0x0ea5e9, style: 'pilot' },
  { id: 'helm_samurai', name: 'CRIMSON KABUTO', level: 3, rarity: 'LEGENDARY', headshotReduction: 0.45, primaryColor: 0x7f1d1d, accentColor: 0xfacc15, style: 'samurai' },
  { id: 'helm_cyber', name: 'CYBER CROWN LV.3', level: 3, rarity: 'MYTHIC', headshotReduction: 0.48, primaryColor: 0x0f172a, accentColor: 0x22d3ee, style: 'cyber' },
];

export const ARMORS: ArmorDef[] = [
  { id: 'armor_none', name: 'LIGHT SHIRT', level: 0, rarity: 'COMMON', maxArmor: 0, damageReduction: 0, primaryColor: 0x1f2937, accentColor: 0x475569, style: 'none' },
  { id: 'armor_lv1', name: 'KEVLAR VEST LV.1', level: 1, rarity: 'COMMON', maxArmor: 45, damageReduction: 0.14, primaryColor: 0x334155, accentColor: 0x64748b, style: 'light' },
  { id: 'armor_lv2', name: 'TACTICAL PLATE LV.2', level: 2, rarity: 'RARE', maxArmor: 75, damageReduction: 0.24, primaryColor: 0x364531, accentColor: 0xf59e0b, style: 'tactical' },
  { id: 'armor_lv3', name: 'JUGGERNAUT LV.3', level: 3, rarity: 'EPIC', maxArmor: 100, damageReduction: 0.34, primaryColor: 0x1e2229, accentColor: 0x38bdf8, style: 'heavy' },
  { id: 'armor_jungle', name: 'AMAZON GUARD VEST', level: 2, rarity: 'RARE', maxArmor: 80, damageReduction: 0.26, primaryColor: 0x1e4d2b, accentColor: 0x84cc16, style: 'tactical' },
  { id: 'armor_dragon', name: 'DRAGON SCALE ARMOR', level: 3, rarity: 'LEGENDARY', maxArmor: 100, damageReduction: 0.36, primaryColor: 0x7f1d1d, accentColor: 0xfacc15, style: 'royal' },
  { id: 'armor_titan', name: 'TITAN EXOSUIT LV.3', level: 3, rarity: 'MYTHIC', maxArmor: 100, damageReduction: 0.38, primaryColor: 0x0f172a, accentColor: 0x06b6d4, style: 'titan' },
  { id: 'armor_royal', name: 'ROYAL GOLD CUIRASS', level: 3, rarity: 'MYTHIC', maxArmor: 100, damageReduction: 0.38, primaryColor: 0x2b2214, accentColor: 0xfbbf24, style: 'royal' },
];

export const GLOO_WALL_SKINS: GlooWallSkinDef[] = [
  { id: 'gloo_ice', name: 'ARCTIC ICE WALL', rarity: 'COMMON', hp: 220, primaryColor: 0x7dd3fc, accentColor: 0xe0f2fe, emissiveColor: 0x0284c7 },
  { id: 'gloo_gold', name: 'BASTAR GOLD SHIELD', rarity: 'LEGENDARY', hp: 260, primaryColor: 0xd97706, accentColor: 0xfef08a, emissiveColor: 0x78350f },
  { id: 'gloo_neon', name: 'CYBER MATRIX WALL', rarity: 'MYTHIC', hp: 270, primaryColor: 0x0f172a, accentColor: 0x22d3ee, emissiveColor: 0x0891b2 },
  { id: 'gloo_jungle', name: 'AMAZON VINE WALL', rarity: 'RARE', hp: 235, primaryColor: 0x166534, accentColor: 0x84cc16, emissiveColor: 0x14532d },
  { id: 'gloo_magma', name: 'INFERNO MAGMA WALL', rarity: 'EPIC', hp: 250, primaryColor: 0x7f1d1d, accentColor: 0xf97316, emissiveColor: 0x991b1b },
  { id: 'gloo_royal', name: 'ROYAL EMERALD WALL', rarity: 'EPIC', hp: 250, primaryColor: 0x064e3b, accentColor: 0xfacc15, emissiveColor: 0x065f46 },
  { id: 'gloo_bamboo', name: 'DESI BAMBOO BARRIER', rarity: 'RARE', hp: 230, primaryColor: 0x854d0e, accentColor: 0xd9f99d, emissiveColor: 0x3f6212 },
  { id: 'gloo_titan', name: 'TITAN STEEL SHIELD', rarity: 'LEGENDARY', hp: 275, primaryColor: 0x334155, accentColor: 0xf8fafc, emissiveColor: 0x1e293b },
];

export const OUTFITS: OutfitDef[] = [
  { id: 'outfit_default', name: 'HERO SIGNATURE', rarity: 'COMMON', tag: 'DEFAULT', torsoColor: 0, sleeveColor: 0, pantsColor: 0, bootColor: 0, trimColor: 0xf59e0b },
  { id: 'outfit_vice', name: 'VICE SUNSET JACKET', rarity: 'LEGENDARY', tag: 'STREET', torsoColor: 0xbe185d, sleeveColor: 0x1e293b, pantsColor: 0x1e293b, bootColor: 0xf8fafc, trimColor: 0x22d3ee },
  { id: 'outfit_bastar', name: 'BASTAR COMMANDO', rarity: 'EPIC', tag: 'TACTICAL', torsoColor: 0x2e4a2b, sleeveColor: 0x3c5c34, pantsColor: 0x3d3527, bootColor: 0x1c1917, trimColor: 0x84cc16 },
  { id: 'outfit_sherwani', name: 'ROYAL CG SHERWANI', rarity: 'MYTHIC', tag: 'ROYAL', torsoColor: 0x7f1d1d, sleeveColor: 0x991b1b, pantsColor: 0xfef3c7, bootColor: 0x451a03, trimColor: 0xfacc15 },
  { id: 'outfit_kisan', name: 'KISAN KURTA SET', rarity: 'RARE', tag: 'FARMER', torsoColor: 0xfef3c7, sleeveColor: 0xfde68a, pantsColor: 0xe2e8f0, bootColor: 0x5c3c20, trimColor: 0xd97706 },
  { id: 'outfit_cyber', name: 'CYBER SAMURAI', rarity: 'MYTHIC', tag: 'SCI-FI', torsoColor: 0x0f172a, sleeveColor: 0x1e293b, pantsColor: 0x090d16, bootColor: 0x06b6d4, trimColor: 0x22d3ee },
  { id: 'outfit_ghillie', name: 'AMAZON GHILLIE', rarity: 'EPIC', tag: 'JUNGLE', torsoColor: 0x1b4332, sleeveColor: 0x2d6a4f, pantsColor: 0x1b4332, bootColor: 0x2f2519, trimColor: 0x52b788 },
  { id: 'outfit_arctic', name: 'ARCTIC SPEC-OPS', rarity: 'EPIC', tag: 'SNOW', torsoColor: 0xe2e8f0, sleeveColor: 0xcbd5e1, pantsColor: 0x94a3b8, bootColor: 0x1e293b, trimColor: 0x38bdf8 },
  { id: 'outfit_pilot', name: 'SKYHAWK FLIGHT SUIT', rarity: 'LEGENDARY', tag: 'AVIATOR', torsoColor: 0x334155, sleeveColor: 0x1e293b, pantsColor: 0x334155, bootColor: 0x0f172a, trimColor: 0xf97316 },
  { id: 'outfit_neon', name: 'NEON TRACKSUIT', rarity: 'RARE', tag: 'SPORT', torsoColor: 0xeab308, sleeveColor: 0xca8a04, pantsColor: 0x18181b, bootColor: 0xfacc15, trimColor: 0xfef08a },
  { id: 'outfit_captain', name: 'NAVY SEA CAPTAIN', rarity: 'EPIC', tag: 'MARINE', torsoColor: 0x1e3a8a, sleeveColor: 0x1d4ed8, pantsColor: 0xf8fafc, bootColor: 0x0f172a, trimColor: 0xfbbf24 },
  { id: 'outfit_tux', name: 'MIDNIGHT TUXEDO', rarity: 'LEGENDARY', tag: 'VIP', torsoColor: 0x111827, sleeveColor: 0x111827, pantsColor: 0x090d16, bootColor: 0x000000, trimColor: 0xf43f5e },
];

export const EMOTES: EmoteDef[] = [
  { id: 'emote_victory', name: 'BOOYAH CHEER', rarity: 'LEGENDARY', duration: 3.2, description: 'Double fist-pump celebration' },
  { id: 'emote_bhangra', name: 'DESI BHANGRA', rarity: 'MYTHIC', duration: 4.0, description: 'High-energy shoulder bounce & jump' },
  { id: 'emote_salute', name: 'COMMANDER SALUTE', rarity: 'RARE', duration: 2.6, description: 'Crisp tactical military salute' },
  { id: 'emote_wave', name: 'FRIENDLY WAVE', rarity: 'COMMON', duration: 2.5, description: 'Wave hello to squad & rivals' },
  { id: 'emote_pushups', name: 'TACTICAL PUSHUPS', rarity: 'EPIC', duration: 4.0, description: 'Drop and rep combat pushups' },
  { id: 'emote_backflip', name: 'AERIAL BACKFLIP', rarity: 'MYTHIC', duration: 1.9, description: '360 mid-air acrobatic flip' },
  { id: 'emote_sit', name: 'THRONE CHILL', rarity: 'RARE', duration: 4.5, description: 'Cross-legged calm victory sit' },
  { id: 'emote_kata', name: 'SHADOW KATA', rarity: 'EPIC', duration: 3.0, description: 'Rapid martial arts strike combo' },
  { id: 'emote_guitar', name: 'ROCKSTAR RIFF', rarity: 'LEGENDARY', duration: 3.6, description: 'Air guitar solo groove' },
  { id: 'emote_micdrop', name: 'MIC DROP', rarity: 'EPIC', duration: 2.6, description: 'Confident victory mic drop' },
];

export const DEFAULT_WARDROBE: PlayerWardrobe = {
  weaponSlots: ['ak47_dragon', 'awm_titan', 'farm_daranti'],
  bagId: 'bag_lv2',
  helmetId: 'helm_none',
  armorId: 'armor_lv2',
  glooSkinId: 'gloo_ice',
  outfitId: 'outfit_default',
  equippedEmotes: ['emote_victory', 'emote_bhangra', 'emote_salute', 'emote_backflip', 'emote_pushups', 'emote_wave'],
};

const WARDROBE_STORAGE_KEY = 'cg_fire_wardrobe_v2';

export function getWeaponById(id: string): ArsenalWeaponDef {
  return ARSENAL_WEAPONS.find((w) => w.id === id) ?? ARSENAL_WEAPONS[0];
}

export function getBagById(id: string): BagDef {
  return BAGS.find((b) => b.id === id) ?? BAGS[0];
}

export function getHelmetById(id: string): HelmetDef {
  return HELMETS.find((h) => h.id === id) ?? HELMETS[0];
}

export function getArmorById(id: string): ArmorDef {
  return ARMORS.find((a) => a.id === id) ?? ARMORS[0];
}

export function getGlooSkinById(id: string): GlooWallSkinDef {
  return GLOO_WALL_SKINS.find((g) => g.id === id) ?? GLOO_WALL_SKINS[0];
}

export function getOutfitById(id: string): OutfitDef {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}

export function getEmoteById(id: string): EmoteDef {
  return EMOTES.find((e) => e.id === id) ?? EMOTES[0];
}

export function loadPlayerWardrobe(): PlayerWardrobe {
  try {
    const raw = localStorage.getItem(WARDROBE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_WARDROBE };
    const parsed = JSON.parse(raw) as Partial<PlayerWardrobe>;
    const slots: [string, string, string] =
      Array.isArray(parsed.weaponSlots) && parsed.weaponSlots.length === 3
        ? [
            getWeaponById(String(parsed.weaponSlots[0])).id,
            getWeaponById(String(parsed.weaponSlots[1])).id,
            getWeaponById(String(parsed.weaponSlots[2])).id,
          ]
        : [...DEFAULT_WARDROBE.weaponSlots];
    return {
      weaponSlots: slots,
      bagId: getBagById(parsed.bagId ?? DEFAULT_WARDROBE.bagId).id,
      helmetId: getHelmetById(parsed.helmetId ?? DEFAULT_WARDROBE.helmetId).id,
      armorId: getArmorById(parsed.armorId ?? DEFAULT_WARDROBE.armorId).id,
      glooSkinId: getGlooSkinById(parsed.glooSkinId ?? DEFAULT_WARDROBE.glooSkinId).id,
      outfitId: getOutfitById(parsed.outfitId ?? DEFAULT_WARDROBE.outfitId).id,
      equippedEmotes:
        Array.isArray(parsed.equippedEmotes) && parsed.equippedEmotes.length > 0
          ? parsed.equippedEmotes.slice(0, 6)
          : [...DEFAULT_WARDROBE.equippedEmotes],
    };
  } catch {
    return { ...DEFAULT_WARDROBE };
  }
}

export function savePlayerWardrobe(w: PlayerWardrobe): void {
  try {
    localStorage.setItem(WARDROBE_STORAGE_KEY, JSON.stringify(w));
  } catch {
    // Non-fatal in private browsing
  }
}
