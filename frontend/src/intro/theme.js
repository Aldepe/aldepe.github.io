// The one palette and font of the site (ADR-0015). The page styles read them as
// CSS variables, and the 3D scene and the canvas drawings import them from here.

export const FONT = "'Segoe UI', 'Segoe UI Web', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif";

export const PALETTE = {
  aqua: '#bff1ff',
  sky: '#5fd0f2',
  blue: '#0d93d4',
  deep: '#0a6a9a',
  ink: '#063a55',
  leaf: '#8ee067',
  green: '#44ad1c',
  sun: '#ffd23a',
  sunLight: '#fff3a8',
  coral: '#e8553c',
  glass: '#ffffff',
};

// The room and the things in it, as numbers for the 3D scene. Only the coffee keeps
// its own brown, and his skin, hair and hoodie live in hero.js.
const n = (c) => parseInt(c.slice(1), 16);
export const ROOM = {
  floor: 0xe3cda6,
  chair: { frame: 0xf6fbfd, seat: n(PALETTE.blue), piping: n(PALETTE.aqua), wheels: n(PALETTE.sky), line: 0x5b93ad, seatLine: 0x08405f },
  shelf: n(PALETTE.leaf),
  books: [n(PALETTE.blue), n(PALETTE.green), n(PALETTE.sky), n(PALETTE.sun), 0xffffff, n(PALETTE.deep)],
  strip: n(PALETTE.sky),
  frame: 0xffffff,
  // See-through aqua plastic, with the parts inside in deep blue.
  plastic: { shell: n(PALETTE.sky), core: n(PALETTE.blue) },
  monitor: { frame: 0xf6fbfd },
  power: n(PALETTE.leaf),
  // Flat white things get the light from above: a pure white would hide the shadows on them.
  desk: 0xb8bfc4,
  keys: 0xcbd1d6,
  mug: 0xffffff,
  mugLine: 0x4d8ba6,
  dieLine: 0xa87400,
  pages: 0xf7f4ea,
  dragon: { body: 0x66cc3f, belly: n(PALETTE.sunLight), wing: n(PALETTE.leaf), horn: 0xfff8e6, spike: 0x2f9a1c, blush: 0xff9a86, line: 0x1c5a12 },
};

// Walls and the view from the window at each time of day. shade is the colour of the soft shadows
// painted on the walls, and bright how much light the walls take.
export const LOOKS = {
  day: { sky: [PALETTE.sky, '#e4f9ff'], city: '#9fcfe0', lights: 0.05, sun: '#ffffff', stars: 0, shine: 1.25, strip: 0.03, wall: 0xc4ecfa, side: 0xb4e4f5, shade: '6,58,85', bright: 1, glow: '255,255,255', glowAmount: 0.55 },
  sunset: { sky: ['#4b9cc4', '#ffd3b0', '#ffb45e'], city: '#3a6f86', lights: 0.25, sun: PALETTE.sunLight, stars: 10, shine: 1.15, strip: 0.16, wall: 0xffe9cf, side: 0xffddba, shade: '176,92,58', bright: 1.25, glow: '255,240,196', glowAmount: 0.75 },
  night: { sky: [PALETTE.ink, PALETTE.deep], city: '#0a3a55', lights: 0.4, sun: '#f4fbff', stars: 60, shine: 1, strip: 0.55, wall: 0x9fd6ea, side: 0x92cbe0, shade: '6,58,85', bright: 1, glow: '120,200,240', glowAmount: 0.25 },
};

