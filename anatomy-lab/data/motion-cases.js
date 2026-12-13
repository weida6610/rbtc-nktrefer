import { cases } from './motion-catalog.js';
import { stanceTasks } from './stance-tasks.js';
import { restraintScenarios } from './ligament-restraints.js';
import { upperTissues } from './upper-model.js';
import { wristDirections } from './regional-kinematics.js';

export const modes = { normal: '正常', low: '限制不足', high: '限制過度' };
// Amplified offsets for teaching at the scale of the full-body view.
const amplitudes = { normal: 0, low: 2.55, high: -2.4 };
const lesson = (focus, cue, strategy, observed) => ({ focus, cue, strategy, observed });

export const lessons = {
  ACL: lesson('脛骨前移與股骨、脛骨轉向', '看股四頭肌與腿後肌在下降、轉換與站起時的協調。',
    '用有支撐的箱式深蹲練習慢速下降與平穩起身，保持雙腳受力。可穩定重複後，再增加深度或負荷。',
    '比較選定側的前後相對位移、骨盆位置與對側膝屈曲。'),
  PCL: lesson('屈膝時的脛骨後移與伸膝控制', '觀察股四頭肌在承重下降及起身時如何控制膝屈伸。',
    '先用可控制深度的高箱深蹲。觀察是否出現突然後沉或向另一側移位，再逐步調整深度。',
    '看脛骨後向位移如何伴隨股骨與骨盆位置變化。'),
  MCL: lesson('外翻與內側間隙', '比較股骨內收、膝內移、脛骨轉向與足底支撐。',
    '以扶架深蹲或分腿蹲練習，在可控深度內讓膝蓋循腳尖走向。',
    '從正面看選定側外翻、骨盆側移和對側下肢的調整。'),
  LCL: lesson('內翻與外側間隙', '觀察膝向外偏移時，股骨、小腿側傾與骨盆傾斜的組合。',
    '用扶架箱式深蹲練習慢速下降，維持兩足壓力與股骨方向；能重現後再調整深度。',
    '從正面看選定側膝內翻與股骨傾斜，再看骨盆是否側移或歪斜及對側膝的調整。'),
  patellarTendon: lesson('伸膝力量傳遞與髕骨滑行', '觀察股四頭肌、髕骨與脛骨粗隆在屈伸中的關係。',
    '以高箱坐站練習平穩控制，依動作品質分次調整深度與負荷。',
    '比較髕骨沿股骨滑車的位置與選定側屈膝策略。'),
  medialRetinaculum: lesson('低屈膝角度的髕骨外移', '觀察髕骨內側與股骨滑車的關係。',
    '從低台階或淺深蹲練習受控屈伸，觀察膝與髖在同一節奏下的排列。',
    '看低屈曲區間的髕骨外移與同側股骨路徑。'),
  lateralRetinaculum: lesson('髕骨內滑與外側纖維走向', '將髕骨的相對滑移與股骨轉向一起觀察。',
    '以小幅受控坐站觀察髕股路徑，再依動作品質加深。',
    '比較髕骨內滑和股骨相對朝向。'),
  anteriorTibFib: lesson('腓骨頭後滑與小腿協調', '觀察踝背屈時，小腿前傾及近端腓骨的微動。',
    '從扶物承重移膝練習可控的踝背屈，再把同一腳掌支撐帶入淺蹲。',
    '看腓骨頭位置，以及兩側小腿前傾和骨盆的變化。'),
  posteriorTibFib: lesson('腓骨頭前滑與小腿協調', '觀察支撐足固定時，腓骨頭隨小腿轉向的微動。',
    '先練習扶物移膝與重心轉移，再練習兩腳受力的深蹲。',
    '看腓骨頭位置，以及兩側小腿前傾和骨盆的變化。'),
  inguinal: lesson('腹股溝邊界與髖屈伸', '兩端位在同一髖骨。觀察髖屈肌與腹壁的區域關係。',
    '以手扶支撐做小幅重心後移與髖鉸鏈，留意髖屈伸是否平順。',
    '觀察腹股溝區隨骨盆改變位置的教學情境。'),
  iliofemoral: lesson('髖伸展與外旋限制', '比較站直末段的髖伸展與骨盆前後傾。',
    '從短幅徒手髖鉸鏈開始，站起時觀察髖伸展與軀幹位置，再依控制能力增加負荷。',
    '看選定側伸髖時，骨盆、股骨及對側膝踝如何維持兩足支撐。'),
  pubofemoral: lesson('髖外展與前下方關節囊', '比較髖外展、股骨方向及骨盆側移。',
    '用扶架深蹲探索可控制的站距和深度，逐次調整站距或負荷。',
    '雙足固定，從前側比較選定側股骨相對骨盆的外展，以及小幅骨盆側移。'),
  symphysis: lesson('骨盆環的微量剪移', '觀察左右髖骨與薦骨共用的骨盆環在承重中的小幅運動。',
    '以雙腳受力一致的短幅坐站練習，觀察左右下肢的推地時機。',
    '比較骨盆環微動與髖、膝的承重配合。'),
  iliolumbar: lesson('腰薦交界的側彎與旋轉', '區分 L5 相對骨盆的動作與整體骨盆轉向。',
    '先做有支撐的髖鉸鏈，觀察左右腰骨盆控制與軀幹位置。',
    '看 L5 相對髂嵴的變化，再看骨盆側傾。'),
  sacroiliac: lesson('薦骨點頭與反點頭', '把薦骨微動放在左右髖骨共同傳遞負荷的背景觀察。',
    '用慢速、輕負荷的雙腳髖鉸鏈練習左右承重轉換並觀察骨盆位置。',
    '比較薦骨相對髂骨，以及骨盆整體的傾斜。'),
  sacrotuberous: lesson('薦骨點頭與坐骨方向', '比較薦骨到坐骨粗隆的角度與髖伸展時後側骨段的關係。',
    '先以受控徒手鉸鏈練習臀與腿後側協調，再調整負荷。',
    '看薦骨相對坐骨的變化與兩側股骨的位置。'),
  sacrospinous: lesson('薦骨點頭與坐骨棘', '比較薦骨到坐骨棘的代表束及該區域的微動。',
    '由兩腳穩定的淺蹲或徒手鉸鏈練習慢速、可控的承重轉換。',
    '比較後側骨盆代表束走向以及骨盆傾斜。'),
  ATFL: lesson('蹠屈時的距骨前移', '同時看腓骨遠端、距骨與足底支撐。',
    '由扶物承重、全足接觸的短幅移膝開始，再加入受控的雙腳提踵。',
    '比較選定側距骨與小腿的位置，並看股骨和骨盆是否跟著改變。'),
  CFL: lesson('跟骨內翻與後足控制', '觀察跟骨相對距骨及兩側小腿的排列。',
    '以扶架站姿練習均勻足底支撐，再做緩慢的雙腳提踵，觀察跟骨路徑。',
    '比較固定支撐下兩側後足與小腿側傾。'),
  PTFL: lesson('背屈時的距骨後移', '觀察距骨後方、腓骨遠端與小腿前傾。',
    '以支撐下的淺蹲逐步探索踝背屈，保持足底穩定，再調整蹲深。',
    '比較小腿前傾及兩側膝與骨盆的前後位置。'),
  deltoid: lesson('內踝穩定與距下外翻', '觀察內踝到距骨、跟骨與中足在承重中的相對關係。',
    '在扶架淺蹲觀察足底支撐是否可重複，再變更深度。',
    '比較內踝與後足途徑、小腿側傾及骨盆位置。'),
  extensor: lesson('踝前肌腱的導引', '觀察伸肌支持帶所在的踝前區域與踝屈伸。',
    '在輕負荷下對照踝背屈與放下腳掌時的動作品質，再帶進承重練習。',
    '看踝前區域及兩側小腿前傾。支持帶的肌腱導引以區域運動示意。'),
  flexor: lesson('內踝後方的肌腱導引', '比較內踝、跟骨與足內側支撐的關係。',
    '以扶物雙腳提踵觀察足內側支撐、跟骨路徑和節奏。',
    '比較內踝後方的代表帶、後足與上方小腿排列。'),
  supraspinous: lesson('前屈末段的棘突相對分離', '觀察腰椎後方沿中線的多節排列，區分腰椎屈曲與骨盆前傾。',
    '用徒手髖鉸鏈練習區分髖主導與腰椎屈曲。可重複控制後再加輕負荷。',
    '看選定情境把前屈分配到哪些腰椎節段，以及骨盆如何維持雙足支撐。'),
  interspinous: lesson('相鄰棘突的屈伸間距', '觀察相鄰節段如何共同分擔屈曲與伸展。',
    '由小幅、慢速的站姿髖鉸鏈練習；以側面觀察骨盆和腰椎轉換的時機。',
    '比較特定兩節棘突間距及鄰近節段的分擔。'),
  intertransverse: lesson('側彎時的對側橫突分離', '在正面或背面比較腰椎側彎、骨盆側移與耦合轉向。',
    '用雙腳穩定站姿練習小幅側彎，左右各自維持可重複的幅度與節奏。',
    '比較側彎兩側代表束的位置、骨盆側傾和腰椎彎曲分布。'),
};

