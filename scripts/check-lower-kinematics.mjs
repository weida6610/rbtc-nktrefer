import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader, Vector3, Group } from '../anatomy-lab/lib/three.js';
import { applyPelvicPose } from '../anatomy-lab/pelvis-viewer.js';
import { pelvisPose, pelvisMotions } from '../anatomy-lab/data/pelvis-model.js';
import { makeStance, applyPose, solveStance, stanceLink } from '../anatomy-lab/viewer.js';
import { pose, ligaments, structures } from '../anatomy-lab/data/kinematics.js';
import { chainStructures } from '../anatomy-lab/data/lower-chain.js';
import { stanceAdjustment, taskSetup } from '../anatomy-lab/data/motion-cases.js';
import { regions, branches, localMotions } from '../anatomy-lab/data/motion-catalog.js';
import { ankleCenter, hipCenter, reflectPoint } from '../anatomy-lab/data/bilateral-stance.js';

async function loadModel(name) {
  const bytes = await readFile(new URL('../anatomy-lab/assets/' + name + '.glb', import.meta.url));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(buffer, '')).scene;
}

const [model, spine] = await Promise.all([loadModel('right-chain'), loadModel('spine')]);
// Three.js runs the same mesh and matrix operations in Node. Only label creation uses the DOM.
globalThis.document = { createElement: () => ({ dataset: {}, setAttribute() {} }) };
const pane = { append() {} };
const toe = new Vector3(0.025, -4.49, 0.92);
const heel = new Vector3(0, -4.48, -0.26);
const tolerance = 1e-6;
let framesChecked = 0;
let maxContactDrift = 0;
let maxSocketGap = 0;
const world = (bone, point) => bone.localToWorld(point.clone());

for (const region of ['knee', 'hip', 'ankle', 'spine']) {
  const stance = makeStance(model, pane, region, spine);
  const uprightHip = {};
  for (const topic of branches[region].flat(Infinity).filter(id => localMotions[id])) {
    for (const task of regions[region].tasks) for (const side of ['left', 'right']) {
      const normalAdduction = new Map();
      const conditions = [['normal', 1], ['low', 1], ['high', 1]];
      if (topic === 'pubofemoral') conditions.push(['low', 0], ['high', 0], ['low', 1.5], ['high', 1.5]);
      for (const [mode, exaggeration] of conditions) for (const phase of [0, 0.25, 0.5, 0.75, 1]) {
        const state = {
          angle: phase * taskSetup(task).maxFlexion, chain: 'CKC', bilateral: true,
          side, topic, highlight: topic, stanceTask: task, attachments: true,
          visible: Object.fromEntries(Object.keys({ ...structures, ...chainStructures }).map(id => [id, !ligaments.includes(id) || id === topic])),
          ligamentOpacity: Object.fromEntries(ligaments.map(id => [id, 1])), boneOpacity: 0.85,
          activeRestraint: stanceAdjustment(region, topic, task, phase, mode).knee,
          motionCase: { region, topic, phase, mode, exaggeration },
        };
        const frames = stance.legs.map(leg => {
          const condition = leg.side === side && mode !== 'normal' ? 'Dysfunction' : 'Normal';
          return { ...pose(leg.side === side ? state : { ...state, activeRestraint: null }, condition),
            side: leg.side, mode: condition, linked: stanceLink(state, condition, leg.side) };
        });
        const { pelvis } = solveStance(stance, frames, state);
        if (topic === 'pubofemoral') {
          const context = [task, side, mode, exaggeration, phase].join('/');
          const { thighAdduction } = frames.find(frame => frame.side === side).linked;
          assert.ok(Math.abs(pelvis.lateralShift) < 40, 'pelvis lost the support stance ' + context);
          assert.ok(Math.abs(pelvis.drop) < 5, 'excessive pelvic tilt ' + context);
          const [left, right] = stance.legs.map(leg => world(leg.tibia, new Vector3()));
          assert.ok(left.x - right.x > 0.5, 'knees crossed ' + context);
          if (mode === 'normal') normalAdduction.set(phase, thighAdduction);
          else if (exaggeration === 0) assert.ok(Math.abs(thighAdduction - normalAdduction.get(phase)) < tolerance);
          else if (phase >= 0.25) {
            const direction = mode === 'low' ? -1 : 1;
            assert.ok(direction * (thighAdduction - normalAdduction.get(phase)) > 0, 'wrong hip direction ' + context);
          }
        }
        if (topic === 'iliofemoral' && phase === 0) {
          uprightHip[mode] = frames.find(frame => frame.side === side).linked.thighFlexion;
          if (mode === 'high') assert.ok(uprightHip.low < uprightHip.normal && uprightHip.normal < uprightHip.high);
        }
        if (topic === 'sacroiliac' && phase === 1) {
          const base = new Vector3(0.74, 5.32, -0.36);
          const relative = stance.pelvis.worldToLocal(world(stance.sacrum, base));
          if (mode === 'low') assert.ok(relative.z > base.z);
          if (mode === 'high') assert.ok(relative.z < base.z);
        }
        for (const leg of stance.legs) {
          const left = leg.side === 'left';
          const socket = world(left ? stance.leftHip : stance.rightHip, left ? reflectPoint(hipCenter) : hipCenter);
          const gap = world(leg.femur, hipCenter).distanceTo(socket);
          const drift = world(leg.groups.foot, toe).distanceTo(left ? reflectPoint(toe) : toe);
          const ankleGap = world(leg.tibia, ankleCenter).distanceTo(world(leg.groups.foot, ankleCenter));
          const context = [region, topic, task, side, mode, phase, leg.side].join('/');
          assert.ok(gap < tolerance, 'hip socket gap ' + gap + ' ' + context);
          assert.ok(drift < tolerance, 'forefoot drift ' + drift + ' ' + context);
          assert.ok(ankleGap < tolerance, 'ankle gap ' + ankleGap + ' ' + context);
          for (const mesh of leg.groups.foot.children.filter(mesh => mesh.userData.fixedContact)) {
            const fixed = world(mesh, toe);
            assert.ok(fixed.distanceTo(left ? reflectPoint(toe) : toe) < tolerance, 'phalange drift ' + context);
          }
          const heelRise = world(leg.groups.calcaneus, heel).y - heel.y;
          if (task === 'calfRaise' && phase > 0) assert.ok(heelRise > 0, 'heel failed to rise ' + context);
          else assert.ok(Math.abs(heelRise) < tolerance, 'heel drift ' + context);
          maxSocketGap = Math.max(maxSocketGap, gap);
          maxContactDrift = Math.max(maxContactDrift, drift, ankleGap);
        }
        framesChecked++;
      }
    }
  }
}

