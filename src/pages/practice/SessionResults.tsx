import { useState } from 'react';
import { Check, RotateCcw, X, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { usePractice } from '@/store/practice';
import QuestionActions from '@/components/questions/QuestionActions';
import { cn } from '@/lib/utils';

/** Post-session summary: score, accuracy, time, and per-question review. */
export default function SessionResults() {
  const summary = usePractice((s) => s.summary);
  const reset = usePractice((s) => s.reset);
  const startSingle = usePractice((s) => s.startSingle);
  const [reviewOpen, setReviewOpen] = useState(false);

  if (!summary) return null;
  const { grade } = summary;

  async function retryQuestion(questionId: string) {
    await startSingle(questionId);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">{summary.title} — done</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {grade.correct} of {grade.total} correct
          {grade.unattempted > 0 && ` · ${grade.unattempted} unattempted`}
        </p>
      </div>

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4 sm:p-6">
          <div className="text-center">
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{grade.correct}</p>
            <p className="text-xs text-muted-foreground">correct</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{grade.incorrect}</p>
            <p className="text-xs text-muted-foreground">incorrect</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{Math.round(grade.accuracy * 100)}%</p>
            <p className="text-xs text-muted-foreground">accuracy</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold tabular-nums">
              {Math.floor(summary.durationSec / 60)}:{String(summary.durationSec % 60).padStart(2, '0')}
            </p>
            <p className="text-xs text-muted-foreground">total time</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => setReviewOpen((v) => !v)} variant="outline" aria-expanded={reviewOpen}>
          {reviewOpen ? 'Hide review' : 'Review answers'}
        </Button>
        <Button onClick={reset}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Back to practice
        </Button>
      </div>

      {reviewOpen && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Answer review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {summary.answers.map(({ question, selectedAnswer }, i) => {
              const correct = selectedAnswer !== null && selectedAnswer === question.correctAnswer;
              return (
                <div key={question.id} className="rounded-xl border p-4">
                  <div className="flex items-start gap-2">
                    <span
                      className={cn(
                        'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                        selectedAnswer === null && 'bg-muted text-muted-foreground',
                        correct && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
                        selectedAnswer !== null && !correct && 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
                      )}
                      aria-hidden="true"
                    >
                      {selectedAnswer === null ? <Minus className="h-3.5 w-3.5" /> : correct ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        <span className="text-muted-foreground">Q{i + 1}. </span>
                        {question.question}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {selectedAnswer === null
                          ? 'Not attempted'
                          : `You chose ${'ABCD'[selectedAnswer]} · Correct answer ${'ABCD'[question.correctAnswer]}`}
                      </p>
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-semibold text-primary">Explanation</summary>
                        <p className="mt-1 text-sm leading-relaxed">{question.explanation}</p>
                        {question.concept && (
                          <p className="mt-1 text-sm">
                            <span className="font-semibold">Concept: </span>
                            {question.concept}
                          </p>
                        )}
                      </details>
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        <QuestionActions question={question} />
                        {!correct && (
                          <Button variant="ghost" size="sm" onClick={() => void retryQuestion(question.id)}>
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            Retry
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                  {i < summary.answers.length - 1 && <Separator className="mt-4" />}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
