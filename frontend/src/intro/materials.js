import * as THREE from 'three';
import { JOINT, TO_WRIST } from './skeleton.js';

// What things are made of (ADR-0026). They are the physical materials of three.js, so they take the
// lights, the soft shadows and the reflections of light.js. On top of that: shadows in folds saved
// with the mesh, light that goes through thin parts, beard hairs and see-through plastic.

const KINDS = {
  skin: { roughness: 0.5 },
  hair: { roughness: 0.58, anisotropy: 0.6, specularIntensity: 0.6 },
  cloth: { roughness: 0.95, sheen: 1, sheenRoughness: 0.45 },
  matte: { roughness: 0.75 },
  satin: { roughness: 0.38 },
  gloss: { roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.06 },
  clear: { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 },
};
export const KIND = Object.fromEntries(Object.keys(KINDS).map((k) => [k, k]));

// Four numbers per point, saved with the mesh: how deep it is in a fold, how thin the part is (light
// goes through), how much beard it has, and how much outline it gets. Hair uses the last three for the
// place on the lock, across and along, and a number of its own. Without them they are 0, 0, 0 and 1.
const VERTEX_START = /* glsl */ `
  attribute vec4 extra;
  varying vec4 vExtra;
  varying vec3 vObject;
  varying vec3 vObjectNormal;
`;
const VERTEX_MAIN = /* glsl */ `
  vExtra = extra;
  vObject = position;
  vObjectNormal = normal;
`;

const FRAGMENT_START = /* glsl */ `
  varying vec4 vExtra;
  varying vec3 vObject;
  varying vec3 vObjectNormal;
  uniform vec3 uBeard;
  // The photo on his face, or what is printed on the cloth.
  #ifdef PHOTO
    uniform sampler2D uPhoto;
    uniform vec4 uPhotoXform;
    uniform vec3 uSkin;
  #endif

  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  /** Tilts the normal by a small height, like a bump map made on the spot. */
  vec3 bump(vec3 n, float height, float faceDirection) {
    vec3 dx = dFdx(-vViewPosition);
    vec3 dy = dFdy(-vViewPosition);
    vec3 r1 = cross(dy, n);
    vec3 r2 = cross(n, dx);
    float det = dot(dx, r1) * faceDirection;
    vec3 grad = sign(det) * (dFdx(height) * r1 + dFdy(height) * r2);
    return normalize(abs(det) * n - grad);
  }
`;

// The colour of the skin. Where there is little beard only a few hairs come out, so its edge is never
// a line. From far away the hairs turn into their mean colour.
const SKIN_COLOR = /* glsl */ `
  float beard = 0.0;
  vec3 plain = diffuseColor.rgb;
  {
    float strand = noise3(vObject * vec3(1500.0, 260.0, 1500.0));
    float clump = noise3(vObject * vec3(420.0, 110.0, 420.0));
    // The hairline is softer than the beard.
    float near = (1.0 - smoothstep(0.6, 1.8, length(fwidth(vObject)) * 1000.0)) * (1.0 - 0.7 * smoothstep(0.045, 0.06, vObject.y));
    float some = smoothstep(0.0, 0.34, vExtra.z * 1.42 - strand * 0.85 - clump * 0.25 + 0.04);
    beard = mix(smoothstep(0.05, 0.85, vExtra.z), some, near);
    // The short hair at the back is as dark and as thick as the long one.
    float ahead = smoothstep(-0.03, 0.02, vObject.z);
    diffuseColor.rgb = mix(diffuseColor.rgb, uBeard * (0.7 + strand * 0.6) * mix(0.55, 1.0, ahead), beard * mix(1.0, 0.93, ahead));
  }
  #ifdef PHOTO
  {
    // The photo, projected from the front and faded before the sides, so it does not stretch. It only
    // says how each point differs from plain skin.
    vec2 at = vObject.xy;
    // He was serious in the photo: the corners of the mouth and the eyebrows go up a little.
    float side = abs(at.x);
    at.y -= 0.0058 * smoothstep(0.006, 0.027, side) * (1.0 - smoothstep(0.033, 0.054, side)) * exp(-pow((at.y + 0.057) / 0.02, 2.0));
    at.y -= 0.0026 * exp(-pow((at.y - 0.028) / 0.012, 2.0));
    vec4 photo = texture2D(uPhoto, uPhotoXform.xy + at * uPhotoXform.zw);
    float middle = smoothstep(0.045, 0.06, vObject.z) * (1.0 - smoothstep(0.045, 0.06, abs(vObject.x)));
    float front = max(smoothstep(0.32, 0.72, normalize(vObjectNormal).z), middle) * photo.a;
    // It brings its own lips and beard. Its dark hairs do not shine either.
    vec3 detail = photo.rgb * 1.4;
    float dark = 1.0 - smoothstep(0.12, 0.62, dot(detail, vec3(0.3333)));
    // One side of his beard was in full light and looks empty: there, half of the painted one stays.
    front *= 1.0 - 0.55 * smoothstep(0.3, 0.8, vExtra.z) * (1.0 - dark);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(plain, uSkin, middle) * detail * (1.0 - dark * 0.3), front);
    beard = mix(beard, dark, front);
  }
  #endif
`;
const SKIN_ROUGHNESS = /* glsl */ `
  roughnessFactor = mix(roughnessFactor + (noise3(vObject * 900.0) - 0.5) * 0.12, 0.8, beard);
`;
const SKIN_NORMAL = /* glsl */ `
  normal = bump(normal, noise3(vObject * vec3(1500.0, 260.0, 1500.0)) * 0.0006 * beard, faceDirection);
`;

