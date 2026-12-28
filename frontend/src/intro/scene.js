import * as THREE from 'three';
import { loadHero } from './hero.js';
import { loadFacePhoto } from './facephoto.js';
import { createDesk, DESK_TOP } from './desk.js';
import { createDragon } from './dragon.js';
import { drawSequence, GLITCH_END, TUNNEL_END, BOOT_END, POWER_END } from './transition.js';
import { toggleSound, play, armSound, sound } from './audio.js';
import { say, placeBubble, hideBubble, shout, confetti } from './fx.js';
import { createRoom, periodOf, lookOf } from './room.js';
import { createMonitor, SCREEN } from './monitor.js';
import { createLight } from './light.js';
import { createMirror, MIRRORED } from './mirror.js';
import { poseArm, restTargets } from './rig.js';
import { addOutlines } from './materials.js';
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
const dpr = Math.min(window.devicePixelRatio || 1, light ? 1.25 : 2);
// Without WebGL there is no scene, and the site starts on the desktop.
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ antialias: !light, preserveDrawingBuffer: import.meta.env.DEV && params.has('debug') });
  renderer.setPixelRatio(dpr);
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
scene.background = new THREE.Color(lookOf(period).back);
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
let monitor;
let mirror;
let dragon;
const swivel = new THREE.Group();

function build(built) {
  hero = built;
  desk = createDesk();
  room = createRoom(period);
  monitor = createMonitor(screenTexture);
  dragon = createDragon();
  dragon.group.visible = false;
  swivel.add(hero.root, room.seat);
  scene.add(swivel, desk.group, room.room, monitor.group, dragon.group);
  hero.glasses.traverse((o) => {
    if (o.userData.isLens) lenses.push(o);
  });
  for (const part of [hero.root, desk.group, monitor.group, room.seat, dragon.group]) addOutlines(part);
  const lights = createLight(renderer, scene, period, light);
  // What the glossy desk reflects: the things on it, his arms and the lights they need.
  if (!light) {
    mirror = createMirror(DESK_TOP);
    mirror.apply(desk.top.material);
    const reflected = [desk.things, monitor.group, dragon.group, ...hero.arms.flatMap((arm) => [arm.fore, arm.hand])];
    for (const part of reflected) part.traverse((o) => !o.userData.isOutline && o.layers.enable(MIRRORED));
    for (const lamp of [lights.sun, lights.fill, lights.screen]) lamp.layers.enable(MIRRORED);
  }
}

// --- Page that takes over at the end. ---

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
  mirror?.resize((width * dpr) / 2, (height * dpr) / 2);
  layout(width, height).icons.forEach((icon, i) => {
    Object.assign(links[i].style, { left: `${icon.x}px`, top: `${icon.y}px`, width: `${icon.w}px`, height: `${icon.h}px` });
  });
}
window.addEventListener('resize', resize);

const now = () => performance.now() / 1000;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth01 = (t, a, b) => THREE.MathUtils.smoothstep(t, a, b);

