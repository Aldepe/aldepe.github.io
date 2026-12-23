# ADR-0022: Quality gates, monitoring and visit counts

- **Status:** Accepted
- **Date:** 2026-12-23
- **Changes:** ADR-0012 (the publish workflow now runs the tests)

## Context

Tests and publishing ran side by side, so a change that failed its tests was published anyway.
Nobody was told if the site went down, and there was no way to know if anyone visits it.

## Options

| Topic | Chosen | Other options | Why |
|---|---|---|---|
| When to publish | **Only after every test passes** | Side by side, as before | A broken site never goes online. A publish takes a few minutes more. |
| Browser tests | **Playwright** | Cypress, tests by hand | One tool for Chromium, Firefox, Safari's engine, phones and slow networks. |
| Regression | **Compare the structure and text of each section** | Compare screenshots | Screenshots change with every system font. The text copy is the same everywhere and easy to read in a review. |
| Look before merging | **The complete site, tested and attached to the pull request** | Netlify or Cloudflare previews | No other account or service. The cost is no public address for each change. |
| Uptime and alerts | **An hourly GitHub Action that opens an issue** | UptimeRobot, Better Stack | No new account, and the email comes from GitHub. It is not to the minute, which is fine for a CV. |
| Visits, errors and speed | **GoatCounter** | Google Analytics, Sentry, nothing | Free for personal use and without cookies, so there is no consent banner in front of the site. |
| Domain | **aldepe.github.io** | A domain of my own | Free, already on my CV and with HTTPS included. |

## Consequences

- A scheduled run tests only one browser, because it brings new data and no new code.
- Counting stays off until the repository variable `GOATCOUNTER` has the name of the account.
- GitHub pauses scheduled workflows after 60 days without commits and sends an email. They are
  turned on again by hand.
