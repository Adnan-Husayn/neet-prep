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
- [ ] **Phase 2 — Local auth, first-time setup flow, settings**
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
