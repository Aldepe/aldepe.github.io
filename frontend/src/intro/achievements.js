import { play } from './audio.js';
import { t } from './i18n.js';

// Little rewards for exploring. They are kept in the browser between visits.

const IDS = ['start', 'hurry', 'patient', 'crit', 'fail', 'dice', 'dragon', 'coffee', 'storm', 'sheet', 'sound', 'night', 'konami', 'sudo'];

const KEY = 'aldepe.achievements';
const got = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
const queue = [];
let showing = false;

function next() {
  const id = queue.shift();
  if (!id) {
    showing = false;
    return;
  }
  showing = true;
  const [name, text] = t(`ach.${id}`);
  const el = document.createElement('div');
  el.className = 'trophy';
  el.innerHTML = `<b class="cup"></b><div><small></small><strong></strong><span></span></div>`;
  el.querySelector('small').textContent = `${t('trophy')} · ${got.size - queue.length}/${IDS.length}`;
  el.querySelector('strong').textContent = name;
  el.querySelector('span').textContent = text;
  document.body.append(el);
  play('trophy');
  el.animate([{ transform: 'translateX(-120%)' }, { transform: 'translateX(0)' }], { duration: 350, easing: 'cubic-bezier(.2,1.4,.4,1)' });
  setTimeout(() => {
    el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-20px)' }], { duration: 300 }).onfinish = () => {
      el.remove();
      next();
    };
  }, 3000);
}

export function unlock(id) {
  if (got.has(id) || !IDS.includes(id)) return;
  got.add(id);
  localStorage.setItem(KEY, JSON.stringify([...got]));
  queue.push(id);
  if (!showing) next();
}
