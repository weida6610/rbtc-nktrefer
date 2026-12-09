import { kneeTissues, softTissueScenarios } from './knee-soft-tissues.js';
import { restraintOffset, restraintScenarios } from './ligament-restraints.js';
import { stanceDeviationWeight } from './stance-tasks.js';

// Scene axes: +X medial, +Y superior, +Z anterior on the right knee.
// Offsets use scene units. Sliders display normalized teaching controls.
export const motion = {
  flexionLimit: 105,
  unlockWindow: 20,
  terminalRotation: 8,
  glideScale: 0.11,
  rotationScale: 10,
  coronalScale: 11,
  patellaShiftScale: 0.14,
  patellaLiftScale: 0.095,
  patellaTiltScale: 15,
  fibulaGlideScale: 0.054,
  fibulaTurnScale: 4,
  startAngle: 22,
};

export const structures = {
  ...kneeTissues,
  femur: { name: '股骨', en: 'Femur', anchor: [0.08, 0.71, 0.08] },
  tibia: { name: '脛骨', en: 'Tibia', anchor: [0.18, -0.87, 0.15] },
  fibula: { name: '腓骨', en: 'Fibula', anchor: [-0.36, -0.68, -0.13] },
  patella: { name: '髕骨', en: 'Patella', anchor: [0, 0.01, 0.12] },
  ACL: {
    name: '前十字韌帶', en: 'ACL', color: 0xf2ae51,
    femur: [-0.0909, -0.0225, -0.1105], tibia: [-0.0264, -0.2349, 0.2196],
    width: 0.040, depth: 0.026, bend: 0.028,
  },
  PCL: {
    name: '後十字韌帶', en: 'PCL', color: 0x54d8b8,
    femur: [0.040, -0.100, 0.040], tibia: [0.0324, -0.3166, -0.1293],
    width: 0.050, depth: 0.031, bend: -0.086,
  },
  MCL: {
    name: '膝內側副韌帶', en: 'MCL', color: 0xfb9a69, distal: 'tibia',
    femur: [0.4135, 0.0338, -0.0692], endpoint: [0.1749, -0.7422, 0.0784],
    width: 0.071, depth: 0.023, bend: 0.012, lateralBend: 0.12,
  },
  LCL: {
    name: '膝外側副韌帶', en: 'LCL', color: 0x83bbff, distal: 'fibula',
    femur: [-0.3535, 0.0422, -0.0923], endpoint: [-0.4077, -0.4128, -0.1460],
    width: 0.032, depth: 0.027, bend: -0.006, lateralBend: -0.04,
  },
  medialMeniscus: { name: '內側半月板', en: 'Medial meniscus', center: [0.18, -0.225, 0.039], radii: [0.175, 0.23], open: Math.PI },
  lateralMeniscus: { name: '外側半月板', en: 'Lateral meniscus', center: [-0.176, -0.226, 0.018], radii: [0.174, 0.208], open: 0 },
};

export const ligaments = Object.keys(structures).filter(id => structures[id].femur || structures[id].start);

const movementScenarios = {
  ...softTissueScenarios,
  ACL: [
    { id: 'ACL-01', title: '過度脛骨前移', en: 'Excessive Anterior Tibial Translation', angle: 30, ap: 0.87, rotation: 0, focus: 'anterior',
      description: '在相同屈曲角度下，對照脛骨相對股骨的前向偏移與 ACL 幾何長度變化。' },
    { id: 'ACL-02', title: '前移控制不足', en: 'Anterior Translation Control Deficit', angle: 43, ap: 0.78, rotation: 0, focus: 'deceleration', profile: 'mid',
      description: '播放或拖動進度，觀察前移偏差出現在屈伸哪一段。此為控制假設，結構狀態需另外評估。' },
    { id: 'ACL-03', title: '旋轉控制不足', en: 'Rotational Control Deficit', angle: 34, ap: 0.6, rotation: 0.72, focus: 'rotation', profile: 'mid',
      description: '分開調整前後位移和 IR／ER，觀察複合控制。兩個旋轉方向皆可示意。' },
    { id: 'ACL-04', title: '終末伸直控制', en: 'Terminal Extension Control', angle: 0, ap: 0.72, rotation: -0.25, focus: 'anterior', profile: 'terminal', hyper: 7,
      description: '看終末外旋與解鎖。勾選過伸可單獨比較過伸，位移與旋轉偏差仍可各自調整。' },
  ],
  PCL: [
    { id: 'PCL-01', title: '過度脛骨後移', en: 'Excessive Posterior Tibial Translation', angle: 55, ap: -0.87, rotation: 0, focus: 'posterior',
      description: '保持屈曲角度一致，觀察脛骨相對股骨的後移與 PCL 幾何長度變化。' },
    { id: 'PCL-02', title: '後移控制不足', en: 'Posterior Translation Control Deficit', angle: 57, ap: -0.77, rotation: 0, focus: 'quadriceps', profile: 'mid',
      description: '播放或拖動進度，觀察後移偏差何時出現，以及回到伸直時如何變化。' },
    { id: 'PCL-03', title: '脛骨後沉', en: 'Posterior Sag', angle: 90, ap: -0.93, rotation: 0, focus: 'posterior', profile: 'sag',
      description: '載入 90° 屈膝姿勢，比較相同角度的排列。這是臨床概念的示意，診斷需由醫療人員評估。' },
    { id: 'PCL-04', title: '負重屈膝控制', en: 'Loaded Knee Flexion Control', angle: 65, ap: -0.79, rotation: 0, focus: 'quadriceps', profile: 'loaded', chain: 'CKC',
      description: '以 CKC 觀察屈膝深度、肌肉策略與可能的後向剪力。負重屈膝本身是正常動作。' },
  ],
  MCL: [
    { id: 'MCL-01', title: '外翻與內側間隙', en: 'Valgus and medial joint opening', angle: 28, ap: 0, rotation: 0, coronal: 0.79, focus: 'coronal',
      description: '固定相同膝屈曲角度，比較脛骨相對股骨外翻時的內側間隙和 MCL 幾何長度。' },
    { id: 'MCL-02', title: '承重時的膝內移', en: 'Medial knee motion in weight-bearing', angle: 40, ap: 0, rotation: 0.2, coronal: 0.47, focus: 'coronal', chain: 'CKC', wholeLimb: 'inward',
      description: '先看膝部近景，再切換下肢連動。觀察骨盆、小腿側傾和膝外翻如何共同改變畫面上的膝位置。' },
  ],
  LCL: [
    { id: 'LCL-01', title: '內翻與外側間隙', en: 'Varus and lateral joint opening', angle: 28, ap: 0, rotation: 0, coronal: -0.79, focus: 'coronal',
      description: '保持相同屈膝角度，比較脛骨相對股骨內翻，以及腓骨頭端與外側間隙的變化。' },
    { id: 'LCL-02', title: '內翻合併相對旋轉', en: 'Varus with tibial rotation', angle: 43, ap: 0, rotation: -0.62, coronal: -0.59, focus: 'rotation', chain: 'CKC',
      description: '分開拖動內外翻和脛骨旋轉，看相同屈曲角度下的組合差異。後外側穩定性還涉及其他結構。' },
  ],
};

