import * as THREE from 'three';

// Comic look with volume. Every material shares "style", so the same scene can
// be drawn with each filter:
// 0 halftone dots in the shadows, 1 painted with brush strokes, 2 ink hatching.
export const style = { value: 0 };
export const KIND = { skin: 0, hair: 1, beard: 2, cloth: 3, plain: 4, shiny: 5 };

const vertexShader = /* glsl */ `
  #ifdef HAS_COLOR
    attribute vec3 color;
  #endif
  #ifdef HAS_AO
    attribute float ao;
  #endif
  uniform vec3 uColor;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vObject;
  varying vec3 vColor;
  varying float vAo;
  varying vec2 vUv;
  varying vec3 vObjectNormal;
  void main() {
    vObjectNormal = normal;
    #ifdef HAS_COLOR
      vColor = color * uColor;
    #else
      vColor = uColor;
    #endif
    #ifdef HAS_AO
      vAo = ao;
    #else
      vAo = 1.0;
    #endif
    vUv = uv;
    vObject = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = mv.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uStyle;
  uniform float uKind;
  uniform float uOpacity;
  uniform sampler2D uMap;
  uniform float uUseMap;
  uniform vec3 uColor;
  uniform sampler2D uPhoto;
  uniform vec4 uPhotoXform;
  varying vec3 vObjectNormal;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vObject;
  varying vec3 vColor;
  varying float vAo;
  varying vec2 vUv;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }

  void main() {
    vec3 base = vColor;
    if (uUseMap > 0.5) base *= texture2D(uMap, vUv).rgb;
    float photoW = 0.0;
    #ifdef HAS_PHOTO
      // The photo, projected from the front onto the face, faded before the sides
      // so it does not stretch.
      vec2 puv = uPhotoXform.xy + vObject.xy * uPhotoXform.zw;
      vec4 photo = texture2D(uPhoto, puv);
      float inside = step(0.0, puv.x) * step(puv.x, 1.0) * step(0.0, puv.y) * step(puv.y, 1.0);
      float front = smoothstep(0.4, 0.75, normalize(vObjectNormal).z);
      photoW = photo.a * front * inside;
      base = mix(base, photo.rgb, photoW);
    #endif
    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(-vView);
    // Main light from the upper right, in camera space, so every view is lit the same.
    vec3 L = normalize(vec3(0.55, 0.7, 0.6));
    float t = (dot(N, L) * 0.5 + 0.5) * mix(0.55, 1.0, vAo);
    // The photo already has its own light: keep the painted shadows off it.
    t = mix(t, max(t, 0.72), photoW * 0.8);

    // Texture of each material: pores, hair strands, beard stubble, knitted cloth.
    float grain = 0.0;
    if (uKind < 0.5) grain = (noise(vObject * 500.0) - 0.5) * 0.08;
    else if (uKind < 1.5) grain = (noise(vObject * vec3(700.0, 90.0, 700.0)) - 0.5) * 0.18;
    else if (uKind < 2.5) grain = (noise(vObject * 1300.0) - 0.5) * 0.6;
    else if (uKind < 3.5) grain = (sin(vObject.x * 1400.0) * sin(vObject.y * 1100.0)) * 0.035 + (noise(vObject * 80.0) - 0.5) * 0.14;
    else grain = (noise(vObject * 160.0) - 0.5) * 0.06;

    vec3 shadowTint = vec3(0.62, 0.6, 0.95);
    vec2 px = gl_FragCoord.xy;
    vec3 c;
    float lightBand;
    if (uStyle < 0.5) {
      // Flat bands and a halftone dot pattern in the shadows.
      lightBand = smoothstep(0.6, 0.62, t);
      float mid = smoothstep(0.38, 0.4, t);
      c = base * mix(mix(0.55 * shadowTint, vec3(0.8), mid), vec3(1.06), lightBand);
      vec2 r = mat2(0.707, -0.707, 0.707, 0.707) * px / 6.0;
      float dots = step(length(fract(r) - 0.5), (1.0 - t / 0.62) * 0.7);
      c = mix(c, c * 0.45 + vec3(0.02, 0.0, 0.05), dots * (1.0 - lightBand));
      c *= 1.0 + grain;
    } else if (uStyle < 1.5) {
      // Painted: band edges broken by brush strokes, warm lights and cool shadows.
      float brush = noise(vObject * vec3(60.0, 190.0, 60.0));
      float stroke = noise(vObject * vec3(25.0, 120.0, 25.0) + brush * 2.0);
      float tt = t + (brush - 0.5) * 0.32 + (stroke - 0.5) * 0.18 + grain * 0.4;
      lightBand = smoothstep(0.52, 0.66, tt);
      float mid = smoothstep(0.3, 0.44, tt);
      vec3 shadow = base * 0.62 * vec3(0.7, 0.62, 1.05);
      vec3 midTone = base * 0.86;
      vec3 light = base * vec3(1.16, 1.06, 0.9);
      c = mix(mix(shadow, midTone, mid), light, lightBand);
      c *= 1.0 + grain * 0.7 + (stroke - 0.5) * 0.12;
    } else {
      // Ink: crossed lines drawn over the darker areas.
      lightBand = smoothstep(0.6, 0.62, t);
      float mid = smoothstep(0.38, 0.4, t);
      c = base * mix(mix(0.62 * shadowTint, vec3(0.84), mid), vec3(1.06), lightBand) * (1.0 + grain);
      float l1 = step(0.72, fract((px.x + px.y) / 5.0));
      float l2 = step(0.72, fract((px.x - px.y) / 5.0));
      c *= 1.0 - 0.4 * l1 * (1.0 - lightBand) - 0.4 * l2 * (1.0 - mid);
    }

    // Shine on hair, glasses and plastic.
    if (uKind > 4.5) {
      float spec = pow(max(dot(N, normalize(L + V)), 0.0), 60.0);
      c += step(0.5, spec) * 0.5;
    } else if (uKind > 0.5 && uKind < 1.5) {
      // Hair: a soft sheen broken along the strands, not hard spots.
      float spec = pow(max(dot(N, normalize(L + V)), 0.0), 10.0);
      float strand = noise(vObject * vec3(900.0, 60.0, 900.0));
      c += smoothstep(0.25, 0.9, spec) * strand * 0.05 * vec3(0.8, 0.9, 1.0);
    }
    // Blue light of the screen on the edges.
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    c += rim * (abs(uKind - 1.0) < 0.5 ? 0.07 : 0.22) * vec3(0.45, 0.75, 1.0);
    // Paper grain over everything.
    c *= 0.96 + 0.08 * hash(vec3(floor(px), 1.0));

    // See-through plastic is brighter on its edges, like a real shell.
    if (uOpacity < 1.0) c += rim * 0.35;
    gl_FragColor = vec4(c, mix(uOpacity, 1.0, rim * 0.6));
    #include <colorspace_fragment>
  }
`;

