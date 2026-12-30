import * as THREE from 'three';
import { solid, KIND } from './materials.js';
import { PALETTE, ROOM } from './theme.js';

/** His chair (sculpt/chair.js): what turns with him, and the foot, that stays still. */
export function createChair({ chairFrame, chairPanel, chairSeat, chairFoot }) {
  const seat = new THREE.Group();
  const frame = solid(chairFrame, KIND.gloss);
  const cushion = solid(chairSeat, KIND.cloth, { sheenColor: PALETTE.sky });
  const panel = solid(chairPanel, KIND.clear, { color: ROOM.plastic.shell, opacity: 0.5, glow: 0.35 });
  panel.renderOrder = 2;
  seat.add(frame, cushion, panel);
  const foot = solid(chairFoot, KIND.gloss);
  frame.userData.line = foot.userData.line = ROOM.chair.line;
  cushion.userData.line = ROOM.chair.seatLine;
  return { seat, foot };
}
