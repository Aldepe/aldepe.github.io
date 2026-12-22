// Only the Latin subset: enough for English and Spanish.
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/vt323/latin-400.css';
import './styles/base.css';
import './styles/screens.css';
import './styles/robot.css';
import './styles/effects.css';
import './styles/player.css';
import './styles/skills.css';
import './styles/quests.css';
import './styles/activity.css';
import { addBackdrop } from './effects/backdrop.js';
import { addCrt } from './effects/crt.js';
import { boot } from './effects/boot.js';
import { startApp } from './app.js';
import { sections } from './sections.js';
import { currentRoute, onRouteChange } from './router.js';

addBackdrop();
addCrt();
startApp(document.getElementById('app'));

// The home page is the 3D intro, loaded only when needed. It ends on a desktop
// whose icons open the sections; coming back from a section shows the desktop again.
const isSection = (route) => sections.some((s) => s.id === route);
if (isSection(currentRoute())) boot();
let intro = null;
onRouteChange(async (route) => {
  if (isSection(route)) {
    document.body.classList.remove('intro-on');
    intro?.hideIntro();
  } else if (intro) {
    document.body.classList.add('intro-on');
    intro.showDesktop();
  } else {
    // Hide the page at once, so nothing else shows while the intro loads.
    document.body.classList.add('intro-on');
    intro = await import('./intro/scene.js');
  }
});
