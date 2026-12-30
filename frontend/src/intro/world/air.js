import * as THREE from 'three';
import puffs from '../assets/puffs.webp';
import { FLOOR } from '../skeleton.js';
import { chance } from './shape.js';
import { cameraAt } from '../journey.js';

// What floats: bubbles of glass, specks of light and the clouds the camera goes through. The graphics card
// moves them all, so they cost nothing to the processor.

const rad = THREE.MathUtils.degToRad;

/** One shape repeated many times, each with its own numbers. lists: { name: [size, numbers] } */
function repeated(shape, count, lists) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = shape.index;
  g.attributes = { ...shape.attributes };
  for (const [name, [size, numbers]] of Object.entries(lists)) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(numbers), size));
  g.instanceCount = count;
  return g;
}

/** Glass, clear in the middle, with the colours of soap on the edge and the sun on it. It only adds light. */
export const GLASS = /* glsl */ `
  vec4 glass(vec3 n, vec3 v, float own, float time, vec3 sun) {
    float edge = 1.0 - max(dot(n, v), 0.0);
    float rim = pow(edge, 3.2);
    vec3 soap = 0.5 + 0.5 * cos(6.2832 * (edge * 1.7 + own + time * 0.05 + n.y * 0.25 + vec3(0.0, 0.33, 0.67)));
    vec3 r = reflect(-v, n);
    float front = max(dot(r, sun), 0.0);
    float shine = pow(front, 180.0) * 9.0 + pow(front, 24.0) * 0.5;
    float inside = pow(max(dot(refract(-v, n, 0.8), sun), 0.0), 40.0) * 0.6;
    float sky = smoothstep(0.2, 0.9, r.y) * 0.35;
    vec3 c = mix(vec3(1.0), soap, 0.55) * rim * 1.5 + shine + inside + sky * vec3(0.8, 0.95, 1.0) * (0.35 + rim);
    c = pow(min(c, 1.0), vec3(0.6));
    float amount = max(c.r, max(c.g, c.b));
    return vec4(c / max(amount, 0.001), amount * mix(0.5, 1.0, amount));
  }`;

