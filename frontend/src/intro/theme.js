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

// Not in Node, where the character is built at build time.
if (typeof document !== 'undefined') {
  const root = document.documentElement.style;
  root.setProperty('--font', FONT);
  for (const [name, value] of Object.entries(PALETTE)) root.setProperty(`--${name}`, value);
}
