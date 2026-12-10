import { colorRepresentative } from './motion-length.js';
import * as THREE from './lib/three.js';
import { litScene, makeLigament, material } from './viewer.js';
import {
  ankleFrames, ankleTissues, carpals, spineFrames, spineTissues, upperLocalFrames, vector, wristTissues,
} from './data/regional-kinematics.js';
import { upperTissues } from './data/upper-model.js';

const headings = {
  anterior: [0, 0.15, 1], posterior: [0.12, 0.10, -1], lateral: [-1, 0.11, 0.13],
  oblique: [-0.67, 0.21, 1],
};
const framing = {
  ankle: { center: [0, -3.46, 0.30], height: 1.54, width: 1.1 },
  spine: { center: [0.74, 5.55, -0.14], height: 1.99, width: 1.05 },
  arm: { center: [-1.80, 0.12, 0.06], height: 5.05, width: 4.7 },
  elbow: { center: [-2.05, -1.65, 0.73], height: 3.65, width: 2.8 },
  wrist: { center: [-2.48, -3.94, 0.41], height: 1.34, width: 0.88 },
  forearmRotation: { center: [-2.41, -1.24, 1.55], height: 1.92, width: 2.35 },
  wristRotation: { center: [-2.47, -1.20, 2.15], height: 1.18, width: 1.05 },
};
const elbowTopics = new Set(['UCL', 'RCL', 'annular']);

function grouped(category, name) {
  if (category === 'ankle') {
    if (/^(tibia|fibula)_cut$/.test(name)) return null;
    return ['tibia', 'fibula', 'talus', 'calcaneus'].includes(name) ? name : 'foot';
  }
  if (category === 'upper' && name.startsWith('hand_')) return name in carpals ? name : 'hand';
  return name;
}

export async function createRegionalViewer(stage, category) {
  const model = (await new THREE.GLTFLoader().loadAsync(new URL('./assets/' + category + '.glb', import.meta.url).href)).scene;
  const scene = litScene();
  const root = new THREE.Group();
  const groups = {};
  const bone = material(0xe9d7b5);
  const backgroundBone = material(0xb4c4bf);
  scene.add(root);
  const addGroup = id => {
    const group = new THREE.Group();
    root.add(group);
    groups[id] = group;
    return group;
  };
  model.traverse(object => {
    if (!object.isMesh) return;
    const id = grouped(category, object.name);
    if (!id) return;
    object.geometry.computeVertexNormals();
    (groups[id] ?? addGroup(id)).add(new THREE.Mesh(object.geometry, bone));
  });
  if (category === 'upper') {
    addGroup('torso');
    const opposite = addGroup('oppositeClavicle');
    opposite.scale.x = -1;
    opposite.add(new THREE.Mesh(model.getObjectByName('clavicle').geometry, backgroundBone));
    const trunk = ['manubrium', 'sternum', 'xiphoid'];
    for (const id of Object.keys(groups)) {
      if (!id.startsWith('thoracic_') && !id.startsWith('rib_') && !trunk.includes(id)) continue;
      const group = groups[id];
      for (const mesh of [...group.children]) {
        mesh.material = backgroundBone;
        if (id.startsWith('rib_')) {
          const other = new THREE.Mesh(mesh.geometry, backgroundBone);
          other.scale.x = -1;
          group.add(other);
        }
      }
    }
  }

  const specs = category === 'ankle' ? ankleTissues
    : category === 'spine' ? spineTissues('right') : { ...upperTissues, ...wristTissues };
  const ribbons = Object.fromEntries(Object.entries(specs).map(([id, spec]) => [id, makeLigament(id, scene, spec)]));
  if (category === 'spine') ribbons.transverseLeft = makeLigament('intertransverse', scene, spineTissues('left').intertransverse);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.domElement.setAttribute('aria-label', '韌帶與骨骼局部運動 3D 模型');
  stage.prepend(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const orbit = new THREE.OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.minZoom = 0.65;
  orbit.maxZoom = 4.3;
  orbit.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  let frame = framing[category] ?? framing.arm;
  let width, height;
  let dirty = true;

  function setView(view, state, demo) {
    const rotationDemo = category === 'upper' && demo?.end.roll !== undefined;
    const wrist = state.topic in wristTissues;
    const type = category !== 'upper' ? category : rotationDemo ? (wrist ? 'wristRotation' : 'forearmRotation')
      : wrist ? 'wrist' : elbowTopics.has(state.topic) ? 'elbow' : 'arm';
    frame = framing[type];
    const aim = vector(frame.center);
    const bearing = rotationDemo && view === 'oblique' ? [-1, 0.69, 0.53] : headings[view] ?? headings.oblique;
    const direction = vector(bearing);
    if (category !== 'spine' && state.side === 'left') {
      aim.x *= -1;
      direction.x *= -1;
    }
    orbit.target.copy(aim);
    camera.position.copy(direction.normalize().multiplyScalar(17).add(aim));
    camera.zoom = 1;
    orbit.update();
    dirty = true;
  }

  function render(state, settings, baseline) {
    const { topic, side, opacity, markers } = state;
    if (category !== 'spine') root.scale.x = side === 'left' ? -1 : 1;
    for (const surface of [bone, backgroundBone]) {
      surface.opacity = opacity;
      surface.transparent = opacity < 1;
      surface.depthWrite = opacity === 1;
    }
    const wrist = Object.hasOwn(wristTissues, topic);
    const frames = category === 'spine' ? spineFrames({ ...settings, side })
      : category === 'ankle' ? ankleFrames(settings) : upperLocalFrames(topic, settings, wrist);
    for (const [id, binding] of Object.entries(frames)) {
      groups[id].position.copy(binding.position);
      groups[id].quaternion.copy(binding.rotation);
    }
    if (category === 'upper') {
      for (const [id, group] of Object.entries(groups)) {
        const hand = id === 'hand' || id.startsWith('hand_');
        group.visible = wrist ? hand || id === 'radius' || id === 'ulna' : true;
      }
    }
    root.updateMatrixWorld(true);
    const active = topic === 'intertransverse' && side === 'left' ? 'transverseLeft' : topic;
    for (const [id, shape] of Object.entries(ribbons)) {
      for (const { mesh } of shape.ribbons) {
        mesh.visible = id === active;
        mesh.renderOrder = 4;
      }
      for (const marker of shape.markers) marker.visible = id === active && markers;
    }
    const length = ribbons[active].update({ groups });
    colorRepresentative(ribbons[active], length, baseline);
    dirty = true;
    return length;
  }

  orbit.addEventListener('change', () => { dirty = true; });
  new ResizeObserver(() => { dirty = true; }).observe(stage);
  renderer.setAnimationLoop(() => {
    if (stage.hidden || document.hidden) return;
    orbit.update();
    if (!dirty) return;
    dirty = false;
    if (width !== stage.clientWidth || height !== stage.clientHeight) {
      width = stage.clientWidth;
      height = stage.clientHeight;
      if (width && height) renderer.setSize(width, height, false);
    }
    if (!width || !height) return;
    const vertical = Math.max(frame.height, frame.width * height / width);
    const horizontal = vertical * width / height;
    Object.assign(camera, { left: -horizontal, right: horizontal, top: vertical, bottom: -vertical });
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  });
  return { setView, render };
}
