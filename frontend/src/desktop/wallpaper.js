// The background of the desktop: sky, clouds, ribbons of light, hills and bubbles, painted by the graphics card in
// one step. It uses WebGL directly, so a link straight to a section does not have to load three.js (ADR-0028).
import cloudsUrl from '../intro/assets/clouds.webp';

const BUBBLES = 13;

// The hills, from the farthest to the closest: the middle and the size of each one, as part of the width and of the
// height, and how fine its grass is. They are the tops of very big circles.
const HILLS = [
  { name: 'far', x: 0.34, y: -0.92, wide: 0.78, high: 0.86, fine: 52, follow: [-0.03, 0.018] },
  { name: 'middle', x: -0.42, y: -1.02, wide: 0.62, high: 0.9, fine: 46, follow: [-0.042, 0.024] },
  { name: 'near', x: 0.16, y: -1.46, wide: 0.95, high: 1.16, fine: 64, follow: [-0.06, 0.032] },
];
// On upright screens the hills are cut at the sides and not squeezed.
const LEAST = 1.1;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const number = (n) => n.toFixed(4);
const vec = (values) => `vec${values.length}(${values.map(number).join(', ')})`;
const tone = (hex) => vec(rgb(hex));

const VERTEX = `#version 300 es
  out vec2 at;
  // One triangle bigger than the screen.
  void main() {
    at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
    gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0);
  }`;

