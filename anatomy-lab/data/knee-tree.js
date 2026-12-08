import { scenarios, structures } from './kinematics.js';

// Only the nine entries in the knee section of nkt-refer are classroom topics.
export const kneeGroups = [
  { name: '脛股關節', children: [
    { name: '十字韌帶', ids: ['ACL', 'PCL'] },
    { name: '副韌帶', ids: ['MCL', 'LCL'] },
  ] },
  { name: '髕股關節與伸膝裝置', ids: ['patellarTendon', 'medialRetinaculum', 'lateralRetinaculum'] },
  { name: '近端脛腓關節', ids: ['anteriorTibFib', 'posteriorTibFib'] },
];

export const classroomTopics = kneeGroups.flatMap(group => group.ids ?? group.children.flatMap(branch => branch.ids));

const demos = {
  ACL: { title: 'ACL · 脛骨前移', plane: '矢狀', scenario: 'ACL-01' },
  PCL: { title: 'PCL · 脛骨後移', plane: '矢狀', scenario: 'PCL-01' },
  MCL: { title: 'MCL · 膝外翻', plane: '冠狀', scenario: 'MCL-01' },
  LCL: { title: 'LCL · 膝內翻', plane: '冠狀', scenario: 'LCL-01' },
  patellarTendon: { title: '髕腱 · 屈伸時的走向', plane: '矢狀', angle: 38, direction: 'flexion' },
  medialRetinaculum: { title: '內側支持帶 · 髕骨外移', plane: '冠狀', scenario: 'MPR-01' },
  lateralRetinaculum: { title: '外側支持帶 · 髕骨內移', plane: '冠狀', scenario: 'LPR-02' },
  anteriorTibFib: { title: '前側脛腓 · 腓骨頭後滑', plane: '微動', scenario: 'PTF-A1' },
  posteriorTibFib: { title: '後側脛腓 · 腓骨頭前滑', plane: '微動', scenario: 'PTF-P1' },
};

function buildTree(groups, leaf) {
  return groups.map(({ name, ids, children }) => ({
    name, children: ids ? ids.map(leaf) : buildTree(children, leaf),
  }));
}

export const kneeStructures = buildTree(kneeGroups, topic => ({
  topic, name: structures[topic].name, english: structures[topic].en,
  action: { type: 'structure', topic },
}));

export const kneeMovements = buildTree(kneeGroups, topic => {
  const { title, plane, scenario, angle, direction } = demos[topic];
  const example = scenarios[topic].find(item => item.id === scenario);
  return {
    topic, name: title, tag: plane, english: structures[topic].en,
    description: example?.description ?? '播放膝屈伸，觀察髕骨和脛骨改變位置時髕腱的走向。',
    action: { type: 'movement', topic, scenario, angle, direction },
  };
});

export function classroomFields(entry) {
  if (!entry) return [];
  const rows = [
    ['附著位置', entry.location],
    ['課堂測試肌肉', entry.testMuscles.join('／')],
    ['骨骼與動作', entry.bonesAndMotion],
    ['常見配對', entry.commonPairs?.join('／')],
  ];
  return rows.filter(([, value]) => value);
}
