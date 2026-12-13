import { colorRepresentative } from './motion-length.js';
import * as THREE from './lib/three.js';
import { ligaments as ligamentIds, motion, structures, pose } from './data/kinematics.js';
import { chainLandmarks, chainPose, chainStructures, hipRestraintCase } from './data/lower-chain.js';
import { pelvisTissues } from './data/pelvis-model.js';
import { kneeTopics } from './data/knee-soft-tissues.js';
import { ankleTissues, spineFrames, spineTissues, spin, pivoted } from './data/regional-kinematics.js';
import { stanceAdjustment } from './data/motion-cases.js';
import { ankleCenter as ankleWorld, hipCenter as hipAtNeutral, fitSharedPelvis, reflectPoint, reflectRotation, supportKneeAt } from './data/bilateral-stance.js';

const vec = coordinates => new THREE.Vector3(...coordinates);
const lateralAxis = vec([1, 0, 0]);
const upAxis = vec([0, 1, 0]);
const anterior = vec([0, 0, 1]);
const origin = vec([0, 0, 0]);
const patellaCenter = vec([-0.089, -0.12, 0.367]);
const views = { oblique: [-0.64, 0.22, 1], medialOblique: [0.60, 0.18, 1], posterolateral: [-0.80, 0.15, -1], anterior: [0, 0, 1], posterior: [0, 0, -1], medial: [1, 0, 0], lateral: [-1, 0, 0] };
const boneColors = { femur: 0xeee2ca, tibia: 0xeee2ca, fibula: 0xd0bda0, patella: 0xf4e6c8 };
const comparisonTint = { Normal: '正常', Dysfunction: '異常', Correction: '修正示意' };

function material(color, roughness = 0.55) {
  return new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
}

function ribbonMesh(segments, sides, surface) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((segments + 1) * sides * 3), 3));
  const triangles = [];
  for (let i = 0; i < segments; i++) {
    for (let side = 0; side < sides; side++) {
      const a = i * sides + side;
      const b = i * sides + (side + 1) % sides;
      triangles.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  geometry.setIndex(triangles);
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.frustumCulled = false;
  return mesh;
}

function meniscus(spec) {
  const segments = 30;
  const sides = 8;
  const mesh = ribbonMesh(segments, sides, material(0x98a7cd, 0.62));
  const positions = mesh.geometry.getAttribute('position');
  const isMedial = spec.open === Math.PI;
  const gap = isMedial ? 0.6 : 0.30;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = spec.open + gap + t * (2 * Math.PI - 2 * gap);
    const width = 0.044 * Math.max(0.08, Math.sin(t * Math.PI) ** 0.45);
    for (let side = 0; side < sides; side++) {
      const b = side / sides * 2 * Math.PI;
      const radial = Math.cos(b) * width;
      const y = Math.sin(b) * (0.012 + Math.max(radial, 0) * 0.18);
      positions.setXYZ(i * sides + side,
        spec.center[0] + (spec.radii[0] + radial) * Math.cos(a),
        spec.center[1] + y,
        spec.center[2] + (spec.radii[1] + radial) * Math.sin(a));
    }
  }
  mesh.geometry.computeVertexNormals();
  return mesh;
}

function makeRibbon(spec, scene, showMarkers) {
  const mesh = ribbonMesh(18, 10, material(spec.color, 0.5));
  const markerMaterial = new THREE.MeshBasicMaterial({ color: spec.color, depthTest: false });
  const markerGeometry = showMarkers ? new THREE.SphereGeometry(spec.markerSize ?? 0.021, 12, 8) : null;
  const markers = markerGeometry ? [new THREE.Mesh(markerGeometry, markerMaterial), new THREE.Mesh(markerGeometry, markerMaterial)] : [];
  scene.add(mesh, ...markers);
  markers.forEach(marker => marker.renderOrder = 12);

  const start = new THREE.Vector3();
  const end = new THREE.Vector3();
  const control = new THREE.Vector3();
  const center = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const width = new THREE.Vector3();
  const depth = new THREE.Vector3();
  const label = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const startAnchor = spec.start ?? { bone: 'femur', point: spec.femur };
  const endAnchor = spec.end ?? { bone: spec.distal ?? 'tibia', point: spec.endpoint ?? spec.tibia };
  const anchorPosition = ({ bone, point }) => bone === 'patella' ? vec(point).sub(patellaCenter) : vec(point);
  const localStart = anchorPosition(startAnchor);
  const localEnd = anchorPosition(endAnchor);
  const lateral = new THREE.Vector3();
  const widthAxis = spec.axis ? vec(spec.axis) : (spec.distal ? lateralAxis : anterior);
  const worldWidthAxis = new THREE.Vector3();
  return {
    mesh, markers, label,
    update(rig) {
      const matrix = (rig[startAnchor.bone] ?? rig.groups[startAnchor.bone]).matrixWorld;
      const distal = rig[endAnchor.bone] ?? rig.groups[endAnchor.bone];
      start.copy(localStart).applyMatrix4(matrix);
      end.copy(localEnd).applyMatrix4(distal.matrixWorld);
      control.copy(start).lerp(end, 0.5).addScaledVector(forward.copy(anterior).transformDirection(matrix), spec.bend);
      worldWidthAxis.copy(widthAxis).transformDirection(matrix);
      if (spec.lateralBend) {
        control.addScaledVector(lateral.copy(lateralAxis).transformDirection(matrix), spec.lateralBend);
      }
      if (showMarkers) {
        markers[0].position.copy(start);
        markers[1].position.copy(end);
      }
      const positions = mesh.geometry.getAttribute('position');
      let length = 0;
      previous.copy(start);
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        center.copy(start).multiplyScalar((1 - t) ** 2).addScaledVector(control, 2 * t * (1 - t)).addScaledVector(end, t * t);
        length += previous.distanceTo(center);
        previous.copy(center);
        if (i === 9) label.copy(center);
        tangent.copy(control).sub(start).multiplyScalar(1 - t).addScaledVector(depth.copy(end).sub(control), t).normalize();
        width.crossVectors(tangent, worldWidthAxis);
        if (width.lengthSq() < 0.0001) width.crossVectors(tangent, forward.copy(upAxis).transformDirection(matrix));
        width.normalize();
        depth.crossVectors(tangent, width).normalize();
        const taper = 0.70 + 0.30 * Math.sin(t * Math.PI);
        for (let side = 0; side < 10; side++) {
          const b = side / 10 * 2 * Math.PI;
          vertex.copy(center).addScaledVector(width, Math.cos(b) * spec.width * taper)
            .addScaledVector(depth, Math.sin(b) * spec.depth * taper);
          positions.setXYZ(i * 10 + side, vertex.x, vertex.y, vertex.z);
        }
      }
      positions.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
      return length;
    },
  };
}

