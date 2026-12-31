import './styles/base.css';
import { countSection } from './stats.js';
import { onRouteChange } from './router.js';
import { hasIntro, showDesktop } from './desktop/desktop.js';
import { lang } from './intro/i18n.js';
import { isWindow, openWindow, closeWindow, rehearse } from './windows/windows.js';
import './windows/taskbar.js';

// The home page is the 3D intro. It ends on a desktop whose icons open the sections in a
// window (ADR-0020). A link straight to a section starts on the desktop, and does not
// even download the intro (ADR-0028).
document.documentElement.lang = lang;
let intro = null;
let previous = null;
onRouteChange(async (route) => {
  const from = previous;
  previous = route;
  countSection(route);
  if (from === null && !isWindow(route) && hasIntro) {
    try {
      intro = await import('./intro/scene.js');
    } catch (error) {
      // The connection failed halfway: the first screen offers to load the page again.
      document.getElementById('first')?.classList.add('failed');
      throw error;
    }
    document.getElementById('first')?.remove();
    // The visitor asked for a section while it was loading.
    if (previous !== route) intro.leave();
    // The window that opens after the intro.
    else rehearse('about');
    return;
  }
  if (intro) intro.leave();
  else showDesktop();
  if (isWindow(route)) openWindow(route);
  // The back button from a window closes it.
  else if (isWindow(from)) closeWindow();
});
