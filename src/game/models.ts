import * as THREE from 'three';
import { getSkinConfig } from './config.ts';
import {
  getArmorById,
  getBagById,
  getGlooSkinById,
  getHelmetById,
  getOutfitById,
  type ArsenalWeaponDef,
  type PlayerWardrobe,
} from './catalog.ts';
import { textureLib } from './textures.ts';
import type { HeroId, SkinId, VehicleId } from '../lib/firestoreStore.ts';

export type GroundLootKind = 'weapon' | 'ammo' | 'medkit' | 'gloo' | 'armor' | 'helmet' | 'bag' | 'gold';
export type LootChestTier = 'common' | 'rare' | 'epic' | 'legendary';

export interface WeaponRigData {
  muzzleTip: THREE.Object3D;
  ejectPort: THREE.Object3D;
  flashGroup: THREE.Group;
  muzzleLight?: THREE.PointLight;
  magMesh: THREE.Group;
}

export interface CharacterRigData {
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  leftElbow: THREE.Group;
  rightArm: THREE.Group;
  rightElbow: THREE.Group;
  rightHandMount: THREE.Group;
  backWeaponMount: THREE.Group;
  leftLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightLeg: THREE.Group;
  rightKnee: THREE.Group;
  gunRig: THREE.Group;
  weaponGroup: THREE.Group | null;
  auraGroup: THREE.Group | null;
  weaponStowed: boolean;
}

export interface DriverSeatConfig {
  x: number;
  y: number;
  z: number;
  scale?: number;
}

export interface VehicleRigData {
  wheels: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  steeringWheel?: THREE.Group;
  driverSeat: DriverSeatConfig;
  extras: {
    cutterReel?: THREE.Group;
    frontScoop?: THREE.Group;
    dumpBed?: THREE.Group;
    tipperPiston?: THREE.Mesh;
    pistonRods?: THREE.Mesh[];
    steamPuffs?: THREE.Mesh[];
    sirens?: THREE.Mesh[];
    mainRotor?: THREE.Group;
    tailRotor?: THREE.Group;
    propeller?: THREE.Group;
    magicGlow?: THREE.Mesh;
    carpetSegments?: THREE.Mesh[];
  };
}

function addContactShadow(parent: THREE.Group, width: number, depth: number) {
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      map: textureLib.getContactShadowTex(),
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  parent.add(shadowPlane);
}

/**
 * Creates a realistic multi-part PBR weapon or farming tool anchored cleanly at its grip (0, 0, 0),
 * pointing along +Z so attaching it to rightHandMount locks the grip directly inside the Hero's palm!
 */
export function createWeaponModel(weaponInput: number | ArsenalWeaponDef, skinId: SkinId): THREE.Group {
  const g = new THREE.Group();
  const sk = getSkinConfig(skinId);

  const def = typeof weaponInput === 'number' ? null : weaponInput;
  const archetype = def
    ? def.archetype
    : weaponInput === 1
      ? 'sniper'
      : weaponInput === 2
        ? 'shotgun'
        : 'rifle';

  const bodyColor = def ? def.primaryColor : sk.color;
  const accentColor = def ? (skinId === 'matte' ? def.accentColor : sk.accent) : sk.accent;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    emissive: def?.melee ? 0x000000 : sk.emissive,
    emissiveIntensity: def?.melee ? 0 : 0.22,
    metalness: def?.melee ? 0.25 : 0.78,
    roughness: def?.melee ? 0.68 : 0.28,
    clearcoat: def?.melee ? 0.1 : 0.38,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    emissive: def?.melee ? 0x000000 : sk.emissive,
    emissiveIntensity: def?.melee ? 0.08 : 0.32,
    metalness: 0.88,
    roughness: 0.18,
    clearcoat: 0.55,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x1b222c,
    metalness: 0.9,
    roughness: 0.24,
  });
  const polymerMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.76,
    metalness: 0.1,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textureLib.getWoodPlankTex(),
    color: 0x8a5436,
    roughness: 0.65,
    metalness: 0.06,
  });

  const magMesh = new THREE.Group();
  let muzzleZ = 0.72;

  const isFarmingTool =
    archetype === 'sickle' ||
    archetype === 'hoe' ||
    archetype === 'spade' ||
    archetype === 'pitchfork' ||
    archetype === 'scythe';

  if (isFarmingTool) {
    // Farming Tools (Daranti, Kudal, Fawda, Pitchfork, Golden Scythe) anchored in Hero's palm
    const shaftLen = archetype === 'sickle' ? 0.42 : 1.12;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.028, shaftLen, 10),
      woodMat
    );
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0.02, shaftLen * 0.42);
    g.add(shaft);

    if (archetype === 'sickle') {
      const blade = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.022, 6, 14, Math.PI * 1.15),
        accentMat
      );
      blade.rotation.y = Math.PI / 2;
      blade.position.set(0, 0.08, 0.48);
      g.add(blade);
      muzzleZ = 0.64;
    } else if (archetype === 'hoe') {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.035), accentMat);
      head.position.set(0, -0.09, 0.96);
      head.rotation.x = 0.2;
      g.add(head);
      muzzleZ = 1.02;
    } else if (archetype === 'spade') {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.34), accentMat);
      blade.position.set(0, 0.01, 1.08);
      g.add(blade);
      muzzleZ = 1.24;
    } else if (archetype === 'pitchfork') {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.045), accentMat);
      bar.position.set(0, 0.02, 0.94);
      g.add(bar);
      for (let t = -1; t <= 1; t++) {
        const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.38, 6), accentMat);
        tine.rotation.x = Math.PI / 2;
        tine.position.set(t * 0.13, 0.02, 1.12);
        g.add(tine);
      }
      muzzleZ = 1.3;
    } else {
      // Golden Scythe
      const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.09), accentMat);
      blade1.position.set(0, -0.22, 0.98);
      blade1.rotation.x = 0.45;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), accentMat);
      tip.position.set(0, -0.48, 0.84);
      tip.rotation.x = Math.PI + 0.5;
      g.add(blade1, tip);
      muzzleZ = 1.1;
    }
  } else {
    // Pistol grip anchored at (0,0,0) so the hero's hand wraps right around it
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.13, 0.064), polymerMat);
    grip.position.set(0, -0.025, 0);
    grip.rotation.x = -0.24;
    const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 6, 12), gunmetalMat);
    triggerGuard.rotation.y = Math.PI / 2;
    triggerGuard.position.set(0, 0.012, 0.055);
    g.add(grip, triggerGuard);

    if (archetype === 'sniper') {
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.095, 0.44), bodyMat);
      rec.position.set(0, 0.075, 0.14);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.36), gunmetalMat);
      rail.position.set(0, 0.128, 0.14);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.11, 0.32), bodyMat);
      stock.position.set(0, 0.055, -0.2);
      const cheekRest = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.032, 0.16), polymerMat);
      cheekRest.position.set(0, 0.118, -0.18);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.72, 12), gunmetalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.092, 0.64);
      const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.19, 12), accentMat);
      supp.rotation.x = Math.PI / 2;
      supp.position.set(0, 0.092, 1.02);
      const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.34, 14), gunmetalMat);
      scopeTube.rotation.x = Math.PI / 2;
      scopeTube.position.set(0, 0.17, 0.16);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.031, 0.031, 0.016, 14),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.2, roughness: 0.05, clearcoat: 1 })
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.17, 0.33);
      const mBox = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.11), accentMat);
      mBox.position.set(0, -0.02, 0.17);
      magMesh.add(mBox);
      g.add(rec, rail, stock, cheekRest, barrel, supp, scopeTube, lens, magMesh);
      muzzleZ = 1.12;
    } else if (archetype === 'shotgun') {
      const sRec = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.092, 0.28), bodyMat);
      sRec.position.set(0, 0.075, 0.11);
      const sStock = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.1, 0.3), woodMat);
      sStock.position.set(0, 0.035, -0.17);
      sStock.rotation.x = 0.14;
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.56, 12), gunmetalMat);
      b1.rotation.x = Math.PI / 2;
      b1.position.set(-0.018, 0.095, 0.48);
      const b2 = b1.clone();
      b2.position.x = 0.018;
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.068, 0.24), accentMat);
      pump.position.set(0, 0.048, 0.42);
      g.add(sRec, sStock, b1, b2, pump, magMesh);
      muzzleZ = 0.78;
    } else if (archetype === 'smg') {
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.085, 0.28), bodyMat);
      rec.position.set(0, 0.075, 0.1);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.24, 10), gunmetalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.082, 0.36);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.2), gunmetalMat);
      stock.position.set(0, 0.072, -0.12);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.052), accentMat);
      mag.position.set(0, -0.045, 0.16);
      mag.rotation.x = 0.15;
      magMesh.add(mag);
      g.add(rec, barrel, stock, magMesh);
      muzzleZ = 0.5;
    } else if (archetype === 'lmg') {
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.115, 0.46), bodyMat);
      rec.position.set(0, 0.08, 0.18);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.46, 12), gunmetalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.095, 0.62);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.11, 0.26), polymerMat);
      stock.position.set(0, 0.055, -0.18);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 14), accentMat);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(0, -0.025, 0.24);
      magMesh.add(drum);
      g.add(rec, barrel, stock, magMesh);
      muzzleZ = 0.88;
    } else if (archetype === 'pistol') {
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.068, 0.25), accentMat);
      slide.position.set(0, 0.078, 0.09);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.22), bodyMat);
      frame.position.set(0, 0.036, 0.08);
      g.add(slide, frame, magMesh);
      muzzleZ = 0.26;
    } else if (archetype === 'launcher') {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.078, 0.92, 14), bodyMat);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, 0.1, 0.24);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.078, 0.16, 14), accentMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(0, 0.1, 0.72);
      const optic = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.14), gunmetalMat);
      optic.position.set(-0.08, 0.14, 0.25);
      g.add(tube, cone, optic, magMesh);
      muzzleZ = 0.84;
    } else {
      // Tactical Assault Rifle
      const aRec = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.095, 0.38), bodyMat);
      aRec.position.set(0, 0.075, 0.13);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.32), gunmetalMat);
      rail.position.set(0, 0.126, 0.14);
      const holo = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.048, 0.085), gunmetalMat);
      holo.position.set(0, 0.152, 0.1);
      const aStock = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.105, 0.26), skinId === 'matte' ? woodMat : bodyMat);
      aStock.position.set(0, 0.048, -0.17);
      aStock.rotation.x = 0.1;
      const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.078, 0.25), accentMat);
      handguard.position.set(0, 0.078, 0.42);
      const foregrip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.095, 8), polymerMat);
      foregrip.position.set(0, 0.01, 0.42);
      const aBar = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.32, 12), gunmetalMat);
      aBar.rotation.x = Math.PI / 2;
      aBar.position.set(0, 0.092, 0.62);
      const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.07, 10), gunmetalMat);
      muzzleBrake.rotation.x = Math.PI / 2;
      muzzleBrake.position.set(0, 0.092, 0.78);
      const sight = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.045, 0.018), gunmetalMat);
      sight.position.set(0, 0.12, 0.73);
      const curvedMag = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.21, 0.082), accentMat);
      curvedMag.position.set(0, -0.04, 0.23);
      curvedMag.rotation.x = 0.28;
      magMesh.add(curvedMag);
      g.add(aRec, rail, holo, aStock, handguard, foregrip, aBar, muzzleBrake, sight, magMesh);
      muzzleZ = 0.83;
    }
  }

  const muzzleTip = new THREE.Object3D();
  muzzleTip.position.set(0, 0.092, muzzleZ);
  g.add(muzzleTip);

  const ejectPort = new THREE.Object3D();
  ejectPort.position.set(-0.05, 0.09, 0.18);
  g.add(ejectPort);

  const flashGroup = new THREE.Group();
  flashGroup.position.copy(muzzleTip.position);
  flashGroup.visible = false;
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let f = 0; f < 3; f++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.3, 5), flashMat);
    spike.rotation.x = Math.PI / 2;
    spike.rotation.z = (f * Math.PI) / 3;
    spike.position.z = 0.12;
    flashGroup.add(spike);
  }
  flashGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), coreMat));
  g.add(flashGroup);

  g.userData = {
    muzzleTip,
    ejectPort,
    flashGroup,
    magMesh,
  } satisfies WeaponRigData;
  return g;
}

export function equipCharacterWeapon(
  charMesh: THREE.Group,
  weaponInput: number | ArsenalWeaponDef,
  skinId: SkinId
) {
  const ud = charMesh.userData as CharacterRigData;
  if (!ud?.gunRig) return;
  while (ud.gunRig.children.length > 0) {
    const oldChild = ud.gunRig.children[0];
    ud.gunRig.remove(oldChild);
    oldChild.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material.dispose();
        }
      }
    });
  }
  const wMesh = createWeaponModel(weaponInput, skinId);
  ud.gunRig.add(wMesh);
  ud.weaponGroup = wMesh;
}

/**
 * Moves the gunRig cleanly between the Hero's right hand (on-foot combat)
 * and the Hero's back sling (when gripping the steering wheel inside a vehicle).
 */
