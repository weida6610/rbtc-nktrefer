const on = (bone, point) => ({ bone, point });
const bundle = (start, end, width, depth, bend, axis = [0, 0, 1]) => ({ start, end, width, depth, bend, axis });
const hipBone = point => on('pelvis_right', point);
const thigh = point => on('femur', point);
const sacrum = point => on('sacrum', point);

// Representative attachments on the registered pelvis GLB, in right-side model coordinates.
export const pelvisTissues = {
  inguinal: {
    ...bundle(hipBone([-0.6103, 5.1014, 0.5313]), hipBone([0.5136, 4.0462, 0.6208]), 0.045, 0.024, 0.085),
    color: 0xf3d36c,
  },
  iliofemoral: {
    ...bundle(hipBone([-0.4376, 4.7408, 0.4011]), thigh([-0.5587, 3.9980, 0.1822]), 0.063, 0.025, 0.33),
    fibers: [bundle(hipBone([-0.423, 4.700, 0.419]), thigh([-0.3079, 3.6528, 0.1299]), 0.060, 0.025, 0.39)],
    color: 0xf9a85d,
  },
  pubofemoral: {
    ...bundle(hipBone([0.3274, 4.1133, 0.4690]), thigh([-0.3079, 3.6528, 0.1299]), 0.055, 0.023, 0.21),
    color: 0xa5d9ad,
  },
  symphysis: {
    ...bundle(hipBone([0.6528, 4.0092, 0.5545]), on('pelvis_left', [0.8274, 4.0155, 0.559]), 0.087, 0.037, 0.017),
    color: 0xa5d9ed,
  },
  iliolumbar: {
    ...bundle(on('lumbar', [0.2945, 5.4026, -0.1608]), hipBone([0.1279, 5.4763, -0.4728]), 0.068, 0.029, -0.04, [0, 1, 0]),
    color: 0xf6b17e,
  },
  sacroiliac: {
    ...bundle(hipBone([0.1922, 5.3485, -0.6167]), sacrum([0.5147, 4.3645, -0.5622]), 0.058, 0.027, -0.13),
    fibers: [bundle(hipBone([0.2461, 4.9812, -0.6362]), sacrum([0.433, 4.9106, -0.5794]), 0.059, 0.026, -0.09)],
    color: 0xa8d7d7,
  },
  sacrotuberous: {
    ...bundle(sacrum([0.5147, 4.3645, -0.5622]), hipBone([0.1088, 3.6456, -0.3115]), 0.092, 0.034, -0.16),
    color: 0xeacc7c,
  },
  sacrospinous: {
    ...bundle(sacrum([0.569, 4.204, -0.502]), hipBone([0.2089, 4.1142, -0.3404]), 0.058, 0.025, -0.07),
    color: 0xdbb9f0,
  },
};

const motion = (label, detail, end, start = {}) => ({ label, detail, start, end });
const nutation = motion('薦骨點頭', '觀察薦骨相對髂骨的微動，以及薦骨到坐骨的附著點距離。', { nutation: 1.5 });
const counternutation = motion('薦骨反點頭', '觀察薦骨相對髂骨的微動，以及後薦髂代表束的走向。', { nutation: -1.5 });

export const pelvisMotions = {
  inguinal: [
    motion('髖屈曲', '觀察髖屈曲和腹股溝邊界的相對位置。韌帶兩端皆附著於同一髖骨。', { flexion: 45 }),
    motion('髖屈曲、外展與外旋', '用同側股骨示意 FABER 的三個方向。', { flexion: 35, abduction: 25, external: 25 }),
  ],
  iliofemoral: [
    motion('髖屈曲到伸展', '觀察髂股韌帶上、下束從 AIIS 朝轉子間線的走向。', { flexion: -12 }, { flexion: 20 }),
    motion('伸展位加外旋', '固定髖伸展角度，加入外旋觀察 Y 形兩束。', { flexion: -12, external: 24 }, { flexion: -12 }),
  ],
  pubofemoral: [
    motion('髖外展', '由正面觀察外展時，髖臼前下方與股骨近端的相對位置。', { abduction: 28 }),
    motion('伸展位加外展', '固定輕度髖伸展，再加入外展。', { flexion: -8, abduction: 25 }, { flexion: -8 }),
  ],
  symphysis: [
    motion('骨盆環微量剪移', '觀察兩側恥骨之間的微小相對位移。中央色帶表示聯合位置。', { pubicShear: 0.012 }),
  ],
  iliolumbar: [
    motion('L5 相對骨盆側彎', '從後方觀察 L5 橫突到同側髂嵴的代表束。', { lumbarBend: 6 }),
    motion('L5 相對骨盆旋轉', '觀察腰薦交界轉向時，L5 與髂骨附著點的相對位置。', { lumbarTurn: 6 }),
  ],
  sacroiliac: [counternutation, nutation],
  sacrotuberous: [nutation],
  sacrospinous: [nutation],
};

export const pelvisSources = [
  ['BodyParts3D 骨骼與模型授權', './model-credits.md'],
  ['髖關節囊韌帶的骨骼運動研究', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4491667/'],
  ['薦髂關節、薦棘與薦結節韌帶的生物力學', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7041664/'],
  ['薦髂關節在矢狀面負荷下的微動', 'https://pubmed.ncbi.nlm.nih.gov/11415799/'],
];

export function pelvisPose(demo, progress) {
  const t = progress * progress * (3 - 2 * progress);
  return Object.fromEntries(['flexion', 'abduction', 'external', 'nutation', 'lumbarBend', 'lumbarTurn', 'pubicShear'].map(id => {
    const a = demo.start[id] ?? 0;
    const b = demo.end[id] ?? 0;
    return [id, a + (b - a) * t];
  }));
}
