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
    title: '雙腳屈膝承重',
    description: '雙足原地支撐，左右髖接在同一骨盆。先觀察參照姿勢，再選擇一側加入偏差。',
  },
  lowDorsi: {
    title: '單側踝背屈較少',
    description: '限制指定側的小腿前傾，觀察共用骨盆的前後位置，以及對側膝與踝為維持支撐所作的調整。',
  },
  inward: {
    title: '單側膝內移',
    description: '讓指定側的膝往內移，從正面觀察骨盆的側移與側傾，以及對側下肢如何維持兩足支撐。',
  },
};

export const chainSources = [
  ['Brockett、Chapman · 踝關節生物力學', 'https://doi.org/10.1016/j.mporth.2016.04.015'],
  ['Lima 等 · 踝背屈與動態膝外翻系統性回顧', 'https://pubmed.ncbi.nlm.nih.gov/28974358/'],
  ['單腳深蹲的骨盆與下肢運動學研究', 'https://pubmed.ncbi.nlm.nih.gov/37718776/'],
];

export function chainPose(state, mode) {
  const weight = mode === 'Normal' ? 0 : mode === 'Correction' ? 0.25 : 1;
  const ankleBaseline = 31 * Math.sin(Math.min(state.angle, 105) / 105 * Math.PI / 2);
  const extras = Object.fromEntries(Object.entries(chainControls).map(([key, { scale }]) =>
    [key, (state[key] ?? 0) * scale * weight]));
  const limitDorsi = state.bilateral && state.useChainDemo && state.chainDemo === 'lowDorsi' && extras.ankleDorsi < 0;
  const ankleDorsi = limitDorsi ? Math.min(ankleBaseline, 27 + extras.ankleDorsi) : ankleBaseline + extras.ankleDorsi;
  return { ...extras, ankleDorsi: Math.max(-8, Math.min(47, ankleDorsi)) };
}
