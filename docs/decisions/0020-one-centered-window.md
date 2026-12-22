# ADR-0020: One window, always in the middle

- **Status:** Accepted
- **Date:** 2026-12-22
- **Replaces:** the window behaviour in ADR-0016

## Context

ADR-0016 opened each section in its own floating window: drag, bring to front, minimise to the
taskbar, several open at once. Using it, it felt like a real operating system, which is fun but slow
for someone who only wants to read the CV. The site should put comfort first.

## Decision

- **One window.** It is always the same size and sits in the middle of the desktop, clear of the
  icons. Opening another section closes the one shown and opens the new one in the same place: only the
  title and the content change, with a short fade.
- **No drag, no minimise, no window buttons on the taskbar.** The close button, Escape and the back
  button take you back to the plain desktop.
- **The desktop drawing** stops showing its own welcome window and "Portfolio" button once the real
  desktop is reached, so nothing looks like a second window.
- **Back to the intro.** An "Intro" button on the taskbar loads the page again from the start.
- On phones the window fills the screen, as before.

## Consequences

- Simpler code: no stacking order, no drag and no taskbar buttons to keep in step.
- Two sections can no longer be seen side by side. Nobody needed that for a CV.
- Each section reads the same, so its content is designed for one width (820 px at most).
