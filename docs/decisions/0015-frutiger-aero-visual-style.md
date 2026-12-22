# ADR-0015: One visual style for the whole site, in the Frutiger Aero manner

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

The intro and the site mixed seven fonts and about seventy loose colours: a pixel font for PRESS
START, comic lettering for the speech bubbles, Courier for the boot text, Georgia, Trebuchet and
more. The room had its own colours, unrelated to the desktop on the monitor. The site should feel
like one piece, in the spirit of the Windows desktops of the late 2000s.

I also dropped the achievements and the character sheet from the intro. They added noise and
were not part of what I wanted.

## Options

| Option | Look | For | Against |
|---|---|---|---|
| A · Luna (XP) | Strong blue and green, beige grey, Tahoma and Trebuchet | The desktop already looks like this, least work | Not pastel, two fonts |
| B · Aero pastel (Vista / 7) | Pastel blue and green, glass, Segoe UI | Soft and easy to read | Calmer than I want |
| **C · Frutiger Aero** | **Aqua, sky blue and fresh green, glossy rounded shapes, white glass, Segoe UI** | **Lots of shine and movement, very much of its time** | **Can get busy next to the 3D scene and my face** |

## Decision

- One font family everywhere: Segoe UI, falling back to the system sans-serif font on devices
  that do not have it.
- One palette, kept in a single file and shared by the page styles and the 3D scene: aqua and
  sky blue as the base, green as the second colour, yellow only for what matters (a critical
  roll, warnings), and dark blue for text.
- Buttons, PRESS START, speech bubbles and windows use glossy, rounded shapes and white glass.
- The room takes its colours from the same palette. My skin and hair keep their colours. The hoodie
  is deep blue from the palette, picked from renders of the real scene.
- The desktop, the tunnel and the boot screen are redrawn in the same style.

## Consequences

- The pixel font stays only on the arcade screens, which are replaced section by section
  (ADR-0014).
- On devices without Segoe UI the text looks slightly different, but keeps the same colours and
  shapes.
- To keep it from getting busy, the scene stays the centre: the interface sits at the edges and
  the brightest colours are kept for buttons and highlights.
