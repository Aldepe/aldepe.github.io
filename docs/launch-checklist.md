# Launch checklist

What a site should have before it is shown to people, and how this one stands. Reviewed on 2026-12-23.

## Done

| Item | Where |
|---|---|
| CI/CD | `ci.yml` and `publish.yml`. Nothing is published without passing the tests. |
| Unit tests | JUnit in `backend/src/test`, Vitest in `frontend/tests/unit` |
| Smoke tests | `smoke.spec.js` and `intro.spec.js`, and `scripts/check-site.js` after each publish |
| Regression tests | `regression.spec.js` compares every section with a saved copy |
| Several devices | Chromium, Firefox and WebKit, as computer, Android, iPhone and iPad |
| Slow networks | `slow-network.spec.js`, and a lighter character on slow connections |
| Accessibility | WCAG 2.1 AA rules checked with axe on every section and page |
| SEO and AEO | Structured data, CV as plain text, `sitemap.xml`, `robots.txt`, `llms.txt` |
| Share image and favicon | `og.jpg`, `favicon.svg` |
| Images | WebP, at the size they are shown. `check-weight.js` sets limits. |
| 404, error, empty and loading states | `404.html`, first screen, retry button in each window |
| Privacy policy and terms | `/privacy/` in three languages |
| Uptime and alerts | `monitor.yml`, every hour |
| Rollback, backup and restore | [operations.md](operations.md). The restore was tested. |
| Dependency audit | npm audit and OSV on each run, Dependabot every month |
| Access to the endpoints | Public and read only by design. `ApiIsReadOnlyTest` keeps it that way. |
| Secrets | None in the repository or its history |
| Logging | SLF4J in the backend, kept in the log of each run |
| Caching | GitHub answers with ETag and Caffeine. File names change with their content. |
| Domain and SSL | `aldepe.github.io` with HTTPS forced |
| Staging | The complete site, tested and attached to each pull request |

## Ready, waiting for an account

Analytics, error tracking and real speed measures, with GoatCounter.

## Does not apply

| Item | Why |
|---|---|
| Spend caps and billing alerts | Nothing here costs money or has a card behind it. |
| Rate limiting | The published site is static files and GitHub's network protects it. Calls to GitHub are cached and retried with care. |
| Database backup | There is no database. |
| Rotating leaked keys | None has leaked. |
| Email authentication (SPF, DKIM, DMARC) | The site sends no email and has no domain of its own. |
| Evals, prompt injection, model fallback, token limits | The site does not call any AI model. |
| Cookie consent | There are no cookies. The browser only remembers the language and the sound. |
| Deleting accounts, password reset, email verification | There are no accounts. |
| Error page 500 | There is no server that can fail. If a file does not arrive, the first screen says so. |