export const scenarios = Object.fromEntries(Object.entries(movementScenarios).map(([topic, movements]) =>
  [topic, [...restraintScenarios[topic], ...movements]]));

export const smoothstep = t => {
  const x = Math.max(0, Math.min(t, 1));
  return x * x * (3 - 2 * x);
};

const envelope = {
  mid: angle => Math.sin(Math.PI * angle / motion.flexionLimit) ** 2,
  terminal: angle => 1 - smoothstep(angle / motion.unlockWindow),
  sag: angle => smoothstep((angle - 50) / 40),
  loaded: angle => smoothstep((angle - 15) / 65),
};

export function pose(state, mode) {
  const { angle, ap = 0, rotation = 0, coronal = 0, scenario, hyper } = state;
  const phase = state.useChainDemo ? stanceDeviationWeight(state) : (envelope[scenario?.profile]?.(angle) ?? 1);
  const correction = mode === 'Correction' ? 0.25 : 1;
  const weight = mode === 'Normal' ? 0 : correction;
  const restraint = state.activeRestraint;
  const response = restraintOffset(restraint, mode);
  const challenge = axis => restraint?.axis === axis ? response : 0;
  const bias = (ap * phase * weight + challenge('ap')) * motion.glideScale;
  const spin = rotation * motion.rotationScale * phase * weight;
  const terminal = 1 - smoothstep(angle / motion.unlockWindow);
  const patellaSupport = 1 - 0.72 * smoothstep((angle - 19) / 51);
  return {
    angle: angle - (hyper ? (scenario?.hyper ?? 0) * terminal * weight : 0),
    nominalAngle: angle,
    glide: -0.105 * smoothstep(angle / 105),
    spin: -motion.terminalRotation * terminal + spin,
    bias,
    rotationBias: spin,
    coronal: (coronal * phase * weight + challenge('coronal')) * motion.coronalScale,
    patellaShift: ((state.patellaShift ?? 0) * weight + challenge('patellaShift')) * motion.patellaShiftScale * patellaSupport,
    patellaLift: challenge('patellaLift') * motion.patellaLiftScale * patellaSupport,
    patellaTilt: (state.patellaTilt ?? 0) * motion.patellaTiltScale * patellaSupport * weight,
    fibulaGlide: ((state.fibulaGlide ?? 0) * weight + challenge('fibulaGlide')) * motion.fibulaGlideScale,
    fibulaTurn: (state.fibulaTurn ?? 0) * motion.fibulaTurnScale * weight,
  };
}

export function arthrokinematics(chain, direction, angle) {
  const extending = direction === 'extension';
  const moving = chain === 'OKC' ? '脛骨' : '股骨';
  const fixed = chain === 'OKC' ? '股骨' : '脛骨';
  const roll = extending ? '向前' : '向後';
  const glide = chain === 'OKC' ? roll : (extending ? '向後' : '向前');
  const spin = chain === 'OKC' ? (extending ? '外旋鎖定' : '內旋解鎖') : (extending ? '內旋鎖定' : '外旋解鎖');
  return { moving, fixed, roll, glide, spin, terminal: angle <= motion.unlockWindow };
}
