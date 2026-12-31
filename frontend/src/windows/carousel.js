// The projects as a row of pictures: one in front and the others turned to its sides. The row is a normal one that
// scrolls, so it also works with the finger, and each picture turns depending on how far it is from the middle.
import { t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';

const clamp = (x) => Math.max(-1, Math.min(1, x));

/** How a picture is seen when it is some places away from the middle: less than 0 to the left, more than 0 to the right. */
export function lookAt(places) {
  const near = clamp(places);
  const beyond = places - near;
  return {
    transform: `translateX(${((-near * 0.34 - beyond * 0.62) * 100).toFixed(2)}%) translateZ(${(-Math.abs(near) * 150 - Math.abs(beyond) * 60).toFixed(1)}px) rotateY(${(-near * 48).toFixed(2)}deg)`,
    zIndex: 50 - Math.round(Math.abs(places) * 6),
    opacity: Math.max(0, Math.min(1, 3.4 - Math.abs(places))),
    // All of them are looked at from the middle of the row.
    perspectiveOrigin: `${((0.5 - places) * 100).toFixed(2)}% calc(50% + 22px)`,
  };
}

/** The place some steps away. After the last one comes the first. */
export const step = (now, steps, total) => (((now + steps) % total) + total) % total;

const arrow = (to, label, line) => `<button type="button" class="aero" data-go="${to}" aria-label="${escape(tr(label))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${line}"/></svg></button>`;

/**
 * Puts the carousel in an element. cards: each one with its picture and its link, if it has one.
 * describe(card) gives the HTML of what is said about it.
 */
export function carousel(box, cards, describe) {
  const total = cards.length;
  // The last one goes before the first, so the first one starts in front with one at each side.
  const order = cards.map((_, i) => step(i, -1, total));
  box.innerHTML = `
    <div class="flow rise" style="--i:0" role="group" aria-label="${escape(tr('sec.projects'))}" tabindex="0" data-keys>${order.map((n) => `
      <div class="flow-card"><div class="flow-pic"><img src="${cards[n].image}" alt="" loading="lazy" draggable="false"></div></div>`).join('')}
    </div>
    <div class="flow-go rise" style="--i:1">
      ${arrow(-1, 'projects.before', 'M15 5l-7 7 7 7')}
      <span class="flow-dots" aria-hidden="true">${cards.map(() => '<i></i>').join('')}</span>
      ${arrow(1, 'projects.next', 'M9 5l7 7-7 7')}
    </div>
    <article class="flow-what rise" style="--i:2" aria-live="polite"></article>`;
  const row = box.querySelector('.flow');
  const what = box.querySelector('.flow-what');
  const items = [...row.children];
  const dots = [...box.querySelectorAll('.flow-dots i')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = -1;
  let aim = null; // Where it is going, while it turns by itself.
  let runs = 0;
  let middles = [];
  let wide = 1;

  function show(i) {
    if (i === now) return;
    const first = now < 0;
    now = i;
    const n = order[i];
    dots.forEach((dot, k) => dot.classList.toggle('on', k === n));
    what.innerHTML = `<span class="hidden">${n + 1} ${escape(tr('projects.of'))} ${total}</span>${describe(cards[n])}`;
    if (!first && !calm) what.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }

  /**
   * Turns each picture depending on where the row is. Its card stays still, because the browser stops the row
   * at the place of the cards: if they moved, it would pull the row to another one.
   */
  function turn() {
    const middle = row.scrollLeft + row.clientWidth / 2;
    let closest = 0;
    items.forEach((item, i) => {
      const places = (middles[i] - middle) / wide;
      const { zIndex, perspectiveOrigin, ...look } = lookAt(places);
      Object.assign(item.style, { zIndex, perspectiveOrigin });
      Object.assign(item.firstElementChild.style, look);
      item.classList.toggle('front', Math.abs(places) < 0.4);
      if (Math.abs(middles[i] - middle) < Math.abs(middles[closest] - middle)) closest = i;
    });
    if (aim === null) show(closest);
  }

  function go(i) {
    // It has not been placed yet: it will start there.
    if (!middles.length) return show(i);
    const run = ++runs;
    const from = row.scrollLeft;
    const way = middles[i] - row.clientWidth / 2 - from;
    const lasts = calm ? 0 : Math.min(1300, 560 + Math.abs(i - now) * 60);
    const start = performance.now();
    aim = i;
    show(i);
    // While it moves by itself the browser must not pull it to the closest picture.
    row.style.scrollSnapType = 'none';
    const move = () => {
      if (run !== runs) return;
      const k = lasts ? Math.min(1, (performance.now() - start) / lasts) : 1;
      row.scrollLeft = from + way * (1 - (1 - k) ** 3.4);
      turn();
      if (k < 1) return void requestAnimationFrame(move);
      row.style.scrollSnapType = '';
      aim = null;
    };
    move();
  }
  // The pictures may be turning, so what counts is the one that was there when the mouse or the finger went down.
  let pressed = { i: -1 };
  row.addEventListener('pointerdown', (event) => {
    pressed = { i: items.indexOf(event.target.closest('.flow-card')), still: aim === null };
    // The finger takes over. The mouse does not drag the row.
    if (pressed.still || event.pointerType === 'mouse') return;
    runs++;
    aim = null;
    row.style.scrollSnapType = '';
  });
  row.addEventListener('click', () => {
    if (pressed.i < 0) return;
    const { link } = cards[order[pressed.i]];
    if (pressed.i !== now) go(pressed.i);
    // The second press of a double one does not open it.
    else if (link && pressed.still) window.open(link, '_blank', 'noopener');
  });
  row.addEventListener('scroll', turn, { passive: true });
  row.addEventListener('keydown', (event) => {
    const steps = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    // Together with another key they are for the browser: Alt and left goes back.
    if (!steps || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    go(step(now, steps, total));
  });
  box.querySelectorAll('[data-go]').forEach((button) => button.addEventListener('click', () => go(step(now, Number(button.dataset.go), total))));
  items.forEach((item, i) => item.classList.toggle('opens', Boolean(cards[order[i]].link)));

  show(step(1, 0, total));
  // It is placed when the window gives it a size, and again if that size changes.
  new ResizeObserver(() => {
    if (!row.clientWidth) return;
    wide = items[0].offsetWidth;
    middles = items.map((item) => item.offsetLeft + item.offsetWidth / 2);
    row.scrollLeft = middles[now] - row.clientWidth / 2;
    turn();
  }).observe(row);
}
