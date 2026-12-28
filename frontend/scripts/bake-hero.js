// Sculpts the character once and saves the meshes, so visitors do not wait for it.
// Writes public/intro/hero.bin (full detail) and public/intro/hero-lite.bin (for phones).
// Run by "npm run bake", and before "npm run dev" and "npm run build".
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { sculpt } from '../sculpt/mesher.js';
import { HEAD, paintHead } from '../sculpt/head.js';
import { torso, cloth, sleeve, palm } from '../sculpt/body.js';
import { FINGERS, UPPER, LOWER } from '../src/intro/rig.js';
import { packMeshes } from '../src/intro/baked.js';

const out = new URL('../public/intro/', import.meta.url);
mkdirSync(out, { recursive: true });

const upper = sleeve(UPPER, 0.056, 0.047, false);
const fore = sleeve(LOWER, 0.047, 0.041, true);
// Name, shape, size of the cells, and triangles in the full and the light version.
const PIECES = [
  ['head', { ...HEAD, paint: paintHead, cell: 0.00125, far: 0.03, thin: 0.011 }, 30000, 9000],
  ['torso', { sdf: torso, paint: cloth, min: [-0.26, -0.07, -0.19], max: [0.26, 0.53, 0.2], cell: 0.0042, far: 0.09 }, 14000, 5000],
  ['upper', { ...upper, cell: 0.0032, far: 0.02 }, 3000, 1200],
  ['fore', { ...fore, cell: 0.002, far: 0.02 }, 7000, 2000],
  ...[-1, 1].map((s) => [`palm${s}`, { ...palm(s, FINGERS), cell: 0.0018, far: 0.02 }, 3000, 1000]),
];

const files = { hero: {}, 'hero-lite': {} };
await Promise.all(PIECES.map(async ([name, { sdf, ...options }, full, lite]) => {
  const started = Date.now();
  files.hero[name] = await sculpt(sdf, { ...options, triangles: full });
  files['hero-lite'][name] = await sculpt(sdf, { ...options, cell: options.cell * 1.4, triangles: lite });
  console.log(`${name}: ${files.hero[name].index.count / 3} and ${files['hero-lite'][name].index.count / 3} triangles, ${Date.now() - started} ms`);
}));
for (const [name, pieces] of Object.entries(files)) {
  // Always in the same order, whichever ends first.
  const file = gzipSync(packMeshes(Object.fromEntries(PIECES.map(([piece]) => [piece, pieces[piece]]))), { level: 9 });
  writeFileSync(new URL(`${name}.bin`, out), file);
  console.log(`${name}.bin: ${(file.length / 1000).toFixed(0)} kB`);
}
