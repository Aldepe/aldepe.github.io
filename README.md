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
docs/       Architecture decision records and problems solved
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

## About the use of AI

I used AI tools as an assistant while building this project. The design decisions,
the review of every change and the final result are mine.

## License

The source code is under the [MIT License](LICENSE).

The personal content in `data/` (my CV and texts) is not covered by that license.
All rights are reserved for it, so please do not reuse it.
