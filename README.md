# NEET Prep v2 — Question Library & Timed Tests

Simplified, zero-dependency static NEET-UG prep app (**Light mode default**, optional Dark mode).
The full previous React/Anki app is safely preserved on GitHub tag **`archive-v1.1.0`**.

## What's Inside
- **1,221 syllabus-clean practice questions** across **82 chapters** aligned to the **NMC NEET-UG 2026 notice (`22 Dec 2025`, 50 units)**:
  - `data/physics.json` — 414 Qs · 28 chapters
  - `data/chemistry.json` — 345 Qs · 23 chapters
  - `data/botany.json` — 252 Qs · 17 chapters
  - `data/zoology.json` — 210 Qs · 14 chapters
  - 24 out-of-syllabus questions removed (`Digestion and Absorption`, `Potentiometer`, `Carnot engine`, `Stefan/Wien/black-body`, `secondary growth`, `seed dormancy`).
- **4 Tabs Only:**
  - **Library** — numbered lists (default `15 / list`, configurable `10/15/20/30/45`), subject/chapter/status filters, search, `+ Add Question`, live Practice timers (`This Q` + `List total`), seeded per-attempt option shuffle (fixes original option-B bias; review preserves exact answered order).
  - **Tests** — Chapter, 45-Q Subject, or **Full NEET-UG Mock (`180 compulsory Q · 180 min · 720 marks`, `+4 / −1 / 0`)**, NTA color palette, full score history & review.
  - **Insights** — Avg List Time, Avg / Question, Overall Accuracy, Repeated Mistakes (`2+` misses), Avg Time & Accuracy by Subject, Recent Per-List Timing, Weak Topics (`<65%`).
  - **Data** — Export / Import full JSON backup or bulk custom questions JSON, reset progress.

## Running Locally
```bash
python3 -m http.server 8765
```

## Deploying (Cloudflare Pages)
```bash
npx wrangler pages deploy . --project-name neet-prep --branch master
```
To restrict access to specific users (recommended), enable **Cloudflare Access** via **Workers & Pages → `neet-prep` → Settings → Enable access policy**, remove the `*` wildcard to lock production `neet-prep.pages.dev`, then re-enable to also lock preview URLs (`*.neet-prep.pages.dev`), allowing only approved emails with **One-time PIN**.
