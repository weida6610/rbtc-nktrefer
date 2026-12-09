const specifications = {
  ACL: { axis: 'ap', amount: 0.87, angle: 30, focus: 'anterior', direction: '脛骨相對股骨前移' },
  PCL: { axis: 'ap', amount: -0.87, angle: 70, focus: 'posterior', direction: '脛骨相對股骨後移' },
  MCL: { axis: 'coronal', amount: 0.79, angle: 28, focus: 'coronal', direction: '膝外翻與內側開口' },
  LCL: { axis: 'coronal', amount: -0.79, angle: 28, focus: 'coronal', direction: '膝內翻與外側開口' },
  patellarTendon: { axis: 'patellaLift', amount: 0.82, angle: 22, focus: 'patellar', direction: '髕骨向近端移動' },
  medialRetinaculum: { axis: 'patellaShift', amount: 0.89, angle: 16, focus: 'patellar', direction: '髕骨外移' },
  lateralRetinaculum: { axis: 'patellaShift', amount: -0.71, angle: 24, focus: 'patellar', direction: '髕骨內移' },
  anteriorTibFib: { axis: 'fibulaGlide', amount: -0.82, angle: 31, focus: 'tibiofibular', direction: '腓骨頭向後滑移' },
  posteriorTibFib: { axis: 'fibulaGlide', amount: 0.82, angle: 31, focus: 'tibiofibular', direction: '腓骨頭向前滑移' },
};

const conditions = [
  { id: 'low', label: '限制不足', en: 'Reduced restraint', response: 1, comparison: '活動幅度較大' },
  { id: 'high', label: '限制過度', en: 'Increased restraint', response: 0.16, comparison: '活動幅度較小' },
];

export const restraintScenarios = Object.fromEntries(Object.entries(specifications).map(([topic, spec]) => [
  topic,
  conditions.map(condition => ({
    id: topic + '-restraint-' + condition.id,
    title: condition.label + ' · ' + spec.direction,
    en: condition.en,
    angle: spec.angle,
    focus: spec.focus,
    description: '在同一屈曲角度與觀察方向下，相較於 Normal 參照，' + spec.direction + '的' + condition.comparison + '。',
    restraint: { ...spec, label: condition.label, response: condition.response },
  })),
]));

export function restraintOffset(restraint, mode) {
  if (!restraint) return 0;
  // Model responses to one common directional challenge, in relative teaching units.
  const reference = 0.45;
  const response = mode === 'Normal' ? reference : mode === 'Correction' ?
    reference + (restraint.response - reference) * 0.25 : restraint.response;
  return restraint.amount * response;
}