// Something printed on the cloth, like the logo of the hoodie.
const CLOTH_COLOR = /* glsl */ `
  #ifdef PHOTO
  {
    vec2 at = uPhotoXform.xy + vObject.xy * uPhotoXform.zw;
    vec4 print = texture2D(uPhoto, at);
    vec2 box = step(vec2(0.0), at) * step(at, vec2(1.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, uSkin, print.a * box.x * box.y * step(0.0, vObject.z));
  }
  #endif
`;
// Knitted cloth: a fine weave that shows up close and fades before it turns into noise. The hem and the
// cuffs have ribs: those run around the waist and around each forearm.
const [E, W] = [JOINT.elbow, TO_WRIST].map((v) => `vec3(${v.toArray().map((n) => n.toFixed(4))})`);
const CLOTH_NORMAL = /* glsl */ `
  {
    vec3 q = vObject * 1300.0;
    float near = 1.0 - smoothstep(0.4, 1.4, length(fwidth(q)));
    float knit = (sin(q.x) * sin(q.y) + sin(q.z) * sin(q.y + 1.5)) * 0.00014 * near;
    if (vExtra.z > 0.01) {
      vec3 arm = vec3(abs(vObject.x), vObject.yz) - ${E};
      vec3 across = normalize(cross(${W}, vec3(0.0, 1.0, 0.0)));
      float turn = abs(vObject.x) > 0.2 ? atan(dot(arm, across), dot(arm, cross(across, ${W}))) * 24.0 : atan(vObject.x, vObject.z * 1.34) * 84.0;
      knit += cos(turn) * 0.0007 * vExtra.z * (1.0 - smoothstep(0.0012, 0.0035, length(fwidth(vObject))));
    }
    normal = bump(normal, knit, faceDirection);
  }
`;

// Fine hairs along each lock. They fade from far away, before they turn into noise.
const HAIR_COLOR = /* glsl */ `
  float fine;
  {
    vec2 q = vec2(vExtra.y * 11.0 + vExtra.w * 60.0, vExtra.z * 1.6 + vExtra.w * 9.0);
    float near = 1.0 - smoothstep(0.35, 1.1, fwidth(vExtra.y) * 11.0);
    fine = (noise3(vec3(q, vExtra.w * 20.0)) - 0.5) * near;
    diffuseColor.rgb *= 1.0 + fine * 1.1;
  }
`;
const HAIR_NORMAL = /* glsl */ `
  #ifdef USE_TANGENT
    normal = normalize(normal + tbn[0] * fine * 0.9);
  #endif
`;

const SHADE = /* glsl */ `
  {
    float open = 1.0 - vExtra.x;
    vec3 soft = computeMultiBounceOcclusion(open, material.diffuseContribution);
    reflectedLight.indirectDiffuse *= soft;
    reflectedLight.directDiffuse *= mix(vec3(1.0), soft, 0.35);
    float seen = computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), open, material.roughness);
    reflectedLight.indirectSpecular *= seen;
    #ifdef SKIN
      reflectedLight.indirectSpecular *= 1.0 - beard * 0.8;
      reflectedLight.directSpecular *= 1.0 - beard * 0.75;
    #endif
    #ifdef HAIR
      // Thin locks would catch the window like pieces of metal.
      reflectedLight.indirectSpecular *= 0.28;
      reflectedLight.directSpecular *= 0.5;
    #endif
    #ifdef USE_SHEEN
      sheenSpecularIndirect *= open;
    #endif
    #ifdef USE_CLEARCOAT
      clearcoatSpecularIndirect *= seen;
    #endif
    #if defined(SKIN) && NUM_DIR_LIGHTS > 0
      // Skin lets some light in: a warm band where the light ends, and glowing ears against the window.
      vec3 sunDir = directionalLights[0].direction;
      float nl = dot(geometryNormal, sunDir);
      float band = smoothstep(-0.5, 0.05, nl) * (1.0 - smoothstep(0.05, 0.6, nl)) * open;
      float through = pow(saturate(dot(-geometryViewDir, normalize(sunDir + geometryNormal * 0.3))), 2.5) * vExtra.y;
      reflectedLight.directDiffuse += (vec3(1.0, 0.3, 0.17) * band * 0.22 + vec3(1.0, 0.27, 0.13) * through * 0.8)
        * directionalLights[0].color * material.diffuseContribution * RECIPROCAL_PI * (1.0 - beard);
    #endif
  }
`;

