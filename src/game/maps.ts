import * as THREE from 'three';
import { textureLib } from './textures.ts';
import { sampleProceduralHeight, type ProceduralTerrainParams } from './proceduralNoise.ts';
import type { BiomeId } from '../lib/firestoreStore.ts';
import type { LandmarkDef } from './config.ts';
import { buildIconicMapLandmarks, buildRailwayNetwork } from './worldLandmarks.ts';

export type GameMapId =
  | 'shipwreck_canyon'
  | 'factory'
  | 'mill'
  | 'clock_tower'
  | 'rim_nam'
  | 'flooded_depot'
  | 'peak_manor'
  | 'power_plant'
  | 'coastal_base';

export interface MapCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
}

export interface GameMapDef {
  id: GameMapId;
  name: string;
  subtitle: string;
  tag: string;
  imageUrl: string;
  defaultBiome: BiomeId;
  defaultSeed: string;
  description: string;
  /** Geographic center of this district inside the ONE unified 1280m x 1280m Mega-Island */
  centerX: number;
  centerZ: number;
  /** Spawn offset relative to (centerX, centerZ) */
  spawnX: number;
  spawnZ: number;
  landmarks: LandmarkDef[];
}

/**
 * ALL 9 MAPS UNIFIED INTO ONE MASSIVE 1.28KM GTA-STYLE OPEN WORLD:
 *
 *  NW: MILL (-295,-295)      N: PEAK MANOR (0,-295)       NE: POWER PLANT (+295,-295)
 *   W: FACTORY (-295,0)      C: CLOCK TOWER (0,0)          E: HARBOR MILL (+295,0)
 *  SW: SHIPWRECK (-295,+295) S: SHIPYARD SWAMP (0,+295)   SE: RIM NAM (+295,+295)
 */
export const GAME_MAPS: GameMapDef[] = [
  {
    id: 'clock_tower',
    name: 'CLOCK TOWER',
    subtitle: 'Central Citadel',
    tag: 'CENTER',
    imageUrl: '/assets/aistudio/download__74__f18a971e.png',
    defaultBiome: 'canyon_gold',
    defaultSeed: 'MEGA-CG-01',
    description: 'Central sandstone Clock Tower plaza linking every highway across the mega-island.',
    centerX: 0,
    centerZ: 0,
    spawnX: 0,
    spawnZ: 42,
    landmarks: [
      { name: 'CLOCK TOWER', x: -12, z: -18, loreTag: 'Towering sandstone belfry and central plaza' },
      { name: 'CITADEL HALL', x: 14, z: -14, loreTag: 'Pitched-roof manor house and grand stairs' },
      { name: 'OBSERVATION PAD', x: 0, z: 24, loreTag: 'Elevated circular steel overlook tank' },
    ],
  },
  {
    id: 'peak_manor',
    name: 'PEAK MANOR',
    subtitle: 'North Estate',
    tag: 'NORTH',
    imageUrl: '/assets/aistudio/download__73__fd60b691.png',
    defaultBiome: 'canyon_gold',
    defaultSeed: 'PEAK-73',
    description: 'Hilltop terracotta Mediterranean villa, boxwood hedge maze, and twin swimming pools.',
    centerX: 0,
    centerZ: -295,
    spawnX: 0,
    spawnZ: -252,
    landmarks: [
      { name: 'GRAND MANOR', x: 0, z: -315, loreTag: 'Colonnaded hilltop estate with terracotta roof' },
      { name: 'HEDGE MAZE', x: 0, z: -283, loreTag: 'Geometric boxwood labyrinth for close-quarters combat' },
      { name: 'TWIN POOLS', x: 26, z: -309, loreTag: 'Sunlit walled turquoise courtyard pools' },
    ],
  },
  {
    id: 'factory',
    name: 'FACTORY',
    subtitle: 'West Foundry',
    tag: 'WEST',
    imageUrl: '/assets/aistudio/download__71__192bc27f.png',
    defaultBiome: 'canyon_gold',
    defaultSeed: 'FACTORY-71',
    description: 'Multi-story concrete foundry hall, quad steel fuel silos, pipelines, and gantry cranes.',
    centerX: -295,
    centerZ: 0,
    spawnX: -295,
    spawnZ: 44,
    landmarks: [
      { name: 'MAIN FACTORY', x: -295, z: -18, loreTag: 'Three-story concrete foundry and rooftop tanks' },
      { name: 'FUEL SILOS', x: -321, z: -14, loreTag: 'Quad storage tanks linked by pipeline walkways' },
      { name: 'GANTRY YARD', x: -267, z: -16, loreTag: 'Heavy overhead rail cranes and loading pad' },
    ],
  },
  {
    id: 'mill',
    name: 'MILL',
    subtitle: 'NW Fortress',
    tag: 'NORTH-WEST',
    imageUrl: '/assets/aistudio/download__70__38b12db9.png',
    defaultBiome: 'monsoon_lush',
    defaultSeed: 'MILL-70',
    description: 'Tiered mountain concrete fortress, curved approach highway, hangars, and pine ridges.',
    centerX: -295,
    centerZ: -295,
    spawnX: -295,
    spawnZ: -252,
    landmarks: [
      { name: 'UPPER MILL', x: -295, z: -317, loreTag: 'Elevated concrete logistics deck and truck bay' },
      { name: 'ROOFTOP CABINS', x: -311, z: -285, loreTag: 'Corrugated hangar roof with twin guard cabins' },
    ],
  },
  {
    id: 'power_plant',
    name: 'POWER PLANT',
    subtitle: 'NE Reactors',
    tag: 'NORTH-EAST',
    imageUrl: '/assets/aistudio/download__72__8bd12b99.png',
    defaultBiome: 'monsoon_lush',
    defaultSeed: 'POWER-72',
    description: 'Colossal twin hyperbolic cooling towers, lattice tower crane, yellow gantry, and turbine hall.',
    centerX: 295,
    centerZ: -295,
    spawnX: 295,
    spawnZ: -250,
    landmarks: [
      { name: 'COOLING TOWERS', x: 281, z: -333, loreTag: 'Twin hyperbolic concrete reactor towers' },
      { name: 'TURBINE HALL', x: 295, z: -309, loreTag: 'Central generator complex and lattice crane' },
    ],
  },
  {
    id: 'coastal_base',
    name: 'HARBOR MILL',
    subtitle: 'East Cliff Base',
    tag: 'EAST',
    imageUrl: '/assets/aistudio/download__68__84ed6eb9.png',
    defaultBiome: 'canyon_gold',
    defaultSeed: 'COAST-68',
    description: 'Stepped ochre-concrete cliffside depot overlooking vivid blue ocean with blue containers.',
    centerX: 295,
    centerZ: 0,
    spawnX: 295,
    spawnZ: 44,
    landmarks: [
      { name: 'HARBOR STAIRS', x: 295, z: -8, loreTag: 'Wide stepped concrete deck linking upper & lower pads' },
      { name: 'CONTAINER APRON', x: 312, z: 4, loreTag: 'Cliff-edge storage hangar and blue container row' },
    ],
  },
  {
    id: 'shipwreck_canyon',
    name: 'SHIPWRECK CANYON',
    subtitle: 'SW Corsair Cove',
    tag: 'SOUTH-WEST',
    imageUrl: '/assets/aistudio/download__66__5830c353.png',
    defaultBiome: 'ember_dusk',
    defaultSeed: 'CORSAIR-66',
    description: 'Beached wooden pirate galleon, river docks, red sandstone canyon walls, and palm shore.',
    centerX: -295,
    centerZ: 295,
    spawnX: -295,
    spawnZ: 334,
    landmarks: [
      { name: 'GALLEON WRECK', x: -295, z: 277, loreTag: 'Grounded corsair hull in the canyon channel' },
      { name: 'RIVER DOCKS', x: -271, z: 287, loreTag: 'Timber jetties and smuggler supply crates' },
    ],
  },
  {
    id: 'flooded_depot',
    name: 'SHIPYARD SWAMP',
    subtitle: 'South Depot',
    tag: 'SOUTH',
    imageUrl: '/assets/aistudio/download__69__5b87cecd.png',
    defaultBiome: 'monsoon_lush',
    defaultSeed: 'DEPOT-69',
    description: 'Flooded muddy industrial courtyard, grand concrete steps, skylit warehouses, and cyan containers.',
    centerX: 0,
    centerZ: 295,
    spawnX: 0,
    spawnZ: 336,
    landmarks: [
      { name: 'FLOODED YARD', x: 0, z: 283, loreTag: 'Waterlogged container arena with drum cover' },
      { name: 'WEST HANGAR', x: -24, z: 275, loreTag: 'Elevated warehouse atop the concrete steps' },
    ],
  },
  {
    id: 'rim_nam',
    name: 'RIM NAM VILLAGE',
    subtitle: 'SE Stilt Harbor',
    tag: 'SOUTH-EAST',
    imageUrl: '/assets/aistudio/download__67__9e812045.png',
    defaultBiome: 'canyon_gold',
    defaultSeed: 'RIMNAM-67',
    description: 'Interconnected timber boardwalks over turquoise water, stilt houses, boats, and sandy palms.',
    centerX: 295,
    centerZ: 295,
    spawnX: 270,
    spawnZ: 336,
    landmarks: [
      { name: 'STILT PIER', x: 295, z: 281, loreTag: 'Wooden pier network spanning the turquoise cove' },
      { name: 'HARBOR HOUSE', x: 271, z: 291, loreTag: 'Two-story coastal warehouse on concrete quay' },
    ],
  },
];