function makeLigament(id, scene, spec = structures[id]) {
  const main = makeRibbon(spec, scene, true);
  const extras = (spec.fibers ?? []).map(fiber => makeRibbon({ ...spec, ...fiber }, scene, false));
  const ribbons = [main, ...extras];
  for (const { mesh } of ribbons) mesh.userData.structure = id;
  return {
    ribbons, baseColor: spec.color, label: main.label, markers: main.markers,
    update(rig) {
      const length = main.update(rig);
      for (const ribbon of extras) {
        if (ribbon.mesh.visible) ribbon.update(rig);
      }
      return length;
    },
  };
}

export { litScene, makeLigament, material, makeStance, applyPose, solveStance, stanceLink };

function litScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff5e4, 0x648190, 2.1));
  const key = new THREE.DirectionalLight(0xfff3db, 2.4);
  key.position.set(-2, 3, 4);
  const rim = new THREE.DirectionalLight(0x9fd9ec, 1.45);
  rim.position.set(3, 1, -3);
  scene.add(key, rim);
  return scene;
}

function addGround(scene) {
  const surface = new THREE.LineBasicMaterial({ color: 0x3c6065, transparent: true, opacity: 0.42 });
  for (let i = -3; i <= 5; i++) {
    const across = new THREE.BufferGeometry().setFromPoints([vec([-3, chainLandmarks.ground, i]), vec([5, chainLandmarks.ground, i])]);
    const forward = new THREE.BufferGeometry().setFromPoints([vec([i, chainLandmarks.ground, -3]), vec([i, chainLandmarks.ground, 4])]);
    scene.add(new THREE.Line(across, surface), new THREE.Line(forward, surface));
  }
}

const pelvisMeshes = ['pelvis_right', 'pelvis_left', 'sacrum'];

function chainGroup(model, scene, id, meshIds) {
  const group = new THREE.Group();
  scene.add(group);
  for (const meshId of meshIds) {
    const original = model.getObjectByName(meshId);
    if (!original?.isMesh) throw new Error('Chain GLB mesh missing: ' + meshId);
    const mesh = new THREE.Mesh(original.geometry, material(chainStructures[id].color));
    mesh.userData.structure = id;
    mesh.userData.fixedContact = id === 'foot' && meshId.startsWith('phalanx_');
    mesh.userData.baseColor = mesh.material.color.clone();
    group.add(mesh);
  }
  return group;
}

function anatomyLabel(pane, id, spec, side) {
  const node = document.createElement('span');
  node.className = 'anatomy-label';
  node.dataset.structure = id;
  if (side) node.dataset.side = side;
  const prefix = side ? (side === 'left' ? '左' : '右') : '';
  node.textContent = prefix + (spec.caption ?? (ligamentIds.includes(id) ? id : spec.name));
  node.hidden = true;
  const leader = document.createElement('i');
  leader.className = 'label-leader';
  leader.setAttribute('aria-hidden', 'true');
  leader.hidden = true;
  pane.append(leader, node);
  return { id, node, leader, anchor: vec(spec.anchor ?? spec.center ?? [0, 0, 0]) };
}

function makeRig(model, pane, isChain = false, side = null) {
  const scene = side ? new THREE.Group() : litScene();
  const femur = new THREE.Group();
  const tibia = new THREE.Group();
  const patella = new THREE.Group();
  femur.add(patella);
  scene.add(femur, tibia);
  const groups = {};
  for (const [id, color] of Object.entries(boneColors)) {
    const parent = id === 'femur' ? femur : id === 'patella' ? patella : tibia;
    const group = new THREE.Group();
    parent.add(group);
    groups[id] = group;
    for (const suffix of ['', '_cut']) {
      const original = model.getObjectByName(id + suffix);
      if (!original?.isMesh) {
        if (!suffix) throw new Error('GLB mesh missing: ' + id);
        continue;
      }
      const mesh = new THREE.Mesh(original.geometry, material(suffix ? 0xa88c67 : color));
      mesh.userData.structure = id;
      mesh.userData.baseColor = mesh.material.color.clone();
      if (id === 'patella') mesh.position.copy(patellaCenter).negate();
      group.add(mesh);
    }
  }
  const ligaments = Object.fromEntries(ligamentIds.map(id => [id, makeLigament(id, scene)]));
  if (isChain) {
    const footprint = model.children.map(node => node.name).filter(id =>
      ![...Object.keys(boneColors), ...pelvisMeshes, 'talus', 'calcaneus'].includes(id));
    const parts = { talus: ['talus'], calcaneus: ['calcaneus'], foot: footprint };
    for (const [id, ids] of Object.entries(parts)) groups[id] = chainGroup(model, scene, id, ids);
    if (!side) {
      groups.pelvis = chainGroup(model, scene, 'pelvis', pelvisMeshes);
      addGround(scene);
    }
  }
  for (const id of ['medialMeniscus', 'lateralMeniscus']) {
    const mesh = meniscus(structures[id]);
    mesh.userData.structure = id;
    mesh.userData.baseColor = mesh.material.color.clone();
    tibia.add(mesh);
    groups[id] = mesh;
  }
  const glideArrow = new THREE.ArrowHelper(anterior, origin, 0.15, 0x8bd3dc, 0.055, 0.038);
  const biasArrow = new THREE.ArrowHelper(anterior, origin, 0.17, 0xefb863, 0.06, 0.041);
  const spinGuide = new THREE.Group();
  const arcPoints = Array.from({ length: 27 }, (_, i) => {
    const a = -0.66 + 1.32 * i / 26;
    return vec([Math.sin(a) * 0.43, 0, Math.cos(a) * 0.40]);
  });
  const path = new THREE.BufferGeometry().setFromPoints(arcPoints);
  spinGuide.add(new THREE.Line(path, new THREE.LineBasicMaterial({ color: 0xdbb3ff })));
  const rightward = arcPoints[26].clone().sub(arcPoints[25]).normalize();
  const leftward = arcPoints[0].clone().sub(arcPoints[1]).normalize();
  const right = new THREE.ArrowHelper(rightward, arcPoints[26], 0.061, 0xdbb3ff, 0.052, 0.043);
  const left = new THREE.ArrowHelper(leftward, arcPoints[0], 0.061, 0xdbb3ff, 0.052, 0.043);
  spinGuide.add(right, left);
  femur.add(biasArrow);
  const sideGuide = new THREE.ArrowHelper(lateralAxis, origin, 0.19, 0xff9f7c, 0.07, 0.05);
  const patellaGuide = new THREE.ArrowHelper(lateralAxis, origin, 0.21, 0xf1a8d3, 0.065, 0.046);
  const fibulaGuide = new THREE.ArrowHelper(anterior, origin, 0.19, 0xb9e7a9, 0.062, 0.046);
  scene.add(glideArrow, spinGuide, sideGuide, patellaGuide, fibulaGuide);
  const captionBones = isChain ? { ...structures, ...chainStructures,
    femur: { ...structures.femur, anchor: [-0.23, 2.4, 0.06] },
    tibia: { ...structures.tibia, anchor: [0.04, -2.1, 0.12] },
    fibula: { ...structures.fibula, anchor: [-0.29, -2.6, -0.16] },
  } : structures;
  const labels = Object.entries(captionBones).filter(([id]) => !side || id !== 'pelvis')
    .map(([id, spec]) => anatomyLabel(pane, id, spec, side));
  return { scene, femur, tibia, patella, groups, ligaments, labels, pane, glideArrow, biasArrow, spinGuide, sideGuide, patellaGuide, fibulaGuide, spinTips: [left, right], isChain, side };
}

