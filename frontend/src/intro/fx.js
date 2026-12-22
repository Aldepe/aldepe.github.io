// Effects drawn on top of the 3D scene: speech bubbles, the big words for a
// critical hit, and a shower of bubbles.

import { PALETTE } from './theme.js';

let bubble = null;

/** Shows a speech bubble over a point on the screen for a while. */
export function say(text, ms = 2600) {
  bubble?.remove();
  const b = document.createElement('div');
  b.className = 'bubble';
  b.textContent = text;
  document.body.append(b);
  bubble = b;
  b.animate([{ transform: 'translate(-50%, -100%) scale(0.2)', opacity: 0 }, { transform: 'translate(-50%, -100%) scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%, -100%) scale(1)', opacity: 1 }], { duration: 260, easing: 'ease-out' });
  setTimeout(() => {
    if (bubble !== b) return;
    b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = () => b.remove();
    bubble = null;
  }, ms);
}

/** Keeps the bubble above his head. x and y are screen pixels. */
export function placeBubble(x, y) {
  if (!bubble) return;
  bubble.style.left = `${x}px`;
  bubble.style.top = `${y}px`;
}

export function hideBubble() {
  bubble?.remove();
  bubble = null;
}

/** Big comic text in the middle of the screen. */
export function shout(text, kind) {
  const el = document.createElement('div');
  el.className = `shout ${kind}`;
  el.textContent = text;
  document.body.append(el);
  el.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0) rotate(-25deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.25) rotate(-8deg)', opacity: 1, offset: 0.15 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(-6deg)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, -50%) scale(1.02) rotate(-6deg)', opacity: 1, offset: 0.85 },
      { transform: 'translate(-50%, -50%) scale(1.6) rotate(-6deg)', opacity: 0 },
    ],
    { duration: 2200, easing: 'ease-out' },
  ).onfinish = () => el.remove();
}

/** Confetti raining from the top. */
export function confetti(count = 140) {
  const colors = [PALETTE.sun, PALETTE.aqua, PALETTE.sky, PALETTE.leaf, PALETTE.green, PALETTE.glass];
  for (let i = 0; i < count; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = `${Math.random() * 100}vw`;
    c.style.background = colors[i % colors.length];
    c.style.width = c.style.height = `${8 + Math.random() * 10}px`;
    document.body.append(c);
    const drift = (Math.random() - 0.5) * 200;
    const spin = (Math.random() - 0.5) * 1440;
    c.animate(
      [
        { transform: 'translate(0, -20px) rotate(0deg)' },
        { transform: `translate(${drift}px, 105vh) rotate(${spin}deg)` },
      ],
      { duration: 1800 + Math.random() * 1600, delay: Math.random() * 400, easing: 'cubic-bezier(.25,.6,.5,1)', fill: 'backwards' },
    ).onfinish = () => c.remove();
  }
}
