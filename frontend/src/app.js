import { sections } from './sections.js';
import { onRouteChange, goTo } from './router.js';
import { renderTitle } from './screens/title.js';
import { renderSection } from './screens/section.js';

export function startApp(container) {
  onRouteChange((route) => {
    const section = sections.find((s) => s.id === route);
    if (section) {
      renderSection(container, section);
    } else {
      renderTitle(container);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      goTo('');
    }
  });
}
