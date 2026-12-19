/**
 * Fluffies render harness — one avatar, one square frame, on the reference's
 * setup: pure white, a warm key from the upper left, a soft contact shadow.
 *
 * Query: ?preset=fluffies-bear&size=1024&amp=0.7&play=talk&yaw=0
 * The page sets `document.title = 'ready'` once the first frames are drawn, so
 * the capture script knows when to shoot.
 */
import * as THREE from 'three';
import { createAvatarStage } from '../../src/adapters/three/stage/Stage.ts';
import { avatarHandleFromRuntime } from '../../src/core/engine/AvatarHandle.ts';
import { getAvatarPreset, listAvatarPresets } from '../../src/core/catalog/catalog.ts';
import '../../src/avatars/fluffies/install.ts';
import '../../src/avatars/fluffies/three/index.ts';

const fail = (where: string, e: unknown) => {
  const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  document.title = `error@${where}: ${msg}`;
  const pre = document.createElement('pre');
  pre.id = 'err';
  pre.textContent = `error@${where}: ${msg}\n${e instanceof Error ? e.stack ?? '' : ''}`;
  document.body.appendChild(pre);
};
window.addEventListener('error', (e) => fail('window', e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => fail('promise', e.reason));

const q = new URLSearchParams(location.search);
const presetId = q.get('preset') ?? 'fluffies-bear';
const size = Number(q.get('size') ?? 1024);
const amp = Number(q.get('amp') ?? 0);
const play = q.get('play');
const yaw = Number(q.get('yaw') ?? 0);

document.body.style.margin = '0';
document.body.style.background = '#ffffff';
document.body.style.overflow = 'hidden';

const canvas = document.createElement('canvas');
canvas.width = size;
canvas.height = size;
canvas.style.width = `${size}px`;
canvas.style.height = `${size}px`;
document.body.appendChild(canvas);

const stage = createAvatarStage({ canvas, background: 0xffffff, lighting: false, controls: false, pixelRatio: 1, pointerScope: 'canvas', autoTick: false });

// ---- reference lighting: soft key from the upper left, gentle fill, white floor
stage.renderer.shadowMap.enabled = true;
stage.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.renderer.toneMapping = THREE.ACESFilmicToneMapping;
stage.renderer.toneMappingExposure = 1.05;

const key = new THREE.DirectionalLight(0xfff3e2, 2.9);
key.position.set(-3.4, 6.2, 4.6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.radius = 22;
key.shadow.bias = -0.0006;
const cam = key.shadow.camera;
cam.left = -4;
cam.right = 4;
cam.top = 5;
cam.bottom = -1;
cam.near = 0.5;
cam.far = 20;
stage.scene.add(key);

const fill = new THREE.DirectionalLight(0xffffff, 0.55);
fill.position.set(4.5, 2.4, 3.2);
stage.scene.add(fill);

stage.scene.add(new THREE.HemisphereLight(0xffffff, 0xeee7dd, 0.75));

const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: 0x9a9089, opacity: 0.2 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0.001;
ground.receiveShadow = true;
stage.scene.add(ground);

// ---- the avatar
const preset = getAvatarPreset(presetId);
if (!preset) {
  const ids = listAvatarPresets().map((p) => p.id).join(', ');
  throw new Error(`unknown preset ${presetId}; have: ${ids}`);
}
const res = Number(q.get('res') ?? 0);
const shells = Number(q.get('shells') ?? 0);
const definition = {
  ...preset.definition,
  body: res ? { ...preset.definition.body, params: { ...(preset.definition.body.params ?? {}), resolution: res } } : preset.definition.body,
  plush: shells ? { ...(preset.definition.plush ?? {}), shells } : preset.definition.plush,
};
let runtime;
try {
  runtime = stage.add(definition);
} catch (e) {
  fail('stage.add', e);
  throw e;
}
const handle = avatarHandleFromRuntime(runtime);

if (amp > 0) handle.set('speech', amp, { immediate: true });
if (play) handle.play(play);

// ---- camera: a front three-quarter view that frames the whole character
stage.camera.fov = 30;
stage.camera.updateProjectionMatrix();
const target = new THREE.Vector3(0, 1.5, 0);
const distance = 6.6;
stage.camera.position.set(Math.sin(yaw) * distance, 1.62, Math.cos(yaw) * distance);
stage.camera.lookAt(target);

// Frames are driven synchronously (`autoTick: false`): a capture needs a fixed,
// small number of settled frames, and a self-driving loop makes headless
// software-WebGL captures crawl.
const FRAMES = Number(q.get('frames') ?? 8);
const raf = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const t0 = performance.now();
void (async () => {
  try {
    // draw until the shader programs have finished compiling (the stage skips a
    // frame while they do), then one more so the still is complete
    let drawn = 0;
    for (let i = 0; i < 24 && drawn < FRAMES; i++) {
      // headless pages report themselves hidden, which makes the stage skip drawing
      (stage as unknown as { visible: boolean }).visible = true;
      stage.camera.position.set(Math.sin(yaw) * distance, 1.62, Math.cos(yaw) * distance);
      stage.camera.lookAt(target);
      const compiling = (stage as unknown as { compiling: number }).compiling;
      stage.frame({ deltaTime: 1 / 60, time: i / 60 });
      if (compiling === 0) drawn++;
      await raf();
      await raf();
    }
    document.title = `ready ${Math.round(performance.now() - t0)}ms`;
  } catch (e) {
    fail('frames', e);
  }
})();
