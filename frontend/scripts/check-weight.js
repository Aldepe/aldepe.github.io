// Fails if the site gets too heavy. Sizes are in kB, as they travel over the network.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMITS = [
  ['first script', /^assets\/index-.*\.js$/, 30],
  ['3D scene', /^assets\/scene-.*\.js$/, 200],
  ['styles', /^assets\/.*\.css$/, 15],
  ['character on phones', /^intro\/hero-lite\.bin$/, 700],
  ['character', /^intro\/hero\.bin$/, 1900],
  ['clouds', /^assets\/(clouds|puffs)-.*\.webp$/, 180],
  ['face photo', /^assets\/(face|avatar)-.*\.webp$/, 45],
  ['share image', /^og\.jpg$/, 300],
  ['About photo', /^assets\/about-.*\.webp$/, 250],
];

const dist = new URL('../dist/', import.meta.url);
const files = readdirSync(dist, { recursive: true }).map((file) => file.replaceAll('\\', '/'));
for (const [name, pattern, limit] of LIMITS) {
  const matches = files.filter((file) => pattern.test(file));
  const size = matches.reduce((sum, file) => sum + gzipSync(readFileSync(new URL(file, dist))).length, 0) / 1000;
  const ok = matches.length > 0 && size <= limit;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}: ${size.toFixed(0)} of ${limit} kB`);
  if (!ok) process.exitCode = 1;
}
