# ADR-0011: LinkedIn posts from the official data export

- **Status:** Withdrawn by ADR-0021
- **Date:** 2026-12-21
- **Replaces:** ADR-0003

## Context

ADR-0003 planned a hand written list of post URLs with a short summary for each one.
When it was time to build it, I wanted the posts to come from my profile without typing them.

There is no clean way to read a personal profile automatically:

- The LinkedIn API only lets approved partners read personal posts.
- Scraping breaks LinkedIn's terms, needs my session cookie stored as a secret, and GitHub
  Actions IPs are blocked anyway. It can also get the account restricted.
- Third-party services that do the scraping are paid or very limited, break often, and carry the same risk.

LinkedIn does offer an official export of my data ("Get a copy of your data"). Its `Shares.csv`
file has the date, link, visibility and full text of every post.

## Options

| Option | Good | Bad |
|---|---|---|
| **Import the official export** | Official, no risk, real post text, all posts. | I have to request the export after publishing (minutes to hours). |
| Export plus a hand written URL list for fresh posts | Most convenient. | Two sources and more code. |
| Third-party scraping service | Automatic. | Paid, fragile, same terms problem. |
| Hand written URL list (ADR-0003) | Simplest. | Not dynamic at all. |

The export has every post, including the ones shared only with my connections. Pushing the raw
file to a public repository would publish those too, even if the site filtered them, and git history keeps them forever.

## Decision

- The raw export goes in `data/private/`, which git ignores.
- An import command of the backend reads `Shares.csv`, keeps only public posts and writes
  `data/linkedin-posts.json`. That file is the only one committed, and the site is built from it.
- Which visibility values count as public is configured. By default only `PUBLIC`. The import
  prints how many posts it found for each visibility value, so nothing is skipped or published by surprise.
- The backend works out the embed URL from the post link (`urn:li:share:...` or `urn:li:activity:...`).
- The site shows the 3 most recent posts. The text is the real post text, in the language I wrote it.

## Consequences

- Updating the posts means: request the export, drop `Shares.csv` in `data/private/`,
  run the import and commit the result.
- The publish workflow never needs the raw export or any LinkedIn credentials.
- Reading the export and publishing the posts are two separate ports, so a different source
  (for example the official API, if it ever opens) only needs a new adapter.
