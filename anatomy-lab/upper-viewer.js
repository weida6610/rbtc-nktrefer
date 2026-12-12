import { colorRepresentative } from './motion-length.js';
import * as THREE from './lib/three.js';
import { litScene, makeLigament, material } from './viewer.js';
import { upperTasks, upperTissues } from './data/upper-model.js';
import { upperPose } from './data/upper-kinematics.js';
import { carpals, wristTissues } from './data/regional-kinematics.js';

const vec = values => new THREE.Vector3(...values);
const axes = { front: [0, 0.16, 1], side: [-1, 0.21, 0.04], posterior: [-0.11, 0.16, -1] };

function cylinder(radius, length, surface) {
  const sides = 32;
  const points = [-length / 2, 0, 0, length / 2, 0, 0];
  const faces = [];
  for (let i = 0; i < sides; i++) {
    const angle = i * 2 * Math.PI / sides;
    const y = radius * Math.cos(angle), z = radius * Math.sin(angle);
    points.push(-length / 2, y, z, length / 2, y, z);
    const a = i * 2 + 2, b = ((i + 1) % sides) * 2 + 2;
    faces.push(a, a + 1, b, b, a + 1, b + 1, 0, b, a, 1, a + 1, b + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, surface);
}

function equipment(scene) {
  const metal = material(0x89a3ac, 0.53);
  const plate = material(0x32545d);
  const gripSurface = material(0x6a949c);
  const marker = material(0xffe4b2);
  const bar = new THREE.Group();
  bar.add(cylinder(0.10, 6.15, metal));
  for (const sign of [-1, 1]) {
    const end = cylinder(0.19, 0.38, plate);
    end.position.x = sign * 2.91;
    bar.add(end);
  }
  function dumbbell(length) {
    const result = new THREE.Group();
    result.add(cylinder(0.103, length, gripSurface));
    for (const sign of [-1, 1]) {
      const weight = cylinder(0.33, 0.28, plate);
      const ring = cylinder(0.21, 0.032, metal);
      weight.position.x = sign * (length / 2 - 0.075);
      ring.position.x = sign * (length / 2 + 0.076);
      result.add(weight, ring);
    }
    return result;
  }
  const pair = { right: dumbbell(1.07), left: dumbbell(1.07) };
  const single = dumbbell(1.60);
  const contacts = new THREE.Group();
  for (const side of Object.keys(pair)) {
    const sleeve = cylinder(0.113, 0.07, marker);
    sleeve.name = side;
    contacts.add(sleeve);
  }
  const benchPoints = [
    -1.28, -0.91, -2.20, 1.28, -0.91, -2.20, 1.28, -0.91, 2.55, -1.28, -0.91, 2.55,
    -1.28, -1.10, -2.20, 1.28, -1.10, -2.20, 1.28, -1.10, 2.55, -1.28, -1.10, 2.55,
  ];
  const benchGeometry = new THREE.BufferGeometry();
  benchGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(benchPoints), 3));
  benchGeometry.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5,
    2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  benchGeometry.computeVertexNormals();
  const bench = new THREE.Mesh(benchGeometry, plate);
  scene.add(bar, single, pair.right, pair.left, contacts, bench);
  return (style, hands) => {
    bar.visible = contacts.visible = style === 'bar';
    single.visible = bench.visible = style === 'single';
    const center = hands.right.clone().lerp(hands.left, 0.5);
    bar.position.copy(center);
    single.position.copy(center);
    for (const [side, dumbbell] of Object.entries(pair)) {
      dumbbell.visible = style === 'pair';
      dumbbell.position.copy(hands[side]);
      contacts.getObjectByName(side).position.copy(hands[side]);
    }
  };
}

// The four fingers wrap the grip at the knuckles and interphalangeal joints.
const fingers = [
  [[15, [-2.86, -4.78, 0.58]], [19, [-2.98, -5.09, 0.74]], [24, [-3.04, -5.25, 0.92]]],
  [[16, [-2.65, -4.76, 0.61]], [20, [-2.71, -5.13, 0.79]], [25, [-2.76, -5.33, 1.00]]],
  [[17, [-2.48, -4.73, 0.59]], [21, [-2.48, -5.07, 0.80]], [26, [-2.49, -5.26, 1.00]]],
  [[18, [-2.32, -4.66, 0.60]], [22, [-2.26, -4.93, 0.76]], [27, [-2.23, -5.12, 0.90]]],
];

