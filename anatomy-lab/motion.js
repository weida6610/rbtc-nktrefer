import { branches, cases, localMotions, regions, sources, wristIndex, wristReview } from './data/motion-catalog.js';
import { lessons, modes, taskSetup } from './data/motion-cases.js';
import { createMotionEngine } from './motion-engine.js';
import { bindLigamentSearch } from './motion-search.js';

const el = id => document.getElementById('motion-' + id);
const requested = new URL(location.href);
const legacyHip = requested.searchParams.get('hip');
const requestedRegion = legacyHip ? 'hip' : requested.searchParams.get('region');
const region = Object.hasOwn(regions, requestedRegion) ? requestedRegion : 'knee';
const section = regions[region];
const leafIds = list => list.flatMap(item => typeof item === 'string' ? item : leafIds(item[1]));
const identifiers = leafIds(branches[region]);
const preselected = requested.searchParams.get('topic') ?? requested.searchParams.get('tissue') ?? legacyHip;
const topic = identifiers.includes(preselected) ? preselected : section.default;
const requestedTask = requested.searchParams.get('task');
const panel = requested.searchParams.get('panel') === 'functional' || section.tasks.includes(requestedTask) ? 'functional' : 'local';
const requestedMode = requested.searchParams.get('mode');
const exaggerationSlider = el('exaggeration');
const requestedExaggeration = requested.searchParams.get('exaggeration');
if (/^\d{1,3}$/.test(requestedExaggeration ?? '')) exaggerationSlider.value = requestedExaggeration;
const state = {
  region, panel, topic, side: requested.searchParams.get('side') === 'left' ? 'left' : 'right',
  mode: Object.hasOwn(modes, requestedMode) ? requestedMode : 'normal',
  paired: requested.searchParams.get('compare') === '1',
  pathLengths: requested.searchParams.get('length') === '1',
  exaggeration: exaggerationSlider.valueAsNumber / 100,
  phase: 0, opacity: 0.84, markers: true, reference: false,
  view: 'oblique', local: 0, functional: section.tasks.includes(requestedTask) ? requestedTask : section.tasks[0],
};

if (state.paired && state.mode === 'normal') state.mode = 'low';

const engines = {};
let index = {};
let activeEngine;
let animation;
let lastTime;
let direction = 1;
let serial = 0;
let previousMetrics = '';

const motion = () => state.panel === 'local' ? localMotions[state.topic][state.local] : state.functional;
const sideName = () => state.side === 'left' ? '左側' : '右側';
const linkedRegions = { knee: '', hip: '?region=hip', upper: '?region=upper', ankle: '?region=ankle', spine: '?region=spine' };

function pickButton(label, key, value) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.dataset[key] = value;
  return button;
}

function fields(element, rows) {
  const children = rows.flatMap(([label, value]) => {
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    return [term, detail];
  });
  element.replaceChildren(...children);
}

function setMetrics(rows) {
  const key = JSON.stringify(rows);
  if (key === previousMetrics) return;
  previousMetrics = key;
  fields(el('metrics'), rows);
}

function tree(items) {
  return items.map(item => {
    if (typeof item === 'string') return pickButton(index[item].name, 'topic', item);
    const [label, children] = item;
    const branch = document.createElement('details');
    branch.className = 'pelvis-list';
    branch.open = leafIds(children).includes(state.topic);
    const summary = document.createElement('summary');
    summary.textContent = label;
    branch.append(summary, ...tree(children));
    return branch;
  });
}

function sourceLink(label, url) {
  const link = document.createElement('a');
  link.href = url;
  link.textContent = label;
  return link;
}

function build() {
  for (const [id, config] of Object.entries(regions)) {
    const link = sourceLink(config.label, './' + linkedRegions[id]);
    if (region === id) link.setAttribute('aria-current', 'page');
    el('regions').append(link);
  }
  bindLigamentSearch(el('search'), index, () => state.side);
  el('title').textContent = section.title;
  document.title = section.title + '｜RBTC Dynamic Anatomy Lab';
  el('topics').replaceChildren(...tree(branches[region]));
  el('modes').replaceChildren(...Object.entries(modes).map(([id, title]) => pickButton(title, 'mode', id)));
  for (const [label, url] of sources[region]) {
    const item = document.createElement('li');
    item.append(sourceLink(label, url));
    el('sources').append(item);
  }
}

function syncChoices() {
  const list = state.panel === 'local' ? localMotions[state.topic].map((demo, i) => new Option(demo.label, i))
    : section.tasks.map(task => new Option(cases[task].name, task));
  el('demo').replaceChildren(...list);
  el('demo').value = String(state[state.panel]);
}

