import { Badge } from '@/components/ui/badge';
import { CHAPTER_STATUS_META } from '@/lib/chapterStatus';
import type { ChapterStatus } from '@/types/content';
import { cn } from '@/lib/utils';

const STYLE: Record<ChapterStatus, string> = {
  'not-started': 'bg-muted text-muted-foreground',
  learning: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  revising: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  strong: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  mastered: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
};

/** Chapter status badge — colour plus text label, never colour alone. */
export default function ChapterStatusBadge({ status, overridden }: { status: ChapterStatus; overridden?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge className={cn(STYLE[status])}>{CHAPTER_STATUS_META[status].label}</Badge>
      {overridden && (
        <span className="text-xs text-muted-foreground" title="You set this status manually">
          manual
        </span>
      )}
    </span>
  );
}