export function getMapDef(id: GameMapId): GameMapDef {
  return GAME_MAPS.find((m) => m.id === id) ?? GAME_MAPS[0];
}

/**
 * Unified Mega-World terrain heightmap sampler: sculpts ALL 9 iconic districts
 * simultaneously on one massive 1.28km open-world island!
 */
export function sampleMapTerrainHeight(
  x: number,
  z: number,
  p: ProceduralTerrainParams,
  _activeDropId?: GameMapId
): number {
  let h = sampleProceduralHeight(x, z, p);

  for (let i = 0; i < GAME_MAPS.length; i++) {
    const m = GAME_MAPS[i];
    const lx = x - m.centerX;
    const lz = z - m.centerZ;
    const dist = Math.hypot(lx, lz + 10);
    if (dist > 82) continue;

    if (m.id === 'shipwreck_canyon') {
      const channelDist = Math.abs(lz + 18 + Math.sin(lx * 0.04) * 4.5);
      if (channelDist < 14 && Math.abs(lx) < 70) {
        const f = 1 - channelDist / 14;
        h = h * (1 - f) + -0.95 * f;
      } else if (dist < 62) {
        const f = Math.max(0, Math.min(1, 1 - Math.max(0, dist - 42) / 20));
        h = h * (1 - f) + 3.2 * f;
      }
    } else if (m.id === 'rim_nam') {
      const coveDist = Math.hypot(lx - 6, lz + 14);
      if (coveDist < 38) {
        const f = Math.max(0, 1 - coveDist / 38);
        h = h * (1 - f) + -1.25 * f;
      } else if (dist < 64) {
        const f = Math.max(0, Math.min(1, 1 - Math.max(0, dist - 46) / 18));
        h = h * (1 - f) + 1.8 * f;
      }
    } else if (m.id === 'peak_manor') {
      if (dist < 68) {
        const f = Math.max(0, Math.min(1, 1 - Math.max(0, dist - 44) / 24));
        h = h * (1 - f) + 8.2 * f;
      }
    } else {
      const padY = m.id === 'mill' || m.id === 'coastal_base' ? 5.2 : 2.8;
      if (dist < 66) {
        const f = Math.max(0, Math.min(1, 1 - Math.max(0, dist - 44) / 22));
        h = h * (1 - f) + padY * f;
      }
    }
  }

  return h;
}

