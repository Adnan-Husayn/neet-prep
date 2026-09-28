import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { db } from '@/db/database';
import { MODE_LABEL, MODE_MINUTES, pickCheckQuestions, sectionsForMode } from '@/lib/revision';
import { recordRevisionAggregate, recordStudyAggregate } from '@/lib/aggregates';
import { cn } from '@/lib/utils';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import type { Question, RevisionSheet } from '@/types/content';
import type { RevisionMode } from '@/types/activity';

type Stage = 'choose' | 'read' | 'check' | 'done';

/**
 * Revision session (spec Section 14): pick a 5/10/20-minute mode, read the
 * filtered sheet, optionally take the 5-question check (20-min), then log
 * the chapter revision.
 */
export default function RevisionSession() {
  const { sheetId = '' } = useParams();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<RevisionSheet | null>(null);
  const [mode, setMode] = useState<RevisionMode>('10min');
  const [stage, setStage] = useState<Stage>('choose');
  const [checkQs, setCheckQs] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checkDone, setCheckDone] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [logged, setLogged] = useState(false);

  useEffect(() => {
    void db.revisionSheets.get(sheetId).then((s) => setSheet(s ?? null));
  }, [sheetId]);

  const sections = useMemo(
    () => (sheet ? sectionsForMode(sheet, mode) : []),
    [sheet, mode],
  );

  const logRevision = useCallback(async () => {
    if (!sheet || logged || startTime === null) return;
    setLogged(true);
    const timestamp = new Date().toISOString();
    const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    await db.revisionLogs.add({
      id: crypto.randomUUID(),
      subject: sheet.subject,
      chapter: sheet.chapter,
      mode,
      timestamp,
      durationSec,
    });
    await recordRevisionAggregate(timestamp);
    await recordStudyAggregate(durationSec, timestamp);
  }, [sheet, logged, startTime, mode]);

  async function start() {
    if (!sheet) return;
    if (mode === '20min') {
      const bank = await db.questions.toArray();
      setCheckQs(pickCheckQuestions(bank, sheet.subject, sheet.chapter));
      setAnswers({});
      setCheckDone(false);
    }
    setStartTime(Date.now());
    setStage('read');
  }

  function finishReading() {
    if (mode === '20min' && checkQs.length > 0) {
      setStage('check');
    } else {
      void logRevision().then(() => setStage('done'));
    }
  }

  function finishCheck() {
    setCheckDone(true);
    void logRevision().then(() => setStage('done'));
  }

  const checkScore = useMemo(
    () => checkQs.filter((q) => answers[q.id] === q.correctAnswer).length,
    [checkQs, answers],
  );

  if (sheet === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6" aria-hidden>
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/revision')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> All sheets
      </Button>

      {stage === 'choose' && (
        <Card>
          <CardHeader>
            <CardTitle>{sheet.chapter}</CardTitle>
            <p className="text-sm text-muted-foreground">{sheet.title}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <RadioGroup
              value={mode}
              onValueChange={(v) => setMode(v as RevisionMode)}
              aria-label="Revision pace"
            >
              {(Object.keys(MODE_MINUTES) as RevisionMode[]).map((m) => (
                <div key={m} className="flex items-start gap-3 rounded-lg border p-3">
                  <RadioGroupItem value={m} id={`mode-${m}`} className="mt-1" />
                  <Label htmlFor={`mode-${m}`} className="flex-1 cursor-pointer">
                    <span className="flex items-center gap-2 font-semibold">
                      <Clock className="h-4 w-4 text-muted-foreground" aria-hidden />
                      {MODE_LABEL[m]} <span className="text-xs font-normal text-muted-foreground">≈ {MODE_MINUTES[m]} min</span>
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {m === '5min' && 'Formulas and common traps only.'}
                      {m === '10min' && 'Adds the key facts you must recall cold.'}
                      {m === '20min' && 'The full sheet, plus a 5-question check at the end.'}
                    </span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
            <Button onClick={() => void start()} className="w-full">Start revising</Button>
          </CardContent>
        </Card>
      )}

      {stage === 'read' && (
        <>
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-xl font-bold">{sheet.chapter} <span className="text-sm font-normal text-muted-foreground">· {MODE_LABEL[mode]}</span></h1>
          </div>
          <div className="space-y-4">
            {sections.map((sec) => (
              <Card key={sec.heading}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{sec.heading}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
                    {sec.bullets.map((b, i) => <li key={i}>{b}</li>)}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
          <Button onClick={finishReading} className="mt-6 w-full">
            {mode === '20min' && checkQs.length > 0 ? 'Take the 5-question check' : 'Mark chapter revised'}
          </Button>
        </>
      )}

      {stage === 'check' && (
        <>
          <h1 className="mb-4 text-xl font-bold">Quick check <span className="text-sm font-normal text-muted-foreground">· 5 questions</span></h1>
          <div className="space-y-4">
            {checkQs.map((q, i) => (
              <Card key={q.id}>
                <CardContent className="pt-4">
                  <p className="mb-3 text-sm font-medium">{i + 1}. {q.question}</p>
                  <div className="grid gap-2">
                    {q.options.map((opt, oi) => {
                      const chosen = answers[q.id] === oi;
                      const showCorrect = checkDone && oi === q.correctAnswer;
                      const showWrong = checkDone && chosen && oi !== q.correctAnswer;
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={checkDone}
                          onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                          className={cn(
                            'rounded-lg border px-3 py-2 text-left text-sm transition',
                            'focus-visible:outline-2 focus-visible:outline-ring',
                            !checkDone && chosen && 'border-primary bg-primary/10',
                            !checkDone && !chosen && 'hover:border-muted-foreground/40',
                            showCorrect && 'border-green-500 bg-green-500/10',
                            showWrong && 'border-red-500 bg-red-500/10',
                          )}
                          aria-pressed={chosen}
                        >
                          <span className="font-semibold">{'ABCD'[oi]}.</span> {opt}
                        </button>
                      );
                    })}
                  </div>
                  {checkDone && q.explanation && (
                    <p className="mt-2 text-xs text-muted-foreground">{q.explanation}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          {!checkDone ? (
            <Button
              onClick={finishCheck}
              className="mt-6 w-full"
              disabled={checkQs.some((q) => answers[q.id] === undefined)}
            >
              Finish check
            </Button>
          ) : null}
        </>
      )}

      {stage === 'done' && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" aria-hidden />
            <h1 className="text-xl font-bold">Chapter revised</h1>
            <p className="text-sm text-muted-foreground">
              {sheet.chapter} · {MODE_LABEL[mode]} logged.
              {mode === '20min' && checkQs.length > 0 && (
                <> You scored {checkScore} of {checkQs.length} on the check.</>
              )}
            </p>
            <div className="mt-2 flex gap-2">
              <Button variant="outline" onClick={() => navigate('/revision')}>More sheets</Button>
              <Button onClick={() => navigate('/dashboard')}>Dashboard</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
