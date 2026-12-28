import { HEAD, paintHead } from './head.js';
import { hoodie, hoodieBones, headBones, dressed, cloth } from './body.js';
import { HAND } from './hand.js';
import { jeans, denim, shoe, paintShoe } from './legs.js';
import { DRAGON } from './dragon.js';
import { CHAIR } from './chair.js';
import { HEAD as PLACE } from '../src/intro/skeleton.js';

const { centre: C, scale } = PLACE;
/** The head and the hoodie around it, in the units of the head. */
const headScene = (x, y, z) => Math.min(HEAD.sdf(x, y, z), y < -0.05 ? hoodie(x * scale + C.x, y * scale + C.y, z * scale + C.z) / scale : 1);

/** Every piece the page downloads: its shape, the size of its cells and its triangles in the full and the light version. */
export const PIECES = {
  head: { ...HEAD, paint: paintHead, bones: headBones, scene: headScene, cell: 0.00125, far: 0.03, thin: 0.011, triangles: 30000, liteTriangles: 9000 },
  hoodie: { sdf: hoodie, paint: cloth, bones: hoodieBones, scene: dressed, min: [-0.385, -0.08, -0.19], max: [0.385, 0.5, 0.29], cell: 0.0036, far: 0.08, triangles: 26000, liteTriangles: 8000 },
  hand: { ...HAND, cell: 0.00115, far: 0.018, thin: 0.012, triangles: 7000, liteTriangles: 2000 },
  jeans: { sdf: jeans, paint: denim, scene: (x, y, z) => Math.min(jeans(x, y, z), y > -0.12 ? hoodie(x, y, z) : 1), min: [-0.19, -0.44, -0.13], max: [0.19, 0.09, 0.42], cell: 0.0048, far: 0.07, triangles: 6000, liteTriangles: 2200 },
  chairFrame: { ...CHAIR.chairFrame, cell: 0.0032, far: 0.07, triangles: 6500, liteTriangles: 3600 },
  chairPanel: { ...CHAIR.chairPanel, cell: 0.004, far: 0.05, triangles: 2400, liteTriangles: 900 },
  chairSeat: { ...CHAIR.chairSeat, cell: 0.003, far: 0.07, triangles: 6000, liteTriangles: 2000 },
  chairFoot: { ...CHAIR.chairFoot, cell: 0.0042, far: 0.06, triangles: 5000, liteTriangles: 1800 },
  dragon: { ...DRAGON, cell: 0.0007, far: 0.012, thin: 0.006, triangles: 9000, liteTriangles: 3000 },
  shoe: { sdf: shoe, paint: paintShoe, min: [0.04, -0.51, 0.22], max: [0.16, -0.37, 0.49], cell: 0.0024, far: 0.03, triangles: 2600, liteTriangles: 900 },
};
