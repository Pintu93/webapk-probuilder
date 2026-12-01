import * as THREE from 'three';
import { textureLib } from './textures.ts';
import { mulberry32 } from './proceduralNoise.ts';

export type AnimalSpecies = 'tiger' | 'elephant' | 'deer' | 'cow' | 'crocodile' | 'eagle' | 'boar' | 'wolf';

export interface WildlifeEntity {
  species: AnimalSpecies;
  mesh: THREE.Group;
  legs: THREE.Object3D[];
  wings?: THREE.Object3D[];
  tail?: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  yaw: number;
  speed: number;
  baseSpeed: number;
  animPhase: number;
  wanderTimer: number;
  targetX: number;
  targetZ: number;
  altitude: number;
}

export interface HarvestableCrop {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  harvested: boolean;
  regrowTimer: number;
  cropType: 'wheat' | 'paddy';
}

export interface EcosystemBuildResult {
  group: THREE.Group;
  animals: WildlifeEntity[];
  crops: HarvestableCrop[];
  colliders: { x: number; z: number; halfW: number; halfD: number; height: number }[];
}

/**
 * Helper checking if a world point (x, z) lies in the winding Nadi (River) channel
 * running across the island from NW foothills past Amazon Jungle down to Samundar!
 */
export function getNadiCenterX(z: number): number {
  return -145 + Math.sin(z * 0.011) * 58 + Math.cos(z * 0.0055) * 26;
}

export function isInsideNadiRiver(x: number, z: number): boolean {
  if (z < -420 || z > 540) return false;
  const cx = getNadiCenterX(z);
  return Math.abs(x - cx) < 16;
}

/**
 * Builds an articulated 3D wildlife animal with animatable legs/wings/tail.
 */
