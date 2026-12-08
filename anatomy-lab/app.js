import { anatomy, assessments, sources, modelNote, lengthNote, professional } from './data/lessons.js';
import { arthrokinematics, ligaments, motion, scenarios, structures } from './data/kinematics.js';
import { exerciseCues, goals, training } from './data/training.js';
import { chainControls, chainDemos, chainStructures } from './data/lower-chain.js';
import { createViewer } from './viewer.js';

const el = id => document.getElementById(id);
const escapeHtml = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const steps = {
  Anatomy: '解剖與附著點',
  Kinematics: '正常膝關節運動學',
  Dysfunction: '正常與異常動態',
  NKT: 'NKT Assessment',
  Correction: '修正方針',
  Training: '訓練策略',
  Retest: '重新檢測',
};
const stepOrder = Object.keys(steps);
const collateral = topic => topic === 'MCL' || topic === 'LCL';
const kneeView = () => state.topic === 'MCL' ? 'medialOblique' : 'oblique';
const visibleByDefault = Object.fromEntries(Object.keys({ ...structures, ...chainStructures }).map(id => [id, !collateral(id)]));
const state = {
  step: 'Anatomy', topic: 'normal', mode: 'Normal', chain: 'OKC', direction: 'flexion',
  compare: false, angle: motion.startAngle, ap: 0, rotation: 0, coronal: 0, playing: false, hyper: false,
  model: 'knee', chainDemo: 'reference', useChainDemo: false,
  scenario: null, highlight: null, boneOpacity: 1, ligamentOpacity: Object.fromEntries(ligaments.map(id => [id, 1])),
  visible: { ...visibleByDefault },
  boneLabels: true, ligamentLabels: true, attachments: false, arrows: false, lengthColors: false,
  role: 'compensator', goal: 'anterior', focus: 'ACL', levels: {}, expanded: new Set(),
};
const outcomes = { Improved: '改善', Unchanged: '無變化', Worsened: '變差' };
const poseNames = { Normal: '正常', Dysfunction: '異常', Correction: '修正示意' };
const retestItems = [
  ['nkt', '原始 NKT Test'],
  ['knee', '主動 Knee Flexion／Extension'],
  ['balance', '單腳承重'],
  ['transfer', 'Weight Transfer 前後重量轉移'],
  ['movement', 'Squat／RFESS 動作品質'],
  ['symptom', '症狀與感覺'],
];
const redFlags = ['疼痛加劇', '明顯關節不穩', '反覆腫脹', '鎖住', '疑似韌帶損傷'];
const storageKey = 'rbtc.knee.retest.v1';
const originalIndex = location.pathname.includes('/anatomy-lab/')
  ? new URL('../ligament-reference.html', import.meta.url)
  : new URL('https://nkt-refer.rbtctw.com/ligament-reference.html');
let viewer;
let indexData;
let lastTime = 0;
let lastReading = '';
let previousChain = 'OKC';
const chainSliderIds = Object.keys(chainControls);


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
  for (const key of chainSliderIds) {
    const value = Math.round((state[key] ?? 0) * 100);
    el(key).value = value;
    el(key + '-readout').value = signed(value);
  }
  const percent = 100 * state.angle / motion.flexionLimit;
  const progress = state.direction === 'flexion' ? percent : 100 - percent;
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
  selectPressed('chains', 'chain', state.chain);
  selectPressed('directions', 'direction', state.direction);
  selectPressed('modes', 'mode', state.mode);
  selectPressed('model-view', 'model', state.model);
  const linked = state.model === 'chain';
  el('chain-panel').hidden = !linked;
  el('chains').querySelector('[data-chain=OKC]').disabled = linked;
  el('model-note').textContent = linked ? '右足固定 · CKC' : '右膝 · ACL / PCL / MCL / LCL';
  el('stage').dataset.model = state.model;
  el('chain-demo').value = state.chainDemo;
  el('chain-description').textContent = chainDemos[state.chainDemo].description;
  el('compare-settings').hidden = !state.scenario && !linked;
  el('scenario').hidden = el('scenario-label').hidden = !state.scenario;
  for (const row of el('structure-list').querySelectorAll('[data-chain-layer]')) row.hidden = !linked;
  el('hyper-row').hidden = !state.scenario?.hyper;
  el('hyper').checked = state.hyper;
  el('compare').checked = state.compare;
  el('stage').dataset.compare = state.compare;
  el('stage').querySelectorAll('.pane')[1].hidden = !state.compare;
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
  el('bone-opacity').value = state.boneOpacity * 100;
  el('bone-opacity-readout').value = Math.round(state.boneOpacity * 100) + '%';
  updateSliders();
  viewer?.refresh();
}