export function setCharacterWeaponStowed(charMesh: THREE.Group, stowed: boolean) {
  const ud = charMesh.userData as CharacterRigData;
  if (!ud || ud.weaponStowed === stowed) return;
  ud.weaponStowed = stowed;
  if (stowed) {
    ud.backWeaponMount.add(ud.gunRig);
    ud.gunRig.position.set(0, 0, 0);
    ud.gunRig.rotation.set(0, 0, 0);
  } else {
    ud.rightHandMount.add(ud.gunRig);
    ud.gunRig.position.set(0, 0, 0);
    // Align grip inside palm so when forearm aims forward, barrel points cleanly ahead
    ud.gunRig.rotation.set(Math.PI / 2, 0, 0);
  }
}

/**
 * Builds a GTA-grade realistic articulated 3D Hero with:
 * - 2-segment arms (shoulder -> elbow -> forearm -> gloved hand)
 * - 2-segment legs (hip -> knee -> shin -> treaded combat boot)
 * - gunRig parented directly inside rightHandMount (ZERO floating!)
 * - Ballistic plate carrier, MOLLE pouches, tactical belt, knee pads, realistic head/hair/gear
 */
export function createCharacterModel(
  charId: HeroId,
  opts: {
    showBackpack?: boolean;
    weaponIdx?: number;
    weaponDef?: ArsenalWeaponDef;
    weaponSkin?: SkinId;
    wardrobe?: Partial<PlayerWardrobe>;
  } = {}
): THREE.Group {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const torsoGroup = new THREE.Group();
  root.add(bodyGroup);
  bodyGroup.add(torsoGroup);
  addContactShadow(root, 1.35, 1.35);

  const outfit = opts.wardrobe?.outfitId ? getOutfitById(opts.wardrobe.outfitId) : null;
  const customOutfit = outfit && outfit.id !== 'outfit_default' ? outfit : null;
  const armorDef = opts.wardrobe?.armorId ? getArmorById(opts.wardrobe.armorId) : null;
  const helmetDef = opts.wardrobe?.helmetId ? getHelmetById(opts.wardrobe.helmetId) : null;
  const bagDef = opts.wardrobe?.bagId ? getBagById(opts.wardrobe.bagId) : null;

  const fabricTex = textureLib.getTacticalFabricTex();
  const fabricBump = textureLib.getFabricBumpTex();
  const skinHex =
    charId === 'aero_bot'
      ? '#dce3eb'
      : charId === 'alien_nova'
        ? '#9ec9d1'
        : charId === 'crimson_titan'
          ? '#2c3645'
          : charId === 'maya_mechanic' || charId === 'sakura_rose' || charId === 'blossom_valkyrie' || charId === 'ribbon_nova'
            ? '#ddb49e'
            : charId === 'crimson_ember'
              ? '#d4a186'
              : charId === 'royal_dj'
                ? '#bc8360'
                : '#c88f6c';
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinHex,
    roughness: charId === 'aero_bot' || charId === 'crimson_titan' ? 0.24 : 0.62,
    metalness: charId === 'aero_bot' || charId === 'crimson_titan' ? 0.72 : 0.02,
  });
  const darkCloth = new THREE.MeshStandardMaterial({
    color: customOutfit
      ? customOutfit.pantsColor
      : charId === 'aero_bot'
        ? 0xcbd5e1
        : charId === 'alien_nova'
          ? 0x6ea6b5
          : charId === 'crimson_titan'
            ? 0x6f1d1b
            : charId === 'maya_mechanic'
              ? 0x2e3c52
              : charId === 'sakura_rose'
                ? 0x7a3b58
                : charId === 'blossom_valkyrie'
                  ? 0x4b384d
                  : charId === 'ribbon_nova'
                    ? 0x3b4d6b
                    : 0x151921,
    map: charId === 'aero_bot' || charId === 'alien_nova' ? undefined : fabricTex,
    bumpMap: charId === 'aero_bot' ? undefined : fabricBump,
    bumpScale: 0.028,
    roughness: charId === 'aero_bot' || charId === 'crimson_titan' ? 0.26 : 0.84,
    metalness: charId === 'aero_bot' || charId === 'crimson_titan' ? 0.62 : 0.06,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: charId === 'aero_bot' ? 0x0f172a : charId === 'alien_nova' ? 0x6794a8 : charId === 'crimson_titan' ? 0x18202c : 0x14171c,
    bumpMap: fabricBump,
    bumpScale: 0.018,
    roughness: 0.44,
    metalness: 0.22,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: customOutfit
      ? customOutfit.bootColor
      : charId === 'aero_bot' || charId === 'cyber_frost' || charId === 'ribbon_nova'
        ? 0x1e242e
        : charId === 'crimson_titan'
          ? 0x7f1d1d
          : charId === 'sakura_rose'
            ? 0x5c243c
            : charId === 'blossom_valkyrie'
              ? 0x2c382a
              : 0x191716,
    roughness: 0.34,
    metalness: charId === 'crimson_titan' || charId === 'aero_bot' ? 0.62 : 0.24,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x7c8a9e, metalness: 0.9, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc28a22, metalness: 0.88, roughness: 0.22 });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.52,
  });

  let torsoMat: THREE.MeshStandardMaterial = darkCloth;
  if (customOutfit) {
    torsoMat = new THREE.MeshStandardMaterial({
      color: customOutfit.torsoColor,
      map: fabricTex,
      bumpMap: fabricBump,
      bumpScale: 0.03,
      roughness: 0.76,
      metalness: 0.12,
    });
  } else if (charId === 'cyber_frost') {
    torsoMat = new THREE.MeshStandardMaterial({
      color: 0x181d24,
      map: textureLib.getCarbonFiberTex(),
      bumpMap: fabricBump,
      bumpScale: 0.032,
      roughness: 0.48,
      metalness: 0.32,
    });
  } else if (charId === 'royal_dj') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x1c212c, map: fabricTex, bumpMap: fabricBump, bumpScale: 0.028, roughness: 0.74, metalness: 0.14 });
  } else if (charId === 'blue_phantom') {
    torsoMat = new THREE.MeshStandardMaterial({
      color: 0x101724,
      map: textureLib.getCarbonFiberTex(),
      bumpMap: fabricBump,
      bumpScale: 0.028,
      roughness: 0.34,
      metalness: 0.58,
    });
  } else if (charId === 'crimson_ember') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x26171c, map: fabricTex, bumpMap: fabricBump, bumpScale: 0.028, roughness: 0.72, metalness: 0.12 });
  } else if (charId === 'aero_bot') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.22, metalness: 0.65 });
  } else if (charId === 'alien_nova') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x7cb9c4, roughness: 0.36, metalness: 0.28 });
  } else if (charId === 'crimson_titan') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x8f1d1d, roughness: 0.26, metalness: 0.86 });
  } else if (charId === 'maya_mechanic') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x9e7a2c, map: fabricTex, bumpMap: fabricBump, bumpScale: 0.028, roughness: 0.76, metalness: 0.1 });
  } else if (charId === 'sakura_rose') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x8c4564, map: fabricTex, bumpMap: fabricBump, bumpScale: 0.026, roughness: 0.72, metalness: 0.08 });
  } else if (charId === 'blossom_valkyrie') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x2c3440, map: fabricTex, bumpMap: fabricBump, bumpScale: 0.026, roughness: 0.68, metalness: 0.18 });
  } else if (charId === 'ribbon_nova') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x2b3648, map: fabricTex, bumpMap: fabricBump, bumpScale: 0.026, roughness: 0.66, metalness: 0.14 });
  } else {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x354030, map: fabricTex, bumpMap: fabricBump, bumpScale: 0.032, roughness: 0.86, metalness: 0.05 });
  }

  // Sculpted Torso + Wardrobe Armor Plate Carrier
  const isHeavyMech = charId === 'crimson_titan';
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(isHeavyMech ? 0.31 : 0.245, isHeavyMech ? 0.22 : 0.185, 0.56, 16),
    torsoMat
  );
  chest.scale.set(isHeavyMech ? 1.32 : 1.2, 1, isHeavyMech ? 0.88 : 0.72);
  chest.position.y = 1.24;
  chest.castShadow = true;
  torsoGroup.add(chest);

  const stylizedNoPlate =
    charId === 'cyber_frost' ||
    charId === 'aero_bot' ||
    charId === 'alien_nova' ||
    charId === 'maya_mechanic' ||
    charId === 'sakura_rose' ||
    charId === 'blossom_valkyrie' ||
    charId === 'ribbon_nova';
  const showArmorPlate = armorDef ? armorDef.style !== 'none' && !stylizedNoPlate : !stylizedNoPlate;
  if (showArmorPlate) {
    const aPrimary = armorDef ? armorDef.primaryColor : 0x1f242c;
    const aAccent = armorDef ? armorDef.accentColor : 0x94a3b8;
    const armorMat = new THREE.MeshPhysicalMaterial({
      color: aPrimary,
      map: fabricTex,
      roughness: armorDef && armorDef.level >= 3 ? 0.32 : 0.72,
      metalness: armorDef && armorDef.level >= 3 ? 0.65 : 0.22,
      clearcoat: armorDef && armorDef.level >= 3 ? 0.6 : 0.1,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: aAccent,
      emissive: armorDef?.style === 'titan' ? aAccent : 0x000000,
      emissiveIntensity: armorDef?.style === 'titan' ? 0.45 : 0,
      metalness: 0.82,
      roughness: 0.24,
    });
    const plateCarrier = new THREE.Mesh(
      new THREE.BoxGeometry(0.43, armorDef?.style === 'heavy' || armorDef?.style === 'titan' ? 0.44 : 0.38, 0.33),
      armorMat
    );
    plateCarrier.position.set(0, 1.26, 0.01);
    plateCarrier.castShadow = true;
    torsoGroup.add(plateCarrier);

    const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.35), trimMat);
    chestTrim.position.set(0, 1.4, 0.015);
    torsoGroup.add(chestTrim);

    if (armorDef && (armorDef.style === 'heavy' || armorDef.style === 'titan' || armorDef.style === 'royal')) {
      const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.22), trimMat);
      pauldronL.position.set(0.28, 1.48, 0.02);
      const pauldronR = pauldronL.clone();
      pauldronR.position.x = -0.28;
      torsoGroup.add(pauldronL, pauldronR);
    }

    for (let p = -1; p <= 1; p++) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.13, 0.065), darkCloth);
      pouch.position.set(p * 0.115, 1.17, 0.185);
      torsoGroup.add(pouch);
    }
  }

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.18, 14), darkCloth);
  pelvis.scale.set(1.12, 1, 0.76);
  pelvis.position.y = 0.9;
  bodyGroup.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.208, 0.208, 0.075, 14),
    new THREE.MeshStandardMaterial({ color: 0x121418, roughness: 0.42, metalness: 0.22 })
  );
  belt.scale.set(1.14, 1, 0.78);
  belt.position.y = 0.97;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.068, 0.042), goldMat);
  buckle.position.set(0, 0.97, 0.165);
  bodyGroup.add(belt, buckle);

  let auraGroup: THREE.Group | null = null;
  if (charId === 'royal_dj') {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.14, 12), torsoMat);
    collar.position.y = 1.54;
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.42, 0.05), goldMat);
    lapelL.position.set(-0.11, 1.28, 0.165);
    lapelL.rotation.z = 0.14;
    const lapelR = lapelL.clone();
    lapelR.position.x = 0.11;
    lapelR.rotation.z = -0.14;
    torsoGroup.add(collar, lapelL, lapelR);
  } else if (charId === 'blue_phantom') {
    const chestLine = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.055, 0.33), cyanGlowMat);
    chestLine.position.set(0, 1.38, 0.02);
    torsoGroup.add(chestLine);
  } else if (charId === 'crimson_ember') {
    const redTrim = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.3,
      roughness: 0.4,
    });
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.33), redTrim);
    sash.position.set(0.02, 1.38, 0.02);
    sash.rotation.z = 0.52;
    torsoGroup.add(sash);
    auraGroup = new THREE.Group();
    auraGroup.position.set(0, 1.25, -0.25);
    const emberRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.016, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    auraGroup.add(emberRing);
    torsoGroup.add(auraGroup);
  } else if (charId === 'aero_bot') {
    // Sleek glossy white android chest vents + dark mechanical waist
    const ventL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.04), cyanGlowMat);
    ventL.position.set(-0.09, 1.18, 0.18);
    const ventR = ventL.clone();
    ventR.position.x = 0.09;
    const shoulderCoreL = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), torsoMat);
    shoulderCoreL.position.set(0.32, 1.46, 0.01);
    const shoulderCoreR = shoulderCoreL.clone();
    shoulderCoreR.position.x = -0.32;
    torsoGroup.add(ventL, ventR, shoulderCoreL, shoulderCoreR);
  } else if (charId === 'alien_nova') {
    // Glowing cyan cosmic energy core on chest
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), cyanGlowMat);
    core.scale.set(1, 1, 0.45);
    core.position.set(0, 1.32, 0.165);
    torsoGroup.add(core);
  } else if (charId === 'crimson_titan') {
    // Heavy Red Transformer Mech pauldrons, armored chest plate & glowing cyan reactor
    const mechDark = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.9, roughness: 0.25 });
    const mechRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, metalness: 0.78, roughness: 0.2, clearcoat: 0.85 });
    const armorBreast = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.36), mechRed);
    armorBreast.position.set(0, 1.32, 0.05);
    const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.34), mechRed);
    pauldronL.position.set(0.38, 1.5, 0.02);
    pauldronL.rotation.z = -0.18;
    const pauldronR = pauldronL.clone();
    pauldronR.position.x = -0.38;
    pauldronR.rotation.z = 0.18;
    const coreL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 12), cyanGlowMat);
    coreL.rotation.x = Math.PI / 2;
    coreL.position.set(-0.28, 1.48, 0.19);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.14), mechDark);
    spine.position.set(0, 1.24, -0.18);
    torsoGroup.add(armorBreast, pauldronL, pauldronR, coreL, spine);
  } else if (charId === 'maya_mechanic') {
    // Yellow utility crop-top suspenders + brass gear belt buckle + arm wrench holster
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.56, 0.35), strapMat);
    strapL.position.set(-0.12, 1.24, 0.01);
    const strapR = strapL.clone();
    strapR.position.x = 0.12;
    const gearBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.022, 8, 12), goldMat);
    gearBuckle.position.set(0, 0.97, 0.18);
    torsoGroup.add(strapL, strapR, gearBuckle);
  } else if (charId === 'sakura_rose' || charId === 'blossom_valkyrie' || charId === 'ribbon_nova') {
    // Sculpted layered pleated combat skirt & ribbon accents
    const skirtCol =
      charId === 'sakura_rose' ? 0xf472b6 : charId === 'blossom_valkyrie' ? 0xec4899 : 0x60a5fa;
    const trimCol =
      charId === 'sakura_rose' ? 0xf8fafc : charId === 'blossom_valkyrie' ? 0x84cc16 : 0xec4899;
    const skirtMat = new THREE.MeshStandardMaterial({ color: skirtCol, roughness: 0.48, metalness: 0.06 });
    const trimMat2 = new THREE.MeshStandardMaterial({ color: trimCol, roughness: 0.44, metalness: 0.1 });
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.38, 0.36, 18), skirtMat);
    skirt.position.set(0, 0.84, 0);
    const frill = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 8, 20), trimMat2);
    frill.rotation.x = Math.PI / 2;
    frill.position.set(0, 0.68, 0);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), trimMat2);
    bow.position.set(0, 1.02, 0.17);
    torsoGroup.add(skirt, frill, bow);
    if (charId === 'blossom_valkyrie') {
      // Emerald leaf shoulder pauldrons
      const leafL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 5), trimMat2);
      leafL.position.set(0.28, 1.5, 0);
      leafL.rotation.z = -0.55;
      const leafR = leafL.clone();
      leafR.position.x = -0.28;
      leafR.rotation.z = 0.55;
      torsoGroup.add(leafL, leafR);
    }
  }

  // Neck + Detailed Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.08, 0.14, 12), skinMat);
  neck.position.y = 1.56;
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.72;
  torsoGroup.add(headGroup);

  const faceMat = new THREE.MeshStandardMaterial({
    map: textureLib.getFaceTex(charId, skinHex),
    roughness: 0.56,
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.162, 20, 18), faceMat);
  head.scale.set(0.92, 1.06, 0.98);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  headGroup.add(head);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.052, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.01, 0.16);
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), skinMat);
  earL.position.set(-0.148, -0.01, 0);
  const earR = earL.clone();
  earR.position.x = 0.148;
  headGroup.add(nose, earL, earR);

  // Wardrobe Helmet override (Cap, Combat, Spetsnaz, Pagdi, Pilot, Samurai, Cyber Crown)
  if (helmetDef && helmetDef.style !== 'none') {
    const hPrimMat = new THREE.MeshPhysicalMaterial({
      color: helmetDef.primaryColor,
      roughness: helmetDef.style === 'pagdi' ? 0.78 : 0.3,
      metalness: helmetDef.style === 'pagdi' ? 0.08 : 0.45,
      clearcoat: helmetDef.style === 'pilot' || helmetDef.style === 'cyber' ? 0.9 : 0.2,
    });
    const hAccMat = new THREE.MeshStandardMaterial({
      color: helmetDef.accentColor,
      emissive: helmetDef.style === 'cyber' ? helmetDef.accentColor : 0x000000,
      emissiveIntensity: helmetDef.style === 'cyber' ? 0.7 : 0,
      metalness: 0.78,
      roughness: 0.22,
    });

    if (helmetDef.style === 'pagdi') {
      const wrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.055, 10, 20), hPrimMat);
      wrap1.rotation.x = Math.PI / 2;
      wrap1.position.y = 0.08;
      const wrap2 = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), hPrimMat);
      wrap2.position.y = 0.06;
      const kalgi = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 6), hAccMat);
      kalgi.position.set(0, 0.2, 0.12);
      kalgi.rotation.x = 0.35;
      headGroup.add(wrap1, wrap2, kalgi);
    } else if (helmetDef.style === 'cap') {
      const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.176, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hPrimMat);
      capDome.position.y = 0.03;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.16), hAccMat);
      brim.position.set(0, 0.06, 0.15);
      headGroup.add(capDome, brim);
    } else {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.192, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hPrimMat);
      dome.position.y = 0.025;
      headGroup.add(dome);
      if (helmetDef.style === 'spetsnaz' || helmetDef.style === 'pilot' || helmetDef.style === 'cyber') {
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.095, 0.08), hAccMat);
        visor.position.set(0, 0.02, 0.155);
        headGroup.add(visor);
      }
      if (helmetDef.style === 'samurai') {
        const crestL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.025), hAccMat);
        crestL.position.set(-0.08, 0.22, 0.14);
        crestL.rotation.z = 0.55;
        const crestR = crestL.clone();
        crestR.position.x = 0.08;
        crestR.rotation.z = -0.55;
        headGroup.add(crestL, crestR);
      }
    }
  } else if (charId === 'cyber_frost') {
    const frostHair = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    });
    const hBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      frostHair
    );
    hBase.position.y = 0.02;
    headGroup.add(hBase);
    for (let s1 = 0; s1 < 7; s1++) {
      const ha = (s1 / 7) * Math.PI * 2;
      const spk = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 5), frostHair);
      spk.position.set(Math.sin(ha) * 0.115, 0.135, Math.cos(ha) * 0.115);
      spk.rotation.set(Math.cos(ha) * 0.52, 0, -Math.sin(ha) * 0.52);
      headGroup.add(spk);
    }
    const mask1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.142, 0.118, 0.11, 12, 1, false, -1.2, 2.4),
      darkCloth
    );
    mask1.position.set(0, -0.065, 0.03);
    headGroup.add(mask1);
  } else if (charId === 'royal_dj') {
    const hairDJ = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.72 });
    const hTop = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.1, 0.27), hairDJ);
    hTop.position.set(0, 0.125, -0.01);
    const shadeMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.1,
      clearcoat: 1,
    });
    const gL = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.052, 0.028), shadeMat);
    gL.position.set(-0.058, 0.015, 0.152);
    const gR = gL.clone();
    gR.position.x = 0.058;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.028), goldMat);
    bridge.position.set(0, 0.025, 0.155);
    headGroup.add(hTop, gL, gR, bridge);
  } else if (charId === 'blue_phantom') {
    const whiteHair = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42 });
    const hCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.172, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      whiteHair
    );
    hCap.position.y = 0.025;
    const fullMask = new THREE.Mesh(new THREE.SphereGeometry(0.168, 16, 14), darkCloth);
    fullMask.scale.set(0.93, 1.04, 0.99);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.046, 0.058), cyanGlowMat);
    visor.position.set(0, 0.02, 0.142);
    headGroup.add(hCap, fullMask, visor);
  } else if (charId === 'crimson_ember') {
    const hairDark = new THREE.MeshStandardMaterial({ color: 0x171418, roughness: 0.52 });
    const streakRed = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x881337,
      emissiveIntensity: 0.3,
      roughness: 0.4,
    });
    const hEm = new THREE.Mesh(
      new THREE.SphereGeometry(0.172, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairDark
    );
    hEm.position.y = 0.02;
    const sweep = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.25, 6), streakRed);
    sweep.position.set(-0.14, -0.02, -0.04);
    sweep.rotation.z = 0.42;
    headGroup.add(hEm, sweep);
  } else if (charId === 'aero_bot') {
    // Sleek glossy white android helmet + glossy black faceplate + dual glowing cyan ring eyes
    const shellMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.12, metalness: 0.35, clearcoat: 1.0 });
    const visorBlack = new THREE.MeshPhysicalMaterial({ color: 0x090d16, roughness: 0.08, metalness: 0.85, clearcoat: 1.0 });
    const botHead = new THREE.Mesh(new THREE.SphereGeometry(0.215, 22, 18), shellMat);
    botHead.scale.set(1.06, 0.96, 1.0);
    const faceVisor = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.135, 0.1), visorBlack);
    faceVisor.position.set(0, 0.0, 0.155);
    const eyeL = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 16), cyanGlowMat);
    eyeL.position.set(-0.072, 0.005, 0.208);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.072;
    const earPodL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 14), shellMat);
    earPodL.rotation.z = Math.PI / 2;
    earPodL.position.set(-0.22, 0, 0);
    const earPodR = earPodL.clone();
    earPodR.position.x = 0.22;
    headGroup.add(botHead, faceVisor, eyeL, eyeR, earPodL, earPodR);
  } else if (charId === 'alien_nova') {
    // Luminous extraterrestrial alien cranium + large bright emerald eyes + pointed alien ears
    const alienSkin = new THREE.MeshPhysicalMaterial({ color: 0xd0f7fb, roughness: 0.28, metalness: 0.06, clearcoat: 0.45 });
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 22, 18), alienSkin);
    cranium.scale.set(1.05, 1.02, 0.96);
    cranium.position.y = 0.03;
    const eyeGreenMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x05080f });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), eyeGreenMat);
    eL.scale.set(1.05, 1.15, 0.65);
    eL.position.set(-0.078, 0.015, 0.162);
    const pL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), pupilMat);
    pL.position.set(-0.078, 0.015, 0.186);
    const eR = eL.clone();
    eR.position.x = 0.078;
    const pR = pL.clone();
    pR.position.x = 0.078;
    const earAL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.15, 8), alienSkin);
    earAL.rotation.z = 1.25;
    earAL.position.set(-0.23, 0.02, -0.02);
    const earAR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.15, 8), alienSkin);
    earAR.rotation.z = -1.25;
    earAR.position.set(0.23, 0.02, -0.02);
    headGroup.add(cranium, eL, pL, eR, pR, earAL, earAR);
  } else if (charId === 'crimson_titan') {
    // Transformer-style Crimson Mech Helmet with twin V-crest antennae & cyan optical slit
    const mechRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, metalness: 0.82, roughness: 0.2, clearcoat: 0.8 });
    const mechSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.92, roughness: 0.25 });
    const helmBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), mechRed);
    const facePlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.08), mechSteel);
    facePlate.position.set(0, -0.03, 0.145);
    const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.042, 0.05), cyanGlowMat);
    eyeVisor.position.set(0, 0.045, 0.165);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.24, 5), mechRed);
    hornL.position.set(-0.14, 0.22, 0.02);
    hornL.rotation.z = 0.22;
    const hornR = hornL.clone();
    hornR.position.x = 0.14;
    hornR.rotation.z = -0.22;
    headGroup.add(helmBox, facePlate, eyeVisor, hornL, hornR);
  } else if (charId === 'maya_mechanic') {
    // Dark bob hairstyle + designer rectangular glasses + hair clip
    const bobHair = new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.55 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.5 });
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), bobHair);
    hairTop.position.y = 0.025;
    const bobL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.18), bobHair);
    bobL.position.set(-0.148, -0.04, -0.02);
    const bobR = bobL.clone();
    bobR.position.x = 0.148;
    const glassL = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.048, 0.02), frameMat);
    glassL.position.set(-0.055, 0.018, 0.155);
    const glassR = glassL.clone();
    glassR.position.x = 0.055;
    headGroup.add(hairTop, bobL, bobR, glassL, glassR);
  } else if (charId === 'sakura_rose') {
    // Blonde hair + frilly white maid headband + crimson bows
    const blondeMat = new THREE.MeshStandardMaterial({ color: 0xe5c88c, roughness: 0.45 });
    const whiteBand = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const pinkBow = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });
    const hairDome = new THREE.Mesh(new THREE.SphereGeometry(0.176, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64), blondeMat);
    hairDome.position.y = 0.025;
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.028, 8, 18, Math.PI), whiteBand);
    headband.position.set(0, 0.06, 0.02);
    const bowL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.04), pinkBow);
    bowL.position.set(-0.15, 0.12, 0.02);
    const bowR = bowL.clone();
    bowR.position.x = 0.15;
    headGroup.add(hairDome, headband, bowL, bowR);
  } else if (charId === 'blossom_valkyrie') {
    // Silver twin-tails + purple/pink floral crown
    const silverHair = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.38 });
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 0.25, roughness: 0.45 });
    const hairDome = new THREE.Mesh(new THREE.SphereGeometry(0.174, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), silverHair);
    hairDome.position.y = 0.025;
    const tailL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 8), silverHair);
    tailL.position.set(-0.2, -0.04, -0.04);
    tailL.rotation.z = 0.28;
    const tailR = tailL.clone();
    tailR.position.x = 0.2;
    tailR.rotation.z = -0.28;
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.026, 8, 18), flowerMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.11;
    headGroup.add(hairDome, tailL, tailR, crown);
  } else if (charId === 'ribbon_nova') {
    // Blonde bob + oversized magenta ribbon crown
    const blondeMat = new THREE.MeshStandardMaterial({ color: 0xd9b98b, roughness: 0.48 });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.38 });
    const hairDome = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64), blondeMat);
    hairDome.position.y = 0.025;
    const bowWingL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.04), ribbonMat);
    bowWingL.position.set(-0.08, 0.19, 0);
    bowWingL.rotation.z = 0.25;
    const bowWingR = bowWingL.clone();
    bowWingR.position.x = 0.08;
    bowWingR.rotation.z = -0.25;
    headGroup.add(hairDome, bowWingL, bowWingR);
  } else {
    const helmMat = new THREE.MeshStandardMaterial({ color: 0x455238, roughness: 0.64, metalness: 0.18 });
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.184, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      helmMat
    );
    helm.position.y = 0.028;
    const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.04), darkCloth);
    nvgMount.position.set(0, 0.11, 0.17);
    const headsetL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.032, 10), darkCloth);
    headsetL.rotation.z = Math.PI / 2;
    headsetL.position.set(-0.165, -0.005, 0);
    const headsetR = headsetL.clone();
    headsetR.position.x = 0.165;
    headGroup.add(helm, nvgMount, headsetL, headsetR);
  }

  // ==================== TWO-SEGMENT ARTICULATED ARMS + HAND-LOCKED WEAPON MOUNT ====================
  const sleeveMat = customOutfit
    ? new THREE.MeshStandardMaterial({ color: customOutfit.sleeveColor, map: fabricTex, roughness: 0.72 })
    : torsoMat;
  const makeArticulatedArm = (sideSign: number) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(sideSign * 0.305, 1.45, 0.02);

    const upperMat = customOutfit ? sleeveMat : charId === 'cyber_frost' ? skinMat : torsoMat;
    const lowerMat = customOutfit ? sleeveMat : charId === 'cyber_frost' ? metalMat : charId === 'royal_dj' ? skinMat : torsoMat;

    const shoulderPad = new THREE.Mesh(new THREE.SphereGeometry(0.084, 12, 10), upperMat);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.29, 12), upperMat);
    upper.position.y = -0.145;
    upper.castShadow = true;

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(0, -0.29, 0);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), lowerMat);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.046, 0.27, 12), lowerMat);
    forearm.position.y = -0.135;
    forearm.castShadow = true;

    const handMount = new THREE.Group();
    handMount.position.set(0, -0.285, 0);
    const handPalm = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.088, 0.052),
      charId === 'blue_phantom' ? cyanGlowMat : gloveMat
    );
    handMount.add(handPalm);

    elbowGroup.add(elbowJoint, forearm, handMount);
    shoulderGroup.add(shoulderPad, upper, elbowGroup);
    return { shoulderGroup, elbowGroup, handMount };
  };

  // In character local space (+Z = forward, +Y = up):
  // Viewer looking at +Z sees right arm on -X! Wait: cross(+Y, +Z) = +X ->
  // Standing facing +Z: +X is the character's LEFT side, -X is the character's RIGHT side!
  const leftArmRig = makeArticulatedArm(1);
  const rightArmRig = makeArticulatedArm(-1);
  torsoGroup.add(leftArmRig.shoulderGroup, rightArmRig.shoulderGroup);

  // ==================== TWO-SEGMENT ARTICULATED LEGS + KNEE PADS ====================
  const pantsMat =
    charId === 'vanguard_recon'
      ? new THREE.MeshStandardMaterial({ color: 0x8f7a5b, map: fabricTex, roughness: 0.84 })
      : darkCloth;

  const makeArticulatedLeg = (sideSign: number) => {
    const hipGroup = new THREE.Group();
    hipGroup.position.set(sideSign * 0.125, 0.86, 0);

    const thighMat =
      charId === 'crimson_ember'
        ? new THREE.MeshStandardMaterial({ color: 0x3b2621, roughness: 0.56 })
        : pantsMat;
    const shinMat = charId === 'vanguard_recon' ? pantsMat : thighMat;

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.074, 0.42, 12), thighMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.42, 0);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.12, 0.11), gloveMat);
    kneePad.position.set(0, 0, 0.032);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.36, 12), shinMat);
    shin.position.y = -0.18;
    shin.castShadow = true;

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.12, 0.25), bootMat);
    boot.position.set(0, -0.38, 0.045);
    boot.castShadow = true;

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.032, 0.26), gloveMat);
    sole.position.set(0, -0.435, 0.045);

    kneeGroup.add(kneePad, shin, boot, sole);
    hipGroup.add(thigh, kneeGroup);
    return { hipGroup, kneeGroup };
  };

  const leftLegRig = makeArticulatedLeg(1);
  const rightLegRig = makeArticulatedLeg(-1);
  bodyGroup.add(leftLegRig.hipGroup, rightLegRig.hipGroup);

  // Wardrobe Backpack / Bag (Tactical, Kisan Jhola, Dragon Wings, Cyber Jetpack)
  if (opts.showBackpack !== false) {
    const bpColor = bagDef ? bagDef.primaryColor : 0x4b3c2c;
    const bpAccColor = bagDef ? bagDef.accentColor : 0x1a1e26;
    const bpMat = new THREE.MeshStandardMaterial({
      color: bpColor,
      map: fabricTex,
      roughness: bagDef?.style === 'jetpack' ? 0.32 : 0.82,
      metalness: bagDef?.style === 'jetpack' ? 0.72 : 0.12,
    });
    const bpAccMat = new THREE.MeshStandardMaterial({
      color: bpAccColor,
      emissive: bagDef?.style === 'jetpack' ? bpAccColor : 0x000000,
      emissiveIntensity: bagDef?.style === 'jetpack' ? 0.65 : 0,
      roughness: 0.35,
      metalness: 0.6,
    });

    if (bagDef?.style === 'jetpack') {
      const packCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.16), bpMat);
      packCore.position.set(0, 1.24, -0.23);
      const podL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 0.44, 10), bpMat);
      podL.position.set(-0.14, 1.22, -0.27);
      const podR = podL.clone();
      podR.position.x = 0.14;
      const nozzleL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 8), bpAccMat);
      nozzleL.position.set(-0.14, 0.96, -0.27);
      const nozzleR = nozzleL.clone();
      nozzleR.position.x = 0.14;
      torsoGroup.add(packCore, podL, podR, nozzleL, nozzleR);
    } else if (bagDef?.style === 'dragon') {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.19), bpMat);
      pack.position.set(0, 1.24, -0.23);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.04), bpAccMat);
      wingL.position.set(-0.28, 1.38, -0.32);
      wingL.rotation.set(0, 0.38, 0.42);
      const wingR = wingL.clone();
      wingR.position.x = 0.28;
      wingR.rotation.set(0, -0.38, -0.42);
      torsoGroup.add(pack, wingL, wingR);
    } else if (bagDef?.style === 'jhola') {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), bpMat);
      sack.scale.set(0.95, 1.2, 0.72);
      sack.position.set(0, 1.2, -0.25);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.22), bpAccMat);
      band.position.set(0, 1.32, -0.24);
      torsoGroup.add(sack, band);
    } else {
      const lvScale = bagDef ? 0.85 + bagDef.level * 0.12 : 1.0;
      const bp = new THREE.Mesh(new THREE.BoxGeometry(0.32 * lvScale, 0.42 * lvScale, 0.18 * lvScale), bpMat);
      bp.position.set(0, 1.24, -0.23);
      bp.castShadow = true;
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.24 * lvScale, 0.17 * lvScale, 0.07), bpAccMat);
      pocket.position.set(0, 1.15, -0.33);
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.36, 6), metalMat);
      antenna.position.set(0.12, 1.56, -0.24);
      torsoGroup.add(bp, pocket, antenna);
    }
  }

  // Back Sling Mount (holds rifle cleanly on back when driving vehicles)
  const backWeaponMount = new THREE.Group();
  backWeaponMount.position.set(0.08, 1.26, -0.34);
  backWeaponMount.rotation.set(0.45, Math.PI / 2, 0.65);
  torsoGroup.add(backWeaponMount);

  // CRITICAL FIX: Parent gunRig DIRECTLY inside rightHandMount so the weapon moves 100% locked to the hero's hand!
  const gunRig = new THREE.Group();
  gunRig.position.set(0, 0, 0);
  gunRig.rotation.set(Math.PI / 2, 0, 0);
  rightArmRig.handMount.add(gunRig);

  // Default tactical two-handed ready stance
  rightArmRig.shoulderGroup.rotation.set(-0.75, 0.12, -0.08);
  rightArmRig.elbowGroup.rotation.set(-0.68, 0.08, 0);
  leftArmRig.shoulderGroup.rotation.set(-0.85, -0.45, 0.15);
  leftArmRig.elbowGroup.rotation.set(-0.72, -0.18, 0);

  root.userData = {
    bodyGroup,
    torsoGroup,
    headGroup,
    leftArm: leftArmRig.shoulderGroup,
    leftElbow: leftArmRig.elbowGroup,
    rightArm: rightArmRig.shoulderGroup,
    rightElbow: rightArmRig.elbowGroup,
    rightHandMount: rightArmRig.handMount,
    backWeaponMount,
    leftLeg: leftLegRig.hipGroup,
    leftKnee: leftLegRig.kneeGroup,
    rightLeg: rightLegRig.hipGroup,
    rightKnee: rightLegRig.kneeGroup,
    gunRig,
    weaponGroup: null,
    auraGroup,
    weaponStowed: false,
  } satisfies CharacterRigData;

  equipCharacterWeapon(root, opts.weaponDef ?? opts.weaponIdx ?? 0, opts.weaponSkin ?? 'dragon_gold');
  return root;
}

