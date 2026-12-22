# ADR-0017: New set of sections, named plainly

- **Status:** Accepted, without the LinkedIn section (ADR-0021)
- **Date:** 2026-12-22

## Context

The sections still used game words (Player, Skills, Quests, Activity). The site is there to sell me as a
developer to recruiters, so each window should say plainly what it holds. The windows themselves follow
ADR-0016, and texts come in English, Catalan and Spanish (ADR-0014).

## Decision

**Sections**, each one a window on the desktop:

| Window | What it shows |
|---|---|
| About me | A photo (not the CV one) and a longer, friendly version of the CV summary: computer engineer, close work with the business side, turning what they need into working software. |
| Contact | Every way to reach me. |
| LinkedIn | My public posts, newest first. |
| Projects | My public GitHub repositories as cards, one after another: a real screenshot and a short description written from reading the code, reviewed by me. |
| CV | The same CV, laid out as a window. |
| Technologies | What I work with, grouped, with the level and where I used it. |
| What I'm looking for | Type of role, remote or on site, availability. |
| Recommendations | Short quotes from colleagues, only with their permission. |

Player, Skills, Quests and Activity go away.

**Where the posts come from.** LinkedIn only lets approved partners read a member's posts through its
API. So the posts keep coming from the LinkedIn data export (Shares.csv), as now: the private file stays
in `data/private/` and only public posts are published.

| Option | For | Against |
|---|---|---|
| **LinkedIn data export** | **Reliable and free; text and images in date order.** | **New posts need a new download.** |
| Embed each post | Looks like LinkedIn. | Slow, LinkedIn cookies, does not match the style. |
| Ask for API access | Automatic. | Usually refused, or takes weeks. |

**Project images:** a real screenshot of each project running (a terminal or code view when it has no
interface), rather than a drawn cover or GitHub's card, because real work convinces more.

**Ease of use**, for a recruiter in a hurry:

- About me opens by itself when the desktop appears.
- The green Start button opens a menu with every section, the PDF and the language.
- A yellow Contact button always on the taskbar (yellow is for what matters, ADR-0015).
- A Download CV (PDF) button on the taskbar and in the CV window, in the three languages.
- The three language buttons are also on the desktop, not only before it.

## Consequences

- The remaining arcade screens and their styles are removed as the new windows arrive.
- The PDF, the screenshots, the photo and the recommendations need material from me before they can
  be built; the windows that need nothing new come first.