function createAnimalMesh(species: AnimalSpecies): {
  mesh: THREE.Group;
  legs: THREE.Object3D[];
  wings?: THREE.Object3D[];
  tail?: THREE.Object3D;
} {
  const root = new THREE.Group();
  const legs: THREE.Object3D[] = [];
  let wings: THREE.Object3D[] | undefined;
  let tail: THREE.Object3D | undefined;

  const hideTex = textureLib.getHideTex();

  if (species === 'tiger') {
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xb85e1c, map: hideTex, roughness: 0.88 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1f1a17, roughness: 0.92 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc5, map: hideTex, roughness: 0.9 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 1.55), orangeMat);
    body.position.set(0, 0.76, 0);
    body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 1.4), bellyMat);
    belly.position.set(0, 0.5, 0);
    for (let s = -2; s <= 2; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.36, 0.1), stripeMat);
      st.position.set(0, 0.84, s * 0.27);
      root.add(st);
    }
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.48), orangeMat);
    head.position.set(0, 0.94, 0.94);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), bellyMat);
    snout.position.set(0, 0.84, 1.2);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.08), stripeMat);
    earL.position.set(-0.18, 1.18, 0.88);
    const earR = earL.clone();
    earR.position.x = 0.18;

    tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.88, 6), orangeMat);
    tail.rotation.x = -0.9;
    tail.position.set(0, 0.86, -1.05);

    root.add(body, belly, head, snout, earL, earR, tail);
    [
      [-0.22, 0.52, 0.54],
      [0.22, 0.52, 0.54],
      [-0.22, 0.52, -0.54],
      [0.22, 0.52, -0.54],
    ].forEach(([lx, ly, lz]) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.54, 0.19), orangeMat);
      leg.position.y = -0.25;
      legPivot.add(leg);
      root.add(legPivot);
      legs.push(legPivot);
    });
  } else if (species === 'elephant') {
    const greyMat = new THREE.MeshStandardMaterial({ color: 0x5d6269, map: hideTex, roughness: 0.94 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xebe5cc, roughness: 0.48 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.55, 2.6), greyMat);
    body.position.set(0, 1.95, 0);
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.15, 1.05), greyMat);
    head.position.set(0, 2.35, 1.55);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.85), greyMat);
    earL.position.set(-0.74, 2.38, 1.38);
    earL.rotation.y = 0.35;
    const earR = earL.clone();
    earR.position.x = 0.74;
    earR.rotation.y = -0.35;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 1.45, 8), greyMat);
    trunk.position.set(0, 1.45, 2.15);
    trunk.rotation.x = 0.25;
    const tuskL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.88, 6), tuskMat);
    tuskL.position.set(-0.28, 1.85, 2.25);
    tuskL.rotation.x = 1.18;
    const tuskR = tuskL.clone();
    tuskR.position.x = 0.28;
    tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.95, 6), greyMat);
    tail.position.set(0, 1.65, -1.35);
    tail.rotation.x = -0.25;

    root.add(body, head, earL, earR, trunk, tuskL, tuskR, tail);
    [
      [-0.55, 1.25, 0.9],
      [0.55, 1.25, 0.9],
      [-0.55, 1.25, -0.9],
      [0.55, 1.25, -0.9],
    ].forEach(([lx, ly, lz]) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.28, 8), greyMat);
      leg.position.y = -0.62;
      legPivot.add(leg);
      root.add(legPivot);
      legs.push(legPivot);
    });
  } else if (species === 'deer') {
    const brownMat = new THREE.MeshStandardMaterial({ color: 0x7c4e2b, map: hideTex, roughness: 0.88 });
    const spotMat = new THREE.MeshStandardMaterial({ color: 0xe3d8be, roughness: 0.88 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xbcb09c, roughness: 0.78 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 1.15), brownMat);
    body.position.set(0, 0.96, 0);
    body.castShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.56, 8), brownMat);
    neck.position.set(0, 1.32, 0.52);
    neck.rotation.x = 0.35;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.42), brownMat);
    head.position.set(0, 1.56, 0.68);
    const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.45, 5), antlerMat);
    antL.position.set(-0.12, 1.85, 0.6);
    antL.rotation.z = 0.35;
    const antR = antL.clone();
    antR.position.x = 0.12;
    antR.rotation.z = -0.35;
    const spot1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.12), spotMat);
    spot1.position.set(0, 1.04, 0.15);
    const spot2 = spot1.clone();
    spot2.position.set(0, 1.0, -0.22);

    root.add(body, neck, head, antL, antR, spot1, spot2);
    [
      [-0.16, 0.76, 0.42],
      [0.16, 0.76, 0.42],
      [-0.16, 0.76, -0.42],
      [0.16, 0.76, -0.42],
    ].forEach(([lx, ly, lz]) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.78, 0.1), brownMat);
      leg.position.y = -0.38;
      legPivot.add(leg);
      root.add(legPivot);
      legs.push(legPivot);
    });
  } else if (species === 'cow') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xd9d5cc, map: hideTex, roughness: 0.9 });
    const patchMat = new THREE.MeshStandardMaterial({ color: 0x36281e, roughness: 0.92 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xb5b8be, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.74, 1.65), whiteMat);
    body.position.set(0, 0.98, 0);
    body.castShadow = true;
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.42, 0.65), patchMat);
    patch.position.set(0, 1.06, -0.1);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.52), whiteMat);
    head.position.set(0, 1.18, 1.02);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 5), hornMat);
    hornL.position.set(-0.2, 1.44, 0.92);
    hornL.rotation.z = 0.55;
    const hornR = hornL.clone();
    hornR.position.x = 0.2;
    hornR.rotation.z = -0.55;
    root.add(body, patch, head, hornL, hornR);
    [
      [-0.26, 0.64, 0.58],
      [0.26, 0.64, 0.58],
      [-0.26, 0.64, -0.58],
      [0.26, 0.64, -0.58],
    ].forEach(([lx, ly, lz]) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.64, 0.16), whiteMat);
      leg.position.y = -0.32;
      legPivot.add(leg);
      root.add(legPivot);
      legs.push(legPivot);
    });
  } else if (species === 'crocodile') {
    const crocMat = new THREE.MeshStandardMaterial({ color: 0x334721, map: hideTex, roughness: 0.78 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 1.75), crocMat);
    body.position.set(0, 0.22, 0);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.92), crocMat);
    snout.position.set(0, 0.2, 1.25);
    tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.45, 5), crocMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(0, 0.2, -1.55);
    root.add(body, snout, tail);
    [
      [-0.4, 0.18, 0.52],
      [0.4, 0.18, 0.52],
      [-0.4, 0.18, -0.52],
      [0.4, 0.18, -0.52],
    ].forEach(([lx, ly, lz]) => {
      const lp = new THREE.Group();
      lp.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), crocMat);
      lp.add(leg);
      root.add(lp);
      legs.push(lp);
    });
  } else if (species === 'boar') {
    const boarMat = new THREE.MeshStandardMaterial({ color: 0x3e3128, map: hideTex, roughness: 0.94 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xe6dec2, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 1.05), boarMat);
    body.position.set(0, 0.56, 0);
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.42), boarMat);
    head.position.set(0, 0.58, 0.66);
    const tuskL = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 5), tuskMat);
    tuskL.position.set(-0.14, 0.52, 0.88);
    tuskL.rotation.x = 1.1;
    const tuskR = tuskL.clone();
    tuskR.position.x = 0.14;
    root.add(body, head, tuskL, tuskR);
    [
      [-0.2, 0.36, 0.34],
      [0.2, 0.36, 0.34],
      [-0.2, 0.36, -0.34],
      [0.2, 0.36, -0.34],
    ].forEach(([lx, ly, lz]) => {
      const lp = new THREE.Group();
      lp.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.13), boarMat);
      leg.position.y = -0.18;
      lp.add(leg);
      root.add(lp);
      legs.push(lp);
    });
  } else if (species === 'wolf') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0x57616b, map: hideTex, roughness: 0.9 });
    const lightMat = new THREE.MeshStandardMaterial({ color: 0xc9ced4, map: hideTex, roughness: 0.88 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 1.18), furMat);
    body.position.set(0, 0.68, 0);
    body.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.38), lightMat);
    chest.position.set(0, 0.66, 0.42);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.44), furMat);
    head.position.set(0, 0.86, 0.72);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), furMat);
    earL.position.set(-0.1, 1.08, 0.66);
    const earR = earL.clone();
    earR.position.x = 0.1;
    tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.68, 6), furMat);
    tail.rotation.x = -0.7;
    tail.position.set(0, 0.72, -0.78);
    root.add(body, chest, head, earL, earR, tail);
    [
      [-0.16, 0.48, 0.42],
      [0.16, 0.48, 0.42],
      [-0.16, 0.48, -0.42],
      [0.16, 0.48, -0.42],
    ].forEach(([lx, ly, lz]) => {
      const lp = new THREE.Group();
      lp.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.5, 0.12), furMat);
      leg.position.y = -0.24;
      lp.add(leg);
      root.add(lp);
      legs.push(lp);
    });
  } else {
    // Soaring Golden Eagle
    const featherMat = new THREE.MeshStandardMaterial({ color: 0x3b2313, map: hideTex, roughness: 0.82 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xe2e0da, roughness: 0.72 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xc99326, roughness: 0.48 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.85), featherMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), headMat);
    head.position.set(0, 0.06, 0.48);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 5), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.03, 0.65);

    const wingL = new THREE.Group();
    wingL.position.set(-0.16, 0.06, 0.05);
    const wMeshL = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.46), featherMat);
    wMeshL.position.x = -0.68;
    wingL.add(wMeshL);

    const wingR = new THREE.Group();
    wingR.position.set(0.16, 0.06, 0.05);
    const wMeshR = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.46), featherMat);
    wMeshR.position.x = 0.68;
    wingR.add(wMeshR);

    wings = [wingL, wingR];
    root.add(body, head, beak, wingL, wingR);
  }

  return { mesh: root, legs, wings, tail };
}

