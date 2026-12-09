import { anatomy, sources, modelNote, lengthNote, professional } from './data/lessons.js';
import { arthrokinematics, ligaments, motion, scenarios, structures } from './data/kinematics.js';
import { exerciseCues, goals, training } from './data/training.js';
import { bilateralDemos, chainControls, chainDemos, chainStructures, hipRestraintCase } from './data/lower-chain.js';
import { stanceTask, stanceTasks } from './data/stance-tasks.js';
import { kneeTopics, localControls } from './data/knee-soft-tissues.js';
import { createViewer } from './viewer.js';
import { mountKneeTree } from './knee-tree-view.js';
import { classroomFields, classroomTopics } from './data/knee-tree.js';

const el = id => document.getElementById(id);
const escapeHtml = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const steps = {
  Anatomy: '解剖與附著點',
  Kinematics: '正常膝關節運動學',
  Dysfunction: '正常與異常動態',
  NKT: 'NKT 課堂檢測索引',
  Correction: '修正方針',
  Training: '訓練策略',
};
const stepOrder = Object.keys(steps);
const collateral = topic => topic === 'MCL' || topic === 'LCL';
const cruciate = id => id === 'ACL' || id === 'PCL';
const trainingTopics = classroomTopics;
const kneeGroups = {
  patellofemoral: { name: '髕股關節', note: '位移相對股骨。旋轉與平移使用無單位的教學刻度。', arrow: ' · 粉 髕骨平移' },
  tibiofibular: { name: '近端脛腓關節', note: '以脛骨為參照，局部滑移幅度經過教學放大。', arrow: ' · 綠 腓骨頭滑移' },
};
const visibleByDefault = Object.fromEntries(Object.keys({ ...structures, ...chainStructures }).map(id => [id, !ligaments.includes(id) || cruciate(id)]));
const state = {
  step: 'Anatomy', topic: 'normal', mode: 'Normal', chain: 'OKC', direction: 'flexion',
  bilateral: false, compare: false, angle: motion.startAngle, ap: 0, rotation: 0, coronal: 0, playing: false, hyper: false,
  side: 'right', model: 'knee', kneeView: 'oblique', stanceTask: 'free', chainDemo: 'reference', useChainDemo: false, hipRestraint: 'low',
  scenario: null, activeRestraint: null, highlight: null, boneOpacity: 1, ligamentOpacity: Object.fromEntries(ligaments.map(id => [id, 1])),
  visible: { ...visibleByDefault },
  boneLabels: true, ligamentLabels: true, attachments: false, arrows: false, lengthColors: false,
  goal: 'anterior', focus: 'ACL', levels: {}, expanded: new Set(),
};
const poseNames = { Normal: '正常', Dysfunction: '異常', Correction: '修正示意' };
const originalIndex = location.pathname.includes('/anatomy-lab/')
  ? new URL('../ligament-reference.html', import.meta.url)
  : new URL('https://nkt-refer.rbtctw.com/ligament-reference.html');
let viewer;
let indexData;
let lastTime = 0;
let lastReading = '';
let previousChain = 'OKC';
const chainSliderIds = Object.keys(chainControls);
const localSliderIds = Object.keys(localControls);
const offsetSliders = [...chainSliderIds, ...localSliderIds];
const flexionLimit = () => stanceTask(state)?.maxFlexion ?? motion.flexionLimit;
const availableDemos = () => state.bilateral ? bilateralDemos : chainDemos;
const hipRestraintLabel = () => state.hipRestraint === 'low' ? '限制不足' : '限制過度';


function indexUrl(topic) {
  const url = new URL(originalIndex);
  if (topic && topic !== 'normal' && url.origin === location.origin) url.searchParams.set('structure', topic);
  return url.href;
}

function selectPressed(group, dataset, value) {
  for (const button of el(group).querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset[dataset] === value));
  }
}

function listenGroup(group, dataset, callback) {
  el(group).addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.dataset[dataset]) callback(button.dataset[dataset]);
  });
}

function signed(value) {
  return value > 0 ? '+' + value : String(value === 0 ? 0 : value);
}

function updateSliders() {
  el('angle').value = state.angle;
  el('angle-readout').value = Math.round(state.angle) + '°';
  el('ap').value = Math.round(state.ap * 100);
  el('ap-readout').value = signed(Math.round(state.ap * 100));
  el('rotation').value = Math.round(state.rotation * 100);
  el('rotation-readout').value = signed(Math.round(state.rotation * 100));
  el('coronal').value = Math.round(state.coronal * 100);
  el('coronal-readout').value = signed(Math.round(state.coronal * 100));
  for (const key of offsetSliders) {
    const value = Math.round((state[key] ?? 0) * 100);
    el(key).value = value;
    el(key + '-readout').value = signed(value);
  }
  const percent = 100 * state.angle / flexionLimit();
  const progress = stanceTask(state)?.maxFlexion || state.direction === 'flexion' ? percent : 100 - percent;
  el('progress').value = progress;
  el('progress-readout').value = Math.round(progress) + '%';
  el('progress').setAttribute('aria-valuetext', Math.round(progress) + '%，膝屈曲 ' + Math.round(state.angle) + '°');
}

function setPlaying(playing) {
  state.playing = playing;
  lastTime = 0;
  el('play').setAttribute('aria-pressed', String(playing));
  el('play').innerHTML = playing ? '<span aria-hidden="true">Ⅱ</span> 暫停' : '<span aria-hidden="true">▶</span> 播放';
}