function buildSkylitHangar(
  w: number,
  h: number,
  d: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  darkMat: THREE.Material,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  g.add(body);

  const roofL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.35, d + 0.6), roofMat);
  roofL.position.set(-w * 0.25, h + 0.9, 0);
  roofL.rotation.z = 0.26;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.35, d + 0.6), roofMat);
  roofR.position.set(w * 0.25, h + 0.9, 0);
  roofR.rotation.z = -0.26;
  g.add(roofL, roofR);

  for (let s = -1; s <= 1; s++) {
    const sk = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 0.4, d * 0.2), darkMat);
    sk.position.set(0, h + 1.35, s * (d * 0.28));
    g.add(sk);
  }

  const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, h * 0.68, d + 0.14), darkMat);
  door.position.set(0, h * 0.34, 0);
  g.add(door);

  return g;
}

function buildShippingContainer(colorHex: number, metalTex: THREE.Texture, castShadow: boolean): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.7, 6.2),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      map: metalTex,
      roughness: 0.48,
      metalness: 0.42,
    })
  );
  m.position.y = 1.35;
  m.castShadow = castShadow;
  m.receiveShadow = true;
  return m;
}

function buildGantryCrane(colorHex: number, span: number, height: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.58 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.55 });

  [-span / 2, span / 2].forEach((lx) => {
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, height, 0.7), mat);
    leg1.position.set(lx, height / 2, -1.2);
    leg1.rotation.x = 0.12;
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, height, 0.7), mat);
    leg2.position.set(lx, height / 2, 1.2);
    leg2.rotation.x = -0.12;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 4.2), dark);
    foot.position.set(lx, 0.25, 0);
    g.add(leg1, leg2, foot);
  });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 6, 1.3, 2.4), mat);
  beam.position.set(0, height + 0.4, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 2.8), dark);
  cab.position.set(span * 0.15, height + 1.4, 0);
  g.add(beam, cab);
  return g;
}

function buildPalmTree(x: number, y: number, z: number, height: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const trunkMat = new THREE.MeshStandardMaterial({ map: textureLib.getBarkTex(), color: 0x6b4f39, roughness: 0.94 });
  const leafMat = new THREE.MeshStandardMaterial({ map: textureLib.getFoliageTex(), color: 0x345926, roughness: 0.82 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, height, 8), trunkMat);
  trunk.position.y = height / 2;
  trunk.rotation.z = 0.08;
  g.add(trunk);

  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 3.6), leafMat);
    frond.position.set(Math.sin(ang) * 1.45 + 0.3, height - 0.1, Math.cos(ang) * 1.45);
    frond.rotation.y = ang;
    frond.rotation.x = 0.36;
    g.add(frond);
  }
  return g;
}

