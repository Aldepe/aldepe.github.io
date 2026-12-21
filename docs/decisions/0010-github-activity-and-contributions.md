# ADR-0010: GitHub activity and contribution calendar

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

ADR-0008 planned to show recent activity and the contribution calendar. When looking at the real
API, two things came up:

- The public events API no longer includes commit messages in push events. It only says
  "pushed to repo X".
- The contribution calendar only exists in the GraphQL API, which always needs a token.

## Options

Recent activity:

| Option | Good | Bad |
|---|---|---|
| **Commit search (`/search/commits?q=author:...`)** | One call, real commit messages from every public repo. | The search index can be a few minutes behind. Own rate limit of 10 searches per minute without a token. |
| Commits of each featured repository | Instant, works with ETags. | Only sees featured repositories. One call per repository. |
| Events without messages | One call, more event types. | "Pushed to X" says very little. |
| Events plus one call per push for its commits | The most complete. | Many calls, eats the limit without a token. |

Calendar period: **last 12 months** (one call, same as the GitHub profile) or every year with a selector.

Calendar numbers: **longest streak, total, best day and favourite day of the week**. The current
streak was left out.

Where it fits: **extend the `CodeHostingSource` port** with `recentCommits` and
`contributionCalendar`, instead of a new port with its own or generic decorators. Commits and
contributions come from the same place as the repositories, and the whole decorator chain from
ADR-0009 (last good copy, cache, retries, circuit breaker) works for them without new code.

## Decision

- `GET /api/v1/code/commits` returns my latest commits from the commit search, newest first,
  without private repositories. Only the first line of each message is shown.
- `GET /api/v1/code/contributions` returns the days of the last year and the numbers above.
  The numbers are worked out in the domain (`ContributionCalendar`) and have their own tests.
- Without a token the calendar is not available and the endpoint answers `404` with a problem detail.
  The frontend hides that section in that case.

## Consequences

- The port now has four methods. If it keeps growing, splitting it (for example repositories
  and activity) would be the next step, together with generic decorators.
- An empty calendar (no token) does not replace a saved one, but it is not served from the copy
  either: the copy is only used when GitHub fails.
- In the publish workflow the automatic `GITHUB_TOKEN` is enough for the GraphQL call.