for (const [id, tissue] of Object.entries(upperTissues)) {
  const elbow = ['UCL', 'RCL', 'annular'].includes(id);
  lessons[id] = lesson(tissue.direction,
    elbow ? '比較肱骨、橈尺骨與手腕如何在屈伸或前臂旋轉時協同。'
      : '觀察胸廓、鎖骨、肩胛與肱骨共同改變位置的時機。',
    elbow ? '從較高的固定槓做短幅推拉，保持握距，對照兩肘路徑再調整幅度。'
      : '從較高的固定槓做短幅推或拉，觀察左右肩帶在相同節奏下的走向，再調整難度。',
    elbow ? '看同側肘路徑、前臂與腕角度，再比較對側上肢。' : '看選定側肩帶與胸廓轉向，再比較對側肘和腕。');
}
for (const [id, direction] of Object.entries(wristDirections)) {
  lessons[id] = lesson(direction,
    id === 'TFCC' ? '觀察橈尺骨在前臂旋轉與尺側承重下的相對位置。'
      : '比較前臂排列與腕骨相對位置，留意肩和肘是否隨著腕部角度改變。',
    '從輕負荷、中立握腕的推拉練習開始。保持握距與動作深度一致，再逐步調整腕角度或負荷。',
    '雙手握住固定槓，觀察選定側腕部相對位置、肘路徑及胸廓的連動。');
  lessons[id].openObserved = '雙手隨啞鈴移動，觀察選定側手腕與前臂的夾角，以及肘與胸廓的連動。';
}

