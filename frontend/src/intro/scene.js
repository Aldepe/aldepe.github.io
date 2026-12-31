import * as THREE from 'three';
import { loadBaked } from './baked.js';
import { createHero } from './hero.js';
import { loadFacePhoto } from './facephoto.js';
import { DESK_TOP } from './skeleton.js';
import { createDesk, DIE_HOME, MUG_HOME, MUG_TURN, SPILL } from './desk.js';
import { createDragon } from './dragon.js';
import { createWorld, loadClouds } from './world/world.js';
import { ARRIVAL, cameraAt, dragonAt, diveShot, restShot } from './journey.js';
import { createGlow } from './glow.js';
import { createDive, DIVE } from './dive.js';
import { toggleSound, play, prepareSound, sound } from './audio.js';
import { say, placeBubble, hideBubble, shout, confetti } from './fx.js';
import { createChair } from './chair.js';
import { createMonitor, SCREEN } from './monitor.js';
import { createLight } from './light.js';
import { createMirror, MIRRORED } from './mirror.js';
import { aimHand, pointAt, restTargets, lapTargets } from './rig.js';
import { addOutlines, SHARED, useSimpleMaterials } from './materials.js';
import { drawScreen, createScreenState, CODE_LENGTH } from './screen.js';
import { fitWallpaper, period, showDesktop, wallpaper } from '../desktop/desktop.js';
import { t as tr, lang, setLang, comesFromLanguage, LANGS, LANG_NAMES, GREETINGS } from './i18n.js';
import { PALETTE } from './theme.js';
import './intro.css';

const params = new URLSearchParams(location.search);

// The intro lives in its own layer over the site.
const root = document.createElement('div');
root.id = 'intro';
// The name comes in letter by letter, but it is read as one.
const NAME = 'Álvaro Delgado';
const letters = [...NAME.replace(' ', '\u00a0')].map((c, i) => `<span style="--i:${i}" data-letter="${c}">${c}</span>`).join('');
root.innerHTML = `
  <div id="stage" aria-hidden="true"></div>
  <div id="who"><h1 aria-label="${NAME}"><span aria-hidden="true">${letters}</span></h1><p>${tr('who.job')}</p></div>
  <div id="start">
    <span class="stars"><span class="press aero" role="button" tabindex="0">PRESS START</span></span>
    <div class="note"><p class="hint">${tr('start.hint')}</p><p class="tip">${tr('start.tip')}</p></div>
  </div>
  <div id="languages" role="group" aria-label="${tr('bar.lang')}">
    ${LANGS.map((code) => `<button type="button" class="aero${code === lang ? ' green' : ''}" lang="${code}" data-code="${code}" aria-pressed="${code === lang}">${LANG_NAMES[code]}</button>`).join('')}
  </div>
  <button id="cv" class="aero" type="button">${tr('cv')}</button>
  <button id="sound" class="aero${sound.on ? ' green' : ''}" type="button">${tr(sound.on ? 'sound.on' : 'sound.off')}</button>
  <div id="boot"><p class="logo">AldepeOS</p><div class="bar"><i></i></div><p>${tr('loading')}</p></div>`;
document.body.append(root);

const stage = document.getElementById('stage');
const start = document.getElementById('start');
const who = document.getElementById('who');
const cvButton = document.getElementById('cv');
const languages = document.getElementById('languages');
const boot = document.getElementById('boot');

// Phones, small machines and slow networks get the light version: less detail and fewer pixels.
const slow = navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType ?? '');
const light = params.has('light') || slow || matchMedia('(max-width: 820px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
const dpr = Math.min(window.devicePixelRatio || 1, light ? 1.5 : 2);
// Without WebGL there is no scene, and the site starts on the desktop. The same without a graphics card,
// as in the virtual desktops of some companies: each frame would take seconds.
let renderer = null;
try {
  // With the glow the edges are smoothed before they get to the canvas (glow.js).
  renderer = new THREE.WebGLRenderer({ antialias: light, failIfMajorPerformanceCaveat: true, preserveDrawingBuffer: import.meta.env.DEV && params.has('debug') });
  renderer.setPixelRatio(dpr);
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  stage.append(renderer.domElement);
} catch (error) {
  console.warn('No WebGL, the intro is skipped.', error);
}

/** A canvas that changes all the time, as a picture for the scene. */
function moving(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  // Changing its colours on the way to the graphics card took 30 ms of every frame. three.js treats a
  // video as it is and changes the colours later, in the material, which takes almost nothing.
  texture.isVideoTexture = true;
  texture.update = () => {};
  return texture;
}
// The monitor has the background of the page, the same canvas that takes over at the end, and in front of it
// what he is doing.
const wallpaperTexture = moving(wallpaper.canvas);
const screenCanvas = document.createElement('canvas');
const screenCtx = screenCanvas.getContext('2d');
const screenTexture = moving(screenCanvas);
const onScreen = createScreenState();
onScreen.typed = 40;
let nextScreen = 10;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.03, 420);
// How upright the screen is, from 0 on a computer to 1, and where the camera waits (journey.js).
let tall = 0;
let rest = restShot(0);
// Where it is now.
const view = { position: rest.position.clone(), target: rest.target.clone(), fov: rest.fov };

let hero;
let desk;
let world;
let glow;
let dive;
let chair;
let monitor;
let mirror;
let dragon;
let flyer;
const swivel = new THREE.Group();

// The graphics card gets its programs ready apart, while the page does other things. So each part is asked for as
// soon as it is there, and nobody waits for any of them until everything is built.
const asked = [];
function prepare(...parts) {
  for (const part of parts) asked.push(renderer.compileAsync(part, camera, scene));
  renderer.getContext().flush();
}
function place(...parts) {
  scene.add(...parts);
  prepare(...parts);
}
/** Goes through something that draws by itself without drawing it: it only asks for what it needs. */
function rehearse(draw) {
  const { render } = renderer;
  renderer.render = (what, eye) => asked.push(renderer.compileAsync(what, eye));
  try {
    return draw();
  } finally {
    renderer.render = render;
  }
}