function buildSingleDistrict(
  mapDef: GameMapDef,
  p: ProceduralTerrainParams,
  isSoftwareGl: boolean,
  mats: {
    concreteMat: THREE.MeshStandardMaterial;
    warmStoneMat: THREE.MeshStandardMaterial;
    darkMetalMat: THREE.MeshStandardMaterial;
    roofGreyMat: THREE.MeshStandardMaterial;
    woodMat: THREE.MeshStandardMaterial;
    weatheredWoodMat: THREE.MeshStandardMaterial;
    terracottaMat: THREE.MeshStandardMaterial;
    waterMat: THREE.MeshStandardMaterial;
    corrugatedTex: THREE.CanvasTexture;
  }
): { group: THREE.Group; colliders: MapCollider[] } {
  const group = new THREE.Group();
  group.position.set(mapDef.centerX, 0, mapDef.centerZ);
  const colliders: MapCollider[] = [];
  const castShadow = !isSoftwareGl;
  const mapId = mapDef.id;
  const ox = mapDef.centerX;
  const oz = mapDef.centerZ;

  const hAt = (lx: number, lz: number) => sampleMapTerrainHeight(ox + lx, oz + lz, p);
  const addBoxCollider = (lx: number, lz: number, w: number, d: number, h: number) => {
    colliders.push({ x: ox + lx, z: oz + lz, halfW: w / 2 + 0.5, halfD: d / 2 + 0.5, height: h });
  };

  const {
    concreteMat,
    warmStoneMat,
    darkMetalMat,
    roofGreyMat,
    woodMat,
    weatheredWoodMat,
    terracottaMat,
    waterMat,
    corrugatedTex,
  } = mats;

  // ==================== 1. SHIPWRECK CANYON ====================
  if (mapId === 'shipwreck_canyon') {
    const canal = new THREE.Mesh(new THREE.PlaneGeometry(148, 26), waterMat);
    canal.rotation.x = -Math.PI / 2;
    canal.position.set(0, -0.1, -18);
    group.add(canal);

    const ship = new THREE.Group();
    ship.position.set(-4, 0.25, -18);
    ship.rotation.y = 0.22;
    ship.rotation.z = -0.07;

    const hullLower = new THREE.Mesh(new THREE.BoxGeometry(26, 4.4, 8.5), weatheredWoodMat);
    hullLower.position.y = 2.2;
    hullLower.castShadow = castShadow;
    const hullUpper = new THREE.Mesh(new THREE.BoxGeometry(29, 3.2, 9.6), woodMat);
    hullUpper.position.y = 5.4;
    hullUpper.castShadow = castShadow;
    const stern = new THREE.Mesh(new THREE.BoxGeometry(9.5, 4.8, 9.2), weatheredWoodMat);
    stern.position.set(11.5, 7.6, 0);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(4.8, 10, 4), weatheredWoodMat);
    prow.rotation.z = Math.PI / 2;
    prow.rotation.x = Math.PI / 4;
    prow.position.set(-16.5, 5.2, 0);
    const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 11, 8), woodMat);
    bowsprit.rotation.z = Math.PI / 2 - 0.35;
    bowsprit.position.set(-20.5, 8.2, 0);
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(29.4, 0.65, 9.8),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38, metalness: 0.62 })
    );
    trim.position.y = 4.6;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 12, 8), weatheredWoodMat);
    mast.position.set(-1, 11.8, 0);
    mast.rotation.z = 0.14;
    ship.add(hullLower, hullUpper, stern, prow, bowsprit, trim, mast);
    group.add(ship);
    addBoxCollider(-4, -18, 28, 10, 9);

    const dock = new THREE.Mesh(new THREE.BoxGeometry(24, 0.6, 8), woodMat);
    dock.position.set(14, 0.72, -7);
    dock.receiveShadow = true;
    group.add(dock);

    const fortY = hAt(34, 12);
    const fort = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 9), warmStoneMat);
    fort.position.set(34, fortY + 2.6, 12);
    fort.castShadow = castShadow;
    group.add(fort);
    addBoxCollider(34, 12, 11, 9, 5.5);

    const mesaL = new THREE.Mesh(new THREE.BoxGeometry(44, 22, 22), warmStoneMat);
    mesaL.position.set(-46, 9, -46);
    const mesaR = new THREE.Mesh(new THREE.BoxGeometry(42, 24, 24), warmStoneMat);
    mesaR.position.set(52, 10, -44);
    group.add(mesaL, mesaR);

    [
      { x: 22, z: 22 },
      { x: 28, z: 26 },
      { x: -24, z: 18 },
      { x: -34, z: 26 },
    ].forEach((pt) => group.add(buildPalmTree(pt.x, hAt(pt.x, pt.z), pt.z, 9.2)));
  }

  // ==================== 2. FACTORY ====================
  else if (mapId === 'factory') {
    const baseY = hAt(0, -18);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(82, 0.5, 68), concreteMat);
    slab.position.set(0, baseY + 0.1, -10);
    slab.receiveShadow = true;
    group.add(slab);

    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(18, 13.5, 36), concreteMat);
    mainHall.position.set(0, baseY + 6.75, -18);
    mainHall.castShadow = castShadow;
    mainHall.receiveShadow = true;
    group.add(mainHall);
    addBoxCollider(0, -18, 18, 36, 14);

    const winBand = new THREE.Mesh(new THREE.BoxGeometry(18.3, 1.4, 34), darkMetalMat);
    winBand.position.set(0, baseY + 9.5, -18);
    const winBand2 = winBand.clone();
    winBand2.position.y = baseY + 5.2;
    const tank1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.5, 4.2), roofGreyMat);
    tank1.position.set(-2.5, baseY + 15.8, -30);
    const tank2 = tank1.clone();
    tank2.position.x = 2.5;
    group.add(winBand, winBand2, tank1, tank2);

    const siloMat = new THREE.MeshStandardMaterial({ color: 0xa1acb8, roughness: 0.3, metalness: 0.78 });
    [
      { x: -24, z: -24 },
      { x: -24, z: -10 },
      { x: -15, z: -24 },
      { x: -15, z: -10 },
    ].forEach((sc) => {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 5.4, 18), siloMat);
      silo.position.set(sc.x, baseY + 2.7, sc.z);
      silo.castShadow = castShadow;
      group.add(silo);
      addBoxCollider(sc.x, sc.z, 7.6, 7.6, 5.5);
    });

    const pipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 22, 8), darkMetalMat);
    pipe1.rotation.z = Math.PI / 2;
    pipe1.position.set(-16, baseY + 4.4, -10);
    const pipe2 = pipe1.clone();
    pipe2.position.z = -24;
    group.add(pipe1, pipe2);

    const crane1 = buildGantryCrane(0x786744, 16, 9.5);
    crane1.position.set(24, baseY + 0.25, -10);
    const crane2 = buildGantryCrane(0x786744, 16, 9.5);
    crane2.position.set(24, baseY + 0.25, -26);
    group.add(crane1, crane2);

    const annex = new THREE.Mesh(new THREE.BoxGeometry(14, 5.2, 11), concreteMat);
    annex.position.set(4, baseY + 2.6, 12);
    annex.castShadow = castShadow;
    group.add(annex);
    addBoxCollider(4, 12, 14, 11, 5.5);
  }

  // ==================== 3. MILL ====================
  else if (mapId === 'mill') {
    const baseY = hAt(0, -14);
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(68, 4.8, 44), concreteMat);
    tier1.position.set(0, baseY + 1.8, -18);
    tier1.receiveShadow = true;
    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(36, 3.6, 26), concreteMat);
    tier2.position.set(14, baseY + 5.6, -24);
    tier2.receiveShadow = true;
    group.add(tier1, tier2);

    const upperBay = buildSkylitHangar(16, 6.2, 18, concreteMat, roofGreyMat, darkMetalMat, castShadow);
    upperBay.position.set(16, baseY + 7.4, -24);
    group.add(upperBay);
    addBoxCollider(16, -24, 16, 18, 14);

    const westBay = buildSkylitHangar(15, 5.8, 16, concreteMat, roofGreyMat, darkMetalMat, castShadow);
    westBay.position.set(-22, baseY + 4.2, -16);
    group.add(westBay);
    addBoxCollider(-22, -16, 15, 16, 10);

    const lowerRoof = new THREE.Mesh(new THREE.BoxGeometry(38, 4.2, 18), concreteMat);
    lowerRoof.position.set(-4, baseY + 2.1, 14);
    lowerRoof.castShadow = castShadow;
    const cabin1 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 8.5), darkMetalMat);
    cabin1.position.set(4, baseY + 5.8, 10);
    const cabin2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.2, 7.2), darkMetalMat);
    cabin2.position.set(6, baseY + 5.8, 20);
    group.add(lowerRoof, cabin1, cabin2);
    addBoxCollider(-4, 14, 38, 18, 5);

    const roadRamp = new THREE.Mesh(new THREE.BoxGeometry(10, 1.2, 42), darkMetalMat);
    roadRamp.position.set(-38, baseY + 1.4, 8);
    roadRamp.rotation.y = 0.25;
    group.add(roadRamp);
  }

  // ==================== 4. CLOCK TOWER ====================
  else if (mapId === 'clock_tower') {
    const baseY = hAt(0, -14);
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(64, 1.8, 52), concreteMat);
    plaza.position.set(0, baseY + 0.9, -14);
    plaza.receiveShadow = true;
    group.add(plaza);

    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(16, 0.36, 1.4), concreteMat);
      step.position.set(0, baseY + 0.18 + s * 0.36, 14 - s * 1.1);
      group.add(step);
    }

    const towerGroup = new THREE.Group();
    towerGroup.position.set(-12, baseY + 1.8, -18);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(6.8, 21, 6.8), warmStoneMat);
    shaft.position.y = 10.5;
    shaft.castShadow = castShadow;
    const belfry = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 5.6), darkMetalMat);
    belfry.position.y = 23.4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 8.8, 4), darkMetalMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 30.2;

    const faceMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    [
      { x: 0, z: 3.46, ry: 0 },
      { x: 0, z: -3.46, ry: Math.PI },
      { x: 3.46, z: 0, ry: Math.PI / 2 },
      { x: -3.46, z: 0, ry: -Math.PI / 2 },
    ].forEach((fp) => {
      const dial = new THREE.Mesh(new THREE.CircleGeometry(1.78, 16), faceMat);
      dial.position.set(fp.x, 17.2, fp.z);
      dial.rotation.y = fp.ry;
      towerGroup.add(dial);
    });
    towerGroup.add(shaft, belfry, spire);
    group.add(towerGroup);
    addBoxCollider(-12, -18, 7.2, 7.2, 24);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(14, 7.5, 16), concreteMat);
    hall.position.set(14, baseY + 5.5, -14);
    hall.castShadow = castShadow;
    const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(11.5, 6.2, 4), terracottaMat);
    hallRoof.rotation.y = Math.PI / 4;
    hallRoof.position.set(14, baseY + 12.2, -14);
    group.add(hall, hallRoof);
    addBoxCollider(14, -14, 14, 16, 12);

    const cottage = new THREE.Mesh(new THREE.BoxGeometry(11, 5.4, 9), warmStoneMat);
    cottage.position.set(28, baseY + 4.4, -2);
    const cottageRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 4, 4), terracottaMat);
    cottageRoof.rotation.y = Math.PI / 4;
    cottageRoof.position.set(28, baseY + 9.1, -2);
    group.add(cottage, cottageRoof);
    addBoxCollider(28, -2, 11, 9, 8);

    const obsTank = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 4.8, 24), darkMetalMat);
    obsTank.position.set(0, baseY + 2.4, 24);
    const obsRail = new THREE.Mesh(new THREE.TorusGeometry(7.1, 0.14, 8, 28), roofGreyMat);
    obsRail.rotation.x = Math.PI / 2;
    obsRail.position.set(0, baseY + 5.4, 24);
    group.add(obsTank, obsRail);
    addBoxCollider(0, 24, 14, 14, 5);
  }

  // ==================== 5. RIM NAM VILLAGE ====================
  else if (mapId === 'rim_nam') {
    const lagoon = new THREE.Mesh(new THREE.CircleGeometry(46, 32), waterMat);
    lagoon.rotation.x = -Math.PI / 2;
    lagoon.position.set(6, -0.08, -14);
    group.add(lagoon);

    [
      { x: 0, z: -14, w: 46, d: 5.5 },
      { x: 14, z: -14, w: 5.5, d: 44 },
      { x: -8, z: -26, w: 32, d: 5 },
      { x: 26, z: -26, w: 18, d: 6 },
    ].forEach((ps) => {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(ps.w, 0.5, ps.d), woodMat);
      deck.position.set(ps.x, 1.35, ps.z);
      deck.receiveShadow = true;
      group.add(deck);
      for (let px = -ps.w / 2 + 2; px <= ps.w / 2 - 2; px += 7) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.2, 6), weatheredWoodMat);
        post.position.set(ps.x + px, 0, ps.z);
        group.add(post);
      }
    });

    const quay = new THREE.Mesh(new THREE.BoxGeometry(19, 2.2, 16), concreteMat);
    quay.position.set(-22, 0.9, -4);
    const house = new THREE.Mesh(
      new THREE.BoxGeometry(14, 5.8, 10),
      new THREE.MeshStandardMaterial({ color: 0x6b7c59, map: textureLib.getBuildingWallTex(), roughness: 0.84 })
    );
    house.position.set(-22, 4.8, -4);
    house.castShadow = castShadow;
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4.2, 4), weatheredWoodMat);
    hRoof.rotation.y = Math.PI / 4;
    hRoof.position.set(-22, 9.8, -4);
    group.add(quay, house, hRoof);
    addBoxCollider(-22, -4, 14, 10, 8);

    [
      { x: 12, z: -36 },
      { x: 28, z: -12 },
    ].forEach((sh) => {
      const shack = new THREE.Mesh(new THREE.BoxGeometry(7.5, 4.2, 6.5), woodMat);
      shack.position.set(sh.x, 3.6, sh.z);
      shack.castShadow = castShadow;
      const sRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4), weatheredWoodMat);
      sRoof.rotation.y = Math.PI / 4;
      sRoof.position.set(sh.x, 7.1, sh.z);
      group.add(shack, sRoof);
      addBoxCollider(sh.x, sh.z, 7.5, 6.5, 6);
    });

    const boatMat = new THREE.MeshStandardMaterial({ color: 0x264b75, roughness: 0.42, metalness: 0.18 });
    [
      { x: -4, z: -6, ry: 0.4 },
      { x: 20, z: -4, ry: -0.6 },
      { x: 4, z: -22, ry: 1.1 },
    ].forEach((b) => {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 4.8), boatMat);
      hull.position.set(b.x, 0.22, b.z);
      hull.rotation.y = b.ry;
      group.add(hull);
    });

    [
      { x: -34, z: 16 },
      { x: -40, z: 22 },
      { x: -30, z: 28 },
    ].forEach((pt) => group.add(buildPalmTree(pt.x, hAt(pt.x, pt.z), pt.z, 9.0)));
  }

  // ==================== 6. SHIPYARD SWAMP ====================
  else if (mapId === 'flooded_depot') {
    const baseY = hAt(0, -12);
    const swampWater = new THREE.Mesh(
      new THREE.PlaneGeometry(62, 54),
      new THREE.MeshStandardMaterial({
        color: 0x483828,
        bumpMap: textureLib.getWaterBumpTex(),
        bumpScale: 0.18,
        roughness: 0.24,
        metalness: 0.25,
      })
    );
    swampWater.rotation.x = -Math.PI / 2;
    swampWater.position.set(0, baseY + 0.12, -10);
    group.add(swampWater);

    const westDeck = new THREE.Mesh(new THREE.BoxGeometry(24, 3.4, 34), concreteMat);
    westDeck.position.set(-22, baseY + 1.7, -18);
    westDeck.receiveShadow = true;
    group.add(westDeck);

    for (let s = 0; s < 6; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 11), concreteMat);
      step.position.set(-9.5 + s * 1.0, baseY + 3.0 - s * 0.52, -16);
      group.add(step);
    }

    const westHangar = buildSkylitHangar(16, 6.2, 24, concreteMat, roofGreyMat, darkMetalMat, castShadow);
    westHangar.position.set(-23, baseY + 3.4, -20);
    group.add(westHangar);
    addBoxCollider(-23, -20, 16, 24, 10);

    const eastHangar = buildSkylitHangar(16, 6.8, 26, concreteMat, roofGreyMat, darkMetalMat, castShadow);
    eastHangar.position.set(24, baseY + 0.1, -10);
    group.add(eastHangar);
    addBoxCollider(24, -10, 16, 26, 8);

    [
      { x: 4, z: -18, ry: 0 },
      { x: 2, z: -4, ry: Math.PI / 2 },
      { x: -3, z: 6, ry: 0.15 },
    ].forEach((c) => {
      const box = buildShippingContainer(0x2b5d7a, corrugatedTex, castShadow);
      box.position.set(c.x, baseY + 1.35, c.z);
      box.rotation.y = c.ry;
      group.add(box);
      addBoxCollider(c.x, c.z, 3.2, 6.2, 3);
    });
  }

  // ==================== 7. PEAK MANOR ====================
  else if (mapId === 'peak_manor') {
    const baseY = hAt(0, -12);
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(64, 0.6, 56), concreteMat);
    terrace.position.set(0, baseY + 0.2, -6);
    terrace.receiveShadow = true;
    group.add(terrace);

    const manor = new THREE.Mesh(new THREE.BoxGeometry(24, 7.6, 18), warmStoneMat);
    manor.position.set(0, baseY + 3.8, -20);
    manor.castShadow = castShadow;
    manor.receiveShadow = true;
    const manorRoof = new THREE.Mesh(new THREE.ConeGeometry(18.5, 5.4, 4), terracottaMat);
    manorRoof.rotation.y = Math.PI / 4;
    manorRoof.scale.set(1.22, 1, 0.94);
    manorRoof.position.set(0, baseY + 10.2, -20);
    group.add(manor, manorRoof);
    addBoxCollider(0, -20, 24, 18, 10);

    for (let px = -9; px <= 9; px += 4.5) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 6.8, 10), concreteMat);
      col.position.set(px, baseY + 3.4, -10.5);
      group.add(col);
    }

    const hedgeMat = new THREE.MeshStandardMaterial({ map: textureLib.getFoliageTex(), color: 0x2f4d25, roughness: 0.92 });
    [
      { x: 0, z: 22, w: 20, d: 1.8 },
      { x: -10, z: 12, w: 1.8, d: 20 },
      { x: 10, z: 12, w: 1.8, d: 20 },
      { x: -4.5, z: 2, w: 10, d: 1.8 },
      { x: 4.5, z: 2, w: 10, d: 1.8 },
      { x: 0, z: 17, w: 12, d: 1.6 },
      { x: -5.5, z: 12, w: 1.6, d: 11 },
      { x: 5.5, z: 12, w: 1.6, d: 11 },
      { x: 0, z: 12, w: 4.5, d: 4.5 },
    ].forEach((mw) => {
      const hMesh = new THREE.Mesh(new THREE.BoxGeometry(mw.w, 2.2, mw.d), hedgeMat);
      hMesh.position.set(mw.x, baseY + 1.1, mw.z);
      hMesh.castShadow = castShadow;
      group.add(hMesh);
      addBoxCollider(mw.x, mw.z, mw.w, mw.d, 2.4);
    });

    [-25, 25].forEach((sideX) => {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 18), concreteMat);
      deck.position.set(sideX, baseY + 0.4, -14);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 12.5), waterMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(sideX, baseY + 0.86, -14);
      const wallBack = new THREE.Mesh(new THREE.BoxGeometry(14, 2.4, 0.8), warmStoneMat);
      wallBack.position.set(sideX, baseY + 1.2, -23);
      group.add(deck, pool, wallBack);
    });
  }

  // ==================== 8. POWER PLANT ====================
  else if (mapId === 'power_plant') {
    const baseY = hAt(0, -14);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(86, 0.5, 78), darkMetalMat);
    pad.position.set(0, baseY + 0.1, -14);
    pad.receiveShadow = true;
    group.add(pad);

    const lathePts = [
      new THREE.Vector2(9.2, 0),
      new THREE.Vector2(7.6, 8),
      new THREE.Vector2(6.1, 18),
      new THREE.Vector2(6.4, 24),
      new THREE.Vector2(7.2, 30),
    ];
    const towerGeo = new THREE.LatheGeometry(lathePts, 24);
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x8a929b,
      map: textureLib.getBuildingWallTex(),
      roughness: 0.86,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    [-16, 6].forEach((tx) => {
      const tMesh = new THREE.Mesh(towerGeo, towerMat);
      tMesh.position.set(tx, baseY + 0.2, -38);
      tMesh.castShadow = castShadow;
      tMesh.receiveShadow = true;
      group.add(tMesh);
      addBoxCollider(tx, -38, 17, 17, 30);
    });

    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xa64b22, roughness: 0.56, metalness: 0.42 });
    const craneMast = new THREE.Mesh(new THREE.BoxGeometry(1.4, 24, 1.4), orangeMat);
    craneMast.position.set(-14, baseY + 12, -20);
    const craneJib = new THREE.Mesh(new THREE.BoxGeometry(20, 1.2, 1.2), orangeMat);
    craneJib.position.set(-8, baseY + 23, -20);
    group.add(craneMast, craneJib);

    const yellowGantry = buildGantryCrane(0xa8822a, 18, 9.5);
    yellowGantry.position.set(22, baseY + 0.25, -24);
    group.add(yellowGantry);

    const turbine = buildSkylitHangar(14, 7.2, 18, warmStoneMat, darkMetalMat, darkMetalMat, castShadow);
    turbine.position.set(-2, baseY + 0.2, -12);
    group.add(turbine);
    addBoxCollider(-2, -12, 14, 18, 8);

    const southHangar = buildSkylitHangar(16, 6.2, 20, concreteMat, roofGreyMat, darkMetalMat, castShadow);
    southHangar.position.set(6, baseY + 0.2, 14);
    group.add(southHangar);
    addBoxCollider(6, 14, 16, 20, 7);

    const eastHangar = buildSkylitHangar(14, 5.8, 18, concreteMat, roofGreyMat, darkMetalMat, castShadow);
    eastHangar.position.set(30, baseY + 0.2, -6);
    group.add(eastHangar);
    addBoxCollider(30, -6, 14, 18, 7);

    const c1 = buildShippingContainer(0x27476e, corrugatedTex, castShadow);
    c1.position.set(-14, baseY + 1.4, 14);
    const c2 = buildShippingContainer(0x27476e, corrugatedTex, castShadow);
    c2.position.set(-14, baseY + 1.4, 21);
    group.add(c1, c2);
    addBoxCollider(-14, 14, 3, 6.5, 3);
    addBoxCollider(-14, 21, 3, 6.5, 3);
  }

  // ==================== 9. HARBOR MILL ====================
  else if (mapId === 'coastal_base') {
    const baseY = hAt(0, -10);
    const ochreMat = new THREE.MeshStandardMaterial({
      color: 0xd6b97b,
      map: textureLib.getBuildingWallTex(),
      roughness: 0.86,
      metalness: 0.05,
    });
    const lowerApron = new THREE.Mesh(new THREE.BoxGeometry(74, 1.2, 46), ochreMat);
    lowerApron.position.set(0, baseY + 0.4, 6);
    lowerApron.receiveShadow = true;

    const upperApron = new THREE.Mesh(new THREE.BoxGeometry(76, 4.2, 34), ochreMat);
    upperApron.position.set(0, baseY + 2.1, -24);
    upperApron.receiveShadow = true;
    group.add(lowerApron, upperApron);

    for (let s = 0; s < 7; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(15, 0.48, 1.2), ochreMat);
      step.position.set(0, baseY + 0.8 + s * 0.48, -1 - s * 1.1);
      group.add(step);
    }

    const wHang = buildSkylitHangar(16, 6.4, 22, concreteMat, roofGreyMat, darkMetalMat, castShadow);
    wHang.position.set(-24, baseY + 4.2, -22);
    group.add(wHang);
    addBoxCollider(-24, -22, 16, 22, 11);

    const eHang = buildSkylitHangar(16, 6.4, 22, concreteMat, roofGreyMat, darkMetalMat, castShadow);
    eHang.position.set(24, baseY + 4.2, -22);
    group.add(eHang);
    addBoxCollider(24, -22, 16, 22, 11);

    [
      { x: 10, z: 4, ry: 0.1 },
      { x: 14, z: 8, ry: -0.2 },
      { x: 18, z: -2, ry: 0.35 },
      { x: 20, z: -8, ry: 0.35 },
      { x: -16, z: 10, ry: -0.4 },
    ].forEach((c) => {
      const box = buildShippingContainer(0x27476e, corrugatedTex, castShadow);
      box.position.set(c.x, baseY + 2.1, c.z);
      box.rotation.y = c.ry;
      group.add(box);
      addBoxCollider(c.x, c.z, 3.2, 6.2, 3);
    });

    const southB1 = new THREE.Mesh(new THREE.BoxGeometry(13, 4.6, 11), warmStoneMat);
    southB1.position.set(-14, baseY + 3.1, 22);
    const southB2 = new THREE.Mesh(new THREE.BoxGeometry(13, 4.6, 11), warmStoneMat);
    southB2.position.set(8, baseY + 3.1, 22);
    group.add(southB1, southB2);
    addBoxCollider(-14, 22, 13, 11, 5.5);
    addBoxCollider(8, 22, 13, 11, 5.5);
  }

  return { group, colliders };
}

