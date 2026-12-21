# ADR-0003: LinkedIn posts from a list of URLs

- **Status:** Replaced by ADR-0011
- **Date:** 2026-12-21

## Context

I want the site to show my recent LinkedIn posts. LinkedIn's official API does not let a normal
developer app read the posts of a personal profile. That needs partner access, which is not given
for personal projects. Scraping the site breaks their terms and can get the account blocked.

## Options

| Option | Good | Bad |
|---|---|---|
| **List of post URLs + official embed** | Allowed by LinkedIn. Stable. No credentials. | Not fully automatic: I paste the URL when I publish. |
| Same, behind a port with swappable sources (file, third-party RSS, official API later) | Easy to change source in the future. | More code now. Third-party RSS services are usually paid or unreliable. |
| Import the official data export (CSV) | Official and complete. | Manual, and the export takes hours or days to arrive. |
| No LinkedIn | Nothing to maintain. | No recent activity on the site. |

## Decision

`data/linkedin-posts.json` holds the URL, date and a short summary of each post I want to show.
The backend reads it, sorts the posts and returns the most recent ones. The frontend shows each one
with LinkedIn's official embed.

## Consequences

- Adding a post is a one line change and a commit, which also triggers a new build of the site.
- The backend reads posts through a `PostSource` port. Today there is one adapter, for the file.
  If LinkedIn ever opens the API for personal profiles, a new adapter is enough and nothing else changes.
- The embeds load from LinkedIn when the visitor opens the page. If LinkedIn is blocked or slow,
  the site still shows the summary and a link to the post.
