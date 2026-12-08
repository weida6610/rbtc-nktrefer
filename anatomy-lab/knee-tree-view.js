import { kneeMovements, kneeStructures } from './data/knee-tree.js';

const modes = { movement: kneeMovements, structure: kneeStructures };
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
  const selected = {};
  let mode = 'movement';
  let filtering = false;
  let searchOpenState = new Map();
  let selectionRun = 0;

  function renderBranch(item, path, leaves) {
    const row = element('li', 'branch-item');
    const searchable = normalize([path.join(' '), item.name, item.english, item.id, item.tag].filter(Boolean).join(' '));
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
    button.dataset.treeItem = item.id;
    if (item.action) button.dataset.modeled = 'true';
    button.setAttribute('aria-pressed', 'false');
    const text = element('span', 'tree-leaf-text');
    text.append(element('span', 'tree-leaf-name', item.name));
    if (item.english && item.english !== item.name) text.append(element('small', 'tree-leaf-alt', item.english));
    button.append(text);
    if (item.tag) button.append(element('span', 'tree-plane', item.tag));
    if (!item.action) button.append(element('span', 'tree-pending', '待補'));
    button.addEventListener('click', () => selectLeaf(leaves.get(item.id)));
    row.append(button);
    const leaf = { row, button, item, path, searchable };
    leaves.set(item.id, leaf);
    return leaf;
  }

  for (const [id, hierarchy] of Object.entries(modes)) {
    const list = element('ul', 'branch-level tree-root');
    const leaves = new Map();
    const roots = hierarchy.map(item => renderBranch(item, [], leaves));
    list.append(...roots.map(item => item.row));
    list.hidden = id !== mode;
    roots[0].drawer.open = true;
    if (id === 'movement') roots[0].children[0].drawer.open = true;
    results.append(list);
    panels[id] = { list, leaves, roots };
  }

  function renderDetail(leaf) {
    detail.replaceChildren();
    if (!leaf) {
      detail.append(element('p', 'fine', mode === 'movement' ? '展開部位，點選動作即可載入對應的 3D 姿勢。' :
        '選擇構造可查看解剖說明。已有 3D 圖層的構造也會在模型上高亮。'));
      return;
    }
    const { item, path } = leaf;
    detail.append(element('p', 'tree-path', path.join(' › ')), element('h3', 'tree-detail-title', item.name));
    if (!item.action) detail.append(element('p', 'tree-pending-detail', '尚未建模'));
    detail.append(element('p', 'tree-detail-copy', item.description));
    if (item.action) {
      const link = element('a', 'tree-view-link', '查看 3D');
      link.href = '#viewer';
      detail.append(link);
    }
  }

  async function selectLeaf(leaf) {
    const previous = selected[mode];
    previous?.button.setAttribute('aria-pressed', 'false');
    selected[mode] = leaf;
    leaf.button.setAttribute('aria-pressed', 'true');
    renderDetail(leaf);
    const run = ++selectionRun;
    if (leaf.item.action) {
      try { await onSelect(leaf.item.action); }
      catch {
        if (run === selectionRun) detail.append(element('p', 'tree-pending-detail', '3D 視圖載入失敗，可再點一次重試。'));
      }
    }
  }

  function filterBranch(branch, words) {
    if (!branch.children) {
      const visible = words.every(word => branch.searchable.includes(word));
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
    const modeledCount = [...current.leaves.values()].filter(leaf => leaf.item.action).length;
    message.textContent = filtering ? (current.count ? current.count + ' 項符合' : '沒有符合的項目') :
      (mode === 'movement' ? modeledCount + ' 個可操作動作' : modeledCount + ' 個 3D 圖層');
    const empty = current.count === 0;
    results.classList.toggle('tree-empty', empty);
  }

  function changeMode(next) {
    mode = next;
    selectionRun++;
    for (const [id, other] of Object.entries(panels)) other.list.hidden = id !== next;
    for (const button of tabs) button.setAttribute('aria-pressed', String(button.dataset.treeMode === next));
    search.placeholder = next === 'movement' ? '搜尋屈曲、外翻、腓骨…' : '搜尋 ACL、髕骨、關節囊…';
    applyFilter();
    renderDetail(selected[mode]);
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
  changeMode('movement');
}
