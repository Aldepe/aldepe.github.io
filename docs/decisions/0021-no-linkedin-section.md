# ADR-0021: No LinkedIn section

- **Status:** Accepted
- **Date:** 2026-12-22
- **Replaces:** ADR-0011 and the LinkedIn posts part of ADR-0017 and ADR-0018

## Context

The site had a window for my latest LinkedIn posts. The only allowed way to keep it up to date is
an API whose token has to be renewed by hand every 60 days, and until the first token exists the
window is empty.

## Options

| Option | For | Against |
|---|---|---|
| Keep it and renew the token | The posts update by themselves. | A chore every two months, for a section that says little about how I code. |
| Keep the window with only a link | No upkeep. | An almost empty window. Contact already has the link. |
| **Remove it** | **Less code, no secret to look after, nothing empty on the desktop.** | **The posts are only on LinkedIn.** |

## Decision

The section, the import, the API client and the workflow step are removed. The link to my profile
stays in Contact and in the CV, and Alan's recommendation still links to LinkedIn. The code is in
the git history if it is ever needed again.
