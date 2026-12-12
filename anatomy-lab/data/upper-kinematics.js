import { MathUtils, Quaternion, Vector3 } from '../lib/three.js';
import { upperModes, upperTissues } from './upper-model.js';
import { wristCarpalFrames, wristTissues } from './regional-kinematics.js';

const v = (x, y, z) => new Vector3(x, y, z);
const x = v(1, 0, 0), y = v(0, 1, 0), z = v(0, 0, 1);
const down = v(0, -1, 0);
const rotation = (axis, degrees) => new Quaternion().setFromAxisAngle(axis, MathUtils.degToRad(degrees));
const orientation = (rest, next) => new Quaternion().setFromUnitVectors(rest, next.clone().normalize());

// Shared coordinates in the neutral BodyParts3D asset, one model unit per 100 mm.
const sternalJoint = v(-0.19, 1.24, 0.56);
const acJoint = v(-1.43, 1.45, -0.13);
const shoulderJoint = v(-1.64, 1.14, -0.067);
const elbowJoint = v(-2.15, -1.60, -0.10);
const wristJoint = v(-2.51, -3.94, 0.38);
const grip = v(-2.61, -4.50, 0.51);
const armRest = elbowJoint.clone().sub(shoulderJoint);
const forearmRest = wristJoint.clone().sub(elbowJoint);
const handRest = grip.clone().sub(wristJoint);
export const segmentLengths = [armRest.length(), forearmRest.length()];
armRest.normalize();
forearmRest.normalize();
const handDirection = handRest.clone().normalize();

function posture(task, phase) {
  switch (task) {
    case 'pushup': return {
      pitch: 72 - 6 * phase, center: v(0, 5.04 - 2.92 * phase, -1.77 - 0.05 * phase),
      grip: v(-2.37, 0.13, 0.45), fingers: v(0, -0.81, -0.59),
      bend: v(-0.65, -0.25, -1), shoulder: 12 - 10 * phase, scapula: 14 - 19 * phase,
    };
    case 'pullup': return {
      pitch: 3 + 8 * phase, center: v(0, -1.51 + 4.14 * phase, -0.36 - 0.13 * phase),
      grip: v(-2.49, 5.76, 0.50), fingers: v(0, 0.99, 0.14),
      bend: v(-0.86, -0.68, -0.42), shoulder: 19 - 20 * phase, scapula: 25 - 26 * phase,
    };
    case 'press': return {
      pitch: -7 + 7 * phase, center: v(0, 0, 0),
      grip: v(-3.13 + 1.07 * phase, 1.99 + 5.33 * phase, 0.55 - 0.28 * phase),
      fingers: v(0, 0.98, -0.18), bend: v(-0.88, -1, 0.1),
      shoulder: 3 + 16 * phase, scapula: 7 + 24 * phase,
    };
    case 'pullover': {
      const arc = 0.07 + 1.42 * phase;
      return {
        pitch: -90, center: v(0, 0, 0), grip: v(-0.61, 5.43 * Math.cos(arc), -1.06 - (5.43 + 0.69 * phase) * Math.sin(arc)),
        fingers: v(0, Math.cos(arc), -Math.sin(arc)), bend: v(-0.84, -0.40, 0.50),
        shoulder: 3 + 14 * phase, scapula: 5 + 22 * phase,
      };
    }
    case 'row': return {
      pitch: -72 - 8 * phase, center: v(0, -5.79 + 3.45 * phase, 1.94 + 0.16 * phase),
      grip: v(-2.37, 0.13, 0.45), fingers: v(0, 1 - 0.26 * phase, 0.14 - 0.56 * phase),
      bend: v(-0.91, -0.61, 0.23), shoulder: 8 - 9 * phase, scapula: 13 - 21 * phase,
    };
  }
}

function boneAt(rotation, rest, target) {
  return { rotation, position: target.clone().sub(rest.clone().applyQuaternion(rotation)) };
}

const inPose = (point, bone) => point.clone().applyQuaternion(bone.rotation).add(bone.position);
const lateralUnits = { medialRise: 0.30, sternalGlide: 0.36, verticalAC: 0.40, anteriorAC: 0.37 };
const shoulderOffsets = {
  superiorGH: v(0, 0.40, 0), inferiorGH: v(0, -0.39, 0),
  anteriorGH: v(0, 0, 0.43), posteriorGH: v(0, 0, -0.43),
};

function shoulderPose(setup, axis, stimulus) {
  const shift = (key) => (axis === key ? lateralUnits[key] * stimulus : 0);
  const clavicleRotation = rotation(z, -setup.shoulder);
  const clavicle = boneAt(clavicleRotation, sternalJoint,
    sternalJoint.clone().add(v(0, shift('medialRise'), shift('sternalGlide'))));
  const ac = inPose(acJoint, clavicle).add(v(0, -shift('verticalAC'), shift('anteriorAC')));
  const scapulaRotation = rotation(y, -setup.scapula * 0.44).multiply(rotation(z, -setup.scapula));
  const scapula = boneAt(scapulaRotation, acJoint, ac);
  const shoulder = inPose(shoulderJoint, scapula);
  if (shoulderOffsets[axis]) shoulder.addScaledVector(shoulderOffsets[axis], stimulus);
  return { clavicle, scapula, shoulder };
}