/** The island and what is on the desk. It needs no files, so it is made while they come. */
function buildIsland(clouds) {
  if (light) useSimpleMaterials();
  world = createWorld(renderer, period, clouds, light);
  createLight(renderer, scene, period, world, light);
  // Still empty: it is painted when its programs are ready.
  scene.environment = rehearse(world.reflections.paint);
  place(world.group);
  desk = createDesk();
  monitor = createMonitor(wallpaperTexture, screenTexture);
  // What the glossy desk reflects: the things on it, his arms and the lights they need.
  if (!light) {
    glow = createGlow(renderer, world.place, world.direction);
    mirror = createMirror(DESK_TOP);
    mirror.apply(desk.top.material);
    scene.traverse((o) => o.isLight && o.layers.enable(MIRRORED));
    reflect(desk.things, monitor.group);
  }
  for (const part of [desk.group, monitor.group]) addOutlines(part);
  place(desk.group, monitor.group);
  dive = createDive(wallpaperTexture);
}
const reflect = (...parts) => parts.forEach((part) => part.traverse((o) => !o.userData.isOutline && o.layers.enable(MIRRORED)));

function buildHim(pieces, photo) {
  hero = createHero(pieces, photo, light);
  chair = createChair(pieces);
  // The one of the desk, as big as a hand, and the one that flies, as big as a horse.
  dragon = createDragon(pieces.dragon);
  dragon.group.visible = false;
  flyer = createDragon(pieces.dragon);
  flyer.group.traverse((o) => { if (o.material?.transparent) o.renderOrder = 16; });
  swivel.add(hero.root, chair.seat);
  hero.glasses.traverse((o) => {
    if (o.userData.isLens) lenses.push(o);
  });
  if (!light) reflect(dragon.group, hero.hoodie, ...hero.hands);
  for (const part of [swivel, chair.foot, dragon.group, flyer.group]) addOutlines(part);
  shades = [
    [desk.mug, 0, 0.034, 0, 0.037], [desk.die, 0, 0, 0, 0.026], [dragon.group, 0, 0.022, 0, 0.034],
    ...['-', '+'].flatMap((side) => [[hero.bones[`hand${side}`], 0, -0.004, 0.045, 0.034], [hero.bones[`hand${side}`], 0, -0.03, 0.105, 0.028]]),
  ];
  if (light) for (const part of [swivel, dragon.group, desk.mug, desk.die]) part.traverse((o) => { o.castShadow = false; });
  flyer.group.traverse((o) => { o.castShadow = false; });
  place(swivel, chair.foot, dragon.group, flyer.group);
  prepare(hero.growHair());
}

// --- Page that takes over at the end. ---

// How many pixels the scene is drawn with. The page that comes after always has all of them.
let sharp = dpr;
function sharpen(ratio) {
  sharp = ratio;
  renderer?.setPixelRatio(sharp);
  mirror?.resize((width * sharp) / 2, (height * sharp) / 2);
}
/** Under 40 frames per second the scene gets fewer pixels, and then less grass, so it keeps moving well. */
let pace = 1 / 60;
let thinned = 0;
// How many frames in a row have been very slow.
let stuck = 0;
function keepPace(delta) {
  stuck = delta > 1 / 12 ? stuck + 1 : 0;
  // The first moments are always slower.
  if (clock.getElapsed() < 1) return;
  pace += (Math.min(delta, 0.1) - pace) * 0.02;
  if (pace < 1 / 40) return;
  if (sharp > 1) sharpen(Math.max(1, sharp - 0.5));
  else if (thinned < 2) {
    thinned += 1;
    world.simplify();
  } else return;
  pace = 1 / 60;
}

// From his chair the monitor is small: it does not need more pixels than these to the longest side.
const MONITOR = 1280;
const BEHIND = 720;
let screenScale = 1;
let width = 1;
let height = 1;
function resize() {
  if (state === 'done') return;
  width = window.innerWidth;
  height = window.innerHeight;
  renderer?.setSize(width, height);
  camera.aspect = width / height;
  tall = THREE.MathUtils.clamp(1.25 - camera.aspect, 0, 1);
  rest = restShot(tall);
  const longest = Math.max(width, height);
  screenScale = Math.min(dpr, MONITOR / longest);
  screenCanvas.width = Math.round(width * screenScale);
  screenCanvas.height = Math.round(height * screenScale);
  if (state === 'dive') fitWallpaper();
  else wallpaper.fit(width * (BEHIND / longest), height * (BEHIND / longest));
  monitor?.fit(camera.aspect);
  sharpen(sharp);
}
window.addEventListener('resize', resize);

const now = () => performance.now() / 1000;
const smooth01 = (t, a, b) => THREE.MathUtils.smoothstep(t, a, b);

// "loading". "arrival": the camera comes down. "idle": he types, with a hello now and then. "dive": into the
// screen and through the water. "done": the page.
let state = 'loading';
let loading = Promise.resolve();
const clock = new THREE.Timer();

function refreshScreen() {
  drawScreen(screenCtx, width, height, screenScale, now(), onScreen);
  screenTexture.needsUpdate = true;
}
function refreshWallpaper() {
  wallpaper.draw(now());
  wallpaperTexture.needsUpdate = true;
}

/** The end of the intro: the desktop takes over. skip is for who does not wait for it. */
function showPage(skip = false) {
  if (state === 'done') return;
  state = 'done';
  renderer?.setAnimationLoop(null);
  hideBubble();
  root.classList.add('done');
  // The icons come up first, and then the first window.
  showDesktop(skip ? 0 : 450);
  // The graphics card gets back the memory of the island, once everything is quiet.
  loading.then(() => setTimeout(() => {
    renderer?.dispose();
    renderer?.forceContextLoss();
  }, 5000));
}