/**
 * Applies smooth articulated 3D emote animations to any Hero rig (works in Lobby & Gameplay!).
 */
export function applyEmotePose(rig: CharacterRigData, emoteId: string, t: number): void {
  rig.bodyGroup.position.set(0, 0, 0);
  rig.bodyGroup.rotation.set(0, 0, 0);
  rig.torsoGroup.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0, 0, 0);

  if (emoteId === 'emote_victory') {
    const pump = Math.sin(t * 9);
    rig.bodyGroup.position.y = Math.abs(Math.sin(t * 4.5)) * 0.24;
    rig.leftArm.rotation.set(-2.65 + pump * 0.3, 0, 0.28);
    rig.leftElbow.rotation.set(-0.4, 0, 0);
    rig.rightArm.rotation.set(-2.65 - pump * 0.3, 0, -0.28);
    rig.rightElbow.rotation.set(-0.4, 0, 0);
  } else if (emoteId === 'emote_bhangra') {
    const beat = Math.sin(t * 10);
    rig.bodyGroup.position.y = Math.abs(Math.sin(t * 5)) * 0.28;
    rig.torsoGroup.rotation.z = beat * 0.16;
    rig.leftArm.rotation.set(-2.35, 0.15, 0.55 + beat * 0.28);
    rig.leftElbow.rotation.set(-0.95, 0, 0);
    rig.rightArm.rotation.set(-2.35, -0.15, -0.55 + beat * 0.28);
    rig.rightElbow.rotation.set(-0.95, 0, 0);
    rig.leftLeg.rotation.x = Math.max(0, beat) * -0.75;
    rig.leftKnee.rotation.x = Math.max(0, beat) * 1.1;
    rig.rightLeg.rotation.x = Math.max(0, -beat) * -0.75;
    rig.rightKnee.rotation.x = Math.max(0, -beat) * 1.1;
  } else if (emoteId === 'emote_salute') {
    rig.rightArm.rotation.set(-2.15, -0.25, -0.35);
    rig.rightElbow.rotation.set(-1.35, 0, 0);
    rig.leftArm.rotation.set(0.05, 0, 0.08);
    rig.leftElbow.rotation.set(-0.1, 0, 0);
    rig.headGroup.rotation.x = -0.06;
  } else if (emoteId === 'emote_wave') {
    rig.rightArm.rotation.set(-2.45, 0, -0.45 + Math.sin(t * 10) * 0.38);
    rig.rightElbow.rotation.set(-0.45 + Math.sin(t * 10) * 0.25, 0, 0);
    rig.leftArm.rotation.set(0.1, 0, 0.12);
    rig.leftElbow.rotation.set(-0.2, 0, 0);
  } else if (emoteId === 'emote_pushups') {
    const rep = (Math.sin(t * 5.2) + 1) * 0.5;
    rig.bodyGroup.position.y = -0.72 + rep * 0.26;
    rig.bodyGroup.rotation.x = 1.42;
    rig.leftArm.rotation.set(-1.35 + rep * 0.45, 0, 0.3);
    rig.rightArm.rotation.set(-1.35 + rep * 0.45, 0, -0.3);
    rig.leftElbow.rotation.set(-0.85 + rep * 0.65, 0, 0);
    rig.rightElbow.rotation.set(-0.85 + rep * 0.65, 0, 0);
  } else if (emoteId === 'emote_backflip') {
    const p = Math.min(1, t / 1.4);
    rig.bodyGroup.position.y = Math.sin(p * Math.PI) * 1.65;
    rig.bodyGroup.rotation.x = -p * Math.PI * 2;
    rig.leftLeg.rotation.x = -0.9;
    rig.rightLeg.rotation.x = -0.9;
    rig.leftKnee.rotation.x = 1.3;
    rig.rightKnee.rotation.x = 1.3;
    rig.leftArm.rotation.set(-2.2, 0, 0.4);
    rig.rightArm.rotation.set(-2.2, 0, -0.4);
  } else if (emoteId === 'emote_sit') {
    rig.bodyGroup.position.y = -0.68;
    rig.leftLeg.rotation.set(-1.42, 0.42, 0);
    rig.rightLeg.rotation.set(-1.42, -0.42, 0);
    rig.leftKnee.rotation.set(1.5, 0, 0);
    rig.rightKnee.rotation.set(1.5, 0, 0);
    rig.leftArm.rotation.set(-0.6, 0.2, 0.2);
    rig.rightArm.rotation.set(-0.6, -0.2, -0.2);
    rig.torsoGroup.rotation.y = Math.sin(t * 1.4) * 0.08;
  } else if (emoteId === 'emote_kata') {
    const strike = Math.sin(t * 12);
    rig.torsoGroup.rotation.y = strike * 0.45;
    rig.leftArm.rotation.set(-1.5 + strike * 0.65, -0.2, 0.25);
    rig.rightArm.rotation.set(-1.5 - strike * 0.65, 0.2, -0.25);
    rig.leftLeg.rotation.x = -0.35;
    rig.rightLeg.rotation.x = 0.35;
  } else if (emoteId === 'emote_guitar') {
    const strum = Math.sin(t * 14);
    rig.torsoGroup.rotation.z = Math.sin(t * 3.5) * 0.14;
    rig.leftArm.rotation.set(-1.25, -0.55, 0.2);
    rig.leftElbow.rotation.set(-0.85, 0, 0);
    rig.rightArm.rotation.set(-0.95 + strum * 0.35, 0.3, -0.15);
    rig.rightElbow.rotation.set(-1.05 + strum * 0.25, 0, 0);
  } else {
    // Mic drop
    const drop = Math.min(1, t * 0.8);
    rig.rightArm.rotation.set(-1.55 + drop * 0.4, 0, -0.35);
    rig.rightElbow.rotation.set(-0.3, 0, 0);
    rig.leftArm.rotation.set(-0.4, 0.25, 0.3);
    rig.headGroup.rotation.y = 0.22;
  }
}