const stance = makeStance(model, pane, 'knee', spine);
const leg = stance.legs[1];
leg.isChain = false;
for (const chain of ['OKC', 'CKC']) {
  function distalLandmark(settings, point) {
    applyPose(leg, pose({ angle: 28, ...settings }, 'Dysfunction'), chain);
    return leg.femur.worldToLocal(world(leg.tibia, point));
  }
  const knee = new Vector3();
  assert.ok(distalLandmark({ ap: 1 }, knee).z > distalLandmark({}, knee).z);
  assert.ok(distalLandmark({ ap: -1 }, knee).z < distalLandmark({}, knee).z);
  assert.ok(distalLandmark({ coronal: 1 }, ankleCenter).x < distalLandmark({}, ankleCenter).x);
  assert.ok(distalLandmark({ coronal: -1 }, ankleCenter).x > distalLandmark({}, ankleCenter).x);
}
const bones = Object.fromEntries(['femur', 'sacrum', 'lumbar', 'pelvis_right'].map(id => [id, new Group()]));
const distalThigh = hipCenter.clone().add(new Vector3(0, -1, 0));
const anteriorThigh = hipCenter.clone().add(new Vector3(0, 0, 1));
const upperSacrum = new Vector3(0.74, 5.25, -0.43);
function localLandmark(demo, progress, bone, landmark) {
  applyPelvicPose(bones, pelvisPose(demo, progress));
  return world(bone, landmark);
}
const external = pelvisMotions.iliofemoral[1];
assert.ok(localLandmark(external, 1, bones.femur, anteriorThigh).x < localLandmark(external, 0, bones.femur, anteriorThigh).x);
assert.ok(localLandmark(pelvisMotions.pubofemoral[0], 1, bones.femur, distalThigh).x < distalThigh.x);
assert.ok(localLandmark(pelvisMotions.inguinal[0], 1, bones.femur, distalThigh).z > distalThigh.z);
assert.ok(localLandmark(pelvisMotions.sacroiliac[0], 1, bones.sacrum, upperSacrum).z < upperSacrum.z);
assert.ok(localLandmark(pelvisMotions.sacroiliac[1], 1, bones.sacrum, upperSacrum).z > upperSacrum.z);
console.log({ framesChecked, maxContactDrift, maxSocketGap });
