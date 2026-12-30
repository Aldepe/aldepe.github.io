import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAKE, chance, heightAt, waves } from './shape.js';
import { restShot } from '../journey.js';

// What grows: the ground, the blades of grass, the daisies and the trees. The materials are the ones of
// three.js, so they take the sun and the shadows, with a few lines added for the colour and the wind.

const smooth = THREE.MathUtils.smoothstep;
const TURN = Math.PI * 2;
/** A place on the land from its distance to him and its angle. */
const spot = (r, angle) => [Math.sin(angle) * r, 0.3 + Math.cos(angle) * r];

/** Adds code to a material of three.js. parts: { "piece of three.js": code to put after it }, for each side. */
function extend(material, uniforms, vertex, fragment) {
  const add = (source, parts) => Object.entries(parts).reduce((text, [piece, code]) => text.replace(`#include <${piece}>`, `#include <${piece}>\n${code}`), source);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = add(shader.vertexShader, vertex);
    shader.fragmentShader = add(shader.fragmentShader, fragment);
  };
  return material;
}

/** The ground: close rings near him and wide ones far away. */
export function createGround({ grass }, noise, time, light) {
  const [rings, sides] = light ? [60, 84] : [96, 140];
  const place = new Float32Array((rings + 1) * (sides + 1) * 3);
  const index = [];
  for (let i = 0; i <= rings; i++) {
    const r = 0.02 + 175 * (i / rings) ** 2.7;
    for (let k = 0; k <= sides; k++) {
      const [x, z] = spot(r, (k / sides) * TURN);
      const n = i * (sides + 1) + k;
      place.set([x, heightAt(x, z), z], n * 3);
      if (i < rings && k < sides) index.push(n, n + sides + 1, n + 1, n + 1, n + sides + 1, n + sides + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(place, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const material = extend(
    new THREE.MeshLambertMaterial(),
    { uTime: time, uNoise: { value: noise }, uDark: { value: new THREE.Color(grass.dark) }, uLight: { value: new THREE.Color(grass.light) } },
    { common: 'varying vec3 vAt;', begin_vertex: 'vAt = position;' },
    {
      common: 'varying vec3 vAt; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uDark, uLight;',
      color_fragment: /* glsl */ `
        vec2 p = vAt.xz;
        float patches = texture2D(uNoise, p * 0.044).r * 0.7 + texture2D(uNoise, p * 0.025).a * 0.3;
        // The wind draws waves that run over the grass.
        float wind = smoothstep(0.5, 0.78, texture2D(uNoise, p * vec2(0.02, 0.0375) + uTime * vec2(0.0625, 0.0275)).r);
        float blades = mix(texture2D(uNoise, p * vec2(0.47, 0.2)).a, 0.5, smoothstep(5.0, 22.0, length(p)));
        diffuseColor.rgb = mix(uDark, uLight, clamp(patches * 0.95 + wind * 0.35 + (blades - 0.5) * 0.5, 0.0, 1.0));`,
    },
  );
  const ground = new THREE.Mesh(g, material);
  ground.receiveShadow = true;
  ground.renderOrder = 3;
  return ground;
}

/** Says if a place is seen from where the camera waits. */
function seenFromRest() {
  const { position, target } = restShot(0);
  const ahead = Math.atan2(target.x - position.x, target.z - position.z);
  return (x, z) => Math.abs(Math.atan2(x - position.x, z - position.z) - ahead) < 0.68;
}

/** Blades of grass that bend with the wind. There are more of them where the camera looks. */
export function createGrass({ grass, sun }, direction, time, light) {
  const count = light ? 11000 : 42000;
  const g = new THREE.InstancedBufferGeometry();
  // One blade: two steps and a tip.
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.38, 0.45, 0, 0.38, 0.45, 0, 0, 1, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const root = new Float32Array(count * 4);
  const own = new Float32Array(count * 4);
  const seen = seenFromRest();
  const wide = light ? 1.7 : 1.2;
  let n = 0;
  for (let i = 0; n < count; i++) {
    const r = 0.04 + 14.2 * chance(i, 1) ** 1.7;
    const angle = chance(i, 2) * TURN;
    const [x, z] = spot(r, angle);
    const clump = waves(x * 1.7 + 3, z * 1.7 + 8);
    if (chance(i, 3) > (0.35 + clump * 0.9) * (seen(x, z) ? 1 : 0.4)) continue;
    root.set([x, heightAt(x, z) - 0.004, z, chance(i, 4) * TURN], n * 4);
    const high = (0.045 + chance(i, 5) * 0.075) * (0.62 + smooth(r, 0.4, 2.2) * 0.55) * (1 + r * 0.05) * (0.7 + clump * 0.7);
    own.set([high, (0.0055 + chance(i, 6) * 0.006 + r * 0.0009) * wide, chance(i, 7), 0.3 + chance(i, 8) * 0.9], n * 4);
    n += 1;
  }
  g.setAttribute('root', new THREE.InstancedBufferAttribute(root, 4));
  g.setAttribute('own', new THREE.InstancedBufferAttribute(own, 4));
  g.instanceCount = count;
  const material = extend(
    new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
    { uTime: time, uRoot: { value: new THREE.Color(grass.root) }, uTip: { value: new THREE.Color(grass.tip) }, uSun: { value: direction }, uThrough: { value: new THREE.Color(sun.color).multiplyScalar(sun.amount * 0.55) } },
    {
      common: /* glsl */ `
        attribute vec4 root;
        attribute vec4 own;
        uniform float uTime;
        uniform vec3 uRoot, uTip, uSun, uThrough;
        varying vec3 vTint, vThrough;`,
      beginnormal_vertex: 'objectNormal = normalize(vec3(sin(root.w) * 0.25, 1.0, cos(root.w) * 0.25));',
      begin_vertex: /* glsl */ `
        float up = position.y;
        float wind = 0.5 + 0.5 * sin(dot(root.xz, vec2(0.95, 0.5)) + uTime * 1.7 + 1.3 * sin(root.z * 0.7 + uTime * 0.6)) + 0.12 * sin(uTime * 6.0 + root.w * 3.0);
        float lean = (own.w * 0.55 + wind * 1.15) * up * up;
        vec2 side = vec2(cos(root.w), sin(root.w));
        vec2 to = normalize(vec2(-side.y, side.x) * 0.7 + vec2(-0.8, 0.35) * wind);
        transformed = root.xyz + vec3(side.x * position.x * own.y + to.x * lean * own.x, up * own.x * (1.0 - lean * 0.28), side.y * position.x * own.y + to.y * lean * own.x);
        vTint = mix(uRoot, mix(uTip, uTip * vec3(0.72, 1.0, 0.55), own.z), smoothstep(0.0, 0.95, up)) * (0.72 + 0.28 * up);
        // Against the sun the blades let the light through.
        vThrough = uTip * uThrough * pow(max(dot(normalize(transformed - cameraPosition), uSun), 0.0), 5.0) * up;`,
    },
    { common: 'varying vec3 vTint, vThrough;', color_fragment: 'diffuseColor.rgb = vTint;', emissivemap_fragment: 'totalEmissiveRadiance += vThrough;' },
  );
  const blades = new THREE.Mesh(g, material);
  blades.frustumCulled = false;
  blades.receiveShadow = true;
  blades.renderOrder = 2;
  return blades;
}

/** Daisies in small groups. */
export function createDaisies(count) {
  const petals = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const p = petals.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const long = 0.55 + 0.45 * Math.abs(Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 3.5));
    p.setXYZ(i, p.getX(i) * long, 0.12, p.getZ(i) * long);
  }
  petals.computeVertexNormals();
  const group = new THREE.Group();
  const parts = [[petals, '#ffffff'], [new THREE.SphereGeometry(0.34, 8, 4, 0, TURN, 0, Math.PI / 2).translate(0, 0.02, 0), '#ffc928']]
    .map(([g, color]) => new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }), count));
  const at = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const bunch = Math.floor(i / 5);
    const [x, z] = spot(1.2 + 10 * chance(i, 31) ** 1.5, chance(bunch, 32) * TURN + (chance(i, 33) - 0.5) * 0.5);
    at.position.set(x, heightAt(x, z) + 0.07 + chance(i, 34) * 0.05, z);
    at.rotation.set((chance(i, 35) - 0.5) * 0.9, chance(i, 36) * TURN, (chance(i, 37) - 0.5) * 0.9);
    at.scale.setScalar(0.014 + chance(i, 38) * 0.012);
    at.updateMatrix();
    for (const part of parts) part.setMatrixAt(i, at.matrix);
  }
  group.add(...parts);
  return group;
}

