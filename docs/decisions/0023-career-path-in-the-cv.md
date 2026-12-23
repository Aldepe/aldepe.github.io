# ADR-0023: The career path as a climb, inside the CV

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

The CV lists jobs and studies in separate parts, so it is not easy to see how one led to the other.
I wanted a picture of the whole path, in the style of the site.

## Options

| Option | For | Against |
|---|---|---|
| Horizontal road | Easy to read. | Looks like any other timeline. |
| **A climb up the hill of the desktop** | **Original, and it belongs to this site.** | **Needs width, so it does not work on a phone.** |
| Vertical list, the latest first | Works everywhere. | The plainest one. |

Where to put it: a window of its own would add an icon to the desktop for very little content.

## Decision

It opens the CV window. On a computer it is the climb: studies in blue, work in yellow, and pressing
a step shows its detail. On phones the same steps are a list. Everything comes from the CV data, so
a new job appears by itself.

## Consequences

- With many more steps the names would get too close, and the hill would need another layout.
- The jobs are twice in the window: in short at the top and in full below.
