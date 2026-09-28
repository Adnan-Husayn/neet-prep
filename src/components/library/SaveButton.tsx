import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { db } from '@/db/database';
import { Bookmark as BookmarkIcon, BookmarkCheck } from 'lucide-react';
import type { BookmarkKind } from '@/types/notes';
import { cn } from '@/lib/utils';

/** Toggle a bookmark for any entity kind (spec Section 16). */
export default function SaveButton({
  kind, refId, mockId, label, className,
}: {
  kind: BookmarkKind;
  refId: string;
  mockId?: string;
  label?: string;
  className?: string;
}) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void db.bookmarks
      .where('[kind+refId]')
      .equals([kind, refId])
      .first()
      .then((b) => { if (!cancelled) setSaved(!!b); });
    return () => { cancelled = true; };
  }, [kind, refId]);

  async function toggle() {
    const existing = await db.bookmarks.where('[kind+refId]').equals([kind, refId]).first();
    if (existing) {
      await db.bookmarks.delete(existing.id);
      setSaved(false);
    } else {
      await db.bookmarks.add({
        id: crypto.randomUUID(),
        kind,
        refId,
        mockId,
        createdAt: new Date().toISOString(),
      });
      setSaved(true);
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => void toggle()}
      aria-pressed={saved}
      aria-label={saved ? `Remove bookmark${label ? ` for ${label}` : ''}` : `Bookmark${label ? ` ${label}` : ''}`}
      className={cn(className)}
    >
      {saved ? (
        <BookmarkCheck className="h-4 w-4 text-primary" aria-hidden />
      ) : (
        <BookmarkIcon className="h-4 w-4" aria-hidden />
      )}
      <span className="ml-1 hidden sm:inline">{saved ? 'Saved' : 'Save'}</span>
    </Button>
  );
}
