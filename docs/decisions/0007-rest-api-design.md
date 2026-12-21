# ADR-0007: REST API design

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

The backend exposes the CV, and later projects, posts and GitHub data, through a REST API.
The same API has two lives (see ADR-0001): a running server locally, and static JSON files on
GitHub Pages. Whatever I choose has to work in both.

## Options

Versioning:

| Option | Good | Bad |
|---|---|---|
| **Version in the path (`/api/v1/...`), with Spring's built-in versioning** | Clear, easy to try in a browser. Maps one to one to static files. | The version is part of the URL. |
| Version in a header | Clean URLs. | GitHub Pages cannot read headers, so it breaks the static site. |
| No version | Simple. | Any change in the format breaks the published frontend. |

Response shape:

| Option | Good | Bad |
|---|---|---|
| **Own response records (DTOs)** | The domain can change without breaking clients. Dates come out readable. | More classes and a mapper. |
| Return the domain records | Less code. | The API is tied to the domain. |

Documentation:

| Option | Good | Bad |
|---|---|---|
| **springdoc, plus a static Swagger UI on the site** | Docs come from the code, and anyone can read them without running anything. | One more dependency and a bit of setup in the workflow. |
| springdoc only locally | Simpler. | The docs are not public. |
| Contract first (write `openapi.yaml`, generate code) | Popular in big companies. | Too much generated code for a project this size. |

Errors:

| Option | Good | Bad |
|---|---|---|
| **Problem Details (RFC 9457)** | Internet standard, built into Spring. | Nothing relevant. |
| Own error format | Full control. | Reinvents something that already exists. |

## Decision

- Paths look like `/api/v1/resume`, using the API versioning that comes with Spring Framework 7.
  The version is declared as `v1` in the mapping. Declaring it as `1` also works for requests,
  but then springdoc documents the path as `/api/1/resume`, which is not the real convention.
- Controllers return response records built by a mapper in the web adapter.
  Dates are strings like `"2023"` or `"2023-06"`, plus a `current` flag for periods still going on.
- springdoc builds the OpenAPI document. Swagger UI is at `/swagger-ui/index.html` when the server runs,
  and the publish workflow will export the document so the docs are also on the site.
- Errors are returned as `application/problem+json`. The real cause of a failure goes to the logs,
  never to the response, so file paths or internal details do not leak.

## Consequences

- An unknown version, like `/api/v9/resume`, gets a 400 problem response for free.
- A `v2` can live next to `v1` in the same controller when the format has to change.
- Each endpoint has a test with MockMvc, and a test checks that the OpenAPI document lists it,
  so the docs cannot silently fall behind the code.
