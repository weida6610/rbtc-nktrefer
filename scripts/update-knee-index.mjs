import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('ligament-reference.html', root), 'utf8');
const match = html.match(/<script type="application\/json" id="reference-data">([\s\S]*?)<\/script>/);
if (!match) throw new Error('找不到韌帶索引資料');
const knee = JSON.parse(match[1]).regions.find(region => region.id === 'knee');
const data = Object.fromEntries(['ACL', 'PCL', 'MCL', 'LCL'].map(id => {
  const entry = knee?.entries.find(item => item.name.startsWith(id + ' '));
  if (!entry) throw new Error('索引缺少 ' + id);
  const { name, location, testMuscles, relatedMuscles, commonPairs } = entry;
  return [id, { name, location, testMuscles, relatedMuscles, commonPairs }];
}));
writeFileSync(new URL('anatomy-lab/data/nkt-index.json', root), JSON.stringify(data, null, 2) + '\n');