/** Round trees: some on the shore of the island and a wood on the hills. */
export function createTrees({ grass }, noise, light) {
  const material = () => extend(
    new THREE.MeshLambertMaterial(),
    { uNoise: { value: noise } },
    { common: 'varying vec3 vAt;', begin_vertex: 'vAt = position;' },
    {
      common: 'varying vec3 vAt; uniform sampler2D uNoise;',
      color_fragment: /* glsl */ `
        vec4 leaves = texture2D(uNoise, vAt.xy * 0.23 + vAt.zx * 0.17);
        diffuseColor.rgb *= mix(0.45, 1.5, leaves.r * 0.6 + leaves.a * 0.4) * mix(0.62, 1.15, smoothstep(0.1, 1.1, vAt.y));`,
      normal_fragment_maps: 'normal = normalize(normal + vec3(leaves.gb - 0.5, leaves.a - 0.5) * 1.3);',
    },
  );
  const BALLS = [[0, 0.62, 0, 0.5], [0.3, 0.45, 0.1, 0.34], [-0.28, 0.48, -0.08, 0.36], [0.05, 0.4, -0.3, 0.33], [-0.05, 0.92, 0.05, 0.34]];
  const shape = (detail, balls) => mergeGeometries(BALLS.slice(0, balls).map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, detail).translate(x, y, z)));
  const [root, bright] = [new THREE.Color(grass.root), new THREE.Color(grass.light)];
  const group = new THREE.Group();
  const at = new THREE.Object3D();
  /** Plants trees between two distances, only where a wood would grow. */
  const plant = (g, count, from, wide, small, seed) => {
    const trees = new THREE.InstancedMesh(g, material(), count);
    let n = 0;
    for (let i = seed; n < count && i < seed + count * 12; i++) {
      const [r, angle] = [from + chance(i, 92) * wide, chance(i, 91) * TURN];
      const [x, z] = spot(r, angle);
      const y = heightAt(x, z);
      if (y < LAKE + 0.35 || waves(angle * 14, r * 0.09) < 0.5) continue;
      const size = small + chance(i, 93) * 1.7;
      at.position.set(x, y - 0.1 * size, z);
      at.rotation.y = chance(i, 94) * TURN;
      at.scale.set(size, size * (0.85 + chance(i, 95) * 0.5), size);
      at.updateMatrix();
      trees.setMatrixAt(n, at.matrix);
      trees.setColorAt(n, root.clone().lerp(bright, 0.15 + chance(i, 96) * 0.5));
      n += 1;
    }
    trees.count = n;
    trees.renderOrder = 1;
    group.add(trees);
  };
  plant(shape(light ? 1 : 2, 5), 30, 19, 6, 0.7, 0);
  plant(shape(light ? 0 : 1, 3), light ? 160 : 420, 66, 62, 1.5, 4000);
  return group;
}
