# ADR-0028: A brighter desktop, painted by the graphics card

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

After the new intro (ADR-0027) the desktop looked flat. The processor drew all of it on one picture:
the sky, the icons, the names and the taskbar. Nothing could move or shine by itself, and every section
opened in the same white window. Projects was a list of fourteen cards, too long to read to the end.

## Options

I made three desktops that worked, and chose from their videos.

| Option | For | Against |
|---|---|---|
| The shore of the island, in 3D, behind the windows | The intro and the desktop are one place. | The one that asks more from the graphics card, all the time that somebody is reading. |
| Under the water, with fish and with windows that are bubbles | The most surprising. | Too playful for who only wants to read a CV. |
| **The desktop of today, with much more light** | **The lightest, and the windows are the easiest to read.** | **The change from the 3D island to a drawing can be noticed.** |

## Decision

- **One background for everything.** The sky, the clouds, the ribbons, the hills and the bubbles are one
  program of the graphics card (`desktop/wallpaper.js`). The monitor of the intro, the water and the page
  show the same canvas, so there is no jump when the page takes over.
- **It does not use three.js.** The desktop is a part of its own, in `desktop/`, and the intro uses it, not the
  other way round. The 3D is only downloaded for the intro: not for a link straight to a section, nor without a
  graphics card.
- **Icons and taskbar are normal elements of the page.** They come up one after another when the intro ends.
- **Each section has its colour**, in `desktop/icons.js`. It paints its icon, the top of its window and its dot
  in the Start menu. On yellow the title is dark, because white cannot be read.
- **Projects is a carousel.** One in front and the rest turned to the sides. It moves with the finger, the
  arrows, the keyboard or by pressing a picture, and after the last one comes the first.
- **It rests when it can.** 60 times per second while the mouse moves, 30 if not, and never when a
  window covers it, as on phones. A slow computer gets fewer pixels.
- **There is always something behind.** The same hills are also written in plain CSS. That is what is seen while
  the rest loads, without a graphics card, or if it fails.
- **The desktop is drawn once under the intro**, and the sound gets ready during the loading screen. Both used to
  stop the picture at the worst moment.

## Consequences

Measured on my laptop, that has no separate graphics card, at 1440x810:

| | Before | Now |
|---|---|---|
| Script that a link to the CV downloads | 219 kB | 27 kB |
| CV ready to read with a slow 3G network | 10.3 s | 2.8 s |
| The picture stops when pressing START | at least 0.5 s | less than 0.1 s |
| Frames per second with a window open | 52 to 57 | 59 to 60 |

- Painting the background once takes about 2 ms.
- The first script goes from 22 to 27 kB, because the desktop is now there. Its limit goes from 25 to 30.
- Only one project is seen at a time, so the first ones matter more. The order is in `projects.js`.
- The colours of the background are in `WALLPAPERS`, as in ADR-0024, and `?hora=19` still shows another hour.
- The text of all the projects is checked by going round the carousel (`regression.spec.js`).