function renderControls() {
  selectPressed('workflow', 'step', state.step);
  selectPressed('topics', 'topic', state.topic);
  el('soft-topic').value = kneeTopics[state.topic] ? state.topic : '';
  selectPressed('chains', 'chain', state.chain);
  selectPressed('directions', 'direction', state.direction);
  selectPressed('modes', 'mode', state.mode);
  selectPressed('side-switch', 'side', state.side);
  selectPressed('model-view', 'model', state.model);
  const task = stanceTask(state);
  const functional = Boolean(task?.maxFlexion);
  const hip = hipRestraintCase(state);
  el('knee-workflow').hidden = Boolean(hip);
  el('stance-task-panel').hidden = !state.bilateral;
  el('hip-restraints').hidden = !hip;
  selectPressed('hip-restraints', 'restraint', state.mode === 'Dysfunction' ? state.hipRestraint : '');
  const modes = el('modes');
  const modeLocation = el(state.bilateral ? 'stance-task-panel' : 'mode-settings');
  if (modes.parentElement !== modeLocation) modeLocation.append(modes);
  selectPressed('stance-tasks', 'task', state.stanceTask);
  el('stance-task-note').hidden = !functional;
  el('stance-task-note').textContent = task?.description ?? '';
  const limit = flexionLimit();
  state.angle = Math.min(state.angle, limit);
  el('angle').max = limit;
  el('angle-limit').textContent = limit + '°';
  el('progress-label').textContent = functional ? '動作深度' : '動作進度';
  el('directions').querySelector('[data-direction=flexion]').textContent = functional ? '下降' : '屈曲 Flexion';
  el('directions').querySelector('[data-direction=extension]').textContent = functional ? '起身' : '伸展 Extension';
  const linked = state.model === 'chain';
  const region = linked ? '下肢' : '膝';
  const isLeft = state.side === 'left';
  const side = isLeft ? '左' : '右';
  const lesson = anatomy[state.topic];
  el('lesson-title').textContent = hip ? hip.name + ' · 雙腳動作' :
    state.topic === 'normal' ? (state.bilateral ? '雙側' : side) + lesson.title : lesson.title;
  el('lesson-summary').textContent = hip ?
    '選擇一側與韌帶限制狀態，在共用骨盆、雙足固定下比較全下肢的動作。' : lesson.summary;
  const viewSide = state.bilateral ? '雙側' : side + (linked ? '側' : '');
  el('viewer').setAttribute('aria-label', viewSide + region + ' 3D 檢視器');
  el('model-side-label').textContent = state.bilateral ? '共用骨盆 · 左腿鏡像' : isLeft ? '左側 · 鏡像' : '右側';
  el('side-switch').setAttribute('aria-label', state.bilateral ? '指定異常側' : '選擇左右腳');
  el('bilateral').setAttribute('aria-pressed', String(state.bilateral));
  const restraint = state.activeRestraint?.label ?? (hip ? hipRestraintLabel() : '');
  const modeName = state.mode === 'Dysfunction' && restraint ? restraint : poseNames[state.mode];
  const stanceNote = hip ? side + '髖 · ' + hip.name + ' · ' + modeName :
    state.mode === 'Normal' && !state.activeRestraint ? '雙側參照' :
    side + '腳 · ' + modeName + '，對側連動';
  el('model-note').textContent = state.bilateral ? stanceNote :
    side + (linked ? '足固定 · CKC' : '膝 · 三個關節區域');
  el('angle-label').textContent = hip ? '動作參照膝屈曲' : state.bilateral ? '指定側膝屈曲' : '膝屈曲';
  el('views').querySelector('[data-view=medial]').textContent = state.bilateral ? '左側' : '內側';
  el('views').querySelector('[data-view=lateral]').textContent = state.bilateral ? '右側' : '外側';
  el('chain-panel').hidden = !linked;
  el('chains').querySelector('[data-chain=OKC]').disabled = linked;
  el('stage').dataset.model = state.model;
  const demos = availableDemos();
  const picker = el('chain-demo');
  const layout = state.bilateral ? 'bilateral' : 'single';
  if (picker.dataset.layout !== layout) {
    picker.replaceChildren(...Object.entries(demos).map(([id, demo]) => new Option(demo.title, id)));
    picker.dataset.layout = layout;
  }
  picker.value = state.chainDemo;
  el('chain-demo-label').textContent = state.bilateral ? '連動情境' : '承重示範';
  el('chain-description').textContent = state.activeRestraint && state.bilateral ?
    '目前套用「' + state.activeRestraint.label + ' · ' + state.activeRestraint.direction + '」。' : demos[state.chainDemo].description;
  el('chain-model-note').textContent = state.bilateral ?
    '對側屈曲由固定踝點與共用骨盆的位置解算。位移百分比以兩踝站距為基準。' :
    '膝內移描述整體位置。膝外翻使用股骨與脛骨的相對角度。各段可獨立調整。';
  el('compare-settings').hidden = !state.scenario && !linked;
  el('scenario').hidden = el('scenario-label').hidden = !state.scenario;
  el('restraint-note').hidden = !state.activeRestraint;
  for (const id of ['ap', 'rotation', 'coronal', ...offsetSliders]) {
    el(id).disabled = Boolean(hip) || state.activeRestraint?.axis === id;
  }
  const groupId = kneeTopics[state.topic]?.group;
  const group = kneeGroups[groupId];
  el('local-panel').hidden = !group;
  el('local-title').textContent = group?.name ?? '';
  el('local-note').textContent = group?.note ?? '';
  el('local-guide-legend').hidden = !group;
  el('local-guide-legend').textContent = group?.arrow ?? '';
  for (const row of el('local-sliders').querySelectorAll('[data-local-group]')) row.hidden = row.dataset.localGroup !== groupId;
  for (const row of el('structure-list').querySelectorAll('[data-chain-layer]')) row.hidden = !linked;
  el('hyper-row').hidden = !state.scenario?.hyper;
  el('hyper').checked = state.hyper;
  el('compare').checked = state.compare;
  el('pose-compare-settings').hidden = state.bilateral;
  const showBoth = state.compare && !state.bilateral;
  el('stage').dataset.compare = showBoth;
  el('stage').querySelectorAll('.pane')[1].hidden = !showBoth;
  el('arrows').checked = state.arrows;
  el('guide-legend').hidden = !state.arrows;
  el('attachments').checked = state.attachments;
  el('length-legend').hidden = !state.lengthColors;
  el('length-note').textContent = state.lengthColors ? lengthNote : '長度以同角度、同動力鏈的正常模型為 1.00。';
  for (const button of el('structure-list').querySelectorAll('[data-focus]')) {
    button.setAttribute('aria-pressed', String(button.dataset.focus === state.highlight));
  }
  for (const input of el('structure-list').querySelectorAll('[data-visible]')) {
    input.checked = state.visible[input.dataset.visible];
  }
  syncLayerButton();
  el('bone-opacity').value = state.boneOpacity * 100;
  el('bone-opacity-readout').value = Math.round(state.boneOpacity * 100) + '%';
  updateSliders();
  viewer?.refresh();
}