/**
 * Builds ALL 9 iconic maps together as ONE massive seamless GTA-style open world,
 * complete with paved asphalt highways and roadside lamp posts linking every district!
 */
export function buildUnifiedMegaWorld(
  p: ProceduralTerrainParams,
  isSoftwareGl: boolean
): { group: THREE.Group; colliders: MapCollider[] } {
  const megaGroup = new THREE.Group();
  const colliders: MapCollider[] = [];

  const corrugatedTex = textureLib.getCorrugatedMetalTex();
  const sharedMats = {
    concreteMat: new THREE.MeshStandardMaterial({
      map: textureLib.getBuildingWallTex(),
      color: 0xd8d3c8,
      roughness: 0.84,
      metalness: 0.08,
    }),
    warmStoneMat: new THREE.MeshStandardMaterial({
      map: textureLib.getSandstoneTex(),
      roughness: 0.86,
      metalness: 0.05,
    }),
    darkMetalMat: new THREE.MeshStandardMaterial({
      color: 0x26303e,
      roughness: 0.48,
      metalness: 0.64,
    }),
    roofGreyMat: new THREE.MeshStandardMaterial({
      map: corrugatedTex,
      color: 0x7b8898,
      roughness: 0.56,
      metalness: 0.42,
    }),
    woodMat: new THREE.MeshStandardMaterial({
      map: textureLib.getWoodPlankTex(),
      roughness: 0.84,
      metalness: 0.04,
    }),
    weatheredWoodMat: new THREE.MeshStandardMaterial({
      map: textureLib.getWoodPlankTex(),
      color: 0x8c725a,
      roughness: 0.9,
      metalness: 0.04,
    }),
    terracottaMat: new THREE.MeshStandardMaterial({
      map: textureLib.getTerracottaTex(),
      roughness: 0.72,
      metalness: 0.06,
    }),
    waterMat: new THREE.MeshStandardMaterial({
      color: 0x0e4d64,
      bumpMap: textureLib.getWaterBumpTex(),
      bumpScale: 0.2,
      roughness: 0.18,
      metalness: 0.32,
    }),
    corrugatedTex,
  };

  // Build every single one of the 9 districts into the unified island
  for (const mapDef of GAME_MAPS) {
    const built = buildSingleDistrict(mapDef, p, isSoftwareGl, sharedMats);
    megaGroup.add(built.group);
    built.colliders.forEach((c) => colliders.push(c));
  }

  // GTA-Style Asphalt Highway Corridors & Streetlights linking all 9 districts
  const roadMat = new THREE.MeshStandardMaterial({
    map: textureLib.getAsphaltTex(),
    roughness: 0.72,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // 4 major arterial roads between districts (elevated slightly above terrain along flat highway corridors)
  const highwayStrips = [
    { x: 0, z: -148, w: 12.5, l: 175, rotY: 0 },
    { x: 0, z: 148, w: 12.5, l: 175, rotY: 0 },
    { x: -148, z: 0, w: 12.5, l: 175, rotY: Math.PI / 2 },
    { x: 148, z: 0, w: 12.5, l: 175, rotY: Math.PI / 2 },
    // Outer loop connectors
    { x: -295, z: -148, w: 11.5, l: 175, rotY: 0 },
    { x: -295, z: 148, w: 11.5, l: 175, rotY: 0 },
    { x: 295, z: -148, w: 11.5, l: 175, rotY: 0 },
    { x: 295, z: 148, w: 11.5, l: 175, rotY: 0 },
    { x: -148, z: -295, w: 11.5, l: 175, rotY: Math.PI / 2 },
    { x: 148, z: -295, w: 11.5, l: 175, rotY: Math.PI / 2 },
    { x: -148, z: 295, w: 11.5, l: 175, rotY: Math.PI / 2 },
    { x: 148, z: 295, w: 11.5, l: 175, rotY: Math.PI / 2 },
  ];

  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.2, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
  const lampGeo = new THREE.BoxGeometry(0.9, 0.2, 0.42);
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  const polePositions: { x: number; y: number; z: number }[] = [];

  highwayStrips.forEach((st) => {
    const segCount = 12;
    const stepLen = st.l / segCount;
    for (let s = 0; s < segCount; s++) {
      const offset = -st.l / 2 + (s + 0.5) * stepLen;
      const rx = st.x + Math.sin(st.rotY) * offset;
      const rz = st.z + Math.cos(st.rotY) * offset;
      const ry = sampleMapTerrainHeight(rx, rz, p);
      if (ry < 0.1) continue;

      const tile = new THREE.Mesh(new THREE.PlaneGeometry(st.w, stepLen + 0.5), roadMat);
      tile.rotation.x = -Math.PI / 2;
      tile.rotation.z = st.rotY;
      tile.position.set(rx, ry + 0.12, rz);
      tile.receiveShadow = true;
      megaGroup.add(tile);

      if (s % 3 === 1) {
        const perpX = Math.cos(st.rotY) * (st.w * 0.58);
        const perpZ = -Math.sin(st.rotY) * (st.w * 0.58);
        polePositions.push({ x: rx + perpX, y: sampleMapTerrainHeight(rx + perpX, rz + perpZ, p), z: rz + perpZ });
      }
    }
  });

  if (polePositions.length > 0) {
    const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, polePositions.length);
    const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, polePositions.length);
    const m4 = new THREE.Matrix4();
    polePositions.forEach((pp, idx) => {
      m4.makeTranslation(pp.x, pp.y + 3.6, pp.z);
      poleInst.setMatrixAt(idx, m4);
      m4.makeTranslation(pp.x, pp.y + 7.25, pp.z);
      lampInst.setMatrixAt(idx, m4);
    });
    poleInst.instanceMatrix.needsUpdate = true;
    lampInst.instanceMatrix.needsUpdate = true;
    poleInst.computeBoundingSphere();
    lampInst.computeBoundingSphere();
    megaGroup.add(poleInst, lampInst);
  }

  // Continuous 3D Railway Track Loop ("train patri") + Stations + Level Crossings
  const railway = buildRailwayNetwork((wx, wz) => sampleMapTerrainHeight(wx, wz, p), isSoftwareGl);
  megaGroup.add(railway.group);
  railway.colliders.forEach((c) => colliders.push(c));

  // 8 Iconic Architectural Complexes (Monastery, Rust Tower, C6 Lab, Alcatraz, Arctic Sub, Summit Radar, Satellite Dish, Ranch Farms) + Connector Roads
  const iconic = buildIconicMapLandmarks((wx, wz) => sampleMapTerrainHeight(wx, wz, p), isSoftwareGl);
  megaGroup.add(iconic.group);
  iconic.colliders.forEach((c) => colliders.push(c));

  return { group: megaGroup, colliders };
}