/** Sparks that fly out of the PRESS START text. */
function burst() {
  const rect = start.querySelector('.press').getBoundingClientRect();
  const colors = [PALETTE.aqua, PALETTE.sky, PALETTE.leaf, PALETTE.sun, PALETTE.glass];
  for (let i = 0; i < 46; i++) {
    const spark = document.createElement('i');
    spark.className = 'spark';
    spark.style.left = `${rect.left + rect.width / 2}px`;
    spark.style.top = `${rect.top + rect.height / 2}px`;
    spark.style.background = colors[i % colors.length];
    document.body.append(spark);
    const a = Math.random() * Math.PI * 2;
    const r = 120 + Math.random() * 260;
    spark.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) scale(0)`, opacity: 0 },
      ],
      { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.8,.3,1)' },
    ).onfinish = () => spark.remove();
  }
}

// Going into the screen lasts this long, and then comes the water.
const INTO = 1.1;
let dived = 0;
const from = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 42 };
const button = { x: 0.5, y: 0.5 };
function beginDive() {
  if (state === 'arrival') return finishArrival();
  if (state !== 'idle') return;
  const rect = start.querySelector('.press').getBoundingClientRect();
  Object.assign(button, { x: (rect.left + rect.width / 2) / width, y: 1 - (rect.top + rect.height / 2) / height });
  burst();
  start.classList.add('pressed');
  who.classList.add('pressed');
  languages.classList.add('gone');
  play('chime');
  resetProps();
  state = 'dive';
  // The screen is left with only its background, with as many pixels as the page.
  resize();
  from.position.copy(view.position);
  from.target.copy(view.target);
  from.fov = view.fov;
}

// The camera comes down from the clouds. The name appears a bit before it stops, and the button after.
const NAME_AT = ARRIVAL - 0.5;
const HELLO_AT = ARRIVAL - 1.35;
let arrived = 0;
function finishArrival() {
  arrived = Math.max(arrived, ARRIVAL);
  flown = Math.max(flown, ARRIVAL);
  who.classList.add('on');
  start.classList.add('on');
  world.puffs.show(0);
  // If the journey was skipped, he has not said hello yet.
  nextAct = Math.min(nextAct, clock.getElapsed());
  state = 'idle';
}

// Enter or space start. Other keys are typed, and some words do things.
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let pressed = [];
let word = '';
let strayKeys = 0;
const WORDS = [
  [['sudo'], () => { say(tr('sudo')); }],
  [tr('words.coffee'), () => tryAct('coffee')],
  [['bug', 'dragon'], () => tryAct('dragon')],
  [['d20', 'dado'], () => tryAct('dice')],
  [['hola', 'hello'], () => tryAct('hello')],
];
window.addEventListener('keydown', (e) => {
  if (state === 'done') return;
  if (e.key === 'Escape') {
    return showPage(true);
  }
  if (e.key === 'Enter' || e.key === ' ') {
    // On a button, these keys press that button.
    if (e.target.closest?.('button')) return;
    e.preventDefault();
    return beginDive();
  }
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  pressed = [...pressed, key].slice(-KONAMI.length);
  if (KONAMI.every((k, i) => pressed[i] === k)) {
    pressed = [];
    return konami();
  }
  if (e.key.length !== 1) return;
  play('key');
  if (onScreen.mode === 'console') onScreen.typed = Math.min(CODE_LENGTH, onScreen.typed + 1);
  word = (word + key).slice(-12);
  for (const [list, run] of WORDS) {
    if (list.some((x) => word.endsWith(x))) {
      word = '';
      return run();
    }
  }
  if (++strayKeys === 5) say(tr('stray'));
});

/** Starts a scene now, if he is not busy with another one. */
function tryAct(name) {
  if (state !== 'idle') return;
  if (act && act.name !== 'hello') return;
  resetProps();
  startAct(name, clock.getElapsed());
}

function konami() {
  play('crit');
  shout(tr('shout.lives'), 'crit');
  confetti(220);
  say(tr('konami'));
  tryAct('dragon');
}

function hearts(x, y) {
  for (let i = 0; i < 8; i++) {
    const h = document.createElement('i');
    h.className = 'heart';
    h.textContent = '♥';
    h.style.left = `${x}px`;
    h.style.top = `${y}px`;
    document.body.append(h);
    h.animate([{ transform: 'translate(-50%, -50%) scale(0.5)', opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 120 - 50}%, ${-120 - Math.random() * 120}px) scale(1.3)`, opacity: 0 }], { duration: 900 + Math.random() * 400, easing: 'ease-out' }).onfinish = () => h.remove();
  }
}

// Things on the desk react to clicks; anywhere else starts.
const UP = new THREE.Vector3(0, 1, 0);
const raycaster = new THREE.Raycaster();
function pick(e) {
  raycaster.setFromCamera(new THREE.Vector2((e.clientX / width) * 2 - 1, -(e.clientY / height) * 2 + 1), camera);
  const targets = [
    ['die', desk.die],
    ['mug', desk.mug],
    ['dragon', dragon.group.visible ? dragon.touch : null],
    ['dragon', flyer.touch],
    ['hero', hero.touch],
  ];
  let best = null;
  for (const [name, object] of targets) {
    if (!object) continue;
    const hit = raycaster.intersectObjects([object].flat(), true)[0];
    if (hit && (!best || hit.distance < best.distance)) best = { name, distance: hit.distance };
  }
  return best?.name;
}
const TIPS = Object.fromEntries(['die', 'mug', 'dragon', 'hero'].map((k) => [k, tr(`tip.${k}`)]));
let lastHover = 0;
stage.addEventListener('pointermove', (e) => {
  if (state !== 'idle' || performance.now() - lastHover < 90) return;
  lastHover = performance.now();
  const name = pick(e);
  stage.style.cursor = name ? 'pointer' : 'default';
  stage.title = name ? TIPS[name] : '';
});
stage.addEventListener('pointerdown', (e) => {
  if (state === 'idle') {
    const name = pick(e);
    if (name === 'die') {
      return tryAct('dice');
    }
    if (name === 'mug') {
      return tryAct('coffee');
    }
    if (name === 'dragon') {
      play('sneeze');
      hearts(e.clientX, e.clientY);
      return say(tr('dragon.pet'));
    }
    if (name === 'hero') return tryAct('hello');
  }
  beginDive();
});
const press = start.querySelector('.press');
press.addEventListener('pointerdown', beginDive);
// Screen readers and other aids send only a click.
press.addEventListener('click', beginDive);
cvButton.addEventListener('click', () => showPage(true));
languages.addEventListener('click', (e) => {
  const code = e.target.closest('button')?.dataset.code;
  if (code && code !== lang) setLang(code);
});
const soundButton = document.getElementById('sound');
soundButton.addEventListener('click', () => {
  const on = toggleSound();
  soundButton.textContent = tr(on ? 'sound.on' : 'sound.off');
  soundButton.classList.toggle('green', on);
});

