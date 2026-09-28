import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/db/database';
import SaveButton from '@/components/library/SaveButton';
import { SUBJECT_LABELS, type RevisionSheet, type Subject } from '@/types/content';
import { Zap } from 'lucide-react';

const ORDER: Subject[] = ['physics', 'chemistry', 'botany', 'zoology'];

/**
 * Quick revision hub (spec Section 14): one sheet per chapter,
 * each offering 5/10/20-minute modes.
 */
export default function SheetList() {
  const [sheets, setSheets] = useState<RevisionSheet[] | null>(null);

  useEffect(() => {
    void db.revisionSheets.toArray().then(setSheets);
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Quick Revision</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a chapter and a pace — 5 minutes for formulas and traps, 10 to add key facts,
          20 for the full sheet plus a 5-question check.
        </p>
      </div>

      {!sheets ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-hidden>
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : sheets.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No revision sheets yet — they appear here once the content library loads.
          </CardContent>
        </Card>
      ) : (
        ORDER.map((subject) => {
          const list = sheets.filter((s) => s.subject === subject);
          if (list.length === 0) return null;
          return (
            <section key={subject} className="mb-8">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {SUBJECT_LABELS[subject]}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {list.map((sheet) => (
                  <div
                    key={sheet.id}
                    className="rounded-xl border bg-card shadow-sm transition hover:shadow"
                  >
                    <Link
                      to={sheet.id}
                      className="block p-4 pb-1 focus-visible:outline-2 focus-visible:outline-ring rounded-t-xl"
                      aria-label={`Revise ${sheet.chapter}`}
                    >
                    <CardHeader className="p-0">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Zap className="h-4 w-4 text-amber-500" aria-hidden />
                        {sheet.chapter}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 pt-2">
                      <p className="text-xs text-muted-foreground">
                        {sheet.sections.length} sections · 5 / 10 / 20-minute modes
                      </p>
                    </CardContent>
                    </Link>
                    <div className="px-4 pb-3">
                      <SaveButton kind="revision" refId={sheet.id} label={`revision sheet for ${sheet.chapter}`} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
