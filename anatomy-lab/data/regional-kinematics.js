import { MathUtils, Quaternion, Vector3 } from '../lib/three.js';

export const vector = values => new Vector3(...values);
const axes = [vector([1, 0, 0]), vector([0, 1, 0]), vector([0, 0, 1])];
export const spin = (axis, degrees) => new Quaternion().setFromAxisAngle(axes[axis], MathUtils.degToRad(degrees));
export const pivoted = (point, rotation, shift = new Vector3()) => ({
  rotation, position: point.clone().add(shift).sub(point.clone().applyQuaternion(rotation)),
});
export const inFrame = (point, frame) => point.clone().applyQuaternion(frame.rotation).add(frame.position);
const basis = () => ({ rotation: new Quaternion(), position: new Vector3() });
const composed = (frame, base) => ({
  position: inFrame(frame.position, base), rotation: base.rotation.clone().multiply(frame.rotation),
});
const on = (bone, point) => ({ bone, point });
const ribbon = (start, end, bend, color, width = 0.034, fibers) =>
  ({ start, end, width, depth: width * 0.43, bend, color, markerSize: 0.022, fibers });
const amber = 0xf7cb80;
const teal = 0x8ee6d2;
const purple = 0xc3b3fa;

export const carpals = {
  hand_1: [-2.612, -3.96, 0.39], hand_2: [-2.445, -3.96, 0.39], hand_3: [-2.375, -4.04, 0.42],
  hand_7: [-2.564, -4.07, 0.39],
};
const radius = point => on('radius', point);
const ulna = point => on('ulna', point);
const scaphoid = point => on('hand_1', point);
const lunate = point => on('hand_2', point);
const triquetrum = point => on('hand_3', point);

export const wristTissues = {
  RSC: { ...ribbon(radius([-2.72, -3.85, 0.48]), on('hand_7', [-2.56, -4.09, 0.48]), 0.10, amber), motion: 'wristExtend' },
  LRL: { ...ribbon(radius([-2.71, -3.89, 0.47]), lunate([-2.435, -3.98, 0.47]), 0.05, amber), motion: 'wristExtend' },
  SRL: { ...ribbon(radius([-2.49, -3.90, 0.45]), lunate([-2.44, -4.01, 0.46]), 0.04, amber), motion: 'wristExtend' },
  DRC: { ...ribbon(radius([-2.63, -3.84, 0.25]), triquetrum([-2.37, -4.03, 0.345]), -0.055, purple), motion: 'wristFlex' },
  DIC: { ...ribbon(triquetrum([-2.37, -4.05, 0.35]), scaphoid([-2.63, -3.99, 0.31]), -0.06, purple), motion: 'wristFlex' },
  SLIL: { ...ribbon(scaphoid([-2.50, -3.96, 0.34]), lunate([-2.52, -3.97, 0.34]), -0.045, teal, 0.022, [
    { start: scaphoid([-2.52, -3.97, 0.44]), end: lunate([-2.49, -3.99, 0.45]), bend: 0.033 },
  ]), motion: 'wristScaphoid' },
  LTIL: { ...ribbon(lunate([-2.38, -4.01, 0.45]), triquetrum([-2.42, -4.04, 0.46]), 0.05, teal, 0.022), motion: 'wristTriquetrum' },
  TFCC: { ...ribbon(ulna([-2.30, -3.87, 0.34]), radius([-2.50, -3.84, 0.45]), 0.045, amber, 0.024, [
    { start: ulna([-2.34, -3.87, 0.30]), end: radius([-2.52, -3.84, 0.29]), bend: -0.045 },
  ]), motion: 'wristDRUJ' },
};
export const wristDirections = {
  RSC: '橈腕掌側位移', LRL: '月狀骨掌側相對移動', SRL: '橈骨與月狀骨的相對移動',
  DRC: '腕屈時背側結構的相對移動', DIC: '腕骨間背側排列',
  SLIL: '舟月骨相對轉動', LTIL: '月三角骨相對轉動', TFCC: '遠端橈尺相對轉動',
};