/**
 * GTA-grade realistic automotive wheel with beveled rubber sidewall, metallic 5-spoke alloy rim,
 * inner brake disc, and painted caliper.
 */
function createWheelMesh(radius: number, width: number, rimColor: number, lugged: boolean): THREE.Group {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.88, metalness: 0.08 });
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: rimColor,
    metalness: 0.88,
    roughness: 0.18,
    clearcoat: 0.7,
  });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.35 });

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 22), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, width + 0.025, 16), rimMat);
  rim.rotation.z = Math.PI / 2;

  const innerBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, width + 0.035, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e242c, metalness: 0.75, roughness: 0.35 })
  );
  innerBarrel.rotation.z = Math.PI / 2;

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width + 0.055, 10),
    rimMat
  );
  hub.rotation.z = Math.PI / 2;
  g.add(tire, rim, innerBarrel, hub);

  // 5 alloy spokes
  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.045, radius * 0.56, radius * 0.11), rimMat);
    spoke.position.set(0, Math.cos(a) * radius * 0.28, Math.sin(a) * radius * 0.28);
    spoke.rotation.x = a;
    g.add(spoke);
  }

  // Brake caliper peeking through spokes
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(width * 0.55, radius * 0.24, radius * 0.16), brakeMat);
  caliper.position.set(0, radius * 0.28, -radius * 0.18);
  g.add(caliper);

  if (lugged) {
    for (let l = 0; l < 14; l++) {
      const ang = (l / 14) * Math.PI * 2;
      const lug = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.085, 0.12), tireMat);
      lug.position.set(0, Math.cos(ang) * radius, Math.sin(ang) * radius);
      lug.rotation.x = ang;
      g.add(lug);
    }
  }
  return g;
}