function applyTopicVisibility(topic) {
  for (const id of ligaments) {
    state.visible[id] = collateral(topic) ? collateral(id) : !kneeTopics[topic] && cruciate(id);
  }
  if (kneeTopics[topic]?.group === 'patellofemoral') state.visible.patellarTendon = true;
  if (topic === 'medialRetinaculum') state.visible.MPFL = true;
  if (kneeTopics[topic]?.group === 'tibiofibular') {
    state.visible.anteriorTibFib = true;
    state.visible.posteriorTibFib = true;
  }
  if (topic !== 'normal') state.visible[topic] = true;
}

function syncLayerButton() {
  const all = ligaments.every(id => state.visible[id]);
  el('show-all-ligaments').textContent = all ? '依主題顯示' : '顯示全部韌帶與支持帶';
}

function updateTopic(topic) {
  // A newly selected topic supersedes any queued tree navigation.
  treeSelection++;
  state.topic = topic;
  kneeTree.setTopic(topic);
  document.querySelectorAll('[data-index-link]').forEach(anchor => { anchor.href = indexUrl(topic); });
  const ligament = topic !== 'normal';
  state.scenario = ligament ? scenarios[topic][0] : null;
  state.activeRestraint = null;
  applyTopicVisibility(topic);
  el('scenario').replaceChildren();
  if (ligament) {
    const prompt = new Option('選擇韌帶限制或動作情境', '', true, true);
    prompt.disabled = true;
    const restraint = document.createElement('optgroup');
    restraint.label = '韌帶限制';
    const movement = document.createElement('optgroup');
    movement.label = '動作情境';
    for (const item of scenarios[topic]) {
      if (item.restraint) restraint.append(new Option(item.title, item.id));
      else movement.append(new Option(item.id + ' · ' + item.title, item.id));
    }
    el('scenario').append(prompt, restraint, movement);
  }
  state.kneeView = kneeTopics[topic]?.view ?? (topic === 'MCL' ? 'medialOblique' : 'oblique');
  state.highlight = ligament ? topic : null;
  if (ligament) {
    state.focus = topic;
    state.visible[topic] = true;
    state.goal = state.scenario.focus;
    state.boneOpacity = collateral(topic) ? 0.92 : kneeTopics[topic] ? 0.88 : 0.34;
    state.attachments = true;
  } else {
    state.boneOpacity = 1;
    state.attachments = false;
  }
}

function setChainOffsets(demo = {}) {
  for (const key of chainSliderIds) state[key] = demo[key] ?? 0;
}

function setLocalOffsets(scenario = {}) {
  for (const key of localSliderIds) state[key] = scenario[key] ?? 0;
}

function prepareScenario(scenario) {
  const keepTiming = stanceTask(state)?.maxFlexion || state.activeRestraint && scenario.restraint;
  state.scenario = scenario;
  state.activeRestraint = scenario.restraint ?? null;
  setLocalOffsets(scenario);
  if (!keepTiming) {
    state.angle = scenario.angle;
    state.chain = state.model === 'chain' ? 'CKC' : (scenario.chain ?? 'OKC');
    state.direction = 'flexion';
    setPlaying(el('autoplay').checked);
  }
  state.ap = scenario.ap ?? 0;
  state.rotation = scenario.rotation ?? 0;
  state.coronal = scenario.coronal ?? 0;
  state.hyper = false;
  state.useChainDemo = false;
  state.chainDemo = scenario.wholeLimb ?? 'reference';
  setChainOffsets(chainDemos[state.chainDemo]);
  state.goal = scenario.focus;
  state.mode = 'Dysfunction';
  el('scenario').value = scenario.id;
}