// The light at each time of day (ADR-0026). Each colour comes with how strong it is. The height of
// the sun goes from 0 (level) up; soft is how blurred its shadows are. The rim is the light of the
// window and of the monitor on the edges of hair, cloth and skin. The lamp is a warm light close
// to him, so at night his face keeps its colour.
export const LIGHTS = {
  day: {
    exposure: 0.98,
    rim: { color: 0xe6f8ff, amount: 0.9, screen: 0.25 },
    sun: { color: 0xfff1d6, amount: 3, height: 0.62, soft: 5 },
    fill: { color: 0xfffaf2, amount: 1.25 },
    screen: { color: 0x9fe4ff, amount: 0.12 },
    sky: { amount: 1.08, top: [0x6fc8f2, 0.75], low: [0xf1fcff, 1], ground: [0xeaf3ea, 0.75], window: [0xffffff, 7], lamp: [0xf4fcff, 1.5] },
  },
  sunset: {
    exposure: 1,
    rim: { color: 0xffb45a, amount: 1.2, screen: 0.35 },
    sun: { color: 0xffb257, amount: 3.6, height: 0.34, soft: 6 },
    fill: { color: 0xfff0e0, amount: 1.35 },
    screen: { color: 0x9fe4ff, amount: 0.2 },
    sky: { amount: 1, top: [0x7fb4cf, 0.6], low: [0xffd2b0, 0.85], ground: [0xe0bd9c, 0.55], window: [0xffc766, 6], lamp: [0xfff0e0, 1] },
  },
  night: {
    exposure: 1,
    rim: { color: 0x7fc4ff, amount: 0.4, screen: 0.9 },
    sun: { color: 0x9fd0ff, amount: 0.55, height: 0.62, soft: 6 },
    fill: { color: 0x7fc4ea, amount: 0.3 },
    lamp: { color: 0xffd6b4, amount: 0.95 },
    screen: { color: 0xd4efff, amount: 0.75 },
    sky: { amount: 1, top: [0x0a3a58, 0.5], low: [0x1d6f98, 0.55], ground: [0x062436, 0.4], window: [0x9fd0ff, 1.6], lamp: [0x9fdcff, 0.45] },
  },
};

// The desktop at each time of day (ADR-0024). Sky: colour and height of each stop. Light: the sun or
// the moon, with its place, its glow and, if it has a sharp edge, its radius. Hills: far and near.
export const WALLPAPERS = {
  day: {
    sky: [[PALETTE.blue, 0], [PALETTE.sky, 0.45], [PALETTE.aqua, 0.7]],
    light: { x: 0.82, y: 0.14, radius: 0, color: '#ffffff', glow: ['rgba(255,255,255,0.95)', 'rgba(255,243,168,0.55)', 'rgba(255,255,255,0)'], reach: 0.45 },
    stars: 0, ribbons: 1, cloud: 'rgba(255,255,255,0.9)', edge: 'rgba(255,255,255,0.6)',
    hills: [[PALETTE.leaf, PALETTE.green], ['#b5f08f', PALETTE.leaf]],
  },
  sunset: {
    sky: [[PALETTE.deep, 0], ['#5fb0c8', 0.3], [PALETTE.sunLight, 0.5], [PALETTE.sun, 0.66]],
    light: { x: 0.8, y: 0.47, radius: 0.055, color: PALETTE.sunLight, glow: ['rgba(255,255,255,0.9)', 'rgba(255,210,58,0.6)', 'rgba(255,210,58,0)'], reach: 0.5 },
    stars: 0, ribbons: 0.8, cloud: 'rgba(255,243,200,0.8)', edge: 'rgba(255,243,168,0.7)',
    hills: [['#5aa84a', '#2c7a1c'], ['#86c25f', '#4a9a35']],
  },
  night: {
    sky: [['#04263a', 0], [PALETTE.deep, 0.75]],
    light: { x: 0.8, y: 0.22, radius: 0.045, color: '#f4fbff', glow: ['rgba(244,251,255,0.5)', 'rgba(191,241,255,0.2)', 'rgba(191,241,255,0)'], reach: 0.3 },
    stars: 90, ribbons: 0.35, cloud: 'rgba(191,225,240,0.22)', edge: 'rgba(191,241,255,0.3)',
    hills: [['#1f6b3a', '#0d3f24'], ['#2c8048', '#155c31']],
  },
};

// Not in Node, where the character is built at build time.
if (typeof document !== 'undefined') {
  const root = document.documentElement.style;
  root.setProperty('--font', FONT);
  for (const [name, value] of Object.entries(PALETTE)) root.setProperty(`--${name}`, value);
}