/**
 * Helper to create a visible interior steering column + rotatable steering wheel + dashboard
 */
function createCockpitSteering(x: number, y: number, z: number, darkMat: THREE.Material, chromeMat: THREE.Material) {
  const dashGroup = new THREE.Group();
  dashGroup.position.set(x, y, z);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.45, 8), darkMat);
  col.rotation.x = -0.65;
  col.position.set(0, -0.1, 0.16);
  dashGroup.add(col);

  const wheelGroup = new THREE.Group();
  wheelGroup.rotation.x = -0.45;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 8, 18), darkMat);
  const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), chromeMat);
  centerHub.rotation.x = Math.PI / 2;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.032, 0.022), chromeMat);
  wheelGroup.add(rim, centerHub, cross);
  dashGroup.add(wheelGroup);

  return { dashGroup, wheelGroup };
}

/**
 * Builds GTA 6-grade realistic vehicles with clear open/glazed cabins, interiors,
 * steering wheels, steerable front wheels, clearcoat paint, and exact driverSeat
 * coordinates so the Hero is ALWAYS visibly seated and steering inside!
 */
export function createVehicleModel(vehId: VehicleId): THREE.Group {
  const root = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  const extras: VehicleRigData['extras'] = {};
  let steeringWheel: THREE.Group | undefined;
  let driverSeat: DriverSeatConfig = { x: 0, y: 0.72, z: -0.15, scale: 0.94 };

  addContactShadow(root, vehId === 'train' ? 4.0 : 4.4, vehId === 'train' ? 11.6 : 6.6);

  const carbonTex = textureLib.getCarbonFiberTex();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.62, metalness: 0.42 });
  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: carbonTex,
    color: 0x262b34,
    metalness: 0.45,
    roughness: 0.28,
    clearcoat: 0.85,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.12,
    clearcoat: 0.6,
  });
  // Crystal clear automotive tinted glass so Hero sitting inside is 100% visible!
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x94c9e8,
    metalness: 0.12,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const whiteLight = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff4cc,
    emissiveIntensity: 1.6,
    roughness: 0.1,
  });
  const redLight = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });

  const addWheel = (x: number, y: number, z: number, r: number, w: number, rimHex: number, lugged: boolean, isFront: boolean) => {
    const wheelMesh = createWheelMesh(r, w, rimHex, lugged);
    if (isFront) {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      pivot.add(wheelMesh);
      root.add(pivot);
      frontWheelPivots.push(pivot);
    } else {
      wheelMesh.position.set(x, y, z);
      root.add(wheelMesh);
    }
    wheels.push(wheelMesh);
  };

  if (vehId === 'harvester') {
    const limeMat = new THREE.MeshPhysicalMaterial({ color: 0x7cb518, roughness: 0.28, metalness: 0.3, clearcoat: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.35, 5.2), limeMat);
    body.position.set(0, 2.15, -0.4);
    body.castShadow = true;
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.26, 3.6), darkMat);
    stripeL.position.set(0, 2.35, -0.5);
    const cabDeck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 1.9), limeMat);
    cabDeck.position.set(0, 3.05, 1.3);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.65, 0.52), darkMat);
    seat.position.set(0, 3.55, 1.05);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 2.2), darkMat);
    canopy.position.set(0, 4.95, 1.35);
    for (let cp = 0; cp < 4; cp++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.75, 8), darkMat);
      post.position.set(cp % 2 === 0 ? -0.95 : 0.95, 4.08, cp < 2 ? 0.45 : 2.2);
      root.add(post);
    }
    const windH = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.35, 0.05), glassMat);
    windH.position.set(0, 4.12, 2.22);

    const steer = createCockpitSteering(0, 3.92, 1.72, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: 0, y: 2.86, z: 1.15, scale: 0.95 };

    const auger = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.6, 10), limeMat);
    auger.position.set(-1.95, 3.15, -0.6);
    auger.rotation.z = 0.65;
    auger.rotation.x = 0.22;
    const header = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.72, 1.25), limeMat);
    header.position.set(0, 0.92, 3.15);
    header.castShadow = true;
    const cutterReel = new THREE.Group();
    cutterReel.position.set(0, 1.42, 3.52);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.45, 10), darkMat);
    axle.rotation.z = Math.PI / 2;
    cutterReel.add(axle);
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.08, 0.14), darkMat);
      bar.position.set(0, Math.cos(ba) * 0.46, Math.sin(ba) * 0.46);
      cutterReel.add(bar);
    }
    extras.cutterReel = cutterReel;
    const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.1), whiteLight);
    hl1.position.set(-0.9, 2.35, 2.25);
    const hl2 = hl1.clone();
    hl2.position.x = 0.9;
    root.add(body, stripeL, cabDeck, seat, canopy, windH, steer.dashGroup, auger, header, cutterReel, hl1, hl2);

    addWheel(-1.42, 0.95, 1.35, 0.95, 0.56, 0xe2e8f0, true, false);
    addWheel(1.42, 0.95, 1.35, 0.95, 0.56, 0xe2e8f0, true, false);
    addWheel(-1.32, 0.62, -2.15, 0.62, 0.42, 0xe2e8f0, true, true);
    addWheel(1.32, 0.62, -2.15, 0.62, 0.42, 0xe2e8f0, true, true);
  } else if (vehId === 'backhoe') {
    const jcbY = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.28, clearcoat: 0.85 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.85, 3.6), darkMat);
    chassis.position.set(0, 1.05, 0);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.98, 1.85), jcbY);
    hood.position.set(0, 1.72, 1.15);
    hood.castShadow = true;

    // Open-view rollcage cabin with transparent glass so operator is clearly visible
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 1.6), darkMat);
    cabFloor.position.set(0, 1.56, -0.45);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.66, 0.52), darkMat);
    seat.position.set(0, 2.02, -0.72);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.72), jcbY);
    cabRoof.position.set(0, 3.45, -0.45);
    for (let cp = 0; cp < 4; cp++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.88, 0.08), darkMat);
      post.position.set(cp % 2 === 0 ? -0.76 : 0.76, 2.5, cp < 2 ? -1.2 : 0.3);
      root.add(post);
    }
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.65, 1.48), glassMat);
    cabGlass.position.set(0, 2.52, -0.45);
    const steer = createCockpitSteering(0, 2.38, 0.02, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: 0, y: 1.38, z: -0.58, scale: 0.95 };

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 8), chromeMat);
    exhaust.position.set(-0.52, 2.68, 0.95);
    const frontScoop = new THREE.Group();
    frontScoop.position.set(0, 1.45, 0.9);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 2.25), jcbY);
    armL.position.set(-0.82, -0.25, 1.05);
    armL.rotation.x = 0.28;
    const armR = armL.clone();
    armR.position.x = 0.82;
    const bucket = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.78, 0.88), darkMat);
    bucket.position.set(0, -0.78, 2.22);
    bucket.castShadow = true;
    frontScoop.add(armL, armR, bucket);
    extras.frontScoop = frontScoop;

    const boom1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.95, 0.32), jcbY);
    boom1.position.set(0, 2.15, -2.15);
    boom1.rotation.x = -0.35;
    const boom2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.75, 0.28), jcbY);
    boom2.position.set(0, 2.05, -3.15);
    boom2.rotation.x = 0.45;
    const rDig = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.65), darkMat);
    rDig.position.set(0, 1.05, -3.45);
    root.add(chassis, hood, cabFloor, seat, cabGlass, cabRoof, steer.dashGroup, exhaust, frontScoop, boom1, boom2, rDig);

    addWheel(-1.05, 0.58, 1.42, 0.58, 0.38, 0xf59e0b, true, true);
    addWheel(1.05, 0.58, 1.42, 0.58, 0.38, 0xf59e0b, true, true);
    addWheel(-1.12, 0.92, -0.82, 0.92, 0.52, 0xf59e0b, true, false);
    addWheel(1.12, 0.92, -0.82, 0.92, 0.52, 0xf59e0b, true, false);
  } else if (vehId === 'tractor') {
    const capY = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.25, clearcoat: 0.9 });
    const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 2.35), darkMat);
    engineBlock.position.set(0, 1.02, 0.25);
    const bonnet = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.72, 1.75), capY);
    bonnet.position.set(0, 1.56, 0.78);
    bonnet.castShadow = true;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.64, 0.14), darkMat);
    grille.position.set(0, 1.42, 1.66);
    const chromeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.16), chromeMat);
    chromeTrim.position.set(0, 1.76, 1.66);
    const airFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.52, 12), darkMat);
    airFilter.rotation.x = Math.PI / 2;
    airFilter.position.set(-0.56, 1.42, 0.72);

    const steer = createCockpitSteering(0, 2.08, -0.26, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: 0, y: 1.15, z: -0.86, scale: 0.96 };

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.56, 0.48), darkMat);
    seat.position.set(0, 1.82, -0.96);
    const fendL = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 1.15), capY);
    fendL.position.set(-0.88, 1.78, -0.82);
    const fendR = fendL.clone();
    fendR.position.x = 0.88;
    const hlTL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10), whiteLight);
    hlTL.rotation.x = Math.PI / 2;
    hlTL.position.set(-0.34, 1.68, 1.68);
    const hlTR = hlTL.clone();
    hlTR.position.x = 0.34;
    root.add(engineBlock, bonnet, grille, chromeTrim, airFilter, steer.dashGroup, seat, fendL, fendR, hlTL, hlTR);

    addWheel(-0.78, 0.5, 1.25, 0.5, 0.28, 0xdbe2ea, true, true);
    addWheel(0.78, 0.5, 1.25, 0.5, 0.28, 0xdbe2ea, true, true);
    addWheel(-0.92, 0.92, -0.82, 0.92, 0.46, 0xdbe2ea, true, false);
    addWheel(0.92, 0.92, -0.82, 0.92, 0.46, 0xdbe2ea, true, false);
  } else if (vehId === 'dumper') {
    const dumpY = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.28, clearcoat: 0.85 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.45, 6.2), darkMat);
    frame.position.set(0, 0.95, 0);
    // Open glazed heavy truck cab so hero driver sits visibly inside on the right/left
    const cabLower = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.12, 1.98), dumpY);
    cabLower.position.set(0, 1.68, 2.25);
    cabLower.castShadow = true;
    const cabBack = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.35, 0.18), dumpY);
    cabBack.position.set(0, 2.86, 1.34);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.14, 2.02), dumpY);
    cabRoof.position.set(0, 3.56, 2.25);
    for (let cp = 0; cp < 4; cp++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.32, 0.1), dumpY);
      post.position.set(cp % 2 === 0 ? -1.12 : 1.12, 2.88, cp < 2 ? 1.42 : 3.16);
      root.add(post);
    }
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.2, 0.06), glassMat);
    wind.position.set(0, 2.86, 3.22);
    const seatD = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.5), darkMat);
    seatD.position.set(-0.52, 2.38, 1.95);
    const steer = createCockpitSteering(-0.52, 2.66, 2.76, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: -0.52, y: 1.72, z: 2.15, scale: 0.94 };

    const grilleD = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 0.14), darkMat);
    grilleD.position.set(0, 1.55, 3.24);
    const hlD1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.1), whiteLight);
    hlD1.position.set(-0.88, 1.35, 3.26);
    const hlD2 = hlD1.clone();
    hlD2.position.x = 0.88;

    const dumpBed = new THREE.Group();
    dumpBed.position.set(0, 1.25, -2.55);
    const bedBox = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.55, 3.85), darkMat);
    bedBox.position.set(0, 0.95, 1.75);
    bedBox.castShadow = true;
    const canopyShield = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.18, 1.15), darkMat);
    canopyShield.position.set(0, 1.82, 3.72);
    const gravel = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.45, 3.45),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 })
    );
    gravel.position.set(0, 1.65, 1.75);
    dumpBed.add(bedBox, canopyShield, gravel);
    const tipperPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.25, 10), chromeMat);
    tipperPiston.position.set(0, 1.55, 0.75);
    extras.dumpBed = dumpBed;
    extras.tipperPiston = tipperPiston;
    root.add(frame, cabLower, cabBack, cabRoof, wind, seatD, steer.dashGroup, grilleD, hlD1, hlD2, dumpBed, tipperPiston);

    addWheel(-1.24, 0.58, 2.25, 0.58, 0.42, 0x334155, true, true);
    addWheel(1.24, 0.58, 2.25, 0.58, 0.42, 0x334155, true, true);
    addWheel(-1.24, 0.58, -0.95, 0.58, 0.42, 0x334155, true, false);
    addWheel(1.24, 0.58, -0.95, 0.58, 0.42, 0x334155, true, false);
    addWheel(-1.24, 0.58, -2.25, 0.58, 0.42, 0x334155, true, false);
    addWheel(1.24, 0.58, -2.25, 0.58, 0.42, 0x334155, true, false);
  } else if (vehId === 'train') {
    const locoRed = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.28, metalness: 0.42, clearcoat: 0.8 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.16 });
    const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.48, 9.6), darkMat);
    baseFrame.position.set(0, 0.85, 0.6);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 3.6, 18), locoRed);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 2.05, 3.15);
    boiler.castShadow = true;
    const smokebox = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 1.15, 18), darkMat);
    smokebox.rotation.x = Math.PI / 2;
    smokebox.position.set(0, 2.05, 5.15);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.24, 1.45, 14), darkMat);
    stack.position.set(0, 3.52, 5.05);
    const stackCap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.45, 14), locoRed);
    stackCap.position.set(0, 4.42, 5.05);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.65, 12), locoRed);
    dome.position.set(0, 3.05, 3.45);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 10), brassMat);
    bell.position.set(0, 3.12, 2.55);
    const headlamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.35), locoRed);
    headlamp.position.set(0, 3.12, 5.65);
    const lampGlow = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), whiteLight);
    lampGlow.position.set(0, 3.12, 5.84);
    const cowcatcher = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.1, 4), locoRed);
    cowcatcher.rotation.x = Math.PI / 2;
    cowcatcher.rotation.y = Math.PI / 4;
    cowcatcher.position.set(0, 0.72, 6.05);

    // Open-sided engineer cab so the Hero is clearly visible driving the steam locomotive!
    const cabLower = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.15, 1.85), locoRed);
    cabLower.position.set(0, 1.72, 0.55);
    const cabRoofT = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.16, 2.35), darkMat);
    cabRoofT.position.set(0, 3.72, 0.45);
    for (let cp = 0; cp < 4; cp++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.48, 0.12), locoRed);
      post.position.set(cp % 2 === 0 ? -1.04 : 1.04, 2.95, cp < 2 ? -0.3 : 1.4);
      root.add(post);
    }
    const steer = createCockpitSteering(0, 2.66, 1.12, darkMat, brassMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: 0, y: 1.76, z: 0.48, scale: 0.96 };

    const tender = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.55, 3.45), locoRed);
    tender.position.set(0, 1.88, -2.55);
    tender.castShadow = true;
    const coal = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.45, 3.1), darkMat);
    coal.position.set(0, 2.75, -2.55);
    root.add(baseFrame, boiler, smokebox, stack, stackCap, dome, bell, headlamp, lampGlow, cowcatcher, cabLower, cabRoofT, steer.dashGroup, tender, coal);

    const rodL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 2.65), chromeMat);
    rodL.position.set(-1.26, 0.88, 2.25);
    const rodR = rodL.clone();
    rodR.position.x = 1.26;
    root.add(rodL, rodR);
    extras.pistonRods = [rodL, rodR];

    const steamPuffs: THREE.Mesh[] = [];
    for (let sp = 0; sp < 6; sp++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.62 })
      );
      puff.userData.phase = sp / 6;
      puff.position.set(0, 4.55, 5.05);
      root.add(puff);
      steamPuffs.push(puff);
    }
    extras.steamPuffs = steamPuffs;

    [
      { r: 0.85, x: -1.12, z: 3.1, front: true },
      { r: 0.85, x: 1.12, z: 3.1, front: true },
      { r: 0.85, x: -1.12, z: 1.3, front: false },
      { r: 0.85, x: 1.12, z: 1.3, front: false },
      { r: 0.5, x: -1.08, z: -1.5, front: false },
      { r: 0.5, x: 1.08, z: -1.5, front: false },
      { r: 0.5, x: -1.08, z: -3.5, front: false },
      { r: 0.5, x: 1.08, z: -3.5, front: false },
    ].forEach((w, ti) => addWheel(w.x, w.r, w.z, w.r, 0.24, ti < 4 ? 0xdc2626 : 0x52525b, false, false));
  } else if (vehId === 'firetruck') {
    const fireRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.18, metalness: 0.35, clearcoat: 1.0 });
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.8 });

    // Open glazed emergency cab so Hero driver is clearly visible through windshield & windows
    const cabLower = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.16, 2.15), fireRed);
    cabLower.position.set(0, 1.5, 2.1);
    cabLower.castShadow = true;
    const roofW = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.32, 2.12), whiteMat);
    roofW.position.set(0, 3.42, 2.1);
    for (let cp = 0; cp < 4; cp++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 0.1), fireRed);
      post.position.set(cp % 2 === 0 ? -1.14 : 1.14, 2.68, cp < 2 ? 1.12 : 3.08);
      root.add(post);
    }
    const windF = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.18, 0.06), glassMat);
    windF.position.set(0, 2.68, 3.16);
    const seatF = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.5), darkMat);
    seatF.position.set(-0.54, 2.28, 1.75);
    const steer = createCockpitSteering(-0.54, 2.55, 2.6, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: -0.54, y: 1.56, z: 1.98, scale: 0.94 };

    const bumpW = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.45, 0.45), whiteMat);
    bumpW.position.set(0, 0.82, 3.18);
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.25, 3.85), fireRed);
    cargo.position.set(0, 2.02, -1.05);
    cargo.castShadow = true;
    const shutterL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 3.25), chromeMat);
    shutterL.position.set(-1.18, 1.95, -1.05);
    const shutterR = shutterL.clone();
    shutterR.position.x = 1.18;
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 4.15), chromeMat);
    ladder.position.set(0, 3.24, -1.05);
    const s1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.28, 10),
      new THREE.MeshBasicMaterial({ color: 0xff0000 })
    );
    s1.position.set(-0.78, 3.72, 2.45);
    const s2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.28, 10),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    s2.position.set(0.78, 3.72, 2.45);
    extras.sirens = [s1, s2];
    root.add(cabLower, roofW, windF, seatF, steer.dashGroup, bumpW, cargo, shutterL, shutterR, ladder, s1, s2);

    addWheel(-1.24, 0.56, 2.0, 0.56, 0.38, 0xe2e8f0, false, true);
    addWheel(1.24, 0.56, 2.0, 0.56, 0.38, 0xe2e8f0, false, true);
    addWheel(-1.24, 0.56, -1.85, 0.56, 0.38, 0xe2e8f0, false, false);
    addWheel(1.24, 0.56, -1.85, 0.56, 0.38, 0xe2e8f0, false, false);
  } else if (vehId === 'bus') {
    // CG HIGHWAY EXPRESS TRANSIT BUS (Glazed cabin so driver is 100% visible!)
    const busBlue = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.24, metalness: 0.3, clearcoat: 0.88 });
    const busCream = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.28, clearcoat: 0.7 });
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.2, 8.2), busBlue);
    lowerBody.position.set(0, 1.38, 0);
    lowerBody.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.24, 8.2), busCream);
    roof.position.set(0, 3.36, 0);
    const windFront = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.25, 0.06), glassMat);
    windFront.position.set(0, 2.6, 4.08);
    const sideGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 7.6), glassMat);
    sideGlassL.position.set(-1.23, 2.6, 0);
    const sideGlassR = sideGlassL.clone();
    sideGlassR.position.x = 1.23;
    for (let pz = -3.6; pz <= 3.8; pz += 1.85) {
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 0.14), busCream);
      pL.position.set(-1.2, 2.6, pz);
      const pR = pL.clone();
      pR.position.x = 1.2;
      root.add(pL, pR);
    }
    const roofRack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 4.6), chromeMat);
    roofRack.position.set(0, 3.6, -0.8);
    const seatB = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.72, 0.55), darkMat);
    seatB.position.set(-0.62, 2.1, 2.9);
    const steer = createCockpitSteering(-0.62, 2.48, 3.58, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: -0.62, y: 1.54, z: 3.05, scale: 0.94 };
    const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), whiteLight);
    hl1.position.set(-0.88, 1.12, 4.12);
    const hl2 = hl1.clone();
    hl2.position.x = 0.88;
    root.add(lowerBody, roof, windFront, sideGlassL, sideGlassR, roofRack, seatB, steer.dashGroup, hl1, hl2);

    addWheel(-1.28, 0.58, 2.75, 0.58, 0.38, 0xe2e8f0, false, true);
    addWheel(1.28, 0.58, 2.75, 0.58, 0.38, 0xe2e8f0, false, true);
    addWheel(-1.28, 0.58, -2.55, 0.58, 0.42, 0xe2e8f0, false, false);
    addWheel(1.28, 0.58, -2.55, 0.58, 0.42, 0xe2e8f0, false, false);
  } else if (vehId === 'airplane') {
    // SKYHAWK BUSH FIGHTER AIRPLANE
    const planeMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.55, clearcoat: 0.95 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.42, 7.6, 14), planeMat);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.set(0, 1.55, -0.2);
    fuselage.castShadow = true;
    const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.74, 1.35, 14), stripeMat);
    noseCone.rotation.x = Math.PI / 2;
    noseCone.position.set(0, 1.55, 4.25);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.16, 1.75), planeMat);
    wing.position.set(0, 1.62, 0.65);
    wing.castShadow = true;
    const wingTipL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 1.76), stripeMat);
    wingTipL.position.set(-5.1, 1.63, 0.65);
    const wingTipR = wingTipL.clone();
    wingTipR.position.x = 5.1;

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 1.35), stripeMat);
    tailFin.position.set(0, 2.52, -3.45);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 0.88), planeMat);
    hStab.position.set(0, 1.78, -3.55);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), glassMat);
    canopy.scale.set(0.95, 0.95, 2.0);
    canopy.position.set(0, 2.15, 0.55);

    const prop = new THREE.Group();
    prop.position.set(0, 1.55, 4.98);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 0.06), darkMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 0.06), darkMat);
    prop.add(b1, b2);
    extras.propeller = prop;

    const steer = createCockpitSteering(0, 2.12, 1.25, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: 0, y: 1.48, z: 0.52, scale: 0.9 };
    root.add(fuselage, noseCone, wing, wingTipL, wingTipR, tailFin, hStab, canopy, prop, steer.dashGroup);

    addWheel(-1.15, 0.42, 1.2, 0.42, 0.24, 0x334155, false, false);
    addWheel(1.15, 0.42, 1.2, 0.42, 0.24, 0x334155, false, false);
    addWheel(0, 0.28, -3.2, 0.28, 0.2, 0x334155, false, false);
  } else if (vehId === 'helicopter') {
    // BASTAR ATTACK CHOPPER
    const heliMat = new THREE.MeshPhysicalMaterial({ color: 0x334155, roughness: 0.34, metalness: 0.52, clearcoat: 0.65 });
    const accentHeli = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 3.8), heliMat);
    cabinBase.position.set(0, 1.35, 0.4);
    cabinBase.castShadow = true;
    const roofH = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.35, 2.8), heliMat);
    roofH.position.set(0, 3.12, 0.15);
    const windH = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.25, 0.08), glassMat);
    windH.position.set(0, 2.38, 2.15);
    windH.rotation.x = -0.35;
    const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 5.2), heliMat);
    tailBoom.position.set(0, 1.92, -3.6);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 0.85), accentHeli);
    tailFin.position.set(0, 2.55, -6.05);

    // Landing Skids
    const skidL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 8), darkMat);
    skidL.rotation.x = Math.PI / 2;
    skidL.position.set(-1.18, 0.22, 0.4);
    const skidR = skidL.clone();
    skidR.position.x = 1.18;

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 3.62, 0.15);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.52, 8), darkMat);
    mast.position.y = -0.22;
    const bladeA = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.06, 0.28), darkMat);
    const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 8.8), darkMat);
    mainRotor.add(mast, bladeA, bladeB);
    extras.mainRotor = mainRotor;

    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.22, 2.55, -6.12);
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.45, 0.14), accentHeli);
    tailRotor.add(tb);
    extras.tailRotor = tailRotor;

    const steer = createCockpitSteering(0, 2.15, 1.32, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: 0, y: 1.42, z: 0.65, scale: 0.92 };
    root.add(cabinBase, roofH, windH, tailBoom, tailFin, skidL, skidR, mainRotor, tailRotor, steer.dashGroup);
  } else if (vehId === 'magic_broom') {
    // FLYING MAGIC JHADU (Enchanted Wooden Broomstick with glowing golden stardust)
    const broomWood = new THREE.MeshStandardMaterial({
      map: textureLib.getWoodPlankTex(),
      color: 0x7c4a26,
      roughness: 0.62,
    });
    const bristleMat = new THREE.MeshStandardMaterial({ color: 0xd9a13b, roughness: 0.88 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.72 });

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 4.4, 10), broomWood);
    staff.rotation.x = Math.PI / 2;
    staff.position.set(0, 1.08, 0.35);
    staff.castShadow = true;

    const bristles = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.45, 12), bristleMat);
    bristles.rotation.x = Math.PI / 2;
    bristles.position.set(0, 1.08, -2.05);
    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 16), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.15 }));
    goldBand.position.set(0, 1.08, -1.38);

    const magicGlow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), glowMat);
    magicGlow.position.set(0, 1.08, -2.55);
    extras.magicGlow = magicGlow;

    driverSeat = { x: 0, y: 0.96, z: 0.25, scale: 0.96 };
    root.add(staff, bristles, goldBand, magicGlow);
  } else if (vehId === 'magic_carpet') {
    // ROYAL FLYING MAGIC CARPET (Animated Persian/Indian woven segments)
    const carpetRed = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 });
    const carpetGold = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      metalness: 0.5,
      roughness: 0.3,
    });
    const carpetSegments: THREE.Mesh[] = [];
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.09, 0.76), s % 2 === 0 ? carpetRed : carpetGold);
      seg.position.set(0, 1.02, 1.5 - s * 0.75);
      seg.castShadow = true;
      root.add(seg);
      carpetSegments.push(seg);
    }
    extras.carpetSegments = carpetSegments;

    const magicGlow = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.55, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    magicGlow.rotation.x = -Math.PI / 2;
    magicGlow.position.set(0, 0.88, 0);
    extras.magicGlow = magicGlow;
    root.add(magicGlow);

    driverSeat = { x: 0, y: 0.95, z: 0.1, scale: 0.96 };
  } else if (vehId === 'ufo_saucer') {
    // XENO ALIEN UFO FLYING SAUCER (Metallic Saucer Disc + Neon Cyan Rim + Green Tractor Beam!)
    const hullMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const darkAlloy = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.88, roughness: 0.24 });
    const cyanRingMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const greenBeamMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const upperDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 3.6, 0.65, 28), hullMat);
    upperDisc.position.y = 1.65;
    upperDisc.castShadow = true;
    const lowerDisc = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 1.45, 0.55, 28), darkAlloy);
    lowerDisc.position.y = 1.08;
    const neonRim = new THREE.Mesh(new THREE.TorusGeometry(3.56, 0.12, 10, 36), cyanRingMat);
    neonRim.rotation.x = Math.PI / 2;
    neonRim.position.y = 1.36;

    const cockpitDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      glassMat
    );
    cockpitDome.position.y = 1.88;

    const domeRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.08, 8, 24), darkAlloy);
    domeRing.rotation.x = Math.PI / 2;
    domeRing.position.y = 1.92;

    // Thruster pod + glowing green tractor beam cone underneath
    const corePod = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.72, 0.36, 18), darkAlloy);
    corePod.position.y = 0.72;
    const emitter = new THREE.Mesh(new THREE.CircleGeometry(0.68, 18), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
    emitter.rotation.x = Math.PI / 2;
    emitter.position.y = 0.53;
    const tractorBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.75, 2.2, 20, 1, true), greenBeamMat);
    tractorBeam.position.y = -0.52;
    extras.magicGlow = tractorBeam;

    root.add(upperDisc, lowerDisc, neonRim, cockpitDome, domeRing, corePod, emitter, tractorBeam);
    driverSeat = { x: 0, y: 1.52, z: 0.0, scale: 0.9 };
  } else if (vehId === 'boat') {
    // SAMUNDAR CRUISER BOAT (Ocean & Nadi Watercraft)
    const hullWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.16, metalness: 0.18, clearcoat: 1.0 });
    const hullNavy = new THREE.MeshPhysicalMaterial({ color: 0x0e7490, roughness: 0.22, metalness: 0.25, clearcoat: 0.9 });
    const deckTeak = new THREE.MeshStandardMaterial({ map: textureLib.getWoodPlankTex(), color: 0xa16207, roughness: 0.72 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 5.4), hullWhite);
    hull.position.set(0, 0.56, -0.2);
    hull.castShadow = true;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.58, 2.2, 4), hullWhite);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1.16, 1, 0.52);
    bow.position.set(0, 0.62, 3.55);
    const trimLine = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.22, 5.45), hullNavy);
    trimLine.position.set(0, 0.85, -0.2);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.12, 4.6), deckTeak);
    deck.position.set(0, 1.05, -0.25);

    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 0.85), hullWhite);
    consoleBox.position.set(0, 1.52, 0.95);
    const windBoat = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 0.06), glassMat);
    windBoat.position.set(0, 1.88, 1.55);
    windBoat.rotation.x = -0.45;

    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.92, 0.62), darkMat);
    motor.position.set(0, 1.02, -3.15);
    const prop = new THREE.Group();
    prop.position.set(0, 0.38, -3.48);
    prop.add(new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.06), chromeMat));
    prop.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.06), chromeMat));
    extras.propeller = prop;

    const steer = createCockpitSteering(0, 1.98, 0.82, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    driverSeat = { x: 0, y: 1.05, z: 0.15, scale: 0.95 };
    root.add(hull, bow, trimLine, deck, consoleBox, windBoat, motor, prop, steer.dashGroup);
  } else {
    // ==================== GTA 6 HYPERCARS & ROADSTERS (OPEN / CRYSTAL-GLAZED COCKPITS) ====================
    const isCarbon = vehId === 'carbon_v12';
    const isAero = vehId === 'aero_p1';
    const bodyCol = isCarbon ? 0x1e2228 : isAero ? 0x22c55e : 0xe2e8f0;
    const bodyMatSC = new THREE.MeshPhysicalMaterial({
      color: bodyCol,
      map: isCarbon ? carbonTex : undefined,
      metalness: isCarbon ? 0.58 : 0.82,
      roughness: isCarbon ? 0.24 : 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: isCarbon ? 0xd97706 : isAero ? 0x18181b : 0x7f1d1d,
      roughness: 0.62,
    });

    const floorPan = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.22, 4.78), carbonMat);
    floorPan.position.set(0, 0.36, 0);
    const doorSillL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.54, 4.55), bodyMatSC);
    doorSillL.position.set(-0.98, 0.66, 0);
    doorSillL.castShadow = true;
    const doorSillR = doorSillL.clone();
    doorSillR.position.x = 0.98;

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.1, 0.72), carbonMat);
    splitter.position.set(0, 0.28, 2.26);
    const hoodSlope = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.44, 1.72), bodyMatSC);
    hoodSlope.position.set(0, 0.74, 1.54);
    hoodSlope.rotation.x = 0.15;
    hoodSlope.castShadow = true;

    const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.62, 1.62), bodyMatSC);
    rearDeck.position.set(0, 0.84, -1.56);
    rearDeck.castShadow = true;

    const dashboard = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.28, 0.45), carbonMat);
    dashboard.position.set(0, 0.92, 0.62);

    const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.14), bodyMatSC);
    mirrorL.position.set(-1.14, 1.02, 0.62);
    const mirrorR = mirrorL.clone();
    mirrorR.position.x = 1.14;

    const sL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.16), leatherMat);
    sL.position.set(-0.44, 0.92, -0.42);
    sL.rotation.x = -0.22;
    const sR = sL.clone();
    sR.position.x = 0.44;

    const windSC = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.62, 0.05), glassMat);
    windSC.position.set(0, 1.24, 0.62);
    windSC.rotation.x = -0.96;
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.68, 0.08), darkMat);
    pillarL.position.set(-0.88, 1.24, 0.62);
    pillarL.rotation.x = -0.96;
    const pillarR = pillarL.clone();
    pillarR.position.x = 0.88;

    root.add(floorPan, doorSillL, doorSillR, splitter, hoodSlope, rearDeck, dashboard, mirrorL, mirrorR, sL, sR, windSC, pillarL, pillarR);

    if (isAero) {
      const roofTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.05), carbonMat);
      roofTop.position.set(0, 1.54, -0.24);
      root.add(roofTop);
    }

    const steer = createCockpitSteering(-0.44, 1.04, 0.42, darkMat, chromeMat);
    steeringWheel = steer.wheelGroup;
    root.add(steer.dashGroup);
    driverSeat = { x: -0.44, y: 0.22, z: -0.24, scale: 0.88 };

    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.07, 0.36), carbonMat);
    wingBlade.position.set(0, 1.46, -2.2);
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.22), darkMat);
    pylonL.position.set(-0.62, 1.24, -2.14);
    const pylonR = pylonL.clone();
    pylonR.position.x = 0.62;
    const hlSL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.08), whiteLight);
    hlSL.position.set(-0.74, 0.66, 2.38);
    const hlSR = hlSL.clone();
    hlSR.position.x = 0.74;
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.09, 0.08), redLight);
    tailBar.position.set(0, 0.88, -2.39);
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.24, 0.25), carbonMat);
    diffuser.position.set(0, 0.38, -2.35);
    root.add(wingBlade, pylonL, pylonR, hlSL, hlSR, tailBar, diffuser);

    const rimCol = isCarbon ? 0xf59e0b : isAero ? 0x334155 : 0xe2e8f0;
    addWheel(-1.05, 0.42, 1.46, 0.42, 0.34, rimCol, false, true);
    addWheel(1.05, 0.42, 1.46, 0.42, 0.34, rimCol, false, true);
    addWheel(-1.05, 0.42, -1.46, 0.42, 0.36, rimCol, false, false);
    addWheel(1.05, 0.42, -1.46, 0.42, 0.36, rimCol, false, false);
  }

  root.userData = { wheels, frontWheelPivots, steeringWheel, driverSeat, extras } satisfies VehicleRigData;
  return root;
}

