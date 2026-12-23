import './styles/base.css';
import { countSection } from './stats.js';
import { onRouteChange } from './router.js';
import { isWindow, openWindow, closeWindow } from './windows/windows.js';
import './windows/taskbar.js';

// The home page is the 3D intro. It ends on a desktop whose icons open the sections in a
// window (ADR-0020). A link straight to a section skips the intro and opens it on the desktop.
let intro = null;
let previous = '';
onRouteChange(async (route) => {
  const from = previous;
  previous = route;
  countSection(route);
  const first = !intro;
  if (first) {
    try {
      intro = await import('./intro/scene.js');
    } catch (error) {
      // The connection failed halfway: the first screen offers to load the page again.
      document.getElementById('first')?.classList.add('failed');
      throw error;
    }
    document.getElementById('first')?.remove();
  }
  if (!first || isWindow(route)) intro.showDesktop();
  if (isWindow(route)) openWindow(route);
  // The back button from a window closes it.
  else if (isWindow(from)) closeWindow();
});
