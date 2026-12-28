import * as THREE from 'three';

// The glossy desk reflects what stands on it. The things on the desk are drawn once more, upside down
// and small, and the desk shows that picture blurred, weaker the higher the thing is.

/** Things that show in the desk also live in this layer. */
export const MIRRORED = 1;

const PARS = /* glsl */ `
  varying vec4 vMirror;
  uniform sampler2D uMirror;
  uniform sampler2D uMirrorDepth;
  uniform mat4 uMirrorBack;
  uniform float uMirrorOn;
`;
const BLEND = /* glsl */ `
  if (uMirrorOn > 0.0) {
    vec2 at = vMirror.xy / vMirror.w;
    // How high the reflected thing is over the desk, read from its depth.
    vec4 p = uMirrorBack * vec4(vec3(at, texture2D(uMirrorDepth, at).r) * 2.0 - 1.0, 1.0);
    float high = clamp(p.y / p.w - DESK, 0.0, 1.0);
    float blur = 0.002 + min(high, 0.3) * 0.085;
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
    vec4 seen = vec4(0.0);
    for (int i = 0; i < 6; i++) {
      float a = float(i) * 2.399963 + turn;
      seen += textureLod(uMirror, at + vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 6.0) * blur, blur * 130.0);
    }
    seen /= 6.0;
    float facing = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 1.5);
    float amount = seen.a * exp(-high * 3.4) * mix(0.3, 0.78, facing) * uMirrorOn;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, seen.rgb / max(seen.a, 0.001), amount);
  }
`;

export function createMirror(height, amount = 1) {
  const target = new THREE.WebGLRenderTarget(4, 4, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  // Painted with the final colours, like the canvas. Otherwise three.js makes every material twice, and
  // the page takes much longer to start.
  target.isXRRenderTarget = true;
  target.depthTexture = new THREE.DepthTexture(4, 4);
  const camera = new THREE.PerspectiveCamera();
  camera.layers.set(MIRRORED);
  const uniforms = {
    uMirror: { value: target.texture },
    uMirrorDepth: { value: target.depthTexture },
    uMirrorMatrix: { value: new THREE.Matrix4() },
    uMirrorBack: { value: new THREE.Matrix4() },
    uMirrorOn: { value: amount },
  };
  const flip = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, height * 2, 0);
  const half = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const plane = new THREE.Plane();
  const clip = new THREE.Vector4();
  const q = new THREE.Vector4();

  return {
    /** Makes a material show the reflection. */
    apply(material) {
      const before = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        before?.(shader, renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec4 vMirror;\nuniform mat4 uMirrorMatrix;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvMirror = uMirrorMatrix * modelMatrix * vec4(transformed, 1.0);');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#define DESK ${height.toFixed(4)}\n#include <common>\n${PARS}`)
          .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>\n${BLEND}`);
      };
      const key = material.customProgramCacheKey();
      material.customProgramCacheKey = () => `${key}-mirror`;
    },
    resize(w, h) {
      target.setSize(Math.max(4, Math.round(w)), Math.max(4, Math.round(h)));
    },
    /** Draws the things on the desk as the desk sees them. */
    render(renderer, scene, eye) {
      eye.updateMatrixWorld();
      // The same view, turned upside down through the desk.
      camera.matrixAutoUpdate = false;
      camera.matrixWorld.multiplyMatrices(flip, eye.matrixWorld);
      // A mirror also swaps left and right: undone here, so triangles keep facing the right way.
      camera.matrixWorld.multiply(new THREE.Matrix4().makeScale(1, -1, 1));
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      camera.projectionMatrix.copy(eye.projectionMatrix);
      // Nothing under the desk may show: the near side of the view is cut along the desk.
      plane.set(new THREE.Vector3(0, 1, 0), -height - 0.0005).applyMatrix4(camera.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const e = camera.projectionMatrix.elements;
      q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
      clip.multiplyScalar(2 / clip.dot(q));
      e[2] = clip.x;
      e[6] = clip.y;
      e[10] = clip.z + 1;
      e[14] = clip.w;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const seen = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      uniforms.uMirrorMatrix.value.multiplyMatrices(half, seen);
      uniforms.uMirrorBack.value.copy(seen).invert();

      const { background } = scene;
      const { autoUpdate } = renderer.shadowMap;
      scene.background = null;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = autoUpdate;
      scene.background = background;
    },
  };
}
