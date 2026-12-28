import * as THREE from 'three';
import { LIGHTS } from './theme.js';
import { SCREEN } from './monitor.js';
import { SHARED } from './materials.js';

// The light of the room (ADR-0026). The sun or the moon comes in through the window and makes the soft
// shadows. A painted sky around the scene fills the rest and shows on everything that shines. The
// monitor and the light strip take over at night.

// Where the window is, seen from the desk.
const FROM_WINDOW = new THREE.Vector3(-0.5, 0.62, 0.6);

/** A sky, a horizon with a sharp edge, the window and a big soft lamp behind the camera. */
function environment(renderer, look) {
  const c = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(5, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uTop: { value: c(...look.sky.top) },
        uLow: { value: c(...look.sky.low) },
        uGround: { value: c(...look.sky.ground) },
        uWindow: { value: c(...look.sky.window) },
        uLamp: { value: c(...look.sky.lamp) },
      },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uLow, uGround, uWindow, uLamp;
        varying vec3 vDir;
        /** 1 inside a rectangle that faces the direction w, with panes if asked. */
        float pane(vec3 d, vec3 w, vec2 size, float bars) {
          vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), w));
          vec3 y = cross(w, x);
          float z = dot(d, w);
          if (z <= 0.0) return 0.0;
          vec2 p = vec2(dot(d, x), dot(d, y)) / z / size;
          vec2 a = smoothstep(vec2(1.0), vec2(0.94), abs(p));
          float open = a.x * a.y;
          vec2 b = smoothstep(vec2(0.03), vec2(0.07), abs(p));
          return open * mix(1.0, b.x * b.y, bars);
        }
        void main() {
          vec3 d = normalize(vDir);
          vec3 c = mix(uLow, uTop, smoothstep(0.0, 0.9, d.y));
          c = mix(uGround, c, smoothstep(-0.03, 0.03, d.y - 0.04));
          c += uWindow * pane(d, normalize(vec3(-0.55, 0.42, 0.72)), vec2(0.42, 0.36), 1.0);
          c += uLamp * pane(d, normalize(vec3(0.62, 0.62, -0.62)), vec2(0.75, 0.5), 0.0);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  const scene = new THREE.Scene();
  scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const { texture } = pmrem.fromScene(scene, 0, 0.1, 20);
  pmrem.dispose();
  sky.geometry.dispose();
  sky.material.dispose();
  return texture;
}

export function createLight(renderer, scene, period, light) {
  const look = LIGHTS[period];
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = look.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // On phones the shadows are worked out once, for what stays still.
  renderer.shadowMap.autoUpdate = !light;
  renderer.shadowMap.needsUpdate = true;
  scene.environment = environment(renderer, look);
  scene.environmentIntensity = look.sky.amount;

  // The one with shadows. Its box covers the desk, him and the chair.
  const sun = new THREE.DirectionalLight(look.sun.color, look.sun.amount);
  const centre = new THREE.Vector3(0, 0.35, 0.25);
  sun.position.copy(FROM_WINDOW).setY(look.sun.height).normalize().multiplyScalar(2.6).add(centre);
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(light ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -1.05, right: 1.05, top: 1.05, bottom: -1.05, near: 0.5, far: 5 });
  sun.shadow.radius = look.sun.soft;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;

  // Light bounced by the rest of the room, so his face is never dark.
  const fill = new THREE.DirectionalLight(look.fill.color, look.fill.amount);
  fill.position.set(0.95, 0.75, -0.8);

  // The monitor lights his face and his hands.
  const screen = new THREE.PointLight(look.screen.color, look.screen.amount, 1.6, 2);
  screen.position.copy(SCREEN.center).add(new THREE.Vector3(0, 0, -0.16));

  SHARED.uRimFrom.value.copy(FROM_WINDOW).normalize();
  SHARED.uRimColor.value.set(look.rim.color).multiplyScalar(look.rim.amount);
  SHARED.uRimScreen.value.copy(SCREEN.center);
  SHARED.uRimScreenColor.value.set(look.screen.color).multiplyScalar(look.rim.screen);

  scene.add(sun, sun.target, fill, screen);
  if (look.lamp) {
    const lamp = new THREE.PointLight(look.lamp.color, look.lamp.amount, 1.3, 2);
    lamp.position.set(0.62, 0.92, -0.42);
    scene.add(lamp);
  }
  return { sun, fill, screen, look };
}