function makeStance(model, pane, caseRegion, spineModel) {
  const scene = litScene();
  addGround(scene);
  const pelvis = chainGroup(model, scene, 'pelvis', pelvisMeshes);
  const legs = ['left', 'right'].map(side => makeRig(model, pane, true, side));
  scene.add(...legs.map(leg => leg.scene));

  const sacrum = new THREE.Group();
  sacrum.add(pelvis.children.find(child => child.geometry === model.getObjectByName('sacrum').geometry));
  pelvis.add(sacrum);
  const rightHip = pelvis.children.find(child => child.geometry === model.getObjectByName('pelvis_right').geometry);
  const leftHip = pelvis.children.find(child => child.geometry === model.getObjectByName('pelvis_left').geometry);
  const spine = {};
  if (spineModel) {
    for (const { name, geometry } of spineModel.children) {
      if (name === 'sacrum' || (caseRegion === 'hip' && name !== 'L5')) continue;
      const bone = new THREE.Mesh(geometry, material(0xe7d6b7));
      bone.userData.baseColor = bone.material.color.clone();
      spine[name] = bone;
      pelvis.add(bone);
    }
  }

  const tissues = legs.flatMap(leg => {
    const topicSpecs = caseRegion === 'ankle' ? ankleTissues : caseRegion === 'spine' ? spineTissues(leg.side)
      : caseRegion === 'hip' ? pelvisTissues : Object.fromEntries(
        ['iliofemoral', 'pubofemoral'].map(id => [id, pelvisTissues[id]]));
    const reflect = anchor => leg.side === 'left' && anchor.bone !== 'femur'
      ? { ...anchor, point: reflectPoint(vec(anchor.point)).toArray() } : anchor;
    const adapt = spec => spec.start && spec.end ? { ...spec, start: reflect(spec.start), end: reflect(spec.end) } : spec;
    const groups = caseRegion === 'ankle' ? leg.groups : caseRegion === 'spine' ? spine : {
      femur: leg.femur, pelvis_right: leg.side === 'left' ? leftHip : rightHip,
      pelvis_left: leg.side === 'left' ? rightHip : leftHip, sacrum, lumbar: spine.L5,
    };
    return Object.entries(topicSpecs).map(([id, spec]) => {
      const authored = caseRegion === 'ankle' || caseRegion === 'spine' ? spec :
        { ...adapt(spec), fibers: spec.fibers?.map(adapt) };
      // Ankles are transformed by the mirrored leg; their ribbons belong in that local frame.
      const shape = makeLigament(id, caseRegion === 'ankle' ? leg.scene : scene, authored);
      for (const { mesh } of shape.ribbons) mesh.visible = false;
      for (const marker of shape.markers) marker.visible = false;
      return { id, leg, shape, groups };
    });
  });
  const pelvisLabels = { scene, groups: { pelvis }, ligaments: {},
    labels: [anatomyLabel(pane, 'pelvis', chainStructures.pelvis)] };
  return { scene, pelvis, sacrum, spine, legs, tissues, rightHip, leftHip, labelRigs: [...legs, pelvisLabels], pane };
}

const transform = new THREE.Matrix4();
const rotation = new THREE.Quaternion();
const axialRotation = new THREE.Quaternion();
const tilt = new THREE.Quaternion();
const fibulaHead = vec([-0.345, -0.405, -0.135]);
const fibulaPivotShift = new THREE.Vector3();
const ankleTransform = new THREE.Matrix4();
const ankleRotation = new THREE.Quaternion();
const ankleShift = new THREE.Vector3();
const hipWorld = new THREE.Vector3();
const thighInPelvis = new THREE.Vector3();
const pelvisInverse = new THREE.Quaternion();
const femoralRotation = new THREE.Quaternion();
const displacement = new THREE.Vector3();
const scale = vec([1, 1, 1]);
const deg = THREE.MathUtils.degToRad;
const degrees = THREE.MathUtils.radToDeg;

function pelvisRotation(linked) {
  return new THREE.Quaternion().setFromAxisAngle(upAxis, deg(linked.pelvisTurn))
    .multiply(tilt.setFromAxisAngle(anterior, deg(-linked.pelvisDrop)))
    .multiply(tilt.setFromAxisAngle(lateralAxis, deg(linked.pelvisPitch)));
}

function readHip(rig, linked, pelvis) {
  pelvisInverse.copy(pelvis).invert();
  thighInPelvis.copy(hipAtNeutral).negate().applyQuaternion(rig.femur.quaternion).applyQuaternion(pelvisInverse);
  linked.thighFlexion = degrees(Math.atan2(thighInPelvis.z, -thighInPelvis.y));
  linked.thighAdduction = degrees(Math.atan2(thighInPelvis.x, -thighInPelvis.y));
  femoralRotation.copy(pelvisInverse).multiply(rig.femur.quaternion);
  linked.thighTurn = degrees(2 * Math.atan2(femoralRotation.y, femoralRotation.w));
}

function hipPosition(rig) {
  return hipAtNeutral.clone().applyQuaternion(rig.femur.quaternion).add(rig.femur.position);
}

