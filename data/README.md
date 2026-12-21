# Site data

These files are the input for the backend. Editing them and pushing to `main` updates the site
on the next build.

## resume.json

My CV in [JSON Resume](https://jsonresume.org/schema) format. See ADR-0002.

## linkedin-posts.json

My public LinkedIn posts. This file is generated, do not edit it by hand. See ADR-0011.

To update it:

1. On LinkedIn go to *Settings > Data privacy > Get a copy of your data*, pick *Posts* and request the archive.
2. Unzip it and copy `Shares.csv` to `data/private/` (git ignores that folder).
3. From `backend/` run:

   ```
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=import
   ```

4. Check the summary it prints and commit `data/linkedin-posts.json`.
