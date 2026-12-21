# ADR-0004: Hexagonal architecture for the backend

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

The backend pulls data from several places (a JSON file, the GitHub API, a list of posts) and sends it
to several places (a REST API, JSON files for the site, PDFs). Each of these can change on its own:
a new data source, a different PDF library, a new output format.

## Options

| Option | Good | Bad |
|---|---|---|
| **Hexagonal (ports and adapters)** | The domain does not know about Spring, HTTP or files. Sources and outputs can be swapped. Rules can be checked with tests. | More packages and interfaces than a layered app. |
| Classic layers (controller, service, repository) | Simple and well known. | External integrations tend to leak into the services. |
| Modular monolith (Spring Modulith) with hexagonal modules | Shows how to scale the design. | Too much structure for a project of this size. |

## Decision

The backend is split into three parts:

- `domain`: plain Java records and the rules about them. No framework imports.
- `application`: the use cases, and the ports (interfaces) they need, for example `ResumeSource`,
  `PostSource` or `RepositorySource`.
- `infrastructure`: adapters that implement those ports (JSON file reader, GitHub client) and the
  ones that drive the use cases (REST controllers, the site exporter).

Dependencies only point inwards. ArchUnit tests will fail the build if `domain` or `application`
import anything from `infrastructure` or from Spring web.

## Consequences

- Testing a use case needs no Spring context: fake adapters are enough.
- Adding a new source or output means writing one adapter and wiring it, without touching the domain.
- There is some extra code (interfaces and mapping between layers). I accept it because the whole
  point of this project is to show a clear design.
- If the project grows into clearly separate features, moving to a modular monolith is a natural
  next step: each feature would keep this same structure inside its own module.
