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
  floor: 0xe9e2d0,
  chair: n(PALETTE.blue),
  chairLegs: 0xdfe8ee,
  shelf: n(PALETTE.leaf),
  books: [n(PALETTE.blue), n(PALETTE.green), n(PALETTE.sky), n(PALETTE.sun), 0xffffff, n(PALETTE.deep)],
  strip: n(PALETTE.sky),
  frame: 0xffffff,
  // See-through aqua plastic, with the parts inside in deep blue.
  plastic: { shell: n(PALETTE.sky), core: n(PALETTE.deep) },
  power: n(PALETTE.leaf),
  keys: 0xffffff,
  mug: 0xffffff,
  pages: 0xf7f4ea,
  dragon: { body: 0x6fd24a, belly: n(PALETTE.sunLight), wing: n(PALETTE.green), horn: 0xffffff },
  beam: { day: n(PALETTE.sunLight), sunset: n(PALETTE.sun) },
};

// Walls and the view from the window at each time of day.
export const LOOKS = {
  day: { sky: [PALETTE.sky, PALETTE.aqua], city: '#8fc4d8', lights: 0.1, sun: '#ffffff', stars: 0, wall: 0xb7ecff, side: 0x9adcf2, back: 0xd9f6ff },
  sunset: { sky: [PALETTE.deep, PALETTE.sun], city: '#0a4a6a', lights: 0.4, sun: PALETTE.sunLight, stars: 10, wall: 0x6fb7d4, side: 0x5ea6c4, back: 0x2c5470 },
  night: { sky: [PALETTE.ink, PALETTE.deep], city: '#04263a', lights: 0.5, sun: '#f4fbff', stars: 60, wall: 0x2f6f8c, side: 0x285f79, back: n(PALETTE.ink) },
};

// Not in Node, where the character is built at build time.
if (typeof document !== 'undefined') {
  const root = document.documentElement.style;
  root.setProperty('--font', FONT);
  for (const [name, value] of Object.entries(PALETTE)) root.setProperty(`--${name}`, value);
}
