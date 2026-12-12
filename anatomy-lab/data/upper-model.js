const anchor = (bone, point) => ({ bone, point });
const ribbon = (direction, motion, start, end, color, bend = 0.07, fibers) => ({
  direction, motion, start, end, color, bend, fibers, width: 0.068, depth: 0.028, markerSize: 0.05,
});
const clavicle = point => anchor('clavicle', point);
const scapula = point => anchor('scapula', point);
const humerus = point => anchor('humerus', point);
const ulna = point => anchor('ulna', point);
// Midpoint on the lateral arc of the annular band, in the ulnar frame.
const annularJunction = ulna([-2.48, -1.73, -0.0775]);

export const upperTissues = {
  interclavicular: ribbon('鎖骨內端上移', 'medialRise',
    clavicle([-0.15, 1.33, 0.58]), anchor('oppositeClavicle', [-0.15, 1.33, 0.58]), 0xf5c561),
  SC: ribbon('鎖骨內端前移', 'sternalGlide',
    anchor('torso', [-0.18, 1.23, 0.76]), clavicle([-0.27, 1.16, 0.62]), 0xf5c561, 0.05, [
      { start: anchor('torso', [-0.17, 1.23, 0.54]), end: clavicle([-0.26, 1.21, 0.44]), bend: -0.05 },
    ]),
  CC: ribbon('鎖骨與喙突垂直分離', 'verticalAC',
    clavicle([-1.08, 1.31, 0.03]), scapula([-1.29, 1.04, 0.15]), 0xf5c561, 0.02, [
      { start: clavicle([-1.25, 1.38, -0.06]), end: scapula([-1.40, 1.13, 0.12]) },
    ]),
  CA: ribbon('肱骨頭上移', 'superiorGH',
    scapula([-1.39, 1.09, 0.17]), scapula([-1.54, 1.37, -0.08]), 0xf5c561),
  AC: ribbon('肩峰相對鎖骨前移', 'anteriorAC',
    clavicle([-1.36, 1.52, -0.12]), scapula([-1.53, 1.46, -0.17]), 0xf5c561),
  CH: ribbon('肱骨頭下移', 'inferiorGH',
    scapula([-1.37, 1.14, 0.15]), humerus([-1.88, 1.13, 0.08]), 0xf5c561),
  GH: ribbon('肱骨頭前移', 'anteriorGH',
    scapula([-1.49, 1.15, 0.05]), humerus([-1.77, 1.10, 0.16]), 0xffad77, 0.08, [
      { start: scapula([-1.49, 1.04, 0.06]), end: humerus([-1.79, 0.96, 0.14]) },
      { start: scapula([-1.53, 0.95, 0]), end: humerus([-1.80, 0.83, 0.11]) },
    ]),
  posteriorCapsule: ribbon('肱骨頭後移', 'posteriorGH',
    scapula([-1.49, 1.08, -0.27]), humerus([-1.75, 1.02, -0.23]), 0xadbeff, -0.12, [
      { start: scapula([-1.49, 1.23, -0.27]), end: humerus([-1.74, 1.14, -0.25]) },
    ]),
  UCL: ribbon('肘內側相對偏移', 'medialElbow',
    humerus([-1.85, -1.51, -0.09]), ulna([-2.02, -1.92, 0.02]), 0x7be8cb, 0.06, [
      { end: ulna([-2.02, -1.71, -0.24]) },
    ]),
  RCL: ribbon('肘外側相對偏移', 'lateralElbow',
    humerus([-2.39, -1.51, -0.11]), annularJunction, 0x7be8cb, 0.05),
  annular: {
    // Both ends stay on the ulnar notch as the radial head rotates inside the band.
    ...ribbon('橈骨頭相對尺骨微移', 'radialHead',
      ulna([-2.18, -1.73, 0.025]), ulna([-2.19, -1.73, -0.18]), 0x7be8cb, 0),
    lateralBend: -0.59, width: 0.045, depth: 0.015, markerSize: 0.033,
  },
};

export const upperTasks = {
  pushup: {
    name: '槓上伏地挺身', chain: 'closed', equipment: 'bar',
    description: '雙手握住固定槓，胸廓下沉靠近槓、再推離。觀察兩側肩胛在胸廓上的連動、肘伸屈與手腕角度。',
    phases: ['推離槓', '胸廓靠近槓'],
    frame: [0, 2.35, -0.85], size: 4.14, camera: [-1.10, 0.52, 1],
  },
  pullup: {
    name: '引體向上', chain: 'closed', equipment: 'bar',
    description: '雙手固定在頭頂橫槓，胸廓由懸垂向上移動。觀察肩帶下拉與肘屈時左右側如何分工。',
    phases: ['懸垂', '上拉'],
    frame: [0, 2.83, 0.1], size: 4.80, camera: [-0.75, 0.28, 1],
  },
  press: {
    name: '啞鈴肩推', chain: 'open', equipment: 'pair',
    description: '左右各持一顆啞鈴，手與負重從肩旁一起上推。從同一進度比較肩胛、肱骨和肘的位置。',
    phases: ['肩旁起始', '上推'],
    frame: [0, 3.03, 0.15], size: 4.89, camera: [-0.64, 0.27, 1],
  },
  pullover: {
    name: 'Pullover', chain: 'open', equipment: 'single',
    description: '仰躺，雙手共持一顆啞鈴，負重由胸前沿弧線移向頭上方。觀察肩上舉、肘屈與手腕角度。',
    phases: ['胸前上方', '頭上方'],
    frame: [0, 2.00, -2.46], size: 4.82, halfWidth: 5.15, camera: [-1.14, 0.51, 0.82],
  },
  row: {
    name: '槓鈴 Reverse Row', chain: 'closed', equipment: 'bar',
    description: '仰姿雙手握住固定槓，胸廓向槓拉近。觀察肩胛後收、肘屈與兩側肩帶的連動。',
    phases: ['遠離槓', '胸廓靠近槓'],
    frame: [0, -2.75, 1.25], size: 4.48, camera: [-1.06, 0.49, 1],
  },
};

export const upperModes = {
  normal: { label: 'Normal', deviation: 0 },
  low: { label: '限制不足', deviation: 1.85 },
  high: { label: '限制過度', deviation: -1.75 },
};
