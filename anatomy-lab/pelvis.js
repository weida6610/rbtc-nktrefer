import { classroomFields } from './data/knee-tree.js';
import { pelvisMotions, pelvisPose, pelvisSources } from './data/pelvis-model.js';
import { createPelvisViewer } from './pelvis-viewer.js';

const el = id => document.getElementById(id);
const entries = new Map();
let viewer;
const requestedTopic = new URLSearchParams(location.search).get('topic');
let selected = Object.hasOwn(pelvisMotions, requestedTopic) ? requestedTopic : 'inguinal';
let side = 'right';
let view = 'anterior';
let demo = pelvisMotions[selected][0];
let progress = 0;
let playing = false;
let previousTime = 0;
let playFrame;
let referenceLength = 0;

function showFields(target, rows) {
  const items = rows.flatMap(([name, value]) => {
    const title = document.createElement('dt');
    const content = document.createElement('dd');
    title.textContent = name;
    content.textContent = value;
    return [title, content];
  });
  target.replaceChildren(...items);
}

function updateSide() {
  el('pelvis-side-label').textContent = side === 'left' ? '左側 · 鏡像' : '右側';
  for (const button of el('pelvis-sides').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.side === side));
  }
}

function setView(next) {
  view = next;
  viewer?.setView(view);
  for (const button of el('pelvis-views').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
}

function setPlaying(value) {
  playing = value;
  previousTime = 0;
  cancelAnimationFrame(playFrame);
  el('pelvis-play').textContent = playing ? 'Ⅱ 暫停' : '▶ 播放';
  el('pelvis-play').setAttribute('aria-pressed', String(playing));
  if (playing) playFrame = requestAnimationFrame(advance);
}

const angleLabels = {
  flexion: ['髖屈伸', '屈曲', '伸展'],
  abduction: ['髖外展', '外展', '內收'],
  external: ['髖旋轉', '外旋', '內旋'],
  nutation: ['薦骨微動', '點頭', '反點頭'],
  lumbarBend: ['腰薦側彎', '朝對側', '朝觀察側'],
  lumbarTurn: ['腰薦旋轉', '朝對側', '朝觀察側'],
};

function renderPose() {
  const frame = pelvisPose(demo, progress);
  const length = viewer?.apply(frame);
  const percent = Math.round(progress * 100);
  el('pelvis-progress').value = percent;
  el('pelvis-progress-value').value = percent + '%';
  const rows = Object.entries(angleLabels).filter(([key]) => key in demo.start || key in demo.end)
    .map(([key, [name, positive, negative]]) => [
      name, (frame[key] < 0 ? negative : positive) + ' ' + Math.abs(frame[key]).toFixed(1) + '°',
    ]);
  if ('pubicShear' in demo.end) rows.push(['恥骨聯合', '剪移示意進度 ' + percent + '%']);
  else if (length != null && referenceLength > 0) rows.push(['代表束幾何長度比', (length / referenceLength).toFixed(3)]);
  showFields(el('pelvis-readout'), rows);
}

function advance(time) {
  if (!playing) return;
  if (previousTime) progress = Math.min(1, progress + Math.min(80, time - previousTime) / 3500);
  previousTime = time;
  renderPose();
  if (progress === 1) setPlaying(false);
  else playFrame = requestAnimationFrame(advance);
}

function refreshLayers() {
  if (!viewer) return;
  viewer.setLayers(selected, side, Number(el('pelvis-opacity').value) / 100, el('pelvis-markers').checked);
  referenceLength = viewer.apply(pelvisPose(demo, 0));
  renderPose();
}

function selectDemo(index) {
  demo = pelvisMotions[selected][index];
  el('pelvis-description').textContent = demo.detail;
  setPlaying(false);
  progress = 0;
  refreshLayers();
}

function selectTopic(id) {
  const entry = entries.get(id);
  selected = id;
  const posterior = entry.region === 'posterior-hip';
  el('pelvis-heading').textContent = entry.name;
  const link = el('pelvis-stance-link');
  const hip = id === 'iliofemoral' || id === 'pubofemoral';
  link.href = './?task=squat' + (hip ? '&hip=' + id : '') + '#viewer';
  link.textContent = hip ? '在雙腳動作中觀察此韌帶 ↗' : '在雙腳動作中看全下肢 ↗';
  el('pelvis-opacity').value = posterior ? 62 : 86;
  for (const button of el('pelvis-topics').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.topic === id));
  }
  showFields(el('pelvis-class-data'), classroomFields(entry));
  el('pelvis-demo').replaceChildren(...pelvisMotions[id].map((item, index) => new Option(item.label, index)));
  selectDemo(0);
  setView(posterior ? 'posterior' : 'anterior');
}

el('pelvis-sides').onclick = event => {
  const next = event.target.closest('button')?.dataset.side;
  if (!next || next === side) return;
  side = next;
  updateSide();
  refreshLayers();
  setView(view);
};
el('pelvis-views').onclick = event => {
  const next = event.target.closest('button')?.dataset.view;
  if (next) setView(next);
};
el('pelvis-demo').onchange = event => selectDemo(Number(event.target.value));
el('pelvis-opacity').oninput = el('pelvis-markers').onchange = refreshLayers;
el('pelvis-progress').oninput = event => {
  setPlaying(false);
  progress = Number(event.target.value) / 100;
  renderPose();
};
el('pelvis-play').onclick = () => {
  if (progress === 1) progress = 0;
  setPlaying(!playing);
};
el('pelvis-sources').replaceChildren(...pelvisSources.map(([label, url]) => {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = url;
  link.textContent = label;
  item.append(link);
  return item;
}));

async function loadIndex() {
  const response = await fetch(new URL('./data/pelvis-index.json', import.meta.url));
  if (!response.ok) throw new Error('Unable to load the pelvic index');
  const groups = await response.json();
  for (const group of groups) {
    const list = document.createElement('details');
    list.className = 'pelvis-list';
    list.open = true;
    const summary = document.createElement('summary');
    summary.textContent = group.name;
    list.append(summary);
    for (const entry of group.entries) {
      entries.set(entry.id, { ...entry, region: group.id });
      const item = document.createElement('button');
      item.type = 'button';
      item.dataset.topic = entry.id;
      item.textContent = entry.name.split('（')[0];
      item.onclick = () => selectTopic(entry.id);
      list.append(item);
    }
    el('pelvis-topics').append(list);
  }
  selectTopic(selected);
}

try {
  const [, model] = await Promise.all([loadIndex(), createPelvisViewer(el('pelvis-stage'))]);
  viewer = model;
  refreshLayers();
  setView(view);
  el('pelvis-status').hidden = true;
  el('pelvis-play').disabled = false;
} catch (error) {
  console.error(error);
  el('pelvis-status').textContent = '骨盆模型或課堂資料載入失敗。請重新整理。';
}