function applyPose(rig, frame, chain, linked) {
  // Compute poses, guide positions and ligament attachments in the authored right-side frame.
  rig.scene.scale.x = 1;
  rig.scene.position.x = 0;
  // Invert the same relative transform when the tibia is the reference.
  const { femur, tibia } = rig;
  displacement.set(0, 0.018 * Math.sin(deg(frame.angle)), frame.glide + frame.bias);
  rotation.setFromAxisAngle(lateralAxis, deg(frame.angle));
  axialRotation.setFromAxisAngle(upAxis, deg(frame.spin));
  tilt.setFromAxisAngle(anterior, deg(-frame.coronal));
  rotation.multiply(tilt).multiply(axialRotation);
  transform.compose(displacement, rotation, scale);
  femur.position.set(0, 0, 0);
  femur.quaternion.identity();
  tibia.position.set(0, 0, 0);
  tibia.quaternion.identity();
  if (chain === 'OKC') transform.decompose(tibia.position, tibia.quaternion, tibia.scale);
  else transform.invert().decompose(femur.position, femur.quaternion, femur.scale);
  if (rig.isChain) {
    // Keep the foot and ankle centre in world space. Move the shin about the
    // ankle and carry the femur with the *same* knee-relative transform.
    ankleRotation.setFromAxisAngle(anterior, deg(-linked.shankLean))
      .multiply(tilt.setFromAxisAngle(lateralAxis, deg(linked.ankleDorsi)))
      .multiply(axialRotation.setFromAxisAngle(upAxis, deg(linked.shankTurn)));
    rig.activeAnkle ??= ankleWorld.clone();
    rig.activeAnkle.copy(ankleWorld);
    if (rig.side) {
      const footRotation = spin(0, linked.heel ?? 0);
      const footPose = pivoted(vec([0.025, -4.49, 0.92]), footRotation);
      rig.activeAnkle.applyQuaternion(footRotation).add(footPose.position);
      for (const name of ['talus', 'calcaneus', 'foot']) {
        const segment = rig.groups[name];
        segment.quaternion.copy(footRotation);
        segment.position.copy(footPose.position);
      }
      rig.groups.talus.position.z += linked.talarGlide ?? 0;
      const fixed = footRotation.clone().invert();
      const fixedShift = footPose.position.clone().negate().applyQuaternion(fixed);
      for (const mesh of rig.groups.foot.children) {
        if (!mesh.userData.fixedContact) continue;
        mesh.quaternion.copy(fixed);
        mesh.position.copy(fixedShift);
      }
    }
    ankleShift.copy(rig.activeAnkle).sub(displacement.copy(ankleWorld).applyQuaternion(ankleRotation));
    ankleTransform.compose(ankleShift, ankleRotation, scale);
    tibia.applyMatrix4(ankleTransform);
    femur.applyMatrix4(ankleTransform);
    const pelvis = rig.groups.pelvis;
    if (pelvis) {
      pelvis.quaternion.copy(pelvisRotation(linked));
      hipWorld.copy(hipPosition(rig));
      pelvis.position.copy(hipWorld).sub(displacement.copy(hipAtNeutral).applyQuaternion(pelvis.quaternion));
      readHip(rig, linked, pelvis.quaternion);
    }
  }
  applyLocalPose(rig, frame);
  rig.scene.updateMatrixWorld(true);
}

function applyLocalPose(rig, frame) {
  const flex = Math.max(0, Math.min(1, frame.angle / motion.flexionLimit));
  rig.patella.position.copy(patellaCenter).add(vec([0.035 * flex - frame.patellaShift, frame.patellaLift - 0.255 * flex, -0.110 * flex ** 1.5]));
  rig.patella.quaternion.setFromAxisAngle(lateralAxis, deg(56 * flex))
    .multiply(tilt.setFromAxisAngle(upAxis, deg(-frame.patellaTilt)));
  const fibula = rig.groups.fibula;
  fibula.quaternion.setFromAxisAngle(upAxis, deg(frame.fibulaTurn));
  fibula.position.copy(fibulaHead).sub(fibulaPivotShift.copy(fibulaHead).applyQuaternion(fibula.quaternion));
  fibula.position.z += frame.fibulaGlide;
}

function showStructure(id, group, state) {
  group.visible = state.visible[id];
  group.traverse(object => {
    if (!object.isMesh) return;
    const surface = object.material;
    const isBone = !!(boneColors[id] || chainStructures[id]);
    const opacity = isBone ? state.boneOpacity : 1;
    surface.color.copy(object.userData.baseColor);
    if (state.highlight === id) surface.color.lerp(new THREE.Color(0xffc46d), 0.75);
    surface.transparent = opacity < 1;
    surface.depthWrite = opacity === 1;
    surface.opacity = opacity;
    object.renderOrder = opacity === 1 ? 0 : 4;
  });
}

function applyVisibility(rig, state, frame) {
  for (const [id, group] of Object.entries(rig.groups)) showStructure(id, group, state);
  for (const [id, ligament] of Object.entries(rig.ligaments)) {
    const spec = structures[id];
    ligament.markers.forEach(marker => { marker.visible = state.visible[id] && state.attachments; });
    const opacity = state.ligamentOpacity[id] * (spec.baseOpacity ?? 1);
    for (const { mesh } of ligament.ribbons) {
      mesh.visible = state.visible[id];
      const surface = mesh.material;
      surface.transparent = opacity < 1;
      surface.opacity = opacity;
      surface.depthWrite = opacity === 1;
      surface.emissive.setHex(state.highlight === id ? spec.color : 0);
      surface.emissiveIntensity = 0.25;
      mesh.renderOrder = opacity < 1 ? 5 : 0;
    }
  }
  const localArrows = [
    { arrow: rig.patellaGuide, value: frame.patellaLift || frame.patellaShift,
      position: vec([0, 0, 0.19]).applyMatrix4(rig.patella.matrixWorld),
      direction: frame.patellaLift ? upAxis : lateralAxis, reference: rig.femur, sign: frame.patellaLift ? 1 : -1 },
    { arrow: rig.fibulaGuide, value: frame.fibulaGlide, position: vec([-0.51, -0.43, -0.10]).applyMatrix4(rig.groups.fibula.matrixWorld),
      direction: anterior, reference: rig.tibia, sign: 1 },
  ];
  for (const { arrow, value, position, direction, reference, sign } of localArrows) {
    arrow.visible = state.arrows && Math.abs(value) > 0.002;
    if (!arrow.visible) continue;
    arrow.position.copy(position);
    arrow.setDirection(direction.clone().multiplyScalar(Math.sign(value) * sign).transformDirection(reference.matrixWorld));
    arrow.setLength(rig.isChain ? 0.37 : 0.22, 0.065, 0.046);
  }
  const bias = rig.biasArrow;
  bias.visible = state.arrows && Math.abs(frame.bias) > 0.005;
  bias.position.set(0.49, -0.21, 0);
  bias.setDirection(vec([0, 0, Math.sign(frame.bias) || 1]));
  bias.setLength(0.16 + Math.abs(frame.bias) * 1.45, 0.065, 0.044);

  const glide = rig.glideArrow;
  const moving = state.chain === 'OKC' ? rig.tibia : rig.femur;
  const reference = state.chain === 'OKC' ? rig.femur : rig.tibia;
  glide.visible = state.arrows;
  glide.position.set(-0.47, state.chain === 'OKC' ? -0.26 : -0.12, -0.03).applyMatrix4(moving.matrixWorld);
  const direction = (state.direction === 'flexion' ? -1 : 1) * (state.chain === 'OKC' ? 1 : -1);
  glide.setDirection(vec([0, 0, direction]).transformDirection(reference.matrixWorld));
  const side = rig.sideGuide;
  side.visible = state.arrows && Math.abs(frame.coronal) > 0.25;
  side.position.set(0, rig.isChain ? -0.77 : -0.68, 0.26).applyMatrix4(rig.tibia.matrixWorld);
  const coronalDirection = state.chain === 'OKC' ? -Math.sign(frame.coronal) : Math.sign(frame.coronal);
  side.setDirection(vec([coronalDirection, 0, 0]).transformDirection(reference.matrixWorld));
  side.setLength(rig.isChain ? 0.54 : 0.20, rig.isChain ? 0.15 : 0.06, rig.isChain ? 0.095 : 0.04);
  const { spinGuide, spinTips } = rig;
  spinGuide.visible = state.arrows && (frame.nominalAngle <= motion.unlockWindow || Math.abs(frame.rotationBias) > 0.2);
  spinGuide.position.set(0, -0.47, 0).applyMatrix4(moving.matrixWorld);
  spinGuide.quaternion.copy(moving.quaternion);
  const relativeSpin = Math.abs(frame.rotationBias) > 0.2 ? Math.sign(frame.rotationBias) :
    (state.direction === 'flexion' ? 1 : -1);
  const movingSpin = (state.chain === 'OKC' ? 1 : -1) * relativeSpin;
  spinTips[0].visible = movingSpin < 0;
  spinTips[1].visible = movingSpin > 0;
}