function updateTopic(topic) {
  state.topic = topic;
  const lesson = anatomy[topic];
  el('lesson-title').textContent = lesson.title;
  el('lesson-summary').textContent = lesson.summary;
  document.querySelectorAll('[data-index-link]').forEach(anchor => { anchor.href = indexUrl(topic); });
  const ligament = topic !== 'normal';
  state.scenario = ligament ? scenarios[topic][0] : null;
  for (const id of ligaments) state.visible[id] = collateral(topic) ? collateral(id) : !collateral(id);
  el('scenario').replaceChildren(...(scenarios[topic] ?? []).map(item => new Option(item.id + ' · ' + item.title, item.id)));
  state.highlight = ligament ? topic : null;
  if (ligament) {
    state.focus = topic;
    state.visible[topic] = true;
    state.goal = state.scenario.focus;
    state.boneOpacity = collateral(topic) ? 0.92 : 0.34;
    state.attachments = true;
  } else {
    state.boneOpacity = 1;
    state.attachments = false;
  }
}

function setChainOffsets(demo = {}) {
  for (const key of chainSliderIds) state[key] = demo[key] ?? 0;
}

function prepareScenario(scenario) {
  state.scenario = scenario;
  state.angle = scenario.angle;
  state.ap = scenario.ap;
  state.rotation = scenario.rotation;
  state.coronal = scenario.coronal ?? 0;
  state.hyper = false;
  state.useChainDemo = false;
  state.chainDemo = scenario.wholeLimb ?? 'reference';
  setChainOffsets(chainDemos[state.chainDemo]);
  state.chain = state.model === 'chain' ? 'CKC' : (scenario.chain ?? 'OKC');
  state.goal = scenario.focus;
  state.arrows = true;
  state.direction = 'flexion';
  state.mode = 'Dysfunction';
  el('scenario').value = scenario.id;
  setPlaying(el('autoplay').checked);
}