/**
 * Deployable tactical Gloo Wall shield mesh styled with the player's equipped Gloo Wall skin.
 */
export function createGlooWallMesh(skinId: string): THREE.Group {
  const skin = getGlooSkinById(skinId);
  const g = new THREE.Group();
  const mainMat = new THREE.MeshPhysicalMaterial({
    color: skin.primaryColor,
    emissive: skin.emissiveColor,
    emissiveIntensity: 0.32,
    roughness: 0.24,
    metalness: 0.35,
    clearcoat: 0.85,
  });
  const trimMat = new THREE.MeshBasicMaterial({ color: skin.accentColor });

  const centerPanel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.35, 0.32), mainMat);
  centerPanel.position.set(0, 1.18, 0);
  centerPanel.castShadow = true;

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.28), mainMat);
  wingL.position.set(-1.75, 1.08, 0.28);
  wingL.rotation.y = 0.42;

  const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.28), mainMat);
  wingR.position.set(1.75, 1.08, 0.28);
  wingR.rotation.y = -0.42;

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.12, 0.36), trimMat);
  topTrim.position.set(0, 2.36, 0);

  g.add(centerPanel, wingL, wingR, topTrim);
  return g;
}

/**
 * Glowing rotating 3D Ground Loot pickup mesh (weapons, armor, helmet, bag, medkit, gloo wall, ammo, gold).
 */