const labelSides = {
  femur: 1, tibia: 1, patella: 1, ACL: -1, PCL: 1, fibula: -1, medialMeniscus: 1, lateralMeniscus: -1, MCL: 1, LCL: -1, pelvis: 1, talus: 1, calcaneus: -1, foot: 1,
};

function measureLigaments(rig, visible) {
  return Object.fromEntries(Object.entries(rig.ligaments).filter(([id]) => visible[id])
    .map(([id, ligament]) => [id, ligament.update(rig)]));
}

function fitLegToHip(rig, frame, hip, referenceHip, preserveBend = false) {
  const referenceKnee = rig.tibia.position.clone();
  const knee = supportKneeAt(hip, referenceKnee, referenceHip, rig.activeAnkle, preserveBend);
  const thighSwing = new THREE.Quaternion().setFromUnitVectors(referenceHip.clone().sub(referenceKnee).normalize(),
    hip.clone().sub(knee).normalize());
  const shinSwing = new THREE.Quaternion().setFromUnitVectors(referenceKnee.clone().sub(rig.activeAnkle).normalize(),
    knee.clone().sub(rig.activeAnkle).normalize());
  rig.femur.position.sub(referenceKnee).applyQuaternion(thighSwing).add(knee);
  rig.femur.quaternion.premultiply(thighSwing);
  rig.tibia.position.copy(knee);
  rig.tibia.quaternion.premultiply(shinSwing);
  readLegMotion(rig, frame);
}

function readLegMotion(rig, frame) {
  const kneeRotation = rig.femur.quaternion.clone().invert().multiply(rig.tibia.quaternion);
  const joint = rig.femur.rotation.clone().setFromQuaternion(kneeRotation, 'XZY');
  frame.angle = frame.nominalAngle = degrees(joint.x);
  frame.coronal = -degrees(joint.z);
  frame.spin = degrees(joint.y);
  const shank = rig.tibia.rotation.clone().setFromQuaternion(rig.tibia.quaternion, 'ZXY');
  frame.linked.ankleDorsi = degrees(shank.x);
  frame.linked.shankLean = -degrees(shank.z);
  frame.linked.shankTurn = degrees(shank.y);
  applyLocalPose(rig, frame);
  rig.scene.updateMatrixWorld(true);
}

function applyHipChallenge(rig, frame) {
  const { hipAxis, hipResponse } = frame.linked;
  if (!hipResponse) return;
  if (hipAxis === 'abduction') {
    const referenceHip = hipPosition(rig);
    const hip = referenceHip.clone();
    // Apply the coronal change at the hip and solve the leg with a fixed foot.
    hip.x += 0.45 * Math.tanh(hipResponse / 12);
    const reach = rig.tibia.position.distanceTo(referenceHip) + rig.tibia.position.distanceTo(rig.activeAnkle);
    hip.sub(rig.activeAnkle).clampLength(0, reach).add(rig.activeAnkle);
    fitLegToHip(rig, frame, hip, referenceHip, true);
    return;
  }
  // Near straight knees, transmit the remaining extension through the fixed ankle pivot.
  const thighExtension = Math.min(hipResponse, Math.max(0, frame.angle * 0.78));
  rig.femur.quaternion.premultiply(tilt.setFromAxisAngle(lateralAxis, deg(thighExtension)));
  const legRotation = tilt.setFromAxisAngle(lateralAxis, deg(hipResponse - thighExtension));
  for (const bone of [rig.tibia, rig.femur]) {
    bone.position.sub(rig.activeAnkle).applyQuaternion(legRotation).add(rig.activeAnkle);
    bone.quaternion.premultiply(legRotation);
  }
  readLegMotion(rig, frame);
}

function showStanceTissues(stance, state) {
  const selected = state.motionCase?.topic ?? (hipRestraintCase(state) ? state.chainDemo : null);
  let selectedLength;
  for (const { id, leg, shape, groups } of stance.tissues) {
    const visible = id === selected && leg.side === state.side;
    for (const { mesh } of shape.ribbons) {
      mesh.visible = visible;
      mesh.renderOrder = 5;
    }
    for (const marker of shape.markers) marker.visible = visible && state.attachments;
    if (!visible) continue;
    let length;
    if (state.motionCase?.region === 'ankle' && leg.side === 'left') {
      // Evaluate anchors in authoring coordinates, then mirror the complete mesh once.
      leg.scene.scale.x = 1;
      leg.scene.position.x = 0;
      leg.scene.updateMatrixWorld(true);
      length = shape.update({ groups });
      leg.scene.scale.x = -1;
      leg.scene.position.x = 2 * chainLandmarks.pelvisMidline;
      leg.scene.updateMatrixWorld(true);
    } else {
      length = shape.update({ groups });
    }
    colorRepresentative(shape, length, state.pathBaseline);
    if (id === state.topic) selectedLength = length;
  }
  return selectedLength;
}

