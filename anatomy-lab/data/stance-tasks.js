export const stanceTasks = {
  free: { title: '屈伸', view: 'anterior' },
  ankleSquat: { view: 'oblique', maxFlexion: 76, ankleAtBottom: 34, pelvisAtBottom: 12 },
  calfRaise: { view: 'lateral', maxFlexion: 4, ankleAtBottom: 0, pelvisAtBottom: 0 },
  spineHinge: { view: 'lateral', maxFlexion: 28, ankleAtBottom: 8, pelvisAtBottom: 36 },
  sideBend: { view: 'posterior', maxFlexion: 4, ankleAtBottom: 1, pelvisAtBottom: 0 },
  squat: {
    title: '深蹲', view: 'oblique', maxFlexion: 90, ankleAtBottom: 31, pelvisAtBottom: 12,
    description: '觀察下蹲與起身時，髖、膝、踝如何一起改變角度。可從前側看膝內移，從側面看小腿前傾。',
  },
  hinge: {
    title: '硬舉髖鉸鏈', view: 'posterolateral', maxFlexion: 28, ankleAtBottom: 7, pelvisAtBottom: 46,
    description: '以羅馬尼亞硬舉的髖鉸鏈為示意。下放時髖往後、骨盆前傾，膝踝角度變化較小。',
  },
};

export function stanceTask(state) {
  return state.bilateral ? stanceTasks[state.stanceTask] : undefined;
}

export function stanceDepth(state, task) {
  return Math.max(0, Math.min(1, state.angle / task.maxFlexion));
}

export function stanceDeviationWeight(state) {
  const task = stanceTask(state);
  if (!task?.maxFlexion || !state.useChainDemo) return 1;
  const phase = Math.min(1, stanceDepth(state, task) / 0.6);
  return phase ** 2 * (3 - 2 * phase);
}