function addHands(group, geometry, surface) {
  const curling = new Set(fingers.flatMap(finger => finger.map(([id]) => id)));
  for (let id = 1; id <= 27; id++) {
    const name = 'hand_' + id;
    if (!curling.has(id) && !(name in carpals)) group.add(new THREE.Mesh(geometry[name], surface));
  }
  for (const finger of fingers) {
    let parent = group;
    let previous = new THREE.Vector3();
    for (const [i, [id, joint]] of finger.entries()) {
      const pivot = vec(joint);
      const hinge = new THREE.Group();
      hinge.position.copy(pivot).sub(previous);
      hinge.rotation.x = THREE.MathUtils.degToRad(i === 0 ? -37 : -18);
      const bone = new THREE.Mesh(geometry['hand_' + id], surface);
      bone.position.copy(pivot).negate();
      hinge.add(bone);
      parent.add(hinge);
      previous = pivot;
      parent = hinge;
    }
  }
}

function upperRig(scene, model) {
  const torso = new THREE.Group();
  scene.add(torso);
  const solid = material(0xe4d1ad);
  const selected = material(0xf6e2bc);
  const opposite = material(0xb8c3bc);
  const trunk = material(0xbcc5ba);
  const geometry = {};
  model.traverse(node => {
    if (node.isMesh) {
      node.geometry.computeVertexNormals();
      geometry[node.name] = node.geometry;
    }
  });
  for (const [id, mesh] of Object.entries(geometry)) {
    if (id.startsWith('thoracic_') || ['manubrium', 'sternum', 'xiphoid'].includes(id)) {
      torso.add(new THREE.Mesh(mesh, trunk));
    }
    if (id.startsWith('rib_')) {
      const right = new THREE.Mesh(mesh, trunk);
      const left = new THREE.Mesh(mesh, trunk);
      left.scale.x = -1;
      torso.add(right, left);
    }
  }
  const arms = {};
  for (const side of ['right', 'left']) {
    const root = new THREE.Group();
    root.scale.x = side === 'left' ? -1 : 1;
    torso.add(root);
    const groups = {};
    for (const name of ['torso', 'clavicle', 'scapula', 'humerus', 'ulna', 'radius', 'hand']) {
      const group = new THREE.Group();
      groups[name] = group;
      root.add(group);
      if (geometry[name]) group.add(new THREE.Mesh(geometry[name], solid));
    }
    addHands(groups.hand, geometry, solid);
    for (const name of Object.keys(carpals)) {
      const carpal = new THREE.Group();
      carpal.add(new THREE.Mesh(geometry[name], solid));
      groups.hand.add(carpal);
      groups[name] = carpal;
    }
    arms[side] = groups;
  }
  arms.left.oppositeClavicle = arms.right.clavicle;
  arms.right.oppositeClavicle = arms.left.clavicle;
  function put(object, pose) {
    object.position.copy(pose.position);
    object.quaternion.copy(pose.rotation);
  }
  return {
    torso,
    arms,
    apply(pose, activeSide, opacity) {
      for (const surface of [selected, opposite, trunk]) {
        surface.opacity = opacity;
        surface.transparent = opacity < 1;
        surface.depthWrite = opacity === 1;
      }
      put(torso, pose.torso);
      for (const [side, arm] of Object.entries(pose.arms)) {
        const surface = side === activeSide ? selected : opposite;
        for (const [name, binding] of Object.entries(arm.bones)) {
          const group = arms[side][name];
          put(group, binding);
          group.traverse(child => {
            if (child.isMesh) child.material = surface;
          });
        }
      }
      torso.updateMatrixWorld(true);
    },
  };
}

