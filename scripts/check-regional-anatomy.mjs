// Check rendered bone frames against anatomical landmarks in the shipped GLB.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ankleFrames, inFrame, spineFrames, spineTissues, upperLocalFrames, vector } from '../anatomy-lab/data/regional-kinematics.js';
import { localMotions } from '../anatomy-lab/data/motion-catalog.js';
import { upperTissues } from '../anatomy-lab/data/upper-model.js';

const bytes = readFileSync(new URL('../anatomy-lab/assets/upper.glb', import.meta.url));
const glb = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
function center(name) {
  const node = glb.nodes.find(node => node.name === name);
  const primitive = glb.meshes[node.mesh].primitives[0];
  const { min, max } = glb.accessors[primitive.attributes.POSITION];
  return vector(min).lerp(vector(max), 0.5);
}
const palm = center('hand_13').sub(center('hand_10')).cross(center('hand_2').sub(center('hand_11'))).normalize();
const thumb = center('hand_9').sub(center('hand_13')).normalize();
const elbow = vector([-2.15, -1.60, -0.10]), wrist = vector([-2.51, -3.94, 0.38]);
const shoulder = vector([-1.64, 1.14, -0.067]);
const between = (a, af, b, bf) => inFrame(a, af).sub(inFrame(b, bf));
for (const mirror of [1, -1]) {
  const world = point => vector([point.x * mirror, point.y, point.z]);
  for (const topic of ['annular','TFCC']) {
    for (const [i, target] of [1,-1].entries()) {
      const demo = localMotions[topic][i];
      const start = upperLocalFrames(topic, demo.start), end = upperLocalFrames(topic, demo.end);
      assert(world(thumb.clone().applyQuaternion(start.hand.rotation)).y > 0.7, 'thumb-up neutral');
      assert(world(palm.clone().applyQuaternion(end.hand.rotation)).y * target < -0.7, demo.label);
      const radial = world(between(center('hand_1'),end.radius,center('hand_3'),end.ulna));
      assert(radial.x * mirror * target > 0, 'distal radius crosses on pronation');
      for (const anchor of [vector([-2.29,-1.72,-0.076]), vector([-2.39,-3.88,0.35])])
        assert(between(anchor,end.radius,anchor,end.ulna).length() < 1e-8, 'fixed radioulnar axis');
    }
  }
  for (const [topic,i] of [['GH',1], ['posteriorCapsule',0]]) {
    const demo = localMotions[topic][i];
    for (const phase of [0.25,0.5,1]) {
      const frames = upperLocalFrames(topic,{...demo.end,elevation:demo.end.elevation*phase});
      assert(world(between(elbow,frames.humerus,shoulder,frames.scapula)).z > 0.6, 'forward flexion');
    }
  }
  const external = localMotions.GH[0];
  const before = upperLocalFrames('GH',external.start), after = upperLocalFrames('GH',external.end);
  assert(inFrame(wrist,after.ulna).y > inFrame(wrist,before.ulna).y + 0.6, 'external rotation at abduction');
  const adduction = localMotions.posteriorCapsule[1];
  assert(adduction.start.elevation === adduction.end.elevation);
  const across = upperLocalFrames('posteriorCapsule',adduction.end);
  assert(world(between(elbow,across.humerus,shoulder,across.scapula)).x*mirror > 0, 'across chest');
  for (const [topic,outward] of [['UCL',1],['RCL',-1]]) {
    const demo=localMotions[topic][1];
    const start=upperLocalFrames(topic,demo.start), end=upperLocalFrames(topic,demo.end);
    const delta=world(between(wrist,end.ulna,wrist,start.ulna));
    assert(delta.x*mirror*outward < -0.1, demo.label);
  }
  for (const [i,sign] of [-1,1].entries()) {
    const demo=localMotions.SLIL[i], pose=upperLocalFrames('SLIL',demo.end);
    assert(world(between(center('hand_11'),pose.hand,center('hand_11'),upperLocalFrames('SLIL',{}).hand)).x*mirror*sign > 0, demo.label);
    for (const bone of ['hand_1','hand_2'])
      assert(vector([0,-1,0]).applyQuaternion(pose[bone].rotation).z*sign < 0, 'proximal row coupling');
  }
  for (const [topic,sign] of [['CFL',1],['deltoid',-1]]) {
    const f = ankleFrames(localMotions[topic][0].end);
    assert(world(vector([0,-1,0]).applyQuaternion(f.calcaneus.rotation)).x*mirror*sign > 0, 'sole direction');
  }
}
assert.equal(upperTissues.RCL.end.bone,'ulna');
for (const [i,sign] of [1,-1].entries()) {
  const f = ankleFrames(localMotions.extensor[i].end);
  assert(vector([0,0,1]).applyQuaternion(f.foot.rotation).y*sign > 0, 'toe direction');
  const s = spineFrames(localMotions.interspinous[i].end);
  assert(vector([0,1,0]).applyQuaternion(s.T12.rotation).z*sign > 0, 'spinal flexion/extension');
}
for (const side of ['right','left']) {
  const f=spineFrames({bend:23,side});
  const bundle=spineTissues(side).intertransverse;
  const a=vector(bundle.start.point),b=vector(bundle.end.point);
  assert(inFrame(a,f.L5).distanceTo(inFrame(b,f.L4)) < a.distanceTo(b), 'ipsilateral transverse processes approximate');
}
console.log('Regional anatomical direction and attachment checks passed.');

for (const topic of ['ATFL', 'PTFL']) {
  const demo = localMotions[topic][1];
  assert.equal(demo.start.pitch, demo.end.pitch);
  const start = ankleFrames(demo.start), end = ankleFrames(demo.end);
  const delta = between(vector([0,-4,0]),end.talus,vector([0,-4,0]),start.talus);
  assert(topic === 'ATFL' ? delta.z > 0 : delta.z < 0);
}
for (const [index,sign] of [[0,-1],[1,1]]) {
  const pose = upperLocalFrames('SRL', localMotions.SRL[index].end);
  const tip = center('hand_25');
  assert(between(tip,pose.hand,tip,pose.radius).z*sign > 0, 'wrist extension/flexion');
}
const { upperPose, segmentLengths } = await import('../anatomy-lab/data/upper-kinematics.js');
const { wristIndex } = await import('../anatomy-lab/data/motion-catalog.js');
let contacts = 0;
for (const topic of Object.keys({ ...upperTissues, ...wristIndex })) {
  for (const task of ['pushup','pullup','row']) for (const side of ['left','right']) {
    const reference = upperPose(task,0,topic,'normal',side);
    for (const mode of ['normal','low','high']) for (const phase of [0,0.25,0.5,0.75,1]) {
      const pose = upperPose(task,phase,topic,mode,side);
      for (const [id, arm] of Object.entries(pose.arms)) {
        assert(arm.grip.distanceTo(reference.hands[id]) < 1e-6, 'fixed grip ' + task);
        assert(Math.abs(arm.shoulder.distanceTo(arm.elbow) - segmentLengths[0]) < 1e-6);
        assert(Math.abs(arm.elbow.distanceTo(arm.wrist) - segmentLengths[1]) < 1e-6);
        contacts++;
      }
    }
  }
}
console.log({contacts});
