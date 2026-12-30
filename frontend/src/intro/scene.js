import * as THREE from 'three';
import { loadBaked } from './baked.js';
import { createHero } from './hero.js';
import { loadFacePhoto } from './facephoto.js';
import { DESK_TOP } from './skeleton.js';
import { createDesk, DIE_HOME, MUG_HOME, MUG_TURN, SPILL } from './desk.js';
import { createDragon } from './dragon.js';
import { drawSequence, GLITCH_END, TUNNEL_END, BOOT_END, POWER_END } from './transition.js';
import { toggleSound, play, armSound, sound } from './audio.js';
import { say, placeBubble, hideBubble, shout, confetti } from './fx.js';
import { createRoom, lookOf } from './room.js';
import { createChair } from './chair.js';
import { periodOf } from './time.js';
import { createMonitor, SCREEN } from './monitor.js';
import { createLight } from './light.js';
import { createMirror, MIRRORED } from './mirror.js';
import { aimHand, pointAt, restTargets, lapTargets } from './rig.js';
import { addOutlines, SHARED, useSimpleMaterials } from './materials.js';
import { drawDesktop, createDesktopState, layout, CODE_LENGTH, ICONS } from './desktop.js';
import { t as tr, lang, setLang, LANGS, LANG_NAMES, GREETINGS } from './i18n.js';
import { PALETTE } from './theme.js';
import './intro.css';

const params = new URLSearchParams(location.search);

// The intro lives in its own layer over the site. The desktop icons lead to the sections.
const root = document.createElement('div');
root.id = 'intro';
root.innerHTML = `
  <div id="stage" aria-hidden="true"></div>
  <div id="start">
    <span class="stars"><span class="press aero" role="button" tabindex="0">PRESS START</span></span>
    <div class="note"><p class="hint">${tr('start.hint')}</p><p class="tip">${tr('start.tip')}</p></div>
  </div>
  <div id="languages" role="group" aria-label="${tr('bar.lang')}">
    ${LANGS.map((code) => `<button type="button" class="aero${code === lang ? ' green' : ''}" lang="${code}" data-code="${code}" aria-pressed="${code === lang}">${LANG_NAMES[code]}</button>`).join('')}
  </div>
  <button id="cv" class="aero" type="button">${tr('cv')}</button>
  <button id="sound" class="aero${sound.on ? ' green' : ''}" type="button">${tr(sound.on ? 'sound.on' : 'sound.off')}</button>
  <nav id="menu" aria-label="AldepeOS">
    <canvas id="desktop" aria-hidden="true"></canvas>
    ${ICONS.map((id) => `<a href="#/${id}">${tr(`sec.${id}`)}</a>`).join('')}
  </nav>
  <div id="boot"><p class="logo">AldepeOS</p><div class="bar"><i></i></div><p>${tr('loading')}</p></div>`;
document.body.append(root);
document.documentElement.lang = lang;

const stage = document.getElementById('stage');
const page = document.getElementById('menu');
const start = document.getElementById('start');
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
  renderer = new THREE.WebGLRenderer({ antialias: true, failIfMajorPerformanceCaveat: true, preserveDrawingBuffer: import.meta.env.DEV && params.has('debug') });
  renderer.setPixelRatio(dpr);
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  stage.append(renderer.domElement);
} catch (error) {
  console.warn('No WebGL, the intro is skipped.', error);
}

// Day, sunset or night, from the visitor's clock (or ?hora=13 to try).
const hour = params.has('hora') ? Number(params.get('hora')) : new Date().getHours();
const period = periodOf(hour);

// The monitor shows the same picture as the page that replaces it at the end.
const screenCanvas = document.createElement('canvas');
const screenCtx = screenCanvas.getContext('2d');
const screenTexture = new THREE.CanvasTexture(screenCanvas);
screenTexture.colorSpace = THREE.SRGBColorSpace;
screenTexture.anisotropy = 8;
// Changing its colours on the way to the graphics card took 30 ms of every frame. three.js treats a
// video as it is and changes the colours later, in the material, which takes almost nothing.
screenTexture.isVideoTexture = true;
screenTexture.update = () => {};
const desktop = createDesktopState(period);
desktop.typed = 40;
let nextScreen = 10;