// "idle": typing, with a hello now and then. "zoom": into the screen. "done": the page.
let state = 'idle';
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
  if (state !== 'idle' || !hero) return;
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
  if (state !== 'idle' || !hero) return;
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
const raycaster = new THREE.Raycaster();
function pick(e) {
  raycaster.setFromCamera(new THREE.Vector2((e.clientX / width) * 2 - 1, -(e.clientY / height) * 2 + 1), camera);
  const targets = [
    ['die', desk.die],
    ['mug', desk.mug],
    ['dragon', dragon.group.visible ? dragon.group : null],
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
  if (!hero || state !== 'idle' || performance.now() - lastHover < 90) return;
  lastHover = performance.now();
  const name = pick(e);
  stage.style.cursor = name ? 'pointer' : 'default';
  stage.title = name ? TIPS[name] : '';
});
stage.addEventListener('pointerdown', (e) => {
  if (hero && state === 'idle') {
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
const lap = (s) => ({ wrist: new V(s * 0.12, 0.1, 0.16), ahead: new V(s * 0.05, 0.05, 1) });
const tmpA = new V();
const tmpB = new V();
let nextKey = 0;
let burstLeft = 4;
const armOf = (side) => hero.arms.find((a) => a.side === side);
const fade = (t, a, b, c, d) => smooth01(t, a, b) * (1 - smooth01(t, c, d));

/**
 * The hello: he turns on the chair towards the camera, pushes his glasses up
 * with a finger, winks, and turns back to the keyboard. t goes from 0 to 1.
 */
function hello(t) {
  const turn = fade(t, 0.0, 0.22, 0.8, 1);
  swivel.rotation.y = turn * 1.55;
  const greet = fade(t, 0.1, 0.3, 0.75, 0.92);
  hero.head.rotation.set(greet * -0.17, greet * 0.72, fade(t, 0.55, 0.62, 0.7, 0.76) * -0.12);
  const handsAway = fade(t, 0.02, 0.18, 0.82, 0.98);
  // Right hand goes up to the bridge of the glasses and pushes them.
  const reach = fade(t, 0.28, 0.4, 0.52, 0.64);
  hero.head.updateMatrix();
  const bridge = new V(0, 0.0, 0.16).applyMatrix4(hero.head.matrix);
  hero.glasses.position.y = fade(t, 0.4, 0.46, 0.85, 0.95) * 0.004;
  for (const arm of hero.arms) {
    const rest = restTargets(arm.side);
    const l = lap(arm.side);
    tmpA.lerpVectors(rest.wrist, l.wrist, handsAway);
    tmpB.lerpVectors(rest.ahead, l.ahead, handsAway);
    let curl = 1 - handsAway * 0.4;
    let up;
    if (arm.side > 0 && reach > 0) {
      // Only the index finger stays straight, pointing at the bridge of the glasses.
      tmpA.lerp(bridge.clone().add(new V(0.01, -0.088, 0.05)), reach);
      tmpB.lerp(bridge.clone().add(new V(0, 0.25, -0.03)), reach);
      const fist = THREE.MathUtils.lerp(curl, 1.6, reach);
      curl = [THREE.MathUtils.lerp(curl, -0.3, reach), fist, fist, fist];
      up = new V(0, 0.3, 1).normalize();
    }
    poseArm(arm, tmpA, tmpB, curl, up);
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
  for (const arm of hero.arms) {
    if (arm.side === busy) continue;
    arm.offset = (arm.offset ?? new V()).lerp(arm.shift ?? new V(), 1 - Math.exp(-delta * 14));
    const rest = restTargets(arm.side);
    poseArm(arm, rest.wrist.add(arm.offset), rest.ahead, 1);
  }
  hero.head.rotation.set(-0.05 + Math.sin(time * 0.7) * 0.02, Math.sin(time * 0.45) * 0.08, 0);
  hero.glasses.position.y = 0;
  const wink = time % 3.9;
  for (const e of hero.eyes) e.blink(wink < 0.2 ? Math.sin((wink / 0.2) * Math.PI) : 0);
}

/** Turns the head a bit towards a point, by weight w. */
function lookTowards(point, w) {
  const head = new V();
  hero.head.getWorldPosition(head);
  const d = point.clone().sub(head);
  const yaw = THREE.MathUtils.clamp(Math.atan2(d.x, d.z), -0.7, 0.7);
  const pitch = THREE.MathUtils.clamp(Math.atan2(-d.y, Math.hypot(d.x, d.z)), -0.3, 0.5);
  hero.head.rotation.y = THREE.MathUtils.lerp(hero.head.rotation.y, yaw, w);
  hero.head.rotation.x = THREE.MathUtils.lerp(hero.head.rotation.x, pitch, w);
}

// The D20: he flicks it across the desk. A 20 is a critical hit, a 1 spills the coffee.

const dieSpots = [new V(0.3, DESK_TOP + 0.025, 0.56), new V(0.47, DESK_TOP + 0.025, 0.6)];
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

const MUG_HOME = new V(0.32, DESK_TOP, 0.42);
const MUG_TURN = 2.2;

function dice(t) {
  const reach = fade(t, 0, 0.14, 0.24, 0.4);
  const flick = smooth01(t, 0.14, 0.2);
  const rest = restTargets(1);
  tmpA.lerpVectors(rest.wrist, dieFrom.clone().add(new V(-0.03, 0.05, -0.08)), reach);
  tmpA.z += flick * reach * 0.05;
  tmpB.lerpVectors(rest.ahead, dieFrom.clone().add(new V(0, -0.1, 0.4)), reach);
  poseArm(armOf(1), tmpA, tmpB, 1 - reach * 0.6 + flick * reach * 0.4);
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
    die.position.y = DESK_TOP + 0.019 + Math.abs(Math.sin(k * Math.PI * 2.5)) * 0.07 * (1 - k) ** 1.5;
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
    desk.mug.position.set(MUG_HOME.x + tip * 0.04, MUG_HOME.y + tip * 0.036 + Math.sin(smooth01(t, 0.9, 0.98) * Math.PI) * 0.05, MUG_HOME.z - tip * 0.03);
    desk.mug.rotation.set(tip * 1.5, MUG_TURN, 0, 'YXZ');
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
  hero.head.rotation.x -= sip * 0.18;
  hero.head.rotation.y *= 1 - reach;
  // He turns a little towards the camera, so the sip and the fog are seen.
  const turn = fade(t, 0.12, 0.3, 0.7, 0.88);
  swivel.rotation.y = turn * 0.75;
  hero.head.rotation.y += turn * 0.25;
  // The other hand rests on the lap while he is turned.
  const free = lap(-1);
  poseArm(armOf(-1), restTargets(-1).wrist.lerp(free.wrist, turn), restTargets(-1).ahead.lerp(free.ahead, turn), 1 - turn * 0.4);
  swivel.updateMatrixWorld(true);
  const mouth = new V(0, -0.075, 0.1).applyMatrix4(hero.head.matrixWorld);
  const target = mouth.add(new V(0, -0.085, 0.07));
  desk.mug.position.lerpVectors(MUG_HOME, target, lift);
  desk.mug.rotation.set(-(0.25 * lift + 0.85 * sip), THREE.MathUtils.lerp(MUG_TURN, turn, lift), 0, 'YXZ');
  desk.mug.updateMatrixWorld();
  const handle = desk.mug.localToWorld(new V(0.06, 0.045, 0));
  const centre = desk.mug.localToWorld(new V(0, 0.045, 0));
  const out = handle.clone().sub(centre).normalize();
  const rest = restTargets(1);
  const toBody = (p) => hero.root.worldToLocal(p.clone());
  tmpA.lerpVectors(rest.wrist, toBody(handle.clone().addScaledVector(out, 0.05).add(new V(0, -0.01, 0))), reach);
  tmpB.lerpVectors(rest.ahead, toBody(centre), reach);
  poseArm(armOf(1), tmpA, tmpB, 1 + reach * 0.4);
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
  desk.mug.position.copy(MUG_HOME);
  desk.mug.rotation.set(0, MUG_TURN, 0, 'YXZ');
  desk.puddle.scale.setScalar(0.001);
  if (rollShown === false && roll) {
    desk.die.position.copy(dieTo);
    desk.die.quaternion.copy(dieEnd);
  }
  dragon.group.visible = false;
  hideBubble();
}

function runScenes(time, delta) {
  if (state === 'idle' && !act && time > nextAct) startAct(ORDER[order++ % ORDER.length], time);
  if (act) {
    const { duration, run, arm } = ACTS[act.name];
    const t = (time - act.at) / duration;
    if (t >= 1) {
      resetProps();
      nextAct = time + 4 + Math.random() * 3;
      nextQuote = Math.max(nextQuote, time + 2);
    } else {
      if (arm !== 2) {
        swivel.rotation.y = 0;
        typing(time, delta, arm);
      }
      run(t, time);
      return;
    }
  }
  swivel.rotation.y = 0;
  typing(time, delta);
  if (state === 'idle' && time > nextQuote) {
    say(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    nextQuote = time + 10 + Math.random() * 6;
  }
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
function frame() {
  clock.update();
  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.getElapsed();

  const freeze = window.intro?.freeze;
  if (freeze) {
    if (freeze.name !== 'dice' || roll) ACTS[freeze.name].run(freeze.t, time);
  } else runScenes(time, delta);
  hero.torso.scale.y = 1 + Math.sin(time * 1.4) * 0.004;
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
  hero.head.getWorldPosition(bubbleAt);
  bubbleAt.y += 0.15;
  bubbleAt.project(camera);
  placeBubble((bubbleAt.x * 0.5 + 0.5) * width, (-bubbleAt.y * 0.5 + 0.5) * height);

  drawScreen(screenCtx);
  screenTexture.needsUpdate = true;
  mirror?.render(renderer, scene, camera);
  renderer.render(scene, camera);
}

// A note for the curious who open the developer tools.
console.log('%cAldepeOS', 'font: 20px monospace; color: #4fffe0; background: #0b1230; padding: 4px 10px');
console.log('Curious? Everything in this room is made in code with three.js, with no downloaded models. Code at https://github.com/Aldepe. Try typing "sudo", "coffee" or "bug", or the usual code: ↑↑↓↓←→←→BA.');

/** Loads the photo and the character made at build time, then starts the scene. */
async function loadScene() {
  try {
    // Without the photo he gets a sculpted face.
    const photo = await loadFacePhoto().catch(() => null);
    // A link straight to a section is already on the desktop: the character is not needed.
    if (state === 'done') return;
    const built = await loadHero(photo, light);
    if (state === 'done') return;
    build(built);
    resize();
    boot.classList.add('gone');
    start.classList.add('on');
    clock.reset();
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
  };
}

/** Goes straight to the desktop, without the intro. */
export function showDesktop() {
  showPage(true);
}
