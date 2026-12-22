// The section windows on the desktop (ADR-0016): each icon opens its own window,
// which can be dragged, brought to the front, minimised to the taskbar and closed.
// The address follows the window in front, so a section can still be linked.
import './windows.css';
import { t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';
import { VIEWS } from './views.js';

const layer = document.createElement('div');
layer.id = 'windows';
const tasks = document.createElement('div');
tasks.id = 'tasks';
document.body.append(layer, tasks);

const open = new Map(); // id -> { el, task, minimised }
let front = 10;
const phone = () => matchMedia('(max-width: 820px)').matches;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isWindow = (id) => id in VIEWS;

function setAddress(id) {
  history.replaceState(null, '', id ? `#/${id}` : '#/');
}

/** The window shown last that is not minimised, if any. */
function topWindow() {
  let best = null;
  for (const [id, w] of open) if (!w.minimised && (!best || +w.el.style.zIndex > +open.get(best).el.style.zIndex)) best = id;
  return best;
}

function bringToFront(id) {
  const w = open.get(id);
  w.el.style.zIndex = ++front;
  for (const [other, o] of open) {
    o.el.classList.toggle('top', other === id);
    o.task.classList.toggle('top', other === id && !o.minimised);
  }
}

/** Plays a move between the window and another box on screen, like an icon or a taskbar button. */
function fly(el, box, reverse) {
  if (calm() || !box) return Promise.resolve();
  const r = el.getBoundingClientRect();
  const dx = box.left + box.width / 2 - (r.left + r.width / 2);
  const dy = box.top + box.height / 2 - (r.top + r.height / 2);
  const far = { transform: `translate(${dx}px, ${dy}px) scale(0.12)`, opacity: 0 };
  const frames = reverse ? [{ transform: 'none', opacity: 1 }, far] : [far, { transform: 'scale(1.03)', opacity: 1, offset: 0.75 }, { transform: 'none', opacity: 1 }];
  return el.animate(frames, { duration: reverse ? 260 : 420, easing: reverse ? 'ease-in' : 'cubic-bezier(.2,.9,.3,1.15)', fill: reverse ? 'forwards' : 'none' }).finished;
}

const iconBox = (id) => document.querySelector(`#menu a[href="#/${id}"]`)?.getBoundingClientRect();

/** Opens the window, or brings it back if it is already open. */
export function openWindow(id) {
  if (open.has(id)) {
    const w = open.get(id);
    if (w.minimised) restore(id);
    else bringToFront(id);
    return;
  }
  const n = open.size;
  const width = Math.min(VIEWS[id].width ?? 640, innerWidth - 150);
  const height = Math.min(VIEWS[id].height ?? 720, innerHeight - 100);
  const el = document.createElement('section');
  el.className = 'win';
  el.tabIndex = -1;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', tr(`sec.${id}`));
  Object.assign(el.style, { left: `${110 + n * 34}px`, top: `${24 + n * 28}px`, width: `${width}px`, height: `${height}px` });
  el.innerHTML = `
    <header class="win-bar">
      <span class="win-orb" aria-hidden="true"></span>
      <h2>${escape(tr(`sec.${id}`))}</h2>
      <button class="win-min" type="button" aria-label="${escape(tr('win.min'))}"></button>
      <button class="win-close" type="button" aria-label="${escape(tr('win.close'))}"></button>
    </header>
    <div class="win-body"><p class="win-note">${escape(tr('win.loading'))}</p></div>`;
  layer.append(el);

  const task = document.createElement('button');
  task.type = 'button';
  task.className = 'task';
  task.textContent = tr(`sec.${id}`);
  tasks.append(task);

  open.set(id, { el, task, minimised: false });
  bringToFront(id);
  el.focus({ preventScroll: true });
  fly(el, iconBox(id));

  el.addEventListener('pointerdown', () => {
    if (topWindow() !== id) {
      bringToFront(id);
      setAddress(id);
    }
  });
  el.querySelector('.win-close').addEventListener('click', () => closeWindow(id));
  el.querySelector('.win-min').addEventListener('click', () => minimise(id));
  task.addEventListener('click', () => {
    const w = open.get(id);
    if (w.minimised) restore(id);
    else if (topWindow() === id) minimise(id);
    else {
      bringToFront(id);
      setAddress(id);
    }
  });
  drag(el, el.querySelector('.win-bar'));

  const body = el.querySelector('.win-body');
  VIEWS[id].render(body).catch((error) => {
    console.error(error);
    body.innerHTML = `<p class="win-note">${escape(tr('win.error'))}</p>`;
  });
}

function minimise(id) {
  const w = open.get(id);
  w.minimised = true;
  w.task.classList.remove('top');
  fly(w.el, w.task.getBoundingClientRect(), true).then(() => {
    if (w.minimised) w.el.hidden = true;
  });
  afterLeaving(id);
}

function restore(id) {
  const w = open.get(id);
  w.minimised = false;
  w.el.getAnimations().forEach((a) => a.cancel());
  w.el.hidden = false;
  bringToFront(id);
  setAddress(id);
  fly(w.el, w.task.getBoundingClientRect());
}

export function closeWindow(id) {
  const w = open.get(id);
  if (!w) return;
  open.delete(id);
  w.task.remove();
  const done = () => w.el.remove();
  if (calm()) done();
  else w.el.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(0.9)', opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).finished.then(done);
  afterLeaving(id);
}

/** After a window goes away, the address and the focus move to the next one. */
function afterLeaving(id) {
  const next = topWindow();
  if (next) bringToFront(next);
  if (location.hash === `#/${id}`) setAddress(next);
  (next ? open.get(next).el : document.querySelector(`#menu a[href="#/${id}"]`))?.focus({ preventScroll: true });
}

/** Coming back to the plain desktop (Escape or the back button) closes the window in front. */
export function closeTopWindow() {
  const id = topWindow();
  if (id) closeWindow(id);
}

// Escape closes the window in front, before anything else hears the key.
window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !document.body.classList.contains('intro-on') || !topWindow()) return;
  event.stopImmediatePropagation();
  closeTopWindow();
}, true);

/** Drag by the title bar, keeping the bar on screen. Not on phones, where windows fill the screen. */
function drag(el, bar) {
  bar.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button') || phone()) return;
    const startX = event.clientX - el.offsetLeft;
    const startY = event.clientY - el.offsetTop;
    bar.setPointerCapture(event.pointerId);
    el.classList.add('moving');
    const move = (e) => {
      el.style.left = `${Math.min(innerWidth - 90, Math.max(90 - el.offsetWidth, e.clientX - startX))}px`;
      el.style.top = `${Math.min(innerHeight - 90, Math.max(0, e.clientY - startY))}px`;
    };
    const stop = () => {
      el.classList.remove('moving');
      bar.removeEventListener('pointermove', move);
      bar.removeEventListener('pointerup', stop);
      bar.removeEventListener('pointercancel', stop);
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', stop);
    bar.addEventListener('pointercancel', stop);
  });
}