function chooseStep(step, scroll = false) {
  if (state.topic === 'normal' && ['Dysfunction', 'NKT', 'Correction'].includes(step)) updateTopic('ACL');
  state.step = step;
  if (step === 'Dysfunction' && state.mode === 'Normal') {
    prepareScenario(state.scenario);
    state.compare = true;
  }
  if (step === 'Anatomy' || step === 'Kinematics') {
    state.mode = 'Normal';
    state.compare = false;
    state.ap = 0;
    state.rotation = 0;
    state.coronal = 0;
    state.hyper = false;
    state.arrows = step === 'Kinematics';
  }
  renderControls();
  renderLesson();
  if (scroll && ['NKT', 'Correction', 'Training', 'Retest'].includes(step)) {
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
  return '<p>' + topic.anatomy + '</p><details><summary>右膝模型結構</summary><ul>' + parts.join('') +
    '</ul></details><p class="note">韌帶與兩側半月板是依骨性標誌建立的教學示意。附著區、軸心與髕骨軌跡待 Victor 校核。</p>';
};

const kinematicsPanel = () => '<div id="kinematics-live"></div><p>屈曲時髕骨沿滑車向遠端移動，伸展時回到近端。' +
  '脛骨前傾、膝蓋超過腳尖與股骨後移，應分別觀察整段肢體姿勢及關節內相對位移。</p><p class="note">' + modelNote + '</p>';

const dysfunctionPanel = () => {
  const scenario = state.scenario;
  return '<h3>' + scenario.title + '</h3><p class="fine">' + scenario.en + '</p><p>' + scenario.description +
    '</p><p class="note">並排畫面的視角、比例與名目屈曲角度同步。過伸示意會在異常側附加終末角度。' +
    'Correction 顯示偏差減少後的教學姿勢，修正方向依實際檢測與 Retest 決定。</p>';
};

function nktPanel() {
  const scenario = assessments[state.topic][state.role];
  const entry = indexData?.[state.topic];
  return '<div class="inline-controls"><label for="nkt-role" class="form-label">NKT 功能假設</label><select id="nkt-role">' +
    ['compensator', 'compensated'].map((role, i) => '<option value="' + role + '"' +
      (state.role === role ? ' selected' : '') + '>' + state.topic + ' 為' + (i ? '被代償者' : '代償者') + '</option>').join('') +
    '</select></div>' + describe([
      ['檢測結果', scenario.result], ['功能假設', scenario.hypothesis], ['動態觀察', scenario.observation],
      ['相關肌肉', scenario.muscles], ['修正方針', scenario.correction], ['訓練選項', scenario.training], ['Retest', scenario.retest],
    ]) +
    '<button type="button" class="primary" id="use-assessment">依此缺失查看訓練</button>' +
    '<details class="nkt-source"><summary>現有 NKT 索引條目</summary>' + (entry ? describe([
      ['原索引位置', entry.location], ['課堂測試肌肉', entry.testMuscles.join('／')], ['課堂配對', entry.commonPairs?.join('／') ?? '原索引未列出固定配對'],
    ]) : '<p>可在原索引查詢本條韌帶。</p>') + '<a href="' + escapeHtml(indexUrl(state.topic)) + '">開啟 RBTC 韌帶與關節囊檢測參考</a></details>' +
    '<p class="note">NKT 結果屬課堂功能假設。韌帶的鬆弛、張力與結構損傷需由專業人員依病史與適當檢查判讀。</p>';
}

function correctionPanel() {
  return '<p>依原始測項和同條件 Retest 比較，選擇要調整的相對位移、旋轉或承重控制。</p>' +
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
    ['進階條件', advance], ['Retest', cues.retest],
  ]);
}

function trainingPanel() {
  const goal = goals[state.goal];
  const ranked = [...goal.priority, ...goal.supporting, ...Object.keys(training).filter(id =>
    !goal.priority.includes(id) && !goal.supporting.includes(id))];
  return '<div class="inline-controls"><label for="goal" class="form-label">功能缺失</label><select id="goal">' +
    Object.entries(goals).map(([id, item]) => '<option value="' + id + '"' + (id === state.goal ? ' selected' : '') +
      '>' + item.label + '</option>').join('') + '</select><label for="training-focus" class="form-label">觀察焦點</label>' +
    '<select id="training-focus">' + ligaments.map(id => '<option' + (state.focus === id ? ' selected' : '') + '>' +
    id + '</option>').join('') + '</select></div>' +
    '<p>依功能缺失排列候選動作，搭配原始檢測、動作品質與 Retest 選擇等級。Level 是一般訓練進階架構。</p>' +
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
        (id === 'SLRDL' && state.focus === 'PCL' ? '<p class="fine">依腿後肌負荷、後沉感和 Retest 評估是否適用。</p>' : '') + '</details>';
    }).join('') + '<p class="note">' + professional + '</p>';
}

function readRecords() {
  const result = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (!Array.isArray(result)) throw new Error('Invalid Retest storage');
  return result;
}

