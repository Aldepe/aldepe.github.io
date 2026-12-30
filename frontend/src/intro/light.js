import * as THREE from 'three';
import { PLACES } from './theme.js';
import { SCREEN } from './monitor.js';
import { SHARED } from './materials.js';

/**
 * The light of the island. The sun or the moon makes soft shadows, and what shines reflects the sky around
 * (world/sky.js). The monitor lights him too, and at night a warm lamp keeps the colour of his face.
 */
export function createLight(renderer, scene, period, { direction, reflections }, light) {
  const place = PLACES[period];
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = place.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // The scene says when. On phones they are worked out once, for what stays still.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  scene.environment = reflections;
  scene.environmentIntensity = place.reflections;
  scene.fog = new THREE.FogExp2(place.sky.haze, place.sky.thick);

  // The one with shadows. Its box covers the desk, him, the chair and the grass where their shadows fall.
  const sun = new THREE.DirectionalLight(place.sun.color, place.sun.amount);
  sun.target.position.set(0, 0.35, 0.25);
  sun.position.copy(direction).multiplyScalar(4).add(sun.target.position);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(light ? 512 : 1536);
  Object.assign(sun.shadow.camera, { left: -1.9, right: 1.9, top: 1.5, bottom: -2.2, near: 0.5, far: 9 });
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;

  // Light from the rest of the sky, behind the camera, so his face is never dark.
  const fill = new THREE.DirectionalLight(place.fill.color, place.fill.amount);
  fill.position.set(1.1, 0.7, -1.2);

  // The monitor lights his face and his hands.
  const screen = new THREE.PointLight(place.screen.color, place.screen.amount, 1.6, 2);
  screen.position.copy(SCREEN.center).add(new THREE.Vector3(0, 0, -0.16));

  SHARED.uRimFrom.value.copy(direction);
  SHARED.uRimColor.value.set(place.rim.color).multiplyScalar(place.rim.amount);
  SHARED.uRimScreen.value.copy(SCREEN.center);
  SHARED.uRimScreenColor.value.set(place.screen.color).multiplyScalar(place.rim.screen);

  scene.add(sun, sun.target, fill, screen);
  if (place.lamp) {
    const lamp = new THREE.PointLight(place.lamp.color, place.lamp.amount, 1.8, 2);
    lamp.position.set(0.28, 0.92, -0.75);
    scene.add(lamp);
  }
}
