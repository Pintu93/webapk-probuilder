import * as THREE from 'three';
import { textureLib } from './textures.ts';
import type { MapCollider } from './maps.ts';

export interface RailSample {
  x: number;
  y: number;
  z: number;
  yaw: number;
  t: number;
}

export interface RailwayTrackData {
  curve: THREE.CatmullRomCurve3;
  totalLength: number;
  samples: RailSample[];
}

/**
 * Closed railway loop waypoints ("train patri") encircling the 1.28km Mega-Island,
 * linking Clock Tower Central Station, Factory Foundry, Arctic Sub Base, Summit Radar,
 * Monastery North, C6 Modern Lab, Ranch Farms, Satellite Cliff, and Alcatraz Coast.
 */
const RAIL_WAYPOINTS_2D: [number, number][] = [
  [-62, 68],    // Clock Tower Central Station
  [-155, 62],   // West Nadi Bridge Crossing
  [-230, 12],   // Factory Freight Yard
  [-240, -110], // Rust Refinery Siding
  [-228, -225], // NW Arctic Sub Base
  [-120, -250], // North Foothills
  [12, -238],   // Peak Manor / Monastery Junction
  [135, -230],  // Summit Radar Pass
  [232, -145],  // East Ridge Curve
  [235, -35],   // C6 Modern Research Lab
  [228, 95],    // Ranch Farms Grain Depot
  [185, 215],   // Satellite Cliff Outpost
  [68, 232],    // South Highway Crossing
  [-75, 222],   // Shipyard Swamp Viaduct
  [-205, 195],  // Alcatraz Coastal Pier
  [-185, 118],  // Amazon Jungle Curve
];

let cachedRailTrack: RailwayTrackData | null = null;

export function getRailwayTrack(): RailwayTrackData | null {
  return cachedRailTrack;
}

export function sampleRailAtT(
  tNorm: number,
  sampleHeight: (x: number, z: number) => number
): RailSample | null {
  if (!cachedRailTrack) return null;
  const t = ((tNorm % 1) + 1) % 1;
  const pt = cachedRailTrack.curve.getPointAt(t);
  const tan = cachedRailTrack.curve.getTangentAt(t);
  const y = Math.max(0.45, sampleHeight(pt.x, pt.z));
  return {
    x: pt.x,
    y,
    z: pt.z,
    yaw: Math.atan2(tan.x, tan.z),
    t,
  };
}

export function findNearestRailSample(x: number, z: number): { sample: RailSample; dist: number } | null {
  if (!cachedRailTrack) return null;
  let best: RailSample | null = null;
  let bestDistSq = Infinity;
  const arr = cachedRailTrack.samples;
  for (let i = 0; i < arr.length; i++) {
    const s = arr[i];
    const dx = s.x - x;
    const dz = s.z - z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = s;
    }
  }
  return best ? { sample: best, dist: Math.sqrt(bestDistSq) } : null;
}

/**
 * Builds the continuous 3D Railway Track Loop ("train patri") with gravel ballast,
 * instanced timber sleepers/crossties, twin metallic steel rails, level crossings,
 * and 2 sheltered passenger/freight stations.
 */
