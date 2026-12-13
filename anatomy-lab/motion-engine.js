import { lengthRows } from './motion-length.js';
import { smoothstep, structures, ligaments } from './data/kinematics.js';
import { chainStructures } from './data/lower-chain.js';
import { stanceAdjustment, taskSetup } from './data/motion-cases.js';
import { pelvisPose } from './data/pelvis-model.js';
import { createViewer } from './viewer.js';
import { createPelvisViewer } from './pelvis-viewer.js';
import { createUpperViewer } from './upper-viewer.js';
import { createRegionalViewer } from './regional-viewer.js';

const degrees = value => value.toFixed(1) + '°';
const signed = value => (value > 0 ? '+' : '') + value.toFixed(1);
const angleNames = {
  flexion: '髖屈伸', abduction: '髖外展', external: '髖外旋', nutation: '薦骨點頭',
  lumbarBend: '腰薦側彎', lumbarTurn: '腰薦旋轉', pitch: '踝背屈', hindfoot: '距下內翻', turn: '足部轉向',
  flex: '腰椎前彎', bend: '腰椎側彎', twist: '腰椎轉向', elevation: '肱骨抬舉', elbow: '肘屈曲',
  wrist: '腕伸展', valgus: '肘外翻', deviation: '腕尺偏',
  shoulderTurn: '肩外旋', shrug: '肩帶抬高', plane: '抬舉方向',
};

const negativeNames = {
  flexion: '髖伸展', abduction: '髖內收', external: '髖內旋', nutation: '薦骨反點頭',
  pitch: '踝蹠屈', hindfoot: '距下外翻', flex: '腰椎後伸', wrist: '腕屈曲',
  valgus: '肘內翻', deviation: '腕橈偏', shoulderTurn: '肩內旋', shrug: '肩帶下沉',
};
function interpolate(demo, phase) {
  const t = smoothstep(phase);
  return Object.fromEntries(Object.entries(demo.end).filter(([, value]) => value != null).map(([key, end]) => {
    const start = demo.start?.[key] ?? 0;
    return [key, start + (end - start) * t];
  }));
}

function localRows(settings, length, baseline) {
  const rows = Object.entries(settings).filter(([id]) => angleNames[id]).map(([id, value]) =>
    value < 0 && negativeNames[id] ? [negativeNames[id], degrees(-value)] : [angleNames[id], degrees(value)]);
  if (settings.glide !== undefined) rows.push(['距骨' + (settings.glide < 0 ? '後移' : '前移'), (Math.abs(settings.glide) * 100).toFixed(1) + ' mm']);
  if (settings.roll !== undefined) {
    const roll = settings.roll;
    const value = Math.abs(roll) < 0.05 ? '中立' : (roll > 0 ? '旋前 ' : '旋後 ') + degrees(Math.abs(roll));
    rows.push(['前臂旋轉', value]);
  }
  if (settings.pubicShear !== undefined) rows.push(['左右恥骨相對剪移', (settings.pubicShear * 100).toFixed(1) + ' mm']);
  return [...rows, ...lengthRows(length, baseline)];
}

function pairRows(normal, active) {
  const values = new Map(normal);
  return active.map(([label, value]) => [label, (values.get(label) ?? '—') + ' ／ ' + value]);
}

function stanceRows(region, topic, side, frames, pelvis) {
  const active = frames.find(frame => frame.side === side);
  const support = frames.find(frame => frame.side !== side);
  const linked = active.linked;
  const shared = [['骨盆側移', signed(pelvis.lateralShift) + '% 站距'], ['骨盆側傾', degrees(pelvis.drop)]];
  const comparison = {
    knee: [
      ['選定側膝屈曲', degrees(active.angle)], ['對側膝屈曲', degrees(support.angle)],
      ['選定側膝外翻', degrees(active.coronal)], ['選定側股骨相對髖內收', degrees(linked.thighAdduction)],
    ],
    hip: [
      ['選定側髖屈曲', degrees(linked.thighFlexion)], ['對側髖屈曲', degrees(support.linked.thighFlexion)],
      topic === 'pubofemoral' ? ['選定側髖外展', degrees(-linked.thighAdduction)] :
        ['選定側股骨相對髖內收', degrees(linked.thighAdduction)],
      ['骨盆前傾', degrees(pelvis.pitch)],
    ],
    ankle: [
      ['選定側踝背屈', degrees(linked.ankleDorsi - (linked.heel ?? 0))],
      ['對側踝背屈', degrees(support.linked.ankleDorsi - (support.linked.heel ?? 0))],
      ['選定側小腿側傾', degrees(linked.shankLean)],
    ],
    spine: linked.spine ? [
      ['腰椎前彎軌跡', degrees(linked.spine.flex)], ['腰椎側彎軌跡', degrees(linked.spine.bend)],
      ['L5 · 屈曲份額', ((0.21 + linked.spine.concentrated) * 100).toFixed(0) + '%'],
    ] : [],
  };
  return [...comparison[region], ...shared];
}

