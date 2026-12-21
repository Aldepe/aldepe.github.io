# ADR-0002: JSON Resume as the source of truth for the CV

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

My CV ends up in several places: this site, a PDF in Spanish and a PDF in English.
Keeping them in sync by hand always goes wrong sooner or later. I need one file that everything else is built from.

## Options

| Option | Good | Bad |
|---|---|---|
| **JSON Resume file in the repo** | Open standard ([jsonresume.org](https://jsonresume.org)) with a published schema. Every change is in git history. | Editing JSON by hand is less comfortable than YAML. |
| Own YAML format | Easy to read and edit. Free to add any field. | Not a standard. I would have to write and maintain the schema. |
| JSON stored in a Gist | Can be edited without touching the repo. | Changes are not in the project history. One more external dependency. |
| Parse the PDF | I only keep the PDF. | Very fragile. Any layout change breaks it. |

## Decision

`data/resume.json` follows the JSON Resume schema. The backend reads it, validates it and maps it
into its own domain model. The site and the PDFs are generated from that model.

Things the standard does not cover, like Spanish and English texts for the same field, go into
fields the schema allows for extensions, so the file stays valid.

## Consequences

- One edit updates the site and both PDFs on the next run.
- The domain model does not depend on the JSON Resume format. The file is read by an adapter,
  so changing the format later only means writing a new adapter.
- Personal data in the file is public. I only include contact details I am happy to share
  (email, LinkedIn and GitHub, not my phone number).
