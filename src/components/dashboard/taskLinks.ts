import type { PlannerTask } from '@/types/planner';

/** Deep link descriptor → in-app route. Target pages read the query params in their phase. */
export function taskLinkHref(link: NonNullable<PlannerTask['link']>): string {
  const base =
    link.kind === 'practice' ? '/practice'
    : link.kind === 'pyq' ? '/pyq'
    : link.kind === 'revision' ? '/revision'
    : link.kind === 'flashcards' ? '/flashcards'
    : '/mocks';
  const params = new URLSearchParams();
  if (link.chapter) params.set('chapter', link.chapter);
  if (link.subject) params.set('subject', link.subject);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
