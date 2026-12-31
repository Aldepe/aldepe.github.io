# ADR-0030: What I am like, with a fact next to each quality

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

About me says what I have done and how I work with the business side, but not what I am like. Somebody who is not from
this world read the site and missed three things: perseverance, imagination and curiosity. Alone, those words are in
every CV, so each one needs something that shows it.

## Options

| Option | For | Against |
|---|---|---|
| One more sentence in About me | Quiet and natural. | At the end of the text, where few people get. |
| **Three cards in About me, after the first lines** | **In sight as soon as the site opens, also on a laptop.** | **About me gets a bit longer.** |
| A new section, "How I work" | Room for more, with a link to the proof of each one. | It has to be opened. With eight icons the last one goes to another column. |

## Decision

The three cards. Each one has a quality and one fact that can be checked in the CV or in Projects.

The same person found two more things. The die of the intro shouted "Fumble!" in red over my head when it showed a 1, next
to my name: now it says "Oops!" in blue. And "trabajar con negocio" is only understood by people who work in this.

## Consequences

- The cards are texts of the site (`content.js`), in the three languages, and not data of the CV.
- If a project or a study of the cards changes, they have to be changed by hand.
