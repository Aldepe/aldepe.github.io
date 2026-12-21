# ADR-0009: Decorator chain for external data

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

ADR-0008 chose a cache, retries, a circuit breaker and a "last good copy" fallback for the
GitHub data. All of these could be written inside the GitHub adapter, but then that class would do
five jobs, and testing one of them would mean setting up all the others.

## Options

| Option | Good | Bad |
|---|---|---|
| **One decorator per concern, all implementing the `CodeHostingSource` port** | Each class does one thing and is tested alone. Order and pieces can change in one place. | More classes. The order of the chain matters and must be explained. |
| Spring annotations (`@Cacheable`, `@CircuitBreaker`, `@Retry`) on the adapter | Less code. | Behaviour depends on proxies and annotation order. Harder to see and to test without Spring. |
| Everything inside the adapter | One class. | Breaks single responsibility. Hard to test. |

## Decision

The adapter is wrapped like this, from the outside in:

```
LastGoodCopy -> Caching -> Resilient -> GitHub adapter -> ETag interceptor -> GitHub
```

- **LastGoodCopy** saves every good answer to a JSON file and serves it when everything below
  fails. It only fails if no good answer was ever saved.
- **Caching** keeps answers in Caffeine for 30 minutes. Errors are not cached.
- **Resilient** retries network errors and 5xx answers up to 3 times with exponential backoff,
  and opens the circuit breaker when half of the last 10 calls failed. Any failure becomes a
  `CodeHostingUnavailableException`, so the layers above handle one error type.
- **ETag interceptor** lives in the HTTP client and turns repeated calls into `304 Not Modified`.

The chain is built in one method, `GitHubConfiguration.codeHostingSource`.

## Consequences

- Each decorator has its own unit test with a fake source. No Spring context, no network.
- Retries sit outside the circuit breaker, so each attempt counts in its statistics.
- The cache sits outside the resilience layer: a cached answer does not touch the circuit breaker.
- When there is no copy and GitHub fails, the API answers `503` with a problem detail.
- The ETag store and the Caffeine cache live in memory, so they only help within one run.
  The snapshot file is what survives between runs. How the publish workflow keeps it between
  runs is decided with the workflow itself.
- The API does not yet say how old the data is when the copy is used. That fits in the
  status panel, where the circuit breaker state and the cache numbers will also be shown.
