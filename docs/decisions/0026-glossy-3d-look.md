# ADR-0026: A glossy 3D look for the intro, with real light

- **Status:** Accepted, replaces the comic shading of ADR-0014. The light of the room is replaced by ADR-0027
- **Date:** 2026-12-28

## Context

The intro was drawn as a painted comic: brush strokes, shadows in bands and thick black lines. The
windows and the desktop that come after it are glossy and rounded (ADR-0015), so the room and the
site looked like two different things. It was also slow: 39 ms per frame on my laptop, and half of
the triangles were only for the lines.

What appears and what happens in the scene stays the same. Only the way it looks changes.

## Options

**The character.** I picked from three renders of the real scene.

| Option | For | Against |
|---|---|---|
| A · Shiny skin and hoodie, no line, sculpted face | The closest to the glossy windows. | I look like a varnished figure. |
| B · Matte cloth, thin line, sculpted face | Fits the room well. | It looks like me, but it is not my face. |
| **C · Like B, with my photo on the face** | **The one that looks most like me.** | **The photo has to blend with the sculpted beard and hair.** |

**The materials.**

| Option | For | Against |
|---|---|---|
| Keep the shader written by hand | I know it well. | Lights, soft shadows, reflections and bones would have to be written too. |
| **The physical materials of three.js, with small additions** | **All of that is already there and tested.** | **The additions depend on the inside of three.js.** |

**Tone mapping**, which keeps bright areas from burning. Measured by day, at the same brightness:

| | Burnt desk | Saturation of a blue object |
|---|---|---|
| None | 72 % | 0.82 |
| **Neutral** | **0 %** | **0.94** |
| Cineon | 0 % | 0.88 |
| Reinhard | 0 % | 0.72 |
| ACES | 0 % | 0.71 |
| AgX | 0 % | 0.46 |

## Decision

- **Light.** The sun or the moon comes in through the window and makes soft shadows. A painted sky
  fills the rest and shows on what shines. At night the monitor and a lamp take over. Each time of
  day is a list of numbers in `theme.js`.
- **Contact.** Folds are darker, worked out once and saved with the mesh. The mug, the die, the
  dragon and the hands leave a soft shade on what is under them. The desk reflects what stands on it.
- **Skin, hair and cloth** get what the physical materials do not have: light through ears and
  fingers, beard hairs, and light on the edges from the window and the monitor.
- **Line.** Thin, in the dark tone of each thing, and only on me and on the main objects.
- **Body.** One skeleton and one hoodie that bends with it. The script that sculpts the shapes also
  works out how much each bone moves each point.
- **Phones.** Fewer triangles, no reflection on the desk, no light through the skin, and shadows
  worked out once.
- **Slow computers.** Under 40 frames per second, the scene is drawn with fewer pixels. Without a
  graphics card there is no intro: the site starts on the desktop.
- **Start.** On a first visit the graphics card has to prepare about 30 small programs. They are
  prepared at the same time, while the page still answers, and the reflection uses the same ones.

## Consequences

- A frame takes about 10 ms on the same laptop, and 5 ms the phone version. A first visit is ready in
  3.4 s. One by one, those programs took it to 9.3 s.
- The character went from 1765 to 1008 kB, and from 640 to 352 kB on phones. The 3D code went from
  170 to 189 kB, with a limit of 200.
- The additions to the materials must be checked again when three.js is updated.
- The screen of the monitor stays out of the light and of the tone mapping: at the end of the zoom
  it has to be the same as the desktop that takes its place.
- Changing a shape needs `npm run bake`. Hair and beard are made when the page loads.
