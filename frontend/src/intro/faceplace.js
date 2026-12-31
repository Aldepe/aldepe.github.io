// Where the photo of his face is, for the page and for the script that gets it ready (scripts/bake-face.js).

export const PHOTO = { w: 900, h: 1600 };
// Where the centre of the head falls on the photo, and pixels per metre.
export const CENTRE = { x: 468.5, y: 818 };
export const SCALE = { x: 3632, y: 3950 };
// The piece that is kept, on the photo at half its size.
export const FACE = { x: 96, y: 270, w: 276, h: 396 };
/** Turns head positions (x, y) into places on that piece: place = offset + position * scale. */
export const ON_FACE = {
  offset: [(CENTRE.x / 2 - FACE.x) / FACE.w, (FACE.y + FACE.h - CENTRE.y / 2) / FACE.h],
  scale: [SCALE.x / 2 / FACE.w, SCALE.y / 2 / FACE.h],
};