const lateral = point => on('fibula', point);
const medial = point => on('tibia', point);
const talus = point => on('talus', point);
const heel = point => on('calcaneus', point);
export const ankleTissues = {
  ATFL: ribbon(lateral([-0.33, -4.02, 0.025]), talus([-0.10, -4.06, 0.19]), 0.058, amber, 0.037),
  CFL: ribbon(lateral([-0.36, -4.12, -0.11]), heel([-0.20, -4.37, -0.32]), -0.01, teal, 0.032),
  PTFL: ribbon(lateral([-0.26, -4.08, -0.19]), talus([0.04, -4.09, -0.23]), -0.065, purple, 0.042),
  deltoid: ribbon(medial([0.35, -3.96, 0.055]), talus([0.20, -4.10, -0.05]), 0.032, amber, 0.038, [
    { end: heel([0.23, -4.25, -0.045]), bend: 0.08 },
    { end: on('foot', [0.13, -4.10, 0.36]), bend: 0.05 },
  ]),
  extensor: ribbon(lateral([-0.35, -3.87, 0.018]), medial([0.23, -3.84, 0.26]), 0.21, teal, 0.066),
  flexor: ribbon(medial([0.35, -3.96, -0.03]), heel([0.27, -4.39, -0.26]), -0.06, purple, 0.085),
};

const segmentNames = ['L5', 'L4', 'L3', 'L2', 'L1', 'T12'];
export const spinePivots = [
  [0.74, 5.24, -0.037], [0.74, 5.57, 0.036], [0.74, 5.86, 0.065],
  [0.74, 6.14, 0.077], [0.74, 6.40, 0.06], [0.74, 6.70, 0.025],
].map(vector);
const spines = [[0.74, 5.47, -0.56], [0.74, 5.67, -0.48], [0.74, 5.94, -0.44],
  [0.74, 6.12, -0.40], [0.74, 6.39, -0.44], [0.74, 6.74, -0.51]];
const transverse = [[0.26, 5.36, -0.14], [0.33, 5.69, -0.16], [0.36, 5.99, -0.15],
  [0.36, 6.25, -0.14], [0.41, 6.52, -0.14], [0.55, 6.79, -0.24]];
export function spineTissues(side) {
  const outline = (points, color, width, bend) => {
    const strips = points.slice(1).map((point, i) =>
      ribbon(on(segmentNames[i], points[i]), on(segmentNames[i + 1], point), bend, color, width));
    const [first, ...fibers] = strips;
    return { ...first, fibers };
  };
  const reflected = side === 'right' ? transverse : transverse.map(([x, y, z]) => [1.48 - x, y, z]);
  return {
    supraspinous: outline(spines, amber, 0.027, -0.024),
    interspinous: outline(spines.map(([x, y, z]) => [x, y - 0.025, z + 0.15]), teal, 0.059, -0.013),
    intertransverse: outline(reflected, purple, 0.035, -0.012),
  };
}

export function spineFrames({ flex = 0, bend = 0, twist = 0, concentrated = 0, side = 'right' }) {
  let current = basis();
  const sign = side === 'left' ? -1 : 1;
  return Object.fromEntries(segmentNames.map((name, index) => {
    // Redistribute part of the same motion toward or away from L4–L5.
    const distribute = index === 0 ? concentrated : index <= 3 ? -concentrated / 3 : 0;
    const weight = (index < 3 ? 0.21 : 0.1233333333) + distribute;
    const rotation = spin(1, twist * weight * sign).multiply(spin(2, bend * weight * sign))
      .multiply(spin(0, flex * weight));
    current = composed(pivoted(spinePivots[index], rotation), current);
    return [name, current];
  }));
}