function shapeStanceTorso(stance, state, linked, socketLift) {
  if (!state.motionCase) return;
  const pivot = vec([0.74, 5.02, -0.36]);
  const sacrum = pivoted(pivot, spin(0, linked.sacral ?? 0));
  stance.sacrum.position.copy(sacrum.position);
  stance.sacrum.quaternion.copy(sacrum.rotation);
  stance.rightHip.position.y = state.side === 'right' ? socketLift : 0;
  stance.leftHip.position.y = state.side === 'left' ? socketLift : 0;
  const frames = spineFrames({ ...(linked.spine ?? {
    flex: state.motionCase.region === 'hip' ? 8 * state.motionCase.phase : 0,
    bend: linked.lumbar ?? 0, twist: (linked.lumbar ?? 0) * 0.38,
  }), side: state.side });
  for (const [id, bone] of Object.entries(stance.spine)) {
    bone.position.copy(frames[id].position);
    bone.quaternion.copy(frames[id].rotation);
  }
}

function solveStance(stance, frames, state) {
  const leftDrives = state.side === 'left';
  const driverIndex = leftDrives ? 0 : 1;
  const driver = stance.legs[driverIndex];
  const support = stance.legs[1 - driverIndex];
  const supportFrame = frames[1 - driverIndex];
  let reference;
  if (state.activeRestraint || hipRestraintCase(state)) {
    const normal = { ...pose(state.motionCase ? { ...state, activeRestraint: null } : state, 'Normal'), linked: stanceLink(state, 'Normal') };
    applyPose(driver, normal, 'CKC', normal.linked);
    applyHipChallenge(driver, normal);
    reference = measureLigaments(driver, state.visible);
  }
  for (const [index, rig] of stance.legs.entries()) {
    applyPose(rig, frames[index], 'CKC', frames[index].linked);
    if (index === driverIndex) applyHipChallenge(rig, frames[index]);
    applyVisibility(rig, state, frames[index]);
  }
  // In movement presets, the unaltered support leg supplies the length reference.
  reference ??= measureLigaments(support, state.visible);
  const supportHip = hipPosition(support);
  const reach = support.tibia.position.distanceTo(supportHip) + support.tibia.position.distanceTo(support.activeAnkle);
  const driverMotion = frames[driverIndex].linked;
  // The active hemipelvis carries its acetabulum during pubic shear.
  const socketLift = (driverMotion.ring ?? 0) * 0.009;
  const pelvis = fitSharedPelvis(leftDrives, hipPosition(driver), pelvisRotation(driverMotion), reach, support.activeAnkle, socketLift);
  if (pelvis.supportHip.distanceToSquared(supportHip) > 1e-10) {
    const preserveBend = driverMotion.hipAxis === 'abduction' && driverMotion.hipResponse !== 0;
    fitLegToHip(support, supportFrame, pelvis.supportHip, supportHip, preserveBend);
    applyVisibility(support, state, supportFrame);
  }
  stance.pelvis.position.copy(pelvis.position);
  stance.pelvis.quaternion.copy(pelvis.rotation);
  shapeStanceTorso(stance, state, driverMotion, socketLift);
  showStructure('pelvis', stance.pelvis, state);
  const lengths = stance.legs.map((rig, index) => {
    readHip(rig, frames[index].linked, rig.side === 'left' ? reflectRotation(pelvis.rotation) : pelvis.rotation);
    const value = measureLigaments(rig, state.visible);
    if (rig.side === 'left') {
      rig.scene.scale.x = -1;
      rig.scene.position.x = 2 * chainLandmarks.pelvisMidline;
    }
    return value;
  });
  stance.scene.updateMatrixWorld(true);
  const tissueLength = showStanceTissues(stance, state);
  return { lengths, reference, pelvis, selectedLength: tissueLength ?? lengths[driverIndex][state.topic] };
}

function stanceLink(state, mode, side = state.side) {
  const base = chainPose(state, mode);
  const context = state.motionCase;
  if (!context) return base;
  const link = stanceAdjustment(context.region, context.topic, state.stanceTask, context.phase,
    side === state.side && mode !== 'Normal' ? context.mode : 'normal', context.exaggeration);
  return {
    ...base, ankleDorsi: base.ankleDorsi + link.ankle, shankLean: link.lean, shankTurn: link.turn,
    pelvisPitch: base.pelvisPitch + link.pitch, pelvisDrop: link.drop, pelvisTurn: link.pelvisTurn,
    ...link,
  };
}

function updateLabels(rigs, camera, rect, state) {
  const projected = new THREE.Vector3();
  const candidates = { left: [], right: [] };
  for (const rig of rigs) for (const item of rig.labels) {
    const { id, node, leader, anchor } = item;
    const ligament = rig.ligaments[id];
    const meniscus = id.endsWith('Meniscus');
    const belongsInStance = !rig.side || ['femur', 'tibia', 'foot'].includes(id) || state.highlight === id;
    const display = state.visible[id] && belongsInStance &&
      (ligament ? state.ligamentLabels && (!rig.isChain || state.highlight === id) : state.boneLabels) &&
      (!meniscus || state.highlight === id);
    if (ligament) projected.copy(ligament.label).applyMatrix4(rig.scene.matrixWorld);
    else projected.copy(anchor).applyMatrix4(rig.groups[id].matrixWorld);
    projected.project(camera);
    const onScreen = Math.abs(projected.x) < 0.92 && Math.abs(projected.y) < 0.92 && Math.abs(projected.z) < 1;
    node.hidden = leader.hidden = !(display && onScreen);
    if (node.hidden) continue;
    const x = (projected.x + 1) * rect.width / 2;
    const y = (1 - projected.y) * rect.height / 2;
    const labelSide = rig.side ? projected.x : (structures[id]?.labelSide ?? labelSides[id]) * rig.scene.scale.x;
    const side = labelSide < 0 ? 'left' : 'right';
    candidates[side].push({ node, leader, x, y });
  }
  for (const [side, labels] of Object.entries(candidates)) {
    labels.sort((a, b) => a.y - b.y);
    let limit = 46;
    for (const [index, item] of labels.entries()) {
      const maxY = rect.height - 16 - 25 * (labels.length - index - 1);
      const y = Math.min(maxY, Math.max(limit, item.y));
      limit = y + 25;
      const width = item.node.offsetWidth;
      const near = rect.width < 370 ? 44 : 70;
      const preferred = side === 'right' ? Math.max(rect.width / 2 + near, item.x + 18) :
        Math.min(rect.width / 2 - near - width, item.x - width - 18);
      const x = Math.max(6, Math.min(rect.width - width - 6, preferred));
      item.node.style.left = x + 'px';
      item.node.style.top = y + 'px';
      const targetX = side === 'right' ? x : x + width;
      const dx = targetX - item.x;
      const dy = y - item.y;
      Object.assign(item.leader.style, {
        left: item.x + 'px', top: item.y + 'px', width: Math.hypot(dx, dy) + 'px',
        transform: 'rotate(' + Math.atan2(dy, dx) + 'rad)',
      });
    }
  }
}

