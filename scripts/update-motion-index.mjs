import { readFileSync, writeFileSync } from 'node:fs';
import knee from '../anatomy-lab/data/nkt-index.json' with { type: 'json' };
import hips from '../anatomy-lab/data/pelvis-index.json' with { type: 'json' };
import arms from '../anatomy-lab/data/upper-index.json' with { type: 'json' };

const source = new URL('../ligament-reference.html', import.meta.url);
const block = readFileSync(source, 'utf8').match(/<script type="application\/json" id="reference-data">([\s\S]*?)<\/script>/);
if (!block) throw new Error('找不到 nkt-refer 索引資料');
const identifiers = Object.fromEntries([
  ...Object.entries(knee).map(([id, entry]) => [entry.name, id]),
  ...[...hips, ...arms].flatMap(group => group.entries.map(entry => [entry.name, entry.id])),
  ['ATFL 前距腓韌帶', 'ATFL'], ['PTFL 後距腓韌帶', 'PTFL'], ['CFL 跟腓韌帶', 'CFL'],
  ['Deltoid 三角韌帶', 'deltoid'], ['伸肌支持帶', 'extensor'], ['屈肌支持帶', 'flexor'],
  ['棘上韌帶', 'supraspinous'], ['棘間韌帶', 'interspinous'], ['橫突間韌帶', 'intertransverse'],
]);
const anatomyOnly = text => text
  .replace(/，NKT 可觀察[^。]+。/g, '。')
  .match(/[^。]+。?/g)
  .filter(sentence => !/NKT|測試區|重現症狀/.test(sentence)).join('');
const index = {};
for (const group of JSON.parse(block[1]).regions) {
  for (const { name, location, bonesAndMotion } of group.entries) {
    const id = identifiers[name];
    if (!id) throw new Error('動態模組未對應索引條目 ' + name);
    index[id] = { name, location: anatomyOnly(location), bonesAndMotion: anatomyOnly(bonesAndMotion) };
  }
}
writeFileSync(new URL('../anatomy-lab/data/motion-index.json', import.meta.url), JSON.stringify(index, null, 2) + '\n');
