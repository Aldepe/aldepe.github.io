# ADR-0006: Monorepo with a plain HTML, CSS and JavaScript frontend

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

The project has a backend and a small frontend that are deployed together (see ADR-0001).
The focus is the backend, so the frontend should be light and quick to build, while still having
its own look: a retro fantasy RPG style, with original art and no assets from existing games.

## Options

Repository:

| Option | Good | Bad |
|---|---|---|
| **One repository** | One workflow builds data and site. Changes that touch both go in one commit. One link to share. | Backend and frontend history are mixed. |
| Two repositories | Clear separation. | Deploying needs tokens or artifacts shared between repos. |

Frontend:

| Option | Good | Bad |
|---|---|---|
| **Plain HTML, CSS and JS with Vite for the build** | Very small, loads instantly, nothing to learn for whoever reads it. | Does not show skill with a framework. |
| Angular | I use it at work. | Heavy for a site like this. More time on the frontend. |
| Astro or Svelte | Light and modern. | Not part of my usual stack. |

## Decision

One repository named `aldepe.github.io`, so the site lives at the root of `https://aldepe.github.io`.
The frontend is plain HTML, CSS and JavaScript, with Vite only to bundle and serve it locally.

## Consequences

- The frontend only reads JSON files. It does not care whether they come from the exporter or from
  the backend running locally, which is controlled by one config value.
- The visual style (see ADR-0013) is done with CSS and my own pixel art. No images, fonts or sounds taken from
  commercial games.
- If the frontend grows a lot, it can move to its own folder with a framework without touching the backend.