async function makeKnee(stage, panes, region, panel, report) {
  const chain = panel === 'functional';
  const rigState = {
    topic: 'ACL', highlight: null, side: 'right', kneeView: 'oblique',
    chain: chain ? 'CKC' : 'OKC', direction: 'flexion', angle: 0, mode: 'Normal',
    motionLab: true, stanceTask: 'free', bilateral: chain, compare: false, boneOpacity: 0.84,
    boneLabels: false, ligamentLabels: false, attachments: true, arrows: false, useChainDemo: false,
    visible: Object.fromEntries(Object.keys({ ...structures, ...chainStructures }).map(id => [id, !ligaments.includes(id)])),
    ligamentOpacity: Object.fromEntries(ligaments.map(id => [id, 1])),
    motionCase: chain ? { region, topic: 'ACL', phase: 0, mode: 'normal' } : null,
  };
  const viewport = await createViewer(stage, panes, () => rigState, (frames, lengths, _reference, pelvis, { selectedLength, pathReference, normalResult }) => {
    const active = frames.find(frame => frame.side === rigState.side) ?? frames[0];
    if (!chain) {
      const length = lengths[0][rigState.topic];
      report([['膝屈曲', degrees(active.angle)], ...lengthRows(length, pathReference)]);
      return;
    }
    const rows = stanceRows(region, rigState.topic, rigState.side, frames, pelvis);
    const change = rigState.pathLengths ? lengthRows(selectedLength, pathReference) : [];
    if (normalResult) {
      const normalRows = stanceRows(region, rigState.topic, rigState.side, normalResult.frames, normalResult.pelvis);
      report(pairRows([...normalRows, ...(rigState.pathLengths ? lengthRows(normalResult.selectedLength, pathReference) : [])],
        [...rows, ...change]));
    } else {
      report([...rows, ...change]);
    }
  }, () => {});
  if (chain) await viewport.showModel('chain');
  return {
    view(view, state) {
      rigState.side = state.side;
      viewport.setView(view);
    },
    render(state, demo) {
      rigState.side = state.side;
      rigState.pathLengths = state.pathLengths;
      rigState.paired = chain && state.paired;
      rigState.highlight = rigState.topic = state.topic;
      rigState.attachments = state.markers;
      rigState.boneOpacity = state.opacity;
      for (const id of ligaments) {
        rigState.visible[id] = id === state.topic || (!chain && id === 'MPFL' && state.topic === 'medialRetinaculum');
      }
      if (chain) {
        rigState.mode = state.mode === 'normal' ? 'Normal' : 'Dysfunction';
        rigState.stanceTask = demo;
        rigState.angle = taskSetup(demo).maxFlexion * state.phase;
        const { topic, phase, mode, exaggeration } = state;
        rigState.activeRestraint = stanceAdjustment(region, topic, demo, phase, mode, exaggeration).knee;
        rigState.motionCase = { region, topic, phase, mode, exaggeration };
      } else {
        Object.assign(rigState, { ap: 0, rotation: 0, coronal: 0, patellaShift: 0, patellaTilt: 0,
          fibulaGlide: 0, fibulaTurn: 0, scenario: null }, interpolate(demo, state.phase));
        rigState.mode = 'Dysfunction';
      }
      viewport.refresh();
    },
  };
}

export async function createMotionEngine(stage, panes, region, panel, report) {
  if (region === 'knee' || (panel === 'functional' && region !== 'upper')) {
    return makeKnee(stage, panes, region, panel, report);
  }
  if (panel === 'functional') {
    const viewer = await createUpperViewer(stage, panes);
    return {
      view(view, state, task) {
        viewer.setView(task, { anterior: 'front', lateral: 'side' }[view] ?? view, state.side);
      },
      render(state, task) {
        const { current, normal, length, normalLength, pathReference } = viewer.render({ ...state, task, tissue: state.topic });
        const angles = values => [
          ['上臂抬舉', degrees(values.shoulder)], ['肘屈曲', degrees(values.elbow)], ['腕部夾角', degrees(values.wrist)],
        ];
        const change = state.pathLengths ? lengthRows(length, pathReference) : [];
        if (state.paired) {
          report(pairRows([...angles(normal), ...(state.pathLengths ? lengthRows(normalLength, pathReference) : [])],
            [...angles(current), ...change]));
        } else {
          const normalRows = angles(normal);
          const rows = angles(current).map(([label, value], index) => [label + ' / 正常', value + ' ／ ' + normalRows[index][1]]);
          report([...rows, ...change]);
        }
      },
    };
  }
  if (region === 'hip') {
    const viewer = await createPelvisViewer(stage);
    let layerKey, baselineKey, baseline;
    return {
      view(view) {
        viewer.setView(view);
      },
      render(state, demo) {
        const key = [state.topic, state.side, state.opacity, state.markers].join();
        if (key !== layerKey) {
          viewer.setLayers(state.topic, state.side, state.opacity, state.markers);
          layerKey = key;
        }
        const referenceKey = [state.topic, state.side].join('/');
        if (state.pathLengths && referenceKey !== baselineKey) {
          baseline = viewer.apply(pelvisPose({ start: {}, end: {} }, 0));
          baselineKey = referenceKey;
        }
        const active = pelvisPose(demo, state.phase);
        const reference = state.pathLengths ? baseline : undefined;
        const length = viewer.apply(active, reference);
        report(localRows(Object.fromEntries(Object.keys(demo.end).map(id => [id, active[id]])), length, reference));
      },
    };
  }
  const viewer = await createRegionalViewer(stage, region);
  let baselineKey, baseline;
  return {
    view(view, state, demo) {
      viewer.setView(view, state, demo);
    },
    render(state, demo) {
      const settings = interpolate(demo, state.phase);
      const rotationNeutral = state.topic === 'annular' || state.topic === 'TFCC';
      const key = [state.topic, state.side].join('/');
      if (state.pathLengths && key !== baselineKey) {
        baseline = viewer.render(state, rotationNeutral ? { elbow: 90, roll: 0 } : {});
        baselineKey = key;
      }
      const reference = state.pathLengths ? baseline : undefined;
      report(localRows(settings, viewer.render(state, settings, reference), reference));
    },
  };
}
