# aldepe.github.io

My personal site and CV, built as a small but complete backend project.

The site is live at **https://aldepe.github.io**.

## What it is

A Spring Boot application reads my CV and my GitHub activity and turns them into data for a
static frontend. The site opens with a 3D intro made with three.js, and ends on a glossy desktop
in the style of the 2000s where each section opens in a window. It is in English, Catalan and Spanish.

The backend does not run on a server all the time. A scheduled GitHub Action starts it,
collects fresh data, writes it as JSON files and publishes the site to GitHub Pages.
That keeps the site free, always online and up to date every few hours.

## Repository layout

```
backend/    Spring Boot application (Java 21, Maven)
frontend/   Static site (HTML, CSS, JavaScript)
data/       My CV in JSON Resume format and the project descriptions, in three languages
scripts/    Checks of the live site and of the libraries
docs/       Architecture decision records, operations and problems solved
```

## Run it

```
cd backend
./mvnw package
java -jar target/portfolio-0.1.0-SNAPSHOT.jar --spring.profiles.active=export

cd ../frontend
npm ci
npm run dev
```

The first part writes the data to `build/site`. The second one opens the site with it.
Set `GITHUB_TOKEN` to get the contribution calendar too.

The API is documented at https://aldepe.github.io/docs/ and the design decisions in
[docs/decisions](docs/decisions).

## Test it

```
cd backend && ./mvnw verify

cd frontend
npm test                  # units
npm run build && cp -r dist/. ../build/site/
npx playwright install    # only the first time
npm run test:e2e          # browsers, phones, accessibility and slow network
```

The browser tests need the data that the export writes to `build/site`. Nothing is published until
all of them pass. How the site is watched, rolled back and restored is in [docs/operations.md](docs/operations.md).

## About the use of AI

I used AI tools as an assistant while building this project. The design decisions,
the review of every change and the final result are mine.

## License

The source code is under the [MIT License](LICENSE).

The personal content in `data/` (my CV and texts) is not covered by that license.
All rights are reserved for it, so please do not reuse it.
