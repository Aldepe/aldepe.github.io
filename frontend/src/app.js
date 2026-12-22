import { sections } from './sections.js';
import { onRouteChange, goTo } from './router.js';
import { renderSection } from './screens/section.js';

export function startApp(container) {
  onRouteChange((route) => {
    const section = sections.find((s) => s.id === route);
    if (section) {
      renderSection(container, section);
    } else {
      // The home page is the intro, drawn over the page by main.js.
      container.replaceChildren();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      goTo('');
    }
  });
}