export async function createViewer(stage, panes, getState, onMetrics, onPick) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.setClearColor(0, 0);
  renderer.domElement.setAttribute('aria-label', '可旋轉 3D 解剖模型');
  stage.prepend(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.minZoom = 0.52;
  controls.maxZoom = 3.6;
  async function loadModel(name) {
    const model = await new THREE.GLTFLoader().loadAsync(new URL('./assets/' + name, import.meta.url).href);
    model.scene.traverse(object => { if (object.isMesh) object.geometry.computeVertexNormals(); });
    return model.scene;
  }
  const model = await loadModel('right-knee.glb');
  const kneeRigs = panes.map(pane => makeRig(model, pane));
  let rigs = kneeRigs;
  let chainRigs;
  let stance, comparisonStance, stanceModels;
  let baselineKey, baseline;
  let visibleLabelRigs = [];
  let pendingChain;
  const sideSign = () => getState().side === 'left' ? -1 : 1;

  function updateCanvasLabel() {
    const { side, bilateral } = getState();
    const sideName = side === 'left' ? '左' : '右';
    const model = bilateral && rigs[0].isChain ? '同一骨盆與雙腳承重，' + sideName + '腳為觀察側' :
      rigs[0].isChain ? '骨盆至' + sideName + '足' : sideName + '膝';
    const label = model + '可旋轉 3D 模型';
    if (renderer.domElement.getAttribute('aria-label') !== label) renderer.domElement.setAttribute('aria-label', label);
  }

  async function showModel(name) {
    if (name === 'chain' && !chainRigs) {
      const region = getState().motionCase?.region;
      pendingChain ??= Promise.all([
        loadModel('right-chain.glb'),
        region === 'spine' || region === 'hip' ? loadModel('spine.glb') : null,
      ]).then(([chainModel, spineModel]) => {
        stanceModels = [chainModel, region, spineModel];
        stance = makeStance(chainModel, panes[0], region, spineModel);
        chainRigs = panes.map(pane => makeRig(chainModel, pane, true));
      }).finally(() => { pendingChain = undefined; });
      await pendingChain;
    }
    const nextRigs = name === 'chain' ? chainRigs : kneeRigs;
    if (rigs === nextRigs) return;
    rigs = nextRigs;
    updateCanvasLabel();
    setView(name === 'chain' ? 'lateral' : getState().kneeView);
    needsPose = true;
    dirty = true;
  }
  const hit = new THREE.Raycaster();
  let canvasWidth = 0;
  let canvasHeight = 0;
  let dirty = true;
  let needsPose = true;
  let renderedViews = '';
  let down;
  let lastFrames = [];

  function setView(view = 'oblique') {
    const chain = rigs[0].isChain;
    const bilateral = chain && getState().bilateral;
    const fibularFocus = !chain && kneeTopics[getState().topic]?.group === 'tibiofibular';
    if (chain) {
      const spine = getState().motionCase?.region === 'spine';
      controls.target.set(bilateral ? chainLandmarks.pelvisMidline : 0.38, spine ? 1.25 : 0.33, 0.03);
    }
    else if (fibularFocus) controls.target.set(-0.24, -0.32, -0.06);
    else controls.target.set(0, -0.075, -0.035);
    camera.position.copy(vec(views[view] ?? views.oblique).normalize().multiplyScalar(chain ? 24 : 6).add(controls.target));
    if (!bilateral) {
      camera.position.x *= sideSign();
      controls.target.x *= sideSign();
    }
    camera.zoom = fibularFocus ? 1.24 : 1;
    controls.update();
    dirty = true;
  }

  function mirrorView() {
    if (!getState().bilateral) {
      camera.position.x *= -1;
      controls.target.x *= -1;
      controls.update();
    }
    updateCanvasLabel();
    dirty = true;
  }

  setView();
  updateCanvasLabel();
  controls.addEventListener('change', () => { dirty = true; });
  new ResizeObserver(() => { dirty = true; }).observe(stage);
  renderer.domElement.addEventListener('pointerdown', event => {
    down = event.isPrimary ? [event.clientX, event.clientY] : undefined;
  });
  renderer.domElement.addEventListener('pointerup', event => {
    if (!down || event.button !== 0 || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 6) return;
    const index = rigs.findIndex(({ pane }) => {
      const bounds = pane.getBoundingClientRect();
      return !pane.hidden && event.clientX >= bounds.left && event.clientX < bounds.right &&
        event.clientY >= bounds.top && event.clientY < bounds.bottom;
    });
    if (index === -1) return;
    const state = getState();
    const scene = rigs[0].isChain && state.bilateral
      ? (index === 1 && state.paired ? comparisonStance : stance)?.scene : rigs[index]?.scene;
    if (!scene) return;
    const rect = panes[index].getBoundingClientRect();
    setProjection(rect);
    hit.setFromCamera(new THREE.Vector2(2 * (event.clientX - rect.left) / rect.width - 1,
      1 - 2 * (event.clientY - rect.top) / rect.height), camera);
    const meshes = [];
    scene.traverseVisible(object => { if (object.isMesh && object.userData.structure) meshes.push(object); });
    const hits = hit.intersectObjects(meshes, false);
    const picked = hits.find(result => result.object.material.opacity >= 0.6) ?? hits[0];
    if (picked) onPick(picked.object.userData.structure);
  });

  function setProjection(rect) {
    const spine = getState().motionCase?.region === 'spine';
    const height = rigs[0].isChain ? Math.max(spine ? 6.65 : 5.85, 3.05 * rect.height / rect.width) : Math.max(1.42, 0.74 * rect.height / rect.width);
    const width = height * rect.width / rect.height;
    Object.assign(camera, { left: -width, right: width, top: height, bottom: -height });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function renderPane(scene, pane, labelRigs, bounds, state) {
    const rect = pane.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = rect.left - bounds.left;
    const y = bounds.bottom - rect.bottom;
    renderer.setViewport(x, y, rect.width, rect.height);
    renderer.setScissor(x, y, rect.width, rect.height);
    setProjection(rect);
    renderer.render(scene, camera);
    updateLabels(labelRigs, camera, rect, state);
  }

  function framesFor(state, views, bilateral) {
    const poseState = bilateral && state.hyper ? { ...state, hyper: false } : state;
    return views.map(({ mode, side }) => {
      const supportState = bilateral && side !== state.side && state.activeRestraint ?
        { ...poseState, activeRestraint: null } : poseState;
      const frame = { ...pose(supportState, mode), mode, side };
      if (rigs[0].isChain) frame.linked = stanceLink(state, mode, side);
      return frame;
    });
  }

  function pathBaseline(state, views, bilateral) {
    if (!state.pathLengths) return;
    const key = [state.side, state.topic, state.stanceTask, bilateral].join('/');
    if (key !== baselineKey) {
      const neutral = { ...state, angle: 0, mode: 'Normal', activeRestraint: null, ap: 0, rotation: 0, coronal: 0,
        scenario: null, patellaShift: 0, patellaTilt: 0, fibulaGlide: 0, fibulaTurn: 0 };
      const normal = views.map(({ side }) => ({ side, mode: 'Normal' }));
      if (bilateral) {
        neutral.motionCase = { ...state.motionCase, phase: 0, mode: 'normal' };
        baseline = solveStance(stance, framesFor(neutral, normal, true), neutral).selectedLength;
      } else {
        applyPose(rigs[0], pose(neutral, 'Normal'), state.chain);
        baseline = measureLigaments(rigs[0], state.visible)[state.topic];
      }
      baselineKey = key;
    }
    return baseline;
  }

  function colorSelected(rig, state, lengths) {
    const shape = rig.ligaments[state.topic];
    if (shape) colorRepresentative(shape, lengths[state.topic], state.pathBaseline);
  }

  function draw() {
    if (stage.hidden || document.hidden) return;
    controls.update();
    if (!dirty) return;
    dirty = false;
    const state = getState();
    if (state.motionLab && state.bilateral && !rigs[0].isChain) return;
    const chain = rigs[0].isChain ? 'CKC' : state.chain;
    const bilateral = rigs[0].isChain && state.bilateral;
    const labelRigs = bilateral ? stance.labelRigs : rigs;
    if (labelRigs !== visibleLabelRigs) {
      for (const rig of visibleLabelRigs) {
        for (const label of rig.labels) label.node.hidden = label.leader.hidden = true;
      }
      visibleLabelRigs = labelRigs;
    }
    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const views = bilateral ? ['left', 'right'].map(side => ({
      side, mode: side === state.side ? state.mode : 'Normal',
    })) : (state.compare ? ['Normal', state.mode === 'Correction' ? 'Correction' : 'Dysfunction'] : [state.mode])
      .map(mode => ({ side: state.side, mode }));
    const viewKey = [state.bilateral, state.side, ...views.map(({ mode, side }) => mode + side)].join();
    if (needsPose || renderedViews !== viewKey) {
      const pathReference = pathBaseline(state, views, bilateral);
      lastFrames = framesFor(state, views, bilateral);
      const viewState = { ...state, chain, pathBaseline: pathReference };
      const posedRigs = bilateral ? stance.legs : rigs;
      let lengths, reference, pelvis, selectedLength, normalResult;
      if (bilateral) {
        if (state.paired) {
          if (!comparisonStance) {
            const [model, region, spineModel] = stanceModels;
            comparisonStance = makeStance(model, panes[1], region, spineModel);
          }
          const normalState = { ...viewState, mode: 'Normal', activeRestraint: null,
            motionCase: { ...state.motionCase, mode: 'normal' } };
          const normalFrames = framesFor(normalState, views.map(({ side }) => ({ side, mode: 'Normal' })), true);
          const normal = solveStance(stance, normalFrames, normalState);
          for (const [index, leg] of stance.legs.entries()) {
            const colorState = leg.side === state.side ? normalState : { ...normalState, pathBaseline: undefined };
            colorSelected(leg, colorState, normal.lengths[index]);
          }
          normalResult = { ...normal, frames: normalFrames };
        }
        const activeStance = state.paired ? comparisonStance : stance;
        ({ lengths, reference, pelvis, selectedLength } = solveStance(activeStance, lastFrames, viewState));
        if (state.paired) {
          for (const [index, leg] of activeStance.legs.entries()) {
            const colorState = leg.side === state.side ? viewState : { ...viewState, pathBaseline: undefined };
            colorSelected(leg, colorState, lengths[index]);
          }
        }
      } else {
        lengths = lastFrames.map((frame, index) => {
          const rig = rigs[index];
          applyPose(rig, frame, chain, frame.linked);
          applyVisibility(rig, viewState, frame);
          return measureLigaments(rig, state.visible);
        });
        const normalIndex = lastFrames.findIndex(frame => frame.mode === 'Normal');
        reference = lengths[normalIndex];
        if (normalIndex === -1) {
          const referenceRig = rigs[1];
          applyPose(referenceRig, pose(state, 'Normal'), chain, chainPose(state, 'Normal'));
          reference = measureLigaments(referenceRig, state.visible);
        }
      }
      // Paired scenes already have their own colors and shared start reference.
      if (!state.paired) {
        for (const [index, poseLengths] of lengths.entries()) {
          for (const [id, ligament] of Object.entries(posedRigs[index].ligaments)) {
            if (!(id in poseLengths)) continue;
            const ratio = poseLengths[id] / reference[id];
            const teachingColor = ratio > 1.12 ? 0xec7d6f : ratio > 1.04 ? 0xf4c35d : 0x6dd9a6;
            const color = state.lengthColors ? teachingColor : structures[id].color;
            for (const { mesh } of ligament.ribbons) {
              mesh.material.color.setHex(color);
              if (state.highlight === id) mesh.material.emissive.setHex(color);
            }
          }
        }
      }
      if (state.motionLab && !state.paired) {
        const index = bilateral && state.side === 'right' ? 1 : 0;
        colorSelected(posedRigs[index], viewState, lengths[index]);
      }
      onMetrics(lastFrames, lengths, reference, pelvis, { selectedLength, pathReference, normalResult });
      updateCanvasLabel();
      needsPose = false;
      renderedViews = viewKey;
    }

    if (canvasWidth !== bounds.width || canvasHeight !== bounds.height) {
      canvasWidth = bounds.width;
      canvasHeight = bounds.height;
      renderer.setSize(canvasWidth, canvasHeight, false);
    }
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    if (bilateral) {
      panes[1].hidden = !state.paired;
      if (!state.paired) stance.pane.querySelector('.pane-title').textContent =
        state.stanceTask === 'calfRaise' ? '雙前足接觸 · CKC' : '雙足固定 · CKC';
      renderPane(stance.scene, stance.pane, stance.labelRigs, bounds, state);
      if (state.paired) renderPane(comparisonStance.scene, comparisonStance.pane, comparisonStance.labelRigs, bounds, state);
    } else {
      rigs.forEach((rig, index) => {
        const frame = lastFrames[index];
        rig.pane.hidden = !frame;
        if (!frame) return;
        rig.pane.querySelector('.pane-title').textContent = frame.mode === 'Dysfunction' && state.activeRestraint ?
          state.activeRestraint.label : comparisonTint[frame.mode];
        // Reflect both bones and scene-local guides after the anatomical calculations.
        rig.scene.scale.x = sideSign();
        renderPane(rig.scene, rig.pane, [rig], bounds, state);
      });
    }
    renderer.setScissorTest(false);
  }
  renderer.setAnimationLoop(draw);
  return { setView, mirrorView, showModel, refresh() { needsPose = true; dirty = true; } };
}