/** The colours do not change while the page is open, so they are written in the program as plain numbers. */
const fragment = ({ sky, sun, cloud, hills, ribbons, stars }) => /* glsl */ `#version 300 es
  precision highp float;
  in vec2 at;
  out vec4 color;
  uniform sampler2D uClouds;
  // What changes goes all together in the first block. This way the page does not have to ask where each thing is:
  // if the graphics card is busy, it would wait for the answer.
  layout(std140) uniform Now {
    vec4 uBubbles[${BUBBLES}];
    vec2 uMouse;
    float uTime, uAspect, uPixel;
  };
  const vec3 SUN = ${tone(sun.color)} * ${number(sun.power)};

  float chance(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float wave(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(chance(i), chance(i + vec2(1, 0)), f.x), mix(chance(i + vec2(0, 1)), chance(i + vec2(1, 1)), f.x), f.y);
  }

  /** A row of clouds. White is lit and grey is in the shade. A blurred copy makes the edges soft and takes away the crumbs. */
  vec3 clouds(vec3 c, vec2 p, float size, float speed, float low, float thick, vec2 sun) {
    vec2 q = vec2(p.x / (4.4 * size) + uTime * speed, (p.y - low) / size);
    if (q.y < 0.0 || q.y > 1.0) return c;
    vec4 k = textureLod(uClouds, q, 0.0), blur = textureLod(uClouds, q, 3.0);
    vec3 lit = mix(${tone(cloud.shade)}, ${tone(cloud.light)}, smoothstep(0.2, 0.95, mix(k.r, blur.r, 0.35)));
    return mix(c, lit + SUN * exp(-dot(p - sun, p - sun) * 5.0) * 0.35, mix(k.a, blur.a, 0.3) * smoothstep(0.12, 0.8, blur.a) * thick);
  }

  /** A glossy hill: grass combed downhill, wind over it, a shine along the top and daisies. The last number is how much of it is seen. */
  vec4 hill(vec2 p, vec2 middle, vec2 size, vec3 top, vec3 base, float fine, vec2 sun) {
    vec2 d = (p - middle) / size;
    float deep = 1.0 - length(d), least = min(size.x, size.y), soft = uPixel / least * 1.2;
    float seen = smoothstep(-soft, soft, deep);
    if (seen <= 0.0) return vec4(0.0);
    // How far under its edge, in the same measure for the three.
    float under = deep * least, turn = atan(d.x, d.y) * fine;
    vec3 g = mix(top, base, smoothstep(0.0, 0.42, under));
    float gust = wave(vec2(p.x * 2.2 - uTime * 0.28, p.y * 3.4 + uTime * 0.06));
    g *= 0.88 + 0.2 * wave(vec2(turn, deep * fine * 0.34)) + 0.16 * smoothstep(0.45, 0.85, gust);
    float side = exp(-abs(d.x - (sun.x - middle.x) / size.x * 0.6) * 1.7);
    g += (smoothstep(0.03, 0.0, abs(under - 0.032)) * 0.2 + smoothstep(0.012, 0.0, under) * 0.5) * side * SUN;
    vec2 cell = vec2(turn * 0.62, deep * fine * 0.5), id = floor(cell);
    if (chance(id + 7.0) > 0.93) {
      float far = length((fract(cell) - 0.5 - (vec2(chance(id), chance(id + 3.0)) - 0.5) * 0.6) * vec2(1.0, 1.5));
      g = mix(g, vec3(1.0), smoothstep(0.17, 0.1, far) * ${number(0.9 * (0.4 + 0.6 * sun.power))});
    }
    return vec4(g, seen);
  }

  vec3 air(vec2 far, vec2 mid, vec2 sun) {
    float y = far.y + 0.5;
    vec3 c = mix(mix(${tone(sky.low)}, ${tone(sky.middle)}, smoothstep(0.22, 0.6, y)), ${tone(sky.top)}, smoothstep(0.55, 1.08, y));
    vec2 d = far - sun;
    float r = length(d);
    ${stars ? `
    vec2 g = far * 26.0, id = floor(g);
    float s = chance(id);
    if (s > 0.8) c += smoothstep(0.09 * s, 0.0, length(fract(g) - 0.5 - (vec2(chance(id + 1.0), chance(id + 2.0)) - 0.5) * 0.7)) * (0.5 + 0.5 * sin(uTime * (1.0 + s * 3.0) + s * 50.0)) * ${number(stars)} * smoothstep(0.35, 0.7, y);` : ''}
    // The sun or the moon, with its star and its ring.
    float a = atan(d.y, d.x);
    float star = pow(abs(cos(a * 3.0 + uTime * 0.05)), 26.0) * 0.55 + pow(abs(cos(a * 4.0 - uTime * 0.035 + 0.6)), 60.0) * 0.4;
    c += SUN * (smoothstep(0.052, 0.044, r) + exp(-r * r * 60.0) * 0.75 + exp(-r * 4.2) * 0.42 + star * exp(-r * 5.0) * 0.8 + smoothstep(0.02, 0.0, abs(r - 0.33)) * 0.07);
    c = clouds(c, far, 0.62, 0.0011, -0.24, 0.72, sun);
    // Ribbons of light, with sparks that go along them.
    const vec3 RIBBONS[3] = vec3[3](${ribbons.map(tone).join(', ')});
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float line = 0.17 + k * 0.075 + 0.075 * sin(mid.x * (2.0 + k * 0.5) + uTime * (0.32 - k * 0.06) + k * 1.9) + 0.03 * sin(mid.x * 5.2 - uTime * 0.4 + k * 4.0);
      float v = (mid.y - line) / (0.05 + 0.03 * sin(mid.x * 1.7 + uTime * 0.22 + k * 2.0));
      if (v < -0.4 || v > 1.6) continue;
      float body = smoothstep(0.0, 1.0, v) * smoothstep(1.03, 0.985, v);
      c += RIBBONS[i] * (body * 0.2 + exp(-abs(v - 1.0) * 26.0) * 0.75) * (0.55 + 0.45 * sin(mid.x * 3.0 + k)) * ${number(0.65 + 0.5 * stars)};
      vec2 g = vec2(mid.x * 26.0 - uTime * 0.5 * (1.0 + k), v * 2.4), id = floor(g);
      if (chance(id + k * 9.0) > 0.86) c += smoothstep(0.2, 0.0, length(fract(g) - 0.5)) * smoothstep(-0.4, 0.6, v) * smoothstep(1.6, 0.8, v) * pow(0.5 + 0.5 * sin(uTime * 3.0 + chance(id) * 40.0), 3.0) * 0.9;
    }
    return clouds(c, mid + vec2(3.1, 0.0), 0.86, 0.0022, -0.34, 0.95, sun);
  }

  void main() {
    vec2 p = (at - 0.5) * vec2(uAspect, 1.0);
    vec2 far = p + uMouse * vec2(-0.012, 0.008), mid = p + uMouse * vec2(-0.03, 0.018);
    vec2 sun = vec2(${number(sun.x)} * uAspect, ${number(sun.y)}) + uMouse * vec2(0.008, -0.006);
    float wide = max(uAspect, ${number(LEAST)});
    // From the closest to the farthest, so what is behind a hill is not worked out.
    vec4 h;
    vec3 c = vec3(0.0);
    float left = 1.0;
    ${[...HILLS].reverse().map(({ name, x, y, wide, high, fine, follow }) => `
    if (left > 0.0) {
      h = hill(p + uMouse * ${vec(follow)}, vec2(${number(x)} * wide, ${number(y)}), vec2(${number(wide)} * wide, ${number(high)}), ${tone(hills[name][0])}, ${tone(hills[name][1])}, ${number(fine)}, sun);
      c += h.rgb * h.a * left;
      left *= 1.0 - h.a;
    }`).join('')}
    if (left > 0.0) c += air(far, mid, sun) * left;
    // Light in the lens, on the other side of the middle.
    for (float i = 0.0; i < 4.0; i++) {
      float s = length(far + sun * (0.35 + i * 0.42)), size = 0.03 + 0.032 * mod(i * 1.7, 2.0);
      c += mix(SUN, ${tone(ribbons[1])}, i / 3.0) * (smoothstep(size, size * 0.92, s) * 0.055 + smoothstep(0.006, 0.0, abs(s - size)) * 0.09) * ${number(sun.power)};
    }
    // Soap bubbles. The third number of each one is its size.
    for (int i = 0; i < ${BUBBLES}; i++) {
      vec2 b = (p - uBubbles[i].xy) / uBubbles[i].z;
      float l = length(b);
      if (l > 1.0) continue;
      vec3 soap = 0.5 + 0.5 * cos(6.2832 * (l * 1.3 + float(i) * 0.37 + b.y * 0.3 + uTime * 0.05 + vec3(0.0, 0.33, 0.67)));
      c += (mix(vec3(1.0), soap, 0.5) * pow(l, 5.0) * 0.62 + smoothstep(0.2, 0.05, length(b - vec2(-0.38, 0.42))) * 0.95 + smoothstep(0.3, 0.0, length(b - vec2(0.4, -0.5))) * 0.22) * smoothstep(1.0, 0.95, l);
    }
    color = vec4(min(c, 1.0), 1.0);
  }`;

