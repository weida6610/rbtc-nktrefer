import { pelvisMotions } from './pelvis-model.js';
import { scenarios } from './kinematics.js';
import { upperTasks } from './upper-model.js';
import { stanceTasks } from './stance-tasks.js';

export const branches = {
  knee: [
    ['脛股關節', [['十字韌帶', ['ACL', 'PCL']], ['副韌帶', ['MCL', 'LCL']]]],
    ['髕股關節與伸膝裝置', ['patellarTendon', 'medialRetinaculum', 'lateralRetinaculum']],
    ['近端脛腓關節', ['anteriorTibFib', 'posteriorTibFib']],
  ],
  hip: [
    ['髖前', ['inguinal', 'iliofemoral', 'pubofemoral', 'symphysis']],
    ['髖後', ['iliolumbar', 'sacroiliac', 'sacrotuberous', 'sacrospinous']],
  ],
  upper: [
    ['肩', ['interclavicular', 'SC', 'CC', 'CA', 'AC', 'CH', 'GH', 'posteriorCapsule']],
    ['肘', ['UCL', 'RCL', 'annular']],
    ['腕', [['掌側與背側外在韌帶', ['RSC', 'LRL', 'SRL', 'DRC', 'DIC']],
      ['腕骨間與尺側穩定', ['SLIL', 'LTIL', 'TFCC']]]],
  ],
  ankle: [
    ['踝外側韌帶', ['ATFL', 'CFL', 'PTFL']],
    ['踝內側韌帶', ['deltoid']],
    ['支持帶', ['extensor', 'flexor']],
  ],
  spine: [
    ['腰椎後方', ['supraspinous', 'interspinous']],
    ['腰椎側方', ['intertransverse']],
  ],
};

export const regions = {
  knee: { label: '膝', title: '膝部韌帶', default: 'ACL', tasks: ['squat', 'hinge'] },
  hip: { label: '髖前後', title: '髖前與髖後韌帶', default: 'iliofemoral', tasks: ['hinge', 'squat'] },
  upper: { label: '肩肘腕', title: '肩、肘與腕', default: 'GH', tasks: ['pushup', 'pullup', 'press', 'pullover', 'row'] },
  ankle: { label: '踝', title: '踝部韌帶', default: 'ATFL', tasks: ['ankleSquat', 'calfRaise'] },
  spine: { label: '脊椎', title: '脊椎韌帶', default: 'supraspinous', tasks: ['spineHinge', 'sideBend'] },
};

export const wristSource = 'https://pubmed.ncbi.nlm.nih.gov/34374066/';
export const wristReview = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8041499/';
export const wristIndex = {
  RSC: {
    name: 'RSC 橈舟頭韌帶',
    location: '掌側遠端橈骨，經舟狀骨腰部前方到頭狀骨。',
    bonesAndMotion: '形成支撐舟狀骨的掌側吊帶，參與橈腕與腕中關節連動。',
  },
  LRL: {
    name: 'LRL 長橈月韌帶',
    location: '掌側遠端橈骨斜向月狀骨掌側。',
    bonesAndMotion: '與其他掌側橈腕韌帶協同穩定月狀骨和近排腕骨。',
  },
  SRL: {
    name: 'SRL 短橈月韌帶',
    location: '遠端橈骨月骨窩的掌側緣至月狀骨掌側。',
    bonesAndMotion: '在橈骨與月狀骨之間提供較短而直接的掌側支撐。',
  },
  DRC: {
    name: 'DRC 背側橈腕韌帶',
    location: '遠端橈骨背側斜向三角骨背側，並與近排腕骨背側結構相連。',
    bonesAndMotion: '參與腕屈伸與偏移時的背側穩定，與背側腕骨間韌帶協同。',
  },
  DIC: {
    name: 'DIC 背側腕骨間韌帶',
    location: '由三角骨背側斜向舟狀骨背側，部分纖維延伸至遠排腕骨。',
    bonesAndMotion: '跨越不同腕骨，參與近排與遠排腕骨在腕屈伸與橈尺偏時的協調。',
  },
  SLIL: {
    name: 'SLIL 舟月骨間韌帶',
    location: '連接舟狀骨與月狀骨，可分掌側、近端與背側部分。',
    bonesAndMotion: '維持舟、月兩骨的相對排列並協調旋轉。背側部分是重要的穩定構造。',
  },
  LTIL: {
    name: 'LTIL 月三角骨間韌帶',
    location: '連接月狀骨與三角骨，可分掌側、近端與背側部分。',
    bonesAndMotion: '維持月、三角兩骨的相對排列並協調旋轉。掌側部分有重要的穩定作用。',
  },
  TFCC: {
    name: 'TFCC 三角纖維軟骨複合體',
    location: '位於尺腕側。模型標示其中跨越遠端橈尺關節的掌、背側橈尺韌帶代表束。',
    bonesAndMotion: '參與尺腕側的負荷傳遞與遠端橈尺關節穩定，前臂旋前、旋後時可觀察兩骨的相對位置。',
  },
};

