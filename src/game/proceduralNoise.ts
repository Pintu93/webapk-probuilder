import { HALF_WORLD } from './config.ts';

export function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seedInt: number): () => number {
  let a = seedInt >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iz: number, seedInt: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seedInt, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

export function valueNoise2D(x: number, z: number, seedInt: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fz = smoothstep(z - iz);

  const v00 = hash2D(ix, iz, seedInt);
  const v10 = hash2D(ix + 1, iz, seedInt);
  const v01 = hash2D(ix, iz + 1, seedInt);
  const v11 = hash2D(ix + 1, iz + 1, seedInt);

  const nx0 = v00 * (1 - fx) + v10 * fx;
  const nx1 = v01 * (1 - fx) + v11 * fx;
  return nx0 * (1 - fz) + nx1 * fz;
}

export function fbm2D(x: number, z: number, seedInt: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += valueNoise2D(x * freq, z * freq, seedInt + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return value / norm;
}

export interface ProceduralTerrainParams {
  seed: string;
  seedInt: number;
  roughness: number;
  structureDensity: number;
  peakOffsetX: number;
  peakOffsetZ: number;
  ridgeOffsetX: number;
  ridgeOffsetZ: number;
}

export function createTerrainParams(seed: string, roughness = 1.0, structureDensity = 1.0): ProceduralTerrainParams {
  const seedInt = hashSeed(seed || 'MEGA-CG-01');
  const rng = mulberry32(seedInt);
  return {
    seed: seed || 'MEGA-CG-01',
    seedInt,
    roughness: Math.max(0.5, Math.min(2.0, roughness)),
    structureDensity: Math.max(0.5, Math.min(1.8, structureDensity)),
    peakOffsetX: -165 + (rng() - 0.5) * 40,
    peakOffsetZ: -165 + (rng() - 0.5) * 40,
    ridgeOffsetX: 165 + (rng() - 0.5) * 40,
    ridgeOffsetZ: -165 + (rng() - 0.5) * 40,
  };
}

export function sampleProceduralHeight(x: number, z: number, p: ProceduralTerrainParams): number {
  const r = Math.hypot(x, z);
  if (r > HALF_WORLD - 22) return -2.6;

  // Rolling realistic open-world hills and valleys across the 1.28km mega-island
  const macro = (fbm2D(x * 0.0052, z * 0.0052, p.seedInt, 4) - 0.45) * 18 * p.roughness;
  const micro = (fbm2D(x * 0.022 + 11.4, z * 0.022 - 7.2, p.seedInt + 503, 2) - 0.5) * 3.0 * p.roughness;
  let h = 3.2 + macro + micro;

  // Scenic mountain ridges between districts
  const dPeak = Math.hypot(x - p.peakOffsetX, z - p.peakOffsetZ);
  if (dPeak < 95) {
    h += Math.pow(1 - dPeak / 95, 2) * 14.0 * p.roughness;
  }
  const dRidge = Math.hypot(x - p.ridgeOffsetX, z - p.ridgeOffsetZ);
  if (dRidge < 90) {
    h += Math.pow(1 - dRidge / 90, 2) * 12.5 * p.roughness;
  }

  // Smooth elevation along the main connecting highway grid so vehicles cruise smoothly
  if (isProceduralRoad(x, z)) {
    h = h * 0.35 + 2.8 * 0.65;
  }

  // Natural coastal beach taper into turquoise ocean
  if (r > HALF_WORLD - 95) {
    const edgeT = (r - (HALF_WORLD - 95)) / 73;
    h = h * (1 - edgeT) - 2.2 * edgeT;
  }

  return h;
}

/**
 * GTA-style interconnected multi-lane highway network linking all 9 districts:
 * - Central N-S & E-W arterial expressways (x=0, z=0)
 * - Outer 3x3 district boulevard grid (x=±295, z=±295)
 * - Scenic coastal ring highway (radius ~415)
 */
export function isProceduralRoad(x: number, z: number): boolean {
  const r = Math.hypot(x, z);
  if (r > HALF_WORLD - 92) return false;

  // Central cross expressways linking Clock Tower to Peak, Shipyard Swamp, Factory, Harbor Mill
  if (Math.abs(x) < 6.5 && Math.abs(z) < 340) return true;
  if (Math.abs(z) < 6.5 && Math.abs(x) < 340) return true;

  // Perimeter district avenues linking outer 8 districts in a grand loop
  if (Math.abs(Math.abs(x) - 295) < 6.2 && Math.abs(z) < 310) return true;
  if (Math.abs(Math.abs(z) - 295) < 6.2 && Math.abs(x) < 310) return true;

  // Scenic circular highway ring
  if (Math.abs(r - 172) < 5.5) return true;

  return false;
}
