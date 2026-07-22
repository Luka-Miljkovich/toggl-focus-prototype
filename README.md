# Toggl Focus — Log Time Redesign Prototype

Frontend-only prototype rebuilding the **log-time interaction** (creating and
editing calendar time entries) in Toggl Focus / Toggl 2.0, for the Senior PM
take-home. One surface, five fixes, serving both target personas (independent
contractors and freelancers) in week one.

## The five fixes

1. **Typeable, masked time input** — type digits only (`0520` → `5:20 PM`);
   the colon and AM/PM are handled automatically, never typed.
2. **Editable start time on a running entry** — start a timer, realize you
   began earlier, fix the start retroactively without deleting anything.
   The seeded in-progress entry (today's column, pulsing dot) demos this.
3. **Subtasks on the calendar card** — progress chip (e.g. `1/3`) right on the
   card; the card expands in place to check items off. No drilling through
   Task details → Subtasks.
4. **Project gates the task list** — the task picker is always filtered to
   the selected project, and clicking Task with no project steers you into
   the project picker first. *(Assumption flagged in the write-up: whether
   today's edit popup already filters tasks by project was not verifiable;
   built as if it should.)*
5. **Task name as the headline** — the structured Task/Project pills lead the
   popup; free-text description is demoted to a clearly secondary box below.
   Calendar cards title by task name too.

One consistent compact popup, anchored next to the clicked card, handles both
**creating** (drag or click on empty grid) and **editing** (click a card) —
the real product ships two different surfaces. While a timer runs, its start
time is also editable right in the top bar next to the counter, and the
counter follows.

## Stack

Vite + React + TypeScript + Tailwind CSS 4. No backend, no auth, no routing —
all data is React state seeded with a realistic mock week. Refreshing resets.

A small **demo clock** keeps the seeded in-progress entry on the visible grid:
real time is used when it's between 2:00–5:30 PM locally, otherwise the clock
anchors to 2:30 PM (still ticking live), so the demo reads correctly whenever
the link is opened.

## Run locally

```
npm install
npm run dev
```

## Deploy (single command)

```
npm run build && npx vercel --prod
```

Vercel auto-detects Vite and serves `dist/`. First run will prompt a browser
login and project link. (Netlify equivalent: `npm run build && npx netlify-cli
deploy --prod --dir=dist`.)
