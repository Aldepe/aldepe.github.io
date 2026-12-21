# ADR-0008: GitHub integration

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

The site should show that I actually write code: which repositories I want to highlight,
which languages I use most, what I pushed lately and how often I contribute.
All of this comes from the GitHub API, which is an external service that can be slow, fail,
or refuse calls once the rate limit is reached (60 requests per hour without a token).

## What the site shows

- **Featured repositories**: a list I choose in the config, with description, language, stars and last push.
- **Language breakdown**: bytes of code per language across my own repositories (no forks).
- **Recent activity**: latest public pushes.
- **Contribution calendar**: only available through the GraphQL API, which needs a token.

## Options

| Topic | Chosen | Other options | Why |
|---|---|---|---|
| HTTP client | **HTTP Interface on top of `RestClient`** | Hand written `RestClient` calls, OpenFeign | Declarative and built into Spring, no extra libraries. OpenFeign is in maintenance mode and pulls in Spring Cloud. |
| Resilience | **Resilience4j** (circuit breaker, retry with backoff) | Spring 7 `@Retryable`, both | Spring 7 has no circuit breaker. Resilience4j is the usual choice in production and exposes metrics for the status panel. |
| When GitHub fails | **Use the last good copy** and show how old it is | Empty section, fail the publish | The site never loses the section, and a GitHub outage does not block an update of my CV. |
| Cache | **Caffeine plus ETag conditional requests** | Caffeine only, Redis | A `304 Not Modified` answer does not count against the rate limit. Redis would be a whole service for a single process. |
| Token | **Optional, read from `GITHUB_TOKEN`** | Personal token as a required secret | The workflow gets a token for free. Locally it works without one and just skips the calendar. |

## Decision

The `application` layer defines a `CodeHostingSource` port. The use cases (featured repositories,
language breakdown...) only know that port. The `infrastructure` layer implements it with a
`GitHubApi` HTTP interface. Caching, retries and the circuit breaker wrap that adapter, so none
of it leaks into the use cases.

The work is split in small steps: first the repositories and languages, then caching and
resilience, then activity and the contribution calendar.

## Consequences

- Without a token, a full run makes about one call for the repository list plus one per
  repository for languages. With ~20 repositories that fits in the free limit, and ETags make
  repeated runs almost free.
- If GitHub is down, the site shows the last good data with its date instead of an empty box.
- If more than 100 repositories ever exist, the client will need to follow pagination links.
  Today it reads a single page of 100.
