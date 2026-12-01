import * as THREE from 'three';
import type { CharacterRigData } from './models.ts';

export type RagdollCause = 'bullet' | 'headshot' | 'shotgun' | 'vehicle' | 'zone';

interface JointState {
  angle: number;
  vel: number;
  min: number;
  max: number;
  rest: number;
  stiffness: number;
  damping: number;
}

interface DroppedWeaponState {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  avx: number;
  avy: number;
  avz: number;
  settled: boolean;
}

export interface RagdollInstance {
  root: THREE.Group;
  rig: CharacterRigData;
  isPlayer: boolean;
  // Root center-of-mass linear kinematics
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  // Pelvis / body orientation kinematics
  bodyPitch: number;
  bodyRoll: number;
  bodyYaw: number;
  vPitch: number;
  vRoll: number;
  vYaw: number;
  fallDir: number; // -1 = backward onto back, +1 = forward onto chest
  targetPitch: number;
  // Articulated limb physics joints
  torsoPitch: JointState;
  torsoRoll: JointState;
  headPitch: JointState;
  headYaw: JointState;
  leftArmX: JointState;
  leftArmZ: JointState;
  leftElbowX: JointState;
  rightArmX: JointState;
  rightArmZ: JointState;
  rightElbowX: JointState;
  leftLegX: JointState;
  leftLegZ: JointState;
  leftKneeX: JointState;
  rightLegX: JointState;
  rightLegZ: JointState;
  rightKneeX: JointState;
  // Dropped weapon physics
  droppedWeapon: DroppedWeaponState | null;
  // Lifecycle
  age: number;
  maxLifetime: number;
  groundHits: number;
  settled: boolean;
  finished: boolean;
}

// Pre-allocated scratch helpers (zero GC inside update loop)
const _wPos = new THREE.Vector3();
const _wQuat = new THREE.Quaternion();
const _wEuler = new THREE.Euler();

function makeJoint(
  angle: number,
  vel: number,
  min: number,
  max: number,
  rest: number,
  stiffness = 4.5,
  damping = 4.2
): JointState {
  return { angle, vel, min, max, rest, stiffness, damping };
}

function stepJoint(j: JointState, dt: number, groundSettling: boolean): void {
  const damp = groundSettling ? j.damping * 1.9 : j.damping;
  const stiff = groundSettling ? j.stiffness * 1.4 : j.stiffness * 0.45;
  const accel = (j.rest - j.angle) * stiff - j.vel * damp;
  j.vel += accel * dt;
  j.angle += j.vel * dt;

  // Enforce anatomical joint limits with damped bounce
  if (j.angle < j.min) {
    j.angle = j.min;
    if (j.vel < 0) j.vel = -j.vel * 0.28;
  } else if (j.angle > j.max) {
    j.angle = j.max;
    if (j.vel > 0) j.vel = -j.vel * 0.28;
  }
}

/**
 * Converts an active character rig into a physically simulated articulated ragdoll
 * driven by impact momentum, gravity, terrain slope contact, and limb joint dynamics.
 */
