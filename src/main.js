import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, $ } from './utils.js';
import { state, stages, weathers, stageFraming, setStage, setWeather, tickState } from './state.js';
import { createTree } from './tree.js';
import { createEnvironment } from './environment.js';
import { initHUD, toast } from './hud.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('#world').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x162329, 0.009);

const camera = new THREE.PerspectiveCamera(43, innerWidth / innerHeight, 0.1, 500);
camera.position.set(21, 10.5, 30);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.045;
controls.target.set(0, 7.6, 0);
controls.minDistance = 5;
controls.maxDistance = 64;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minPolarAngle = 0.18;
controls.enablePan = true;
controls.autoRotateSpeed = 0.22;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.72, 0.72, 0.83);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const tree = createTree(scene, renderer, camera);
const environment = createEnvironment(scene, renderer, camera, tree.fruitData);

let cameraTween = null;
function frameStage(index) {
  const framing = stageFraming[index];
  cameraTween = {
    p0: camera.position.clone(),
    t0: controls.target.clone(),
    p1: new THREE.Vector3(...framing.p),
    t1: new THREE.Vector3(...framing.t),
    start: performance.now(),
    duration: 1450,
  };
}

const hud = initHUD({
  onStage(index) {
    setStage(index);
    hud.refreshStage(index);
    frameStage(index);
    toast(`${stages[index].name} · ${stages[index].en}`);
  },
  onWeather(index) {
    setWeather(index);
    hud.refreshWeather(index);
    toast(`Weather · ${weathers[index].name}`);
  },
  onTime(time) { state.time = time; },
  onPlay() {
    state.playing = !state.playing;
    hud.setPlaying(state.playing);
  },
  onSpeed(speed) {
    state.speed = speed;
    if (speed === 0) {
      state.playing = false;
      hud.setPlaying(false);
    }
  },
  onGrowth(speed) {
    state.growth = speed;
    if (speed > 0) {
      state.stageVisual = state.stage;
      toast('Lifecycle growth resumed');
    }
  },
  onLock(locked) {
    state.growth = 0;
    $('#growth').value = '0';
    toast(locked ? 'Lifecycle locked' : 'Lifecycle unlocked');
  },
  onCinematic() {
    state.cinematic = !state.cinematic;
    hud.setCinematic(state.cinematic);
    toast(state.cinematic ? 'Cinematic orbit on' : 'Cinematic orbit off');
  },
  onZen() {
    state.zen = !state.zen;
    document.body.classList.toggle('zen', state.zen);
    $('#zen').classList.toggle('active', state.zen);
    if (state.zen) toast('Press H or Esc to return');
  },
  onAutoWeather(force) {
    state.autoWeather = typeof force === 'boolean' ? force : !state.autoWeather;
    state.weatherTimer = 0;
    hud.setAutoWeather(state.autoWeather);
    toast(state.autoWeather ? 'Weather will change automatically' : 'Manual weather mode');
  },
  onReset() {
    cameraTween = null;
    camera.position.set(21, 10.5, 30);
    controls.target.set(0, 7.6, 0);
    controls.update();
    toast('View reset to the ancient tree');
  },
});

renderer.domElement.addEventListener('pointerdown', () => { cameraTween = null; });

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth, innerHeight);
  tree.resize();
  environment.resize();
});

let last = performance.now();
let elapsed = 0;
let frame = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min((now - last) / 1000, 0.5);
  const dt = Math.min(rawDt, 0.05);
  last = now;
  elapsed += rawDt;
  frame++;

  const simulation = tickState(rawDt, {
    onStageChange(index) {
      hud.refreshStage(index);
      frameStage(index);
    },
    onWeatherChange(index) { hud.refreshWeather(index); },
  });
  if (simulation.growthEnded) $('#growth').value = '0';

  const sv = state.stageVisual;
  const [clear, cloud, rain, storm, mist, snow] = state.weatherBlend;
  const wet = clamp(rain + storm, 0, 1);
  const overcast = clamp(cloud + rain * 0.65 + storm * 0.9 + mist * 0.5 + snow * 0.55, 0, 1);
  const angle = (state.time - 6) / 24 * Math.PI * 2;
  const night = 1 - THREE.MathUtils.smoothstep(Math.sin(angle), -0.2, 0.12);

  environment.update({
    elapsed, rawDt, dt, state, sv,
    vitality: simulation.vitality,
    night, storm, mist, snowW: snow, wet, overcast,
  });
  tree.update({
    elapsed, sv,
    vitality: simulation.vitality,
    leafness: simulation.leafness,
    night, storm, snowW: snow,
  });

  if (cameraTween) {
    const progress = clamp((now - cameraTween.start) / cameraTween.duration, 0, 1);
    const eased = progress * progress * (3 - 2 * progress);
    camera.position.lerpVectors(cameraTween.p0, cameraTween.p1, eased);
    controls.target.lerpVectors(cameraTween.t0, cameraTween.t1, eased);
    if (progress >= 1) cameraTween = null;
  }
  controls.autoRotate = state.cinematic && !cameraTween;
  controls.autoRotateSpeed = 0.2 + storm * 0.3;
  controls.update();

  if (frame % 6 === 0) hud.updateClock(state.time, state.playing);
  composer.render();
}

requestAnimationFrame(animate);
setTimeout(() => {
  $('#loader').style.opacity = '0';
  setTimeout(() => $('#loader')?.remove(), 1300);
}, 650);
