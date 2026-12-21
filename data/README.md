# Site data

These files are the input for the backend. Editing them and pushing to `main` updates the site
on the next build.

## resume.json

My CV in [JSON Resume](https://jsonresume.org/schema) format. See ADR-0002.

## linkedin-posts.json

The LinkedIn posts shown on the site. See ADR-0003. To add one, copy the post link from LinkedIn
("Copy link to post") and add an entry:

```json
{
  "url": "https://www.linkedin.com/posts/...",
  "publishedOn": "2026-12-21",
  "summary": "One or two lines about the post."
}
```

The order in the file does not matter. The backend sorts posts by date.
