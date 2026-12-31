# ADR-0014: 3D intro as the home page and a desktop look for the sections

- **Status:** Accepted. The comic shading is replaced by ADR-0026, and the room and the tunnel of code by ADR-0027
- **Date:** 2026-12-22

## Context

The site should catch the eye of people who are not developers, such as recruiters, in the first
seconds. I built a prototype outside the repo: a 3D scene of me at my desk in a hand-painted
comic style. The scene ends with a dive into the monitor, which shows a desktop in the style of
the late 2000s, with one icon per section.

The site today uses the arcade look from ADR-0013. Moving the prototype into the site means four
choices.

## Options

| Topic | Chosen | Other options | Why |
|---|---|---|---|
| Fit with the site | **The intro becomes the home page and every section opens as a window on the desktop** | Desktop icons open the current arcade screens; intro only on its own route | One look from start to end. It takes longer, and it replaces the arcade look of ADR-0013. |
| Loading the character | **Build the 3D model once at build time and download the result** | Sculpt it in the browser on every visit; sculpt it with less detail | It starts in one or two seconds instead of 7 s on a desktop PC and 15 to 30 s on a phone. The download grows to about 1.5 to 2 MB. |
| Phones | **A lighter version: less detail, lower resolution, fewer effects** | The same scene for everyone; no intro on phones | Everyone sees the intro and it stays smooth. Two quality levels need to be kept and tested. |
| Languages | **Intro texts in English, Catalan and Spanish from the start** | Spanish only for now | Recruiters from abroad read it in their language. I review the translations. |

## Decision

- The scene code moves to `frontend/src/intro`. Shapes, colours and the comic shading stay as in
  the prototype.
- A build script runs the same sculpting code in Node and writes the meshes to a binary file,
  one full and one light. The page reads that file instead of sculpting.
- The intro picks the light file on small screens or weak devices.
- Texts go to one translations file per language. The language comes from the browser, English
  when it is none of the three.
- "View CV" skips the intro, and the intro is skipped too when the system asks for reduced motion.

## Consequences

- The photo of my face is published as part of the site, on purpose.
- The arcade screens stay until each section has its desktop window, so the site keeps working
  while the change is in progress.
- ADR-0013 still holds for the fonts, the hash routes and the reduced-motion rules. Its look is
  replaced section by section.
- The visual design of each window is chosen from rendered options before it is built.
