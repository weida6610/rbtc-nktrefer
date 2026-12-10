import { colorRepresentative } from './motion-length.js';
import * as THREE from './lib/three.js';
import { litScene, makeLigament, material } from './viewer.js';
import { chainLandmarks } from './data/lower-chain.js';
import { pelvisTissues } from './data/pelvis-model.js';

const vec = values => new THREE.Vector3(...values);
const x = vec([1, 0, 0]);
const y = vec([0, 1, 0]);
const z = vec([0, 0, 1]);
const hipPivot = vec(chainLandmarks.hip);
const sacrumPivot = vec([0.74, 4.85, -0.43]);
const lumbarPivot = vec([0.74, 5.20, -0.13]);
const midline = chainLandmarks.pelvisMidline;
const heading = { oblique: [-0.85, 0.26, 1], anterior: [-0.18, 0.05, 1], posterior: [-0.18, 0.05, -1], lateral: [-1, 0.06, 0.18] };
const angle = THREE.MathUtils.degToRad;

function pivotBone(bone, pivot, rotation) {
  bone.quaternion.copy(rotation);
  bone.position.copy(pivot).sub(pivot.clone().applyQuaternion(rotation));
}

const orientation = new THREE.Quaternion();
const turn = new THREE.Quaternion();

export function applyPelvicPose(bones, frame) {
  pivotBone(bones.femur, hipPivot, orientation.setFromAxisAngle(x, -angle(frame.flexion))
    .multiply(turn.setFromAxisAngle(z, -angle(frame.abduction)))
    .multiply(turn.setFromAxisAngle(y, -angle(frame.external))));
  bones.pelvis_right.position.y = frame.pubicShear;
  bones.femur.position.y += frame.pubicShear;
  pivotBone(bones.sacrum, sacrumPivot, orientation.setFromAxisAngle(x, angle(frame.nutation)));
  pivotBone(bones.lumbar, lumbarPivot, orientation.setFromAxisAngle(z, -angle(frame.lumbarBend))
    .multiply(turn.setFromAxisAngle(y, angle(frame.lumbarTurn))));
}

export async function createPelvisViewer(stage) {
  const model = (await new THREE.GLTFLoader().loadAsync(new URL('./assets/pelvis.glb', import.meta.url).href)).scene;
  const scene = litScene();
  const root = new THREE.Group();
  scene.add(root);
  const bones = Object.fromEntries(['pelvis_right', 'pelvis_left', 'sacrum', 'lumbar', 'femur'].map(id => [id, new THREE.Group()]));
  const oppositeFemur = new THREE.Group();
  oppositeFemur.scale.x = -1;
  oppositeFemur.position.x = 2 * midline;
  const boneSurface = material(0xe8d7b8);
  const cutSurface = material(0xb69c78);
  bones.sacrum.userData.color = 0xd8c6a7;
  root.add(...Object.values(bones), oppositeFemur);
  for (const [id, parent] of Object.entries(bones)) {
    const geometry = model.getObjectByName(id).geometry;
    geometry.computeVertexNormals();
    const surface = parent.userData.color ? material(parent.userData.color) : boneSurface;
    parent.add(new THREE.Mesh(geometry, surface));
    if (id === 'femur') {
      const cut = model.getObjectByName('femur_cut').geometry;
      cut.computeVertexNormals();
      parent.add(new THREE.Mesh(cut, cutSurface));
      oppositeFemur.add(new THREE.Mesh(geometry, surface), new THREE.Mesh(cut, cutSurface));
    }
  }
  const boneMeshes = [...Object.values(bones), oppositeFemur].flatMap(bone => bone.children);
  const tissues = Object.fromEntries(Object.entries(pelvisTissues).map(([id, spec]) => [id, makeLigament(id, root, spec)]));
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.setClearColor(0, 0);
  renderer.domElement.setAttribute('aria-label', '骨盆、L5 與左右股骨近端 3D 模型');
  stage.prepend(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  controls.minZoom = 0.65;
  controls.maxZoom = 3.8;

  let active = 'inguinal';
  let side = 'right';
  let width, height;
  let dirty = true;

  function setView(view) {
    const vector = vec(heading[view] ?? heading.anterior);
    if (side === 'left') vector.x *= -1;
    controls.target.set(midline, 4.13, 0);
    camera.position.copy(vector.normalize().multiplyScalar(16).add(controls.target));
    camera.zoom = 1;
    controls.update();
    dirty = true;
  }

  function setLayers(id, selectedSide, opacity, attachments) {
    active = id;
    side = selectedSide;
    for (const object of boneMeshes) {
      const surface = object.material;
      surface.opacity = opacity;
      surface.transparent = opacity < 1;
      surface.depthWrite = opacity === 1;
      object.renderOrder = opacity < 1 ? 2 : 0;
    }
    for (const [key, tissue] of Object.entries(tissues)) {
      for (const { mesh } of tissue.ribbons) {
        mesh.visible = key === active;
        mesh.renderOrder = 3;
      }
      for (const marker of tissue.markers) marker.visible = key === active && attachments;
    }
    dirty = true;
  }

  function apply(frame, baseline) {
    root.scale.x = 1;
    root.position.x = 0;
    applyPelvicPose(bones, frame);
    root.updateMatrixWorld(true);
    const shape = tissues[active];
    const length = shape.update({ groups: bones });
    colorRepresentative(shape, length, baseline);
    if (side === 'left') {
      root.scale.x = -1;
      root.position.x = 2 * midline;
    }
    dirty = true;
    return length;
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
      const halfHeight = Math.max(2.04, 1.67 * height / width);
      const halfWidth = halfHeight * width / height;
      Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight });
      renderer.setSize(width, height, false);
    }
    if (!width || !height) return;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  });
  setView('anterior');
  return { apply, setView, setLayers };
}