const scene = new THREE.Scene();
scene.background = new THREE.Color(lookOf(period).side);
const camera = new THREE.PerspectiveCamera(42, 1, 0.02, 20);

// Over his right shoulder, far enough to see the screen and, when he turns, his face.
const startPos = new THREE.Vector3(0.78, 0.95, -0.86);
const startLook = new THREE.Vector3(-0.08, 0.44, 0.52);
// On tall screens the shot opens up and moves back, so the monitor still fits.
const START = startPos.clone();
let baseFov = 42;
function fitShot() {
  const tall = THREE.MathUtils.clamp(1.25 - camera.aspect, 0, 1);
  baseFov = 42 + tall * 22;
  startPos.copy(START).addScaledVector(START.clone().sub(startLook).normalize(), tall * 0.5);
}
const FINAL_DISTANCE = 0.3;
const endPos = new THREE.Vector3(SCREEN.center.x, SCREEN.center.y, SCREEN.center.z - FINAL_DISTANCE);
const finalFov = THREE.MathUtils.radToDeg(2 * Math.atan(SCREEN.height / 2 / FINAL_DISTANCE));
const path = new THREE.CatmullRomCurve3([startPos, new THREE.Vector3(0.38, 0.72, 0.0), new THREE.Vector3(0.17, 0.5, 0.26), endPos]);

let hero;
let desk;
let room;
let chair;
let monitor;
let mirror;
let dragon;
const swivel = new THREE.Group();

function build(pieces, photo) {
  if (light) useSimpleMaterials();
  hero = createHero(pieces, photo, light);
  desk = createDesk();
  room = createRoom(period);
  chair = createChair(pieces);
  monitor = createMonitor(screenTexture);
  dragon = createDragon(pieces.dragon);
  dragon.group.visible = false;
  swivel.add(hero.root, chair.seat);
  scene.add(swivel, chair.foot, desk.group, room.room, monitor.group, dragon.group);
  hero.glasses.traverse((o) => {
    if (o.userData.isLens) lenses.push(o);
  });
  for (const part of [swivel, chair.foot, desk.group, monitor.group, dragon.group]) addOutlines(part);
  shades = [
    [desk.mug, 0, 0.034, 0, 0.037], [desk.die, 0, 0, 0, 0.026], [dragon.group, 0, 0.022, 0, 0.034],
    ...['-', '+'].flatMap((side) => [[hero.bones[`hand${side}`], 0, -0.004, 0.045, 0.034], [hero.bones[`hand${side}`], 0, -0.03, 0.105, 0.028]]),
  ];
  if (light) for (const part of [swivel, dragon.group, desk.mug, desk.die]) part.traverse((o) => { o.castShadow = false; });
  createLight(renderer, scene, period, light);
  // What the glossy desk reflects: the things on it, his arms and the lights they need.
  if (!light) {
    mirror = createMirror(DESK_TOP);
    mirror.apply(desk.top.material);
    const reflected = [desk.things, monitor.group, dragon.group, hero.hoodie, ...hero.hands];
    for (const part of reflected) part.traverse((o) => !o.userData.isOutline && o.layers.enable(MIRRORED));
    scene.traverse((o) => o.isLight && o.layers.enable(MIRRORED));
  }
}

// --- Page that takes over at the end. ---

// How many pixels the scene is drawn with. The page that comes after always has all of them.
let sharp = dpr;
function sharpen(ratio) {
  sharp = ratio;
  renderer?.setPixelRatio(sharp);
  mirror?.resize((width * sharp) / 2, (height * sharp) / 2);
}
/** When it goes under 40 frames per second, the scene gets fewer pixels, so it keeps moving well. */
let pace = 1 / 60;
function keepPace(delta) {
  pace += (Math.min(delta, 0.1) - pace) * 0.02;
  if (pace < 1 / 40 || sharp <= 1) return;
  pace = 1 / 60;
  sharpen(Math.max(1, sharp - 0.5));
}