function renderRecords() {
  const list = el('record-list');
  if (!list) return;
  let records;
  try { records = readRecords(); }
  catch { list.textContent = '目前無法讀取這個瀏覽器的紀錄。'; return; }
  list.innerHTML = records.length ? records.slice().reverse().map(entry => {
    const label = outcomes[entry.result] ?? entry.result;
    const at = new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(entry.at));
    const details = retestItems.filter(([id]) => entry.fields[id]).map(([id, title]) => [title, entry.fields[id]]);
    if (entry.flags.length) details.push(['觀察警訊', entry.flags.join('、')]);
    return '<details class="result-record"><summary>' + escapeHtml(label) + ' · ' +
      escapeHtml(entry.topic) + '<time>' + escapeHtml(at) + '</time></summary><div>' +
      (entry.scenario ? '<p>' + escapeHtml(entry.scenario) + '</p>' : '') + describe(details) + '</div></details>';
  }).join('') : '<p class="fine">此瀏覽器尚無 Retest 紀錄。</p>';
}

function retestPanel() {
  const fields = retestItems.map(([id, name], i) => '<label><span class="form-label">' + name + '</span>' +
    (i === 0 ? '<input type="text" name="' + id + '" placeholder="記錄原姿勢、原始結果及重測變化">' :
      '<textarea name="' + id + '" placeholder="' +
      (id === 'symptom' ? '原症狀是否改變？有無疼痛、不穩、卡住或異常感覺？' : '在相同條件下記錄前後差異') +
      '"></textarea>') + '</label>').join('');
  return '<p>在相同角度、姿勢與負荷下，比較修正或訓練前後的表現。紀錄儲存在目前的瀏覽器。</p>' +
    '<form id="retest-form" class="retest-form">' + fields +
    '<fieldset><legend>需停止訓練並評估的警訊</legend><div class="check-grid">' + redFlags.map(flag =>
      '<label class="check"><input type="checkbox" name="flag" value="' + flag + '">' + flag + '</label>').join('') +
    '</div></fieldset><label><span class="form-label">整體結果</span><select name="result" required>' +
    '<option value="">選擇結果</option>' + Object.entries(outcomes).map(([id, name]) =>
      '<option value="' + id + '">' + id + ' · ' + name + '</option>').join('') + '</select></label>' +
    '<p class="note" id="retest-review" hidden>重檢原始功能假設，並以相同條件再測。暫緩增加訓練負荷。</p>' +
    '<p class="alert" id="retest-warning" hidden>' + professional + '</p>' +
    '<button type="submit" class="primary">儲存重測</button><p role="status" id="retest-status"></p></form>' +
    '<div id="record-list"></div>';
}

function renderLesson() {
  el('panel-kind').textContent = state.step.toUpperCase();
  el('panel-title').textContent = steps[state.step];
  const next = stepOrder[stepOrder.indexOf(state.step) + 1];
  el('next-step').hidden = !next;
  el('next-step').textContent = next ? '下一步 · ' + next : '';
  const panels = {
    Anatomy: anatomyPanel, Kinematics: kinematicsPanel, Dysfunction: dysfunctionPanel,
    NKT: nktPanel, Correction: correctionPanel, Training: trainingPanel, Retest: retestPanel,
  };
  el('lesson-content').className = 'prose';
  el('lesson-content').innerHTML = panels[state.step]();
  if (state.step === 'Kinematics') renderMotionNote();
  if (state.step === 'Retest') {
    renderRecords();
    el('retest-form').addEventListener('change', event => {
      const values = new FormData(event.currentTarget);
      el('retest-review').hidden = !['Unchanged', 'Worsened'].includes(values.get('result'));
      el('retest-warning').hidden = !values.getAll('flag').length;
    });
    el('retest-form').addEventListener('submit', saveRetest);
  }
}

function saveRetest(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const entry = {
    at: new Date().toISOString(), topic: state.topic === 'normal' ? 'Normal Knee' : state.topic,
    scenario: state.scenario?.id ?? '', result: values.get('result'),
    fields: Object.fromEntries(retestItems.map(([id]) => [id, String(values.get(id) ?? '').trim()])),
    flags: values.getAll('flag'),
  };
  const status = el('retest-status');
  try {
    localStorage.setItem(storageKey, JSON.stringify([...readRecords(), entry]));
    form.reset();
    status.textContent = '重測已儲存。';
    renderRecords();
  } catch {
    status.textContent = '這個瀏覽器目前無法儲存，已保留表單內容。';
  }
}

