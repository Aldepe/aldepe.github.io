import * as THREE from 'three';
import clouds from '../assets/clouds.webp';

// The sky is a painted ball around the camera: its colours, the sun or the moon, the stars and the clouds,
// that come from a picture (scripts/bake-clouds.js). Ribbons of light wave over the lake.

// The strip of clouds goes three times around, and up to this height. It starts where the name is over clear sky.
const TURNS = 3 / (Math.PI * 2);
const START = 0.483;
const TALL = 0.42;

const VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    // Always as far as it can be, wherever the camera goes.
    gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0)).xyww;
  }`;
const FRAGMENT = /* glsl */ `
  varying vec3 vDir;
  uniform sampler2D uClouds;
  uniform float uTime, uSize, uStars, uDisc;
  uniform vec3 uTop, uMiddle, uLow, uCloud, uShade, uSun, uShine;
  float chance(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  void main() {
    vec3 d = normalize(vDir);
    float up = max(d.y, 0.0);
    vec3 c = mix(mix(uLow, uMiddle, smoothstep(0.0, 0.2, up)), uTop, smoothstep(0.12, 0.75, up));
    float near = max(dot(d, uSun), 0.0);
    c += uShine * (pow(near, 6.0) * 0.16 + pow(near, 48.0) * 0.4 + pow(near, 420.0) * 0.9);
    c += uShine * smoothstep(0.99982 - uSize * 0.00003, 0.99992, near) * uDisc;
    float around = atan(d.x, d.z);
    #ifdef STARS
      vec2 q = vec2(around * 46.0, d.y * 60.0);
      vec2 cell = floor(q);
      float size = chance(cell);
      vec2 off = (vec2(chance(cell + 7.1), chance(cell + 3.3)) - 0.5) * 0.6;
      c += vec3(0.8, 0.93, 1.0) * step(0.86, size) * smoothstep(0.13 * size, 0.0, length(fract(q) - 0.5 - off))
        * (0.5 + 0.5 * sin(uTime * (1.0 + size * 4.0) + size * 60.0)) * uStars * 2.2 * smoothstep(0.02, 0.2, d.y);
    #endif
    vec4 cloud = textureLod(uClouds, vec2(around * ${TURNS.toFixed(5)} + ${START} + uTime * 0.0006, d.y / ${TALL}), 0.0);
    vec3 lit = mix(uShade, uCloud, smoothstep(0.12, 0.9, cloud.r)) + uShine * pow(near, 10.0) * 0.5 * (1.0 - cloud.a * 0.4);
    c = mix(c, lit, cloud.a * step(0.0, d.y) * step(d.y, ${TALL}) * mix(0.55, 0.96, smoothstep(0.0, 0.1, d.y)));
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Loads the picture of the clouds. The sky starts clear and they appear when they arrive. */
function cloudPicture() {
  const texture = new THREE.TextureLoader().load(clouds);
  Object.assign(texture, { wrapS: THREE.RepeatWrapping, generateMipmaps: false, minFilter: THREE.LinearFilter });
  return texture;
}

export function createSky({ sky, sun }, direction, time) {
  const color = (hex) => ({ value: new THREE.Color(hex) });
  const uniforms = {
    uTime: time, uClouds: { value: cloudPicture() }, uSun: { value: direction }, uShine: { value: new THREE.Color(...sun.shine) }, uSize: { value: sun.size }, uDisc: { value: 14 }, uStars: { value: sky.stars },
    uTop: color(sky.top), uMiddle: color(sky.middle), uLow: color(sky.low), uCloud: color(sky.cloud), uShade: color(sky.shade),
  };
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 24),
    new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms, defines: sky.stars ? { STARS: 1 } : {}, vertexShader: VERTEX, fragmentShader: FRAGMENT }),
  );
  ball.frustumCulled = false;
  // After everything solid, so what is covered is not painted.
  ball.renderOrder = 10;
  return ball;
}

/** What shiny things reflect: this sky, and grass below. */
export function reflectionsOf(ball, renderer, ground) {
  const scene = new THREE.Scene();
  const grass = new THREE.Mesh(new THREE.CircleGeometry(9, 32).rotateX(-Math.PI / 2).translate(0, -0.6, 0), new THREE.MeshBasicMaterial({ color: ground }));
  const { uDisc } = ball.material.uniforms;
  const disc = uDisc.value;
  uDisc.value = 8;
  scene.add(new THREE.Mesh(ball.geometry, ball.material), grass);
  const maker = new THREE.PMREMGenerator(renderer);
  const { texture } = maker.fromScene(scene, 0, 0.1, 30);
  maker.dispose();
  grass.geometry.dispose();
  grass.material.dispose();
  uDisc.value = disc;
  return texture;
}

const STEPS = 120;
/** Three ribbons of light, one behind the other. */
export function createRibbons({ ribbons }, time) {
  const place = [];
  const index = [];
  for (let band = 0; band < 3; band++) {
    for (let i = 0; i <= STEPS; i++) {
      const n = place.length / 3;
      place.push(i / STEPS, 0, band, i / STEPS, 1, band);
      if (i < STEPS) index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  g.setIndex(index);
  const [first, second] = ribbons.colors.map((c) => new THREE.Color(c).multiplyScalar(ribbons.amount));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: time, uFirst: { value: first }, uSecond: { value: second }, uHigh: { value: ribbons.high }, uWide: { value: ribbons.wide } },
    vertexShader: /* glsl */ `
      uniform float uTime, uHigh, uWide;
      varying vec3 vPlace;
      void main() {
        float along = position.x, band = position.z, t = uTime + band * 2.1;
        vPlace = position;
        float angle = radians(-78.0 + along * 132.0), far = 96.0 + band * 14.0;
        float low = uHigh + band * uHigh * 0.38 + sin(along * 6.0 + t * 0.35) * 5.0 + sin(along * 13.0 - t * 0.27) * 2.2;
        float wide = uWide * (1.0 + 0.4 * sin(along * 5.0 + t * 0.3));
        gl_Position = projectionMatrix * viewMatrix * vec4(sin(angle) * far, low + position.y * wide, cos(angle) * far, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uFirst, uSecond;
      varying vec3 vPlace;
      void main() {
        float across = vPlace.y;
        float edge = (pow(across, 5.0) * 1.6 + smoothstep(0.0, 0.9, across) * 0.35) * smoothstep(1.0, 0.97, across);
        float x = vPlace.x * 26.0 + uTime * 0.3 + vPlace.z * 9.0;
        float veins = 1.0 + 0.2 * sin(x) + 0.15 * sin(x * 2.3 + 1.0);
        float ends = smoothstep(0.0, 0.18, vPlace.x) * smoothstep(1.0, 0.82, vPlace.x);
        vec3 c = mod(vPlace.z, 2.0) < 0.5 ? uFirst : uSecond;
        gl_FragColor = vec4(c * edge * veins * ends * (1.0 - vPlace.z * 0.2), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 11;
  return mesh;
}
