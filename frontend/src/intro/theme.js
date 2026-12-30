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

// The island at each time of day (ADR-0027). Each colour comes as it is seen, before the light.
// - sun: the sun or the moon. Degrees to the side and up, colour, how strong it lights, and size.
// - fill, screen and lamp: light from behind the camera, from the monitor and, at night, a warm one close to him.
// - sky: colour high up, in the middle and over the hills. haze: how soon far things fade into it.
// - rim: light on the edges of hair, cloth and skin, from the sun and from the monitor.
export const PLACES = {
  day: {
    exposure: 1, reflections: 0.72,
    sun: { side: -58, up: 15.5, color: '#fff0d2', amount: 4.2, shine: [1, 0.97, 0.86], size: 9 },
    fill: { color: '#fff6ea', amount: 1.6 }, screen: { color: '#9fe4ff', amount: 0.12 },
    rim: { color: '#fff3dc', amount: 0.9, screen: 0.25 },
    sky: { top: '#1a7fd2', middle: '#58c4f5', low: '#dff7ff', cloud: '#ffffff', shade: '#a4d2ee', haze: '#cfeffc', thick: 0.0068, stars: 0 },
    grass: { root: '#1d7a14', tip: '#c9f25a', dark: '#3f9f22', light: '#9be252' },
    water: { deep: '#1a86c6', bright: '#8fe3fb' }, city: { glass: '#e9f8ff', lights: 0 },
    ribbons: { colors: ['#ffffff', '#bff5ff'], amount: 0.09, high: 24, wide: 5.5 }, sparks: { color: '#ffffff', amount: 1.5 },
    glow: { amount: 0.42, from: 0.955, rays: 0.16 },
  },
  sunset: {
    exposure: 1.02, reflections: 0.9,
    sun: { side: -57, up: 6.5, color: '#ffa95a', amount: 4.4, shine: [1, 0.72, 0.36], size: 11 },
    fill: { color: '#fff0e0', amount: 1.25 }, screen: { color: '#9fe4ff', amount: 0.2 },
    rim: { color: '#ffb45a', amount: 1.2, screen: 0.35 },
    sky: { top: '#3d6fb5', middle: '#f3a08a', low: '#ffd98c', cloud: '#ffd9b8', shade: '#c9788e', haze: '#ffcf9a', thick: 0.009, stars: 0.15 },
    grass: { root: '#2c6a1c', tip: '#e2d95a', dark: '#5a8f2c', light: '#b9c04a' },
    water: { deep: '#6c6fa8', bright: '#ffc98a' }, city: { glass: '#ffe3cf', lights: 0.35 },
    ribbons: { colors: ['#ffe7b0', '#ff9fb0'], amount: 0.11, high: 24, wide: 5.5 }, sparks: { color: '#ffffff', amount: 1.5 },
    glow: { amount: 0.55, from: 0.93, rays: 0.3 },
  },
  night: {
    exposure: 1.12, reflections: 0.5,
    sun: { side: -60, up: 16, color: '#9cc8ff', amount: 1.3, shine: [0.6, 0.68, 0.76], size: 5 },
    fill: { color: '#7fc4ea', amount: 0.42 }, screen: { color: '#d4efff', amount: 0.75 }, lamp: { color: '#ffd6b4', amount: 0.95 },
    rim: { color: '#7fc4ff', amount: 0.4, screen: 0.9 },
    sky: { top: '#03101f', middle: '#0a3152', low: '#1c6b8c', cloud: '#2d5f80', shade: '#0d2c44', haze: '#0d3a52', thick: 0.007, stars: 1 },
    grass: { root: '#062a1c', tip: '#2f9a6a', dark: '#0a3a24', light: '#1b6844' },
    water: { deep: '#062338', bright: '#1c6a8c' }, city: { glass: '#7fb6d4', lights: 1 },
    ribbons: { colors: ['#48ffb0', '#8a7bff'], amount: 0.24, high: 9, wide: 26 }, sparks: { color: '#d8ff7a', amount: 5 },
    glow: { amount: 0.7, from: 0.86, rays: 0.05 },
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
