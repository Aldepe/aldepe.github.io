// What the desktop's taskbar does (ADR-0017): the Start menu, a button back to the intro,
// a yellow Contact button and the three languages. About me opens by itself the first time the desktop shows.
import photoUrl from '../intro/assets/photo.webp';
import { LANGS, lang, setLang, t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';
import { openWindow } from './windows.js';
import { ICONS as SECTIONS } from '../intro/desktop.js';

const langButtons = () => LANGS.map((code) => `
  <button type="button" class="lang${code === lang ? ' on' : ''}" data-lang="${code}" aria-pressed="${code === lang}">${code.toUpperCase()}</button>`).join('');

const bar = document.createElement('div');
bar.id = 'bar';
bar.innerHTML = `
  <button type="button" class="start-button" aria-haspopup="true" aria-expanded="false" aria-controls="start-menu">${escape(tr('bar.start'))}</button>
  <div class="tray">
    <button type="button" class="bar-intro" title="${escape(tr('bar.introTitle'))}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>${escape(tr('bar.intro'))}</button>
    <a class="aero sun bar-contact" href="#/contact">${escape(tr('bar.contact'))}</a>
    <span class="langs" role="group" aria-label="${escape(tr('bar.lang'))}">${langButtons()}</span>
  </div>
  <nav id="start-menu" hidden aria-label="${escape(tr('bar.sections'))}">
    <header><img src="${photoUrl}" alt=""><b>Álvaro Delgado</b></header>
    <ul>${SECTIONS.map((id, i) => `<li style="--i:${i}"><a href="#/${id}"><span class="dot dot-${id}"></span>${escape(tr(`sec.${id}`))}</a></li>`).join('')}</ul>
    <footer><span>${escape(tr('bar.lang'))}</span><span class="langs">${langButtons()}</span></footer>
  </nav>`;
document.body.append(bar);

const startButton = bar.querySelector('.start-button');
const menu = bar.querySelector('#start-menu');
function showMenu(on) {
  menu.hidden = !on;
  startButton.setAttribute('aria-expanded', String(on));
  if (on) menu.querySelector('a').focus();
}
startButton.addEventListener('click', () => showMenu(menu.hidden));
menu.addEventListener('click', (event) => event.target.closest('a') && showMenu(false));
document.addEventListener('pointerdown', (event) => {
  if (!menu.hidden && !bar.contains(event.target)) showMenu(false);
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !menu.hidden) {
    event.stopImmediatePropagation();
    showMenu(false);
    startButton.focus();
  }
}, true);
// Back to the intro: the page loads again with no section, so it starts from the beginning.
bar.querySelector('.bar-intro').addEventListener('click', () => {
  history.replaceState(null, '', location.pathname + location.search);
  location.reload();
});
bar.querySelectorAll('[data-lang]').forEach((button) => button.addEventListener('click', () => setLang(button.dataset.lang)));

// The intro tells when its desktop appears. With no section asked for, About me opens.
let greeted = false;
window.addEventListener('aldepe:desktop', () => {
  if (greeted) return;
  greeted = true;
  if (!location.hash.replace(/^#\/?/, '')) {
    openWindow('about');
    history.replaceState(null, '', '#/about');
  }
});