export const cases = {
  ...Object.fromEntries(Object.entries(stanceTasks).filter(([, task]) => task.maxFlexion)
    .map(([id, task]) => [id, { name: task.title, description: task.description, chain: 'closed' }])),
  ...upperTasks,
  ankleSquat: { name: '雙腳蹲下 · 踝背屈', chain: 'closed', description: '兩足固定。觀察兩側脛骨前傾、股骨路徑與骨盆位置。' },
  calfRaise: { name: '雙腳提踵', chain: 'closed', description: '兩側前足接觸固定。觀察兩側跟骨抬起時，踝部與上方骨段的連動。' },
  spineHinge: { name: '雙腳髖鉸鏈', chain: 'closed', description: '雙足固定。區分骨盆前傾和腰椎節段的屈曲，觀察胸腰交界的走向。' },
  sideBend: { name: '雙腳站姿側彎', chain: 'closed', description: '雙足固定。比較腰椎側彎時左右橫突間距、腰椎排列與骨盆側傾。' },
};

const local = (label, detail, end, view = 'oblique') => ({ label, detail, end, view });
const flexKnee = local('膝屈曲與回程', '觀察股骨、脛骨與髕骨在屈伸中各自的相對位置。', { angle: 75 });
// The local viewer drives one progress slider at a preset knee angle.
const localKneeText = {
  'ACL-02': ['前移控制不足', '保持屈膝 43°，拖動進度比較脛骨前移與 ACL 路徑。'],
  'ACL-03': ['前移合併旋轉', '保持屈膝 34°，觀察脛骨同時前移與旋轉。'],
  'ACL-04': ['伸直位前移與旋轉', '膝維持伸直，觀察脛骨前移合併小幅旋轉。'],
  'PCL-02': ['後移控制不足', '保持屈膝 57°，觀察脛骨後移與 PCL 路徑。'],
  'PCL-04': ['屈膝位脛骨後移', '保持屈膝 65°，由側面觀察脛骨相對股骨的後移。'],
  'MCL-02': ['外翻合併旋轉', '保持屈膝 40°，觀察脛骨外翻與旋轉時的內側間隙。'],
  'LCL-02': ['內翻合併相對旋轉', '保持屈膝 43°，觀察脛骨內翻與旋轉時的外側間隙。'],
  'PAT-01': ['髕骨外移與髕腱走向', '保持屈膝 22°，比較髕骨外移前後的髕腱走向。'],
  'MPR-01': ['早期屈膝的髕骨外移', '固定早期屈膝姿勢，觀察髕骨外移時內側支持帶與 MPFL 的幾何變化。'],
  'PTF-P1': ['腓骨頭向前滑移', '從後外側觀察腓骨頭相對脛骨的前移，以及後側代表束的走向。'],
};
const kneeMotions = Object.fromEntries(Object.entries(scenarios).map(([id, items]) => [id, [
  flexKnee,
  ...items.filter(item => !item.restraint).map(item => ({
    label: localKneeText[item.id]?.[0] ?? item.title, detail: localKneeText[item.id]?.[1] ?? item.description,
    end: {
      angle: item.angle, ap: item.ap, rotation: item.rotation, coronal: item.coronal,
      patellaShift: item.patellaShift, patellaTilt: item.patellaTilt, fibulaGlide: item.fibulaGlide, fibulaTurn: item.fibulaTurn,
    },
    start: { angle: item.angle }, view: ['LCL', 'MCL'].includes(id) ? 'anterior' : 'oblique',
  })),
]]));

const positioned = (demo, start) => ({ ...demo, start });
const scapulaRaise = local('肩胛與鎖骨隨舉手上轉', '觀察鎖骨與肩胛之間的連動，以及附著點的相對位置。', { elevation: 118 });
const reachForward = positioned(local('肩屈曲與前伸', '沿矢狀面抬起上臂，觀察盂肱關節與肩胛骨。', { elevation: 110, plane: 90 }, 'lateral'), { plane: 90 });
const lateralRotate = positioned(local('外展位加肩外旋', '觀察外展後加入外旋，查看肱骨近端與肩胛盂緣的相對位置。',
  { elevation: 81, shoulderTurn: 41, elbow: 68 }), { elevation: 81, elbow: 68 });