// See-through plastic: clear in the middle, with full colour and shine on the edges.
const CLEAR_ALPHA = /* glsl */ `
  float edge = pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.2);
  outgoingLight += diffuseColor.rgb * edge * uGlow;
  diffuseColor.a = saturate(mix(diffuseColor.a, 0.96, edge) + max3(clearcoatSpecularDirect + clearcoatSpecularIndirect) * 0.6);
`;

/** Makes a material. color, map, side, opacity and photo are optional; the rest goes to three.js as it is. */
export function material(kind, { photo = null, beard = 0x1b1412, glow = 0.25, ...options } = {}) {
  const clear = kind === 'clear';
  const m = new THREE.MeshPhysicalMaterial({
    ...KINDS[kind],
    ...(clear ? { transparent: true, opacity: 0.4, depthWrite: false } : {}),
    ...options,
  });
  const defines = { [kind.toUpperCase()]: 1, ...(photo ? { PHOTO: 1 } : {}) };
  Object.assign(m.defines, defines);
  const uniforms = {
    uBeard: { value: new THREE.Color(beard) },
    uGlow: { value: glow },
    uPhoto: { value: photo?.texture ?? null },
    uPhotoXform: { value: photo?.xform ?? new THREE.Vector4() },
    uSkin: { value: new THREE.Color(photo?.skin ?? 0xffffff) },
  };
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const after = (source, chunk, extra) => source.replace(`#include <${chunk}>`, `#include <${chunk}>\n${extra}`);
    shader.vertexShader = after(after(shader.vertexShader, 'common', VERTEX_START), 'begin_vertex', VERTEX_MAIN);
    let f = after(shader.fragmentShader, 'normal_pars_fragment', `${FRAGMENT_START}${clear ? 'uniform float uGlow;' : ''}`);
    if (kind === 'skin') {
      f = after(f, 'color_fragment', SKIN_COLOR);
      f = after(f, 'roughnessmap_fragment', SKIN_ROUGHNESS);
      f = after(f, 'normal_fragment_maps', SKIN_NORMAL);
    }
    if (kind === 'skin') f = after(f, 'lights_physical_fragment', '#ifdef USE_CLEARCOAT\n material.clearcoat *= 1.0 - beard;\n#endif');
    if (kind === 'hair') {
      f = after(f, 'color_fragment', HAIR_COLOR);
      f = after(f, 'normal_fragment_maps', HAIR_NORMAL);
    }
    if (kind === 'cloth') f = after(after(f, 'color_fragment', CLOTH_COLOR), 'normal_fragment_maps', CLOTH_NORMAL);
    f = after(f, 'aomap_fragment', SHADE);
    if (clear) f = f.replace('#include <opaque_fragment>', `${CLEAR_ALPHA}\n#include <opaque_fragment>`);
    shader.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `${kind}${photo ? '-photo' : ''}`;
  return m;
}

/** A mesh of one of the kinds, that casts and takes shadows. */
export function solid(geometry, kind, options = {}) {
  const mesh = new THREE.Mesh(geometry, material(kind, { vertexColors: !!geometry.attributes.color, ...options }));
  mesh.castShadow = kind !== 'clear';
  mesh.receiveShadow = kind !== 'clear';
  return mesh;
}

// --- Outline ------------------------------------------------------------------

const lines = new Map();
// In thousandths of the distance, so it looks the same near and far.
const THICK = 1.1;
/** One line material per colour. */
function lineMaterial(color) {
  if (!lines.has(color)) {
    lines.set(color, new THREE.ShaderMaterial({
      side: THREE.BackSide,
      // A bit behind the surface, so it does not come through where the cloth folds.
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 4,
      uniforms: { uColor: { value: new THREE.Color(color) }, uThick: { value: THICK / 1000 } },
      vertexShader: /* glsl */ `
        uniform float uThick;
        attribute vec4 extra;
        #include <skinning_pars_vertex>
        void main() {
          vec3 objectNormal = normal;
          vec3 transformed = position;
          #include <skinbase_vertex>
          #include <skinnormal_vertex>
          #include <skinning_vertex>
          vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
          mv.xyz += normalize(normalMatrix * objectNormal) * uThick * extra.w * -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        void main() {
          gl_FragColor = vec4(uColor, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
  }
  return lines.get(color);
}

/** A thin line around each mesh that has a line colour, in the dark tone of the thing itself. */
export function addOutlines(root) {
  const meshes = [];
  root.traverse((o) => o.isMesh && o.userData.line !== undefined && meshes.push(o));
  for (const mesh of meshes) {
    const ink = lineMaterial(mesh.userData.line);
    const line = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(mesh.geometry, ink).copy(mesh, false) : new THREE.Mesh(mesh.geometry, ink);
    if (mesh.isSkinnedMesh) {
      line.material = ink;
      line.castShadow = false;
      line.position.set(0, 0, 0);
      line.quaternion.identity();
      line.scale.set(1, 1, 1);
    }
    line.userData.isOutline = true;
    line.raycast = () => {};
    mesh.add(line);
  }
}