/**
 * Builds the living open-world ecosystems across the 1.28km Mega-Island:
 * 1. AMAZON JUNGLE — Towering kapok rainforest canopy, hanging lianas, tropical ferns & misty foliage
 * 2. NADI (RIVER) — Winding turquoise river channel with wooden suspension bridges & piers
 * 3. KHET (FARMLAND) — Golden wheat & emerald paddy plots (harvestable!), barn, hay bales & scarecrows
 * 4. WILDLIFE ANIMALS — Tigers, Elephants, Deer, Farm Cows, River Crocodiles & Soaring Eagles
 */
export function buildLivingEcosystems(
  sampleHeight: (x: number, z: number) => number,
  seedInt: number,
  isSoftwareGl: boolean
): EcosystemBuildResult {
  const group = new THREE.Group();
  const animals: WildlifeEntity[] = [];
  const crops: HarvestableCrop[] = [];
  const colliders: { x: number; z: number; halfW: number; halfD: number; height: number }[] = [];
  const rng = mulberry32(seedInt ^ 0x51a7c3d1);

  // ==================== 1. NADI (WINDING RIVER) & WOODEN BRIDGES ====================
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x115263,
    bumpMap: textureLib.getWaterBumpTex(),
    bumpScale: 0.24,
    roughness: 0.2,
    metalness: 0.32,
  });
  const bankSandMat = new THREE.MeshStandardMaterial({ color: 0xbba883, roughness: 0.94 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textureLib.getWoodPlankTex(), roughness: 0.88 });

  const riverSegs = 44;
  for (let i = 0; i < riverSegs; i++) {
    const z0 = -400 + i * 21;
    const z1 = z0 + 22;
    const x0 = getNadiCenterX(z0);
    const x1 = getNadiCenterX(z1);
    const midX = (x0 + x1) * 0.5;
    const midZ = (z0 + z1) * 0.5;
    const ang = Math.atan2(x1 - x0, z1 - z0);
    const len = Math.hypot(x1 - x0, z1 - z0) + 4;
    const baseY = Math.max(-0.15, sampleHeight(midX, midZ) - 0.12);

    const waterSeg = new THREE.Mesh(new THREE.PlaneGeometry(24, len), riverMat);
    waterSeg.rotation.x = -Math.PI / 2;
    waterSeg.rotation.z = -ang;
    waterSeg.position.set(midX, baseY + 0.18, midZ);
    group.add(waterSeg);

    // Subtle sandy riverbanks
    if (i % 2 === 0) {
      const bank = new THREE.Mesh(new THREE.PlaneGeometry(32, len), bankSandMat);
      bank.rotation.x = -Math.PI / 2;
      bank.rotation.z = -ang;
      bank.position.set(midX, baseY + 0.06, midZ);
      group.add(bank);
    }
  }

  // Timber road bridges crossing the Nadi river at Z = -148, 0, +148
  [-148, 0, 148].forEach((bz) => {
    const bx = getNadiCenterX(bz);
    const by = Math.max(0.4, sampleHeight(bx, bz));
    const bridge = new THREE.Group();
    bridge.position.set(bx, by + 1.15, bz);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(34, 0.45, 9.5), woodMat);
    deck.receiveShadow = true;
    const railN = new THREE.Mesh(new THREE.BoxGeometry(34, 0.9, 0.35), woodMat);
    railN.position.set(0, 0.65, -4.5);
    const railS = railN.clone();
    railS.position.z = 4.5;
    bridge.add(deck, railN, railS);
    group.add(bridge);
  });

  // ==================== 2. AMAZON JUNGLE BIOME (WEST-SOUTH RAINFOREST) ====================
  // Two lush Amazon Jungle zones: (-175, +165) and (-420, -145)
  const jungleZones = [
    { cx: -175, cz: 165, r: 95 },
    { cx: -415, cz: -145, r: 105 },
  ];
  const kapokCount = isSoftwareGl ? 65 : 150;
  const kTrunkGeo = new THREE.CylinderGeometry(0.32, 0.68, 12.5, 8);
  const kTrunkMat = new THREE.MeshStandardMaterial({ map: textureLib.getBarkTex(), color: 0x5c4636, roughness: 0.94 });
  const kCanopyGeo = new THREE.IcosahedronGeometry(4.8, 1);
  const kCanopyMat = new THREE.MeshStandardMaterial({ map: textureLib.getFoliageTex(), color: 0xffffff, roughness: 0.88 });
  const vineGeo = new THREE.CylinderGeometry(0.05, 0.05, 7.5, 4);
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x264a28, roughness: 0.9 });

  const kTrunkInst = new THREE.InstancedMesh(kTrunkGeo, kTrunkMat, kapokCount);
  const kCanopyInst = new THREE.InstancedMesh(kCanopyGeo, kCanopyMat, kapokCount);
  const vineInst = new THREE.InstancedMesh(vineGeo, vineMat, kapokCount);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const vPos = new THREE.Vector3();
  const vScl = new THREE.Vector3();
  const col = new THREE.Color();
  const amazonGreens = [0x1d3b22, 0x264729, 0x2a4f2d, 0x18331d, 0x2f4e2a];

  let placedKapok = 0;
  for (let i = 0; i < kapokCount * 4 && placedKapok < kapokCount; i++) {
    const zZone = jungleZones[i % jungleZones.length];
    const ang = rng() * Math.PI * 2;
    const rad = 10 + rng() * zZone.r;
    const tx = zZone.cx + Math.cos(ang) * rad;
    const tz = zZone.cz + Math.sin(ang) * rad;
    if (isInsideNadiRiver(tx, tz)) continue;
    const ty = sampleHeight(tx, tz);
    if (ty < 0.4) continue;

    const sc = 0.85 + rng() * 0.75;
    e.set(0, rng() * Math.PI * 2, 0);
    q.setFromEuler(e);

    m4.compose(vPos.set(tx, ty + 6.0 * sc, tz), q, vScl.set(sc, sc, sc));
    kTrunkInst.setMatrixAt(placedKapok, m4);

    m4.compose(vPos.set(tx, ty + 12.2 * sc, tz), q, vScl.set(sc * 1.25, sc * 0.65, sc * 1.25));
    kCanopyInst.setMatrixAt(placedKapok, m4);
    col.setHex(amazonGreens[placedKapok % amazonGreens.length]);
    kCanopyInst.setColorAt(placedKapok, col);

    m4.compose(vPos.set(tx + 1.8 * sc, ty + 7.2 * sc, tz + 1.2 * sc), q, vScl.set(1, sc, 1));
    vineInst.setMatrixAt(placedKapok, m4);
    placedKapok++;
  }
  kTrunkInst.count = placedKapok;
  kCanopyInst.count = placedKapok;
  vineInst.count = placedKapok;
  kTrunkInst.instanceMatrix.needsUpdate = true;
  kCanopyInst.instanceMatrix.needsUpdate = true;
  vineInst.instanceMatrix.needsUpdate = true;
  if (kCanopyInst.instanceColor) kCanopyInst.instanceColor.needsUpdate = true;
  kTrunkInst.computeBoundingSphere();
  kCanopyInst.computeBoundingSphere();
  vineInst.computeBoundingSphere();
  group.add(kTrunkInst, kCanopyInst, vineInst);

  // ==================== 3. KHET (CHHATTISGARH FARMLAND) & HARVESTABLE CROPS ====================
  const khetZones = [
    { cx: 165, cz: 155, type: 'wheat' as const },
    { cx: 165, cz: -155, type: 'paddy' as const },
  ];
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x523924, roughness: 0.96 });
  const wheatMat = new THREE.MeshStandardMaterial({ color: 0xb88c32, roughness: 0.88 });
  const paddyMat = new THREE.MeshStandardMaterial({ color: 0x466d24, roughness: 0.86 });
  const barnRedMat = new THREE.MeshStandardMaterial({ color: 0x7d2323, roughness: 0.84 });
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xb88b3a, roughness: 0.94 });

  khetZones.forEach((kz) => {
    const baseY = sampleHeight(kz.cx, kz.cz);
    // Irrigated tilled soil plot
    const soilPlot = new THREE.Mesh(new THREE.PlaneGeometry(72, 64), soilMat);
    soilPlot.rotation.x = -Math.PI / 2;
    soilPlot.position.set(kz.cx, baseY + 0.08, kz.cz);
    soilPlot.receiveShadow = true;
    group.add(soilPlot);

    // Farm Barn + Roof + Hay Bales
    const barnX = kz.cx + 36;
    const barnZ = kz.cz - 22;
    const barnY = sampleHeight(barnX, barnZ);
    const barn = new THREE.Group();
    barn.position.set(barnX, barnY, barnZ);
    const bBody = new THREE.Mesh(new THREE.BoxGeometry(12, 6.2, 16), barnRedMat);
    bBody.position.y = 3.1;
    bBody.castShadow = !isSoftwareGl;
    const bRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 4.2, 4), woodMat);
    bRoof.rotation.y = Math.PI / 4;
    bRoof.scale.set(1.0, 1, 1.3);
    bRoof.position.y = 8.2;
    barn.add(bBody, bRoof);
    group.add(barn);
    colliders.push({ x: barnX, z: barnZ, halfW: 6.5, halfD: 8.5, height: 8 });

    // Golden Hay Bales + Scarecrow
    for (let h = 0; h < 4; h++) {
      const hx = kz.cx - 32 + h * 4.5;
      const hz = kz.cz - 28;
      const hy = sampleHeight(hx, hz);
      const bale = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.8, 12), hayMat);
      bale.rotation.z = Math.PI / 2;
      bale.position.set(hx, hy + 1.1, hz);
      group.add(bale);
    }

    const scX = kz.cx;
    const scZ = kz.cz - 26;
    const scY = sampleHeight(scX, scZ);
    const scarecrow = new THREE.Group();
    scarecrow.position.set(scX, scY, scZ);
    const scPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 6), woodMat);
    scPost.position.y = 1.5;
    const scArms = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.12), woodMat);
    scArms.position.y = 2.25;
    const scHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), hayMat);
    scHead.position.y = 2.7;
    scarecrow.add(scPost, scArms, scHead);
    group.add(scarecrow);

    // Harvestable Crop Clusters (rows of golden wheat / emerald paddy)
    const cropMat = kz.type === 'wheat' ? wheatMat : paddyMat;
    for (let row = -2; row <= 2; row++) {
      for (let colIdx = -2; colIdx <= 2; colIdx++) {
        const cx = kz.cx + colIdx * 11;
        const cz = kz.cz + row * 10;
        const cy = sampleHeight(cx, cz);
        const cluster = new THREE.Group();
        cluster.position.set(cx, cy, cz);
        for (let s = 0; s < 5; s++) {
          const sx = (s - 2) * 0.72;
          const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 1.4), cropMat);
          stalk.position.set(sx, 0.68, (s % 2 === 0 ? 1 : -1) * 0.35);
          cluster.add(stalk);
        }
        group.add(cluster);
        crops.push({
          mesh: cluster,
          x: cx,
          y: cy,
          z: cz,
          harvested: false,
          regrowTimer: 0,
          cropType: kz.type,
        });
      }
    }
  });

  // ==================== 4. LIVING WILDLIFE ANIMALS ====================
  const animalSpawns: { species: AnimalSpecies; x: number; z: number }[] = [
    // Amazon Jungle Tigers & Elephants
    { species: 'tiger', x: -165, z: 145 },
    { species: 'tiger', x: -195, z: 185 },
    { species: 'tiger', x: -395, z: -135 },
    { species: 'elephant', x: -185, z: 120 },
    { species: 'elephant', x: -410, z: -165 },
    { species: 'elephant', x: -215, z: 205 },
    // Spotted Deer across grasslands & forest edges
    { species: 'deer', x: -75, z: -115 },
    { species: 'deer', x: 85, z: -120 },
    { species: 'deer', x: -95, z: 95 },
    { species: 'deer', x: 110, z: 75 },
    { species: 'deer', x: -245, z: -85 },
    // Cows grazing near Khet Farmland
    { species: 'cow', x: 155, z: 188 },
    { species: 'cow', x: 180, z: 192 },
    { species: 'cow', x: 148, z: -188 },
    { species: 'cow', x: 175, z: -185 },
    // Crocodiles along the Nadi River
    { species: 'crocodile', x: getNadiCenterX(-60), z: -60 },
    { species: 'crocodile', x: getNadiCenterX(80), z: 80 },
    { species: 'crocodile', x: getNadiCenterX(210), z: 210 },
    // Soaring Eagles high in the sky
    { species: 'eagle', x: -40, z: -40 },
    { species: 'eagle', x: 160, z: 120 },
    { species: 'eagle', x: -180, z: 160 },
    { species: 'eagle', x: 80, z: -220 },
    // Visible Wildlife right near Clock Tower outskirts, Monastery hills & Ranch Farms!
    { species: 'deer', x: 38, z: 54 },
    { species: 'deer', x: -42, z: 48 },
    { species: 'deer', x: 52, z: -46 },
    { species: 'cow', x: 96, z: 122 },
    { species: 'cow', x: 128, z: 130 },
    { species: 'boar', x: -64, z: -42 },
    { species: 'boar', x: 76, z: 42 },
    { species: 'boar', x: -125, z: -145 },
    { species: 'wolf', x: -195, z: -190 },
    { species: 'wolf', x: 185, z: -195 },
    { species: 'wolf', x: 84, z: -158 },
    { species: 'tiger', x: -58, z: 105 },
    { species: 'elephant', x: -92, z: 132 },
  ];

  animalSpawns.forEach((sp, idx) => {
    const built = createAnimalMesh(sp.species);
    const isAir = sp.species === 'eagle';
    const isWater = sp.species === 'crocodile';
    const baseY = isAir ? 34 + (idx % 4) * 7 : isWater ? Math.max(-0.1, sampleHeight(sp.x, sp.z)) : sampleHeight(sp.x, sp.z);
    built.mesh.position.set(sp.x, baseY, sp.z);
    group.add(built.mesh);

    const baseSpeed =
      sp.species === 'eagle'
        ? 11.5
        : sp.species === 'tiger' || sp.species === 'wolf'
          ? 5.4
          : sp.species === 'deer'
            ? 4.8
            : sp.species === 'boar'
              ? 4.1
              : sp.species === 'elephant'
                ? 2.4
                : sp.species === 'crocodile'
                  ? 2.2
                  : 2.0;

    animals.push({
      species: sp.species,
      mesh: built.mesh,
      legs: built.legs,
      wings: built.wings,
      tail: built.tail,
      x: sp.x,
      y: baseY,
      z: sp.z,
      homeX: sp.x,
      homeZ: sp.z,
      yaw: rng() * Math.PI * 2,
      speed: baseSpeed,
      baseSpeed,
      animPhase: rng() * 10,
      wanderTimer: 2 + rng() * 4,
      targetX: sp.x + (rng() - 0.5) * 36,
      targetZ: sp.z + (rng() - 0.5) * 36,
      altitude: baseY,
    });
  });

  return { group, animals, crops, colliders };
}