// --- His movements. ---

const V = THREE.Vector3;
const tmpA = new V();
const tmpB = new V();
let nextKey = 0;
let burstLeft = 4;
const armOf = (side) => hero.arms.find((a) => a.side === side);
const fade = (t, a, b, c, d) => smooth01(t, a, b) * (1 - smooth01(t, c, d));

// How he sits in this frame: leaning ahead, turned to his left, tilted, and where his head looks. Every
// scene changes it, and at the end of the frame settle() moves the bones.
const posture = { lean: 0, twist: 0, tilt: 0, look: new THREE.Euler(0, 0, 0, 'YXZ') };

/**
 * The hello: he turns on the chair towards the camera, pushes his glasses up
 * with a finger, winks, and turns back to the keyboard. t goes from 0 to 1.
 */
function hello(t) {
  const turn = fade(t, 0.0, 0.22, 0.8, 1);
  swivel.rotation.y = turn * 1.55;
  const greet = fade(t, 0.1, 0.3, 0.75, 0.92);
  const reach = fade(t, 0.28, 0.4, 0.52, 0.64);
  // His back starts each turn before the chair does.
  posture.twist = fade(t, 0, 0.09, 0.1, 0.3) * 0.2 - fade(t, 0.76, 0.86, 0.88, 1) * 0.16;
  posture.lean = -0.03 * greet + 0.05 * reach;
  posture.tilt = -0.05 * reach;
  const { position } = rest;
  const up = Math.atan2(position.y - 0.6, Math.hypot(position.x, position.z));
  posture.look.set(greet * -0.58 * up + reach * 0.05, greet * 0.72, fade(t, 0.55, 0.62, 0.7, 0.76) * -0.12);
  hero.sit(posture);
  const handsAway = fade(t, 0.02, 0.18, 0.82, 0.98);
  hero.glasses.position.y = fade(t, 0.4, 0.46, 0.85, 0.95) * 0.004;
  for (const arm of hero.arms) {
    const rest = restTargets(arm.side);
    const lap = lapTargets(arm.side);
    tmpA.lerpVectors(rest.wrist, lap.wrist, handsAway);
    tmpB.lerpVectors(rest.ahead, lap.ahead, handsAway);
    // On the way to his legs the hands go around the edge of the desk.
    tmpA.z -= Math.sin(handsAway * Math.PI) * 0.03;
    let curl = 1 - handsAway * 0.55;
    let up;
    if (arm.side > 0 && reach > 0) {
      // The index finger goes to the bridge of the glasses and pushes them. The others close.
      const touch = pointAt(arm, hero.fromHead(0.001, 0.006, 0.108), new V(-0.4, 0.84, -0.36), new V(0.25, 0.3, 1));
      tmpA.lerp(touch.wrist, reach);
      tmpA.z += Math.sin(reach * Math.PI) * 0.05;
      tmpB.lerp(touch.ahead, reach);
      const fist = THREE.MathUtils.lerp(curl, 2, reach);
      curl = [THREE.MathUtils.lerp(curl, -0.2, reach), fist, fist, fist];
      up = new V(0, 1, 0).lerp(touch.up, reach).normalize();
    }
    aimHand(arm, tmpA, tmpB, curl, up, arm.side > 0 ? reach * 0.7 : 0);
  }
  // Wink with the eye closer to the camera.
  hero.eyes[1].blink(fade(t, 0.6, 0.635, 0.68, 0.72));
  hero.eyes[0].blink(0);
}

