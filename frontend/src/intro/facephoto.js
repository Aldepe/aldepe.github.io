import * as THREE from 'three';
import faceUrl from './assets/face.webp';
import { ON_FACE } from './faceplace.js';

/**
 * The photo on the front of the face. The eyes, the nose and the mouth of the photo land on those of the model.
 * It is made ready before, by scripts/bake-face.js.
 */
export async function loadFacePhoto() {
  const texture = await new THREE.TextureLoader().loadAsync(faceUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, xform: new THREE.Vector4(...ON_FACE.offset, ...ON_FACE.scale) };
}