/**
 * Updates all wildlife animals smoothly each frame (roaming, fleeing nearby player/vehicles,
 * river crocodile cruising, and sky eagle soaring).
 */
export function stepWildlife(
  animals: WildlifeEntity[],
  dt: number,
  playerX: number,
  playerZ: number,
  sampleHeight: (x: number, z: number) => number
) {
  for (let i = 0; i < animals.length; i++) {
    const a = animals[i];
    if (a.species === 'eagle') {
      a.animPhase += dt * 5.2;
      a.yaw += dt * 0.28;
      const orbitR = 55;
      a.x = a.homeX + Math.cos(a.yaw) * orbitR;
      a.z = a.homeZ + Math.sin(a.yaw) * orbitR;
      a.y = a.altitude + Math.sin(a.animPhase * 0.45) * 2.2;
      a.mesh.position.set(a.x, a.y, a.z);
      a.mesh.rotation.y = -a.yaw;
      a.mesh.rotation.z = 0.16;
      if (a.wings) {
        const flap = Math.sin(a.animPhase) * 0.42;
        a.wings[0].rotation.z = flap;
        a.wings[1].rotation.z = -flap;
      }
      continue;
    }

    const dxP = a.x - playerX;
    const dzP = a.z - playerZ;
    const distP = Math.hypot(dxP, dzP);

    if (distP > 260) {
      a.mesh.visible = false;
      continue;
    }
    a.mesh.visible = true;

    let fleeing = false;
    if (distP < 22 && a.species !== 'crocodile') {
      fleeing = true;
      a.targetX = a.x + (dxP / Math.max(0.5, distP)) * 28;
      a.targetZ = a.z + (dzP / Math.max(0.5, distP)) * 28;
    } else {
      a.wanderTimer -= dt;
      if (a.wanderTimer <= 0 || Math.hypot(a.targetX - a.x, a.targetZ - a.z) < 3) {
        a.wanderTimer = 3.5 + Math.random() * 4.5;
        if (a.species === 'crocodile') {
          const nextZ = a.homeZ + (Math.random() - 0.5) * 70;
          a.targetX = getNadiCenterX(nextZ) + (Math.random() - 0.5) * 8;
          a.targetZ = nextZ;
        } else {
          a.targetX = a.homeX + (Math.random() - 0.5) * 58;
          a.targetZ = a.homeZ + (Math.random() - 0.5) * 58;
        }
      }
    }

    const moveSpd = fleeing ? a.baseSpeed * 1.95 : a.baseSpeed;
    const mdx = a.targetX - a.x;
    const mdz = a.targetZ - a.z;
    const md = Math.hypot(mdx, mdz);
    if (md > 0.6) {
      a.x += (mdx / md) * moveSpd * dt;
      a.z += (mdz / md) * moveSpd * dt;
      const desiredYaw = Math.atan2(mdx, mdz);
      let dYaw = desiredYaw - a.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      a.yaw += dYaw * Math.min(1, dt * 4.5);
    }

    a.y = a.species === 'crocodile' ? Math.max(-0.1, sampleHeight(a.x, a.z) + 0.05) : sampleHeight(a.x, a.z);
    a.mesh.position.set(a.x, a.y, a.z);
    a.mesh.rotation.y = a.yaw;

    a.animPhase += dt * (fleeing ? 12 : 6.2);
    const swing = Math.sin(a.animPhase) * (fleeing ? 0.55 : 0.34);
    for (let l = 0; l < a.legs.length; l++) {
      a.legs[l].rotation.x = l % 2 === 0 ? swing : -swing;
    }
    if (a.tail) {
      a.tail.rotation.y = Math.sin(a.animPhase * 0.8) * 0.35;
    }
  }
}
