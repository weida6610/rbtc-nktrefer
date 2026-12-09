import { stanceDepth, stanceDeviationWeight, stanceTask } from './stance-tasks.js';
import { restraintOffset } from './ligament-restraints.js';

export const chainStructures = {
  pelvis: { name: '骨盆', anchor: [0.74, 5.29, 0.46], color: 0xdfd0ae },
  talus: { name: '距骨', anchor: [0.04, -4.02, 0.17], color: 0xb7d8d4 },
  calcaneus: { name: '跟骨', anchor: [-0.12, -4.39, -0.21], color: 0xccd9ce },
  foot: { name: '足部', anchor: [-0.40, -4.35, 0.74], color: 0xd9caa8 },
};

// Authoring landmarks in the same coordinate system as the neutral knee GLB.
export const chainLandmarks = {
  ankle: [0.025, -3.925, 0.035],
  hip: [0.045, 4.180, 0.025],
  pelvisMidline: 0.74,
  ground: -4.64,
};

export const chainControls = {
  ankleDorsi: { name: '踝背屈偏差', negative: '背屈較少', positive: '背屈較多', scale: 18 },
  shankLean: { name: '小腿側傾', negative: '膝朝外側', positive: '膝朝內側', scale: 11 },
  shankTurn: { name: '脛骨相對足部轉向', negative: '外轉', positive: '內轉', scale: 11 },
  pelvisDrop: { name: '骨盆側傾', negative: '對側抬高', positive: '對側下降', scale: 13 },
  pelvisTurn: { name: '骨盆水平轉向', negative: '朝支撐側', positive: '朝對側', scale: 13 },
};

export const chainDemos = {
  reference: {
    title: '屈膝承重',
    description: '從側面觀察支撐側小腿往前越過距骨，股骨相對脛骨屈曲，骨盆隨股骨頭下降。支撐足為固定參照。',
    angle: 35,
  },
  lowDorsi: {
    title: '較少踝背屈',
    description: '維持同一膝屈曲角度，比較小腿前傾較少時，股骨及骨盆在模型中的位置差異。',
    angle: 48, ankleDorsi: -0.66,
  },
  inward: {
    title: '單腳承重膝內移',
    description: '從前側觀察小腿側傾、脛骨轉向及對側骨盆下降。可逐一歸零，比較各段變化。',
    angle: 40, shankLean: 0.63, shankTurn: 0.39, pelvisDrop: 0.54, pelvisTurn: 0.18, coronal: 0.47,
  },
};

export const bilateralDemos = {
  reference: {
    ...chainDemos.reference,
    title: '正常參照',
    description: '雙足原地支撐，左右髖接在同一骨盆。先觀察參照姿勢，再選擇一側加入偏差。',
  },
  lowDorsi: {
    ...chainDemos.lowDorsi,
    title: '單側踝背屈較少',
    description: '達到指定側的踝背屈上限時，小腿前傾才會改變。觀察骨盆前後位置以及對側膝踝的調整。',
  },
  inward: {
    ...chainDemos.inward,
    title: '單側膝內移',
    description: '讓指定側的膝往內移，從正面觀察骨盆的側移與側傾，以及對側下肢如何維持兩足支撐。',
  },
  iliofemoral: {
    title: '髂股韌帶 · 髖伸展', angle: 12,
    hip: { name: '髂股韌帶', axis: 'extension', amount: 9 },
    description: '接近站直時加入指定側的髖伸展挑戰，觀察兩足固定下的骨盆與膝踝變化。',
  },
  pubofemoral: {
    title: '恥股韌帶 · 髖外展', angle: 40,
    hip: { name: '恥股韌帶', axis: 'abduction', amount: 7 },
    description: '下降時加入指定側的髖外展挑戰。從前側比較骨盆側移與兩側膝踝的變化。',
  },
};

export const chainSources = [
  ['Brockett、Chapman · 踝關節生物力學', 'https://doi.org/10.1016/j.mporth.2016.04.015'],
  ['Lima 等 · 踝背屈與動態膝外翻系統性回顧', 'https://pubmed.ncbi.nlm.nih.gov/28974358/'],
  ['單腳深蹲的骨盆與下肢運動學研究', 'https://pubmed.ncbi.nlm.nih.gov/37718776/'],
  ['單側踝背屈限制與雙腳深蹲的研究', 'https://pubmed.ncbi.nlm.nih.gov/31425458/'],
  ['深蹲與硬舉的髖膝生物力學比較', 'https://pubmed.ncbi.nlm.nih.gov/30335723/'],
  ['傳統硬舉與羅馬尼亞硬舉的動作研究', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/'],
  ['髖關節囊韌帶的活動限制研究', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4491667/'],
];

export function hipRestraintCase(state) {
  return state.bilateral && state.useChainDemo ? bilateralDemos[state.chainDemo]?.hip : undefined;
}

export function chainPose(state, mode) {
  const weight = mode === 'Normal' ? 0 : mode === 'Correction' ? 0.25 : 1;
  const task = stanceTask(state);
  const functional = task?.maxFlexion;
  const depth = functional ? stanceDepth(state, task) : Math.min(state.angle, 105) / 105;
  const ankleBaseline = (task?.ankleAtBottom ?? 31) * Math.sin(depth * Math.PI / 2);
  const phase = stanceDeviationWeight(state);
  const extras = Object.fromEntries(Object.entries(chainControls).map(([key, { scale }]) =>
    [key, (state[key] ?? 0) * scale * weight * (key === 'ankleDorsi' ? 1 : phase)]));
  const limitDorsi = state.bilateral && state.useChainDemo && state.chainDemo === 'lowDorsi' && extras.ankleDorsi < 0;
  const ankleDorsi = limitDorsi ? Math.min(ankleBaseline, 27 + extras.ankleDorsi) : ankleBaseline + extras.ankleDorsi;
  const hip = hipRestraintCase(state);
  let hipResponse = 0;
  if (hip) {
    const range = hip.axis === 'extension' ? Math.max(0, 1 - depth / 0.5) : Math.min(1, depth / 0.6);
    const positionWeight = range ** 2 * (3 - 2 * range);
    hipResponse = restraintOffset({ ...hip, response: state.hipRestraint === 'high' ? 0.16 : 1 }, mode) * positionWeight;
  }
  return {
    ...extras,
    pelvisPitch: functional ? task.pelvisAtBottom * depth : 0,
    ankleDorsi: Math.max(-8, Math.min(47, ankleDorsi)),
    ...(limitDorsi && { ankleDorsiCap: 27 + extras.ankleDorsi }),
    ...(hip && { hipAxis: hip.axis, hipResponse }),
  };
}