/** Typing on the keyboard. The arm on side "busy" is left alone. */
function typing(time, delta, busy = 0) {
  if (time > nextKey) {
    const arm = hero.arms[Math.random() > 0.5 ? 1 : 0];
    if (burstLeft <= 0) {
      burstLeft = 2 + Math.floor(Math.random() * 6);
      nextKey = time + (Math.random() > 0.8 ? 0.6 : 0.14);
    } else {
      arm.fingers[Math.floor(Math.random() * 4)].press = 1;
      arm.shift = new V((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.03);
      burstLeft--;
      if (state === 'idle') play('key');
      nextKey = time + 0.07 + Math.random() * 0.09;
      if (onScreen.mode === 'console') onScreen.typed = Math.min(CODE_LENGTH, onScreen.typed + 2);
    }
  }
  // His back follows the hands a little.
  let sway = 0;
  for (const arm of hero.arms) {
    arm.offset = (arm.offset ?? new V()).lerp(arm.shift ?? new V(), 1 - Math.exp(-delta * 14));
    sway += arm.offset.x;
    if (arm.side === busy) continue;
    const rest = restTargets(arm.side);
    aimHand(arm, rest.wrist.add(arm.offset), rest.ahead.add(arm.offset));
  }
  posture.lean = 0.03 + Math.sin(time * 0.6) * 0.008;
  posture.twist = Math.sin(time * 0.37) * 0.02 + sway * 0.4;
  posture.tilt = Math.sin(time * 0.51) * 0.012;
  posture.look.set(-0.05 + Math.sin(time * 0.7) * 0.02, Math.sin(time * 0.45) * 0.08, 0);
  hero.glasses.position.y = 0;
  const wink = time % 3.9;
  for (const e of hero.eyes) e.blink(wink < 0.2 ? Math.sin((wink / 0.2) * Math.PI) : 0);
}

/** Turns the head towards a point, by weight w. His back goes a bit with it. */
function lookTowards(point, w) {
  const d = point.clone().sub(hero.face.getWorldPosition(new V()));
  const yaw = THREE.MathUtils.clamp(Math.atan2(d.x, d.z), -0.7, 0.7);
  const pitch = THREE.MathUtils.clamp(Math.atan2(-d.y, Math.hypot(d.x, d.z)), -0.3, 0.5);
  posture.look.y = THREE.MathUtils.lerp(posture.look.y, yaw, w);
  posture.look.x = THREE.MathUtils.lerp(posture.look.x, pitch, w);
  posture.twist += yaw * 0.18 * w;
}

// The D20: he flicks it across the desk. A 20 is a critical hit, a 1 spills the coffee.

const dieSpots = [DIE_HOME, new V(0.42, DIE_HOME.y, 0.57)];
let dieSpot = 0;
const dieFrom = new V();
const dieTo = new V();
const dieSpin = new THREE.Euler();
const dieStart = new THREE.Quaternion();
const dieEnd = new THREE.Quaternion();
let roll = 0;
let rollShown = false;
let forcedRoll = 0;

function prepareDice() {
  const r = Math.random();
  roll = forcedRoll || (r < 0.3 ? 20 : r < 0.5 ? 1 : 2 + Math.floor(Math.random() * 18));
  forcedRoll = 0;
  rollShown = false;
  dieFrom.copy(desk.die.position);
  dieSpot = 1 - dieSpot;
  dieTo.copy(dieSpots[dieSpot]);
  dieStart.copy(desk.die.quaternion);
  // The face with the number ends looking up, a bit towards the camera.
  const pos = desk.die.geometry.attributes.position;
  const f = (roll - 1) * 3;
  const a = new V().fromBufferAttribute(pos, f);
  const n = new V().fromBufferAttribute(pos, f + 1).sub(a).cross(new V().fromBufferAttribute(pos, f + 2).sub(a)).normalize();
  const want = new V(0, 1, 0).lerp(rest.position.clone().sub(dieTo).normalize(), 0.45).normalize();
  dieEnd.setFromUnitVectors(n, want).premultiply(new THREE.Quaternion().setFromAxisAngle(want, (Math.random() - 0.5) * 0.8));
  dieSpin.set(8 + Math.random() * 6, 5 + Math.random() * 6, 3 + Math.random() * 4);
}

function revealRoll() {
  if (roll === 20) {
    play('crit');
    shout(tr('shout.crit'), 'crit');
    confetti();
  } else if (roll === 1) {
    play('fail');
    shout(tr('shout.fail'), 'fail');
  }
}

/** Puts the mug somewhere, turned around itself and tipped towards the direction "to". */
function moveMug(at, spin, tip = 0, to = SPILL) {
  desk.mug.position.copy(at);
  desk.mug.quaternion.setFromAxisAngle(tmpB.set(to.z, 0, -to.x).normalize(), tip).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
}

function dice(t) {
  const reach = fade(t, 0, 0.14, 0.24, 0.4);
  const flick = smooth01(t, 0.15, 0.19);
  const rest = restTargets(1);
  // He leans to reach it, and one finger does the rest.
  posture.lean += reach * 0.2;
  posture.twist -= reach * 0.2;
  const to = dieFrom.clone().setY(0).sub(new V(0.2, 0, 0.05)).normalize();
  const near = dieFrom.clone().addScaledVector(to, -0.185).add(new V(0, 0.062, 0));
  tmpA.lerpVectors(rest.wrist, near, reach);
  tmpA.y += Math.sin(reach * Math.PI) * 0.03;
  tmpB.lerpVectors(rest.ahead, near.clone().add(to).add(new V(0, -0.22, 0)), reach);
  const index = THREE.MathUtils.lerp(1, flick > 0 ? 2 - flick * 2.2 : 2, reach);
  aimHand(armOf(1), tmpA, tmpB, [index, 1, 1 + reach * 0.4, 1 + reach * 0.5], undefined, reach * 0.4 * (1 - flick));
  // He watches the die, and the mug if it goes wrong.
  const watch = fade(t, 0, 0.1, 0.85, 1);
  const spill = roll === 1 ? fade(t, 0.5, 0.58, 0.88, 1) : 0;
  lookTowards(spill > 0.5 ? MUG_HOME : desk.die.position, watch);

  const k = THREE.MathUtils.clamp((t - 0.18) / 0.3, 0, 1);
  if (t >= 0.18) {
    if (!dice.rolled) {
      dice.rolled = true;
      play('roll');
    }
    const die = desk.die;
    die.position.lerpVectors(dieFrom, dieTo, 1 - (1 - k) ** 2);
    die.position.y = DIE_HOME.y - 0.006 * Math.sin(k * Math.PI) + Math.abs(Math.sin(k * Math.PI * 2.5)) * 0.07 * (1 - k) ** 1.5;
    const spin = (1 - (1 - k) ** 2) * 1.2;
    const tumble = dieStart.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dieSpin.x * spin, dieSpin.y * spin, dieSpin.z * spin)));
    die.quaternion.slerpQuaternions(tumble, dieEnd, smooth01(k, 0.5, 1));
  }
  if (k >= 1 && !rollShown) {
    rollShown = true;
    revealRoll();
  }
  if (roll === 1) {
    // The mug tips over, the coffee spreads, and then the mug hops back up.
    const tip = fade(t, 0.5, 0.58, 0.9, 0.98);
    moveMug(tmpA.set(MUG_HOME.x + tip * 0.04, MUG_HOME.y + tip * 0.036 + Math.sin(smooth01(t, 0.9, 0.98) * Math.PI) * 0.05, MUG_HOME.z - tip * 0.03), MUG_TURN, tip * 1.5);
    desk.puddle.scale.setScalar(0.001 + fade(t, 0.54, 0.8, 0.9, 1));
  }
}

// Coffee: he takes a sip and his glasses fog up.

let fog = 0;
let lenses = [];

