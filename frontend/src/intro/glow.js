import * as THREE from 'three';

// The last step of each picture. The scene is drawn apart, with its final colours, and here what shines
// spreads over what is around it. The light is spread on small copies, so it costs little.

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const LEVELS = 5;
const EDGE = 0.2;

/** A step over the whole picture. */
const step = (uniforms, fragmentShader, blending = THREE.NoBlending) => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: `varying vec2 vUv; uniform sampler2D uFrom; ${fragmentShader}`, uniforms: { uFrom: { value: null }, ...uniforms }, depthTest: false, depthWrite: false, toneMapped: false, blending });

// Only what is brighter than a limit, four times smaller.
const BRIGHT = /* glsl */ `
  uniform vec2 uTexel;
  uniform float uLimit;
  void main() {
    vec3 c = (texture2D(uFrom, vUv + uTexel * vec2(-1, -1)).rgb + texture2D(uFrom, vUv + uTexel * vec2(1, -1)).rgb + texture2D(uFrom, vUv + uTexel * vec2(-1, 1)).rgb + texture2D(uFrom, vUv + uTexel).rgb) * 0.25;
    gl_FragColor = vec4(c * smoothstep(uLimit, min(1.0, uLimit + 0.08), min(c.r, min(c.g, c.b)) * 0.6 + max(c.r, max(c.g, c.b)) * 0.4), 1.0);
  }`;
const SMALLER = /* glsl */ `
  uniform vec2 uTexel;
  void main() {
    vec3 c = texture2D(uFrom, vUv).rgb * 4.0;
    c += texture2D(uFrom, vUv - uTexel).rgb + texture2D(uFrom, vUv + uTexel).rgb + texture2D(uFrom, vUv + uTexel * vec2(1, -1)).rgb + texture2D(uFrom, vUv + uTexel * vec2(-1, 1)).rgb;
    gl_FragColor = vec4(c / 8.0, 1.0);
  }`;
const BIGGER = /* glsl */ `
  uniform vec2 uTexel;
  void main() {
    vec2 t = uTexel * 0.5;
    vec3 c = texture2D(uFrom, vUv + t * vec2(-2, 0)).rgb + texture2D(uFrom, vUv + t * vec2(2, 0)).rgb + texture2D(uFrom, vUv + t * vec2(0, 2)).rgb + texture2D(uFrom, vUv + t * vec2(0, -2)).rgb;
    c += (texture2D(uFrom, vUv + t).rgb + texture2D(uFrom, vUv - t).rgb + texture2D(uFrom, vUv + t * vec2(1, -1)).rgb + texture2D(uFrom, vUv + t * vec2(-1, 1)).rgb) * 2.0;
    gl_FragColor = vec4(c / 12.0 * 0.86, 1.0);
  }`;
// The light around the sun, pulled away from it. What is in front leaves its shade.
const RAYS = /* glsl */ `
  uniform vec2 uSun;
  uniform float uAspect;
  void main() {
    vec2 go = (uSun - vUv) / 18.0;
    vec2 at = vUv + go * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 18; i++) {
      vec2 away = (at - uSun) * vec2(uAspect, 1.0);
      sum += texture2D(uFrom, at).rgb * exp(-dot(away, away) * 26.0) * (1.0 - float(i) * 0.03);
      at += go;
    }
    gl_FragColor = vec4(sum / 7.0, 1.0);
  }`;
const LAST = /* glsl */ `
  uniform sampler2D uGlow, uRays;
  uniform vec2 uCentre;
  uniform float uAspect, uAmount, uRayAmount, uWave, uWaveAt, uEdge;
  void main() {
    vec2 at = vUv;
    // A wave that opens from the button, as when something falls into the water.
    if (uWave > 0.0) {
      vec2 d = (at - uCentre) * vec2(uAspect, 1.0);
      float w = length(d) - uWaveAt;
      vec2 out_ = normalize(d + 0.00001) / vec2(uAspect, 1.0);
      at -= out_ * (sin(w * 46.0) * 0.035 + sin(w * 21.0 + 1.0) * 0.02) * exp(-w * w * 26.0) * uWave;
    }
    vec3 c = texture2D(uFrom, at).rgb;
    vec3 light = min(texture2D(uGlow, at).rgb * uAmount + texture2D(uRays, at).rgb * uRayAmount, 1.0);
    c += light * (1.0 - c);
    // A bit darker towards the corners.
    vec2 m = vUv - 0.5;
    c *= 1.0 - uEdge * smoothstep(0.12, 0.62, dot(m, m) * 1.5);
    gl_FragColor = vec4(c, 1.0);
  }`;