function chooseStep(step, scroll = false) {
  if (state.topic === 'normal' && ['Dysfunction', 'NKT', 'Correction'].includes(step)) updateTopic('ACL');
  state.step = step;
  if (step === 'Dysfunction' && state.mode === 'Normal') {
    prepareScenario(state.scenario);
    state.compare = true;
  }
  if (step === 'Anatomy' || step === 'Kinematics') {
    if (state.activeRestraint) el('scenario').value = '';
    state.activeRestraint = null;
    state.mode = 'Normal';
    state.compare = false;
    state.ap = 0;
    state.rotation = 0;
    state.coronal = 0;
    setLocalOffsets();
    state.hyper = false;
  }
  renderControls();
  renderLesson();
  if (scroll && ['NKT', 'Correction', 'Training'].includes(step)) {
    el('panel-title').focus({ preventScroll: true });
    el('lesson').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
}

const describe = entries => '<dl class="info-list">' + entries.map(([name, value]) =>
  '<dt>' + escapeHtml(name) + '</dt><dd>' + escapeHtml(value) + '</dd>').join('') + '</dl>';

const anatomyPanel = () => {
  const topic = anatomy[state.topic];
  const parts = Object.entries(structures).map(([id, spec]) => '<li>' +
    (state.topic === id ? '<strong>' + spec.name + ' ' + spec.en + '</strong>' : spec.name + ' ' + spec.en) + '</li>');
  return '<p>' + topic.anatomy + '</p><details><summary>膝部模型結構</summary><ul>' + parts.join('') +
    '</ul></details><p class="note">韌帶與兩側半月板是依骨性標誌建立的教學示意。附著區、軸心與髕骨軌跡待 Victor 校核。</p>';
};

const kinematicsPanel = () => '<div id="kinematics-live"></div><p>屈曲時髕骨沿滑車向遠端移動，伸展時回到近端。' +
  '脛骨前傾、膝蓋超過腳尖與股骨後移，應分別觀察整段肢體姿勢及關節內相對位移。</p><p class="note">' + modelNote + '</p>';

const dysfunctionPanel = () => {
  const demos = availableDemos();
  const scenario = state.model === 'chain' && state.useChainDemo ? demos[state.chainDemo] : state.scenario;
  const model = state.bilateral ?
    '兩足原地支撐，指定側套用情境。對側膝踝隨共用骨盆調整。' :
    '並排畫面的視角、比例與名目屈曲角度同步。過伸示意會在異常側附加終末角度。';
  return '<h3>' + scenario.title + '</h3>' + (scenario.en ? '<p class="fine">' + scenario.en + '</p>' : '') + '<p>' + scenario.description +
    '</p><p class="note">' + model +
    'Correction 顯示偏差減少後的教學姿勢，修正方向依檢測結果與動作品質選擇。</p>';
};

function nktPanel() {
  const entry = indexData?.[state.topic];
  const reference = entry
    ? '<h3>' + escapeHtml(entry.name) + '</h3>' + describe(classroomFields(entry))
    : '<p>可在原索引查詢本條韌帶。</p>';
  return reference + '<a href="' + escapeHtml(indexUrl(state.topic)) + '">在 nkt-refer 查詢</a>';
}

function correctionPanel() {
  return '<p>依檢測結果與動作品質選擇要調整的相對位移、旋轉或承重控制。</p>' +
    describe(anatomy[state.topic].correction) +
    '<button class="primary" type="button" id="view-correction">在 3D 比較修正姿勢</button>';
}

function exerciseDetail(id, level) {
  const item = training[id];
  const [title, start, process, advance] = item.levels[level];
  const cues = exerciseCues(id, state.focus);
  const slow = goals[state.goal].slow && goals[state.goal].priority.includes(id) ? '以較慢速度下降，再比較原任務的離心控制。' : '';
  return '<h3>' + escapeHtml(title) + '</h3>' + describe([
    ['動作目的', cues.aim], ['起始擺位', start], ['操作過程', process + slow], ['目標動態', cues.motion],
    ['Coach Cue', cues.cue], ['觀察與常見錯誤', cues.watch], ['退階條件', cues.regress],
    ['進階條件', advance],
  ]);
}

function trainingPanel() {
  const goal = goals[state.goal];
  const ranked = [...goal.priority, ...goal.supporting, ...Object.keys(training).filter(id =>
    !goal.priority.includes(id) && !goal.supporting.includes(id))];
  return '<div class="inline-controls"><label for="goal" class="form-label">功能缺失</label><select id="goal">' +
    Object.entries(goals).map(([id, item]) => '<option value="' + id + '"' + (id === state.goal ? ' selected' : '') +
      '>' + item.label + '</option>').join('') + '</select><label for="training-focus" class="form-label">觀察焦點</label>' +
    '<select id="training-focus">' + trainingTopics.map(id => '<option value="' + id + '"' + (state.focus === id ? ' selected' : '') + '>' +
    (kneeTopics[id]?.label ?? id) + '</option>').join('') + '</select></div>' +
    '<p>依功能缺失排列候選動作，依檢測結果、動作品質與承重耐受度選擇等級。Level 是一般訓練進階架構。</p>' +
    ranked.map(id => {
      const priority = goal.priority.includes(id) ? '優先評估' : goal.supporting.includes(id) ? '輔助動作' : '視情況調整';
      const unsupported = state.focus === 'PCL' && id === 'SLRDL' && priority === '優先評估';
      const level = state.levels[id] ?? 0;
      return '<details class="exercise" data-exercise="' + id + '"' + (state.expanded.has(id) || (!state.expanded.size && id === ranked[0]) ? ' open' : '') +
        '><summary>' + id + ' · ' + training[id].label + ' <span class="priority">' + (unsupported ? '視情況調整' : priority) +
        '</span></summary><div class="seg" aria-label="動作等級">' + [0, 1, 2].map(i =>
          '<button type="button" data-level="' + i + '" aria-pressed="' + (i === level) + '">Level ' + (i + 1) + '</button>').join('') +
        '</div><div class="exercise-detail">' + exerciseDetail(id, level) + '</div>' + (goal.supported && goal.priority.includes(id) ?
          '<p class="fine">針對負重旋轉控制，先評估可維持穩定排列的扶持版本。</p>' : '') +
        (id === 'SLRDL' && state.focus === 'PCL' ? '<p class="fine">依腿後肌負荷、後沉感與動作品質評估是否適用。</p>' : '') + '</details>';
    }).join('') + '<p class="note">' + professional + '</p>';
}

function renderLesson() {
  const hip = hipRestraintCase(state);
  if (hip) {
    el('panel-kind').textContent = 'HIP LIGAMENT';
    el('panel-title').textContent = hip.name;
    el('next-step').hidden = true;
    el('lesson-content').className = 'prose';
    el('lesson-content').innerHTML = '<p>' + bilateralDemos[state.chainDemo].description + '</p>' +
      '<p class="note">在同一動作深度切換 Normal、限制不足及限制過度。角度與位移為雙足固定下的幾何示意。</p>' +
      '<a href="./pelvis.html?topic=' + state.chainDemo + '">查看 nkt-refer 條目與附著點 ↗</a>';
    return;
  }
  el('panel-kind').textContent = state.step.toUpperCase();
  el('panel-title').textContent = steps[state.step];
  const next = stepOrder[stepOrder.indexOf(state.step) + 1];
  el('next-step').hidden = !next;
  el('next-step').textContent = next ? '下一步 · ' + next : '';
  const panels = {
    Anatomy: anatomyPanel, Kinematics: kinematicsPanel, Dysfunction: dysfunctionPanel,
    NKT: nktPanel, Correction: correctionPanel, Training: trainingPanel,
  };
  el('lesson-content').className = 'prose';
  el('lesson-content').innerHTML = panels[state.step]();
  if (state.step === 'Kinematics') renderMotionNote();
}

function renderMotionNote() {
  const live = el('kinematics-live');
  if (!live) return;
  const task = stanceTask(state);
  const motion = arthrokinematics(state.chain, state.direction, state.angle);
  const html = describe(state.bilateral ? [
    ['雙腳承重', '兩足原地支撐，股骨、脛骨與共用骨盆一起改變姿勢。'],
    ['動作觀察', task?.description ?? '往下屈膝時觀察髖、膝與踝的相對位置。'],
  ] : [
    ['整體運動', motion.moving + '為主要移動骨骼，' + motion.fixed + '為參照。'],
    ['關節面 Roll', motion.moving + motion.roll + '滾。'],
    ['關節面 Glide', motion.moving + motion.glide + '滑。'],
    ['終末 Spin', motion.moving + motion.spin + '（Screw-Home）。'],
    ['骨間相對位移', state.direction === 'flexion' ? '脛骨相對股骨向後（教學軌跡）。' : '脛骨相對股骨向前（教學軌跡）。'],
  ]);
  if (live.innerHTML !== html) live.innerHTML = html;
}

function updateReading(frames, lengths, reference, pelvis) {
  const info = arthrokinematics(state.chain, state.direction, state.angle);
  const hip = hipRestraintCase(state);
  const format = value => (Math.abs(value) < 0.05 ? 0 : value).toFixed(1) + '°';
  const shown = ligaments.filter(id => state.visible[id]);
  const shortName = id => structures[id].caption ?? id;
  const frameName = frame => {
    const restraint = state.activeRestraint?.label ?? (hip ? hipRestraintLabel() : '');
    const poseName = frame.mode === 'Dysfunction' && restraint ? restraint : poseNames[frame.mode];
    if (!pelvis) return poseName;
    const linkedResponse = frame.side !== state.side && (hip || state.activeRestraint || state.mode !== 'Normal');
    const label = linkedResponse ? '連動' : poseName;
    return (frame.side === 'left' ? '左腳 · ' : '右腳 · ') + label;
  };
  const table = shown.length ? '<div class="readout-table"><table><caption>韌帶幾何長度比</caption><thead><tr><th scope="col">姿勢</th>' +
    shown.map(id => '<th scope="col">' + shortName(id) + '</th>').join('') + '</tr></thead><tbody>' +
    lengths.map((item, i) => '<tr><th scope="row">' + frameName(frames[i]) +
      '</th>' + shown.map(id => '<td>' + (item[id] / reference[id]).toFixed(2) + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>' : '';
  const pair = fn => frames.map(fn).join('／');
  const direction = (angle, positive, negative) =>
    Math.abs(angle) < 0.05 ? '中立' : (angle > 0 ? positive : negative) + ' ' + format(Math.abs(angle));
  const shift = (value, scale, pos, neg) => Math.abs(value) < 0.0002 ? '中立' :
    (value > 0 ? pos : neg) + ' ' + Math.round(Math.abs(value) / scale * 100);
  const details = [
    ['動力鏈', pelvis ? 'CKC · 雙足固定、共用骨盆' : state.chain + ' · ' + info.moving + '動／' + info.fixed + '參照'],
    ['膝屈曲', pair(frame => format(frame.angle))],
    ['膝冠狀面', pair(frame => direction(frame.coronal, '外翻', '內翻'))],
    ['脛股相對旋轉', pair(frame => direction(frame.spin, 'IR', 'ER'))],
    ['脛骨前後位移', pair(frame => shift(frame.bias, motion.glideScale, '向前', '向後'))],
  ];
  if (pelvis) details.unshift(['左右順序', pair(frameName)]);
  if (state.activeRestraint) details.push(['觀察方向', state.activeRestraint.direction]);
  if (hip) details.push(['指定髖觀察方向', hip.name + ' · ' + (hip.axis === 'extension' ? '髖伸展' : '髖外展')]);
  const group = kneeTopics[state.topic]?.group;
  if (group === 'patellofemoral') details.push(
    ['髕骨平移', pair(frame => shift(frame.patellaShift, motion.patellaShiftScale, '外移', '內移'))],
    ['髕骨傾斜', pair(frame => direction(frame.patellaTilt, '外傾', '內傾'))],
  );
  if (state.activeRestraint?.axis === 'patellaLift') details.push(
    ['髕骨近端移動', pair(frame => shift(frame.patellaLift, motion.patellaLiftScale, '向近端', '向遠端'))],
  );
  if (group === 'tibiofibular') details.push(
    ['腓骨頭滑移', pair(frame => shift(frame.fibulaGlide, motion.fibulaGlideScale, '向前', '向後'))],
    ['腓骨旋轉', pair(frame => direction(frame.fibulaTurn, '內旋', '外旋'))],
  );
  if (frames[0].linked) {
    const support = frame => frame.side === 'left' ? '左' : '右';
    const opposite = frame => frame.side === 'left' ? '右' : '左';
    details.push(
      ['踝背屈', pair(frame => direction(frame.linked.ankleDorsi, '背屈', '蹠屈'))],
      ['小腿側傾', pair(frame => direction(frame.linked.shankLean, '朝內', '朝外'))],
      ['脛骨／足部', pair(frame => direction(frame.linked.shankTurn, '內轉', '外轉'))],
      ['股骨／骨盆', pair(frame => direction(frame.linked.thighTurn, '內旋', '外旋'))],
      [pelvis ? '髖屈伸' : '大腿前後傾', pair(frame =>
        direction(frame.linked.thighFlexion, pelvis ? '屈曲' : '前傾', pelvis ? '伸展' : '後傾'))],
      [pelvis ? '髖內收／外展' : '大腿內外傾', pair(frame =>
        direction(frame.linked.thighAdduction, pelvis ? '內收' : '內傾', pelvis ? '外展' : '外傾'))],
    );
    if (pelvis) {
      const shiftText = (value, positive, negative) => Math.abs(value) < 0.05 ? '中立' :
        (value > 0 ? positive : negative) + ' ' + Math.abs(value).toFixed(1) + '% 站距';
      const driver = frames.find(frame => frame.side === state.side).linked;
      if (driver.ankleDorsiCap !== undefined) details.push(
        ['指定側踝背屈上限', format(driver.ankleDorsiCap) +
          (driver.ankleDorsi < driver.ankleDorsiCap - 0.05 ? ' · 尚未達上限' : ' · 已達上限')],
      );
      details.push(
        ['骨盆側移', shiftText(pelvis.lateralShift, '向左', '向右')],
        ['骨盆前後移', shiftText(pelvis.posteriorShift, '向後', '向前')],
        ['骨盆前後傾', direction(pelvis.pitch, '前傾', '後傾')],
        ['骨盆側傾', direction(pelvis.drop, '左側下降', '右側下降')],
        ['骨盆水平轉向', direction(pelvis.turn, '朝左', '朝右')],
      );
    } else {
      details.push(
        ['骨盆側傾', pair(frame => direction(frame.linked.pelvisDrop, opposite(frame) + '側下降', opposite(frame) + '側抬高'))],
        ['骨盆水平轉向', pair(frame => direction(frame.linked.pelvisTurn, '朝' + opposite(frame), '朝' + support(frame)))],
      );
    }
  }
  const html = describe(details) + table;
  if (lastReading !== html) {
    el('pose-reading').innerHTML = html;
    lastReading = html;
  }
  renderMotionNote();
}

function renderStructures() {
  el('structure-list').innerHTML = Object.entries({ ...structures, ...chainStructures }).map(([id, part]) =>
    '<div class="structure"' + (id in chainStructures ? ' data-chain-layer' : '') + '><label class="check"><input type="checkbox" data-visible="' + id + '" checked> ' +
    part.name + (ligaments.includes(id) && !kneeTopics[id] ? ' · ' + id : '') + '</label>' +
    (ligaments.includes(id) ? '<label class="individual-opacity"><input type="range" min="12" max="100" value="100" aria-label="' +
      part.name + ' 不透明度" data-opacity="' + id + '"><output id="opacity-' + id + '">100%</output></label>' : '') +
    '<button type="button" class="layer-focus" data-focus="' + id + '" aria-label="高亮' + part.name +
    '" aria-pressed="false">高亮</button></div>').join('');
}

function selectHighlight(id) {
  state.visible[id] = true;
  state.highlight = state.highlight === id ? null : id;
  renderControls();
}

function advance(time) {
  requestAnimationFrame(advance);
  if (!state.playing || document.hidden) {
    lastTime = 0;
    return;
  }
  if (!lastTime) { lastTime = time; return; }
  const limit = flexionLimit();
  const functional = Boolean(stanceTask(state)?.maxFlexion);
  const sign = state.direction === 'flexion' ? 1 : -1;
  const rate = functional ? limit / 3.6 : 29;
  const next = state.angle + sign * Math.min(0.08, (time - lastTime) / 1000) * rate * Number(el('speed').value);
  lastTime = time;
  const loop = el('loop').checked;
  const finished = next < 0 || next > limit;
  state.angle = Math.max(0, Math.min(limit, next));
  if (finished) {
    if (!loop) setPlaying(false);
    else if (functional) {
      state.direction = sign > 0 ? 'extension' : 'flexion';
      selectPressed('directions', 'direction', state.direction);
    } else state.angle = sign > 0 ? 0 : limit;
  }
  updateSliders();
  viewer?.refresh();
}

function updateFullscreenButton() {
  const expanded = document.fullscreenElement || el('viewer').classList.contains('expanded');
  el('fullscreen').textContent = expanded ? '⛶ 結束全螢幕' : '⛶ 全螢幕';
}

listenGroup('workflow', 'step', step => chooseStep(step, true));
function chooseTopic(topic) {
  updateTopic(topic);
  setPlaying(false);
  state.mode = 'Normal';
  state.compare = false;
  if (!stanceTask(state)?.maxFlexion) state.angle = motion.startAngle;
  state.chain = state.model === 'chain' ? 'CKC' : 'OKC';
  state.chainDemo = 'reference';
  state.useChainDemo = false;
  setChainOffsets();
  state.direction = 'flexion';
  chooseStep(state.bilateral && state.scenario ? 'Dysfunction' : 'Anatomy');
  if (state.model === 'knee') {
    viewer?.setView(state.kneeView);
    selectPressed('views', 'view', '');
  }
}
listenGroup('topics', 'topic', chooseTopic);
el('soft-topic').onchange = event => chooseTopic(event.target.value || 'normal');
listenGroup('chains', 'chain', chain => { state.chain = chain; renderControls(); renderMotionNote(); });
listenGroup('directions', 'direction', direction => { state.direction = direction; renderControls(); renderMotionNote(); });
listenGroup('modes', 'mode', mode => {
  if (mode === 'Dysfunction' && state.mode === 'Normal' && state.scenario?.restraint && !state.activeRestraint && !state.useChainDemo) {
    chooseStep('Dysfunction');
    return;
  }
  state.mode = mode;
  if (mode === 'Normal') state.compare = false;
  renderControls();
});
listenGroup('side-switch', 'side', side => {
  if (state.side === side) return;
  state.side = side;
  viewer?.mirrorView();
  renderControls();
});
function leaveBilateral() {
  state.bilateral = false;
  if (!(state.chainDemo in chainDemos)) {
    state.chainDemo = 'reference';
    state.useChainDemo = false;
    state.mode = 'Normal';
    state.compare = false;
    setChainOffsets();
  }
}

async function toggleBilateral() {
  const button = el('bilateral');
  button.disabled = true;
  try {
    if (state.bilateral) leaveBilateral();
    else {
      if (!await changeModel('chain')) return;
      state.bilateral = true;
      if (state.mode === 'Normal' && !state.activeRestraint && ['ap', 'rotation', 'coronal', ...offsetSliders].every(key => !state[key])) {
        const { angle, playing, compare } = state;
        if (state.scenario?.restraint && !state.useChainDemo) {
          prepareScenario(state.scenario);
          state.step = 'Dysfunction';
        } else selectChainDemo('inward');
        Object.assign(state, { angle, compare });
        setPlaying(playing);
      }
    }
    const view = stanceTask(state)?.view ?? 'lateral';
    viewer.setView(view);
    selectPressed('views', 'view', view);
    renderControls();
    renderLesson();
  } finally {
    button.disabled = false;
  }
}
el('bilateral').onclick = toggleBilateral;
listenGroup('stance-tasks', 'task', task => {
  if (state.stanceTask === task) return;
  const depth = state.angle / flexionLimit();
  state.stanceTask = task;
  state.angle = depth * flexionLimit();
  const view = hipRestraintCase(state) ? 'oblique' : stanceTasks[task].view;
  viewer?.setView(view);
  selectPressed('views', 'view', view);
  renderControls();
  renderMotionNote();
});
listenGroup('hip-restraints', 'restraint', condition => {
  state.hipRestraint = condition;
  state.mode = 'Dysfunction';
  renderControls();
});
async function changeModel(model) {
  if (!viewer) return false;
  if (state.model === model) return true;
  const wasHip = hipRestraintCase(state);
  const button = el('model-view').querySelector('[data-model=chain]');
  button.disabled = true;
  try {
    if (model === 'chain') {
      el('viewer-status').textContent = '載入骨盆至足部 3D 模型…';
      el('viewer-status').hidden = false;
      previousChain = state.chain;
    }
    await viewer.showModel(model);
    state.model = model;
    if (model === 'chain') state.chain = 'CKC';
    else {
      leaveBilateral();
      state.chain = previousChain;
    }
    selectPressed('views', 'view', model === 'chain' ? 'lateral' : '');
    el('viewer-status').hidden = true;
    renderControls();
    if (wasHip && !hipRestraintCase(state)) renderLesson();
    renderMotionNote();
    return true;
  } catch (error) {
    console.error(error);
    el('viewer-status').textContent = '下肢連動模型載入失敗。按「下肢連動」可重試。';
    return false;
  } finally {
    button.disabled = false;
  }
}
listenGroup('model-view', 'model', changeModel);
function selectChainDemo(demoId) {
  const wasHip = hipRestraintCase(state);
  const demo = availableDemos()[demoId];
  if (demo.hip) {
    if (state.topic !== 'normal') updateTopic('normal');
    state.step = 'Anatomy';
  }
  state.chainDemo = demoId;
  state.useChainDemo = true;
  state.activeRestraint = null;
  el('scenario').value = '';
  if (!stanceTask(state)?.maxFlexion) {
    state.angle = demo.angle;
    setPlaying(false);
  }
  state.coronal = demo.coronal ?? 0;
  state.rotation = 0;
  state.ap = 0;
  state.hyper = false;
  setChainOffsets(demo);
  setLocalOffsets();
  state.mode = demoId === 'reference' ? 'Normal' : 'Dysfunction';
  state.compare = demoId !== 'reference';
  const view = demoId === 'inward' ? 'anterior' :
    state.bilateral && (demoId === 'lowDorsi' || demo.hip) ? 'oblique' : stanceTask(state)?.view ?? 'lateral';
  viewer?.setView(view);
  selectPressed('views', 'view', view);
  renderControls();
  if (demo.hip || wasHip || state.step === 'Dysfunction') renderLesson();
}
el('chain-demo').onchange = event => selectChainDemo(event.target.value);
listenGroup('views', 'view', view => { viewer?.setView(view); selectPressed('views', 'view', view); });
el('reset-view').onclick = () => {
  const view = hipRestraintCase(state) ? 'oblique' : stanceTask(state)?.view ?? (state.model === 'chain' ? 'lateral' : state.kneeView);
  viewer?.setView(view);
  selectPressed('views', 'view', state.model === 'chain' ? view : '');
};
el('fullscreen').onclick = async () => {
  const shell = el('viewer');
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (shell.classList.contains('expanded')) shell.classList.remove('expanded');
  else {
    try {
      if (!shell.requestFullscreen) throw new Error('Fullscreen API unavailable');
      await shell.requestFullscreen();
    } catch { shell.classList.add('expanded'); }
  }
  updateFullscreenButton();
};
document.addEventListener('fullscreenchange', updateFullscreenButton);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && el('viewer').classList.contains('expanded')) {
    el('viewer').classList.remove('expanded');
    updateFullscreenButton();
    el('fullscreen').focus();
  }
});
el('next-step').onclick = () => chooseStep(stepOrder[stepOrder.indexOf(state.step) + 1], true);
el('scenario').onchange = event => {
  const scenario = scenarios[state.topic].find(item => item.id === event.target.value);
  prepareScenario(scenario);
  if (scenario.restraint && !state.bilateral) state.compare = true;
  state.step = 'Dysfunction';
  renderControls();
  renderLesson();
};
el('neutral').onclick = () => {
  const wasHip = hipRestraintCase(state);
  setPlaying(false);
  setChainOffsets();
  setLocalOffsets();
  Object.assign(state, { angle: 0, ap: 0, rotation: 0, coronal: 0, hyper: false, mode: 'Normal', compare: false, chainDemo: 'reference', useChainDemo: false, activeRestraint: null });
  el('scenario').value = '';
  renderControls();
  if (wasHip) renderLesson();
};
el('play').onclick = () => {
  if (!state.playing) {
    const atBottom = state.direction === 'flexion' && state.angle >= flexionLimit();
    const atTop = state.direction === 'extension' && state.angle <= 0;
    if ((atBottom || atTop) && stanceTask(state)?.maxFlexion) {
      state.direction = atBottom ? 'extension' : 'flexion';
      selectPressed('directions', 'direction', state.direction);
    } else if (atBottom || atTop) state.angle = atBottom ? 0 : flexionLimit();
  }
  setPlaying(!state.playing);
};
for (const [id, key] of Object.entries({
  'bone-labels': 'boneLabels', 'ligament-labels': 'ligamentLabels', attachments: 'attachments',
  arrows: 'arrows', compare: 'compare', hyper: 'hyper', 'length-colors': 'lengthColors',
})) {
  el(id).onchange = event => {
    state[key] = event.target.checked;
    if (key === 'compare' && state.compare && state.mode === 'Normal') {
      if (state.scenario?.restraint && !state.activeRestraint && !state.useChainDemo) {
        chooseStep('Dysfunction');
        return;
      }
      state.mode = 'Dysfunction';
    }
    renderControls();
  };
}
const renderOffsetSliders = controls => Object.entries(controls).map(([id, entry]) =>
  '<div class="slider"' + (entry.group ? ' data-local-group="' + entry.group + '"' : '') + '><label for="' + id + '">' + entry.name + ' <output id="' + id + '-readout">0</output></label>' +
  '<input id="' + id + '" type="range" min="-100" max="100" step="1" value="0"><div class="range-axis"><span>' +
  entry.negative + '</span><span>示意值</span><span>' + entry.positive + '</span></div></div>').join('');
