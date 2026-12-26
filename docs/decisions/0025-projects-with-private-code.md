# ADR-0025: Projects with private code

- **Status:** Accepted
- **Date:** 2026-12-26

## Context

I made an app for the accounts of my parents' shop. It is one of my most complete projects, but its
code is private, and the list of projects only has my public repositories from GitHub.

## Options

| Option | For | Against |
|---|---|---|
| Make the repositories public | Same path as the rest. | It is the accounts of a real shop, so I prefer to keep it closed. |
| Read private repositories with a token | The date and the language update by themselves. | A token with more access, only to show one card. |
| **Write the card by hand** | **Nothing private can get out by mistake.** | **I have to update it myself.** |

## Decision

The card is in `PRIVATE`, in `frontend/src/windows/projects.js`. It says "Private code" and has no
links, not even to the app, because only my parents can sign in. The picture uses invented numbers.

## Consequences

- A visitor cannot see the code, so the text has to explain what it is made with.
