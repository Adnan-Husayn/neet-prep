import {
  BarChart3,
  BookOpen,
  Bookmark,
  Brain,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  Library,
  NotebookPen,
  PenLine,
  Settings,
  Shapes,
  Timer,
  XCircle,
  Zap,
  type LucideIcon,
} from 'lucide-react';

/**
 * Single source of truth for app navigation.
 *
 * `phase` is the development phase (Section 44) that builds the section.
 * Sections from future phases render a "Coming in Phase N" placeholder —
 * never a fake working UI.
 */
export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Development phase that implements this section. */
  phase: number;
  /** Short description shown on the "coming soon" placeholder. */
  blurb: string;
  /** Planned feature list shown on the placeholder. */
  planned: string[];
  /** Shown in the mobile bottom bar (max 4 + "More"). */
  bottomNav?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    path: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
    phase: 4,
    blurb: 'Your command center: today’s plan, weak areas, and whether you’re improving.',
    planned: [
      'Time-of-day greeting with your display name',
      'Today’s progress cards (study time, questions, revision, mocks, accuracy)',
      'Streak card and 12-month study heatmap',
      'Weak areas panel with one-click actions',
      'Improvement panel: accuracy trend + last mock scores',
    ],
    bottomNav: true,
  },
  {
    path: '/syllabus',
    label: 'Syllabus',
    icon: BookOpen,
    phase: 5,
    blurb: 'The official NMC NEET-UG syllabus as Subject → Unit → Chapter → Topic.',
    planned: [
      'Chapter pages with progress, accuracy and revision state',
      'Chapter status: Not started → Learning → Revising → Strong → Mastered',
      'Links into PYQs, questions, flashcards, revision sheets, diagrams, notes',
    ],
  },
  {
    path: '/practice',
    label: 'Practice',
    icon: PenLine,
    phase: 6,
    blurb: 'Question bank with Practice, Exam, Timed, Weak-area, Mistake, Rapid-fire and Custom modes.',
    planned: [
      'Filters: subject, chapter, topic, difficulty, attempted, bookmarked…',
      'Immediate-feedback practice and exam-style no-feedback modes',
      'Keyboard shortcuts: 1–4/A–D select, Enter submit, S bookmark',
      'Every attempt recorded with timing and mode',
    ],
    bottomNav: true,
  },
  {
    path: '/pyq',
    label: 'PYQs',
    icon: Library,
    phase: 7,
    blurb: 'Previous-year questions vault with import, year filters and PYQ analytics.',
    planned: [
      'Ships empty — import your own PYQs from documented JSON',
      'Filters by year, subject, chapter, difficulty, attempt state',
      'Chapter-wise PYQ frequency across imported years',
    ],
    bottomNav: true,
  },
  {
    path: '/mocks',
    label: 'Mock Tests',
    icon: ClipboardList,
    phase: 8,
    blurb: 'Full NEET-pattern mocks: 180 questions, 180 minutes, +4/−1/0 marking.',
    planned: [
      'NTA-style exam interface with question palette and mark-for-review',
      'Auto-submit, refresh-safe progress, confirmation dialog',
      'Results: score breakdowns, time analysis, question-by-question review',
    ],
    bottomNav: true,
  },
  {
    path: '/revision',
    label: 'Quick Revision',
    icon: Zap,
    phase: 10,
    blurb: 'Scannable per-chapter sheets: formulas, traps, key facts — in 5, 10 or 20 minutes.',
    planned: [
      'Revision sheets with NEET traps and common mistakes',
      '5/10/20-minute modes with a short check at the end',
      'Completions feed streaks and "revision due" detection',
    ],
  },
  {
    path: '/flashcards',
    label: 'Flashcards',
    icon: Brain,
    phase: 9,
    blurb: 'Spaced repetition with the SM-2 algorithm and Again/Hard/Good/Easy ratings.',
    planned: [
      'Default decks: Physics formulas, Organic reactions, Biology facts…',
      'Create cards from any question or mistake',
      'Daily new-card and review limits',
    ],
  },
  {
    path: '/diagrams',
    label: 'Diagrams',
    icon: Shapes,
    phase: 10,
    blurb: 'Labelled diagrams with a practice mode that hides labels and quizzes you.',
    planned: [
      'Simple, accurate schematic SVG diagrams',
      'Import your own images and place labels by clicking',
      'Identify-the-structure practice with forgiving matching',
    ],
  },
  {
    path: '/mistakes',
    label: 'Mistakes',
    icon: XCircle,
    phase: 11,
    blurb: 'Every wrong answer lands here, categorized and queued for re-practice.',
    planned: [
      'Auto-capture from practice, PYQs and mocks',
      'Categories: conceptual, calculation, memory, silly, misread, time pressure',
      'Resolved after two correct answers on separate days',
    ],
  },
  {
    path: '/saved',
    label: 'Saved',
    icon: Bookmark,
    phase: 11,
    blurb: 'Bookmarked questions, PYQs, sheets, diagrams and flashcards in custom folders.',
    planned: ['Tabs per content type', 'Custom folders', 'One-tap practice from saved items'],
  },
  {
    path: '/notes',
    label: 'Notes',
    icon: NotebookPen,
    phase: 11,
    blurb: 'Markdown notes linked to chapters, questions, PYQs and mocks.',
    planned: [
      'Markdown with preview, highlights and callouts',
      'Tags, pinning and full-text search',
    ],
  },
  {
    path: '/analytics',
    label: 'Analytics',
    icon: BarChart3,
    phase: 12,
    blurb: 'Accuracy trends, subject radar, chapter bars, mock score history.',
    planned: [
      'Accuracy over time with 7-day rolling average',
      'Subject radar, chapter and difficulty breakdowns',
      'Achievements list',
    ],
  },
  {
    path: '/planner',
    label: 'Planner',
    icon: CalendarDays,
    phase: 13,
    blurb: 'Daily, weekly and monthly plans with measurable, auto-tracked goals.',
    planned: [
      'Daily planner feeds “Today’s Plan” on the dashboard',
      'Measurable goals (auto-tracked) and manual goals',
      'Calendar view of activity per day',
    ],
  },
  {
    path: '/focus',
    label: 'Focus',
    icon: Timer,
    phase: 13,
    blurb: 'Pomodoro timer that logs real study sessions — background-safe.',
    planned: [
      '25/5, 50/10, 90/15 and custom modes',
      'Subject + chapter tagging, survives page refresh',
      'Auto-logs completed and partial sessions',
    ],
  },
  {
    path: '/settings',
    label: 'Settings',
    icon: Settings,
    phase: 2,
    blurb: 'Account, exam targets, study goals, appearance, and data backup.',
    planned: [
      'Local privacy lock: change username, password, display name',
      'NEET year, target score, daily goals, theme and accent',
      'Export/import backup JSON with schema versioning',
    ],
  },
];

/** Phases whose UI is implemented. Phase 1 = shell only. */
export const IMPLEMENTED_PHASES: ReadonlySet<number> = new Set([1, 2, 4, 5, 6, 7]);

export function isNavImplemented(item: NavItem): boolean {
  return IMPLEMENTED_PHASES.has(item.phase);
}

export function navItemForPath(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.path === pathname);
}
