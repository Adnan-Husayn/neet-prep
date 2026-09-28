# Build progress — 16 phases (per spec Section 44)

Each phase ends with: build + typecheck + tests green, summary, then **stop for review**.

- [x] **Phase 1 — Project setup, design system, routing, layout, PWA**
  - Vite + React 18 + TS strict, Tailwind v4, shadcn-style primitives, Lucide
  - Design tokens (`src/index.css`): light/dark themes, semantic state colors,
    heatmap scale, accent-override hooks
  - HashRouter with route-level lazy loading; 15 sections + 404
  - Layout: persistent collapsible sidebar (desktop), drawer (tablet),
    bottom nav + More sheet (mobile), sticky header with greeting + ⌘K entry
    (command palette itself is Phase 14 — the button is clearly marked)
  - Future-phase sections render “Coming in Phase N” cards, never fake UI
  - PWA: manifest + generated icons + service worker (offline app shell),
    `navigator.storage.persist()` best-effort
  - Vitest: navigation-config + greeting unit tests
- [x] **Phase 2 — Local auth, first-time setup flow, settings**
  - Auth: `abdulrehman` / `rehman` seeded on first launch only (spec Section 2); salted SHA-256 (Web Crypto),
    never stored/displayed in plain text; persistent local session until logout;
    login, logout, change username/password (requires current)/display name;
    generic error messages; gentle one-time default-password nudge (dismissible)
  - Setup wizard (7 steps, all skippable with defaults): display name, NEET year
    (defaults to next May), target /720, prep level, study time, daily minutes +
    questions, Physics/Chemistry/Biology confidence 1–5; lower confidence → more
    plan weight (`subjectPlanWeights`, unit-tested)
  - Settings: Account, Exam, Study (goals, rhythm, revision interval, flashcard
    limits), Appearance (theme, 5 accent colors, compact mode, animations),
    Data clearly marked “Coming in Phase 15” (buttons disabled, not faked)
  - Dexie v1 (`auth`, `settings` tables); Phase 3 extends via version upgrade
  - shadcn/ui set up via CLI (components.json, Base UI primitives; canonical
    dialog/form/input/label/select/radio-group/checkbox/textarea/alert/progress);
    design tokens preserved; Recharts upgraded to v3.10.1
  - Vitest: crypto (7), onboarding (7), auth+settings integration (11) — 33 total
- [ ] **Phase 3 — IndexedDB schema, data models, seed content loading**
- [ ] **Phase 4 — Dashboard and progress tracking**
- [ ] **Phase 5 — Syllabus**
- [ ] **Phase 6 — Question engine and all practice modes**
- [ ] **Phase 7 — PYQ Vault and PYQ import**
- [ ] **Phase 8 — Mock tests and results**
- [ ] **Phase 9 — Flashcards (SM-2)**
- [ ] **Phase 10 — Quick revision and diagrams**
- [ ] **Phase 11 — Mistake book, bookmarks, notes**
- [ ] **Phase 12 — Analytics, heatmap, streaks, achievements**
- [ ] **Phase 13 — Planner, focus timer, calendar, recommendations**
- [ ] **Phase 14 — Search and command palette**
- [ ] **Phase 15 — Import/export, backup, schema migration**
- [ ] **Phase 16 — Performance, accessibility, responsive polish, final testing**
