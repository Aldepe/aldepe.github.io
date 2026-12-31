// What the desktop's taskbar does (ADR-0017): the Start menu, a button back to the intro, the sound,
// a yellow Contact button, the three languages and the clock. About me opens by itself the first time the desktop shows.
import avatarUrl from '../intro/assets/avatar.webp?no-inline';
import { COLOURS, SECTIONS } from '../desktop/icons.js';
import { armSound, sound, toggleSound } from '../intro/audio.js';
import { LANGS, lang, setLang, t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';
import { currentRoute } from '../router.js';
import { isWindow, openWindow } from './windows.js';

const langButtons = () => LANGS.map((code) => `
  <button type="button" class="bar-pill" data-lang="${code}" aria-pressed="${code === lang}">${code.toUpperCase()}</button>`).join('');
const dot = (id) => `<span class="dot" style="--dark:${COLOURS[id][0]};--light:${COLOURS[id][1]}"></span>`;

const bar = document.createElement('div');
bar.id = 'bar';
bar.inert = true;
bar.innerHTML = `
  <button type="button" class="start-button" aria-haspopup="true" aria-expanded="false" aria-controls="start-menu"><i class="start-orb"></i>${escape(tr('bar.start'))}</button>
  <nav id="start-menu" hidden aria-label="${escape(tr('bar.sections'))}">
    <header><img src="${avatarUrl}" alt="" loading="lazy"><b>Álvaro Delgado</b></header>
    <ul>${SECTIONS.map((id, i) => `<li style="--i:${i}"><a href="#/${id}">${dot(id)}${escape(tr(`sec.${id}`))}</a></li>`).join('')}</ul>
    <footer><span>${escape(tr('bar.lang'))}</span><span class="langs">${langButtons()}</span></footer>
  </nav>
  <button type="button" class="bar-pill bar-intro" title="${escape(tr('bar.introTitle'))}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg><span>${escape(tr('bar.intro'))}</span></button>
  <button type="button" class="bar-pill bar-sound" aria-label="${escape(tr('bar.sound'))}" title="${escape(tr('bar.sound'))}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path class="sound-waves" d="M15.5 9a4.5 4.5 0 0 1 0 6M18.5 6a9 9 0 0 1 0 12"/><path class="sound-off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>
  <a class="aero sun bar-contact" href="#/contact">${escape(tr('bar.contact'))}</a>
  <span class="langs" role="group" aria-label="${escape(tr('bar.lang'))}">${langButtons()}</span>
  <time class="bar-clock"></time>`;
document.body.append(bar);

const clock = bar.querySelector('.bar-clock');
const showTime = () => (clock.textContent = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }));
showTime();
setInterval(showTime, 5000);

// The intro has a sound button of its own, so this one looks at how things are when the desktop shows.
const soundButton = bar.querySelector('.bar-sound');
const showSound = () => soundButton.setAttribute('aria-pressed', String(sound.on));
armSound();
showSound();
soundButton.addEventListener('click', () => {
  toggleSound();
  showSound();
});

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
  showSound();
  if (greeted) return;
  greeted = true;
  if (!isWindow(currentRoute())) openWindow('about');
});