el('chain-sliders').innerHTML = renderOffsetSliders(chainControls);
el('local-sliders').innerHTML = renderOffsetSliders(localControls);
for (const id of ['angle', 'ap', 'rotation', 'coronal', 'progress', 'bone-opacity', ...offsetSliders]) {
  el(id).oninput = event => {
    const value = Number(event.target.value);
    if (id === 'angle' || id === 'progress') {
      const fraction = stanceTask(state)?.maxFlexion || state.direction === 'flexion' ? value / 100 : 1 - value / 100;
      state.angle = id === 'angle' ? value : fraction * flexionLimit();
      setPlaying(false);
    } else if (id === 'bone-opacity') state.boneOpacity = value / 100;
    else {
      state[id] = value / 100;
      if (state.mode === 'Normal' && value !== 0) state.mode = 'Dysfunction';
    }
    renderControls();
    renderMotionNote();
  };
}
el('show-all-ligaments').onclick = () => {
  if (ligaments.every(id => state.visible[id])) applyTopicVisibility(state.topic);
  else for (const id of ligaments) state.visible[id] = true;
  renderControls();
};
el('structure-list').onclick = event => {
  const id = event.target.closest('[data-focus]')?.dataset.focus;
  if (id) selectHighlight(id);
};
el('structure-list').oninput = event => {
  const { visible, opacity } = event.target.dataset;
  if (visible) {
    state.visible[visible] = event.target.checked;
    syncLayerButton();
  }
  if (opacity) {
    state.ligamentOpacity[opacity] = Number(event.target.value) / 100;
    el('opacity-' + opacity).value = event.target.value + '%';
  }
  viewer?.refresh();
};
el('lesson-content').onchange = event => {
  const { id, value } = event.target;
  if (id === 'goal' || id === 'training-focus') {
    if (id === 'goal') {
      state.goal = value;
      state.expanded.clear();
    } else state.focus = value;
    renderLesson();
    el(id).focus();
  }
};
el('lesson-content').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  const exercise = button.closest('.exercise');
  if (exercise && button.dataset.level !== undefined) {
    const id = exercise.dataset.exercise;
    const level = Number(button.dataset.level);
    state.levels[id] = level;
    state.expanded.add(id);
    exercise.querySelectorAll('[data-level]').forEach(node => node.setAttribute('aria-pressed', String(node === button)));
    exercise.querySelector('.exercise-detail').innerHTML = exerciseDetail(id, level);
  }
  if (button.id === 'view-correction') {
    prepareScenario(state.scenario);
    state.mode = 'Correction';
    state.compare = true;
    chooseStep('Dysfunction');
    el('viewer').scrollIntoView({ block: 'start' });
  }
};
el('lesson-content').addEventListener('click', event => {
  const summary = event.target.closest('.exercise > summary');
  if (summary) {
    const exercise = summary.parentElement;
    state.expanded = new Set([...el('lesson-content').querySelectorAll('.exercise[open]')].map(item => item.dataset.exercise));
    if (exercise.open) state.expanded.delete(exercise.dataset.exercise);
    else state.expanded.add(exercise.dataset.exercise);
  }
});


