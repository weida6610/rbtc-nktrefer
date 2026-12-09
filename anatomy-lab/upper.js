import { upperTasks, upperTissues, upperModes } from './data/upper-model.js';
import { createUpperViewer } from './upper-viewer.js';

const el = id => document.getElementById('upper-' + id);
const url = new URL(location.href);
const selected = (value, choices, fallback) => Object.hasOwn(choices, value) ? value : fallback;
const state = {
  task: selected(url.searchParams.get('task'), upperTasks, 'pushup'),
  tissue: selected(url.searchParams.get('tissue'), upperTissues, 'GH'),
  mode: selected(url.searchParams.get('mode'), upperModes, 'normal'),
  side: url.searchParams.get('side') === 'left' ? 'left' : 'right',
  phase: 0, markers: true, opacity: 0.87, reference: false, view: 'oblique',
};
let regions = [];
let entries = {};
let viewer;
let animation;
let forward = true;
let previous;
const angleCells = {};
const sideName = () => state.side === 'left' ? '左側' : '右側';

function button(label, field, key) {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = label;
  control.dataset[field] = key;
  return control;
}

function buildControls() {
  for (const [key, task] of Object.entries(upperTasks)) el('task').add(new Option(task.name, key));
  for (const [key, mode] of Object.entries(upperModes)) el('modes').append(button(mode.label, 'mode', key));
  for (const { name, entries } of regions) {
    const section = document.createElement('details');
    section.className = 'pelvis-list';
    section.open = entries.some(entry => entry.id === state.tissue);
    const title = document.createElement('summary');
    title.textContent = name;
    section.append(title, ...entries.map(({ id, name }) => button(name, 'tissue', id)));
    el('topics').append(section);
  }
  for (const [key, label] of [['shoulder', '肱骨抬舉'], ['elbow', '肘屈曲'], ['wrist', '腕部夾角']]) {
    const row = el('angles').insertRow();
    const name = document.createElement('th');
    name.scope = 'row';
    name.textContent = label;
    row.append(name);
    angleCells[key] = [row.insertCell(), row.insertCell()];
  }
}

function renderLesson() {
  const entry = entries[state.tissue];
  el('class-title').textContent = entry ? entry.name : 'nkt-refer 課堂索引';
  const blocks = [
    ['附著與接觸區', entry?.location],
    ['課堂測試肌肉', entry?.testMuscles?.join('、')],
    ['骨性關係與動作', entry?.bonesAndMotion],
    ['課堂配對', entry?.commonPairs?.join(' ')],
  ];
  el('class-data').replaceChildren();
  for (const [label, content] of blocks) {
    if (!content) continue;
    const group = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = content;
    group.append(term, detail);
    el('class-data').append(group);
  }
}

function syncControls() {
  const task = upperTasks[state.task];
  el('task').value = state.task;
  el('side-label').textContent = sideName() + ' · ' + upperModes[state.mode].label;
  el('chain-type').textContent = task.chain === 'closed' ? '閉鎖鏈｜固定雙手握點' : '開放鏈｜手與負重一起移動';
  el('description').textContent = task.description;
  el('direction').textContent = '觀察' + sideName() + upperTissues[state.tissue].direction + '。';
  el('phase').textContent = task.phases.join(' ↔ ');
  for (const [group, key] of [['topics', 'tissue'], ['sides', 'side'], ['modes', 'mode'], ['views', 'view']]) {
    for (const control of el(group).querySelectorAll('button')) {
      control.setAttribute('aria-pressed', String(control.dataset[key] === state[key]));
    }
  }
}

function renderFrame() {
  const percentage = Math.round(state.phase * 100);
  el('progress').value = percentage;
  el('progress-value').value = percentage + '%';
  if (!viewer) return;
  const { current, normal } = viewer.render(state);
  for (const [key, cells] of Object.entries(angleCells)) {
    const format = value => value.toFixed(1) + '°';
    const values = [format(current[key]), format(normal[key])];
    cells.forEach((cell, index) => {
      if (cell.textContent !== values[index]) cell.textContent = values[index];
    });
  }
}

function stop() {
  if (animation) cancelAnimationFrame(animation);
  animation = undefined;
  previous = undefined;
  el('play').textContent = '▶ 播放';
}

function step(now) {
  if (previous !== undefined) {
    state.phase += (forward ? 1 : -1) * Math.min(now - previous, 50) / 2800;
    if (state.phase >= 1 || state.phase <= 0) {
      forward = state.phase <= 0;
      state.phase = Math.max(0, Math.min(1, state.phase));
    }
    renderFrame();
  }
  previous = now;
  animation = requestAnimationFrame(step);
}

for (const [group, key] of [['topics', 'tissue'], ['sides', 'side'], ['modes', 'mode'], ['views', 'view']]) {
  el(group).addEventListener('click', event => {
    const control = event.target.closest('button');
    if (!control) return;
    state[key] = control.dataset[key];
    if (key === 'view') viewer?.setView(state.task, state.view, state.side);
    if (key === 'tissue') renderLesson();
    syncControls();
    renderFrame();
  });
}

el('task').addEventListener('change', event => {
  stop();
  state.task = event.target.value;
  state.phase = 0;
  forward = true;
  viewer?.setView(state.task, state.view, state.side);
  syncControls();
  renderFrame();
});
for (const [id, key] of [['markers', 'markers'], ['reference', 'reference']]) {
  el(id).addEventListener('change', event => {
    state[key] = event.target.checked;
    renderFrame();
  });
}
el('opacity').addEventListener('input', event => {
  state.opacity = Number(event.target.value) / 100;
  renderFrame();
});
el('progress').addEventListener('input', event => {
  stop();
  state.phase = Number(event.target.value) / 100;
  renderFrame();
});
el('play').addEventListener('click', () => {
  if (animation) {
    stop();
    return;
  }
  if (state.phase === 1) forward = false;
  if (state.phase === 0) forward = true;
  el('play').textContent = 'Ⅱ 暫停';
  animation = requestAnimationFrame(step);
});

const indexRequest = fetch(new URL('./data/upper-index.json', import.meta.url))
  .then(response => {
    if (!response.ok) throw new Error('Upper index unavailable');
    return response.json();
  });
try {
  regions = await indexRequest;
  entries = Object.fromEntries(regions.flatMap(region => region.entries.map(entry => [entry.id, entry])));
  buildControls();
  syncControls();
  renderLesson();
  viewer = await createUpperViewer(el('stage'));
  viewer.setView(state.task, state.view, state.side);
  renderFrame();
  el('status').hidden = true;
  el('play').disabled = false;
} catch (error) {
  console.error(error);
  el('status').textContent = '暫時無法載入上肢模型，請重新整理。';
}