/** The same place in plain CSS: it is there from the start, and it is all that is seen without a graphics card. */
export function plain({ sky, sun, hills }) {
  const width = `max(100vw, ${LEAST * 100}vh)`;
  const percent = (n) => `${(n * 100).toFixed(1)}%`;
  const hill = ({ name, x, y, wide, high }) => `radial-gradient(calc(${width} * ${wide}) ${percent(high)} at calc(50% + ${width} * ${x}) ${percent(0.5 - y)}, ${hills[name][1]} ${percent(1 - 0.42 / high)}, ${hills[name][0]} 99.7%, transparent)`;
  const glow = `radial-gradient(circle at ${percent(0.5 + sun.x)} ${percent(0.5 - sun.y)}, #fff 4vh, ${sun.color}99 6vh, transparent 48vh)`;
  return [...HILLS.map(hill).reverse(), glow, `linear-gradient(to top, ${sky.low} 22%, ${sky.middle} 60%, ${sky.top})`].join(', ');
}

const picture = async (url) => {
  const image = new Image();
  // The text of the sections goes first.
  image.fetchPriority = 'low';
  image.src = url;
  await image.decode();
  return image;
};

/** Waits until the program is ready, without stopping the page. */
async function linked(gl, program, done) {
  while (done && !gl.getProgramParameter(program, done)) await new Promise((resolve) => setTimeout(resolve, 20));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`The background does not work: ${gl.getProgramInfoLog(program)}`);
}

const random = (i, k) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Where each bubble is at a second, and its size. They go up slowly, and the big ones follow the mouse more. */
export function bubblesAt(time, aspect, mouse, out = new Float32Array(BUBBLES * 4)) {
  for (let i = 0; i < BUBBLES; i++) {
    const size = 0.012 + 0.045 * random(i, 2) ** 2.2;
    const up = (random(i, 5) + time * (0.012 + 0.02 * random(i, 8))) % 1;
    const near = 0.4 + size * 14;
    out[i * 4] = (random(i, 1) - 0.5) * aspect * 1.05 + Math.sin(time * 0.5 + i * 2) * 0.02 - mouse.x * 0.09 * near;
    out[i * 4 + 1] = -0.62 + up * 1.3 + mouse.y * 0.05 * near;
    out[i * 4 + 2] = size;
  }
  return out;
}

/** Prepares the background. Without a graphics card it would take seconds, so then there is none. */
export function createWallpaper(look) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  // This has to be asked for before linking. If not, each time the page asks whether it is ready it waits for the answer.
  const done = gl.getExtension('KHR_parallel_shader_compile')?.COMPLETION_STATUS_KHR;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment(look)]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  const now = new Float32Array(BUBBLES * 4 + 8);
  const ready = Promise.all([picture(cloudsUrl), linked(gl, program, done)]).then(([clouds]) => {
    gl.useProgram(program);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, gl.createBuffer());
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, clouds);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  });
  return {
    canvas,
    ready,
    /** How many pixels it is painted with. */
    fit(width, height) {
      const [w, h] = [Math.round(width), Math.round(height)];
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    },
    /** Paints it at a second of the clock of the page. mouse goes from -1 to 1, to the right and up. */
    draw(time, mouse = { x: 0, y: 0 }) {
      const aspect = canvas.width / canvas.height;
      bubblesAt(time + 12, aspect, mouse, now);
      now.set([mouse.x, mouse.y, time + 12, aspect, 1 / canvas.height], BUBBLES * 4);
      gl.bufferData(gl.UNIFORM_BUFFER, now, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