let treeSelection = 0;
let treeNavigation = Promise.resolve();

function selectTreeAction(action) {
  const selection = ++treeSelection;
  const operation = treeNavigation.then(async () => {
    if (selection !== treeSelection) return;
    await viewerReady;
    if (selection !== treeSelection) return;
    if (!viewer) throw new Error('3D viewer unavailable');

    if (!state.bilateral && !await changeModel('knee')) return;
    if (selection !== treeSelection) return;
    chooseTopic(action.topic);
    if (action.type === 'structure') return;
    if (action.scenario) {
      prepareScenario(scenarios[action.topic].find(scenario => scenario.id === action.scenario));
      state.compare = true;
      chooseStep('Dysfunction');
      return;
    }
    state.angle = action.angle;
    state.direction = action.direction;
    chooseStep('Kinematics');
  });
  treeNavigation = operation.catch(() => {});
  return operation;
}

const otherTopics = el('soft-topic');
otherTopics.append(new Option('髕腱、支持帶與脛腓韌帶', ''));
for (const [groupId, group] of Object.entries(kneeGroups)) {
  const options = document.createElement('optgroup');
  options.label = group.name;
  for (const [id, topic] of Object.entries(kneeTopics)) {
    if (topic.group === groupId) options.append(new Option(topic.label, id));
  }
  otherTopics.append(options);
}
renderStructures();
el('sources').innerHTML = sources.map(([title, url]) => '<li><a href="' + url + '">' + escapeHtml(title) + '</a></li>').join('');
const kneeTree = mountKneeTree(el('knee-tree'), selectTreeAction);
updateTopic('normal');
renderControls();
renderLesson();
el('play').disabled = true;
fetch(new URL('./data/nkt-index.json', import.meta.url)).then(response => {
  if (!response.ok) throw new Error('NKT reference unavailable');
  return response.json();
}).then(data => {
  indexData = data;
  kneeTree.setIndex(data);
  if (state.step === 'NKT') renderLesson();
}).catch(() => { /* The live reference remains linked. */ });
const viewerReady = createViewer(el('stage'), [...el('stage').querySelectorAll('.pane')], () => state, updateReading, selectHighlight)
  .then(instance => {
    viewer = instance;
    el('viewer-status').hidden = true;
    el('play').disabled = false;
    el('bilateral').disabled = false;
    el('model-view').querySelector('[data-model=chain]').disabled = false;
    requestAnimationFrame(advance);
  }).catch(error => {
    console.error(error);
    el('viewer-status').textContent = '3D 模型無法載入。請使用支援 WebGL 2 的瀏覽器並重新整理。';
  });
const startupParams = new URLSearchParams(location.search);
const requestedTask = startupParams.get('task');
const requestedHip = startupParams.get('hip');
if (requestedTask === 'squat' || requestedTask === 'hinge') {
  viewerReady.then(async () => {
    if (!viewer) return;
    state.stanceTask = requestedTask;
    state.angle = 0;
    await toggleBilateral();
    if (state.bilateral && (requestedHip === 'iliofemoral' || requestedHip === 'pubofemoral')) selectChainDemo(requestedHip);
  });
}
