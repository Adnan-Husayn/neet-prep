import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePractice } from '@/store/practice';
import ModePicker from './practice/ModePicker';
import SessionSetup from './practice/SessionSetup';
import Player from './practice/Player';
import SessionResults from './practice/SessionResults';
import QuestionBank from './practice/QuestionBank';
import { cn } from '@/lib/utils';

/**
 * Practice section (spec Section 7): mode picker, custom setup, session
 * player, results, and the paginated question bank.
 */
export default function PracticePage() {
  const phase = usePractice((s) => s.phase);
  const [searchParams] = useSearchParams();
  const [customising, setCustomising] = useState(false);
  const [tab, setTab] = useState<'practice' | 'bank'>(() =>
    searchParams.get('tab') === 'bank' ? 'bank' : 'practice',
  );
  const chapterParam = searchParams.get('chapter') ?? undefined;

  if (phase === 'playing') return <Player />;
  if (phase === 'results') return <SessionResults />;

  // Deep links (chapter page, dashboard) land on a prefilled custom setup.
  if (chapterParam || customising) {
    return <SessionSetup initialChapter={chapterParam} />;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="px-4 pt-4 sm:px-6 sm:pt-6" role="tablist" aria-label="Practice sections">
        {(
          [
            { id: 'practice', label: 'Practice' },
            { id: 'bank', label: 'Question bank' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-medium',
              'focus-visible:outline-2 focus-visible:outline-ring',
              tab === t.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'practice' ? <ModePicker onCustom={() => setCustomising(true)} /> : <QuestionBank />}
    </div>
  );
}