export function createGlow(renderer, { glow }, sun) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const texel = () => ({ value: new THREE.Vector2() });
  const bright = step({ uTexel: texel(), uLimit: { value: glow.from } }, BRIGHT);
  const smaller = step({ uTexel: texel() }, SMALLER);
  const bigger = step({ uTexel: texel() }, BIGGER, THREE.AdditiveBlending);
  const rays = step({ uSun: texel(), uAspect: { value: 1 } }, RAYS);
  const last = step({ uGlow: { value: null }, uRays: { value: null }, uCentre: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 }, uAmount: { value: glow.amount }, uRayAmount: { value: glow.rays }, uWave: { value: 0 }, uWaveAt: { value: 0 }, uEdge: { value: EDGE } }, LAST);
  const small = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const levels = Array.from({ length: LEVELS }, small);
  const beams = small();
  // With the same colours as the screen, so three.js does not prepare every material twice. The format is
  // said here because it would choose a different one for the smooth edges, and then the copy fails.
  // On a sharp screen two samples for each edge look the same as four, and cost half.
  const picture = new THREE.WebGLRenderTarget(1, 1, { samples: renderer.getPixelRatio() > 1.1 ? 2 : 4, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8' });
  picture.isXRRenderTarget = true;
  const size = new THREE.Vector2();
  const place = new THREE.Vector3();

  function run(material, from, to) {
    material.uniforms.uFrom.value = from.texture;
    material.uniforms.uTexel?.value.set(1 / from.width, 1 / from.height);
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(quad, eye);
  }

  return {
    picture,
    /** The wave after pressing START: where it opens, how strong it is and how far it has gone. */
    wave(x, y, strength, distance) {
      const u = last.uniforms;
      u.uCentre.value.set(x, y);
      u.uWave.value = strength;
      u.uWaveAt.value = distance;
    },
    /** How much all of this shows, from 1 to 0, where the picture is left as it is. */
    strength(k) {
      last.uniforms.uAmount.value = glow.amount * k;
      last.uniforms.uEdge.value = EDGE * k;
    },
    /** Draws a scene. The light can be left as it was in the last picture, that looks the same and costs less. */
    render(scene, camera, spread = true) {
      renderer.getDrawingBufferSize(size);
      if (picture.width !== size.x || picture.height !== size.y) {
        picture.setSize(size.x, size.y);
        beams.setSize(size.x >> 2, size.y >> 2);
        levels.forEach((level, i) => level.setSize(Math.max(2, size.x >> (i + 2)), Math.max(2, size.y >> (i + 2))));
      }
      const aspect = size.x / size.y;
      renderer.setRenderTarget(picture);
      renderer.clear();
      renderer.render(scene, camera);
      const { autoClear } = renderer;
      renderer.autoClear = false;
      const u = last.uniforms;
      if (spread) {
        run(bright, picture, levels[0]);
        place.copy(sun).multiplyScalar(300).project(camera);
        const seen = place.z < 1 && Math.abs(place.x) < 1.5 && Math.abs(place.y) < 1.6;
        if (seen) {
          rays.uniforms.uSun.value.set(place.x * 0.5 + 0.5, place.y * 0.5 + 0.5);
          rays.uniforms.uAspect.value = aspect;
          run(rays, levels[0], beams);
        }
        u.uRayAmount.value = seen ? glow.rays : 0;
        for (let i = 1; i < LEVELS; i++) run(smaller, levels[i - 1], levels[i]);
        for (let i = LEVELS - 1; i > 0; i--) run(bigger, levels[i], levels[i - 1]);
      }
      u.uGlow.value = levels[0].texture;
      u.uRays.value = beams.texture;
      u.uAspect.value = aspect;
      run(last, picture, null);
      renderer.autoClear = autoClear;
    },
  };
}
