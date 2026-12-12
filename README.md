# ADHVENTURE: Sprint 1

ADHVENTURE is a web-based game that helps parents see early signs of attention
difficulties in children aged 6 to 12. It is a screening and awareness aid, not a
diagnostic tool.

Senior Project, Software Engineering Department, University of Jeddah.

## What Sprint 1 delivers

- **Child profiles:** the parent adds a child with a name and an age of 6 to 12.
  Input is checked in the browser and again on the server. The parent can also
  delete a profile, together with all of its results.
- **Star Catcher (Reaction-Time mini-game):** a short story and instructions, a
  3-star practice round, and a 20-star session. Every response is recorded as a
  HIT, OMISSION (missed) or COMMISSION (pressed too early).
- **Adaptive difficulty:** the level goes up when the success rate over the last
  10 stars is above 80%, and down when it is below 70%.
- **Results page:** accuracy, mean response time, response variability, missed and
  early presses, final level, a chart of response times, the session history, and
  the screening disclaimer.

Planned for later sprints: Firebase login, the Working-Memory and Go/No-Go
mini-games, the attention summary, and the PDF report.

## Run it

Requires Node.js 18 or newer.

```bash
npm install
npm start          # http://localhost:3000
```

Data is saved in `data/db.json`. In Sprint 2 this is replaced by Cloud Firestore.

## Test it

```bash
npm test                                     # 24 unit + 7 integration tests
python3 tests/acceptance/acceptance_test.py  # 6 acceptance tests (server must be running)
```

The acceptance tests need Playwright for Python:
`pip install playwright && playwright install chromium`.

## Project structure

```
server.js                      starts the server
src/app.js                     Express routes, validation, error handling
src/store.js                   JSON file storage (Sprint 1)
public/index.html              My Children page
public/game.html               Star Catcher mini-game
public/results.html            Results page
public/js/game/                MiniGame, ReactionTimeGame, DifficultyEngine, metrics
public/js/shared/validation.js input rules used by the page and the server
public/js/api.js               fetch wrapper with error handling
tests/unit/                    unit and integration tests (node:test, Supertest)
tests/acceptance/              browser acceptance tests (Playwright)
```
