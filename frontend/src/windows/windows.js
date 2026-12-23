// The section window on the desktop (ADR-0020): one window, always the same size and in the middle.
// Opening another section swaps what it shows. The address follows the section, so it can be linked.
import './windows.css';
import { t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';
import { VIEWS } from './views.js';

const layer = document.createElement('div');
layer.id = 'windows';
layer.innerHTML = `
  <section class="win" tabindex="-1" role="dialog" hidden>
    <header class="win-bar">
      <span class="win-orb" aria-hidden="true"></span>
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
const play = (el, frames, duration) => {
  if (calm()) return Promise.resolve();
  const animation = el.animate(frames, { duration, easing: 'ease-out' });
  return Promise.race([animation.finished.catch(() => {}), wait(duration + 50)]);
};

export const isWindow = (id) => Object.hasOwn(VIEWS, id);

/** Shows a section in the window, opening the window if it was closed. */
export async function openWindow(id) {
  if (current === id) return win.focus({ preventScroll: true });
  const swap = current !== null;
  const ticket = ++shown;
  current = id;
  history.replaceState(null, '', `#/${id}`);

  if (swap) await play(body, [{ opacity: 1 }, { opacity: 0 }], 120);
  if (ticket !== shown) return;
  title.textContent = tr(`sec.${id}`);
  win.setAttribute('aria-label', tr(`sec.${id}`));
  body.scrollTop = 0;
  body.innerHTML = `<p class="win-note">${escape(tr('win.loading'))}</p>`;
  win.hidden = false;
  win.focus({ preventScroll: true });
  if (swap) play(body, [{ opacity: 0 }, { opacity: 1 }], 160);
  else play(win, [{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260);

  await fill(id, ticket);
}

/** Loads the section into the open window. If it fails, it offers to try again. */
async function fill(id, ticket) {
  const target = document.createElement('div');
  try {
    await VIEWS[id].render(target);
  } catch (error) {
    console.error(error);
    target.innerHTML = `<p class="win-note" role="alert">${escape(tr('win.error'))}</p>
      <p><button type="button" class="aero win-retry">${escape(tr('win.retry'))}</button></p>`;
    target.querySelector('.win-retry').addEventListener('click', () => fill(id, ticket));
  }
  if (ticket === shown) body.replaceChildren(...target.childNodes);
}

/** Closes the window and goes back to the plain desktop. */
export async function closeWindow() {
  if (current === null) return;
  const id = current;
  current = null;
  shown++;
  if (location.hash === `#/${id}`) history.replaceState(null, '', '#/');
  await play(win, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.94)', opacity: 0 }], 160);
  if (current === null) win.hidden = true;
  document.querySelector(`#menu a[href="#/${id}"]`)?.focus({ preventScroll: true });
}

win.querySelector('.win-close').addEventListener('click', closeWindow);

// Escape closes the window, before anything else hears the key.
window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || current === null) return;
  event.stopImmediatePropagation();
  closeWindow();
}, true);