export function createGroundLootMesh(
  kind: GroundLootKind,
  colorHex: number,
  weaponDef?: ArsenalWeaponDef
): THREE.Group {
  const g = new THREE.Group();
  const isWeapon = kind === 'weapon';
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: isWeapon ? 0.85 : 0.45,
    roughness: 0.28,
    metalness: 0.55,
  });

  // Glowing holographic ground ring (picks up HDR bloom cinematically)
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(isWeapon ? 0.52 : 0.42, isWeapon ? 0.72 : 0.6, 20),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isWeapon ? 0.8 : 0.6,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);

  // Subtle vertical rarity beacon beam on map weapons so heroes can spot guns from afar
  if (isWeapon) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.28, 2.2, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 1.15;
    g.add(beam);
  }

  const itemGroup = new THREE.Group();
  itemGroup.position.y = isWeapon ? 0.68 : 0.52;
  if (kind === 'weapon') {
    if (weaponDef) {
      const gunMesh = createWeaponModel(weaponDef, weaponDef.rarity === 'MYTHIC' ? 'cyber_neon' : 'dragon_gold');
      gunMesh.scale.setScalar(1.38);
      gunMesh.rotation.set(0.18, Math.PI / 4, 0.14);
      itemGroup.add(gunMesh);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.92), mat);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.55, 8), mat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.04, 0.58);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.14), mat);
      mag.position.set(0, -0.15, 0.1);
      itemGroup.add(body, barrel, mag);
    }
  } else if (kind === 'medkit') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.34, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.36, metalness: 0.1 })
    );
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.45), mat);
    const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.45), mat);
    itemGroup.add(box, cross1, cross2);
  } else if (kind === 'gloo') {
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mat);
    itemGroup.add(orb);
  } else if (kind === 'helmet') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mat);
    itemGroup.add(dome);
  } else if (kind === 'armor') {
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.22), mat);
    itemGroup.add(vest);
  } else if (kind === 'bag') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.28), mat);
    itemGroup.add(pack);
  } else if (kind === 'gold') {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 14), mat);
    coin.rotation.x = Math.PI / 2;
    itemGroup.add(coin);
  } else {
    const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.34), mat);
    itemGroup.add(ammoBox);
  }
  g.add(itemGroup);
  g.userData.itemGroup = itemGroup;
  return g;
}