const elbowFlex = local('肘屈曲與伸直', '由肱骨、尺骨與橈骨的相對位置觀察屈伸。', { elevation: 24, elbow: 102 });
const forearmMotion = (label, detail, roll) => ({
  ...local(label, detail, { elbow: 90, roll }),
  start: { elbow: 90, roll: 0 },
});
const pronation = forearmMotion('前臂旋前', '手肘維持彎曲，從拇指朝上的中立位開始。掌心轉向下，橈骨向尺側轉動並與尺骨交叉。', 78);
const supination = forearmMotion('前臂旋後', '手肘維持彎曲，從拇指朝上的中立位開始。掌心轉向上，橈骨與尺骨接近並排。', -80);
const wristFlex = local('腕屈曲', '觀察手掌相對前臂的屈曲與腕骨排列。', { wrist: -45 });
const wristExtend = local('腕伸展', '觀察手掌相對前臂的伸展與腕骨排列。', { wrist: 47 });
const ulnar = local('腕尺偏', '觀察尺側腕骨與橈骨遠端的相對運動。', { deviation: 24 });
const radial = local('腕橈偏', '觀察橈側腕骨與橈骨遠端的相對運動。', { deviation: -17 });
const plantar = local('踝蹠屈', '觀察距骨與脛腓骨遠端在蹠屈中的位置。', { pitch: -31 });
const dorsi = local('踝背屈', '觀察距骨與脛腓骨遠端在背屈中的位置。', { pitch: 24 });
const inverting = local('距下內翻', '觀察跟骨相對距骨的內翻，以及外側韌帶的走向。', { hindfoot: 17 });
const everting = local('距下外翻', '觀察跟骨相對距骨的外翻，以及內踝到後足的附著點。', { hindfoot: -15 });
const spineFlex = local('腰椎前彎', '依序觀察相鄰棘突間距與後方代表束。', { flex: 32 }, 'lateral');
const spineExtend = local('腰椎後伸', '比較後伸過程中相鄰棘突的位置變化。', { flex: -16 }, 'lateral');
const spineSide = local('腰椎側彎', '比較彎曲側與對側相鄰橫突的距離。', { bend: 23 }, 'posterior');

export const localMotions = {
  ...kneeMotions,
  ...pelvisMotions,
  interclavicular: [scapulaRaise, local('肩帶下沉', '觀察兩側鎖骨內端與胸骨上切跡的相對位置。',
    { elevation: 0, shrug: -9 })],
  SC: [scapulaRaise, reachForward],
  CC: [scapulaRaise, reachForward],
  CA: [scapulaRaise, lateralRotate],
  AC: [scapulaRaise, reachForward],
  CH: [lateralRotate, reachForward],
  GH: [lateralRotate, reachForward],
  posteriorCapsule: [reachForward, positioned(local('肩水平內收', '觀察上臂向胸前移動時，盂肱關節後側相對位置。',
    { elevation: 90, plane: 115, elbow: 28 }), { elevation: 90, elbow: 28 })],
  UCL: [elbowFlex, positioned(local('肘外翻方向的相對微動', '在輕屈肘位置觀察肱骨內側和尺骨的代表束。',
    { elbow: 31, valgus: 6 }), { elbow: 31 })],
  RCL: [elbowFlex, positioned(local('肘內翻方向的相對微動', '在輕屈肘位置觀察肱骨外側到環狀韌帶區的代表束。',
    { elbow: 31, valgus: -6 }), { elbow: 31 })],
  annular: [pronation, supination],
  RSC: [wristExtend, ulnar], LRL: [wristExtend, ulnar], SRL: [wristExtend, wristFlex],
  DRC: [wristFlex, radial], DIC: [wristFlex, ulnar], SLIL: [radial, ulnar], LTIL: [ulnar, wristFlex],
  TFCC: [pronation, supination, ulnar],
  ATFL: [plantar, positioned(local('蹠屈位距骨前移', '固定蹠屈角度，觀察距骨前移與腓骨遠端到距骨頸的幾何變化。',
    { pitch: -21, glide: 0.035 }), { pitch: -21 })],
  CFL: [inverting, dorsi],
  PTFL: [dorsi, positioned(local('背屈位距骨後移', '比較輕度背屈下距骨後移與後外側代表束的路徑。',
    { pitch: 18, glide: -0.035 }), { pitch: 18 })],
  deltoid: [everting, local('踝外旋方向的相對運動', '看內踝到距骨與跟骨的附著點如何改變相對位置。',
    { turn: -16, hindfoot: -8 })],
  extensor: [dorsi, plantar], flexor: [everting, dorsi],
  supraspinous: [spineFlex, spineExtend], interspinous: [spineFlex, spineExtend],
  intertransverse: [spineSide, local('側彎加旋轉', '觀察腰椎側彎時加入小幅轉向，兩側橫突間距如何改變。',
    { bend: 18, twist: 9 }, 'posterior')],
};

export const sources = {
  knee: [
    ['ACL 原生解剖回顧', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4481246/'],
    ['PCL 解剖與生物力學', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6105479/'],
  ],
  hip: [
    ['髖關節囊韌帶研究', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4491667/'],
    ['薦髂關節與骨盆後側韌帶研究', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7041664/'],
  ],
  upper: [
    ['腕關節內在與外在韌帶', wristSource], ['腕韌帶解剖及傷害回顧', wristReview],
    ['腕骨動態斷層運動學', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7736028/'],
    ['肘部韌帶附著研究', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10585480/'],
    ['前臂旋轉與橈尺關節', 'https://pubmed.ncbi.nlm.nih.gov/20696507/'],
    ['引體向上的肩胛運動學', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4916995/'],
  ],
  ankle: [
    ['外側踝關節的功能解剖與生物力學', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC164367/'],
    ['踝韌帶的解剖與影像', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12585092/'],
  ],
  spine: [['腰椎韌帶力學研究', 'https://pubmed.ncbi.nlm.nih.gov/1400536/']],
};