export function ink(kind, { color = 0xffffff, map = null, side = THREE.FrontSide, geometry, photo, opacity = 1 } = {}) {
  const defines = {};
  if (photo) defines.HAS_PHOTO = 1;
  if (geometry?.attributes.color) defines.HAS_COLOR = 1;
  if (geometry?.attributes.ao) defines.HAS_AO = 1;
  return new THREE.ShaderMaterial({
    defines,
    side,
    transparent: opacity < 1,
    depthWrite: opacity >= 1,
    uniforms: {
      uStyle: style,
      uKind: { value: kind },
      uOpacity: { value: opacity },
      uColor: { value: new THREE.Color(color) },
      uMap: { value: map },
      uUseMap: { value: map ? 1 : 0 },
      uPhoto: { value: photo?.texture ?? null },
      uPhotoXform: { value: photo?.xform ?? new THREE.Vector4() },
    },
    vertexShader,
    fragmentShader,
  });
}

/** A mesh with the comic material made for its own geometry. */
export function inkMesh(geometry, kind, options = {}) {
  return new THREE.Mesh(geometry, ink(kind, { ...options, geometry }));
}

const outlineMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { uThick: { value: 0.0028 } },
  vertexShader: /* glsl */ `
    uniform float uThick;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vec3 n = normalize(normalMatrix * normal);
      mv.xyz += n * uThick * -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: 'void main() { gl_FragColor = vec4(0.05, 0.035, 0.06, 1.0); }',
});

/** Black edge around every mesh, drawn by a slightly bigger copy turned inside out. */
export function addOutlines(root, smoothNormals) {
  const meshes = [];
  root.traverse((o) => o.isMesh && !o.userData.noOutline && !o.userData.isOutline && meshes.push(o));
  for (const mesh of meshes) {
    const outline = new THREE.Mesh(smoothNormals(mesh.geometry), outlineMaterial);
    outline.userData.isOutline = true;
    mesh.add(outline);
  }
}
