# lms-web

The front end for Northlight, a learning platform. React and TypeScript against the
[lms-api](https://github.com/Mohamed-A-Awara/lms-api) backend.

**Live demo:** https://mohamed-a-awara.github.io/lms-web/

The demo runs on an in-browser dataset so it works on static hosting with no server.
Sign in as a student or as an instructor to see both sides.

## What it does

- Browse and search the published catalog, newest first
- Read lessons in order and tick them off; progress is saved per course
- Take a quiz and get graded immediately: score, percentage, pass or fail
- A student dashboard with average progress across everything they are enrolled in
- An instructor dashboard: roster with each student's progress, plus attempts, pass rate and average score per course
- Correct answers are only ever sent to the course owner, never to a student
- An instructor can create a course, add lessons, build a quiz question by question, and publish when it is ready

## Stack

| Layer | Choice |
| --- | --- |
| Framework | React 18 |
| Language | TypeScript (strict) |
| Build | Vite 5 |
| Styling | Tailwind CSS, one accent colour, no component library |
| Routing | React Router 6 |
| Data | A small typed client over `fetch`, with normalisers at the edge |
| Hosting | GitHub Pages via GitHub Actions |

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Point `VITE_API_URL` at a running lms-api. To run the app against the bundled
sample data instead, set `VITE_DEMO_MODE=true`.

## How the API layer is put together

`src/lib/api.ts` defines one `Client` interface. Two implementations satisfy it: an
HTTP client and an in-browser demo. Components import `api` and never know which one
they got, so the demo cannot drift into a different app.

Responses are normalised once, at that boundary: no component knows about `_id`, a
populated instructor field, or a quiz that arrives with or without its answer key.

## Decisions worth knowing

- **The answer key never reaches a student's browser.** Grading is a server job; the
  client only sends the chosen option indexes.
- **Loading, error, empty and ready are all drawn.** `useAsync` tracks them, so no
  screen falls back to a blank div while it waits.
- **One accent colour.** Brand green marks the one thing you should look at; everything
  else is ink, surface and line.
- **Progress is derived, never stored twice.** The lesson list is the truth; the bar is
  computed from it.
- **The demo is a first-class build.** `VITE_DEMO_MODE` swaps the client, not the UI, so
  the deployed demo exercises the same components as the real app.

## Structure

```
src/
  components/    layout, course card, small UI primitives
  lib/           api client, auth context, async hook, types, demo dataset
  pages/         landing, catalog, course, quiz, dashboard, teaching, auth
```

## Next

Per-question feedback on the quiz review screen once the API returns it, and a
lightweight draft autosave in the lesson editor.