export function buildRailwayNetwork(
  sampleHeight: (x: number, z: number) => number,
  isSoftwareGl: boolean
): { group: THREE.Group; colliders: MapCollider[] } {
  const group = new THREE.Group();
  const colliders: MapCollider[] = [];

  const pts3D = RAIL_WAYPOINTS_2D.map(([wx, wz]) => {
    const wy = Math.max(0.55, sampleHeight(wx, wz)) + 0.14;
    return new THREE.Vector3(wx, wy, wz);
  });

  const curve = new THREE.CatmullRomCurve3(pts3D, true, 'catmullrom', 0.45);
  const totalLength = curve.getLength();

  const sampleCount = 320;
  const samples: RailSample[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const t = i / sampleCount;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const y = Math.max(0.5, sampleHeight(pt.x, pt.z));
    samples.push({
      x: pt.x,
      y,
      z: pt.z,
      yaw: Math.atan2(tan.x, tan.z),
      t,
    });
  }
  cachedRailTrack = { curve, totalLength, samples };

  const sleeperCount = isSoftwareGl ? 360 : 620;
  const ballastCount = isSoftwareGl ? 180 : 310;

  const sleeperGeo = new THREE.BoxGeometry(3.4, 0.14, 0.34);
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.92, metalness: 0.05 });
  const railSegLen = totalLength / ballastCount + 0.35;
  const railGeo = new THREE.BoxGeometry(0.14, 0.18, railSegLen);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.86 });
  const ballastGeo = new THREE.BoxGeometry(4.4, 0.12, railSegLen + 0.25);
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.96, metalness: 0.02 });

  const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  const leftRailInst = new THREE.InstancedMesh(railGeo, railMat, ballastCount);
  const rightRailInst = new THREE.InstancedMesh(railGeo, railMat, ballastCount);
  const ballastInst = new THREE.InstancedMesh(ballastGeo, ballastMat, ballastCount);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const vPos = new THREE.Vector3();
  const vScl = new THREE.Vector3(1, 1, 1);

  for (let i = 0; i < sleeperCount; i++) {
    const t = i / sleeperCount;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const y = Math.max(0.5, sampleHeight(pt.x, pt.z));
    e.set(0, yaw, 0);
    q.setFromEuler(e);
    m4.compose(vPos.set(pt.x, y + 0.14, pt.z), q, vScl);
    sleeperInst.setMatrixAt(i, m4);
  }
  sleeperInst.instanceMatrix.needsUpdate = true;
  sleeperInst.computeBoundingSphere();

  const gaugeHalf = 1.12;
  for (let i = 0; i < ballastCount; i++) {
    const t = i / ballastCount;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const y = Math.max(0.5, sampleHeight(pt.x, pt.z));
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    e.set(0, yaw, 0);
    q.setFromEuler(e);

    m4.compose(vPos.set(pt.x, y + 0.06, pt.z), q, vScl);
    ballastInst.setMatrixAt(i, m4);

    m4.compose(vPos.set(pt.x - rightX * gaugeHalf, y + 0.25, pt.z - rightZ * gaugeHalf), q, vScl);
    leftRailInst.setMatrixAt(i, m4);

    m4.compose(vPos.set(pt.x + rightX * gaugeHalf, y + 0.25, pt.z + rightZ * gaugeHalf), q, vScl);
    rightRailInst.setMatrixAt(i, m4);
  }
  ballastInst.instanceMatrix.needsUpdate = true;
  leftRailInst.instanceMatrix.needsUpdate = true;
  rightRailInst.instanceMatrix.needsUpdate = true;
  ballastInst.computeBoundingSphere();
  leftRailInst.computeBoundingSphere();
  rightRailInst.computeBoundingSphere();
  group.add(ballastInst, sleeperInst, leftRailInst, rightRailInst);

  // Build 2 iconic Railway Stations (Clock Tower Central & Ranch Farms Depot)
  const stationMat = new THREE.MeshStandardMaterial({ map: textureLib.getBuildingWallTex(), color: 0xe2ddd2, roughness: 0.8 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55, metalness: 0.25 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.72 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.3 });

  [
    { t: 0.0, side: 1 },  // Clock Tower Central Station
    { t: 0.62, side: 1 }, // Ranch Farms Depot
  ].forEach((st) => {
    const s = sampleRailAtT(st.t, sampleHeight);
    if (!s) return;
    const rightX = Math.cos(s.yaw) * st.side;
    const rightZ = -Math.sin(s.yaw) * st.side;
    const px = s.x + rightX * 5.8;
    const pz = s.z + rightZ * 5.8;
    const py = sampleHeight(px, pz);

    const station = new THREE.Group();
    station.position.set(px, py, pz);
    station.rotation.y = s.yaw;

    const platform = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 22), stationMat);
    platform.position.set(0, 0.55, 0);
    platform.receiveShadow = true;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.3, 18), canopyMat);
    canopy.position.set(0, 4.35, 0);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 6.5), signMat);
    signBoard.position.set(-2.6, 4.85, 0);
    station.add(platform, canopy, signBoard);

    [-7, 0, 7].forEach((zOff) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.3, 8), pillarMat);
      col.position.set(0.6, 2.7, zOff);
      station.add(col);
    });

    group.add(station);
    colliders.push({ x: px, z: pz, halfW: 3.2, halfD: 9.5, height: 4.5 });
  });

  // Yellow & black level-crossing warning posts at 6 scenic rail-road intersections
  const postGeo = new THREE.CylinderGeometry(0.12, 0.14, 3.8, 6);
  const postMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.35 });
  const barMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
  [0.06, 0.24, 0.42, 0.56, 0.74, 0.88].forEach((tMark) => {
    const s = sampleRailAtT(tMark, sampleHeight);
    if (!s) return;
    const rx = Math.cos(s.yaw);
    const rz = -Math.sin(s.yaw);
    [-3.6, 3.6].forEach((side) => {
      const gx = s.x + rx * side;
      const gz = s.z + rz * side;
      const gy = sampleHeight(gx, gz);
      const gate = new THREE.Group();
      gate.position.set(gx, gy, gz);
      gate.rotation.y = s.yaw;
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.y = 1.9;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.6, 0.15), barMat);
      arm.position.set(0, 2.8, 0);
      arm.rotation.z = side > 0 ? -0.45 : 0.45;
      gate.add(post, arm);
      group.add(gate);
    });
  });

  return { group, colliders };
}

