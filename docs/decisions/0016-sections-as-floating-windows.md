# ADR-0016: The sections open as floating windows on the desktop

- **Status:** Replaced in part by ADR-0020 (how windows behave)
- **Date:** 2026-12-22

## Context

The intro ends on a desktop with one icon per section (ADR-0014), drawn in the style of
ADR-0015. The CV content has to live inside that desktop, replacing the arcade screens. I looked at
three rendered options.

## Options

| Option | For | Against |
|---|---|---|
| **A · Floating windows, like a real desktop** | **Keeps the promise of the desktop: several windows at once, drag, minimise to the taskbar, a bounce when they open. The most movement.** | **The most work: dragging, which window is on top, minimising.** |
| B · One explorer window with a side bar | Every section one click away. Less work. | Uses the desktop less; it reads as a web page inside a window. |
| C · One full-screen window with tabs | Looks the same on phone and computer. | The desktop almost disappears once it is open. |

## Decision

- Each desktop icon opens its own window. Windows can be dragged, brought to the front, minimised
  to a taskbar button and closed.
- On phones each window opens full screen, one at a time.
- Each window keeps its hash route (`#/player` and so on), so a section can be linked and the back
  button still works.
- Each arcade screen is removed when its window replaces it.

## Consequences

- The section content moves from the arcade screens to window views that share one window frame.
- When the last window replaces its screen, the arcade styles, fonts and effects go away (ADR-0013 is
  then fully replaced).