function sync() {
  const anatomical = state.panel === 'local';
  const entry = index[state.topic];
  const supplement = state.topic in wristIndex;
  const lesson = lessons[state.topic];
  el('structure').textContent = entry.name;
  el('side-label').textContent = sideName() + (anatomical ? '' : ' · ' + modes[state.mode]);
  el('modes').hidden = anatomical;
  el('chain').hidden = anatomical;
  el('exaggeration-label').hidden = anatomical;
  exaggerationSlider.disabled = anatomical || state.mode === 'normal';
  el('exaggeration-label').title = exaggerationSlider.disabled ? '切換到限制不足或限制過度後即可調整' : '';
  updateExaggerationReadout();
  const paired = !anatomical && state.paired;
  el('paired-label').hidden = anatomical;
  el('paired').checked = state.paired;
  el('path-lengths').checked = state.pathLengths;
  el('length-legend').hidden = !state.pathLengths;
  el('length-basis').textContent = (anatomical ? '基準為模型中立位。' : '兩個模型皆以該動作的正常起始位為基準。') +
    ' 色彩套用於主要代表束，顯示模型的幾何長度變化。';
  el('stage-wrap').dataset.paired = String(paired);
  el('normal-caption').classList.toggle('sr-only', !paired);
  el('normal-caption').textContent = paired ? '正常' : '';
  el('active-caption').textContent = sideName() + ' · ' + modes[state.mode];
  el('metric-order').hidden = !paired;
  el('modes').querySelector('[data-mode=normal]').hidden = paired;
  el('reference-label').hidden = anatomical || region !== 'upper';
  el('demo-title').textContent = anatomical ? '動作觀察' : '雙側動作觀察';
  el('details-title').textContent = supplement ? '腕部解剖補充' : 'nkt-refer 原文';
  el('content-link').href = supplement ? wristReview : 'https://nkt-refer.rbtctw.com/ligament-reference.html';
  el('content-link').textContent = supplement ? '腕韌帶解剖文獻' : '韌帶索引原頁';
  fields(el('source'), [['附著位置', entry.location], ['骨骼與動作', entry.bonesAndMotion]]);
  el('focus').textContent = lesson.focus;
  el('cue').textContent = lesson.cue;
  el('training').textContent = lesson.strategy;

  if (anatomical) {
    el('description').textContent = motion().detail;
    el('response').textContent = '角度與位移為示範設定。代表束路徑長度只描述模型幾何，無法推算韌帶張力。';
  } else {
    const exercise = cases[state.functional];
    el('chain').textContent = exercise.chain === 'open' ? '開放鏈｜手與負重一起移動'
      : state.functional === 'calfRaise' ? '雙側閉鎖鏈｜兩側前足接觸固定'
      : region === 'upper' ? '雙側閉鎖鏈｜雙手握點固定' : '雙側閉鎖鏈｜雙足固定';
    el('description').textContent = exercise.description;
    const observation = exercise.chain === 'open' ? lesson.openObserved ?? lesson.observed : lesson.observed;
    el('response').textContent = (state.mode === 'normal' ? '正常參照。' : sideName() + ' · ' + modes[state.mode] + '。') +
      observation + ' 異常幅度已放大以便觀察。單憑動作無法判定韌帶狀態。';
  }

  el('views').querySelector('[data-view=posterolateral]').hidden = state.panel !== 'functional' || region === 'upper';
  for (const [group, key] of [['topics', 'topic'], ['panels', 'panel'], ['views', 'view'], ['sides', 'side'], ['modes', 'mode']]) {
    for (const button of el(group).querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset[key] === state[key]));
    }
  }
  const url = new URL(location.href);
  for (const key of ['hip', 'tissue']) url.searchParams.delete(key);
  url.searchParams.set('region', state.region);
  url.searchParams.set('topic', state.topic);
  url.searchParams.set('side', state.side);
  if (anatomical) {
    url.searchParams.delete('panel');
    url.searchParams.delete('task');
  } else {
    url.searchParams.set('panel', 'functional');
    url.searchParams.set('task', state.functional);
  }
  if (state.mode === 'normal') url.searchParams.delete('mode');
  else url.searchParams.set('mode', state.mode);
  for (const [parameter, enabled] of [['compare', paired], ['length', state.pathLengths]]) {
    if (enabled) url.searchParams.set(parameter, '1');
    else url.searchParams.delete(parameter);
  }
  if (!anatomical && state.exaggeration !== 1) url.searchParams.set('exaggeration', exaggerationSlider.value);
  else url.searchParams.delete('exaggeration');
  history.replaceState(null, '', url);
}

function updateExaggerationReadout() {
  const value = exaggerationSlider.value + '%';
  el('exaggeration-value').value = value;
  const hint = { 0: '與正常相同', 100: '預設幅度' }[exaggerationSlider.value];
  exaggerationSlider.setAttribute('aria-valuetext', hint ? value + '（' + hint + '）' : value);
}

function frame() {
  const percent = Math.round(state.phase * 100);
  el('progress').value = percent;
  el('progress-value').value = percent + '%';
  if (activeEngine) activeEngine.render(state, motion());
}