function exerciseScene(model) {
  const scene = litScene();
  const rig = upperRig(scene, model);
  const setEquipment = equipment(scene);
  const tissues = Object.fromEntries(Object.entries({ ...upperTissues, ...wristTissues }).map(([id, spec]) => [id, makeLigament(id, scene, spec)]));
  const guideSurface = new THREE.MeshBasicMaterial({ color: 0x8cddee, depthTest: false });
  const guideGeometry = new THREE.SphereGeometry(0.065, 10, 8);
  const joints = ['shoulder', 'elbow', 'wrist'];
  const guides = joints.map(() => new THREE.Mesh(guideGeometry, guideSurface));
  for (const guide of guides) {
    guide.renderOrder = 12;
    scene.add(guide);
  }

  function apply(state, pose, normal, baseline) {
    const { task, tissue, side, opacity, markers, reference } = state;
    rig.apply(pose, side, opacity);
    setEquipment(upperTasks[task].equipment, pose.hands);
    for (const [id, shape] of Object.entries(tissues)) {
      for (const { mesh } of shape.ribbons) {
        mesh.visible = id === tissue;
        mesh.renderOrder = 3;
      }
      for (const marker of shape.markers) marker.visible = id === tissue && markers;
    }
    const shape = tissues[tissue];
    const length = shape.update({ groups: rig.arms[side] });
    colorRepresentative(shape, length, baseline);
    for (const [i, name] of joints.entries()) {
      guides[i].visible = reference && pose !== normal;
      if (!guides[i].visible) continue;
      const point = normal.arms[side][name].clone();
      if (side === 'left') point.x *= -1;
      guides[i].position.copy(point.applyQuaternion(normal.torso.rotation).add(normal.torso.position));
    }
    return length;
  }

  return { scene, apply };
}

export async function createUpperViewer(stage, panes) {
  const glb = new URL('./assets/upper.glb', import.meta.url);
  const model = (await new THREE.GLTFLoader().loadAsync(glb.href)).scene;
  const primary = exerciseScene(model);
  let secondary, baselineKey, baseline;
  let paired = false;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.domElement.setAttribute('aria-label', '同一胸廓、左右肩帶、肘與腕的動作模型');
  stage.prepend(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 65);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minZoom = 0.68;
  controls.maxZoom = 5;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  let task = 'pushup';
  let width, height;
  let dirty = true;

  function setView(taskId, view, side) {
    task = taskId;
    const exercise = upperTasks[task];
    const bearing = vec(axes[view] ?? exercise.camera);
    if (side === 'left') bearing.x *= -1;
    controls.target.set(...exercise.frame);
    camera.position.copy(bearing.normalize().multiplyScalar(19).add(controls.target));
    camera.zoom = 1;
    controls.update();
    dirty = true;
  }

  function render(state) {
    const { task, phase, tissue, mode, side, pathLengths, exaggeration } = state;
    paired = Boolean(state.paired && panes);
    if (panes) panes[1].hidden = !paired;
    const pose = upperPose(task, phase, tissue, mode, side, exaggeration);
    const normal = mode === 'normal' ? pose : upperPose(task, phase, tissue, 'normal', side);
    const key = [task, tissue, side].join('/');
    if (pathLengths && key !== baselineKey) {
      baseline = primary.apply(state, upperPose(task, 0, tissue, 'normal', side), normal);
      baselineKey = key;
    }
    const pathReference = pathLengths ? baseline : undefined;
    let length, normalLength;
    if (paired) {
      secondary ??= exerciseScene(model);
      normalLength = primary.apply(state, normal, normal, pathReference);
      length = secondary.apply(state, pose, normal, pathReference);
    } else {
      length = primary.apply(state, pose, normal, pathReference);
    }
    dirty = true;
    return { current: pose.arms[side].angles, normal: normal.arms[side].angles, length, normalLength, pathReference };
  }

  function drawScene(scene, rect, bounds) {
    if (!rect.width || !rect.height) return;
    const framing = upperTasks[task];
    const halfHeight = Math.max(framing.size, (framing.halfWidth ?? 3.89) * rect.height / rect.width);
    const halfWidth = halfHeight * rect.width / rect.height;
    Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight });
    camera.updateProjectionMatrix();
    const x = rect.left - bounds.left, y = bounds.bottom - rect.bottom;
    renderer.setViewport(x, y, rect.width, rect.height);
    renderer.setScissor(x, y, rect.width, rect.height);
    renderer.render(scene, camera);
  }

  controls.addEventListener('change', () => { dirty = true; });
  new ResizeObserver(() => { dirty = true; }).observe(stage);
  renderer.setAnimationLoop(() => {
    if (stage.hidden || document.hidden) return;
    controls.update();
    if (!dirty) return;
    dirty = false;
    if (width !== stage.clientWidth || height !== stage.clientHeight) {
      width = stage.clientWidth;
      height = stage.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
    }
    if (!width || !height) return;
    const bounds = stage.getBoundingClientRect();
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    drawScene(primary.scene, paired ? panes[0].getBoundingClientRect() : bounds, bounds);
    if (paired) drawScene(secondary.scene, panes[1].getBoundingClientRect(), bounds);
    renderer.setScissorTest(false);
  });
  setView(task, 'oblique', 'right');
  return { setView, render };
}
