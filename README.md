# NEET Prep — Personal Command Center

A local-first, offline-ready NEET-UG preparation app for one student.
Study → Practice → Revise → Test → Analyze → Improve → Repeat.

There is no backend and no account server. Everything (attempts, mocks,
flashcards, notes, stats) lives in the browser's IndexedDB on the device.
The build is a static site that installs as a PWA and works offline.

**Features:** full NMC NEET (UG) 2024 syllabus tracker (83 chapters: 28 Physics, 23 Chemistry, 17 Botany, 15 Zoology; 15 built-in practice questions for every chapter; 10 flashcards for every chapter (830 in all) and revision sheets for the 12 starter chapters; PYQs can be imported into any chapter), question engine (8 practice modes), PYQ Vault
(import only), NTA-style mocks (+4 / −1 / 0, 180 Qs, 720 marks), Anki-style
flashcards with Anki (.apkg / text) import, revision, diagrams, mistake book, notes, analytics, streaks with a
weekly freeze, achievements, planner, focus timer, calendar, recommendations,
global search / command palette, and ZIP/JSON backups.

## Running locally

Requires **Node 22+** (pinned in `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:5173
```

Other commands:

```bash
npx tsc -b           # strict typecheck
npx vitest run       # unit + integration tests (fake IndexedDB)
npm run build        # production build + service worker → dist/
npm run preview      # serve the production build (http://localhost:4173)

npx playwright install chromium          # once
npx playwright test                      # E2E against the dev server
E2E_SERVER=preview npx playwright test   # E2E against the production build
```

### First login

On first launch the app seeds a single local user, username `abdulrehman`.
The default password is defined in `src/store/auth.ts`; change it after first
login under **Settings → Account**.
A developer test login, `adnan` (password in `src/store/auth.ts`), is also seeded.
It opens the **same** study data. The app is single-user; it's a second key, not a second profile. The password is stored as a salted SHA-256
hash and is never exported. It is a privacy lock for a shared device, not real
security — anyone with the device's browser profile can read IndexedDB.

## Environment variables

None are required. The app has no API keys or secrets.

`.env.example` contains `VITE_GOOGLE_CLIENT_ID=`, a leftover placeholder from
a Google Drive backup plan that was dropped in favour of ZIP backups. It is
unused and can be left empty. Never commit a real `.env` (it is gitignored).

## Deploying to Cloudflare Pages

1. Push the repo to GitHub.
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**,
   pick the repo.
3. Build settings:
   - Framework preset: **None** (or Vite)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Node version comes from `.nvmrc` (22). If needed, also set the
     environment variable `NODE_VERSION=22`.
4. Deploy. Every push to the main branch redeploys; other branches get preview URLs.

What the repo already handles:

- `public/_headers` → `sw.js`, `index.html` and `manifest.webmanifest` are
  served with `Cache-Control: no-cache` (so each visit checks for a new
  deploy), the manifest gets `Content-Type: application/manifest+json`, and
  content-hashed files under `/assets/` are cached for a year.
- Routing uses `HashRouter`, so no SPA rewrite rules are needed.
- **Updates:** a new deploy never replaces the running app silently. The app
  shows a small "New version available" banner; the new version loads only
  when you click **Reload** (so a mock in progress is never interrupted). The
  app also checks for updates hourly and when it returns to the foreground.

### Deploying from the CLI instead

The live site (`https://neet-prep.pages.dev`) was first deployed this way:

```bash
npm run build
npx wrangler pages deploy dist --project-name neet-prep --branch master
```

`wrangler login` first if needed. To run the E2E suite against the live site:

```bash
E2E_BASE_URL=https://neet-prep.pages.dev npx playwright test
```

To check headers after deploying:

```bash
curl -sI https://<your-project>.pages.dev/sw.js
```

Expect `Cache-Control: no-cache`.

### Alternative: Vercel

Import the repo in Vercel with build command `npm run build` and output
directory `dist`. Vercel ignores `_headers`, so add a `vercel.json`:

```json
{
  "headers": [
    { "source": "/sw.js", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] },
    { "source": "/index.html", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] },
    {
      "source": "/manifest.webmanifest",
      "headers": [
        { "key": "Cache-Control", "value": "no-cache" },
        { "key": "Content-Type", "value": "application/manifest+json" }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    }
  ]
}
```

## Installing as an app (PWA)

Open the deployed URL once while online, then:

- **Android (Chrome):** menu ⋮ → **Install app** (or "Add to Home screen").
- **iPhone / iPad (Safari):** Share → **Add to Home Screen**.
- **Desktop (Chrome / Edge):** the install icon in the address bar, or
  menu → **Install NEET Prep**.

After the first visit the whole app works offline. Data stays on that device
and browser; an installed app and the browser tab on the same device share it,
but a phone and a laptop do not (use backups to move data).

## Spaced repetition

Two things come back on a schedule instead of "whenever":

- **Flashcards** use **Anki's scheduler** (Again / Hard / Good / Easy, keys 1–4; Space flips, then answers Good).
  - New cards go through minute-level learning steps (default 1 min, 10 min), then graduate to a 1-day interval (Easy: 4 days). A missed card is back in minutes, not tomorrow.
  - Reviews grow by ease × interval: Hard ×1.2 (ease −15%), Good ×ease, Easy ×ease×1.3 (ease +15%), with Anki's fuzz and overdue bonus. Ease starts at 250% and never drops below 130%.
  - Forgetting a review card is a lapse: ease −20%, relearning step (10 min), and the interval resets. A card with 8 lapses is flagged a leech.
  - Each answer button shows when the card will return ("1m", "10m", "4d"). Every number above is editable in **Settings → Flashcard scheduling**; the defaults are Anki's.
  - A card counts as mastered once its interval reaches 21 days.
  - Daily limits are real per-day limits: new cards introduced and reviews answered today are counted from the review log, across study sessions.
  - Not implemented from Anki: FSRS, option presets shared between decks (each deck can have its own options), image/audio media and rich text formatting.
- **Mistake Book questions.** A wrong answer makes the mistake due tomorrow. Answer it
  correctly when it is due and it comes back 6 days later, then further out; miss it and it
  returns tomorrow. Two correct answers on separate days still resolves it. The **Mistakes**
  practice mode, the Mistake Book ("N due for review today") and the dashboard all show only
  what is due. Mistakes saved before this feature existed are treated as due immediately.

## Flashcards, Anki style

- **Study:** Space shows the answer (then answers Good), 1–4 rate. Z undoes, E edits, `*` marks, `@` suspends, `!` buries until tomorrow, `-` buries the whole note, Ctrl+1–4 sets a colour flag. Other cards of the same note (a reversed pair, other cloze deletions) are buried after you answer one.
- **Decks:** chapter decks are grouped by subject; imported and own decks form a tree from `Parent::Child` names. Study any level (a subject, a parent deck, one deck).
- **Per-deck options:** Options on a deck's page sets its own daily limits and scheduler options; empty fields follow **Settings → Flashcard scheduling**.
- **Custom study:** raise today's new/review limit, study ahead N days, or review the cards you forgot in the last N days, without changing any setting.
- **Browse** (Flashcards → Browse): search every card with Anki's syntax (`deck:Physics tag:formula is:due prop:ivl>=21 -is:suspended flag:1 "exact phrase"`, `or`, parentheses), sort by any column, select many, then suspend, mark, flag, tag, move, forget (reset to new) or delete. Add cards as Basic, Basic (and reversed) or Cloze (`{{c1::answer}}`; one card per number).
- **Stats** (Flashcards → Stats): today's answers and streak, true retention (young/mature), card counts by state, reviews per day, a 30-day forecast, interval and ease distributions; filter by deck.
- **Leeches:** a card forgotten 8 times is flagged (or suspended, if you choose that in the options).

## Importing flashcards from Anki

**Flashcards → Import from Anki.** In Anki, use *File → Export* and pick either format:

- **Anki Deck Package (.apkg)** (recommended). Decks, Basic / Basic (and reversed) / Cloze notes and custom note types are converted; each cloze number becomes its own card. Tick "Keep my Anki review progress" to carry over each card's interval, ease, lapses and due date (untick to start everything as new). Both the current Anki export and the "support older versions" export work.
- **Notes in Plain Text (.txt)** or CSV. Tab, comma, semicolon or pipe separated; the `#separator`, `#html`, `#deck column`, `#guid column` and `#tags column` header lines are understood. You choose the deck name. Text imports start as new cards.

Importing the same file twice never duplicates cards (ids come from Anki's note ids). Limits: pictures, audio and video are not imported (pictures show as "[image]"), formatting such as bold or colour is flattened to plain text, tags are not kept, and suspended / buried states are ignored. The SQLite reader (~650 KB) is only downloaded when you import, and is cached for offline use.

## Backups

Everything lives in IndexedDB on one device, so back up regularly.

**Settings → Data:**

- **Export backup (.zip)** downloads `neet-prep-backup-YYYY-MM-DD.zip`,
  containing a single `backup.json` with every study table (attempts, mocks,
  flashcards, notes, planner, stats, settings…). The login table is never included.
- **Export as JSON** downloads the same data as a plain `.json` file.
- **Choose backup file** accepts `.zip` or `.json` (detected by content). The
  file is validated before anything changes; older backup versions are
  migrated automatically. Choose:
  - **Replace everything** (recommended): wipe current data, then restore.
  - **Merge**: add the backup's records alongside current data.

  After import, daily stats, heatmap and streak are rebuilt from the raw
  records, then the app reloads.
- **Reset all data** permanently erases study data on this device (login is
  kept). Export first; there is no undo.

To move to a new device: export on the old one, copy the file over (Drive,
email, USB…), install the app on the new one, and import.

**Storage protection.** On the first open the app asks the browser for persistent storage,
which stops the browser evicting your data when the device runs low on space. Some browsers
show a prompt, others decide silently (Chrome uses engagement and whether the app is
installed). If it is refused you get a small dismissible warning, and **Settings → Data →
Storage protection** shows the status with a retry button. Installing the app as a PWA and
using it regularly makes a grant more likely. Without it, keep recent backups.

Tip: clearing the browser's site data or uninstalling the browser deletes
IndexedDB. Keep recent backups somewhere else.

## Importing PYQs (question JSON format)

The PYQ Vault ships **empty by design**. The app never generates or recalls
official NEET questions. Import questions you have the right to use via
**PYQ Vault → Import** (paste JSON or upload a `.json` file).

The file is a JSON **array** of rows:

```json
[
  {
    "id": "pyq-2024-phy-001",
    "exam": "NEET-UG",
    "year": 2024,
    "subject": "physics",
    "unit": "Laws of Motion",
    "chapter": "Laws of Motion",
    "topic": "Friction: static and kinetic",
    "question": "Question text goes here.",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 1,
    "explanation": "Why option B is correct.",
    "difficulty": "medium",
    "concept": "Limiting friction"
  }
]
```

| Field | Rules |
|---|---|
| `id` | Unique string. Rows with an existing id are skipped as duplicates. |
| `exam`, `year` | e.g. `"NEET-UG"`, `2024` (a number). Shown on every PYQ. |
| `subject` | `physics` \| `chemistry` \| `botany` \| `zoology` |
| `unit`, `chapter`, `topic` | Non-empty strings. Use the exact unit and chapter names shown on the Syllabus page so the PYQ counts toward that chapter. |
| `question`, `explanation` | Non-empty strings. |
| `options` | Exactly 4 non-empty strings. |
| `correctAnswer` | Index `0`–`3`. |
| `difficulty` | `easy` \| `medium` \| `hard` |
| `concept` | Optional. |
| `sample` | Optional. Rows with `"sample": true` are never imported. |

Every row is validated and errors are reported per row before anything is
imported. See `data/pyq/README.md` and `data/pyq/template.json`.
`data/pyq/test-valid.json` / `test-invalid.json` are developer fixtures, not study material.

## Project structure

```
src/
├── components/   # UI by area (ui/ primitives, dashboard/, settings/, pwa/, …)
├── pages/        # one lazy-loaded page per section
├── lib/          # pure, tested logic: scoring, streaks, SRS, aggregates, backup, search
├── store/        # Zustand stores
├── db/           # Dexie schema (versioned upgrades, never break existing data)
├── data/         # seed content, lazy-loaded
└── types/
data/pyq/         # PYQ import guide, template, developer fixtures
e2e/              # Playwright specs
public/_headers   # Cloudflare Pages headers
```

All activity goes through the shared write path in `src/lib/aggregates.ts` so
daily stats, the heatmap and streaks stay in sync; `rebuildAggregates()`
recomputes them from raw records.

## Stack

React 18 + TypeScript (strict) + Vite · Tailwind CSS v4 + shadcn/ui · Zustand ·
Dexie (IndexedDB) · Recharts · Framer Motion · react-hook-form + zod · MiniSearch ·
fflate · vite-plugin-pwa · Vitest · Playwright