function coffee(t) {
  const reach = fade(t, 0, 0.15, 0.85, 1);
  const lift = fade(t, 0.15, 0.35, 0.62, 0.8);
  const sip = fade(t, 0.34, 0.44, 0.54, 0.62);
  // He turns a little towards the camera, so the sip and the fog are seen.
  const turn = fade(t, 0.14, 0.32, 0.66, 0.84);
  swivel.rotation.y = turn * 0.75;
  // He leans to reach the mug, and back when he drinks.
  posture.lean += reach * (1 - lift) * 0.26 - sip * 0.09;
  posture.twist -= reach * (1 - lift) * 0.26;
  posture.look.x -= sip * 0.2;
  posture.look.y = THREE.MathUtils.lerp(posture.look.y, turn * 0.25 + reach * (1 - lift) * 0.35, reach);
  hero.sit(posture);
  // The other hand rests on his leg while he is turned.
  const [rest, free] = [restTargets(-1), lapTargets(-1)];
  aimHand(armOf(-1), rest.wrist.lerp(free.wrist, turn), rest.ahead.lerp(free.ahead, turn), 1 - turn * 0.55);

  swivel.updateMatrixWorld(true);
  const toWorld = (p) => hero.root.localToWorld(p);
  // The rim touches his lower lip, and the mug tips towards him.
  const lip = toWorld(hero.fromHead(0, -0.069, 0.099));
  const towards = toWorld(new V(0, 0, -1)).sub(toWorld(new V()));
  const tip = 0.16 * lift + 0.75 * sip;
  const rim = new V(0, 0.088, 0).applyAxisAngle(tmpB.set(towards.z, 0, -towards.x), tip).addScaledVector(towards, 0.033 * Math.cos(tip)).add(new V(0, -0.033 * Math.sin(tip), 0));
  const mouth = lip.sub(rim).addScaledVector(towards, -0.004 - (1 - sip) * 0.03);
  tmpA.lerpVectors(MUG_HOME, mouth, lift);
  tmpA.y += Math.sin(lift * Math.PI) * 0.03;
  moveMug(tmpA, MUG_TURN + lift * (turn * 0.75 - 0.25), tip, towards);
  desk.mug.updateMatrixWorld();
  // His hand holds the handle: fingers through it and the thumb on top.
  const held = (x, y, z) => hero.root.worldToLocal(desk.mug.localToWorld(new V(x, y, z)));
  const wrist = held(0.086, 0.05, -0.078);
  const own = restTargets(1);
  tmpA.lerpVectors(own.wrist, wrist, reach);
  tmpA.y += Math.sin(reach * Math.PI) * 0.03;
  tmpB.lerpVectors(own.ahead, held(0.076, 0.047, 1), reach);
  const up = new V(0, 1, 0).lerp(held(1.086, 0.05, -0.078).sub(wrist), reach).normalize();
  aimHand(armOf(1), tmpA, tmpB, 1 + reach * 0.75, up, reach * 0.55);
  fog = Math.max(fog, smooth01(t, 0.42, 0.56));
  if (t > 0.38 && !coffee.sipped) {
    coffee.sipped = true;
    play('sip');
  }
}

// Bug, the dragon, crosses the keyboard, stops, sneezes and goes away.

const dragonPath = new THREE.CatmullRomCurve3(
  [[0.0, 0.8], [0.1, 0.56], [0.165, 0.37], [0.21, 0.25], [0.12, 0.19]].map(([x, z]) => new V(x, 0, z)),
);
const groundAt = (x, z) => {
  const onKeys = THREE.MathUtils.clamp((0.235 - Math.abs(x)) / 0.02, 0, 1) * THREE.MathUtils.clamp((0.085 - Math.abs(z - 0.34)) / 0.02, 0, 1);
  return DESK_TOP + onKeys * 0.034;
};

function dragonWalk(t, time) {
  const g = dragon.group;
  const u = t < 0.38 ? (t / 0.38) * 0.5 : t < 0.62 ? 0.5 : 0.5 + ((t - 0.62) / 0.38) * 0.5;
  const p = dragonPath.getPoint(u);
  g.position.set(p.x, groundAt(p.x, p.z), p.z);
  const tangent = dragonPath.getTangent(u);
  let face = Math.atan2(tangent.x, tangent.z);
  const stop = fade(t, 0.38, 0.44, 0.56, 0.62);
  const toCam = Math.atan2(rest.position.x - p.x, rest.position.z - p.z);
  face += Math.atan2(Math.sin(toCam - face), Math.cos(toCam - face)) * stop;
  g.rotation.y = face;
  g.scale.setScalar(1.9 * fade(t, 0, 0.04, 0.96, 1));
  const sneeze = t > 0.47 && t < 0.57 ? (t - 0.47) / 0.1 : 0;
  if (sneeze > 0 && !dragonWalk.sneezed) {
    dragonWalk.sneezed = true;
    play('sneeze');
  }
  dragon.head.rotation.x = sneeze > 0 ? -0.4 + sneeze * 0.6 : 0;
  dragon.animate(time, stop > 0.5 ? 0 : 1, sneeze);
  lookTowards(g.position, fade(t, 0.08, 0.18, 0.85, 0.95));
  if (t > 0.3 && !dragonWalk.said) {
    dragonWalk.said = true;
    say(tr('dragon.shoo'));
  }
}

// --- Scenes, one after another while nobody presses anything. ---

const ACTS = {
  hello: { duration: 3.2, run: hello, arm: 2 },
  dice: { duration: 4.2, run: dice, arm: 1 },
  coffee: { duration: 4.5, run: coffee, arm: 1 },
  dragon: { duration: 8, run: dragonWalk, arm: 0 },
};
const ORDER = ['hello', 'dice', 'coffee', 'dragon'];
const QUOTES = tr('quotes');
let act = null;
let order = 0;
let nextAct = Infinity;
let nextQuote = 9;

// Each hello is in a different language.
let greeting = Math.floor(Math.random() * GREETINGS.length);
function startAct(name, time) {
  act = { name, at: time };
  coffee.sipped = false;
  dice.rolled = false;
  dragonWalk.said = false;
  dragonWalk.sneezed = false;
  if (name === 'hello') {
    const word = GREETINGS[greeting++ % GREETINGS.length];
    setTimeout(() => state === 'idle' && say(word), 1900);
  }
  if (name === 'dice') prepareDice();
  dragon.group.visible = name === 'dragon';
}