/** Bubbles that rise from the grass and, bigger, from the lake. */
export function createBubbles(direction, time, light) {
  const count = light ? 26 : 64;
  const home = [];
  const own = [];
  for (let i = 0; i < count; i++) {
    const near = i < count * 0.4;
    const r = near ? 1.1 + chance(i, 51) * 3.4 : 5 + chance(i, 51) * 30;
    const angle = rad(near ? -75 + chance(i, 52) * 130 : -70 + chance(i, 52) * 110);
    home.push(Math.sin(angle) * r, Math.cos(angle) * r, chance(i, 53), near ? 0.018 + chance(i, 54) ** 2 * 0.1 : 0.12 + chance(i, 54) ** 2 * 1.1);
    const tall = near ? 2.6 : 11;
    own.push(tall, ((0.08 + chance(i, 55) * 0.12) * tall) / 3, i);
  }
  const mesh = new THREE.Mesh(repeated(new THREE.SphereGeometry(1, 24, 16), count, { home: [4, home], own: [3, own] }), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: { uTime: time, uSun: { value: direction } },
    vertexShader: /* glsl */ `
      attribute vec4 home;
      attribute vec3 own;
      uniform float uTime;
      varying vec3 vNormal, vEye;
      varying float vOwn;
      void main() {
        float tall = own.x, i = own.z;
        float up = mod(home.z * tall + uTime * own.y, tall);
        float size = home.w * smoothstep(0.0, 0.14, up / tall) * smoothstep(0.0, 0.11, 1.0 - up / tall);
        float wobble = 1.0 + sin(uTime * 2.6 + i) * 0.035;
        vec3 at = vec3(home.x + sin(uTime * 0.5 + i * 2.0) * 0.024 * tall, ${(FLOOR + 0.1).toFixed(2)} + up, home.y + cos(uTime * 0.4 + i) * 0.08);
        at += position * vec3(wobble, 1.0 / wobble, wobble) * size;
        vNormal = normal;
        vEye = cameraPosition - at;
        vOwn = fract(i * 0.37);
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSun;
      varying vec3 vNormal, vEye;
      varying float vOwn;
      ${GLASS}
      void main() {
        gl_FragColor = glass(normalize(vNormal), normalize(vEye), vOwn, uTime, uSun);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  return mesh;
}

/** Seeds that shine in the sun by day, and fireflies at night. */
export function createSparks({ sparks }, time, light) {
  const count = light ? 60 : 200;
  const place = [];
  const own = [];
  for (let i = 0; i < count; i++) {
    place.push(-4 + chance(i, 1) * 7.5, chance(i, 2) * 2.7, -1 + chance(i, 3) * 8);
    own.push(chance(i, 10), chance(i, 11), chance(i, 12), chance(i, 13));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  g.setAttribute('own', new THREE.Float32BufferAttribute(own, 4));
  const height = { value: 800 };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: time, uHeight: height, uColor: { value: new THREE.Color(sparks.color).multiplyScalar(sparks.amount) } },
    vertexShader: /* glsl */ `
      attribute vec4 own;
      uniform float uTime, uHeight;
      varying float vLight;
      void main() {
        vec3 p = position;
        p.y = -0.5 + mod(p.y + uTime * 0.05 * (0.4 + own.x), 2.7);
        p.xz += vec2(sin(uTime * (0.2 + own.y * 0.4) + own.z * 6.28), cos(uTime * (0.17 + own.w * 0.35) + own.x * 6.28)) * 0.07;
        vec4 view = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * view;
        float size = 0.012 * (0.5 + own.y) * uHeight / max(-view.z, 0.05);
        gl_PointSize = clamp(size, 1.5, 60.0);
        vLight = max(0.0, 0.4 + 0.6 * sin(uTime * (0.8 + own.z * 2.4) + own.w * 6.28)) * min(1.0, size);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vLight;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(uColor * exp(-d * d * 5.0) * vLight * step(d, 1.0), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  points.frustumCulled = false;
  points.renderOrder = 12;
  /** Tells it how many pixels high the picture is, and how wide the camera sees. */
  points.userData.fit = (pixels, fov) => { height.value = pixels / (2 * Math.tan(rad(fov / 2))); };
  return points;
}

/** Loose clouds around the way of the camera. amount goes from 1 to 0 as they are left behind. */
export function createPuffs({ sky }, light) {
  const count = light ? 20 : 34;
  const list = Array.from({ length: count }, (_, i) => {
    const from = cameraAt(0.04 + chance(i, 66) * 1.45, 0).position;
    const angle = chance(i, 68) * Math.PI * 2;
    const away = 4 + chance(i, 67) * 12;
    from.x += Math.cos(angle) * away * 1.7;
    from.y += Math.sin(angle) * away * 0.55 - 2.4;
    from.z += (chance(i, 69) - 0.5) * 8;
    return { at: from, size: 5 + chance(i, 70) * 8, kind: i % 2, tone: chance(i, 64) * 0.3 };
  // The ones that are farther from the start go first, so the near ones cover them.
  }).sort((a, b) => a.at.z - b.at.z);
  const amount = { value: 1 };
  const texture = new THREE.TextureLoader().load(puffs);
  const color = (hex) => ({ value: new THREE.Color(hex) });
  const mesh = new THREE.Mesh(
    repeated(new THREE.PlaneGeometry(1, 0.75), count, { at: [4, list.flatMap(({ at, size }) => [...at, size])], own: [2, list.flatMap(({ kind, tone }) => [kind, tone])] }),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, uniforms: { uPuffs: { value: texture }, uAmount: amount, uCloud: color(sky.cloud), uShade: color(sky.shade) },
      vertexShader: /* glsl */ `
        attribute vec4 at;
        attribute vec2 own;
        varying vec2 vUv;
        varying float vTone, vNear;
        void main() {
          vec4 view = viewMatrix * vec4(at.xyz, 1.0);
          vNear = smoothstep(0.8, 7.0, -view.z);
          view.xy += position.xy * at.w;
          vUv = vec2((uv.x + own.x) * 0.5, uv.y);
          vTone = own.y;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uPuffs;
        uniform float uAmount;
        uniform vec3 uCloud, uShade;
        varying vec2 vUv;
        varying float vTone, vNear;
        void main() {
          vec4 puff = texture2D(uPuffs, vUv);
          gl_FragColor = vec4(mix(uShade, uCloud * 1.12, smoothstep(0.1, 0.85, puff.r - vTone * 0.3)), puff.a * vNear * uAmount * 0.96);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 15;
  return { mesh, show(value) { amount.value = value; mesh.visible = value > 0; } };
}
