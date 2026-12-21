# ADR-0012: Static export and publish workflow

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

ADR-0001 decided that a scheduled GitHub Action runs the backend and publishes static files.
This ADR covers how: how the API becomes files, where the last good GitHub copy lives between runs,
how often the site is rebuilt and how it is deployed.

## Options

| Topic | Chosen | Other options | Why |
|---|---|---|---|
| Export | **The app reads its own OpenAPI document and saves every GET endpoint** | Fixed list of URLs, `curl` in the workflow | A new endpoint is exported with no extra step. The export goes through real HTTP, so versioning and JSON are the same as for a live client. |
| Last good copy between runs | **Actions cache** | Download it from the published site, commit it to a branch | Built in and no automatic commits. A cache is removed after 7 days without use, which does not happen with a run every 6 hours. |
| When to publish | **On push to `main`, every 6 hours and by hand** | Daily, hourly | CV changes show in minutes and GitHub data is never more than 6 hours old. |
| Deployment | **GitHub Pages from Actions (`deploy-pages`)** | `gh-pages` branch | Official method, no branch full of generated commits. |

## Decision

- With the `export` profile the app starts on a free port, `ExportSiteCommand` calls
  `ApiExporter`, and the app stops. Each endpoint is saved as `api/v1/<path>.json`, plus
  `api/openapi.json` and `api/meta.json` (when it was generated, what was exported and what was skipped).
- A `404` or `503` answer skips that endpoint instead of failing, so a missing section does not
  block the rest of the site. Any other error fails the run, and the site that is online stays as it was.
- The `servers` entry is removed from the exported OpenAPI document. The docs page on the site
  is read only, because there is no server behind the static files.
- Two workflows: `ci.yml` builds and tests on every push and pull request; `publish.yml` packages,
  exports, adds the frontend and deploys.

## Consequences

- The frontend reads `api/v1/resume.json` on the site and `/api/v1/resume` against a local server.
  A single setting chooses between the two.
- The publish workflow skips tests to be quicker, since `ci.yml` already runs them on the same push.
  A scheduled run only refreshes data, there is no new code to test.
- The first run has no saved GitHub copy. If GitHub failed exactly then, those sections would be
  skipped until the next run.