/**
 * Multi-panel 3D tactical parachute canopy + suspension cords for airdrop jump stage.
 */
export function createParachuteCanopyMesh(primaryHex: number, accentHex: number): THREE.Group {
  const g = new THREE.Group();
  const primaryMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    roughness: 0.62,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.28,
    roughness: 0.52,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });

  // Curved multi-cell ram-air canopy
  const panelCount = 7;
  for (let i = 0; i < panelCount; i++) {
    const t = (i / (panelCount - 1)) * 2 - 1; // -1..1
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.26, 1.55),
      i % 2 === 0 ? primaryMat : accentMat
    );
    const angle = t * 0.42;
    panel.position.set(t * 2.15, 3.85 - t * t * 0.58, 0);
    panel.rotation.z = -angle;
    g.add(panel);
  }

  // Suspension lines from canopy corners down to hero harness
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const anchors = [
    [-2.0, 3.3, -0.5],
    [-2.0, 3.3, 0.5],
    [2.0, 3.3, -0.5],
    [2.0, 3.3, 0.5],
    [0, 3.7, -0.55],
    [0, 3.7, 0.55],
  ];
  anchors.forEach(([ax, ay, az]) => {
    const dx = -ax * 0.85;
    const dy = 1.45 - ay;
    const dz = -az * 0.7;
    const len = Math.hypot(dx, dy, dz);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 4), lineMat);
    cord.position.set(ax + dx * 0.5, ay + dy * 0.5, az + dz * 0.5);
    cord.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(dx, dy, dz).normalize()
    );
    g.add(cord);
  });

  return g;
}

/**
 * Heavy military cargo transport plane flying overhead during the 15s -> Airdrop Jump stage.
 */
export function createTransportPlaneMesh(): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.44,
    metalness: 0.62,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.4,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.4,
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Fuselage
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 22, 14), hullMat);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 10), hullMat);
  nose.scale.set(1, 0.9, 1.8);
  nose.position.set(0, -0.1, 11.2);
  g.add(nose);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 2.6), glassMat);
  cockpit.position.set(0, 0.95, 9.6);
  g.add(cockpit);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.45, 16), stripeMat);
  stripe.position.set(0, 0.2, 0);
  g.add(stripe);

  // Swept high wings
  const wing = new THREE.Mesh(new THREE.BoxGeometry(28, 0.55, 4.4), hullMat);
  wing.position.set(0, 1.5, 1.2);
  g.add(wing);

  // Twin vertical tail + horizontal stabilizers
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.2, 4.2), hullMat);
  tailFin.position.set(0, 3.6, -9.8);
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.38, 2.2), hullMat);
  hStab.position.set(0, 2.2, -10.2);
  g.add(tailFin, hStab);

  // 4 Jet Engines with HDR glowing nacelles
  [-8.5, -4.5, 4.5, 8.5].forEach((ex) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.58, 3.6, 10), hullMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(ex, 0.65, 2.0);
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 10), glowMat);
    thruster.rotation.x = Math.PI / 2;
    thruster.position.set(ex, 0.65, 0.1);
    g.add(pod, thruster);
  });

  // Wingtip navigation beacons
  [-13.8, 13.8].forEach((wx, idx) => {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      idx === 0 ? beaconMat : new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    b.position.set(wx, 1.5, 1.2);
    g.add(b);
  });

  // Open rear jump ramp glow
  const rampGlow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.3), glowMat);
  rampGlow.position.set(0, -0.3, -11.0);
  g.add(rampGlow);

  return g;
}

/**
 * Glowing 3D Vertical Tactical Lift Pad placed at iconic districts to boost heroes onto rooftops.
 */
export function createLiftPadMesh(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.78,
  });
  const glowRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.65,
    roughness: 0.2,
    metalness: 0.2,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 0.28, 16), baseMat);
  base.position.y = 0.14;
  g.add(base);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.09, 8, 24), glowRingMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.31;
  g.add(innerRing);

  const updraft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.35, 3.8, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  updraft.position.y = 2.0;
  g.add(updraft);
  g.userData.innerRing = innerRing;
  g.userData.updraft = updraft;
  return g;
}

/**
 * Composite multi-part PBR 3D Tier-Based Tactical Loot Chest with hinged lid for house/building interiors.
 */
export function createLootChestMesh(tier: LootChestTier): THREE.Group {
  const palette: Record<LootChestTier, { body: number; trim: number; glow: number }> = {
    common: { body: 0x334155, trim: 0x94a3b8, glow: 0x34d399 },
    rare: { body: 0x1e3a5f, trim: 0x38bdf8, glow: 0x22d3ee },
    epic: { body: 0x3b1d5a, trim: 0xc084fc, glow: 0xa855f7 },
    legendary: { body: 0x422006, trim: 0xf59e0b, glow: 0xfacc15 },
  };
  const pal = palette[tier];

  const root = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: pal.body,
    roughness: 0.36,
    metalness: 0.62,
    clearcoat: 0.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: pal.trim,
    roughness: 0.24,
    metalness: 0.86,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: pal.glow });

  // Base armored crate
  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.56, 0.76), bodyMat);
  baseBox.position.y = 0.28;
  baseBox.castShadow = true;
  root.add(baseBox);

  // Corner reinforced steel brackets
  const cornerGeo = new THREE.BoxGeometry(0.12, 0.58, 0.12);
  [
    [-0.54, -0.34],
    [0.54, -0.34],
    [-0.54, 0.34],
    [0.54, 0.34],
  ].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(cornerGeo, trimMat);
    corner.position.set(cx, 0.29, cz);
    root.add(corner);
  });

  // Glowing front LED tier bar + central brass/alloy clasp
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.055, 0.04), glowMat);
  ledStrip.position.set(0, 0.44, 0.385);
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), trimMat);
  clasp.position.set(0, 0.52, 0.39);
  root.add(ledStrip, clasp);

  // Side carry handles
  const handleGeo = new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI);
  const handleL = new THREE.Mesh(handleGeo, trimMat);
  handleL.rotation.y = Math.PI / 2;
  handleL.rotation.z = Math.PI;
  handleL.position.set(-0.6, 0.36, 0);
  const handleR = handleL.clone();
  handleR.position.x = 0.6;
  root.add(handleL, handleR);

  // Hinged lid group pivoted cleanly at the back top edge (z = -0.38, y = 0.56)
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.56, -0.38);
  const lidMain = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.78), bodyMat);
  lidMain.position.set(0, 0.1, 0.38);
  lidMain.castShadow = true;
  const lidTopCap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.62), trimMat);
  lidTopCap.position.set(0, 0.22, 0.38);
  const lidGlowLine = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.035, 0.05), glowMat);
  lidGlowLine.position.set(0, 0.14, 0.775);
  lidGroup.add(lidMain, lidTopCap, lidGlowLine);
  root.add(lidGroup);

  // Subtle vertical light shimmer beacon so players spot chests inside houses/buildings
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.22, 3.8, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: pal.glow,
      transparent: true,
      opacity: tier === 'legendary' ? 0.34 : tier === 'epic' ? 0.26 : 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beacon.position.y = 2.1;
  root.add(beacon);

  root.userData = { lidGroup, beacon, tier };
  return root;
}

// =========================================================================
// PHOTOREALISTIC CYBER-FROST WOLF COMPANION (LOBBY PET)
// =========================================================================
export function createCyberWolfCompanion(): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, 1.4, 1.75);

  const hideTex = textureLib.getHideTex();
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xdce6f2,
    map: hideTex,
    roughness: 0.72,
    metalness: 0.08,
  });
  const slateArmorMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a3647,
    roughness: 0.3,
    metalness: 0.76,
    clearcoat: 0.45,
  });
  const iceCrystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.14,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  const darkPawMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.45,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.55 });

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.52;
  root.add(bodyPivot);

  // Muscular crouched wolf torso (ribcage + haunches)
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.46, 8, 14), furMat);
  chest.rotation.x = Math.PI / 2 - 0.14;
  chest.scale.set(1.04, 1.0, 0.96);
  chest.position.set(0, 0.06, 0.12);
  chest.castShadow = true;
  bodyPivot.add(chest);

  const rump = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.34, 8, 12), furMat);
  rump.rotation.x = Math.PI / 2 + 0.18;
  rump.position.set(0, -0.02, -0.26);
  rump.castShadow = true;
  bodyPivot.add(rump);

  // Armored tactical saddle & shoulder plating
  const shoulderPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.38), slateArmorMat);
  shoulderPlate.position.set(0, 0.14, 0.14);
  shoulderPlate.rotation.x = 0.15;
  shoulderPlate.castShadow = true;
  bodyPivot.add(shoulderPlate);

  // Glowing Arctic-Cyan Crystalline Mane Spines along neck & back
  const spinePositions: Array<[number, number, number, number, number, number]> = [
    [0, 0.34, 0.34, 0.42, 0.0, 0.45],
    [-0.14, 0.28, 0.28, 0.36, -0.32, 0.52],
    [0.14, 0.28, 0.28, 0.36, 0.32, 0.52],
    [0, 0.32, 0.12, 0.48, 0.0, 0.65],
    [-0.16, 0.25, 0.04, 0.38, -0.38, 0.68],
    [0.16, 0.25, 0.04, 0.38, 0.38, 0.68],
    [0, 0.24, -0.14, 0.35, 0.0, 0.78],
  ];
  spinePositions.forEach(([sx, sy, sz, len, rotZ, rotX]) => {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.065, len, 5), iceCrystalMat);
    shard.position.set(sx, sy, sz);
    shard.rotation.set(-rotX, 0, rotZ);
    shard.castShadow = true;
    bodyPivot.add(shard);
  });

  // Sculpted Fierce Wolf Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.14, 0.48);
  bodyPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 1), furMat);
  cranium.scale.set(0.95, 0.88, 1.12);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.24), furMat);
  snout.position.set(0, -0.04, 0.2);
  headGroup.add(snout);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.2), mouthMat);
  jaw.position.set(0, -0.11, 0.18);
  jaw.rotation.x = 0.22;
  headGroup.add(jaw);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), darkPawMat);
  nose.position.set(0, -0.01, 0.32);
  headGroup.add(nose);

  // Sharp ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 4), slateArmorMat);
    ear.position.set(side * 0.11, 0.18, -0.02);
    ear.rotation.set(-0.2, 0, -side * 0.25);
    headGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeMat);
    eye.position.set(side * 0.082, 0.04, 0.145);
    headGroup.add(eye);
  });

  // Articulated crouched muscular legs + armored paws
  const legSpecs: Array<[number, number, number, number]> = [
    [-0.19, -0.04, 0.32, 0.28],
    [0.19, -0.04, 0.32, 0.28],
    [-0.18, -0.08, -0.34, -0.36],
    [0.18, -0.08, -0.34, -0.36],
  ];
  legSpecs.forEach(([lx, ly, lz, tilt]) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 6, 10), furMat);
    upper.position.y = -0.14;
    upper.rotation.x = tilt;
    upper.castShadow = true;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 10), slateArmorMat);
    lower.position.set(0, -0.34, tilt > 0 ? 0.05 : -0.04);
    lower.rotation.x = -tilt * 0.65;
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.16), darkPawMat);
    paw.position.set(0, -0.45, tilt > 0 ? 0.1 : 0.02);
    legGroup.add(upper, lower, paw);
    bodyPivot.add(legGroup);
  });

  // Sweeping crystalline wolf tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.04, -0.46);
  const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.52, 6), furMat);
  tailBase.rotation.x = -Math.PI * 0.65;
  tailBase.position.set(0, 0.12, -0.2);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 5), iceCrystalMat);
  tailTip.rotation.x = -Math.PI * 0.55;
  tailTip.position.set(0, 0.24, -0.4);
  tailPivot.add(tailBase, tailTip);
  bodyPivot.add(tailPivot);

  root.userData = { bodyPivot, headGroup, tailPivot };
  return root;
}
