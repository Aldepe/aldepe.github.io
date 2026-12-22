// Sculpts the character once and saves the meshes, so visitors do not wait for it.
// Writes public/intro/hero.bin (full detail) and public/intro/hero-lite.bin (for phones).
// Run by "npm run bake", and before "npm run dev" and "npm run build".
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { startSaving, stopSaving } from '../src/intro/sdf.js';
import { createHero } from '../src/intro/hero.js';
import { packMeshes } from '../src/intro/baked.js';

const out = new URL('../public/intro/', import.meta.url);
mkdirSync(out, { recursive: true });

for (const [name, detail] of [['hero', 1], ['hero-lite', 1.7]]) {
  const started = Date.now();
  const meshes = startSaving(detail);
  createHero();
  stopSaving();
  const file = gzipSync(packMeshes(meshes), { level: 9 });
  writeFileSync(new URL(`${name}.bin`, out), file);
  console.log(`${name}.bin: ${meshes.length} meshes, ${(file.length / 1024).toFixed(0)} kB, ${Date.now() - started} ms`);
}
