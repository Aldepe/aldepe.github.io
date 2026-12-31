# ADR-0024: The desktop follows the time of day

- **Status:** Accepted. How the background is drawn is replaced by ADR-0028
- **Date:** 2026-12-23

## Context

The room of the intro is already by day, at sunset or at night, following the visitor's clock. The
desktop was always by day, so at night the camera went from a dark room into a bright blue screen.

## Options

| Option | For | Against |
|---|---|---|
| Always by day | Nothing to do. | Does not match the room. |
| **Three desktops, with the same hours as the room** | **It all matches. Each one is only a list of colours.** | **Texts and icons have to be readable on three skies.** |
| A sky that changes little by little | The most real. | More code, and nobody stays long enough to see it. |

## Decision

Three desktops: day (8 to 18 h), sunset (6 to 8 and 18 to 21 h) and night. The colours are in
`WALLPAPERS` in `theme.js` and the drawing code is the same for the three. The windows stay light,
because they are for reading.

## Consequences

- The names of the icons have a dark edge, so they can be read on any sky.
- The hour is read when the page opens. It does not change while it is open.
- To see another hour, add `?hora=19` to the address.