export function createRagdoll(
  charMesh: THREE.Group,
  worldGroup: THREE.Group,
  opts: {
    cause: RagdollCause;
    impulseX: number;
    impulseY: number;
    impulseZ: number;
    isPlayer?: boolean;
  }
): RagdollInstance | null {
  const rig = charMesh.userData as CharacterRigData | undefined;
  if (!rig?.bodyGroup) return null;

  const isPlayer = Boolean(opts.isPlayer);
  // Ensure character is visible and attached directly to worldGroup
  if (charMesh.parent !== worldGroup) {
    charMesh.getWorldPosition(_wPos);
    worldGroup.add(charMesh);
    charMesh.position.copy(_wPos);
    charMesh.scale.set(1, 1, 1);
  }
  charMesh.visible = true;

  // Hide telegraph rings or glowing auras on eliminated units
  if (rig.auraGroup) {
    rig.auraGroup.visible = false;
  }

  // Compute impulse magnitude and whether hit came from front or back relative to facing
  const faceX = Math.sin(charMesh.rotation.y);
  const faceZ = Math.cos(charMesh.rotation.y);
  const impLen = Math.hypot(opts.impulseX, opts.impulseZ) || 1;
  const dirX = opts.impulseX / impLen;
  const dirZ = opts.impulseZ / impLen;
  const dotFront = dirX * faceX + dirZ * faceZ;
  // If pushed along facing direction (hit from behind) -> fall forward (+1); hit from front -> fall backward (-1)
  const fallDir = dotFront >= 0 ? 1 : -1;
  const sideSign = Math.random() > 0.5 ? 1 : -1;

  // Tune launch velocity & spin based on weapon/impact cause
  let horizSpeed = 4.2;
  let liftVy = 2.4;
  let pitchKick = fallDir * 5.6;
  let rollKick = sideSign * 1.9;
  let yawKick = (Math.random() - 0.5) * 3.8;
  let limbEnergy = 1.0;

  if (opts.cause === 'headshot') {
    horizSpeed = 5.4;
    liftVy = 2.9;
    pitchKick = fallDir * 7.2;
    rollKick = sideSign * 2.6;
    limbEnergy = 1.35;
  } else if (opts.cause === 'shotgun') {
    horizSpeed = 9.2;
    liftVy = 4.6;
    pitchKick = fallDir * 8.4;
    rollKick = sideSign * 3.5;
    yawKick = (Math.random() - 0.5) * 6.5;
    limbEnergy = 1.65;
  } else if (opts.cause === 'vehicle') {
    horizSpeed = Math.max(10.5, Math.min(20, impLen * 0.95));
    liftVy = Math.max(5.8, Math.min(10.5, opts.impulseY + 5.2));
    pitchKick = fallDir * 10.5;
    rollKick = sideSign * 6.4;
    yawKick = (Math.random() - 0.5) * 9.5;
    limbEnergy = 2.0;
  } else if (opts.cause === 'zone') {
    horizSpeed = 1.6;
    liftVy = 0.8;
    pitchKick = 3.2;
    rollKick = sideSign * 1.4;
    limbEnergy = 0.7;
  }

  // Detach the held weapon so it tumbles realistically to the ground beside the body
  let droppedWeapon: DroppedWeaponState | null = null;
  if (rig.gunRig && rig.gunRig.parent) {
    rig.gunRig.getWorldPosition(_wPos);
    rig.gunRig.getWorldQuaternion(_wQuat);
    _wEuler.setFromQuaternion(_wQuat, 'YXZ');

    worldGroup.add(rig.gunRig);
    rig.gunRig.position.copy(_wPos);
    rig.gunRig.rotation.copy(_wEuler);

    droppedWeapon = {
      mesh: rig.gunRig,
      x: _wPos.x,
      y: _wPos.y,
      z: _wPos.z,
      vx: dirX * horizSpeed * 0.65 + (Math.random() - 0.5) * 2.8,
      vy: liftVy * 0.75 + 2.2 + Math.random() * 1.5,
      vz: dirZ * horizSpeed * 0.65 + (Math.random() - 0.5) * 2.8,
      rx: _wEuler.x,
      ry: _wEuler.y,
      rz: _wEuler.z,
      avx: (Math.random() - 0.5) * 11,
      avy: (Math.random() - 0.5) * 9,
      avz: (Math.random() - 0.5) * 12,
      settled: false,
    };
  }

  const targetPitch = fallDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
  const rand = (s: number) => (Math.random() - 0.5) * s * limbEnergy;

  return {
    root: charMesh,
    rig,
    isPlayer,
    x: charMesh.position.x,
    y: charMesh.position.y,
    z: charMesh.position.z,
    vx: dirX * horizSpeed,
    vy: liftVy,
    vz: dirZ * horizSpeed,
    bodyPitch: rig.bodyGroup.rotation.x,
    bodyRoll: rig.bodyGroup.rotation.z,
    bodyYaw: charMesh.rotation.y,
    vPitch: pitchKick,
    vRoll: rollKick,
    vYaw: yawKick,
    fallDir,
    targetPitch,
    torsoPitch: makeJoint(rig.torsoGroup.rotation.x, -fallDir * 4.5 * limbEnergy, -0.65, 0.72, -fallDir * 0.12),
    torsoRoll: makeJoint(rig.torsoGroup.rotation.z, rand(5), -0.5, 0.5, sideSign * 0.14),
    headPitch: makeJoint(
      rig.headGroup.rotation.x,
      opts.cause === 'headshot' ? -fallDir * 14 : -fallDir * 6.5 * limbEnergy,
      -0.85,
      0.82,
      -fallDir * 0.25,
      3.5,
      3.4
    ),
    headYaw: makeJoint(rig.headGroup.rotation.y, rand(11), -0.95, 0.95, sideSign * (0.28 + Math.random() * 0.35), 3.0, 3.2),
    leftArmX: makeJoint(rig.leftArm.rotation.x, rand(12) - 4.0 * limbEnergy, -2.6, 1.15, -0.45 - Math.random() * 0.75, 3.2, 3.6),
    leftArmZ: makeJoint(rig.leftArm.rotation.z, 5.5 * limbEnergy + rand(4), -0.25, 1.55, 0.55 + Math.random() * 0.55, 3.2, 3.6),
    leftElbowX: makeJoint(rig.leftElbow.rotation.x, rand(10), -1.75, -0.05, -0.35 - Math.random() * 0.55, 3.6, 3.8),
    rightArmX: makeJoint(rig.rightArm.rotation.x, rand(12) - 3.6 * limbEnergy, -2.6, 1.15, -0.35 - Math.random() * 0.85, 3.2, 3.6),
    rightArmZ: makeJoint(rig.rightArm.rotation.z, -5.5 * limbEnergy + rand(4), -1.55, 0.25, -0.55 - Math.random() * 0.55, 3.2, 3.6),
    rightElbowX: makeJoint(rig.rightElbow.rotation.x, rand(10), -1.75, -0.05, -0.32 - Math.random() * 0.58, 3.6, 3.8),
    leftLegX: makeJoint(rig.leftLeg.rotation.x, rand(9) + fallDir * 2.5, -1.25, 0.85, (Math.random() - 0.5) * 0.32, 4.2, 4.4),
    leftLegZ: makeJoint(rig.leftLeg.rotation.z, 2.5 * limbEnergy, -0.15, 0.65, 0.14 + Math.random() * 0.26, 4.0, 4.4),
    leftKneeX: makeJoint(rig.leftKnee.rotation.x, 5.5 * limbEnergy, 0.04, 1.65, 0.22 + Math.random() * 0.45, 4.2, 4.5),
    rightLegX: makeJoint(rig.rightLeg.rotation.x, rand(9) - fallDir * 2.2, -1.25, 0.85, (Math.random() - 0.5) * 0.32, 4.2, 4.4),
    rightLegZ: makeJoint(rig.rightLeg.rotation.z, -2.5 * limbEnergy, -0.65, 0.15, -(0.14 + Math.random() * 0.26), 4.0, 4.4),
    rightKneeX: makeJoint(rig.rightKnee.rotation.x, 4.8 * limbEnergy, 0.04, 1.65, 0.18 + Math.random() * 0.5, 4.2, 4.5),
    droppedWeapon,
    age: 0,
    maxLifetime: isPlayer ? 20 : 12,
    groundHits: 0,
    settled: false,
    finished: false,
  };
}