const pelvisCases = {
  inguinal: ['extension', 4], iliofemoral: ['extension', 10], pubofemoral: ['abduction', 8.2],
  symphysis: ['ring', 3], iliolumbar: ['lumbar', 5], sacroiliac: ['sacrum', 4],
  sacrotuberous: ['sacrum', 5.6], sacrospinous: ['sacrum', 4.8],
};
const ankleCases = {
  ATFL: { ankle: -6, lean: -2.7, turn: -3.1, shift: 0.07 },
  CFL: { ankle: -1.2, lean: -7, turn: -2.2, shift: 0.02 },
  PTFL: { ankle: -7, lean: -1.4, turn: 3.6, shift: -0.062 },
  deltoid: { ankle: -2, lean: 7, turn: 4, shift: 0.018 },
  extensor: { ankle: -4.4, lean: -1.7, turn: -1.3, shift: 0 },
  flexor: { ankle: -3.1, lean: 4, turn: 2, shift: 0 },
};
export const heelHeight = (task, phase) => task === 'calfRaise' ? 27 * phase : 0;

export function stanceAdjustment(region, topic, task, phase, mode, exaggeration = 1) {
  const response = amplitudes[mode] * exaggeration;
  const depth = Math.sin(phase * Math.PI / 2);
  const weight = response * depth;
  const adjustment = {
    knee: null, ankle: 0, lean: 0, turn: 0, drop: 0, pelvisTurn: 0, pitch: 0,
    hipAxis: undefined, hipResponse: 0, sacral: 0, lumbar: 0, ring: 0, talarGlide: 0,
    heel: heelHeight(task, phase), spine: null,
  };
  if (region === 'knee') {
    const { restraint } = restraintScenarios[topic][0];
    if (mode !== 'normal') {
      // Amplify the visible chain response more than the small joint translations.
      const jointWeight = restraint.axis === 'coronal' ? weight : weight * 0.62;
      adjustment.knee = { ...restraint, amount: restraint.amount * jointWeight, response: 1 };
    }
    if (restraint.axis === 'coronal') {
      adjustment.drop = restraint.amount * 7 * weight;
      adjustment.lean = restraint.amount * 2.9 * weight;
      adjustment.pelvisTurn = restraint.amount * 3.1 * weight;
    } else if (restraint.axis === 'ap') adjustment.pitch = restraint.amount * 5.5 * weight;
    else if (restraint.axis === 'fibulaGlide') adjustment.turn = restraint.amount * 4.5 * weight;
    else adjustment.lean = restraint.amount * 2.4 * weight;
  } else if (region === 'hip') {
    const [axis, magnitude] = pelvisCases[topic];
    // The extension challenge is loaded as the subject returns to standing.
    const extensionRange = Math.max(0, 1 - phase / 0.5);
    const demand = topic === 'iliofemoral'
      ? response * extensionRange ** 2 * (3 - 2 * extensionRange)
      : weight;
    const quantity = magnitude * demand;
    if (axis === 'extension' || axis === 'abduction') {
      adjustment.hipAxis = axis;
      adjustment.hipResponse = quantity;
    }
    if (axis === 'sacrum') adjustment.sacral = quantity * 0.48;
    if (axis === 'lumbar') adjustment.lumbar = quantity;
    if (axis === 'ring') adjustment.ring = quantity;
    adjustment.pitch = axis === 'extension' || axis === 'sacrum' ? quantity * 0.74 : 0;
    if (axis === 'abduction') {
      adjustment.drop = 2.4 * Math.tanh(quantity / 14);
      adjustment.pelvisTurn = 3 * Math.tanh(quantity / 14);
    } else {
      adjustment.drop = axis === 'ring' || axis === 'lumbar' ? quantity * 0.66 : quantity * 0.23;
      adjustment.pelvisTurn = quantity * 0.2;
    }
  } else if (region === 'ankle') {
    const pattern = ankleCases[topic];
    adjustment.ankle = pattern.ankle * weight;
    // Ease toward a lean limit so the pelvis stays near the stance without a hard stop.
    adjustment.lean = 9 * Math.tanh(pattern.lean * weight / 10);
    adjustment.turn = pattern.turn * weight;
    adjustment.talarGlide = pattern.shift * weight;
    adjustment.drop = pattern.lean * weight * 0.53;
    if (task === 'calfRaise') adjustment.heel -= 4.1 * weight;
  } else if (region === 'spine') {
    const lateral = task === 'sideBend';
    const sideChallenge = topic === 'intertransverse';
    adjustment.spine = {
      flex: (lateral ? 3 : 19) * depth + (sideChallenge ? 0 : lateral ? 0.5 : 3) * weight,
      bend: (lateral ? 22 : sideChallenge ? 4 : 0) * depth + (sideChallenge ? (lateral ? 5 : 2) * weight : 0),
      twist: (sideChallenge ? 3.9 : 1.3) * weight,
      // Keep each segment's share positive when redistributing motion.
      concentrated: Math.max(-0.19, Math.min(0.25, (topic === 'interspinous' ? 0.14 : 0.089) * weight)),
    };
    adjustment.drop = (lateral ? 6 : 2.7) * weight;
    adjustment.pelvisTurn = (sideChallenge ? 6 : 2.6) * weight;
    adjustment.pitch = (lateral ? 1 : -5.5) * weight;
  }
  return adjustment;
}

export function taskSetup(id) {
  return { ...cases[id], ...stanceTasks[id] };
}
