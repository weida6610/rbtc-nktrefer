import * as THREE from './lib/three.js';
import { motion, structures, pose } from './data/kinematics.js';

const vec = coordinates => new THREE.Vector3(...coordinates);
const lateralAxis = vec([1, 0, 0]);
const upAxis = vec([0, 1, 0]);
const anterior = vec([0, 0, 1]);
const origin = vec([0, 0, 0]);
const patellaCenter = vec([-0.089, -0.12, 0.367]);
const views = { oblique: [-0.64, 0.22, 1], anterior: [0, 0, 1], posterior: [0, 0, -1], medial: [1, 0, 0], lateral: [-1, 0, 0] };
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

function makeLigament(key, scene) {
  const spec = structures[key];
  const mesh = ribbonMesh(18, 10, material(spec.color, 0.5));
  const markerMaterial = new THREE.MeshBasicMaterial({ color: spec.color, depthTest: false });
  const markerGeometry = new THREE.SphereGeometry(0.021, 12, 8);
  const markers = [new THREE.Mesh(markerGeometry, markerMaterial), new THREE.Mesh(markerGeometry, markerMaterial)];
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
  const localStart = vec(spec.femur);
  const localEnd = vec(spec.tibia);
  return {
    mesh, markers, label,
    update(femur, tibia) {
      start.copy(localStart).applyMatrix4(femur.matrixWorld);
      end.copy(localEnd).applyMatrix4(tibia.matrixWorld);
      control.copy(start).lerp(end, 0.5).addScaledVector(forward.copy(anterior).transformDirection(femur.matrixWorld), spec.bend);
      markers[0].position.copy(start);
      markers[1].position.copy(end);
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
        width.crossVectors(tangent, anterior).normalize();
        if (width.lengthSq() < 0.0001) width.crossVectors(tangent, lateralAxis).normalize();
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

function makeRig(model, pane) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff5e4, 0x648190, 2.1));
  const key = new THREE.DirectionalLight(0xfff3db, 2.4);
  key.position.set(-2, 3, 4);
  const rim = new THREE.DirectionalLight(0x9fd9ec, 1.45);
  rim.position.set(3, 1, -3);
  scene.add(key, rim);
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
  const ligaments = Object.fromEntries(['ACL', 'PCL'].map(id => [id, makeLigament(id, scene)]));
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
  scene.add(glideArrow, spinGuide);
  const labels = Object.entries(structures).map(([id, spec]) => {
    const node = document.createElement('span');
    node.className = 'anatomy-label';
    node.dataset.structure = id;
    node.textContent = id === 'ACL' || id === 'PCL' ? id : spec.name;
    const leader = document.createElement('i');
    leader.className = 'label-leader';
    leader.setAttribute('aria-hidden', 'true');
    pane.append(leader, node);
    return { id, node, leader, anchor: vec(spec.anchor ?? spec.center ?? [0, 0, 0]) };
  });
  return { scene, femur, tibia, patella, groups, ligaments, labels, pane, glideArrow, biasArrow, spinGuide, spinTips: [left, right] };
}

const transform = new THREE.Matrix4();
const rotation = new THREE.Quaternion();
const axialRotation = new THREE.Quaternion();
const displacement = new THREE.Vector3();
const scale = vec([1, 1, 1]);
const deg = THREE.MathUtils.degToRad;

function applyPose(rig, frame, chain) {
  // Invert the same relative transform when the tibia is the reference.
  const { femur, tibia, patella } = rig;
  displacement.set(0, 0.018 * Math.sin(deg(frame.angle)), frame.glide + frame.bias);
  rotation.setFromAxisAngle(lateralAxis, deg(frame.angle));
  axialRotation.setFromAxisAngle(upAxis, deg(frame.spin));
  rotation.multiply(axialRotation);
  transform.compose(displacement, rotation, scale);
  femur.position.set(0, 0, 0);
  femur.quaternion.identity();
  tibia.position.set(0, 0, 0);
  tibia.quaternion.identity();
  if (chain === 'OKC') transform.decompose(tibia.position, tibia.quaternion, tibia.scale);
  else transform.invert().decompose(femur.position, femur.quaternion, femur.scale);
  const flex = Math.max(0, Math.min(1, frame.angle / motion.flexionLimit));
  patella.position.copy(patellaCenter).add(vec([0.035 * flex, -0.255 * flex, -0.110 * flex ** 1.5]));
  patella.rotation.x = deg(56 * flex);
  rig.scene.updateMatrixWorld(true);
}

