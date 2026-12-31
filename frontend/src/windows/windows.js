// The section window on the desktop (ADR-0020): one window, always the same size and in the middle.
// Opening another section swaps what it shows. The address follows the section, so it can be linked.
import './windows.css';
import { COLOURS, iconPicture } from '../desktop/icons.js';
import { iconOf } from '../desktop/desktop.js';
import { t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';
import { VIEWS } from './views.js';

const layer = document.createElement('div');
layer.id = 'windows';
layer.inert = true;
layer.innerHTML = `
  <section class="win" tabindex="-1" role="dialog" hidden>
    <header class="win-head">
      <span class="win-bubbles" aria-hidden="true">${'<i></i>'.repeat(5)}</span>
      <span class="win-icon" aria-hidden="true"></span>
      <h2></h2>
      <button class="win-close" type="button" aria-label="${escape(tr('win.close'))}"></button>
    </header>
    <div class="win-body" tabindex="0"></div>
  </section>`;
document.body.append(layer);

const win = layer.querySelector('.win');
const title = win.querySelector('h2');
const body = win.querySelector('.win-body');
let current = null;
let shown = 0; // Counts each opening, so a slow section that finishes late does not replace a newer one.

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// A background tab stops its animations, so nothing waits for them longer than they should last.
const play = (el, frames, duration, easing = 'ease-out') => {
  if (calm()) return Promise.resolve();
  const animation = el.animate(frames, { duration, easing });
  return Promise.race([animation.finished.catch(() => {}), wait(duration + 50)]);
};

export const isWindow = (id) => Object.hasOwn(VIEWS, id);

const pen = document.createElement('canvas').getContext('2d');
/** How wide the name of a section is, for each pixel of its size. The letters of each system have their own width. */
function wideOf(name) {
  pen.font = `700 100px ${getComputedStyle(title).fontFamily}`;
  return pen.measureText(name).width / 100;
}

/** The top of the window has the name, the icon and the colour of its section. */
function dress(id) {
  const [dark, light] = COLOURS[id];
  const name = tr(`sec.${id}`);
  win.dataset.section = id;
  win.style.setProperty('--dark', dark);
  win.style.setProperty('--light', light);
  win.setAttribute('aria-label', name);
  title.textContent = name;
  title.style.setProperty('--wide', wideOf(name));
  win.querySelector('.win-icon').replaceChildren(iconPicture(id, 84));
}

/** It jumps out from the side of its icon, and a light crosses it. */
function jumpOut(id) {
  const icon = iconOf(id).getBoundingClientRect();
  const place = win.getBoundingClientRect();
  const x = icon.left + icon.width / 2 - place.left - place.width / 2;
  const y = icon.top + icon.height / 2 - place.top - place.height / 2;
  play(win, [
    { transform: `translate(${x * 0.25}px, ${y * 0.25 + 60}px) scale(.55) rotate(-3deg)`, opacity: 0 },
    { transform: 'translate(0, -10px) scale(1.035) rotate(.5deg)', opacity: 1, offset: 0.55 },
    { transform: 'translate(0, 3px) scale(.99)', offset: 0.78 },
    { transform: 'none' },
  ], 560, 'cubic-bezier(.2, .7, .3, 1)');
  const light = document.createElement('i');
  light.className = 'win-light';
  win.append(light);
  play(light, [{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(-130%) skewX(-18deg)', offset: 0.25 }, { transform: 'translateX(330%) skewX(-18deg)' }], 1200, 'ease-in-out').then(() => light.remove());
}

/** Draws a section once under the intro, where nobody sees it, so its data, its pictures and its effects are ready. */
export async function rehearse(id) {
  const view = await render(id);
  await Promise.all([...view.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
  if (current !== null) return;
  dress(id);
  body.replaceChildren(view);
  win.hidden = false;
  await wait(400);
  if (current === null) win.hidden = true;
}

/** Shows a section in the window, opening the window if it was closed. */
export async function openWindow(id) {
  if (current === id) return win.focus({ preventScroll: true });
  const swap = current !== null;
  const ticket = ++shown;
  current = id;
  history.replaceState(null, '', `#/${id}`);

  const content = render(id);
  if (swap) await play(body, [{ opacity: 1 }, { opacity: 0 }], 120);
  // The content is almost always there at once, and then the window has its final size from the start.
  const early = await Promise.race([content, wait(swap ? 0 : 200)]);
  if (ticket !== shown) return;
  dress(id);
  body.innerHTML = `<p class="win-note">${escape(tr('win.loading'))}</p>`;
  if (early) body.replaceChildren(early);
  body.scrollTop = 0;
  win.hidden = false;
  document.body.classList.add('win-open');
  win.focus({ preventScroll: true });
  if (swap) {
    play(title, [{ opacity: 0, transform: 'translateX(-30px)' }, { opacity: 1, transform: 'none' }], 400);
    play(body, [{ opacity: 0 }, { opacity: 1 }], 160);
  } else jumpOut(id);
  if (early) return;
  const late = await content;
  if (ticket === shown) body.replaceChildren(late);
}

/** Makes the content of a section. If it fails, it offers to try again. */
async function render(id) {
  const view = document.createElement('div');
  view.className = 'view';
  try {
    await VIEWS[id].render(view);
  } catch (error) {
    console.error(error);
    view.innerHTML = `<p class="win-note" role="alert">${escape(tr('win.error'))}</p>
      <p><button type="button" class="aero win-retry">${escape(tr('win.retry'))}</button></p>`;
    view.querySelector('.win-retry').addEventListener('click', async () => view.replaceWith(await render(id)));
  }
  return view;
}

/** Closes the window and goes back to the plain desktop. */
export async function closeWindow() {
  if (current === null) return;
  const id = current;
  current = null;
  shown++;
  if (location.hash === `#/${id}`) history.replaceState(null, '', '#/');
  await play(win, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(46px) scale(.86) rotate(2deg)', opacity: 0 }], 230, 'ease-in');
  if (current !== null) return;
  win.hidden = true;
  document.body.classList.remove('win-open');
  iconOf(id).focus({ preventScroll: true });
}

win.querySelector('.win-close').addEventListener('click', closeWindow);

// The part of a section that moves with the keys, like the projects, hears them from anywhere in the window.
win.addEventListener('keydown', (event) => {
  const part = body.querySelector('[data-keys]');
  if (part && !part.contains(event.target)) part.dispatchEvent(new KeyboardEvent('keydown', event));
});

// Escape closes the window, before anything else hears the key.
window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || current === null) return;
  event.stopImmediatePropagation();
  closeWindow();
}, true);