const pageCanvas = document.getElementById('desktop');
const pageCtx = pageCanvas.getContext('2d');
const links = [...page.querySelectorAll('a')];
let width = 1;
let height = 1;
function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  renderer?.setSize(width, height);
  camera.aspect = width / height;
  fitShot();
  camera.updateProjectionMatrix();
  for (const c of [screenCanvas, pageCanvas]) {
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
  }
  screenTexture.dispose();
  pageCanvas.style.width = `${width}px`;
  pageCanvas.style.height = `${height}px`;
  monitor?.fit(camera.aspect);
  sharpen(sharp);
  layout(width, height).icons.forEach((icon, i) => {
    Object.assign(links[i].style, { left: `${icon.x}px`, top: `${icon.y}px`, width: `${icon.w}px`, height: `${icon.h}px` });
  });
}
window.addEventListener('resize', resize);

const now = () => performance.now() / 1000;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth01 = (t, a, b) => THREE.MathUtils.smoothstep(t, a, b);

// "loading". "idle": typing, with a hello now and then. "zoom": into the screen. "done": the page.
let state = 'loading';
let zoomStart = 0;
const clock = new THREE.Timer();

// After PRESS START: glitch, tunnel of code, boot screen, monitor switching on.
let seqStart = Infinity;
function openDesktop() {
  if (desktop.mode === 'desktop') return;
  desktop.mode = 'desktop';
  desktop.selected = 0;
}
const SEQ_SOUNDS = [[0, 'pop'], [GLITCH_END, 'whoosh'], ...[0, 1, 2, 3, 4, 5].map((i) => [TUNNEL_END + 0.45 + i * 0.27, 'beep']), [BOOT_END, 'crt']];
let lastSeq = -1;
function drawScreen(ctx) {
  const t = now() - seqStart;
  for (const [at, name] of SEQ_SOUNDS) if (lastSeq < at && t >= at && t < POWER_END) play(name);
  lastSeq = t;
  if (t >= 0 && t < POWER_END) {
    drawSequence(ctx, width, height, dpr, t, (c) => drawDesktop(c, width, height, dpr, now(), desktop), (c) => {
      openDesktop();
      drawDesktop(c, width, height, dpr, now(), desktop);
    });
  } else {
    // If the tab was in the background, the sequence may have ended without being drawn.
    if (t >= POWER_END) openDesktop();
    drawDesktop(ctx, width, height, dpr, now(), desktop);
  }
}
/** Jumps to the monitor switching on, for anyone who does not want to wait. */
function skipSequence() {
  if (now() - seqStart < BOOT_END) seqStart = now() - BOOT_END;
}

// The taskbar and the first window wait until the monitor has switched on and the desktop shows.
let announced = false;
function announceDesktop() {
  if (announced || now() - seqStart < POWER_END + 0.4) return;
  announced = true;
  document.body.classList.add('desk-on');
  window.dispatchEvent(new Event('aldepe:desktop'));
}