function renderMotionNote() {
  const live = el('kinematics-live');
  if (!live) return;
  const motion = arthrokinematics(state.chain, state.direction, state.angle);
  const html = describe([
    ['整體運動', motion.moving + '為主要移動骨骼，' + motion.fixed + '為參照。'],
    ['關節面 Roll', motion.moving + motion.roll + '滾。'],
    ['關節面 Glide', motion.moving + motion.glide + '滑。'],
    ['終末 Spin', motion.moving + motion.spin + '（Screw-Home）。'],
    ['骨間相對位移', state.direction === 'flexion' ? '脛骨相對股骨向後（教學軌跡）。' : '脛骨相對股骨向前（教學軌跡）。'],
  ]);
  if (live.innerHTML !== html) live.innerHTML = html;
}

function updateReading(frames, lengths, reference) {
  const info = arthrokinematics(state.chain, state.direction, state.angle);
  const format = value => ((Object.is(value, -0) ? 0 : value).toFixed(1)) + '°';
  const shown = ligaments.filter(id => state.visible[id]);
  const table = shown.length ? '<table><caption>韌帶幾何長度比</caption><thead><tr><th scope="col">姿勢</th>' +
    shown.map(id => '<th scope="col">' + id + '</th>').join('') + '</tr></thead><tbody>' +
    lengths.map((item, i) => '<tr><th scope="row">' + (state.compare ?
      (i === 0 ? '正常' : poseNames[state.mode === 'Correction' ? 'Correction' : 'Dysfunction']) : poseNames[state.mode]) +
      '</th>' + shown.map(id => '<td>' + (item[id] / reference[id]).toFixed(2) + '</td>').join('') + '</tr>').join('') +
    '</tbody></table>' : '';
  const pair = fn => frames.map(fn).join('／');
  const direction = (angle, positive, negative) =>
    Math.abs(angle) < 0.05 ? '中立' : (angle > 0 ? positive : negative) + ' ' + format(Math.abs(angle));
  const details = [
    ['動力鏈', state.chain + ' · ' + info.moving + '動／' + info.fixed + '參照'],
    ['膝屈曲', pair(frame => format(frame.angle))],
    ['膝冠狀面', pair(frame => direction(frame.coronal, '外翻', '內翻'))],
    ['脛股相對旋轉', pair(frame => direction(frame.spin, 'IR', 'ER'))],
    ['位移偏差', pair(frame => Math.abs(frame.bias) < 0.001 ? '參照' : frame.bias > 0 ? '向前' : '向後')],
  ];
  if (frames[0].linked) details.push(
    ['踝背屈', pair(frame => direction(frame.linked.ankleDorsi, '背屈', '蹠屈'))],
    ['小腿側傾', pair(frame => direction(frame.linked.shankLean, '朝內', '朝外'))],
    ['脛骨／足部', pair(frame => direction(frame.linked.shankTurn, '內轉', '外轉'))],
    ['股骨／骨盆', pair(frame => direction(frame.linked.thighTurn, '內旋', '外旋'))],
    ['大腿前後傾', pair(frame => direction(frame.linked.thighFlexion, '前傾', '後傾'))],
    ['大腿內外傾', pair(frame => direction(frame.linked.thighAdduction, '內傾', '外傾'))],
    ['骨盆側傾', pair(frame => direction(frame.linked.pelvisDrop, '左側下降', '左側抬高'))],
    ['骨盆水平轉向', pair(frame => direction(frame.linked.pelvisTurn, '朝左', '朝右'))],
  );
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
    part.name + (ligaments.includes(id) ? ' · ' + id : '') + '</label>' +
    (ligaments.includes(id) ? '<label class="individual-opacity"><input type="range" min="12" max="100" value="100" aria-label="' +
      id + ' 不透明度" data-opacity="' + id + '"><output id="opacity-' + id + '">100%</output></label>' : '') +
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
  const sign = state.direction === 'flexion' ? 1 : -1;
  const next = state.angle + sign * Math.min(0.08, (time - lastTime) / 1000) * 29 * Number(el('speed').value);
  lastTime = time;
  const finished = next < 0 || next > motion.flexionLimit;
  state.angle = finished ? (el('loop').checked ? (sign > 0 ? 0 : motion.flexionLimit) : (sign > 0 ? motion.flexionLimit : 0)) : next;
  if (finished && !el('loop').checked) setPlaying(false);
  updateSliders();
  viewer?.refresh();
}

