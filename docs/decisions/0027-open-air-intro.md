# ADR-0027: The intro happens on an island in the open air

- **Status:** Accepted, replaces the room and the tunnel of code of ADR-0014
- **Date:** 2026-12-31

## Context

The character of the intro looks good, but the first screen did not make the most of it. It did not say
who I am. Most of the time I was seen from behind, the button covered the desk, the camera did not move
and nothing shone. After the intro, the desktop looked like a different place.

## Options

I made three versions with the real scene, and chose from their videos.

| Option | For | Against |
|---|---|---|
| **On an island, in the landscape of the desktop** | **The intro and the desktop are the same place. It changes a lot from day to night.** | **The most work, and the one that asks more from the graphics card. The room is gone.** |
| The room at night, with my projects floating around | It shines the most, and shows projects before going in. | It only works in the dark. Many sites look like that. |
| The same room, filmed like in the cinema | Keeps everything. The quickest. | An improvement, not a surprise. |

## Decision

- **The journey.** The camera follows the dragon through the clouds, comes down to the island, passes in
  front of me and stops over my shoulder. My name and what I do appear, and then the button, next to the
  desk and not on top of it. Pressing it goes into the screen as if it were water, and comes out on the
  desktop. Where the camera and the dragon are at each second is in `journey.js`, as plain sums with tests.
- **The land** is also plain sums (`world/shape.js`). Everything that stands on it asks there how high it is.
- **What costs is done before.** The clouds are painted once (`npm run bake:clouds`) and saved as two
  pictures. The ground, the leaves and the water read one small picture of random hills. In the first
  version all of that was worked out for each pixel of each frame.
- **What moves a lot is moved by the graphics card**: grass, bubbles, sparks and ribbons.
- **Steps that take turns.** The shadows are made in one frame, and the reflection of the desk and the glow
  in the next one. Nobody can tell.
- **Everything is drawn once behind the loading screen**, and the journey waits until the graphics card has
  finished. Before, it stopped for a second just after starting.
- **Phones** get less grass, fewer trees, no glow and no reflection, and a shot of their own.
- **Who does not want to wait** can press at any moment. The journey is also skipped after changing the
  language, and on computers that would show it in jumps. Without a graphics card, or when the visitor asks
  for less movement, the site starts on the desktop as before.

## Consequences

Measured on my laptop, that has no separate graphics card, at 1440x810:

| | Before | First version | Now |
|---|---|---|---|
| Time to draw one frame | 10 ms | 44 ms | about 13 ms |
| The same on the phone version | 5 ms | - | 5 ms |

- It runs at 50 to 57 frames per second. A first visit is ready in 4 to 7 seconds, depending on what else the
  computer is doing. With the computer very busy, the old and the new intro took the same.
- The 3D code went from 190 to 197 kB, with a limit of 200. The clouds add 152 kB.
- The scenes of the desk are the same as before: the hello, the die, the coffee and the small dragon.
  The storm in the window is gone with the window.
- The glow needs the picture in a separate place before it gets to the screen, and that place needs its
  format written by hand (`glow.js`). It must be checked when three.js is updated.
