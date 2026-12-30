import * as THREE from 'three';
import { LAKE } from './shape.js';

/** The water around the island: two layers of waves that reflect the sky and the sun. */
export function createLake({ water, sky, sun }, direction, noise, time) {
  const color = (hex) => ({ value: new THREE.Color(hex) });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(160, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uTime: time, uNoise: { value: noise }, uSun: { value: direction }, uShine: { value: new THREE.Color(...sun.shine) }, uDeep: color(water.deep), uBright: color(water.bright), uLow: color(sky.low), uHaze: color(sky.haze), uThick: { value: sky.thick } },
    vertexShader: 'varying vec3 vAt; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      varying vec3 vAt;
      uniform sampler2D uNoise;
      uniform float uTime, uThick;
      uniform vec3 uSun, uShine, uDeep, uBright, uLow, uHaze;
      void main() {
        vec2 p = vAt.xz;
        vec2 slope = texture2D(uNoise, p * 0.07 + uTime * vec2(0.011, 0.006)).gb + texture2D(uNoise, p * 0.19 - uTime * vec2(0.017, -0.012)).gb * 0.7 - 0.85;
        vec3 n = normalize(vec3(slope.x * 0.62, 1.0, slope.y * 0.62));
        vec3 v = cameraPosition - vAt;
        float far = length(v);
        v /= far;
        float glance = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
        vec3 r = reflect(-v, n);
        vec3 c = mix(uDeep, mix(uLow, uBright, smoothstep(0.0, 0.5, r.y)), clamp(glance * 1.15, 0.0, 1.0));
        c += uShine * pow(max(dot(r, uSun), 0.0), 220.0) * 9.0;
        c = mix(uHaze, c, exp(-pow(far * uThick, 2.0)));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  lake.position.y = LAKE;
  lake.renderOrder = 4;
  return lake;
}