function updateFullscreenButton() {
  const expanded = document.fullscreenElement || el('viewer').classList.contains('expanded');
  el('fullscreen').textContent = expanded ? '⛶ 結束全螢幕' : '⛶ 全螢幕';
}

listenGroup('workflow', 'step', step => chooseStep(step, true));
listenGroup('topics', 'topic', topic => {
  updateTopic(topic);
  setPlaying(false);
  state.mode = 'Normal';
  state.compare = false;
  state.angle = motion.startAngle;
  state.chain = state.model === 'chain' ? 'CKC' : 'OKC';
  state.chainDemo = 'reference';
  state.useChainDemo = false;
  setChainOffsets();
  state.direction = 'flexion';
  chooseStep('Anatomy');
  if (state.model === 'knee' && collateral(topic)) {
    viewer?.setView(kneeView());
    selectPressed('views', 'view', '');
  }
});
listenGroup('chains', 'chain', chain => { state.chain = chain; renderControls(); renderMotionNote(); });
listenGroup('directions', 'direction', direction => { state.direction = direction; renderControls(); renderMotionNote(); });
listenGroup('modes', 'mode', mode => {
  state.mode = mode;
  if (mode === 'Normal') state.compare = false;
  renderControls();
});
async function changeModel(model) {
  if (!viewer || state.model === model) return;
  const button = el('model-view').querySelector('[data-model=chain]');
  button.disabled = true;
  try {
    if (model === 'chain') {
      el('viewer-status').textContent = '載入骨盆至右足 3D 模型…';
      el('viewer-status').hidden = false;
      previousChain = state.chain;
    }
    await viewer.showModel(model);
    state.model = model;
    if (model === 'chain') state.chain = 'CKC';
    else state.chain = previousChain;
    selectPressed('views', 'view', model === 'chain' ? 'lateral' : '');
    el('viewer-status').hidden = true;
    renderControls();
    renderMotionNote();
  } catch (error) {
    console.error(error);
    el('viewer-status').textContent = '下肢連動模型載入失敗。按「下肢連動」可重試。';
  } finally {
    button.disabled = false;
  }
}
listenGroup('model-view', 'model', changeModel);
el('chain-demo').onchange = event => {
  const demoId = event.target.value;
  const demo = chainDemos[demoId];
  state.chainDemo = demoId;
  state.useChainDemo = true;
  state.angle = demo.angle;
  state.coronal = demo.coronal ?? 0;
  state.rotation = 0;
  state.ap = 0;
  state.hyper = false;
  setChainOffsets(demo);
  state.mode = demoId === 'reference' ? 'Normal' : 'Dysfunction';
  state.compare = demoId !== 'reference';
  state.arrows = true;
  viewer?.setView(demoId === 'inward' ? 'anterior' : 'lateral');
  selectPressed('views', 'view', demoId === 'inward' ? 'anterior' : 'lateral');
  setPlaying(false);
  renderControls();
};
listenGroup('views', 'view', view => { viewer?.setView(view); selectPressed('views', 'view', view); });
el('reset-view').onclick = () => {
  const view = state.model === 'chain' ? 'lateral' : kneeView();
  viewer?.setView(view);
  selectPressed('views', 'view', state.model === 'chain' ? 'lateral' : '');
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
  prepareScenario(scenarios[state.topic].find(item => item.id === event.target.value));
  state.step = 'Dysfunction';
  renderControls();
  renderLesson();
};
el('neutral').onclick = () => {
  setPlaying(false);
  setChainOffsets();
  Object.assign(state, { angle: 0, ap: 0, rotation: 0, coronal: 0, hyper: false, mode: 'Normal', compare: false, chainDemo: 'reference', useChainDemo: false });
  renderControls();
};
el('play').onclick = () => {
  if (!state.playing) {
    if (state.direction === 'flexion' && state.angle >= motion.flexionLimit) state.angle = 0;
    if (state.direction === 'extension' && state.angle <= 0) state.angle = motion.flexionLimit;
  }
  setPlaying(!state.playing);
};
for (const [id, key] of Object.entries({
  'bone-labels': 'boneLabels', 'ligament-labels': 'ligamentLabels', attachments: 'attachments',
  arrows: 'arrows', compare: 'compare', hyper: 'hyper', 'length-colors': 'lengthColors',
})) {
  el(id).onchange = event => {
    state[key] = event.target.checked;
    if (key === 'compare' && state.compare && state.mode === 'Normal') state.mode = 'Dysfunction';
    renderControls();
  };
}
el('chain-demo').replaceChildren(...Object.entries(chainDemos).map(([id, demo]) => new Option(demo.title, id)));
el('chain-sliders').innerHTML = Object.entries(chainControls).map(([id, entry]) =>
  '<div class="slider"><label for="' + id + '">' + entry.name + ' <output id="' + id + '-readout">0</output></label>' +
  '<input id="' + id + '" type="range" min="-100" max="100" step="1" value="0"><div class="range-axis"><span>' +
  entry.negative + '</span><span>示意值</span><span>' + entry.positive + '</span></div></div>').join('');
