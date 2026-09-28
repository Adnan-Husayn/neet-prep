/**
 * Command-palette command definitions (spec Section 22). Kept in a pure
 * module so the filter logic is unit-testable without rendering.
 */
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardList,
  HelpCircle,
  Layers,
  Play,
  RefreshCw,
  StickyNote,
  Timer,
  type LucideIcon,
} from 'lucide-react';

export interface PaletteCommand {
  id: string;
  title: string;
  hint: string;
  icon: LucideIcon;
  route: string;
}

export const PALETTE_COMMANDS: PaletteCommand[] = [
  { id: 'focus', title: 'Start focus timer', hint: 'Pomodoro-style deep work', icon: Timer, route: '/focus' },
  { id: 'note', title: 'New note', hint: 'Capture a thought', icon: StickyNote, route: '/notes?new=1' },
  { id: 'practice', title: 'Start practice session', hint: 'Custom practice', icon: Play, route: '/practice' },
  { id: 'bank', title: 'Browse question bank', hint: 'Search all practice questions', icon: HelpCircle, route: '/practice?tab=bank' },
  { id: 'mock', title: 'Start mock test', hint: 'Full 180-question exam', icon: ClipboardList, route: '/mocks' },
  { id: 'flashcards', title: 'Review flashcards', hint: 'Due cards first', icon: Layers, route: '/flashcards' },
  { id: 'revision', title: 'Quick revision', hint: 'Formula and trap sheets', icon: RefreshCw, route: '/revision' },
  { id: 'diagrams', title: 'Browse diagrams', hint: 'Labelled schematics', icon: BookOpen, route: '/diagrams' },
  { id: 'mistakes', title: 'Open mistake book', hint: 'Learn from errors', icon: AlertTriangle, route: '/mistakes' },
  { id: 'analytics', title: 'Go to Analytics', hint: 'Charts and achievements', icon: BarChart3, route: '/analytics' },
  { id: 'planner', title: 'Go to Planner', hint: 'Tasks, goals, calendar', icon: CalendarDays, route: '/planner' },
];

/** Case-insensitive substring match over title + hint; empty query returns all. */
export function filterPaletteCommands(query: string): PaletteCommand[] {
  const q = query.trim().toLowerCase();
  if (!q) return PALETTE_COMMANDS;
  return PALETTE_COMMANDS.filter(
    (c) => c.title.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q),
  );
}
