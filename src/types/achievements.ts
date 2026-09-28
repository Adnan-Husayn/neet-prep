/**
 * Achievements (spec Section 21). Lightweight and secondary to real progress.
 */

export interface Achievement {
  id: string;
  name: string;
  description: string;
  /** Lucide icon name key (resolved in UI). */
  icon: 'flame' | 'target' | 'book' | 'brain' | 'trophy' | 'sparkles' | 'zap';
  unlockedAt: string | null;
}

export const ACHIEVEMENT_DEFS: Array<Omit<Achievement, 'unlockedAt'>> = [
  { id: 'streak-7', name: 'First 7-day streak', description: 'Study 7 days in a row.', icon: 'flame' },
  { id: 'questions-100', name: '100 questions', description: 'Solve 100 questions.', icon: 'target' },
  { id: 'pyq-100', name: 'First 100 PYQs', description: 'Solve 100 previous-year questions.', icon: 'book' },
  { id: 'flashcards-500', name: '500 flashcards reviewed', description: 'Review 500 flashcards.', icon: 'brain' },
  { id: 'mock-1', name: 'First mock', description: 'Complete your first mock test.', icon: 'trophy' },
  { id: 'accuracy-90', name: '90% accuracy', description: 'Score 90%+ across 50+ questions in a single day.', icon: 'sparkles' },
  { id: 'questions-1000', name: '1,000 questions', description: 'Solve 1,000 questions.', icon: 'zap' },
];
