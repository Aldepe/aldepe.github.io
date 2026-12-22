# ADR-0013: Arcade look and title menu for the frontend

- **Status:** Replaced by ADR-0014, ADR-0015 and ADR-0020. The hash routes stay.
- **Date:** 2026-12-21

## Context

ADR-0006 chose a plain HTML, CSS and JavaScript frontend built with Vite and a retro game look.
Before writing it I compared four styles, five palettes, four font pairs and three page layouts
as small animated mockups. This ADR records what was picked.

## Options

| Topic | Chosen | Other options | Why |
|---|---|---|---|
| Style | **80s arcade** | Classic fantasy MMO, arcane spellbook, adventurer map | Most energy and fits "lots of animation". Easier to keep original, since it does not lean on any one game. |
| Palette | **CGA: black, cyan, magenta and white** | Synthwave, retro sunset, 8-bit console, green handheld | Real colours of early 80s PCs. Few colours keep the page clear. |
| Fonts | **Press Start 2P for titles, VT323 for text** | Press Start 2P everywhere, Silkscreen with Pixelify Sans, pixel titles with a clean monospace | Titles look arcade and long texts still read well. |
| Layout | **Title screen with a menu, one screen per section** | One long page with levels, level select map | Feels the most like a game. |
| Links to screens | **Hash routes, like `/#/repos`** | Clean paths with a 404.html trick, no links | Work on GitHub Pages as they are, and the back button works. |
| Spanish texts | **A second file, `resume.es.json`** | Translate only the interface, one file with both languages | Keeps the JSON Resume format and also serves the Spanish PDF. |

## Decision

- Effects: falling stars and a perspective grid behind, CRT lines with a glitch on the title,
  skill bars that fill up, text that types itself, a pixel sprite walking by, and a boot screen
  with a pixel wipe the first time the site opens.
- Fonts are served with the site from `@fontsource` packages, so there are no calls to Google.
- In local development Vite sends `api/v1/*.json` to the backend on port 8080, so the frontend
  reads the same paths on the site and against a local server.

## Consequences

- Every animation stops when the system asks for reduced motion, and the CRT flicker has its own
  off switch.
- Search engines only see the title screen. That is fine for a CV that is shared by link.
- ADR-0006 talked about a fantasy RPG look. This ADR replaces that part.