function elbowBetween(shoulder, wrist, preferred, elbowBias) {
  const [upper, lower] = segmentLengths;
  const direction = wrist.clone().sub(shoulder);
  const distance = direction.length();
  direction.normalize();
  const along = (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
  const bend = preferred.clone().addScaledVector(direction, -preferred.dot(direction)).normalize();
  bend.applyAxisAngle(direction, elbowBias);
  return shoulder.clone().addScaledVector(direction, along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, upper ** 2 - along ** 2)));
}

function degrees(first, second) {
  return MathUtils.radToDeg(first.angleTo(second));
}

export function upperPose(task, phase, tissue, mode, selectedSide, exaggeration = 1) {
  const setup = posture(task, phase);
  const axis = (upperTissues[tissue] ?? wristTissues[tissue]).motion;
  const demand = 0.09 + 0.91 * Math.sin(phase * Math.PI / 2) ** 1.45;
  const difference = upperModes[mode].deviation * demand * exaggeration;
  const sideSign = selectedSide === 'left' ? -1 : 1;
  const torsoRotation = rotation(z, sideSign * 7.1 * difference)
    .multiply(rotation(y, sideSign * 6.1 * difference)).multiply(rotation(x, setup.pitch));
  const inverseTorso = torsoRotation.clone().invert();
  const torso = { rotation: torsoRotation, position: setup.center.clone() };
  const arms = {};
  const hands = {};
  for (const side of ['right', 'left']) {
    const mirrored = side === 'left';
    const mirror = vector => { if (mirrored) vector.x *= -1; return vector; };
    // The reference and support arm share the task pose. Only the selected
    // arm receives the signed deviation from that reference.
    const stimulus = side === selectedSide ? difference : 0;
    // Keep accessory joint translations subordinate to the visible trunk and arm motion.
    const jointStimulus = MathUtils.clamp(stimulus, -0.8, 0.8);
    const { clavicle, scapula, shoulder } = shoulderPose(setup, axis, jointStimulus);
    const hand = mirror(setup.grip.clone());
    if (task === 'press' && side === selectedSide) {
      hand.x += sideSign * 0.32 * difference;
      hand.y -= 0.43 * difference;
      hand.z += 0.42 * difference;
    }
    const fingersWorld = setup.fingers.clone().normalize();
    if (tissue in wristTissues) {
      const curve = axis === 'wristExtend' ? 19 : axis === 'wristFlex' ? -19 : 10;
      fingersWorld.applyAxisAngle(x, MathUtils.degToRad(stimulus * curve));
    }
    const fingers = mirror(fingersWorld.clone().applyQuaternion(inverseTorso));
    const handRotation = orientation(handDirection, fingers);
    const wristWorld = hand.clone().addScaledVector(fingersWorld, -handRest.length());
    arms[side] = { clavicle, scapula, shoulder, handRotation, wristWorld, mirror, stimulus };
    hands[side] = hand;
  }

  // Keep both contacts in reach without moving either grip. Any adjustment
  // translates the shared thorax and therefore applies to both arms.
  for (let pass = 0; pass < 4; pass++) {
    for (const arm of Object.values(arms)) {
      const socket = arm.mirror(arm.shoulder.clone()).applyQuaternion(torsoRotation).add(torso.position);
      const reach = arm.wristWorld.clone().sub(socket);
      const excess = reach.length() - (segmentLengths[0] + segmentLengths[1] - 0.035);
      if (excess > 0) torso.position.addScaledVector(reach.normalize(), excess);
    }
  }

  for (const [side, arm] of Object.entries(arms)) {
    const { clavicle, scapula, shoulder, handRotation, wristWorld, mirror, stimulus } = arm;
    const wrist = mirror(wristWorld.clone().sub(torso.position).applyQuaternion(inverseTorso));
    const bias = axis === 'medialElbow' ? 0.55 : axis === 'lateralElbow' ? -0.55 : 0;
    const elbow = elbowBetween(shoulder, wrist, setup.bend, stimulus * bias);
    const humerus = boneAt(orientation(armRest, elbow.clone().sub(shoulder)), shoulderJoint, shoulder);
    const forearmDirection = wrist.clone().sub(elbow);
    const forearm = boneAt(orientation(forearmRest, forearmDirection), elbowJoint, elbow);
    let radius = forearm;
    if (axis === 'radialHead' || axis === 'wristDRUJ') {
      const tilt = rotation(axis === 'radialHead' ? z : forearmRest, 5.2 * stimulus);
      radius = boneAt(forearm.rotation.clone().multiply(tilt), wristJoint, wrist);
    }
    const palm = boneAt(handRotation, wristJoint, wrist);
    const upperDirection = elbow.clone().sub(shoulder);
    const localGripWorld = mirror(inPose(grip, palm)).applyQuaternion(torsoRotation).add(torso.position);
    arms[side] = {
      bones: { clavicle, scapula, humerus, ulna: forearm, radius, hand: palm, ...wristCarpalFrames(axis, stimulus) },
      shoulder, elbow, wrist, grip: localGripWorld,
      angles: {
        shoulder: degrees(upperDirection, down),
        elbow: degrees(upperDirection, forearmDirection),
        wrist: degrees(forearmDirection, inPose(grip, palm).sub(wrist)),
      },
    };
  }
  return { torso, arms, hands };
}
