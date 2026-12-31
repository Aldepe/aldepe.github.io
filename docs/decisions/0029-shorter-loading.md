# ADR-0029: A shorter loading screen for the intro

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

On a first visit the loading screen of the intro lasted about 7 seconds on my laptop, one more than before
ADR-0028. I measured each step instead of guessing. The files were there in the first second. The rest was things
that waited in line for each other:

| What | Time |
|---|---|
| The graphics card prepared its programs when everything else was already built, and the page only waited | 2.3 s |
| The first drawing made some programs again, because the bones came as bytes, and others for the first time | 1.2 s |
| The reflections of the sky prepared theirs one by one, with the page stopped | 0.65 s |
| My photo was cleaned pixel by pixel on every visit, always with the same result | 0.45 s |
| The scene waited for the background of the desktop before building anything | 0.4 s |
| The sound was made ready with everything else stopped | 0.3 s |

## Options

| Option | For | Against |
|---|---|---|
| Less detail in the scene | Easy. | It is seen, and the waiting in line would still be there. |
| Start the journey earlier, inside the clouds, and load the rest behind them | The wait looks like part of the intro. | The picture would move in jumps on most computers: they are busy at that moment. |
| Save the hair and the beard in the file of the character too | Half a second less of work. | 400 kB more to download. |
| **Do the same things in another order, and before publishing what never changes** | **Nothing changes on the screen.** | **The order of the steps matters now, so it needs tests.** |

## Decision

- **Each part is asked for as soon as it exists.** The graphics card gets its programs ready apart, while the page
  builds the next part and the file of the character arrives. Nobody waits until the end (`prepare` in `scene.js`).
- **What draws by itself is rehearsed.** The reflections, the glow and the water go through their steps without
  drawing, only to ask for what they need (`rehearse`). This way it does not depend on how three.js does them.
- **No questions while it is busy.** Asking the graphics card for a value stops the page until it answers. The
  background gets all its values in one block, so it does not ask where they are.
- **The photo is made ready before publishing** (`npm run bake:face`), like the clouds.
- **Fewer big programs**, from 20 to 13. The simple things of the desk share one, with a white picture and almost no
  varnish on the ones that had none.
- **The sound is made ready while the graphics card works**, when there is nothing else to do.

## Consequences

On my laptop, that has no separate graphics card, at 1440x810. Several visits to each version, by turns, and the
one in the middle:

| The loading screen lasts | Before | Now |
|---|---|---|
| On a first visit | 7.5 s | 4.3 s |
| On a first visit, the phone version | 6.1 s | 3.8 s |
| When coming back | 3.0 s | 2.2 s |

- Drawing each picture costs the same.
- I compared eight moments of the intro before and after, with the time stopped. The only differences are bubbles
  and wings that are one frame ahead.
- A link straight to a section downloads half: 145 kB, from 292. The big photo was also the small one of the
  Start menu.
- I also tried asking for the desk before the land. With the computer busy it was slower, so it is not there.
- A test counts the programs and the questions asked too early (`intro.spec.js`), so this does not come back.
