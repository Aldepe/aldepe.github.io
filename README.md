# aldepe.github.io

My personal site and CV, built as a small but complete backend project.

The site is live at **https://aldepe.github.io**.

## What it is

A Spring Boot application reads my CV, my GitHub activity and a list of my LinkedIn posts,
and turns them into data that a static frontend shows with a retro fantasy RPG look.

The backend does not run on a server all the time. A scheduled GitHub Action starts it,
collects fresh data, writes it as JSON files and publishes the site to GitHub Pages.
That keeps the site free, always online and up to date every few hours.

## Repository layout

```
backend/    Spring Boot application (Java 21, Maven)
frontend/   Static site (HTML, CSS, JavaScript)
data/       My CV in JSON Resume format and the list of LinkedIn posts
docs/       Architecture decision records
```

## Status

Work in progress. The design decisions are written down in [docs/decisions](docs/decisions).

## About the use of AI

I used AI tools as an assistant while building this project. The design decisions,
the review of every change and the final result are mine.

## License

The source code is under the [MIT License](LICENSE).

The personal content in `data/` (my CV, texts and post list) is not covered by that license.
All rights are reserved for it, so please do not reuse it.
