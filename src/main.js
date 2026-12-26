import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SHAPES, COLORS, LENSES } from './catalogue.js';
import { buildGlasses } from './glasses.js';
import { createHead } from './head.js';
import { loadTracker, findFace } from './tracker.js';
import { blend } from './smooth.js';

const $ = (id) => document.getElementById(id);
const state = { shape: 'round', color: 'tortoise', lens: 'clear', mode: 'model' };
const say = (text) => { $('status').textContent = text; };

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('view').append(renderer.domElement);
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture;
const key = new THREE.DirectionalLight('#fff4e6', 1.6);
key.position.set(12, 20, 25);
scene.add(key);

// The tracker assumes a camera with a 63 degree view, so AR must use the same.
const arCamera = new THREE.PerspectiveCamera(63, 1, 1, 1000);
const modelCamera = new THREE.PerspectiveCamera(30, 1, 1, 1000);
modelCamera.position.set(22, 5, 52);
const orbit = new OrbitControls(modelCamera, renderer.domElement);
orbit.target.set(0, 0.5, 0);
Object.assign(orbit, { enableDamping: true, enablePan: false, minDistance: 30, maxDistance: 90 });

const anchor = new THREE.Group(); // follows the head
const head = await createHead();
const holder = new THREE.Group();
anchor.add(head.group, holder);
scene.add(anchor);

let glasses;
function rebuild() {
  if (glasses) { holder.remove(glasses); glasses.userData.dispose(); }
  glasses = buildGlasses(state);
  holder.add(glasses);
  for (const [id, key] of [['shapes', 'shape'], ['colors', 'color'], ['lenses', 'lens']])
    for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.id === state[key]);
}
function choices(id, key, items, swatch) {
  for (const [value, item] of Object.entries(items)) {
    const b = document.createElement('button');
    b.dataset.id = value;
    if (swatch) { const dot = document.createElement('i'); dot.style.background = item.color; b.append(dot); }
    b.append(item.name);
    b.onclick = () => { state[key] = value; rebuild(); };
    $(id).append(b);
  }
}
choices('shapes', 'shape', SHAPES);
choices('colors', 'color', COLORS, true);
choices('lenses', 'lens', LENSES, true);
rebuild();
$('fit').oninput = () => {
  const v = Number($('fit').value);
  // Scale from the nose bridge, so the glasses stay seated.
  holder.scale.setScalar(v);
  holder.position.set(0, 2.5 * (1 - v), 5.8 * (1 - v));
  $('fitOut').textContent = v === 1 ? 'Standard' : v < 1 ? 'Narrow' : 'Wide';
};
$('fit').oninput();

// ---------- head movement ----------
const target = new THREE.Matrix4(), pos = new THREE.Vector3(), rot = new THREE.Quaternion(), one = new THREE.Vector3();
let seen = false, lost = 0;
function follow(data, seconds) {
  if (!data) {
    lost += seconds;
    if (lost > 0.3) { anchor.visible = false; seen = false; }
    return;
  }
  lost = 0;
  target.fromArray(data).decompose(pos, rot, one);
  if (!seen) { anchor.position.copy(pos); anchor.quaternion.copy(rot); }
  else {
    anchor.position.lerp(pos, blend(anchor.position.distanceTo(pos), 0.05, 1, seconds));
    anchor.quaternion.slerp(rot, blend(anchor.quaternion.angleTo(rot), 0.01, 0.15, seconds));
  }
  anchor.scale.copy(one);
  anchor.visible = seen = true;
}

