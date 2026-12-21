import { sections } from '../sections.js';

export function renderTitle(container) {
  container.innerHTML = `
    <section class="screen title-screen">
      <h1 class="title">Álvaro<br>Delgado</h1>
      <p class="subtitle">Player 1 · Backend engineer</p>
      <nav aria-label="Sections">
        <ul class="menu">
          ${sections.map((s) => `<li><a href="#/${s.id}">${s.label}</a></li>`).join('')}
        </ul>
      </nav>
      <p class="hint">Up / Down · Enter</p>
    </section>`;

  const links = [...container.querySelectorAll('.menu a')];
  // One entry is always marked, even before the page has keyboard focus.
  const select = (link) => links.forEach((l) => l.classList.toggle('selected', l === link));
  links.forEach((link) => {
    link.addEventListener('focus', () => select(link));
    link.addEventListener('mouseenter', () => select(link));
  });
  select(links[0]);
  links[0].focus();

  container.querySelector('.menu').addEventListener('keydown', (event) => {
    const index = links.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      links[(index + 1) % links.length].focus();
      event.preventDefault();
    } else if (event.key === 'ArrowUp') {
      links[(index - 1 + links.length) % links.length].focus();
      event.preventDefault();
    }
  });
}
