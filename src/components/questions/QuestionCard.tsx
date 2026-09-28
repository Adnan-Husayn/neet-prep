import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Question } from '@/types/content';

const KEY_LABELS = ['A', 'B', 'C', 'D'];

interface Props {
  question: Question;
  /** Currently selected option, or null. */
  selected: number | null;
  /** True once the answer has been revealed (immediate-feedback modes). */
  revealed: boolean;
  /** Disabled during transitions. */
  disabled?: boolean;
  onSelect: (option: number) => void;
}

/**
 * One MCQ: stem, topic/difficulty badges, four options. After reveal, the
 * correct option is marked with an icon + label (never colour alone), and a
 * wrong pick is marked too.
 */
export default function QuestionCard({ question, selected, revealed, disabled, onSelect }: Props) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="capitalize">{question.subject}</span>
        <span aria-hidden="true">·</span>
        <span>{question.chapter}</span>
        <span aria-hidden="true">·</span>
        <span>{question.topic}</span>
        <span aria-hidden="true">·</span>
        <span className="capitalize">{question.difficulty}</span>
      </div>

      <p className="mt-3 text-base font-medium leading-relaxed sm:text-lg">{question.question}</p>

      <div className="mt-4 grid gap-2" role="radiogroup" aria-label="Answer options">
        {question.options.map((opt, i) => {
          const isSelected = selected === i;
          const isCorrect = i === question.correctAnswer;
          const showCorrect = revealed && isCorrect;
          const showWrong = revealed && isSelected && !isCorrect;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled || (revealed && !isSelected && !isCorrect)}
              onClick={() => onSelect(i)}
              className={cn(
                'flex items-start gap-3 rounded-xl border p-3 text-left transition-colors',
                'focus-visible:outline-2 focus-visible:outline-ring',
                !revealed && 'hover:border-primary/60',
                !revealed && isSelected && 'border-primary bg-primary/5',
                showCorrect && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40',
                showWrong && 'border-red-500 bg-red-50 dark:bg-red-950/40',
              )}
            >
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-bold',
                  showCorrect && 'border-emerald-500 text-emerald-700 dark:text-emerald-300',
                  showWrong && 'border-red-500 text-red-700 dark:text-red-300',
                )}
                aria-hidden="true"
              >
                {showCorrect ? <Check className="h-4 w-4" /> : showWrong ? <X className="h-4 w-4" /> : KEY_LABELS[i]}
              </span>
              <span className="flex-1 text-sm leading-relaxed">{opt}</span>
              {showCorrect && <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Correct</span>}
              {showWrong && <span className="text-xs font-semibold text-red-700 dark:text-red-300">Your answer</span>}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Press <kbd className="rounded border px-1">1</kbd>–<kbd className="rounded border px-1">4</kbd> or{' '}
        <kbd className="rounded border px-1">A</kbd>–<kbd className="rounded border px-1">D</kbd> to answer,{' '}
        <kbd className="rounded border px-1">Enter</kbd> to continue
        {!revealed && (
          <>
            , <kbd className="rounded border px-1">B</kbd> to bookmark
          </>
        )}
      </p>
    </div>
  );
}
