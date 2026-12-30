import * as THREE from 'three';
import { PLACES } from '../theme.js';
import { createBubbles, createPuffs, createSparks } from './air.js';
import { createCity } from './city.js';
import { createLake } from './lake.js';
import { createDaisies, createGrass, createGround, createTrees } from './land.js';
import { createNoise } from './noise.js';
import { createRibbons, createSky, reflectionsOf } from './sky.js';

/** Where the sun or the moon is, as a direction. */
export function sunOf({ sun }) {
  const [side, up] = [sun.side, sun.up].map(THREE.MathUtils.degToRad);
  return new THREE.Vector3(Math.sin(side) * Math.cos(up), Math.sin(up), Math.cos(side) * Math.cos(up));
}

/** The island and everything around it (ADR-0027). light is the version for phones. */
export function createWorld(renderer, period, light) {
  const place = PLACES[period];
  const direction = sunOf(place);
  const time = { value: 0 };
  const noise = createNoise();
  const sky = createSky(place, direction, time);
  const grass = createGrass(place, direction, time, light);
  const city = createCity(place, direction);
  const sparks = createSparks(place, time, light);
  const puffs = createPuffs(place, light);
  const group = new THREE.Group();
  group.add(sky, createRibbons(place, time), createGround(place, noise, time, light), grass, createDaisies(light ? 90 : 260), createTrees(place, noise, light), createLake(place, direction, noise, time), city.group, createBubbles(direction, time, light), sparks, puffs.mesh);
  return {
    place,
    group,
    direction,
    puffs,
    reflections: reflectionsOf(sky, renderer, new THREE.Color(place.grass.light).multiplyScalar(0.8)),
    /** Thins out the grass on computers that cannot keep up. */
    simplify() { grass.geometry.instanceCount = Math.round(grass.geometry.instanceCount * 0.5); },
    fit: sparks.userData.fit,
    update(now) {
      time.value = now;
      city.update(now);
    },
  };
}
