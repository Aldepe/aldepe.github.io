// Sculpts the character once and saves the meshes, so visitors do not wait for it.
// Writes public/intro/hero.bin (full detail) and public/intro/hero-lite.bin (for phones). Each piece is
// made in its own thread. Run by "npm run bake", and before "npm run dev" and "npm run build".
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';
import { BufferAttribute, BufferGeometry } from 'three';
import { PIECES } from '../sculpt/pieces.js';
import { sculpt } from '../sculpt/mesher.js';
import { packMeshes } from '../src/intro/baked.js';

/** Makes one piece. The light version has bigger cells and fewer triangles. */
async function make({ name, light }) {
  const { sdf, cell, triangles, liteTriangles, ...options } = PIECES[name];
  const g = await sculpt(sdf, { ...options, cell: light ? cell * 1.4 : cell, triangles: light ? liteTriangles : triangles });
  return { index: g.index.array, attributes: Object.entries(g.attributes).map(([key, { array, itemSize }]) => [key, array, itemSize]) };
}

/** The same in another thread. */
const inThread = (piece) => new Promise((done, fail) => {
  new Worker(new URL(import.meta.url), { workerData: piece })
    .once('error', fail)
    .once('message', ({ index, attributes }) => {
      const g = new BufferGeometry();
      for (const [key, array, size] of attributes) g.setAttribute(key, new BufferAttribute(array, size));
      done(g.setIndex(new BufferAttribute(index, 1)));
    });
});

async function bake() {
  const files = { 'hero.bin': {}, 'hero-lite.bin': {} };
  const waiting = Object.keys(PIECES).flatMap((name) => [{ name, light: false }, { name, light: true }]);
  const thread = async () => {
    for (let piece = waiting.shift(); piece; piece = waiting.shift()) {
      files[piece.light ? 'hero-lite.bin' : 'hero.bin'][piece.name] = await inThread(piece);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, thread));

  const out = new URL('../public/intro/', import.meta.url);
  mkdirSync(out, { recursive: true });
  for (const [file, made] of Object.entries(files)) {
    // Always in the same order, whichever ends first.
    const pieces = Object.fromEntries(Object.keys(PIECES).map((name) => [name, made[name]]));
    const bytes = gzipSync(packMeshes(pieces), { level: 9 });
    writeFileSync(new URL(file, out), bytes);
    const triangles = Object.entries(pieces).map(([name, g]) => `${name} ${g.index.count / 3}`);
    console.log(`${file}: ${(bytes.length / 1000).toFixed(0)} kB (triangles: ${triangles.join(', ')})`);
  }
}

if (isMainThread) await bake();
else parentPort.postMessage(await make(workerData));
