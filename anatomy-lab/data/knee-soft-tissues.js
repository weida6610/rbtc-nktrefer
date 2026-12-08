// Landmark coordinates are in the shared neutral right-knee GLB frame.
const on = (bone, point) => ({ bone, point });

export const kneeTopics = {
  patellarTendon: { index: '髕骨韌帶', label: '髕腱', group: 'patellofemoral', view: 'medialOblique' },
  medialRetinaculum: { index: '髕骨內側支持帶', label: '髕骨內側支持帶', group: 'patellofemoral', view: 'medialOblique' },
  lateralRetinaculum: { index: '髕骨外側支持帶', label: '髕骨外側支持帶', group: 'patellofemoral', view: 'oblique' },
  anteriorTibFib: { index: '近端前側脛腓韌帶', label: '近端前側脛腓韌帶', group: 'tibiofibular', view: 'oblique' },
  posteriorTibFib: { index: '近端後側脛腓韌帶', label: '近端後側脛腓韌帶', group: 'tibiofibular', view: 'posterolateral' },
};

export const kneeTissues = {
  patellarTendon: {
    name: '髕骨韌帶／髕腱', en: 'Patellar ligament', caption: '髕腱', color: 0x72d7d4, labelSide: 1,
    start: on('patella', [-0.1094, -0.3058, 0.3610]), end: on('tibia', [-0.1197, -0.5503, 0.3931]),
    width: 0.112, depth: 0.028, bend: 0.047, axis: [0, 0, 1], markerSize: 0.018,
  },
  medialRetinaculum: {
    name: '髕骨內側支持帶', en: 'Medial retinaculum', caption: '內側支持帶', color: 0xe4bbf7, labelSide: 1, baseOpacity: 0.8,
    start: on('patella', [0.1273, -0.0999, 0.3847]), end: on('tibia', [0.2237, -0.4933, 0.2217]),
    width: 0.070, depth: 0.014, bend: 0.096, lateralBend: 0.095, markerSize: 0.016,
    fibers: [{
      start: on('patella', [0.0688, -0.2121, 0.3793]), end: on('tibia', [0.188, -0.410, 0.294]),
      width: 0.050, depth: 0.014, bend: 0.075, lateralBend: 0.087,
    }],
  },
  MPFL: {
    name: '內側髕股韌帶', en: 'MPFL', caption: 'MPFL', color: 0xe990bd, labelSide: 1,
    start: on('femur', [0.3973, 0.1185, -0.0847]), end: on('patella', [0.0824, -0.0251, 0.3715]),
    width: 0.056, depth: 0.020, bend: 0.068, lateralBend: 0.142, markerSize: 0.016,
  },
  lateralRetinaculum: {
    name: '髕骨外側支持帶', en: 'Lateral retinaculum', caption: '外側支持帶', color: 0xa3d3f8, labelSide: -1, baseOpacity: 0.83,
    // The first two origins stand in for the adjacent lateral fascia and ITB.
    start: on('femur', [-0.454, -0.065, 0.015]), end: on('patella', [-0.2549, -0.0946, 0.4262]),
    width: 0.065, depth: 0.018, bend: 0.068, lateralBend: -0.094, markerSize: 0.016,
    fibers: [{
      start: on('femur', [-0.434, 0.148, 0.048]), end: on('patella', [-0.2500, -0.0122, 0.3960]),
      width: 0.054, depth: 0.017, bend: 0.087, lateralBend: -0.108,
    }, {
      start: on('tibia', [-0.2910, -0.4595, 0.2291]), end: on('patella', [-0.2218, -0.2179, 0.3744]),
      width: 0.053, depth: 0.015, bend: 0.070, lateralBend: -0.087,
    }],
  },
  anteriorTibFib: {
    name: '近端前側脛腓韌帶', en: 'Anterior proximal tibiofibular ligament', caption: '前側脛腓', color: 0xf6bd73, labelSide: -1,
    start: on('tibia', [-0.3422, -0.3811, 0.0512]), end: on('fibula', [-0.3697, -0.4672, 0.0228]),
    width: 0.032, depth: 0.016, bend: 0.055, lateralBend: -0.024, markerSize: 0.013,
  },
  posteriorTibFib: {
    name: '近端後側脛腓韌帶', en: 'Posterior proximal tibiofibular ligament', caption: '後側脛腓', color: 0xa4e5a4, labelSide: -1,
    start: on('tibia', [-0.2519, -0.3378, -0.1600]), end: on('fibula', [-0.3380, -0.4474, -0.2208]),
    width: 0.032, depth: 0.016, bend: -0.038, lateralBend: -0.022, markerSize: 0.013,
  },
};

export const localControls = {
  patellaShift: { group: 'patellofemoral', name: '髕骨相對股骨平移', negative: '內移', positive: '外移' },
  patellaTilt: { group: 'patellofemoral', name: '髕骨相對股骨傾斜', negative: '內傾', positive: '外傾' },
  fibulaGlide: { group: 'tibiofibular', name: '腓骨頭相對脛骨滑移', negative: '向後', positive: '向前' },
  fibulaTurn: { group: 'tibiofibular', name: '腓骨局部旋轉', negative: '外旋', positive: '內旋' },
};

export const softTissueScenarios = {
  patellarTendon: [
    { id: 'PAT-01', title: '髕骨外移與髕腱走向', en: 'Patella shift and tendon path', angle: 22, patellaShift: 0.74, focus: 'patellar',
      description: '先播放屈伸，看髕腱隨髕骨和脛骨移動，再固定角度比較髕骨外移後的髕腱走向。' },
  ],
  medialRetinaculum: [
    { id: 'MPR-01', title: '早期屈膝的髕骨外移', en: 'Lateral patellar translation in early flexion', angle: 16, patellaShift: 0.89, focus: 'patellar',
      description: '固定早期屈膝姿勢，觀察髕骨外移時內側纖維及 MPFL 的幾何變化。可分開關閉內側支持帶和 MPFL。' },
  ],
  lateralRetinaculum: [
    { id: 'LPR-01', title: '髕骨外傾', en: 'Lateral patellar tilt', angle: 25, patellaTilt: 0.84, focus: 'patellar',
      description: '透過前側與外側視角比較外傾，觀察髕骨外緣與外側筋膜之間的走向。' },
    { id: 'LPR-02', title: '髕骨內移', en: 'Medial patellar translation', angle: 24, patellaShift: -0.71, focus: 'patellar',
      description: '保持屈膝角度不變，觀察髕骨內移時外側支持帶代表束的幾何變化。' },
  ],
  anteriorTibFib: [
    { id: 'PTF-A1', title: '腓骨頭向後滑移', en: 'Posterior fibular head glide', angle: 31, fibulaGlide: -0.82, focus: 'tibiofibular',
      description: '由前外側觀察脛骨外側髁與腓骨頭之間的微動，以及前側韌帶的幾何變化。' },
  ],
  posteriorTibFib: [
    { id: 'PTF-P1', title: '腓骨頭向前滑移', en: 'Anterior fibular head glide', angle: 31, fibulaGlide: 0.82, focus: 'tibiofibular',
      description: '由後外側比較腓骨頭向前微動。可單獨調整腓骨旋轉，觀察前、後側韌帶各自的走向。' },
  ],
};
