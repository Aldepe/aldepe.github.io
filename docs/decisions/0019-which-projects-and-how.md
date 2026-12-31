# ADR-0019: Which projects are shown, and with what picture

- **Status:** Accepted. The cards are replaced by the carousel of ADR-0028
- **Date:** 2026-12-22

## Context

ADR-0017 turns Projects into cards with a real screenshot and a description written from reading the
code. I have 17 public repositories. Some are empty or untouched templates, some are university practice,
and a few are apps for my friends that keep their data in Supabase.

## Decision

**What is shown.** Ten main projects as cards, in this order: this website, workout-api, workout-web,
workout-lab, Aldepe VTT, Archivo Infernal, the game night calendar, Aldepe Cards, alea-pokemon and
Habit-Tracker. Below them, a short "From university" list: car_app, cucumber-lasalle-cantame,
Practice_P1 and Modelos_de_Desarrollo_Software. DreamWalkers, Distributed-Architecture-Projects and
habit_tracker are left out because they are empty or a bare template.

The order and the list live in `github.featured` (backend). The descriptions, in three languages, live in
`data/repositories.json`. What only the page needs (group, a nicer title, live link, picture) lives in
`frontend/src/windows/projects.js`.

**The calendar's name.** Its repository has a rude word in the name, so the card calls it "Game night
calendar" and the picture leaves the header out. The link still goes to the real repository.

**Pictures.** Each project was run for real and captured:

- The four apps for friends ran locally in their demo mode, with no Supabase connection, so no real data
  from my friends appears.
- workout-web and workout-lab ran on the local Docker stack with a made-up user and made-up workouts.
- Projects without a screen (workout-api, alea-pokemon) show a real request and its real answer next to
  the package tree. Habit-Tracker only answers "Hello World" over HTTP, so it shows its code.

**Live links.** Only for sites that answer today. Archivo Infernal and the calendar are published on Pages
but answer 404 right now, so their cards have no live button until they work again.

**Added on 2026-12-31.** Taverna, Rumbo and Ostraka, before this website and next to the shop accounts:
they are what I am working on now. Taverna has two repositories and one card, with a link to each.
Rumbo is private (ADR-0025). Its picture uses the made-up person of its tests, and the one of Ostraka
its public demo.

## Consequences

- A new repository does not appear until I add it to `github.featured` and write its description.
- Pictures are static and can get old; they are retaken by hand when a project changes a lot.
- Writing the descriptions meant reading every repository. Where the code did not do what a sentence
  claimed (alea-pokemon's cache does not speed anything up), the sentence was dropped.
