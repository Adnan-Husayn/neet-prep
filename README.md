# NEET Prep — Personal Command Center

A polished, local-first, offline-ready NEET-UG preparation operating system for a
single student. No backend, no accounts server, no tracking — everything lives in
IndexedDB on the device.

Built per the 16-phase plan in `PROGRESS.md`. **Current phase: 1** (project setup,
design system, routing, layout, PWA).

## Stack

- React 18 + TypeScript (strict) + Vite
- Tailwind CSS v4 + shadcn-style UI primitives + Lucide icons
- Zustand (tiny UI prefs only) · Dexie/IndexedDB (all domain data, from Phase 3)
- Recharts · Framer Motion · vite-plugin-pwa · Vitest

## Development

```bash
npm install
npm run dev        # local dev server
npm run typecheck  # strict tsc
npm test           # vitest, unit tests for src/lib
npm run build      # typecheck + production build (static output in dist/)
```

The build output is a static site — deploy `dist/` to Netlify, Vercel or GitHub
Pages as-is. Hash-based routing is used deliberately so no server rewrites are needed.

## Project structure

```
src/
├── components/        # ui/ (shadcn-style primitives), layout/, ComingSoon
├── pages/             # one lazy-loaded page per section
├── layouts/           # (Phase 2+ as needed)
├── features/          # (Phase 4+ per-section modules)
├── data/              # seed content JSON/TS (Phase 3+)
├── store/             # zustand stores (UI prefs only)
├── db/                # Dexie schema (Phase 3)
├── hooks/
├── lib/               # pure logic: scoring, streaks, SRS, recommendations…
├── utils/
└── types/             # entity interfaces (Phase 3)
```

## Conventions

- Core logic lives in `src/lib/` as pure, tested functions — never inside components.
- Content lives in `src/data/`, never inside components.
- localStorage is only for tiny preferences (theme). Everything else → IndexedDB.
- Sections from future phases show a **“Coming in Phase N”** card, never fake UI.
- Design tokens in `src/index.css` (`:root` / `.dark`); accent changes override
  `--primary`/`--ring`. State colors are semantic: green correct/strong,
  red incorrect/weak, yellow review, blue info, purple flashcards.
