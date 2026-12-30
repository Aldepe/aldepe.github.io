import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAKE, chance, heightAt } from './shape.js';

// A white city of round towers on the other side of the lake, and windmills on the hills.

const TOWERS = 26;

/** Three kinds of tower: a pill, one that gets thinner and one with a curved roof. */
function tower(i, w, h) {
  if (i % 3 === 0) return new THREE.CapsuleGeometry(w, h, 5, 14).translate(0, h / 2, 0);
  if (i % 3 === 1) {
    const outline = Array.from({ length: 13 }, (_, k) => {
      const t = k / 12;
      return new THREE.Vector2(w * (1.15 - 0.55 * t ** 1.4) * Math.sqrt(Math.max(0, 1 - t ** 9)), t * h * 1.15);
    });
    return new THREE.LatheGeometry(outline, 16);
  }
  const wall = new THREE.Shape();
  wall.moveTo(-w, 0);
  wall.lineTo(w, 0);
  wall.lineTo(w, h * 0.72);
  wall.quadraticCurveTo(w * 0.8, h * 1.1, -w, h * 1.18);
  return new THREE.ExtrudeGeometry(wall, { depth: w * 1.3, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2, curveSegments: 8 }).rotateY(chance(i, 45) * 3);
}

function towers() {
  const list = Array.from({ length: TOWERS }, (_, i) => {
    const angle = THREE.MathUtils.degToRad(-62 + i * 1.15 + chance(i, 41) * 1.1);
    const far = 88 + chance(i, 42) * 20;
    const h = 7 + 19 * chance(i, 43) ** 1.5 * (1 - Math.abs(i - 12) / 17);
    const [x, z] = [Math.sin(angle) * far, Math.cos(angle) * far];
    // Its foot goes under the ground, so no edge shows.
    const g = tower(i, 1.1 + chance(i, 44) * 1.2, h).translate(x, Math.max(LAKE - 1, heightAt(x, z)) - 3.2, z);
    g.deleteAttribute('uv');
    return g.index ? g.toNonIndexed() : g;
  });
  return mergeGeometries(list);
}

/** Glass from far away: the sun on one side, the sky on the edges and, when it gets dark, lit windows. */
function glass({ city, sky, sun, fill }, direction) {
  const color = (hex, k = 1) => ({ value: new THREE.Color(hex).multiplyScalar(k) });
  return new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uSun: { value: direction }, uLight: color(sun.color, sun.amount * 0.2), uFill: { value: new THREE.Color(sky.low).lerp(new THREE.Color(sky.middle), 0.3).multiplyScalar(0.3 + fill.amount * 0.32) }, uGlass: color(city.glass), uSky: color(sky.low), uHaze: color(sky.haze), uThick: { value: sky.thick }, uLights: { value: city.lights } },
    vertexShader: 'varying vec3 vAt, vNormal; void main() { vAt = position; vNormal = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 vAt, vNormal;
      uniform vec3 uSun, uLight, uFill, uGlass, uSky, uHaze;
      uniform float uThick, uLights;
      float chance(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
      void main() {
        vec3 n = normalize(vNormal), v = cameraPosition - vAt;
        float far = length(v);
        v /= far;
        float storey = smoothstep(0.32, 0.4, fract(vAt.y * 0.85));
        vec3 c = uGlass * mix(vec3(1.0), vec3(0.42, 0.78, 0.94), storey * 0.5);
        c *= uFill + uLight * max(dot(n, uSun) * 0.7 + 0.3, 0.0);
        c = mix(c, uSky, 0.12 + 0.6 * pow(1.0 - max(dot(n, v), 0.0), 3.0));
        c += uLight * pow(max(dot(reflect(-v, n), uSun), 0.0), 60.0) * 2.0;
        vec2 room = vec2(vAt.x * 2.6 + vAt.z * 3.1, vAt.y * 1.7);
        c += vec3(1.0, 0.8, 0.42) * step(1.0 - 0.38 * uLights, chance(floor(room))) * smoothstep(0.3, 0.42, fract(room.y)) * smoothstep(0.16, 0.28, fract(room.x)) * 1.7;
        c = mix(uHaze, c, exp(-pow(far * uThick, 2.0)));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Angle, distance and size of each windmill.
const MILLS = [[34, 78, 1.1], [46, 92, 1.3], [24, 104, 1.45], [2, 112, 1.35], [57, 70, 0.95]];

function windmills() {
  const white = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const pole = new THREE.CylinderGeometry(0.13, 0.32, 11, 10).translate(0, 5.5, 0);
  const blade = new THREE.CapsuleGeometry(0.16, 5.2, 3, 8).scale(1, 1, 0.3).translate(0, 2.9, 0);
  const blades = mergeGeometries([...[0, 1, 2].map((k) => blade.clone().rotateZ((k / 3) * Math.PI * 2)), new THREE.SphereGeometry(0.4, 10, 8)].map((g) => g.toNonIndexed()));
  return MILLS.map(([degrees, far, size]) => {
    const angle = THREE.MathUtils.degToRad(degrees);
    const [x, z] = [Math.sin(angle) * far, Math.cos(angle) * far];
    const mill = new THREE.Group();
    const wheel = new THREE.Mesh(blades, white);
    wheel.position.set(0, 11, -0.6);
    mill.add(new THREE.Mesh(pole, white), wheel);
    mill.position.set(x, heightAt(x, z) - 0.3, z);
    mill.rotation.y = angle * 0.4 + Math.PI;
    mill.scale.setScalar(size);
    return { mill, wheel };
  });
}

export function createCity(place, direction) {
  const group = new THREE.Group();
  const buildings = new THREE.Mesh(towers(), glass(place, direction));
  buildings.renderOrder = 1;
  const mills = windmills();
  group.add(buildings, ...mills.map(({ mill }) => mill));
  return {
    group,
    update(time) {
      mills.forEach(({ wheel }, i) => { wheel.rotation.z = time * (0.8 + i * 0.07) + i; });
    },
  };
}