export function ankleFrames({ pitch = 0, hindfoot = 0, turn = 0, glide = 0 }) {
  const ankle = vector([0.025, -3.925, 0.035]);
  const subtalar = vector([0.015, -4.17, -0.07]);
  const rotation = spin(1, turn).multiply(spin(0, -pitch));
  const talus = pivoted(ankle, rotation, vector([0, 0, glide]));
  const calcaneus = composed(pivoted(subtalar, spin(2, hindfoot)), talus);
  return {
    talus, calcaneus, foot: composed(pivoted(subtalar, spin(2, hindfoot * 0.78)), talus),
  };
}

export function wristCarpalFrames(motion, response) {
  const degrees = { wristScaphoid: [13, -5, 0, -2], wristTriquetrum: [0, 5, -13, 0] }[motion] ?? [0, 0, 0, 0];
  return Object.fromEntries(Object.entries(carpals).map(([id, point], i) =>
    [id, pivoted(vector(point), spin(0, degrees[i] * response))]));
}

const shoulder = vector([-1.64, 1.14, -0.067]);
const elbowJoint = vector([-2.15, -1.60, -0.10]);
const humeralAxis = elbowJoint.clone().sub(shoulder).normalize();
const wristJoint = vector([-2.51, -3.94, 0.38]);
const sternal = vector([-0.19, 1.24, 0.56]);
const ac = vector([-1.43, 1.45, -0.13]);
const radialHead = vector([-2.29, -1.72, -0.076]);
const ulnarHead = vector([-2.39, -3.88, 0.35]);
const radioulnarAxis = ulnarHead.clone().sub(radialHead).normalize();
// The reference mesh is supinated. About the proximal-to-distal axis,
// rotating in the negative direction brings the distal radius toward the palm.
const supinationFromNeutral = -80;
export function upperLocalFrames(tissue, settings, wrist) {
  const { elevation = 0, plane = 0, shoulderTurn = 0, elbow = 0, roll = supinationFromNeutral, valgus = 0,
    wrist: flex = 0, deviation = 0, shrug = 0 } = settings;
  const clavicle = pivoted(sternal, spin(2, -elevation * 0.16 - shrug));
  const scapula = pivoted(ac, spin(1, -plane * Math.min(1, elevation / 90) * 0.10).multiply(spin(2, -elevation * 0.25 - shrug)),
    inFrame(ac, clavicle).sub(ac));
  const liftAxis = vector([-Math.sin(MathUtils.degToRad(plane)), 0, -Math.cos(MathUtils.degToRad(plane))]);
  const lift = new Quaternion().setFromAxisAngle(liftAxis, MathUtils.degToRad(elevation));
  const humerus = pivoted(shoulder, lift.multiply(new Quaternion().setFromAxisAngle(humeralAxis, MathUtils.degToRad(shoulderTurn))), inFrame(shoulder, scapula).sub(shoulder));
  const ulna = composed(pivoted(elbowJoint, spin(2, -valgus).multiply(spin(0, -elbow))), humerus);
  const rollRadians = MathUtils.degToRad(supinationFromNeutral - roll);
  const radioulnarRotation = new Quaternion().setFromAxisAngle(radioulnarAxis, rollRadians);
  const radius = composed(pivoted(radialHead, radioulnarRotation), ulna);
  const hand = composed(pivoted(wristJoint, spin(0, flex).multiply(spin(2, deviation))), radius);
  // Proximal carpals flex with radial deviation and extend with ulnar
  // deviation. Angles are illustrative; the distal row follows the hand.
  const carpalFrames = Object.entries(carpals).map(([id, center]) => {
    const coupling = { hand_1: 0.57, hand_2: 0.39, hand_3: 0.32, hand_7: 0 }[id];
    const correction = coupling * (deviation - flex * 0.65);
    return [id, composed(pivoted(vector(center), spin(0, correction)), hand)];
  });
  return {
    clavicle, scapula, humerus, ulna, radius, hand,
    oppositeClavicle: { rotation: new Quaternion(), position: new Vector3(), mirrored: true },
    ...Object.fromEntries(carpalFrames),
  };
}
