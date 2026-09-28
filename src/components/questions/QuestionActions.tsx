import { Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePractice } from '@/store/practice';
import NoteDialog from './NoteDialog';
import FlashcardDialog from './FlashcardDialog';
import MistakeDialog from './MistakeDialog';
import type { Question } from '@/types/content';
import { cn } from '@/lib/utils';

/**
 * Per-question action bar (spec Section 7): every control persists —
 * bookmark toggles a bookmark row, note/flashcard/mistake open dialogs that
 * write to IndexedDB.
 */
export default function QuestionActions({ question }: { question: Question }) {
  const bookmarked = usePractice((s) => s.bookmarkedIds.has(question.id));
  const toggleBookmark = usePractice((s) => s.toggleBookmark);

  return (
    <div className="flex flex-wrap items-center gap-1" aria-label="Question actions">
      <Button
        variant="ghost"
        size="sm"
        aria-pressed={bookmarked}
        aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this question'}
        onClick={() => void toggleBookmark(question.id, question.isPYQ ? 'pyq' : 'question')}
      >
        <Bookmark className={cn('h-4 w-4', bookmarked && 'fill-current')} aria-hidden="true" />
        <span className="hidden sm:inline">{bookmarked ? 'Saved' : 'Save'}</span>
      </Button>
      <NoteDialog questionId={question.id} />
      <FlashcardDialog
        questionId={question.id}
        defaultFront={question.question}
        defaultBack={`${question.options[question.correctAnswer]} — ${question.explanation}`}
      />
      <MistakeDialog questionId={question.id} />
    </div>
  );
}
