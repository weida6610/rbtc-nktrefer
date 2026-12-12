import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { upperPose } from '../anatomy-lab/data/upper-kinematics.js';
import { branches, localMotions, regions } from '../anatomy-lab/data/motion-catalog.js';
import { structures } from '../anatomy-lab/data/kinematics.js';
import { GLTFLoader, Vector3 } from '../anatomy-lab/lib/three.js';

const topics = region => branches[region].flat(Infinity).filter(id => localMotions[id]);
const sides = ['left', 'right'];
let normalChecks = 0;
for (const task of regions.upper.tasks) {
  for (const phase of [0, 0.25, 0.5, 0.75, 1]) {
    const reference = upperPose(task, phase, 'GH', 'normal', 'right');
    for (const topic of topics('upper')) {
      for (const side of sides) {
        const pose = upperPose(task, phase, topic, 'normal', side);
        for (const arm of sides) {
          for (const [id, bone] of Object.entries(pose.arms[arm].bones)) {
            const expected = reference.arms[arm].bones[id];
            assert.ok(bone.position.distanceTo(expected.position) < 1e-9, [task, phase, topic, arm, id].join('/'));
            assert.ok(1 - Math.abs(bone.rotation.dot(expected.rotation)) < 1e-9);
          }
        }
        assert.ok(pose.torso.position.distanceTo(reference.torso.position) < 1e-9);
        normalChecks++;
      }
    }
  }
}

// Exercise the real viewer and inspect materials at the renderer boundary.
// Stub only the display, controls and file transport for headless Node.
const scenes = [];
let draw;
const noop = () => {};
const element = {
  getAttribute: noop, setAttribute: noop, addEventListener: noop, prepend: noop, append: noop,
  querySelector: () => ({}), getBoundingClientRect: () => ({ width: 300, height: 500, left: 0, bottom: 500 }),
};
globalThis.window = { devicePixelRatio: 1 };
globalThis.document = { createElement: () => ({ dataset: {}, setAttribute: noop }) };
globalThis.ResizeObserver = class { observe() {} };
globalThis.testDisplay = {
  WebGLRenderer: class {
    domElement = element;
    setAnimationLoop(callback) { draw = callback; }
    render(scene) { scenes.push(scene); }
    setPixelRatio() {}
    setClearColor() {}
    setSize() {}
    setViewport() {}
    setScissor() {}
    setScissorTest() {}
    clear() {}
  },
  OrbitControls: class {
    target = new Vector3();
    update() {}
    addEventListener() {}
  },
  GLTFLoader: class extends GLTFLoader {
    async loadAsync(url) {
      const bytes = await readFile(new URL(url));
      return this.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
    }
  },
};
const three = new URL('../anatomy-lab/lib/three.js', import.meta.url).href;
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === './lib/three.js' && context.parentURL.endsWith('/viewer.js')) {
      const source = 'export * from ' + JSON.stringify(three) +
        '; export const { WebGLRenderer, OrbitControls, GLTFLoader } = globalThis.testDisplay;';
      return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(source) };
    }
    return next(specifier, context);
  },
});
const { createMotionEngine } = await import('../anatomy-lab/motion-engine.js');
hooks.deregister();
let rows;
const viewer = await createMotionEngine(element, [{ ...element }, { ...element }], 'knee', 'functional', data => { rows = data; });
const colors = { '縮短': 0x62baff, '接近基準': 0x70dda2, '拉長': 0xffb264 };
let pairs = 0;
for (const topic of topics('knee')) {
  for (const side of sides) for (const task of regions.knee.tasks) {
    for (const mode of ['low', 'high']) for (const phase of [0, 0.5, 0.9, 1]) {
      const state = { topic, side, mode, phase, paired: true, pathLengths: true, opacity: 0.84, markers: true };
      for (const enabled of [true, false]) {
        scenes.length = 0;
        viewer.render({ ...state, pathLengths: enabled }, task);
        draw();
        assert.equal(scenes.length, 2);
        const changes = rows.find(([label]) => label === '相對基準')?.[1].split(' ／ ');
        assert.equal(Boolean(changes), enabled);
        for (const [index, scene] of scenes.entries()) {
          const leg = scene.children.filter(child => child.isGroup && child.children.some(mesh =>
            mesh.userData.structure === topic))[side === 'left' ? 0 : 1];
          const ribbon = leg.children.find(mesh => mesh.userData.structure === topic);
          const expected = enabled ? colors[changes[index].match(/（(.+)）/)[1]] : structures[topic].color;
          assert.equal(ribbon.material.color.getHex(), expected, [topic, task, side, mode, phase, index].join('/'));
          assert.equal(ribbon.material.emissive.getHex(), expected);
        }
      }
      pairs++;
    }
  }
}
// Changing the slider should only affect the abnormal model.
for (const mode of ['low', 'high']) {
  const state = { topic: 'LCL', side: 'right', mode, phase: 0.85, paired: true, pathLengths: true, opacity: 0.84, markers: true };
  const knee = exaggeration => {
    viewer.render({ ...state, exaggeration }, 'squat');
    draw();
    return rows.find(([label]) => label === '選定側膝外翻')[1].split(' ／ ').map(parseFloat);
  };
  const [normal, zero] = knee(0);
  const [defaultNormal, defaultActive] = knee(1);
  const [maxNormal, maxActive] = knee(1.5);
  assert.equal(zero, normal);
  assert.equal(defaultNormal, normal);
  assert.equal(maxNormal, normal);
  assert.ok(Math.abs(maxActive - normal) > Math.abs(defaultActive - normal));

  const torso = exaggeration => upperPose('pushup', 0.85, 'UCL', mode, 'right', exaggeration).torso.rotation;
  const upperNormal = upperPose('pushup', 0.85, 'UCL', 'normal', 'right').torso.rotation;
  assert.ok(torso(0).angleTo(upperNormal) < 1e-7);
  assert.ok(torso(1.5).angleTo(upperNormal) > torso(1).angleTo(upperNormal));
}
console.log({ normalChecks, pairs });
