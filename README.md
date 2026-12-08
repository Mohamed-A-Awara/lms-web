# lms-web

The front end for Northlight, a learning platform. React and TypeScript against the
[lms-api](https://github.com/Mohamed-A-Awara/lms-api) backend.

**Live demo:** https://mohamed-a-awara.github.io/lms-web/

The demo runs on an in-browser dataset so it works on static hosting with no server.
Sign in as a student, an instructor or an admin to see all three sides.

## What it does

- Browse and search the published catalog, newest first, with each course's price
- Read lessons in order and tick them off; progress is saved per course
- Buy a paid course offline: pick how you will pay, get an order with a reference code, and watch its status. A pending order keeps the course locked; a confirmed one opens it
- **My orders**: the reference code, amount, method and status of every order, and cancel a pending one
- Assignments: due date, points and your own submission on the course page. Upload a PDF, Word file, text, zip or an image up to 10 MB with a note, and replace it later
- Teaching side: create assignments for a course, read every submission with the student's name, and grade it out of the maximum with feedback
- A student dashboard that lists what is due across every course
- An admin console at `/admin`: platform totals, a users table with a role change, a courses table with students and revenue, and an orders table where a pending order is confirmed
- Quizzes with a time limit: the instructor writes multiple-choice and true/false questions, the student answers against a countdown and confirms before submitting, and the server grades it and marks the wrong answers
- Arabic and English, with a real right-to-left layout

## Stack

| Layer | Choice |
| --- | --- |
| Framework | React 18 |
| Language | TypeScript (strict) |
| Build | Vite 5 |
| Styling | Tailwind CSS, one accent colour, no component library |
| Routing | React Router 6 |
| Data | A small typed client over `fetch`, with normalisers at the edge |
| Languages | A typed dictionary per language behind one context, no i18n library |
| Hosting | GitHub Pages via GitHub Actions |

## Run locally

```bash
npm install
npm run dev                      # against the API at VITE_API_URL
VITE_DEMO_MODE=true npm run dev  # against the in-browser sample data
```

Set `VITE_API_URL` to a running lms-api. Set `VITE_DEMO_MODE=true` to run the same
components against `src/lib/demo.ts` instead, which is how the public demo is built.

## Two languages, one dictionary

`src/lib/i18n/en.ts` is the source of truth: every visible string lives there, and
`src/lib/i18n/ar.ts` is typed against it, so adding an English key without an Arabic one
fails the typecheck. `useI18n()` returns `t`, `tn`, `money`, `date`, `dateTime` and
`dueState`.

- **Direction is on the document, not in components.** The provider sets `lang` and `dir`
  on `<html>`, and the layout uses logical properties (`ms-`, `me-`, `ps-`, `text-start`,
  `start-`, `end-`) so the two directions come from one set of classes. Icons that point
  somewhere use `rtl:rotate-180`.
- **Plurals are real.** Arabic has six forms; `tn('count.lessons', 3)` picks the right one
  through `Intl.PluralRules` instead of gluing a number to a noun.
- **Content keeps its own direction.** Course titles, descriptions and assignment
  instructions carry `dir="auto"`, so English content inside an Arabic interface reads
  left to right instead of dragging its full stop to the wrong end.
- **Money is written as `1,200 EGP`.** A symbol like `E£` reorders badly in an RTL line;
  the code reads the same in both languages.

## Offline payments

Stripe does not operate in Egypt, so a card checkout would be a dead end. The flow is the
one the centre actually uses:

1. The student picks a method (Vodafone Cash, InstaPay, bank transfer, cash at the centre,
   or another way) and gets an order with a reference code on screen.
2. They send the money with that code in the note. The course stays locked.
3. An admin confirms the order in `/admin`, which marks it paid and enrolls the student.

The state machine is `pending → paid` or `pending → cancelled`, and the course page reads
it: pending shows the code and a cancel button, paid shows the course open.

## Assignments

The instructor sets the work (title, instructions, due date, points). The student uploads
one file with an optional note; replacing it clears the grade, because the old mark no
longer describes the new file. Size and type are checked in the component before anything
is sent, so the failure shows up next to the field.

In the demo the file is not stored: `demo.ts` keeps the name, size and type, which is
enough to exercise the screens.

## Quizzes

One quiz per course, written by the course owner: multiple-choice and true/false
questions, a passing score and a time limit. A student answers one question at a
time, moves around with the question strip, and confirms before submitting. The
paper is graded on the server.

- `GET /courses/:courseId/quizzes` is the summary list both sides read (id, title,
  passing score, time limit, question count). Questions come from
  `GET /quizzes/:quizId`, and a student's copy has no `correctIndex` in it.
- `POST /quizzes/:quizId/attempts` opens an attempt and returns its `expiresAt`.
  Called again it hands back the open attempt with the original deadline, so
  leaving the page does not buy extra time.
- `POST /quizzes/:quizId/attempts/:attemptId/submit` grades on the server and
  returns the marked paper: `review` carries each question's answer, the correct
  index and whether it was right, plus `expired` when the clock had run out.
- `GET /quizzes/:quizId/attempts/me` feeds the history on the course page.

The countdown is a guide, not the authority. The server ends an expired attempt
and grades what arrived, and the result says the time ran out instead of
pretending the student submitted on time. Passing a quiz is recorded on the
enrollment (`passedQuizIds`), which is what the course page reads.

Demo mode seeds a quiz with a time limit and a past attempt, and grades a demo
attempt in the browser the same way, so the whole flow runs on the static site.

## Certificates

A certificate exists per student per course and is issued automatically when
their progress on that course reaches 100%.

- `GET /certificates/me` feeds the dashboard section and the card on a finished
  course page.
- `GET /certificates/:id/pdf` needs the bearer token, so the PDF is fetched as a
  blob and saved (`src/lib/certificates.ts`), never opened through a plain href.
- `GET /certificates/:code` is public, which is what `/verify/:code` renders: a
  page a stranger can open from the code printed on the PDF, and print, with no
  account. An unknown code shows the 404 state rather than an error.

Demo mode seeds two certificates for the demo student and issues one the moment
a course reaches 100% in the demo, so the flow is visible on the static site.

## Live notifications

The bell in the header is fed by a Socket.IO connection to the same origin as
`VITE_API_URL`, handshaking with the access token:

```ts
io(apiBaseUrl, { auth: { token: accessToken } })
```

One provider (`src/lib/notifications.tsx`) owns the socket, the list and the
unread count. It connects only while someone is signed in, disconnects on sign
out, and re-handshakes with a fresh token when the server rejects the current
one. Components read from the provider and never touch the transport.

Four events arrive on the `notification` channel: `assignment.created`,
`submission.received`, `submission.graded` and `order.confirmed`. Each payload's
`data` is typed per event, so a row builds its own sentence from the dictionary
instead of guessing at the shape. The list also loads from
`GET /notifications?limit=20` on sign-in, and rows mark themselves read through
`POST /notifications/:id/read` or `POST /notifications/read-all`.

Demo mode has no server, so the demo actions that would trigger an event in
production (confirming an order, grading a submission, creating an assignment)
push into the same list. Same provider, same components, same toast.

## How the API layer is put together

`src/lib/api.ts` defines one `Client` interface. Two implementations satisfy it: an HTTP
client and an in-browser demo. Components import `api` and never know which one they got,
so the demo cannot drift into a different app.

Responses are normalised once, at that boundary: no component knows about `_id`, a
populated instructor field, or a quiz that arrives with or without its answer key.

The orders, assignments and admin paths are grouped in one block in that file
(`/orders`, `/courses/:id/assignments`, `/submissions/:id/grade`, `/admin/overview`, …) so
a change on the server is a change in one place.

## Decisions worth knowing

- **The answer key never reaches a student's browser.** Grading is a server job; the
  client only sends the chosen option indexes.
- **Loading, error, empty and ready are all drawn.** `useAsync` tracks them, so no screen
  falls back to a blank div while it waits.
- **One accent colour.** Brand green marks the one thing you should look at; everything
  else is ink, surface and line.
- **Progress is derived, never stored twice.** The lesson list is the truth; the bar is
  computed from it.
- **The buy panel is drawn twice.** Beside the lessons on a wide screen, and directly under
  the title on a phone, where the sidebar would otherwise sit below the whole lesson list.
- **Seven columns do not fit a phone.** Orders are a card list below `md` and a table
  above it; the wider tables scroll sideways with a minimum width instead of crushing.
- **The demo is a first-class build.** `VITE_DEMO_MODE` swaps the client, not the UI, so
  the deployed demo exercises the same components as the real app.

## Structure

```
src/
  components/    layout, language switch, notification bell, certificates, quizzes, course card, assignments, UI primitives
  lib/           api client, auth, i18n + dictionaries, notifications, certificates, types, demo data
  pages/         landing, catalog, course, quiz, dashboard, orders, teaching, admin, auth
```

## Next

A real payment provider behind the same order table, and an email mirror of the in-app
notifications for people who are not looking at the tab.
