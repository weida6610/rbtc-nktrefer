import { branches, regions } from './data/motion-catalog.js';
import { structures } from './data/kinematics.js';

const englishNames = {
  ACL: 'Anterior Cruciate Ligament', PCL: 'Posterior Cruciate Ligament',
  MCL: 'Medial Collateral Ligament', LCL: 'Lateral Collateral Ligament',
  ATFL: 'Anterior Talofibular Ligament', CFL: 'Calcaneofibular Ligament', PTFL: 'Posterior Talofibular Ligament',
  TFCC: 'Triangular Fibrocartilage Complex',
};

const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');

export function searchIndex(index) {
  function walk(region, items, path) {
    return items.flatMap(item => {
      if (typeof item !== 'string') {
        return walk(region, item[1], [...path, item[0]]);
      }
      const name = index[item].name;
      const english = englishNames[item] ?? structures[item]?.en;
      const keys = [name, item, english].filter(Boolean).map(normalize);
      return [{ region, topic: item, name, path: path.join(' › '), keys }];
    });
  }
  return Object.entries(branches).flatMap(([region, items]) => walk(region, items, [regions[region].label]));
}

export function findLigaments(entries, query) {
  const term = normalize(query);
  if (!term) return [];
  return entries.flatMap(entry => {
    if (entry.keys.includes(term)) return [{ ...entry, rank: 0 }];
    if (entry.keys.some(key => key.startsWith(term))) return [{ ...entry, rank: 1 }];
    if (entry.keys.some(key => key.includes(term))) return [{ ...entry, rank: 2 }];
    return [];
  }).sort((a, b) => a.rank - b.rank);
}

export function bindLigamentSearch(form, index, side) {
  const input = form.querySelector('input');
  const output = form.querySelector('ul');
  const status = form.querySelector('[role=status]');
  const entries = searchIndex(index);

  function close() {
    output.hidden = true;
    status.textContent = '';
  }

  function show() {
    if (!input.value.trim()) {
      close();
      return;
    }
    const matches = findLigaments(entries, input.value);
    const items = matches.map(match => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      const parameters = new URLSearchParams({ region: match.region, topic: match.topic });
      if (side() === 'left') parameters.set('side', 'left');
      link.href = './?' + parameters;
      const category = document.createElement('small');
      category.textContent = match.path;
      const name = document.createElement('span');
      name.textContent = match.name;
      link.append(name, category);
      item.append(link);
      return item;
    });
    if (!matches.length) {
      const item = document.createElement('li');
      item.className = 'motion-search-empty';
      item.textContent = '找不到符合的韌帶';
      items.push(item);
    }
    output.replaceChildren(...items);
    output.hidden = false;
    status.textContent = matches.length ? '找到 ' + matches.length + ' 個項目' : '找不到符合的韌帶';
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    show();
    output.querySelector('a')?.click();
  });
  input.addEventListener('input', show);
  input.addEventListener('focus', show);
  input.addEventListener('click', show);
  form.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !output.hidden) {
      event.preventDefault();
      input.focus();
      close();
    } else if (event.key === 'ArrowDown' && event.target === input) {
      if (output.hidden) show();
      const first = output.querySelector('a');
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  function closeOutside(event) {
    if (!form.contains(event.target)) close();
  }
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('pointerdown', closeOutside);
  input.disabled = false;
}