// ---------- modes ----------
let tracker, stream, request = 0;
function setMode(mode, ratio) {
  state.mode = mode;
  const ar = mode !== 'model';
  $('stage').classList.toggle('model', !ar);
  $('stage').classList.toggle('mirror', mode === 'camera');
  if (ratio) $('stage').style.setProperty('--ratio', ratio);
  $('video').hidden = mode !== 'camera';
  $('photo').hidden = mode !== 'photo';
  $('model').hidden = !ar;
  $('camera').hidden = mode === 'camera';
  head.setInvisible(ar);
  orbit.enabled = !ar;
  anchor.visible = !ar;
  seen = false;
  if (!ar) { anchor.position.set(0, 0, 0); anchor.quaternion.identity(); anchor.scale.setScalar(1); }
  if (mode !== 'camera') { stream?.getTracks().forEach((t) => t.stop()); stream = null; }
  resize();
}

$('camera').onclick = async () => {
  const mine = ++request;
  try {
    say('Loading face tracking, about 15 MB the first time…');
    tracker = await loadTracker();
    const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } } });
    if (mine !== request) return camera.getTracks().forEach((t) => t.stop());
    stream = camera;
    $('video').srcObject = camera;
    await $('video').play();
    setMode('camera', $('video').videoWidth / $('video').videoHeight);
    say('Turn your head slowly to see the sides.');
  } catch (error) {
    if (mine !== request) return;
    say(error.name === 'NotAllowedError' ? 'Camera access was refused. You can use a photo instead.'
      : error.name === 'NotFoundError' ? 'No camera was found. You can use a photo instead.'
      : `That did not work: ${error.message}`);
  }
};

async function usePhoto(url) {
  const mine = ++request;
  try {
    say('Looking for a face…');
    $('photo').src = url;
    await $('photo').decode();
    tracker = await loadTracker();
    if (mine !== request) return;
    setMode('photo', $('photo').naturalWidth / $('photo').naturalHeight);
    const face = await findFace(tracker, $('photo'), 'IMAGE');
    follow(face, 1);
    say(face ? 'Try different shapes and colours.' : 'No face was found. Choose a clear photo facing the camera.');
  } catch (error) {
    if (mine === request) say(`That did not work: ${error.message}`);
  }
}
$('file').onchange = (e) => {
  const file = e.target.files[0];
  if (file) usePhoto(URL.createObjectURL(file));
  e.target.value = '';
};
$('model').onclick = () => { request++; setMode('model'); say('Drag the model to look around, or try them on yourself.'); };

$('save').onclick = () => {
  const { width, height } = renderer.domElement;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const g = canvas.getContext('2d');
  if (state.mode === 'camera') { g.translate(width, 0); g.scale(-1, 1); }
  if (state.mode === 'model') { g.fillStyle = '#f5f6f8'; g.fillRect(0, 0, width, height); }
  else g.drawImage(state.mode === 'camera' ? $('video') : $('photo'), 0, 0, width, height);
  g.drawImage(renderer.domElement, 0, 0);
  canvas.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `glasses-${state.shape}-${state.color}.jpg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/jpeg', 0.92);
};

// ---------- loop ----------
function resize() {
  const { clientWidth: w, clientHeight: h } = $('view');
  if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  arCamera.aspect = modelCamera.aspect = w / h;
  arCamera.updateProjectionMatrix();
  modelCamera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe($('view'));
resize();

const clock = new THREE.Clock();
let lastFrame = -1, busy = false, lastSeen = performance.now();
renderer.setAnimationLoop(async () => {
  const video = $('video');
  if (state.mode === 'camera' && !busy && video.readyState >= 2 && video.currentTime !== lastFrame) {
    lastFrame = video.currentTime;
    busy = true;
    const now = performance.now();
    try { follow(await findFace(tracker, video, 'VIDEO', now), Math.min(0.2, (now - lastSeen) / 1000)); }
    catch (error) { say(`Tracking stopped: ${error.message}`); setMode('model'); }
    lastSeen = now;
    busy = false;
  }
  clock.getDelta();
  if (state.mode === 'model') orbit.update();
  renderer.render(scene, state.mode === 'model' ? modelCamera : arCamera);
});

// Handy in the browser console, and used to test the project.
window.app = { state, rebuild, usePhoto, anchor, modelCamera, orbit, renderer };