function stop() {
  if (animation) cancelAnimationFrame(animation);
  animation = undefined;
  lastTime = undefined;
  el('play').textContent = '▶ 播放';
  el('play').setAttribute('aria-pressed', 'false');
}

function tick(time) {
  if (lastTime !== undefined) {
    const next = state.phase + direction * Math.min(55, time - lastTime) / 2500;
    state.phase = Math.max(0, Math.min(1, next));
    frame();
    if (direction < 0 && state.phase === 0) {
      stop();
      return;
    }
    if (state.phase === 1) direction = -1;
  }
  lastTime = time;
  animation = requestAnimationFrame(tick);
}

function play() {
  if (!activeEngine) return;
  if (state.phase === 0) direction = 1;
  if (state.phase === 1) direction = -1;
  el('play').textContent = 'Ⅱ 暫停';
  el('play').setAttribute('aria-pressed', 'true');
  animation = requestAnimationFrame(tick);
}

function viewForMotion() {
  if (state.panel === 'functional') return taskSetup(state.functional).view ?? 'oblique';
  if (region === 'hip') return branches.hip[1][1].includes(state.topic) ? 'posterior' : 'anterior';
  return motion().view ?? 'oblique';
}

async function showPanel() {
  const target = state.panel;
  const revision = ++serial;
  const stage = el(target + '-stage');
  const report = rows => { if (state.panel === target) setMetrics(rows); };
  for (const side of ['local', 'functional']) el(side + '-stage').hidden = target !== side;
  activeEngine = undefined;
  el('status').textContent = '載入 3D 模型…';
  el('status').hidden = false;
  el('play').disabled = true;
  setMetrics([]);
  try {
    engines[target] ??= createMotionEngine(stage, [...el(target + '-panes').children], region, target, report);
    const viewer = await engines[target];
    if (serial !== revision) return;
    activeEngine = viewer;
    frame();
    activeEngine.view(state.view, state, motion());
    el('status').hidden = true;
    el('play').disabled = false;
  } catch (error) {
    if (serial !== revision) return;
    console.error(error);
    el('status').textContent = '模型載入失敗，請重新整理此頁。';
  }
}

function bindGroup(group, field, listen) {
  el(group).addEventListener('click', event => {
    const value = event.target.closest('button')?.dataset[field];
    if (value && value !== state[field]) listen(value);
  });
}

bindGroup('topics', 'topic', next => {
  state.topic = next;
  state.local = 0;
  if (state.panel === 'local') {
    stop();
    state.phase = 0;
    state.view = viewForMotion();
    syncChoices();
    frame();
    activeEngine?.view(state.view, state, motion());
  } else {
    frame();
  }
  sync();
});

bindGroup('panels', 'panel', next => {
  stop();
  state.panel = next;
  state.phase = 0;
  state.view = viewForMotion();
  syncChoices();
  sync();
  showPanel();
});
bindGroup('sides', 'side', next => {
  state.side = next;
  sync();
  frame();
  activeEngine?.view(state.view, state, motion());
});
bindGroup('views', 'view', next => {
  state.view = next;
  sync();
  activeEngine?.view(next, state, motion());
});
bindGroup('modes', 'mode', next => {
  state.mode = next;
  sync();
  frame();
});

el('paired').addEventListener('change', event => {
  state.paired = event.target.checked;
  if (state.paired && state.mode === 'normal') state.mode = 'low';
  sync();
  frame();
});
el('path-lengths').addEventListener('change', event => {
  state.pathLengths = event.target.checked;
  sync();
  frame();
});

el('demo').addEventListener('change', event => {
  stop();
  state[state.panel] = state.panel === 'local' ? Number(event.target.value) : event.target.value;
  state.phase = 0;
  state.view = viewForMotion();
  sync();
  frame();
  activeEngine?.view(state.view, state, motion());
  play();
});
el('play').addEventListener('click', () => animation ? stop() : play());
el('progress').addEventListener('input', event => {
  stop();
  state.phase = Number(event.target.value) / 100;
  frame();
});
exaggerationSlider.addEventListener('input', () => {
  state.exaggeration = exaggerationSlider.valueAsNumber / 100;
  updateExaggerationReadout();
  frame();
});
exaggerationSlider.addEventListener('change', sync);
el('opacity').addEventListener('input', event => {
  state.opacity = Number(event.target.value) / 100;
  frame();
});
for (const [control, field] of [['markers', 'markers'], ['reference', 'reference']]) {
  el(control).addEventListener('change', event => {
    state[field] = event.target.checked;
    frame();
  });
}

try {
  const response = await fetch(new URL('./data/motion-index.json', import.meta.url));
  if (!response.ok) throw new Error('Unable to load the movement index');
  index = { ...await response.json(), ...wristIndex };
  build();
  state.view = viewForMotion();
  syncChoices();
  sync();
  await showPanel();
} catch (error) {
  console.error(error);
  el('status').textContent = '課堂索引載入失敗，請重新整理此頁。';
}
