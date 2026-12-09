import { classroomFields, kneeMovements, kneeStructures } from './data/knee-tree.js';

const modes = { structure: kneeStructures, movement: kneeMovements };
const normalize = value => value.normalize('NFKC').toLocaleLowerCase('zh-TW');

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function mountKneeTree(root, onSelect) {
  const search = root.querySelector('#tree-search');
  const results = root.querySelector('#tree-branches');
  const detail = root.querySelector('#tree-detail');
  const message = root.querySelector('#tree-message');
  const tabs = [...root.querySelectorAll('[data-tree-mode]')];
  const panels = {};
  let selectedTopic;
  let mode = 'structure';
  let referenceIndex;
  let filtering = false;
  let searchOpenState = new Map();
  let selectionRun = 0;

  function renderBranch(item, path, leaves) {
    const row = element('li', 'branch-item');
    const searchable = normalize([path.join(' '), item.name, item.english, item.topic, item.tag].filter(Boolean).join(' '));
    if (item.children) {
      const drawer = element('details', 'tree-drawer');
      drawer.append(element('summary', 'tree-branch-name', item.name));
      const children = element('ul', 'branch-level');
      const childItems = item.children.map(child => renderBranch(child, [...path, item.name], leaves));
      children.append(...childItems.map(child => child.row));
      drawer.append(children);
      row.append(drawer);
      return { row, drawer, children: childItems, searchable };
    }
    const button = element('button', 'tree-leaf');
    button.type = 'button';
    button.dataset.treeItem = item.topic;
    button.setAttribute('aria-pressed', 'false');
    const text = element('span', 'tree-leaf-text');
    text.append(element('span', 'tree-leaf-name', item.name));
    if (item.english && item.english !== item.name) text.append(element('small', 'tree-leaf-alt', item.english));
    button.append(text);
    if (item.tag) button.append(element('span', 'tree-plane', item.tag));
    button.addEventListener('click', () => selectLeaf(leaves.get(item.topic)));
    row.append(button);
    const leaf = { row, button, item, path, searchable };
    leaves.set(item.topic, leaf);
    return leaf;
  }

  for (const [id, hierarchy] of Object.entries(modes)) {
    const list = element('ul', 'branch-level tree-root');
    const leaves = new Map();
    const roots = hierarchy.map(item => renderBranch(item, [], leaves));
    list.append(...roots.map(item => item.row));
    list.hidden = id !== mode;
    roots[0].drawer.open = true;
    for (const branch of roots[0].children) branch.drawer.open = true;
    results.append(list);
    panels[id] = { list, leaves, roots };
  }

  function renderDetail() {
    const leaf = panels[mode].leaves.get(selectedTopic);
    detail.replaceChildren();
    if (!leaf) {
      detail.append(element('p', 'fine', mode === 'movement' ? '展開部位，點選動作即可載入對應的 3D 姿勢。' :
        '選擇課堂條目可查看測試肌肉與配對，並在模型上高亮。'));
      return;
    }
    const { item, path } = leaf;
    const entry = referenceIndex?.[item.topic];
    const title = mode === 'structure' ? (entry?.name ?? item.name) : item.name;
    detail.append(element('p', 'tree-path', path.join(' › ')), element('h3', 'tree-detail-title', title));
    const fields = classroomFields(entry);
    if (fields.length) {
      const list = element('dl', 'tree-reference');
      for (const [label, value] of fields) {
        list.append(element('dt', '', label), element('dd', '', value));
      }
      detail.append(list);
    }
    if (item.description) detail.append(element('p', 'tree-detail-copy', '3D 觀察｜' + item.description));
    const link = element('a', 'tree-view-link', '查看 3D');
    link.href = '#viewer';
    detail.append(link);
  }

  function setTopic(topic) {
    selectionRun++;
    for (const { leaves } of Object.values(panels)) {
      leaves.get(selectedTopic)?.button.setAttribute('aria-pressed', 'false');
      leaves.get(topic)?.button.setAttribute('aria-pressed', 'true');
    }
    selectedTopic = topic;
    renderDetail();
  }

  async function selectLeaf(leaf) {
    const run = ++selectionRun;
    try { await onSelect(leaf.item.action); }
    catch {
      if (run === selectionRun) detail.append(element('p', 'tree-error', '3D 視圖載入失敗，可再點一次重試。'));
    }
  }

  function filterBranch(branch, words) {
    if (!branch.children) {
      const muscles = referenceIndex?.[branch.item.topic]?.testMuscles ?? [];
      const haystack = branch.searchable + ' ' + normalize(muscles.join(' '));
      const visible = words.every(word => haystack.includes(word));
      branch.row.hidden = !visible;
      return Number(visible);
    }
    const count = branch.children.reduce((total, child) => total + filterBranch(child, words), 0);
    branch.row.hidden = count === 0;
    if (words.length && count) branch.drawer.open = true;
    return count;
  }

  function applyFilter() {
    const words = normalize(search.value).trim().split(/\s+/u).filter(Boolean);
    if (words.length && !filtering) {
      searchOpenState = new Map([...results.querySelectorAll('details')].map(node => [node, node.open]));
    } else if (!words.length && filtering) {
      searchOpenState.forEach((open, node) => { node.open = open; });
      searchOpenState.clear();
    }
    filtering = words.length > 0;
    for (const panel of Object.values(panels)) {
      panel.count = panel.roots.reduce((total, branch) => total + filterBranch(branch, words), 0);
    }
    const current = panels[mode];
    message.textContent = filtering ? (current.count ? current.count + ' 項符合' : '沒有符合的項目') :
      current.leaves.size + (mode === 'movement' ? ' 個 3D 觀察' : ' 個課堂條目');
    const empty = current.count === 0;
    results.classList.toggle('tree-empty', empty);
  }

  function changeMode(next) {
    mode = next;
    selectionRun++;
    for (const [id, other] of Object.entries(panels)) other.list.hidden = id !== next;
    for (const button of tabs) button.setAttribute('aria-pressed', String(button.dataset.treeMode === next));
    search.placeholder = next === 'movement' ? '搜尋屈曲、外翻、腓骨…' : '搜尋韌帶或課堂測試肌肉…';
    applyFilter();
    renderDetail();
  }

  tabs.forEach(button => button.addEventListener('click', () => changeMode(button.dataset.treeMode)));
  search.addEventListener('input', applyFilter);
  for (const button of root.querySelectorAll('[data-expand-tree]')) {
    button.addEventListener('click', () => {
      for (const drawer of panels[mode].list.querySelectorAll('.tree-drawer')) {
        if (!drawer.closest('[hidden]')) drawer.open = button.dataset.expandTree === 'open';
      }
    });
  }

  root.open = matchMedia('(min-width: 1130px)').matches;
  changeMode('structure');
  return {
    setTopic,
    setIndex(data) {
      referenceIndex = data;
      applyFilter();
      renderDetail();
    },
  };
}
