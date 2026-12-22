// Only the Latin subset: enough for English and Spanish.
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/vt323/latin-400.css';
import './styles/base.css';
import './styles/screens.css';
import './styles/robot.css';
import './styles/effects.css';
import './styles/skills.css';
import './styles/quests.css';
import './styles/activity.css';
import { addBackdrop } from './effects/backdrop.js';
import { addCrt } from './effects/crt.js';
import { boot } from './effects/boot.js';
import { startApp } from './app.js';
import { sections } from './sections.js';
import { currentRoute, onRouteChange } from './router.js';
import { isWindow, openWindow, closeTopWindow } from './windows/windows.js';

addBackdrop();
addCrt();
startApp(document.getElementById('app'));

// The home page is the 3D intro, loaded only when needed. It ends on a desktop
// whose icons open the sections: as windows (ADR-0016), or as the old screens for
// the sections that have no window yet. A link to a window opens it on the desktop.
const isSection = (route) => sections.some((s) => s.id === route);
if (isSection(currentRoute())) boot();
let intro = null;
let previous = '';
onRouteChange(async (route) => {
  const from = previous;
  previous = route;
  if (isSection(route)) {
    document.body.classList.remove('intro-on');
    intro?.hideIntro();
    return;
  }
  // Hide the page at once, so nothing else shows while the intro loads.
  document.body.classList.add('intro-on');
  const first = !intro;
  if (first) intro = await import('./intro/scene.js');
  if (!first || isWindow(route)) intro.showDesktop();
  if (isWindow(route)) openWindow(route);
  // The back button from a window closes it.
  else if (isWindow(from)) closeTopWindow();
});