/**
 * Advances one articulated ragdoll instance by dt seconds with zero heap allocations.
 */
export function stepRagdoll(
  rd: RagdollInstance,
  dt: number,
  sampleHeight: (x: number, z: number) => number,
  resolveCollision: (x: number, z: number, r: number) => { x: number; z: number }
): void {
  rd.age += dt;
  if (!rd.isPlayer && rd.age >= rd.maxLifetime) {
    rd.finished = true;
    return;
  }

  // Step detached weapon tumble physics independently
  const dw = rd.droppedWeapon;
  if (dw && !dw.settled) {
    dw.vy -= 22 * dt;
    dw.x += dw.vx * dt;
    dw.y += dw.vy * dt;
    dw.z += dw.vz * dt;
    dw.rx += dw.avx * dt;
    dw.ry += dw.avy * dt;
    dw.rz += dw.avz * dt;

    const wg = sampleHeight(dw.x, dw.z) + 0.09;
    if (dw.y <= wg) {
      dw.y = wg;
      if (Math.abs(dw.vy) > 1.35) {
        dw.vy = -dw.vy * 0.34;
        dw.vx *= 0.62;
        dw.vz *= 0.62;
        dw.avx *= 0.55;
        dw.avy *= 0.55;
        dw.avz *= 0.55;
      } else {
        dw.vy = 0;
        dw.vx *= Math.exp(-9 * dt);
        dw.vz *= Math.exp(-9 * dt);
        dw.avx *= Math.exp(-10 * dt);
        dw.avy *= Math.exp(-10 * dt);
        dw.avz *= Math.exp(-10 * dt);
        // Settle gun flat on its side
        dw.rz += (Math.PI / 2 - dw.rz) * (1 - Math.exp(-8 * dt));
        dw.rx += (0 - dw.rx) * (1 - Math.exp(-8 * dt));
        if (Math.hypot(dw.vx, dw.vz) < 0.08 && Math.abs(dw.avy) < 0.15) {
          dw.settled = true;
        }
      }
    }
    dw.mesh.position.set(dw.x, dw.y, dw.z);
    dw.mesh.rotation.set(dw.rx, dw.ry, dw.rz, 'YXZ');
  }

  // Subtle sink-out during the final 1.2s of non-player ragdoll lifetime so corpses vanish gracefully
  if (!rd.isPlayer && rd.age > rd.maxLifetime - 1.2) {
    const fadeProgress = (rd.age - (rd.maxLifetime - 1.2)) / 1.2;
    rd.root.position.y = rd.y - fadeProgress * 0.55;
    if (dw) dw.mesh.position.y = dw.y - fadeProgress * 0.35;
    return;
  }

  if (rd.settled) return;

  // 1. Center-of-mass ballistic motion + terrain & building collision
  rd.vy -= 24.5 * dt;
  const nextPos = resolveCollision(rd.x + rd.vx * dt, rd.z + rd.vz * dt, 0.55);
  // If bounced off a building wall, dampen & deflect horizontal velocity
  if (Math.hypot(nextPos.x - (rd.x + rd.vx * dt), nextPos.z - (rd.z + rd.vz * dt)) > 0.04) {
    rd.vx *= -0.35;
    rd.vz *= -0.35;
    rd.vYaw += (Math.random() - 0.5) * 4;
  }
  rd.x = nextPos.x;
  rd.z = nextPos.z;
  rd.y += rd.vy * dt;

  const groundY = sampleHeight(rd.x, rd.z);
  // Sample local terrain slope so fallen body conforms to hills
  const hFwd = sampleHeight(rd.x + Math.sin(rd.bodyYaw) * 0.9, rd.z + Math.cos(rd.bodyYaw) * 0.9);
  const hBack = sampleHeight(rd.x - Math.sin(rd.bodyYaw) * 0.9, rd.z - Math.cos(rd.bodyYaw) * 0.9);
  const slopePitch = Math.atan2(hBack - hFwd, 1.8);

  const onGround = rd.y <= groundY + 0.02;
  if (onGround) {
    rd.y = groundY;
    if (rd.vy < -2.6 && rd.groundHits < 2) {
      // Physical ground bounce transfers impulse into limbs!
      const impact = Math.min(1, Math.abs(rd.vy) / 10);
      rd.vy = -rd.vy * 0.26;
      rd.vx *= 0.68;
      rd.vz *= 0.68;
      rd.groundHits++;
      rd.headPitch.vel += (Math.random() - 0.5) * 8 * impact;
      rd.leftArmX.vel += (Math.random() - 0.5) * 9 * impact;
      rd.rightArmX.vel += (Math.random() - 0.5) * 9 * impact;
      rd.leftKneeX.vel += 4.5 * impact;
      rd.rightKneeX.vel += 4.5 * impact;
    } else {
      rd.vy = 0;
      // Ground sliding friction
      const friction = Math.exp(-7.5 * dt);
      rd.vx *= friction;
      rd.vz *= friction;
    }
  }

  // 2. Pelvis orientation dynamics (tumble in air, settle flat onto ground slope)
  const restPitch = rd.targetPitch + slopePitch * rd.fallDir;
  if (onGround && rd.vy <= 0.4) {
    const pitchDiff = restPitch - rd.bodyPitch;
    rd.vPitch += (pitchDiff * 24 - rd.vPitch * 7.2) * dt;
    rd.vRoll += (-rd.bodyRoll * 14 - rd.vRoll * 7.8) * dt;
    rd.vYaw *= Math.exp(-7.5 * dt);
  } else {
    rd.vPitch *= Math.exp(-1.2 * dt);
    rd.vRoll *= Math.exp(-1.4 * dt);
    rd.vYaw *= Math.exp(-1.1 * dt);
  }

  rd.bodyPitch += rd.vPitch * dt;
  rd.bodyRoll += rd.vRoll * dt;
  rd.bodyYaw += rd.vYaw * dt;

  // Clamp pelvis pitch so it doesn't spin endlessly on the ground
  if (onGround && rd.vy === 0) {
    rd.bodyPitch = Math.max(-Math.PI * 0.58, Math.min(Math.PI * 0.58, rd.bodyPitch));
    rd.bodyRoll = Math.max(-0.45, Math.min(0.45, rd.bodyRoll));
  }

  // 3. Step all 16 articulated limb degrees of freedom
  const settling = onGround && Math.abs(rd.vy) < 0.25;
  stepJoint(rd.torsoPitch, dt, settling);
  stepJoint(rd.torsoRoll, dt, settling);
  stepJoint(rd.headPitch, dt, settling);
  stepJoint(rd.headYaw, dt, settling);
  stepJoint(rd.leftArmX, dt, settling);
  stepJoint(rd.leftArmZ, dt, settling);
  stepJoint(rd.leftElbowX, dt, settling);
  stepJoint(rd.rightArmX, dt, settling);
  stepJoint(rd.rightArmZ, dt, settling);
  stepJoint(rd.rightElbowX, dt, settling);
  stepJoint(rd.leftLegX, dt, settling);
  stepJoint(rd.leftLegZ, dt, settling);
  stepJoint(rd.leftKneeX, dt, settling);
  stepJoint(rd.rightLegX, dt, settling);
  stepJoint(rd.rightLegZ, dt, settling);
  stepJoint(rd.rightKneeX, dt, settling);

  // 4. Write transforms cleanly into Three.js CharacterRigData
  const rig = rd.rig;
  rd.root.position.set(rd.x, rd.y, rd.z);
  rd.root.rotation.set(0, rd.bodyYaw, 0);

  // Drop hip height smoothly onto ground as body rotates horizontal (sin(|pitch|) -> ~1)
  const horizontalFactor = Math.min(1, Math.abs(Math.sin(rd.bodyPitch)));
  rig.bodyGroup.position.set(0, 0.22 * horizontalFactor + (1 - horizontalFactor) * 0.02, 0);
  rig.bodyGroup.rotation.set(rd.bodyPitch, 0, rd.bodyRoll, 'XYZ');

  rig.torsoGroup.rotation.set(rd.torsoPitch.angle, 0, rd.torsoRoll.angle);
  rig.headGroup.rotation.set(rd.headPitch.angle, rd.headYaw.angle, 0);

  rig.leftArm.rotation.set(rd.leftArmX.angle, 0, rd.leftArmZ.angle);
  rig.leftElbow.rotation.set(rd.leftElbowX.angle, 0, 0);
  rig.rightArm.rotation.set(rd.rightArmX.angle, 0, rd.rightArmZ.angle);
  rig.rightElbow.rotation.set(rd.rightElbowX.angle, 0, 0);

  rig.leftLeg.rotation.set(rd.leftLegX.angle, 0, rd.leftLegZ.angle);
  rig.leftKnee.rotation.set(rd.leftKneeX.angle, 0, 0);
  rig.rightLeg.rotation.set(rd.rightLegX.angle, 0, rd.rightLegZ.angle);
  rig.rightKnee.rotation.set(rd.rightKneeX.angle, 0, 0);

  // Freeze physics once resting motionless on ground to save CPU
  if (
    settling &&
    rd.age > 1.8 &&
    Math.hypot(rd.vx, rd.vz) < 0.08 &&
    Math.abs(rd.vPitch) < 0.08 &&
    Math.abs(rd.vRoll) < 0.08
  ) {
    rd.settled = true;
  }
}
