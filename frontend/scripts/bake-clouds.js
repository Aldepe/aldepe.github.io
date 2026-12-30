// Paints the clouds of the intro once and saves them as pictures, so visitors do not wait for them.
// Writes src/intro/assets/clouds.webp (a strip that goes three times around the sky) and puffs.webp (two
// loose clouds to fly through). White is lit and grey is in the shade; the page gives them their colour.
// Only needed after changing this file: node scripts/bake-clouds.js. BROWSER_CHANNEL=msedge uses Edge.
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const COMMON = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 at;
  out vec4 color;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec2 two(vec2 p) { return vec2(hash(p), hash(p + 17.3)); }
  /** Soft waves that repeat after "wide" cells. */
  float wave(vec2 p, float wide) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = mod(i.x, wide), b = mod(i.x + 1.0, wide);
    return mix(mix(hash(vec2(a, i.y)), hash(vec2(b, i.y)), f.x), mix(hash(vec2(a, i.y + 1.0)), hash(vec2(b, i.y + 1.0)), f.x), f.y);
  }
  /** Round balls next to each other, seen from the front. */
  float balls(vec2 p, float wide) {
    vec2 i = floor(p), f = fract(p);
    float best = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y), q = i + g;
      q.x = mod(q.x, wide);
      vec2 d = g + 0.1 + two(q) * 0.8 - f;
      float r = 0.72 + 0.28 * hash(q + 5.1);
      best = max(best, sqrt(max(0.0, r * r - dot(d, d))));
    }
    return best;
  }
  /** Balls over balls, each time smaller. */
  float puffs(vec2 p, float wide) {
    return balls(p, wide) * 0.52 + balls(p * 2.0 + 3.0, wide * 2.0) * 0.26 + balls(p * 4.0 + 9.0, wide * 4.0) * 0.13
      + balls(p * 8.0 + 1.0, wide * 8.0) * 0.06 + balls(p * 16.0 + 4.0, wide * 16.0) * 0.03;
  }
  /** How thick the cloud is at a place. Under 0 there is none. */
  float body(vec2 p);
  void main() {
    float here = body(at);
    float cover = smoothstep(0.0, EDGE, here) * smoothstep(1.0, 0.9, at.y);
    // The slope says which way each ball looks, and what is above keeps the light from what is below.
    vec2 e = STEP;
    vec3 normal = normalize(vec3(body(at - vec2(e.x, 0.0)) - body(at + vec2(e.x, 0.0)), body(at - vec2(0.0, e.y)) - body(at + vec2(0.0, e.y)), FLAT));
    float light = 0.5 + 0.5 * dot(normal, normalize(vec3(-0.42, 0.78, 0.46)));
    float above = 0.0;
    for (int i = 1; i <= 10; i++) above += max(0.0, body(at + vec2(-0.0035, 0.017) * REACH * float(i))) * (1.0 - float(i) / 11.0);
    light = mix(light, 1.0, 0.12) * exp(-above * DARK) + 0.1 * smoothstep(0.12, 0.0, here);
    color = vec4(vec3(clamp(light * 1.18, 0.0, 1.0)), cover);
  }
`;
const PICTURES = {
  // A row of clouds over the horizon, flat below and round above.
  clouds: {
    size: [2048, 480],
    shader: `${COMMON.replaceAll('STEP', 'vec2(0.0009, 0.0035)').replaceAll('FLAT', '0.11').replaceAll('REACH', '1.0').replaceAll('DARK', '0.36').replaceAll('EDGE', '0.055')}
      float body(vec2 p) {
        float h = p.y * 0.42;
        float big = wave(vec2(p.x * 3.0, 3.0), 3.0) * 0.72 + wave(vec2(p.x * 7.0, 8.0), 7.0) * 0.4;
        float tall = 0.022 + 0.36 * max(big - 0.3, 0.0);
        float base = 0.016 + 0.02 * wave(vec2(p.x * 5.0, 1.0), 5.0);
        float y = (h - base) / tall;
        float ball = puffs(vec2(p.x * 16.0, h * 12.0), 16.0);
        return (ball - 0.3 - smoothstep(0.05, 1.0, y) * 0.52) * smoothstep(-0.05, 0.16, y) - (1.0 - smoothstep(-0.06, 0.0, y));
      }`,
  },
  // Two loose clouds, side by side.
  puffs: {
    size: [1024, 384],
    shader: `${COMMON.replaceAll('STEP', 'vec2(0.0022, 0.0058)').replaceAll('FLAT', '0.3').replaceAll('REACH', '2.4').replaceAll('DARK', '0.09').replaceAll('EDGE', '0.34')}
      // Where the big balls of each cloud are, and how big. They make its outline.
      const vec3 PARTS[12] = vec3[12](
        vec3(-0.58, -0.12, 0.24), vec3(-0.3, 0.1, 0.34), vec3(0.06, 0.22, 0.42), vec3(0.4, 0.04, 0.32), vec3(0.64, -0.14, 0.22), vec3(0.0, -0.1, 0.4),
        vec3(-0.6, -0.14, 0.2), vec3(-0.36, 0.0, 0.28), vec3(-0.06, 0.02, 0.3), vec3(0.28, 0.24, 0.38), vec3(0.58, -0.02, 0.28), vec3(0.2, -0.12, 0.34));
      float body(vec2 p) {
        float n = floor(p.x * 2.0);
        vec2 q = vec2(fract(p.x * 2.0) * 2.0 - 1.0, (p.y * 2.0 - 1.0) * 0.75);
        float big = -9.0;
        for (int i = 0; i < 6; i++) {
          vec3 part = PARTS[int(n) * 6 + i];
          float d = part.z - length(q - part.xy);
          float k = clamp(0.5 + (d - big) * 6.0, 0.0, 1.0);
          big = mix(big, d, k) + k * (1.0 - k) * 0.083;
        }
        big = min(big, (q.y + 0.34) * 0.9);
        return balls(q * 5.0 + n * 13.0 + 20.0, 4096.0) * 0.32 + puffs(q * 9.0 + n * 7.0 + 40.0, 4096.0) * 0.36 + big * 3.4 - 0.4;
      }`,
  },
};

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const page = await browser.newPage();
for (const [name, picture] of Object.entries(PICTURES)) {
  const data = await page.evaluate(async ({ size: [w, h], shader }) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true });
    const program = gl.createProgram();
    const vertex = '#version 300 es\nin vec2 p; out vec2 at; void main() { at = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, shader]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/webp', 0.8));
    return [...new Uint8Array(await blob.arrayBuffer())];
  }, picture);
  const file = new URL(`../src/intro/assets/${name}.webp`, import.meta.url);
  writeFileSync(file, Buffer.from(data));
  console.log(`${name}.webp ${picture.size.join('x')} ${Math.round(data.length / 1000)} kB`);
}
await browser.close();
