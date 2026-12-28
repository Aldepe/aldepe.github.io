import * as THREE from 'three';
import { PALETTE } from './theme.js';

// The colours of the character. The hoodie comes from the palette of the site (ADR-0015).

const C = (hex) => new THREE.Color(hex);
export const COLORS = {
  skin: C(0xe6b499),
  blush: C(0xe08d79),
  shade: C(0xc48b72),
  lips: C(0xd07f76),
  mouth: C(0x6b2b28),
  beard: C(0x2b1f19),
  hair: C(0x1d1614),
  hoodie: C(PALETTE.deep),
  cuff: C(0x08557c),
  jeans: C(0x24425c),
  shoe: C(0xf7fbfd),
  sole: C(PALETTE.sky),
  heel: C(PALETTE.leaf),
  laces: C(0xc9d8df),
};
