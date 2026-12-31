// The desktop of the site: the background and the icons that open each section. The intro ends on it, and a link
// straight to a section starts on it.
import './desktop.css';
import { COLOURS, SECTIONS, iconPicture } from './icons.js';
import { createWallpaper, plain } from './wallpaper.js';
import { t as tr } from '../intro/i18n.js';
import { WALLPAPERS } from '../intro/theme.js';
import { periodOf } from '../intro/time.js';

// Day, sunset or night, from the visitor's clock (or ?hora=13 to try).
const params = new URLSearchParams(location.search);
export const period = periodOf(params.has('hora') ? Number(params.get('hora')) : new Date().getHours());

const background = document.createElement('div');
background.id = 'desktop';
background.setAttribute('aria-hidden', 'true');
background.style.background = plain(WALLPAPERS[period]);

const menu = document.createElement('nav');
menu.id = 'menu';
menu.setAttribute('aria-label', 'AldepeOS');
// Nobody can get to it until the desktop shows. The taskbar and the windows do the same.
menu.inert = true;
menu.innerHTML = SECTIONS.map((id, i) => {
  const [dark, light] = COLOURS[id];
  return `<a href="#/${id}" style="--i:${i};--dark:${dark};--light:${light}"><i class="tile"></i><span>${tr(`sec.${id}`)}</span></a>`;
}).join('');
menu.querySelectorAll('.tile').forEach((tile, i) => tile.append(iconPicture(SECTIONS[i], 58)));
document.body.append(background, menu);

/** The icon of a section on the desktop. */
export const iconOf = (id) => menu.querySelector(`a[href="#/${id}"]`);

// The intro shows it on its monitor before it is on the page. Without a graphics card it is null.
export const wallpaper = createWallpaper(WALLPAPERS[period]);
if (wallpaper) background.append(wallpaper.canvas);

const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Without a graphics card, or when the visitor asks for less movement, there is no intro. */
export const hasIntro = Boolean(wallpaper) && !calm.matches;
const phone = matchMedia('(max-width: 820px)');
const seconds = () => performance.now() / 1000;

// Where the mouse is and where the background thinks it is: it follows softly.
const mouse = { x: 0, y: 0 };
const target = { x: 0, y: 0 };
window.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  target.x = (event.clientX / window.innerWidth) * 2 - 1;
  target.y = 1 - (event.clientY / window.innerHeight) * 2;
}, { passive: true });

// How many pixels it is painted with for each one of the page. The sky is soft, so it does not need all of them.
let sharp = Math.min(window.devicePixelRatio || 1, 1.25);
export const fitWallpaper = () => wallpaper?.fit(window.innerWidth * sharp, window.innerHeight * sharp);

/** On a slow computer it gets fewer pixels, so the windows still move well. */
let late = 0;
function keepPace(delta) {
  if (delta > 0.25) return;
  late = Math.max(0, late + (delta > 1 / 40 ? 1 : -0.5));
  if (late < 40 || sharp < 1) return;
  late = 0;
  sharp -= 0.25;
  fitWallpaper();
}

let last = 0;
let painted = 0;
/** Paints it 60 times per second while the mouse moves, 30 if not, and never behind a window that covers it. */
function paint() {
  requestAnimationFrame(paint);
  const time = seconds();
  const delta = time - last;
  last = time;
  if (phone.matches && document.body.classList.contains('win-open')) return;
  keepPace(delta);
  const moving = Math.abs(target.x - mouse.x) + Math.abs(target.y - mouse.y) > 0.004;
  const passed = time - painted;
  if (passed < (moving ? 0.012 : 0.03)) return;
  painted = time;
  const step = 1 - Math.exp(-Math.min(passed, 0.05) * 6);
  mouse.x += (target.x - mouse.x) * step;
  mouse.y += (target.y - mouse.y) * step;
  wallpaper.draw(time, mouse);
}

function paintOnce() {
  fitWallpaper();
  wallpaper.draw(seconds(), mouse);
}

// It covers the plain one when it is ready. If it fails, the plain one stays. It is not painted until it is going to
// be seen: under the intro that would only make it wait.
const ready = wallpaper && wallpaper.ready.then(() => {
  wallpaper.canvas.classList.add('on');
  return true;
}).catch((error) => console.warn(error));
wallpaper?.canvas.addEventListener('webglcontextlost', () => wallpaper.canvas.classList.remove('on'));

let shown = false;
/** Shows the desktop. "after" is how long the icons have for themselves before the first window opens, in milliseconds. */
export async function showDesktop(after = 0) {
  if (shown) return;
  shown = true;
  document.getElementById('first')?.remove();
  document.body.classList.add('desk-on');
  document.querySelectorAll('body > [inert]').forEach((part) => (part.inert = false));
  iconOf(SECTIONS[0]).focus({ preventScroll: true });
  setTimeout(() => window.dispatchEvent(new Event('aldepe:desktop')), after);
  if (!await ready) return;
  paintOnce();
  window.addEventListener('resize', paintOnce);
  if (!calm.matches) requestAnimationFrame(paint);
}