function resetProps() {
  act = null;
  swivel.rotation.y = 0;
  moveMug(MUG_HOME, MUG_TURN);
  desk.puddle.scale.setScalar(0.001);
  if (rollShown === false && roll) {
    desk.die.position.copy(dieTo);
    desk.die.quaternion.copy(dieEnd);
  }
  dragon.group.visible = false;
  hideBubble();
}

/** One moment of a scene, t from 0 to 1. The hands it does not use keep typing. */
function playAct(name, t, time, delta) {
  const { run, arm } = ACTS[name];
  if (arm !== 2) {
    swivel.rotation.y = 0;
    typing(time, delta, arm);
  }
  run(t, time);
}

function runScenes(time, delta) {
  if ((state === 'idle' || state === 'arrival') && !act && time > nextAct) startAct(ORDER[order++ % ORDER.length], time);
  if (act) {
    const t = (time - act.at) / ACTS[act.name].duration;
    if (t < 1) return playAct(act.name, t, time, delta);
    resetProps();
    nextAct = time + 4 + Math.random() * 3;
    nextQuote = Math.max(nextQuote, time + 2);
  }
  swivel.rotation.y = 0;
  typing(time, delta);
  if (state === 'idle' && time > nextQuote) {
    say(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    nextQuote = time + 10 + Math.random() * 6;
  }
}

// The mug, the die, the dragon and his hands leave a soft shade on what is under them: each is a ball, or
// two for a hand. Every one is something that moves, a point of it and a radius.
let shades = [];
function shadeDesk() {
  shades.forEach(([thing, x, y, z, r], i) => {
    const at = thing.localToWorld(tmpA.set(x, y, z));
    SHARED.uBalls.value[i].set(at.x, at.y, at.z, thing.visible ? r : 0);
  });
}

// The mouse moves the camera a little, so the depth is felt.
const mouse = { x: 0, y: 0, toX: 0, toY: 0 };
if (matchMedia('(hover: hover)').matches) {
  window.addEventListener('pointermove', (e) => Object.assign(mouse, { toX: (e.clientX / width) * 2 - 1, toY: (e.clientY / height) * 2 - 1 }));
}
const right = new V();

function moveCamera(time, delta) {
  camera.up.set(0, 1, 0);
  if (state === 'dive') diveShot(from, SCREEN.center.clone().setZ(SCREEN.center.z - 0.17), Math.min(1, dived / INTO), view);
  else {
    const shot = state === 'arrival' ? cameraAt(arrived, tall) : rest;
    view.position.copy(shot.position);
    view.target.copy(shot.target);
    view.fov = shot.fov;
    if (shot.roll) camera.up.set(Math.sin(shot.roll), Math.cos(shot.roll), 0);
    const follow = 1 - Math.exp(-delta * 5);
    mouse.x += (mouse.toX - mouse.x) * follow;
    mouse.y += (mouse.toY - mouse.y) * follow;
    const free = smooth01(arrived, ARRIVAL - 0.4, ARRIVAL + 0.8);
    right.subVectors(view.target, view.position).cross(UP).normalize();
    view.position.addScaledVector(right, mouse.x * 0.1 * free + Math.sin(time * 0.5) * 0.008);
    view.position.y -= mouse.y * 0.045 * free;
  }
  camera.position.copy(view.position);
  // On the way in, it turns to the screen before it gets there.
  camera.lookAt(state === 'dive' ? tmpA.lerpVectors(from.target, SCREEN.center, smooth01(dived, 0, 0.7)) : view.target);
  camera.fov = view.fov;
  camera.updateProjectionMatrix();
}

// The big dragon shows the way and stays around.
let flown = 0;
const [ahead, behind] = [new V(), new V()];
const heading = new THREE.Object3D();
function moveFlyer(time) {
  const { group } = flyer;
  // On upright screens the name is in the middle (intro.css), so the dragon flies under it.
  const upright = camera.aspect <= 1 ? 1 : 0;
  dragonAt(flown, group.position, upright);
  dragonAt(flown + 0.12, ahead, upright);
  dragonAt(flown - 0.12, behind, upright);
  heading.position.copy(group.position);
  heading.lookAt(ahead);
  group.quaternion.copy(heading.quaternion);
  const [out, into] = [ahead.sub(group.position).normalize(), behind.subVectors(group.position, behind).normalize()];
  group.rotateZ(THREE.MathUtils.clamp(-out.cross(into).y * 7, -0.7, 0.7));
  group.position.y -= flyer.fly(time) * 0.05;
  group.scale.setScalar(THREE.MathUtils.lerp(15, 21, smooth01(flown, 3, 4.5)));
}

let frames = 0;
function draw() {
  // The shadows take turns with the reflection of the desk and the glow, one in each frame. From the clouds the
  // desk is too small to see what it reflects.
  const turn = frames % 2 === 0;
  if (!light) renderer.shadowMap.needsUpdate = turn;
  if (!turn && (state !== 'arrival' || arrived > 1.8)) mirror?.render(renderer, scene, camera);
  if (glow) glow.render(scene, camera, !turn);
  else renderer.render(scene, camera);
}

const bubbleAt = new V();
function frame() {
  frames += 1;
  clock.update();
  keepPace(clock.getDelta());
  const delta = Math.min(clock.getDelta(), 0.05);
  // The journey does not go on while the page is hidden.
  const passed = Math.min(clock.getDelta(), 0.5);
  const time = clock.getElapsed();
  if (state === 'dive') {
    dived += passed;
    refreshWallpaper();
    monitor.show(1 - smooth01(dived, 0, 0.4));
    if (dived > INTO) {
      if (dived - passed <= INTO) play('splash');
      const under = dived - INTO;
      if (under >= DIVE) return showPage();
      dive.update(under, width / height);
      glow?.wave(0.5, 0.5, Math.exp(-under * 2.4) * 1.1, under * 1.1);
      glow?.strength(1 - under / DIVE);
      return glow ? glow.render(dive.scene, dive.camera) : renderer.render(dive.scene, dive.camera);
    }
    glow?.wave(button.x, button.y, Math.exp(-dived * 1.5) * smooth01(dived, 0, 0.1), dived * 1.3);
  }
  if (state === 'arrival') {
    arrived += passed;
    world.puffs.show(1 - smooth01(arrived, 1.3, 2.2));
    if (arrived > NAME_AT) who.classList.add('on');
    if (arrived > HELLO_AT) nextAct = Math.min(nextAct, time);
    // A slow computer would show it in jumps: better to be there already.
    if (arrived > ARRIVAL || stuck > 3) finishArrival();
  }
  flown += passed;

  const freeze = window.intro?.freeze;
  if (freeze) {
    if (freeze.name !== 'dice' || roll) playAct(freeze.name, freeze.t, time, delta);
  } else runScenes(time, delta);
  // He breathes.
  posture.lean -= Math.sin(time * 1.4) * 0.006;
  hero.settle(posture, delta);
  moveFlyer(time);
  scene.updateMatrixWorld();
  shadeDesk();
  desk.update(time);
  world.update(time);

  // Fogged glasses clear up slowly.
  fog = Math.max(0, fog - delta * 0.22);
  for (const lens of lenses) {
    lens.material.opacity = 0.06 + fog * 0.7;
  }

  // While waiting, the screen moves between the console, a team chat, a podcast and music.
  if (state === 'idle' && time > nextScreen) {
    const modes = ['console', 'chat', 'podcast', 'music'];
    onScreen.mode = modes[(modes.indexOf(onScreen.mode) + 1) % modes.length];
    onScreen.sceneAt = now();
    nextScreen = time + (onScreen.mode === 'chat' ? 10 : 8);
  }
  moveCamera(time, delta);
  if (window.intro?.hold) window.intro.hold();
  world.fit(height * sharp, camera.fov);

  // The speech bubble follows his head.
  hero.face.getWorldPosition(bubbleAt);
  bubbleAt.y += 0.15;
  camera.updateMatrixWorld();
  bubbleAt.project(camera);
  placeBubble((bubbleAt.x * 0.5 + 0.5) * width, (-bubbleAt.y * 0.5 + 0.5) * height);

  // From far away the monitor can go at half the pace.
  if (state !== 'dive') {
    if (frames % 2) refreshScreen();
    else if (frames % 4 === 0) refreshWallpaper();
  }
  draw();
}

// A note for the curious who open the developer tools.
console.log('%cAldepeOS', 'font: 20px monospace; color: #4fffe0; background: #0b1230; padding: 4px 10px');
console.log('Curious? This whole island is made in code with three.js, with no downloaded models. Code at https://github.com/Aldepe. Try typing "sudo", "coffee" or "bug", or the usual code: ↑↑↓↓←→←→BA.');

/** Waits until the graphics card has done everything it was asked for. */
const finished = () => new Promise((done) => {
  const gl = renderer.getContext();
  const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const look = () => (gl.clientWaitSync(mark, 0, 0) === gl.TIMEOUT_EXPIRED ? setTimeout(look, 20) : done());
  look();
});

const drawDive = () => (glow ? glow.render(dive.scene, dive.camera) : renderer.render(dive.scene, dive.camera));

/** Draws each part once behind the loading screen, so nothing stops the pictures later. */
async function drawAll() {
  scene.environment = world.reflections.paint();
  world.reflections.dispose();
  refreshWallpaper();
  refreshScreen();
  dive.update(0, width / height);
  drawDive();
  moveCamera(0, 0);
  // Twice, because some things take turns.
  for (let i = 0; i < 2; i++) {
    frames += 1;
    draw();
  }
  await finished();
}

/** Builds everything with the photo and the character made at build time, and starts the scene. */
async function loadScene() {
  try {
    // A link straight to a section goes to the desktop at once: the character is not needed.
    await new Promise((resolve) => setTimeout(resolve));
    if (state === 'done') return;
    const clouds = loadClouds();
    // Without the photo he gets a sculpted face.
    const files = Promise.all([loadBaked(`./intro/${light ? 'hero-lite' : 'hero'}.bin`), loadFacePhoto().catch(() => null)]);
    buildIsland(clouds.pictures);
    const [pieces, photo] = await files;
    if (state === 'done') return;
    buildHim(pieces, photo);
    resize();
    moveCamera(0, 0);
    camera.updateMatrixWorld();
    rehearse(() => {
      drawDive();
      // From his chair the sun is in sight, and then the glow has one more step.
      glow?.render(dive.scene, camera);
    });
    // This stops the page for a while. Now it is the graphics card that has work to do.
    prepareSound();
    await Promise.all([...asked, clouds.here, wallpaper.ready]);
    if (state === 'done') return;
    await drawAll();
    if (state === 'done') return;
    state = 'arrival';
    clock.reset();
    // After changing the language he is already there.
    if (comesFromLanguage) finishArrival();
    frame();
    boot.classList.add('gone');
    renderer.setAnimationLoop(frame);
  } catch (error) {
    console.error(error);
    showPage(true);
  }
}
if (!renderer) showPage(true);
else loading = loadScene();

// Test hooks, only while developing.
if (import.meta.env.DEV && params.has('debug')) {
  window.intro = {
    get state() { return state; },
    THREE, camera, clock, scene, onScreen, swivel, renderer,
    draw() { frames += 1; draw(); },
    get mirror() { return mirror; },
    get hero() { return hero; },
    look(p, t, fov = 40) {
      this.hold = () => { camera.position.set(...p); camera.lookAt(...t); camera.fov = fov; camera.updateProjectionMatrix(); };
    },
    get world() { return world; },
    get glow() { return glow; },
    get flyer() { return flyer; },
    /** Goes to a second of the arrival. */
    arrive(t) { arrived = flown = t; },
    play(name, forced) { forcedRoll = forced ?? 0; resetProps(); startAct(name, clock.getElapsed()); },
    get dragon() { return dragon; },
    get chair() { return chair.seat; },
  };
}

/** Goes straight to the desktop. */
export function leave() {
  showPage(true);
}