for (const id of ['angle', 'ap', 'rotation', 'coronal', 'progress', 'bone-opacity', ...chainSliderIds]) {
  el(id).oninput = event => {
    const value = Number(event.target.value);
    if (id === 'angle' || id === 'progress') {
      const fraction = state.direction === 'flexion' ? value / 100 : 1 - value / 100;
      state.angle = id === 'angle' ? value : fraction * motion.flexionLimit;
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
el('structure-list').onclick = event => {
  const id = event.target.closest('[data-focus]')?.dataset.focus;
  if (id) selectHighlight(id);
};
el('structure-list').oninput = event => {
  const { visible, opacity } = event.target.dataset;
  if (visible) state.visible[visible] = event.target.checked;
  if (opacity) {
    state.ligamentOpacity[opacity] = Number(event.target.value) / 100;
    el('opacity-' + opacity).value = event.target.value + '%';
  }
  viewer?.refresh();
};
el('lesson-content').onchange = event => {
  const { id, value } = event.target;
  if (id === 'nkt-role') { state.role = value; renderLesson(); el(id).focus(); }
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
  if (button.id === 'use-assessment') {
    state.focus = state.topic;
    state.goal = assessments[state.topic][state.role].focus;
    chooseStep('Training');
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
window.addEventListener('storage', event => { if (event.key === storageKey) renderRecords(); });

renderStructures();
el('sources').innerHTML = sources.map(([title, url]) => '<li><a href="' + url + '">' + escapeHtml(title) + '</a></li>').join('');
updateTopic('normal');
renderControls();
renderLesson();
el('play').disabled = true;
fetch(new URL('./data/nkt-index.json', import.meta.url)).then(response => {
  if (!response.ok) throw new Error('NKT reference unavailable');
  return response.json();
}).then(data => {
  indexData = data;
  if (state.step === 'NKT') renderLesson();
}).catch(() => { /* The live reference remains linked. */ });
createViewer(el('stage'), [...el('stage').querySelectorAll('.pane')], () => state, updateReading, selectHighlight)
  .then(instance => {
    viewer = instance;
    el('viewer-status').hidden = true;
    el('play').disabled = false;
    el('model-view').querySelector('[data-model=chain]').disabled = false;
    requestAnimationFrame(advance);
  }).catch(error => {
    console.error(error);
    el('viewer-status').textContent = '3D 模型無法載入。請使用支援 WebGL 2 的瀏覽器並重新整理。';
  });