function applyVisibility(rig, state, frame) {
  for (const [id, group] of Object.entries(rig.groups)) {
    group.visible = state.visible[id];
    group.traverse(object => {
      if (!object.isMesh) return;
      const surface = object.material;
      const isBone = !!boneColors[id];
      const opacity = isBone ? state.boneOpacity : 1;
      surface.color.copy(object.userData.baseColor);
      if (state.highlight === id) surface.color.lerp(new THREE.Color(0xffc46d), 0.75);
      surface.transparent = opacity < 1;
      surface.depthWrite = opacity === 1;
      surface.opacity = opacity;
      object.renderOrder = opacity === 1 ? 0 : 4;
    });
  }
  for (const [id, ligament] of Object.entries(rig.ligaments)) {
    ligament.mesh.visible = state.visible[id];
    ligament.markers.forEach(marker => { marker.visible = state.visible[id] && state.attachments; });
    const opacity = state.ligamentOpacity[id];
    const surface = ligament.mesh.material;
    surface.transparent = opacity < 1;
    surface.opacity = opacity;
    surface.depthWrite = opacity === 1;
    surface.emissive.setHex(state.highlight === id ? structures[id].color : 0);
    surface.emissiveIntensity = 0.25;
    ligament.mesh.renderOrder = opacity < 1 ? 5 : 0;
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
  femur: 1, tibia: 1, patella: 1, ACL: -1, PCL: 1, fibula: -1, medialMeniscus: 1, lateralMeniscus: -1,
};

function updateLabels(rig, camera, rect, state) {
  const projected = new THREE.Vector3();
  const candidates = { left: [], right: [] };
  for (const item of rig.labels) {
    const { id, node, leader, anchor } = item;
    const ligament = rig.ligaments[id];
    const meniscus = id.endsWith('Meniscus');
    const display = state.visible[id] && (ligament ? state.ligamentLabels : state.boneLabels) &&
      (!meniscus || state.highlight === id);
    if (ligament) projected.copy(ligament.label);
    else projected.copy(anchor).applyMatrix4(rig.groups[id].matrixWorld);
    projected.project(camera);
    const onScreen = Math.abs(projected.x) < 0.92 && Math.abs(projected.y) < 0.92 && Math.abs(projected.z) < 1;
    node.hidden = leader.hidden = !(display && onScreen);
    if (node.hidden) continue;
    const x = (projected.x + 1) * rect.width / 2;
    const y = (1 - projected.y) * rect.height / 2;
    const side = labelSides[id] < 0 ? 'left' : 'right';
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
  renderer.domElement.setAttribute('aria-label', '右膝可旋轉 3D 模型');
  stage.prepend(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.minZoom = 0.52;
  controls.maxZoom = 3.6;
  const model = await new THREE.GLTFLoader().loadAsync(new URL('./assets/right-knee.glb', import.meta.url).href);
  model.scene.traverse(object => { if (object.isMesh) object.geometry.computeVertexNormals(); });
  const rigs = panes.map(pane => makeRig(model.scene, pane));
  const hit = new THREE.Raycaster();
  let canvasWidth = 0;
  let canvasHeight = 0;
  let dirty = true;
  let needsPose = true;
  let renderedModes = [];
  let down;
  let lastFrames = [];
  let values = [];

  function setView(view = 'oblique') {
    controls.target.set(0, -0.075, -0.035);
    camera.position.copy(vec(views[view] ?? views.oblique).normalize().multiplyScalar(6).add(controls.target));
    camera.zoom = 1;
    controls.update();
    dirty = true;
  }
  setView();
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
    const rig = rigs[index];
    const rect = rig.pane.getBoundingClientRect();
    setProjection(rect);
    hit.setFromCamera(new THREE.Vector2(2 * (event.clientX - rect.left) / rect.width - 1,
      1 - 2 * (event.clientY - rect.top) / rect.height), camera);
    const meshes = [];
    for (const group of Object.values(rig.groups)) {
      if (group.visible) group.traverse(object => { if (object.isMesh) meshes.push(object); });
    }
    for (const [id, item] of Object.entries(rig.ligaments)) {
      item.mesh.userData.structure = id;
      if (item.mesh.visible) meshes.push(item.mesh);
    }
    const hits = hit.intersectObjects(meshes, false);
    const picked = hits.find(result => result.object.material.opacity >= 0.6) ?? hits[0];
    if (picked) onPick(picked.object.userData.structure);
  });

  function setProjection(rect) {
    const height = Math.max(1.42, 0.74 * rect.height / rect.width);
    const width = height * rect.width / rect.height;
    Object.assign(camera, { left: -width, right: width, top: height, bottom: -height });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function draw() {
    controls.update();
    if (!dirty || document.hidden) return;
    dirty = false;
    const state = getState();
    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const modes = state.compare ? ['Normal', state.mode === 'Correction' ? 'Correction' : 'Dysfunction'] : [state.mode];
    if (needsPose || renderedModes.join() !== modes.join()) {
      lastFrames = modes.map(mode => pose(state, mode));
      values = lastFrames.map((frame, index) => {
        const rig = rigs[index];
        applyPose(rig, frame, state.chain);
        applyVisibility(rig, state, frame);
        return Object.fromEntries(Object.entries(rig.ligaments).map(([id, ligament]) => [id, ligament.update(rig.femur, rig.tibia)]));
      });
      const referenceRig = rigs[modes.length === 1 ? 1 : 0];
      if (modes.length === 1) {
        applyPose(referenceRig, pose(state, 'Normal'), state.chain);
      }
      const reference = modes.length === 2 ? values[0] :
        Object.fromEntries(Object.entries(referenceRig.ligaments).map(([id, ligament]) => [id, ligament.update(referenceRig.femur, referenceRig.tibia)]));
      for (const [index, lengths] of values.entries()) {
        for (const [id, ligament] of Object.entries(rigs[index].ligaments)) {
          const ratio = lengths[id] / reference[id];
          const teachingColor = ratio > 1.12 ? 0xec7d6f : ratio > 1.04 ? 0xf4c35d : 0x6dd9a6;
          const color = state.lengthColors ? teachingColor : structures[id].color;
          ligament.mesh.material.color.setHex(color);
          if (state.highlight === id) ligament.mesh.material.emissive.setHex(color);
        }
      }
      onMetrics(lastFrames, values, reference);
      needsPose = false;
      renderedModes = modes;
    }

    if (canvasWidth !== bounds.width || canvasHeight !== bounds.height) {
      canvasWidth = bounds.width;
      canvasHeight = bounds.height;
      renderer.setSize(canvasWidth, canvasHeight, false);
    }
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    rigs.forEach((rig, index) => {
      const mode = modes[index];
      rig.pane.hidden = !mode;
      if (!mode) return;
      rig.pane.querySelector('.pane-title').textContent = comparisonTint[mode];
      const rect = rig.pane.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = rect.left - bounds.left;
      const y = bounds.bottom - rect.bottom;
      renderer.setViewport(x, y, rect.width, rect.height);
      renderer.setScissor(x, y, rect.width, rect.height);
      setProjection(rect);
      renderer.render(rig.scene, camera);
      updateLabels(rig, camera, rect, state);
    });
    renderer.setScissorTest(false);
  }
  renderer.setAnimationLoop(draw);
  return { setView, refresh() { needsPose = true; dirty = true; } };
}
