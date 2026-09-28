# Batch C manual checklist

Automated E2E (Playwright, headless Chromium, production build) already covers:
first launch → wizard → dashboard · practice → heatmap/streak/Mistake Book ·
10-question mock with mid-test refresh (score = correct×4 − incorrect) ·
reload persistence · export → reset → import → restored ·
offline reload with no network · axe a11y scan (no serious/critical) on
login + 8 pages · console error/warning scan · 390px no-overflow check.
13/13 pass (5 flows + offline on preview; a11y + console + responsive on dev).

This checklist covers what automation can't: look, feel, themes, keyboard,
PWA installability, and the long tail of Batch C features. Work top to bottom
in one sitting; each item states the expected result.

## Auth & first launch
- [ ] Fresh profile → login screen shows; wrong password gives the generic
      "Invalid username or password" (never says which half was wrong).
- [ ] Log in with `abdulrehman` + the default password → amber nudge banner
      appears ("You're using the default password").
- [ ] Change it now → set a new password, reload, old password fails,
      new one works.
- [ ] Reload mid-session → still signed in (session token persists).

## Setup wizard (7 steps)
- [ ] Step 1 requires a display name; Continue is blocked when empty.
- [ ] Walk all 7 steps (exam goals, prep level, study rhythm, daily targets,
      subject confidence, review) → "Start preparing" lands on the dashboard
      greeting you by name.
- [ ] Fresh profile again: type a name, then "Skip for now" → dashboard with
      sensible defaults, no errors.

## Dashboard
- [ ] Greeting matches time of day; date line shows today.
- [ ] After answering 10+ practice questions: heatmap cell for today lights
      up (hover shows "10 questions"), streak card reads "1 day now",
      Questions card reads 10.
- [ ] Answer nothing for a day (or check tomorrow): streak shows the
      zero-guilt "Welcome back" line, not a scolding.
- [ ] Recommendations panel suggests weak chapters / due revision / mocks.

## Practice
- [ ] Each mode starts: Practice (feedback after every question), Exam
      (no feedback until the end), Timed (60s/question), Rapid Fire
      (30s, auto-advance).
- [ ] Keyboard: `1–4`/`A–D` select, `Enter` submits/advances, `S` bookmarks.
- [ ] Wrong answers appear in Mistake Book automatically.
- [ ] Question bank tab: filters work, pagination works.

## PYQ vault
- [ ] Empty state is friendly (no fake questions); documented JSON import
      is reachable and a valid import file loads.

## Mock tests
- [ ] Custom mock (e.g. 10 questions) builds from the bank; timer counts
      down; palette shows visited/answered/marked states.
- [ ] Refresh mid-test → same URL, answers preserved.
- [ ] Submit → confirmation dialog → result page: score = correct×4 −
      incorrect; subject/difficulty breakdowns; question review.
- [ ] Full 180-question / 180-minute pattern still config-driven.

## Flashcards / Revision / Diagrams
- [ ] Review a due card: Again/Hard/Good/Easy reschedules per SM-2;
      card returns at the right interval.
- [ ] Quick revision session completes and logs study time + revision count.
- [ ] Diagrams browse renders (SVG/Lucide, no emoji).

## Mistakes / Saved / Notes
- [ ] Mistake Book: filter by category, resolve a mistake, "practice mistakes"
      session draws from unresolved ones.
- [ ] Saved: bookmarked questions/notes collect here.
- [ ] Notes: create, edit, and the `?new=1` / `?note=<id>` deep links work.

## Analytics (all ranges: 7/30/90 days, all time)
- [ ] Nine metric cards populate; charts render with no console errors.
- [ ] Heatmap + streak card; achievements unlock with a toast
      (e.g. "First mock" after completing a mock).
- [ ] Weak-topic actions link into practice/PYQ/revision.

## Planner / Focus / Calendar
- [ ] Create/complete/carry/delete a task; deep links open the right page.
- [ ] Focus timer: 25/5 preset runs, completes a block, logs study time;
      early stop asks for confirmation.
- [ ] Calendar month grid shows intensity + task markers; day detail is right.

## Search & command palette
- [ ] `Ctrl+K`/`⌘K` opens; typing finds questions, notes, flashcards, etc.
- [ ] Arrow keys + Enter navigate; Esc closes; focus returns to the trigger.
- [ ] Commands (start focus timer, new note, …) all work.

## Appearance & accessibility
- [ ] Light / Dark / System themes all render cleanly (no invisible text).
- [ ] With the OS "reduce motion" setting: animations are calm/disabled.
- [ ] Tab through the dashboard and a practice session: every control is
      reachable with a visible focus ring; screen-reader labels make sense.
- [ ] Zoom to 200%: layout holds, no overlapping text.

## PWA & offline
- [ ] Install prompt (or manual install) works; app opens standalone.
- [ ] Offline reload is automated (e2e/offline.spec.ts on preview); manually
      verify once on a real device: airplane mode → reload → data is there.
- [ ] Revisit after a new build: the update applies on next launch.

## Settings
- [ ] Account (display name, password change), Exam (target year/score),
      Study (daily goals, out-of-syllabus toggle), Appearance (theme).
- [ ] Data: export downloads a JSON backup; importing a damaged file shows
      clear errors; reset asks for explicit confirmation first.
- [ ] Toggling "include out-of-syllabus" hides/shows Potentiometer and
      Digestion and Absorption everywhere (practice, mocks, analytics).

If anything looks off, screenshot it and tell me the step number.
