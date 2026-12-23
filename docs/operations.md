# Operations

How the site is published, watched and brought back when something goes wrong.

## Publishing

A push to `main` runs every test, publishes the site and checks it online. It also runs every
6 hours to refresh the GitHub data. A change can be seen before that by opening a pull request:
CI attaches the complete site as `site`. Unzip it and open it with `npx vite preview --outDir <folder>`.

## When an alert arrives

The Monitor workflow checks the site every hour. If it fails three times in a row it opens the issue
"The site has a problem", and closes it when the site is back.

1. Read which check failed in the issue.
2. If it started after a change, do a rollback.
3. If the data is old, look at the last runs of "Publish site".
4. If everything fails, look at https://www.githubstatus.com.

## Rollback

1. Actions, Rollback, Run workflow. With the field empty it goes back to the last good version.
   It takes about a minute, because nothing is built. Versions are kept for 30 days.
2. Revert the bad change in `main` (`git revert <commit>`). If not, the next publish brings it back.

## Backup and restore

There is no database. The content is in `data/` and the history is in git, so every clone is a full
backup. The GitHub data is collected again on each run.

To restore the site from nothing: clone the repository, follow "Run it" in the README and push.
Tested on 2026-12-23 from a clean clone: the CV files came out identical in the three languages.

## Secrets

There are none to keep or rotate. The only token is the `GITHUB_TOKEN` that Actions creates for each
run and that expires with it. GitHub blocks a push that contains a known kind of key.

## Visits, errors and speed

They are off until there is an account at https://www.goatcounter.com. Then, in the repository:
Settings, Secrets and variables, Actions, Variables, new variable `GOATCOUNTER` with the name of the
account, and run "Publish site". Errors show up as events that start with `error:` and loading times
as `speed:`.
