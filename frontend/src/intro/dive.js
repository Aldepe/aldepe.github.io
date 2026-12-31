import * as THREE from 'three';
import { chance } from './world/shape.js';
import { GLASS } from './world/air.js';

// What is seen after going through the screen: the background of the desktop under the water, that calms down
// until it is exactly the page. Its colours are the final ones, so nobody notices when the page takes its place.

/** How many seconds it lasts. */
export const DIVE = 1.5;

const BUBBLES = 130;

export function createDive(desktop) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 30);
  const time = { value: 0 };
  const deep = { value: 1 };
  const aspect = { value: 1 };
  // The bubbles go away at the end.
  const left = { value: 1 };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    uniforms: { uDesktop: { value: desktop }, uTime: time, uDeep: deep, uAspect: aspect },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D uDesktop;
      uniform float uTime, uDeep, uAspect;
      float chance(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float wave(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(chance(i), chance(i + vec2(1, 0)), f.x), mix(chance(i + vec2(0, 1)), chance(i + vec2(1, 1)), f.x), f.y);
      }
      /** Lines of light where the waves cross. */
      float net(vec2 p, float t) {
        float sum = 0.0;
        for (float i = 0.0; i < 3.0; i++) {
          vec2 q = p * (1.0 + i * 0.6) + vec2(sin(t * 0.7 + i * 2.0 + p.y * 1.7), cos(t * 0.6 + i + p.x * 1.9)) * 0.5;
          sum += 0.022 / (abs(wave(q * 2.2 + i * 7.0 + t * 0.3) - 0.5) + 0.02);
        }
        return sum / 3.0;
      }
      void main() {
        vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
        vec2 q = p * 3.2;
        vec2 slope = vec2(wave(q + uTime * vec2(0.9, -0.6)), wave(q * 1.1 + uTime * vec2(-0.7, 0.8) + 9.0)) + vec2(wave(q * 3.1 + uTime * 1.6), wave(q * 3.0 - uTime * 1.4 + 4.0)) * 0.4 - 0.7;
        vec2 bend = slope * uDeep * 0.16;
        vec2 at = (vUv - 0.5) / (1.0 + uDeep * 0.22) + 0.5 + bend;
        vec3 c = vec3(texture2D(uDesktop, at + bend * 0.1).r, texture2D(uDesktop, at).g, texture2D(uDesktop, at - bend * 0.1).b);
        c = mix(c, mix(vec3(0.16, 0.6, 0.81), vec3(0.62, 0.93, 1.0), vUv.y), uDeep * 0.55);
        float ray = wave(vec2((p.x - p.y * 0.35) * 5.0 + uTime * 0.4, uTime * 0.3));
        c += vec3(0.65, 0.95, 1.0) * (net(p * 2.4 + bend * 3.0, uTime * 1.6) * 0.42 + ray * ray * 0.34 * smoothstep(-0.5, 0.6, p.y)) * uDeep;
        gl_FragColor = vec4(min(c, 1.0), 1.0);
      }`,
  }));
  water.frustumCulled = false;
  water.renderOrder = -1;
  const ball = new THREE.SphereGeometry(1, 20, 14);
  const g = new THREE.InstancedBufferGeometry();
  g.index = ball.index;
  g.attributes = { ...ball.attributes };
  const own = Array.from({ length: BUBBLES }, (_, i) => [(chance(i, 84) - 0.5) * 2, chance(i, 83), -0.5 - chance(i, 81) * 3.4, 0.008 + chance(i, 85) ** 3 * 0.1]).flat();
  g.setAttribute('own', new THREE.InstancedBufferAttribute(new Float32Array(own), 4));
  g.instanceCount = BUBBLES;
  const bubbles = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, fog: false, uniforms: { uTime: time, uLeft: left },
    vertexShader: /* glsl */ `
      attribute vec4 own;
      uniform float uTime;
      varying vec3 vNormal, vEye;
      varying float vOwn;
      void main() {
        float far = -own.z;
        float up = (uTime * (1.1 + own.y * 1.6) + own.y * 3.0 - 0.8) * (0.55 + far * 0.25) - 0.78 * far - 0.6;
        vec3 at = vec3(own.x * far * 0.9 + sin(uTime * 4.0 + own.y * 40.0) * 0.03, up, own.z) + position * own.w * smoothstep(0.0, 0.2, uTime);
        vNormal = normal;
        vEye = -at;
        vOwn = own.y;
        gl_Position = projectionMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uLeft;
      varying vec3 vNormal, vEye;
      varying float vOwn;
      ${GLASS}
      void main() {
        gl_FragColor = glass(normalize(vNormal), normalize(vEye), vOwn, uTime, vec3(0.2, 0.87, 0.46));
        gl_FragColor.a *= uLeft;
      }`,
  }));
  bubbles.frustumCulled = false;
  scene.add(water, bubbles);
  return {
    scene,
    camera,
    /** t: seconds under the water. */
    update(t, wide) {
      const k = Math.min(1, t / DIVE);
      time.value = t;
      deep.value = (1 - k * k * (3 - 2 * k)) ** 1.4;
      aspect.value = wide;
      left.value = 1 - THREE.MathUtils.smoothstep(k, 0.62, 0.96);
      if (camera.aspect !== wide) {
        camera.aspect = wide;
        camera.updateProjectionMatrix();
      }
    },
  };
}