/**
 * Builds the 8 iconic architectural landmark complexes inspired by the user's reference designs
 * and integrates them seamlessly into the unified 1.28km Mega-Island + connecting asphalt roads.
 */
export function buildIconicMapLandmarks(
  sampleHeight: (x: number, z: number) => number,
  isSoftwareGl: boolean
): { group: THREE.Group; colliders: MapCollider[] } {
  const group = new THREE.Group();
  const colliders: MapCollider[] = [];
  const castShadow = !isSoftwareGl;

  const stoneMat = new THREE.MeshStandardMaterial({ map: textureLib.getSandstoneTex(), color: 0xcabaa4, roughness: 0.9 });
  const terracottaMat = new THREE.MeshStandardMaterial({ map: textureLib.getTerracottaTex(), roughness: 0.74 });
  const concreteMat = new THREE.MeshStandardMaterial({ map: textureLib.getBuildingWallTex(), color: 0xbfc7cf, roughness: 0.86 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.46, metalness: 0.72 });
  const rustSteelMat = new THREE.MeshStandardMaterial({ map: textureLib.getCorrugatedMetalTex(), color: 0x78533b, roughness: 0.78, metalness: 0.45 });
  const whiteLabMat = new THREE.MeshStandardMaterial({ map: textureLib.getBuildingWallTex(), color: 0xd6dce2, roughness: 0.56, metalness: 0.12 });
  const orangeAccentMat = new THREE.MeshStandardMaterial({ color: 0x9e4722, roughness: 0.56, metalness: 0.22 });
  const yellowAccentMat = new THREE.MeshStandardMaterial({ color: 0xa87e28, roughness: 0.52, metalness: 0.28 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x456070,
    roughness: 0.16,
    metalness: 0.55,
    transparent: true,
    opacity: 0.48,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xdbe5ef, roughness: 0.92, metalness: 0.04 });
  const hedgeMat = new THREE.MeshStandardMaterial({ map: textureLib.getFoliageTex(), color: 0x2d4a26, roughness: 0.92 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textureLib.getWoodPlankTex(), roughness: 0.86 });
  const redBarnMat = new THREE.MeshStandardMaterial({ color: 0x7a2424, roughness: 0.8 });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe6cf7c,
    emissive: 0xd98a22,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });

  const pushCol = (x: number, z: number, w: number, d: number, h: number) => {
    colliders.push({ x, z, halfW: w * 0.5, halfD: d * 0.5, height: h });
  };

  // ==================== 1. MONASTERY COURTYARD COMPLEX (Ref Images 2, 4, 6) ====================
  {
    const mx = 112;
    const mz = -182;
    const my = sampleHeight(mx, mz);
    const mon = new THREE.Group();
    mon.position.set(mx, my, mz);

    // Stone courtyard plaza
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(58, 0.7, 52), stoneMat);
    plaza.position.set(0, 0.35, 0);
    plaza.receiveShadow = true;
    mon.add(plaza);

    // Arched stone entry gatehouse + trimmed green hedges walkway
    const gateL = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.2, 4.5), stoneMat);
    gateL.position.set(-5.2, 3.4, 24);
    const gateR = gateL.clone();
    gateR.position.x = 5.2;
    const gateTop = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 4.8), stoneMat);
    gateTop.position.set(0, 7.2, 24);
    const gateRoof = new THREE.Mesh(new THREE.ConeGeometry(11.5, 3.2, 4), terracottaMat);
    gateRoof.rotation.y = Math.PI / 4;
    gateRoof.scale.set(1.2, 1, 0.52);
    gateRoof.position.set(0, 9.8, 24);
    mon.add(gateL, gateR, gateTop, gateRoof);
    pushCol(mx - 5.2, mz + 24, 5.5, 4.5, 8);
    pushCol(mx + 5.2, mz + 24, 5.5, 4.5, 8);

    // Twin manicured hedge lines flanking the stone path
    [-4.2, 4.2].forEach((hx) => {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.8, 16), hedgeMat);
      hedge.position.set(hx, 1.2, 33);
      mon.add(hedge);
    });

    // Main central Monastery Sanctuary + Terracotta roof + Flanking cloister wings
    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(22, 8.8, 16), stoneMat);
    mainHall.position.set(0, 4.7, -15);
    mainHall.castShadow = castShadow;
    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(16.5, 5.0, 4), terracottaMat);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.scale.set(1.2, 1, 0.92);
    mainRoof.position.set(0, 11.4, -15);
    mon.add(mainHall, mainRoof);
    pushCol(mx, mz - 15, 22, 16, 12);

    [-21, 21].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(12, 6.4, 28), stoneMat);
      wing.position.set(wx, 3.5, -2);
      wing.castShadow = castShadow;
      const wRoof = new THREE.Mesh(new THREE.ConeGeometry(12, 3.8, 4), terracottaMat);
      wRoof.rotation.y = Math.PI / 4;
      wRoof.scale.set(0.85, 1, 1.75);
      wRoof.position.set(wx, 8.4, -2);
      mon.add(wing, wRoof);
      pushCol(mx + wx, mz - 2, 12, 28, 9);
    });

    // Iconic Courtyard Olive Tree inside stone octagonal planter
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 1.1, 8), stoneMat);
    planter.position.set(0, 1.0, 4);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.72, 4.6, 8),
      new THREE.MeshStandardMaterial({ map: textureLib.getBarkTex(), color: 0x5c4636, roughness: 0.94 })
    );
    trunk.position.set(0, 3.5, 4);
    const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 1), hedgeMat);
    foliage.scale.set(1.15, 0.78, 1.05);
    foliage.position.set(0, 6.6, 4);
    const foliageTop = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1), hedgeMat);
    foliageTop.position.set(0.8, 7.8, 3.6);
    mon.add(planter, trunk, foliage, foliageTop);
    pushCol(mx, mz + 4, 6.2, 6.2, 4);

    group.add(mon);
  }

  // ==================== 2. RUST OIL REFINERY TOWER & CONVEYOR RAMP (Ref Images 12, 13) ====================
  {
    const rx = -176;
    const rz = -92;
    const ry = sampleHeight(rx, rz);
    const rust = new THREE.Group();
    rust.position.set(rx, ry, rz);

    // Concrete industrial foundation pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(44, 0.6, 44), concreteMat);
    pad.position.set(0, 0.3, 0);
    pad.receiveShadow = true;
    rust.add(pad);

    // Multi-tiered corrugated refinery base house
    const lowerHall = new THREE.Mesh(new THREE.BoxGeometry(16, 7.2, 15), rustSteelMat);
    lowerHall.position.set(0, 3.9, 0);
    lowerHall.castShadow = castShadow;
    const midDeck = new THREE.Mesh(new THREE.BoxGeometry(11, 6.4, 11), darkSteelMat);
    midDeck.position.set(0, 10.6, 0);
    const derrickTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 12.5, 5.8), rustSteelMat);
    derrickTop.position.set(0, 19.6, 0);
    // Iconic top emblem panel
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 6.2), warmGlowMat);
    emblem.position.set(0, 22.8, 0);
    rust.add(lowerHall, midDeck, derrickTop, emblem);
    pushCol(rx, rz, 16, 15, 25);

    // Iconic Long Angled Conveyor Ramp descending from tower to yard!
    const rampLen = 28;
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, rampLen), rustSteelMat);
    ramp.position.set(0, 7.6, 15.5);
    ramp.rotation.x = 0.44;
    ramp.castShadow = castShadow;
    rust.add(ramp);

    // Vertical oil silo + triple industrial smokestacks
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 11, 14), concreteMat);
    silo.position.set(-6.5, 11.5, -5.2);
    rust.add(silo);
    for (let p = 0; p < 3; p++) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 14 + p * 2.5, 8), rustSteelMat);
      pipe.position.set(14 + p * 1.6, 7 + p * 1.2, -10);
      rust.add(pipe);
    }
    pushCol(rx + 15.5, rz - 10, 5.5, 3, 14);

    group.add(rust);
  }

  // ==================== 3. MODERN C6 GLASS RESEARCH LAB & SKYBRIDGE (Ref Images 7, 11) ====================
  {
    const lx = 178;
    const lz = -78;
    const ly = sampleHeight(lx, lz);
    const lab = new THREE.Group();
    lab.position.set(lx, ly, lz);

    // West Wing (White + Orange lower base + Glass corner observation floor)
    const wBase = new THREE.Mesh(new THREE.BoxGeometry(16, 4.2, 16), orangeAccentMat);
    wBase.position.set(-12, 2.1, 0);
    const wUpper = new THREE.Mesh(new THREE.BoxGeometry(17, 5.2, 17), whiteLabMat);
    wUpper.position.set(-12, 6.8, 0);
    wUpper.castShadow = castShadow;
    const wGlass = new THREE.Mesh(new THREE.BoxGeometry(17.4, 3.6, 17.4), glassMat);
    wGlass.position.set(-12, 6.8, 0);
    const roofGarden = new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 1), hedgeMat);
    roofGarden.scale.set(1.15, 0.75, 1.05);
    roofGarden.position.set(-12, 11.4, 0);
    lab.add(wBase, wUpper, wGlass, roofGarden);
    pushCol(lx - 12, lz, 17, 17, 11);

    // East Wing Biodome Annex
    const eWing = new THREE.Mesh(new THREE.BoxGeometry(16, 8.6, 18), whiteLabMat);
    eWing.position.set(14, 4.3, 0);
    eWing.castShadow = castShadow;
    const eStripe = new THREE.Mesh(new THREE.BoxGeometry(16.4, 2.2, 18.4), orangeAccentMat);
    eStripe.position.set(14, 1.4, 0);
    const eDome = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.5, 3.4, 8), glassMat);
    eDome.position.set(14, 10.2, 0);
    lab.add(eWing, eStripe, eDome);
    pushCol(lx + 14, lz, 16, 18, 10);

    // Elevated Cantilevered "C6" Skybridge connecting both wings (drive-under clearance!)
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(16, 4.4, 5.8), darkSteelMat);
    bridge.position.set(1, 7.6, 0);
    bridge.castShadow = castShadow;
    const c6Panel = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.4, 6.1), yellowAccentMat);
    c6Panel.position.set(3.5, 7.6, 0);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.8, 5.6, 2.2), concreteMat);
    pier.position.set(4.5, 2.8, 0);
    lab.add(bridge, c6Panel, pier);

    group.add(lab);
  }

  // ==================== 4. ALCATRAZ PRISON HALL & LIGHTHOUSE (Ref Image 1) ====================
  {
    const ax = -225;
    const az = 185;
    const ay = sampleHeight(ax, az);
    const alc = new THREE.Group();
    alc.position.set(ax, ay, az);

    // Multi-story Cellblock Main Hall with warm illuminated ground-floor windows
    const cellHall = new THREE.Mesh(new THREE.BoxGeometry(30, 11.5, 14), concreteMat);
    cellHall.position.set(0, 5.75, 0);
    cellHall.castShadow = castShadow;
    const cellRoof = new THREE.Mesh(new THREE.BoxGeometry(31, 1.4, 15), darkSteelMat);
    cellRoof.position.set(0, 12.1, 0);
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(26, 2.2, 14.3), warmGlowMat);
    winStrip.position.set(0, 2.6, 0);
    alc.add(cellHall, cellRoof, winStrip);
    pushCol(ax, az, 30, 14, 12);

    // Iconic Coastal Lighthouse with glowing beacon tower
    const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.8, 22, 12), whiteLabMat);
    lhBase.position.set(-22, 11, -12);
    lhBase.castShadow = castShadow;
    const lhLantern = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 3.2, 10), warmGlowMat);
    lhLantern.position.set(-22, 23.4, -12);
    const lhCap = new THREE.Mesh(new THREE.ConeGeometry(2.7, 2.6, 10), darkSteelMat);
    lhCap.position.set(-22, 26.2, -12);
    alc.add(lhBase, lhLantern, lhCap);
    pushCol(ax - 22, az - 12, 7.2, 7.2, 26);

    group.add(alc);
  }

  // ==================== 5. ARCTIC ICEBREAKER SUBMARINE BASE (Ref Images 8, 10) ====================
  {
    const sx = -215;
    const sz = -222;
    const sy = sampleHeight(sx, sz);
    const sub = new THREE.Group();
    sub.position.set(sx, sy, sz);

    // Snowfield base + glacier snowdrifts
    const snowPad = new THREE.Mesh(new THREE.CylinderGeometry(36, 40, 0.8, 16), snowMat);
    snowPad.position.set(0, 0.35, 0);
    snowPad.receiveShadow = true;
    sub.add(snowPad);

    // Giant Ribbed Steel Drydock Tunnel Hull & Conning Tower Sail
    const hullArch = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 24, 16, 1, false, 0, Math.PI), darkSteelMat);
    hullArch.rotation.z = Math.PI / 2;
    hullArch.rotation.y = Math.PI / 2;
    hullArch.position.set(0, 0.6, -4);
    const sailTower = new THREE.Mesh(new THREE.BoxGeometry(5.5, 14, 11), darkSteelMat);
    sailTower.position.set(0, 13.5, -4);
    sailTower.castShadow = castShadow;
    const divePlane = new THREE.Mesh(new THREE.BoxGeometry(13.5, 1.1, 2.6), snowMat);
    divePlane.position.set(0, 16.5, -1);
    const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 9.5, 6), rustSteelMat);
    mast1.position.set(0, 24.5, -4);
    const archGlow = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 0.6), warmGlowMat);
    archGlow.position.set(0, 3.2, 8.1);
    sub.add(hullArch, sailTower, divePlane, mast1, archGlow);
    pushCol(sx, sz - 4, 19, 24, 22);

    // Yellow arctic harbor crane + twin orange snowcat carriers
    const craneArm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 16, 1.4), yellowAccentMat);
    craneArm.position.set(-18, 8.2, 4);
    craneArm.rotation.z = -0.45;
    sub.add(craneArm);
    [-6, 7].forEach((cx, i) => {
      const cat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 5.6), orangeAccentMat);
      cat.position.set(cx, 1.5, 16 + i * 3);
      sub.add(cat);
      pushCol(sx + cx, sz + 16 + i * 3, 3.4, 5.8, 2.4);
    });

    group.add(sub);
  }

  // ==================== 6. SUMMIT RADAR PEAK STATION (Ref Image 5) ====================
  {
    const rx = 212;
    const rz = -222;
    const ry = sampleHeight(rx, rz);
    const sum = new THREE.Group();
    sum.position.set(rx, ry, rz);

    const snowBase = new THREE.Mesh(new THREE.CylinderGeometry(30, 34, 1.4, 12), snowMat);
    snowBase.position.set(0, 0.6, 0);
    sum.add(snowBase);

    const bunker = new THREE.Mesh(new THREE.BoxGeometry(24, 7.8, 16), concreteMat);
    bunker.position.set(0, 4.4, 0);
    bunker.castShadow = castShadow;
    const skylight = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.2, 2.2, 6), glassMat);
    skylight.position.set(-2, 9.4, 0);
    sum.add(bunker, skylight);
    pushCol(rx, rz, 24, 16, 10);

    // Giant Dual Radar Array Dishes on elevated steel gantry
    [-9, 9].forEach((dx, idx) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(4.2, 7.5, 4.2), darkSteelMat);
      stand.position.set(dx, 11.5, idx === 0 ? -4 : 4);
      const dish = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5.2, 1.2), darkSteelMat);
      dish.position.set(dx, 16.5, idx === 0 ? -4 : 4);
      dish.rotation.y = idx === 0 ? 0.5 : -0.5;
      dish.rotation.x = -0.25;
      sum.add(stand, dish);
    });

    // Twin Yellow Cylindrical Fuel Tanks
    [-5, 2].forEach((tx) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 5.4, 12), yellowAccentMat);
      tank.rotation.z = Math.PI / 2;
      tank.position.set(tx, 2.6, 12.5);
      sum.add(tank);
    });
    pushCol(rx - 1.5, rz + 12.5, 12, 3.6, 4);

    group.add(sum);
  }

  // ==================== 7. SATELLITE CLIFF DISH COMPLEX (Ref Image 3) ====================
  {
    const cx = 205;
    const cz = 195;
    const cy = sampleHeight(cx, cz);
    const sat = new THREE.Group();
    sat.position.set(cx, cy, cz);

    // Massive Circular White-and-Blue Parabolic Dish Basin
    const dishRim = new THREE.Mesh(new THREE.TorusGeometry(20, 1.4, 10, 32), whiteLabMat);
    dishRim.rotation.x = Math.PI / 2;
    dishRim.position.set(-8, 1.2, 0);
    const dishFloor = new THREE.Mesh(new THREE.CylinderGeometry(19.5, 14, 1.2, 24), concreteMat);
    dishFloor.position.set(-8, 0.5, 0);
    const receiverTower = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.4, 15, 16), whiteLabMat);
    receiverTower.position.set(11, 7.5, 0);
    receiverTower.castShadow = castShadow;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 1.8, 16), orangeAccentMat);
    stripe.position.set(11, 9.2, 0);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 4.2, 18), darkSteelMat);
    deck.position.set(22, 10.5, 0);
    const controlBox = new THREE.Mesh(new THREE.BoxGeometry(12, 4.5, 11), yellowAccentMat);
    controlBox.position.set(22, 14.8, 0);
    sat.add(dishRim, dishFloor, receiverTower, stripe, deck, controlBox);
    pushCol(cx + 11, cz, 10, 10, 16);
    pushCol(cx + 22, cz, 16, 18, 17);

    group.add(sat);
  }

  // ==================== 8. RANCH FARMHOUSE & RED SILOS VILLAGE (Ref Image 9) ====================
  {
    const fx = 116;
    const fz = 112;
    const fy = sampleHeight(fx, fz);
    const farm = new THREE.Group();
    farm.position.set(fx, fy, fz);

    // Classic Timber Farmhouse with Pitched Roof
    const house = new THREE.Mesh(new THREE.BoxGeometry(13, 5.6, 10), whiteLabMat);
    house.position.set(-10, 2.8, 6);
    house.castShadow = castShadow;
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(9.6, 4.2, 4), woodMat);
    hRoof.rotation.y = Math.PI / 4;
    hRoof.scale.set(1.25, 1, 0.95);
    hRoof.position.set(-10, 7.6, 6);
    farm.add(house, hRoof);
    pushCol(fx - 10, fz + 6, 13, 10, 9);

    // Main Hay Barn + Twin Tall Red Grain Silos!
    const mainBarn = new THREE.Mesh(new THREE.BoxGeometry(16, 7.4, 12), woodMat);
    mainBarn.position.set(10, 3.7, -6);
    mainBarn.castShadow = castShadow;
    const bRoof = new THREE.Mesh(new THREE.ConeGeometry(12.2, 4.6, 4), darkSteelMat);
    bRoof.rotation.y = Math.PI / 4;
    bRoof.scale.set(1.25, 1, 0.95);
    bRoof.position.set(10, 9.6, -6);
    farm.add(mainBarn, bRoof);
    pushCol(fx + 10, fz - 6, 16, 12, 11);

    [
      { x: 2, z: -15 },
      { x: 14, z: -16 },
    ].forEach((sp) => {
      const siloBody = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.2, 12.5, 14), redBarnMat);
      siloBody.position.set(sp.x, 6.25, sp.z);
      siloBody.castShadow = castShadow;
      const siloCap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.8, 14), concreteMat);
      siloCap.position.set(sp.x, 13.8, sp.z);
      farm.add(siloBody, siloCap);
      pushCol(fx + sp.x, fz + sp.z, 6.5, 6.5, 15);
    });

    group.add(farm);
  }

  // ==================== EXTRA CONNECTOR ASPHALT ROADS TO ALL NEW LANDMARKS ====================
  const roadMat = new THREE.MeshStandardMaterial({
    map: textureLib.getAsphaltTex(),
    roughness: 0.72,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const extraRoads: Array<{ x0: number; z0: number; x1: number; z1: number; w: number }> = [
    { x0: 0, z0: 0, x1: 112, z1: -155, w: 9.5 },     // Clock Tower -> Monastery
    { x0: 0, z0: 0, x1: -168, z1: -88, w: 9.5 },     // Clock Tower -> Rust Refinery
    { x0: 0, z0: 0, x1: 162, z1: -76, w: 9.5 },      // Clock Tower -> C6 Lab
    { x0: 0, z0: 0, x1: 108, z1: 108, w: 9.5 },      // Clock Tower -> Ranch Farms
    { x0: 112, z0: -182, x1: 206, z1: -216, w: 8.5 }, // Monastery -> Summit Radar
    { x0: -176, z0: -92, x1: -212, z1: -206, w: 8.5 }, // Rust Refinery -> Arctic Sub Base
    { x0: 116, z0: 112, x1: 196, z1: 186, w: 8.5 },   // Ranch Farms -> Satellite Cliff
    { x0: 0, z0: 145, x1: -210, z1: 182, w: 8.5 },    // South Highway -> Alcatraz Coast
  ];

  extraRoads.forEach((rd) => {
    const dx = rd.x1 - rd.x0;
    const dz = rd.z1 - rd.z0;
    const totalLen = Math.hypot(dx, dz);
    const segs = Math.max(8, Math.round(totalLen / 16));
    const stepLen = totalLen / segs;
    const rotY = Math.atan2(dx, dz);
    for (let s = 0; s < segs; s++) {
      const f = (s + 0.5) / segs;
      const rx = rd.x0 + dx * f;
      const rz = rd.z0 + dz * f;
      const ry = sampleHeight(rx, rz);
      if (ry < 0.12) continue;
      const tile = new THREE.Mesh(new THREE.PlaneGeometry(rd.w, stepLen + 0.8), roadMat);
      tile.rotation.x = -Math.PI / 2;
      tile.rotation.z = rotY;
      tile.position.set(rx, ry + 0.11, rz);
      tile.receiveShadow = true;
      group.add(tile);
    }
  });

  return { group, colliders };
}
