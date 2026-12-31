import * as THREE from 'three';

// The file with the meshes made at build time. Each mesh has a name and keeps its points, normals,
// colours, triangles, four extra numbers (see materials.js) and, if it bends, the bones that move each
// point. Numbers are stored small (16 and 8 bits) and the whole file is gzipped.
//
// Layout: 4 bytes with the length of a JSON header, the header, then the data.

const PARTS = [
  ['position', Int16Array, 3],
  ['normal', Int8Array, 3],
  ['color', Uint8Array, 3],
  ['extra', Uint8Array, 4],
  ['skinIndex', Uint8Array, 4],
  ['skinWeight', Uint8Array, 4],
];

const pad4 = (n) => (n + 3) & ~3;

/** Turns named geometries into bytes. Runs at build time. */
export function packMeshes(pieces) {
  const chunks = [];
  const header = [];
  let offset = 0;
  const add = (array) => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    chunks.push({ bytes, offset });
    const at = offset;
    offset = pad4(offset + bytes.length);
    return at;
  };
  for (const [name, g] of Object.entries(pieces)) {
    const pos = g.attributes.position.array;
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const size = max.clone().sub(min).max(new THREE.Vector3(1e-6, 1e-6, 1e-6));
    const n = pos.length / 3;
    const position = new Int16Array(n * 3);
    for (let i = 0; i < n * 3; i++) {
      const axis = i % 3;
      position[i] = Math.round(((pos[i] - min.getComponent(axis)) / size.getComponent(axis)) * 65535 - 32768);
    }
    const normal = Int8Array.from(g.attributes.normal.array, (v) => Math.round(v * 127));
    const part = (from) => Uint8Array.from(g.attributes[from].array, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255));
    const bones = g.attributes.skinIndex ? [add(Uint8Array.from(g.attributes.skinIndex.array)), add(part('skinWeight'))] : [];
    // Triangles are stored as the difference from the previous index: small numbers pack well.
    const index = g.index.array;
    const delta = new Int32Array(index.length);
    for (let i = 0; i < index.length; i++) delta[i] = index[i] - (i ? index[i - 1] : 0);
    header.push({
      name,
      count: n,
      triangles: index.length,
      min: min.toArray(),
      size: size.toArray(),
      index: add(delta),
      at: [add(position), add(normal), add(part('color')), add(part('extra')), ...bones],
    });
  }
  const json = new TextEncoder().encode(JSON.stringify(header));
  const start = pad4(4 + json.length);
  const file = new Uint8Array(start + offset);
  new DataView(file.buffer).setUint32(0, json.length, true);
  file.set(json, 4);
  for (const { bytes, offset: at } of chunks) file.set(bytes, start + at);
  return file;
}

/** Turns the bytes back into geometries, by name. Runs in the browser. */
function unpackMeshes(buffer) {
  const view = new DataView(buffer);
  const length = view.getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)));
  const start = pad4(4 + length);
  return Object.fromEntries(header.map((mesh) => {
    const g = new THREE.BufferGeometry();
    const n = mesh.count;
    mesh.at.forEach((at, k) => {
      const [name, Type, size] = PARTS[k];
      const raw = new Type(buffer, start + at, n * size);
      // The bones as plain numbers too. With bytes the graphics card has to make each program again when it draws.
      const values = new Float32Array(n * size);
      for (let i = 0; i < raw.length; i++) {
        if (name === 'position') {
          const axis = i % 3;
          values[i] = mesh.min[axis] + ((raw[i] + 32768) / 65535) * mesh.size[axis];
        } else if (name === 'normal') values[i] = raw[i] / 127;
        else if (name === 'skinIndex') values[i] = raw[i];
        else values[i] = raw[i] / 255;
      }
      g.setAttribute(name, new THREE.BufferAttribute(values, size));
    });
    const delta = new Int32Array(buffer, start + mesh.index, mesh.triangles);
    const index = new Uint32Array(mesh.triangles);
    let last = 0;
    for (let i = 0; i < delta.length; i++) index[i] = last = last + delta[i];
    g.setIndex(new THREE.BufferAttribute(index, 1));
    return [mesh.name, g];
  }));
}

/** Downloads and opens a baked file. */
export async function loadBaked(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return unpackMeshes(await new Response(stream).arrayBuffer());
}
