import { Color, CatmullRomCurve3, Vector3 } from 'three';
import { ellipsoid, roundCone, sphere, smin, smax } from '../src/intro/sdf.js';
import { step } from '../src/intro/headshape.js';
import { THINGS } from '../src/intro/theme.js';
import { hoodie } from './body.js';
import { jeans } from './legs.js';

// His chair: a white frame that hugs his back, a see-through panel in it, a soft seat and a star of five
// legs on wheels. Same units and origin as the hoodie. It turns around x = 0, z = 0.

/** Distance to a card with round corners. */
function card(x, y, w, h, r) {
  const [qx, qy] = [Math.abs(x) - w + r, Math.abs(y) - h + r];
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

// --- Back ---

/** The back is a bent sheet: how far behind him it is at each point. */
const sheet = (x, y) => -0.204 - (y - 0.02) * 0.075 + x * x * 0.75 + 0.012 * Math.exp(-(((y - 0.09) / 0.08) ** 2));
/** Distance to its edge. It is narrower at the top and at the bottom. */
const outline = (x, y) => card(x / (1 - 0.12 * step(0.14, 0.4, y) - 0.2 * step(0.14, -0.05, y)), y - 0.178, 0.19, 0.205, 0.105);
const rim = (x, y, z) => Math.hypot(outline(x, y), (z - sheet(x, y)) * 0.8) - 0.0165;

// A flat strap that holds it: from the bottom of the back it goes down, turns and ends under the seat.
const STRAP = [[-0.02, -0.2], [-0.07, -0.213], [-0.125, -0.212], [-0.157, -0.175], [-0.158, -0.09], [-0.158, 0]];
const strapLine = new CatmullRomCurve3(STRAP.map(([y, z]) => new Vector3(0, y, z))).getPoints(18).map((p) => p.toArray());
const strapParts = strapLine.slice(1).map((p, i) => roundCone(strapLine[i], p, 0.0095, 0.0095));
const strap = (x, y, z) => smax(strapParts.reduce((d, f) => Math.min(d, f(0, y, z)), 1), Math.abs(x) - 0.036, 0.012);
const plate = (x, y, z) => smax(card(x, z - 0.005, 0.13, 0.13, 0.06), Math.abs(y + 0.15) - 0.007, 0.008);
const frame = (x, y, z) => smin(smin(rim(x, y, z), strap(x, y, z), 0.026), plate(x, y, z), 0.012);

/** A sheet of soft plastic, a bit swollen in the middle. */
function panel(x, y, z) {
  const edge = outline(x, y);
  return smax(edge + 0.004, Math.abs(z - sheet(x, y)) - 0.003 - 0.012 * step(0, -0.15, edge), 0.004);
}

// --- Seat ---

const drop = (z) => 0.024 * step(0.08, 0.24, z);
const around = (x, z) => card(x, z - 0.008, 0.205, 0.205, 0.09);
const piping = (x, y, z) => Math.hypot(around(x, z) + 0.001, y + 0.1 + drop(z)) - 0.0062;
function seat(x, y, z) {
  const q = around(x, z);
  const cushion = smax(q, Math.abs(y + 0.104 + drop(z)) - 0.034 - 0.005 * step(0, -0.17, q), 0.032);
  return smin(cushion, piping(x, y, z), 0.002);
}

// --- Foot ---

const column = (x, y, z) => smax(Math.hypot(x, z) - (y < -0.3 ? 0.027 : 0.019), Math.abs(y + 0.28) - 0.13, 0.004);
const hub = ellipsoid(0, -0.408, 0, 0.045, 0.032, 0.045);
const legs = Array.from({ length: 5 }, (_, i) => {
  const a = (i / 5) * Math.PI * 2 + 0.3;
  const end = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  return { leg: roundCone(end(0.02, -0.412), end(0.225, -0.444), 0.024, 0.0135), wheel: sphere(...end(0.227, -0.4785), 0.0215), cap: sphere(...end(0.227, -0.466), 0.0225) };
});
const wheels = (x, y, z) => Math.min(...legs.map(({ wheel }) => wheel(x, y, z)));
function foot(x, y, z) {
  let d = smin(hub(x, y, z), column(x, y, z), 0.014);
  for (const { leg, cap } of legs) d = smin(d, smin(leg(x, y, z), smax(cap(x, y, z), -0.466 - y, 0.003), 0.01), 0.012);
  return Math.min(d, wheels(x, y, z));
}

const chair = (x, y, z) => Math.min(frame(x, y, z), panel(x, y, z), seat(x, y, z), y < -0.1 ? foot(x, y, z) : 1);
/** With him on it, for the shade. */
const scene = (x, y, z) => Math.min(chair(x, y, z), y > -0.08 ? hoodie(x, y, z) : 1, jeans(x, y, z));

const colour = (hex) => new Color(hex);
const [WHITE, BLUE, PIPE, WHEEL] = [THINGS.chair.frame, THINGS.chair.seat, THINGS.chair.piping, THINGS.chair.wheels].map(colour);
const plain = (c) => () => ({ color: c.toArray() });

export const CHAIR = {
  chairFrame: { sdf: frame, paint: plain(WHITE), min: [-0.22, -0.19, -0.27], max: [0.22, 0.42, 0.15] },
  chairPanel: { sdf: panel, paint: plain(WHITE), min: [-0.2, -0.04, -0.26], max: [0.2, 0.4, -0.13] },
  chairSeat: { sdf: seat, paint: (x, y, z) => ({ color: BLUE.clone().lerp(PIPE, step(0.0016, 0.0002, piping(x, y, z))).toArray() }), min: [-0.22, -0.18, -0.21], max: [0.22, -0.04, 0.23] },
  chairFoot: { sdf: foot, paint: (x, y, z) => ({ color: (wheels(x, y, z) < 0.0008 ? WHEEL : WHITE).toArray() }), min: [-0.26, -0.505, -0.26], max: [0.26, -0.14, 0.26] },
};
for (const piece of Object.values(CHAIR)) piece.scene = scene;