function showPage(skip = false) {
  if (state === 'done') return;
  state = 'done';
  resize();
  boot.classList.add('gone');
  if (skip) {
    seqStart = -Infinity;
    openDesktop();
  }
  drawScreen(pageCtx);
  page.classList.add('on');
  root.classList.add('done');
  announceDesktop();
  stage.style.display = 'none';
  start.classList.add('gone');
  languages.classList.add('gone');
  links[0].focus({ preventScroll: true });
  renderer?.setAnimationLoop(null);
  const loop = () => {
    drawScreen(pageCtx);
    announceDesktop();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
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

function beginZoom() {
  if (state !== 'idle') return;
  burst();
  start.classList.add('pressed');
  languages.classList.add('gone');
  play('chime');
  state = 'zoom';
  seqStart = now() + 1.1;
  resetProps();
  zoomStart = clock.getElapsed();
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
  if (state === 'done') return skipSequence();
  if (e.key === 'Escape') {
    return showPage(true);
  }
  if (e.key === 'Enter' || e.key === ' ') {
    // On a button, these keys press that button.
    if (e.target.closest?.('button')) return;
    e.preventDefault();
    return beginZoom();
  }
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  pressed = [...pressed, key].slice(-KONAMI.length);
  if (KONAMI.every((k, i) => pressed[i] === k)) {
    pressed = [];
    return konami();
  }
  if (e.key.length !== 1) return;
  play('key');
  if (desktop.mode === 'console') desktop.typed = Math.min(CODE_LENGTH, desktop.typed + 1);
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

let stormAt = -10;
function storm() {
  stormAt = clock.getElapsed();
  play('thunder');
  const flash = document.createElement('div');
  flash.className = 'flash';
  document.body.append(flash);
  flash.animate([{ opacity: 0.6 }, { opacity: 0 }, { opacity: 0.35 }, { opacity: 0 }], { duration: 600 }).onfinish = () => flash.remove();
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
    ['window', room.glass],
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
const TIPS = Object.fromEntries(['die', 'mug', 'dragon', 'window', 'hero'].map((k) => [k, tr(`tip.${k}`)]));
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
    if (name === 'window') return storm();
    if (name === 'hero') return tryAct('hello');
  }
  beginZoom();
});
start.addEventListener('pointerdown', beginZoom);
// Screen readers and other aids send only a click.
start.addEventListener('click', beginZoom);
cvButton.addEventListener('click', () => {
  if (state === 'done') return skipSequence();
  showPage(true);
});
languages.addEventListener('click', (e) => {
  const code = e.target.closest('button')?.dataset.code;
  if (code && code !== lang) setLang(code);
});
armSound();
const soundButton = document.getElementById('sound');
soundButton.addEventListener('click', () => {
  const on = toggleSound();
  soundButton.textContent = tr(on ? 'sound.on' : 'sound.off');
  soundButton.classList.toggle('green', on);
});
page.addEventListener('pointerdown', skipSequence);
links.forEach((link, i) => {
  link.addEventListener('focus', () => (desktop.selected = i));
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
  posture.look.set(greet * -0.17 + reach * 0.05, greet * 0.72, fade(t, 0.55, 0.62, 0.7, 0.76) * -0.12);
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
      if (desktop.mode === 'console') desktop.typed = Math.min(CODE_LENGTH, desktop.typed + 2);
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
  const want = new V(0, 1, 0).lerp(startPos.clone().sub(dieTo).normalize(), 0.45).normalize();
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
  const toCam = Math.atan2(startPos.x - p.x, startPos.z - p.z);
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
let nextAct = 0.8;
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
  if (state === 'idle' && !act && time > nextAct) startAct(ORDER[order++ % ORDER.length], time);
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

const lookAt = new V();
function placeCamera(t) {
  camera.position.copy(path.getPoint(t));
  lookAt.lerpVectors(startLook, SCREEN.center, smooth01(t, 0, 0.8));
  camera.lookAt(lookAt);
  camera.fov = THREE.MathUtils.lerp(baseFov, finalFov, smooth01(t, 0.2, 1));
  camera.updateProjectionMatrix();
}

const bubbleAt = new V();
let frames = 0;
function frame() {
  frames += 1;
  clock.update();
  keepPace(clock.getDelta());
  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.getElapsed();

  const freeze = window.intro?.freeze;
  if (freeze) {
    if (freeze.name !== 'dice' || roll) playAct(freeze.name, freeze.t, time, delta);
  } else runScenes(time, delta);
  // He breathes.
  posture.lean -= Math.sin(time * 1.4) * 0.006;
  hero.settle(posture, delta);
  scene.updateMatrixWorld();
  shadeDesk();
  desk.update(time);
  room.update(time, delta);
  if (period === 'night' && state === 'idle' && time > (frame.nextStorm ??= 20 + Math.random() * 20)) {
    frame.nextStorm = time + 25 + Math.random() * 30;
    stormAt = time;
    play('thunder');
  }
  const bolt = Math.max(0, 1 - (time - stormAt) / 0.7);
  room.lightning(bolt * (Math.sin(time * 70) > 0 ? 1 : 0.3));

  // Fogged glasses clear up slowly.
  fog = Math.max(0, fog - delta * 0.22);
  for (const lens of lenses) {
    lens.material.opacity = 0.06 + fog * 0.7;
  }

  if (state === 'idle') {
    // While waiting, the screen moves between the console, a team chat, a podcast and music.
    if (time > nextScreen) {
      const modes = ['console', 'chat', 'podcast', 'music'];
      desktop.mode = modes[(modes.indexOf(desktop.mode) + 1) % modes.length];
      desktop.sceneAt = now();
      nextScreen = time + (desktop.mode === 'chat' ? 10 : 8);
    }
    camera.position.copy(startPos).add(new V(Math.sin(time * 0.5) * 0.008, Math.sin(time * 0.8) * 0.005, 0));
    camera.lookAt(startLook);
    camera.fov = baseFov;
    camera.updateProjectionMatrix();
  } else if (state === 'zoom') {
    const raw = Math.min(1, (time - zoomStart) / 3.2);
    if (desktop.mode === 'console') desktop.typed = Math.min(CODE_LENGTH, desktop.typed + delta * 90);
    placeCamera(ease(raw));
    if (raw >= 1) {
      showPage();
      return;
    }
  }
  if (window.intro?.hold) window.intro.hold();

  // The speech bubble follows his head.
  hero.face.getWorldPosition(bubbleAt);
  bubbleAt.y += 0.15;
  bubbleAt.project(camera);
  placeBubble((bubbleAt.x * 0.5 + 0.5) * width, (-bubbleAt.y * 0.5 + 0.5) * height);

  // From far away the monitor can go at half the pace.
  if (state === 'zoom' || frames % 2) {
    drawScreen(screenCtx);
    screenTexture.needsUpdate = true;
  }
  mirror?.render(renderer, scene, camera);
  renderer.render(scene, camera);
}

// A note for the curious who open the developer tools.
console.log('%cAldepeOS', 'font: 20px monospace; color: #4fffe0; background: #0b1230; padding: 4px 10px');
console.log('Curious? Everything in this room is made in code with three.js, with no downloaded models. Code at https://github.com/Aldepe. Try typing "sudo", "coffee" or "bug", or the usual code: ↑↑↓↓←→←→BA.');

/** Loads the photo and the character made at build time, then starts the scene. */
async function loadScene() {
  try {
    // A link straight to a section goes to the desktop at once: the character is not needed.
    await new Promise((resolve) => setTimeout(resolve));
    if (state === 'done') return;
    // Without the photo he gets a sculpted face.
    const [pieces, photo] = await Promise.all([loadBaked(`./intro/${light ? 'hero-lite' : 'hero'}.bin`), loadFacePhoto().catch(() => null)]);
    if (state === 'done') return;
    build(pieces, photo);
    resize();
    // The graphics card gets everything ready at once, while the page still answers.
    await renderer.compileAsync(scene, camera);
    if (state === 'done') return;
    state = 'idle';
    clock.reset();
    frame();
    boot.classList.add('gone');
    start.classList.add('on');
    renderer.setAnimationLoop(frame);
  } catch (error) {
    console.error(error);
    showPage(true);
  }
}
if (!renderer || matchMedia('(prefers-reduced-motion: reduce)').matches) showPage(true);
else loadScene();

// Test hooks, only while developing.
if (import.meta.env.DEV && params.has('debug')) {
  window.intro = {
    get state() { return state; },
    camera, clock, scene, desktop, swivel, renderer,
    get mirror() { return mirror; },
    get hero() { return hero; },
    look(p, t, fov = 40) {
      this.hold = () => { camera.position.set(...p); camera.lookAt(...t); camera.fov = fov; camera.updateProjectionMatrix(); };
    },
    at(t) { this.hold = () => placeCamera(t); },
    play(name, forced) { forcedRoll = forced ?? 0; resetProps(); startAct(name, clock.getElapsed()); },
    get dragon() { return dragon; },
    get chair() { return chair.seat; },
  };
}

/** Goes straight to the desktop, without the intro. */
export function showDesktop() {
  showPage(true);
}
