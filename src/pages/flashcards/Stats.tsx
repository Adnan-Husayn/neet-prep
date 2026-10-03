import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/db/database';
import {
  cardCounts, easeBuckets, forecast, intervalBuckets, reviewsByDay, studyStreakDays, todaySummary, trueRetention,
} from '@/lib/flashcardStats';
import { toLocalDateKey } from '@/lib/time';
import { useFlashcards } from '@/store/flashcards';
import type { ReviewLogEntry } from '@/types/content';

const chartText = { fontSize: 11 } as const;

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">
        {value}
        {hint && <span className="block text-xs font-normal text-muted-foreground">{hint}</span>}
      </dd>
    </div>
  );
}

function ChartCard({ title, label, empty, children }: { title: string; label: string; empty: boolean; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent>
        {empty ? (
          <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground" role="status">Nothing to show yet.</p>
        ) : (
          <div className="h-56" role="img" aria-label={label}>{children}</div>
        )}
      </CardContent>
    </Card>
  );
}

/** Anki-style statistics: today, true retention, card states, review history, forecast and distributions. */
export default function Stats() {
  const navigate = useNavigate();
  const load = useFlashcards((s) => s.load);
  const loaded = useFlashcards((s) => s.loaded);
  const allCards = useFlashcards((s) => s.cards);
  const decks = useFlashcards((s) => s.decks);
  const [deckId, setDeckId] = useState('all');
  const [range, setRange] = useState(30);
  const [log, setLog] = useState<ReviewLogEntry[] | null>(null);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void db.reviewLog.toArray().then(setLog); }, []);

  const todayKey = toLocalDateKey(new Date());
  const cards = useMemo(() => (deckId === 'all' ? allCards : allCards.filter((c) => c.deckId === deckId)), [allCards, deckId]);
  const entries = useMemo(() => (deckId === 'all' ? log ?? [] : (log ?? []).filter((e) => e.deckId === deckId)), [log, deckId]);

  const counts = useMemo(() => cardCounts(cards, todayKey), [cards, todayKey]);
  const today = useMemo(() => todaySummary(entries, todayKey), [entries, todayKey]);
  const retention = useMemo(() => trueRetention(entries, todayKey, range), [entries, todayKey, range]);
  const history = useMemo(() => reviewsByDay(entries, todayKey, range), [entries, todayKey, range]);
  const ahead = useMemo(() => forecast(cards, todayKey, 30), [cards, todayKey]);
  const intervals = useMemo(() => intervalBuckets(cards), [cards]);
  const ease = useMemo(() => easeBuckets(cards), [cards]);
  const streak = useMemo(() => studyStreakDays(entries, todayKey), [entries, todayKey]);
  const pct = (n: number | null) => (n === null ? '—' : `${n}%`);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/flashcards')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> All decks
      </Button>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Flashcard statistics</h1>
        <div className="flex flex-wrap gap-2">
          <label className="text-sm">
            <span className="sr-only">Deck</span>
            <select value={deckId} onChange={(e) => setDeckId(e.target.value)} className="h-8 max-w-[14rem] rounded-lg border border-input bg-background px-2 text-sm">
              <option value="all">All decks</option>
              {decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label className="text-sm">
            <span className="sr-only">Period</span>
            <select value={range} onChange={(e) => setRange(Number(e.target.value))} className="h-8 rounded-lg border border-input bg-background px-2 text-sm">
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last year</option>
            </select>
          </label>
        </div>
      </div>

      {!loaded || log === null ? (
        <Skeleton className="h-64 w-full" aria-hidden />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Today</CardTitle></CardHeader>
            <CardContent>
              {today.answered === 0 ? (
                <p className="text-sm text-muted-foreground">No cards studied today yet.</p>
              ) : (
                <dl className="grid grid-cols-3 gap-3">
                  <Stat label="Answered" value={String(today.answered)} />
                  <Stat label="Again" value={String(today.again)} />
                  <Stat label="Correct" value={pct(today.correctPercent)} hint={`${today.minutes} min`} />
                </dl>
              )}
              <p className="mt-3 text-sm text-muted-foreground">Study streak: {streak} day{streak === 1 ? '' : 's'}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">True retention</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-3 gap-3">
                <Stat label="Young cards" value={pct(retention.young.percent)} hint={`${retention.young.total} reviews`} />
                <Stat label="Mature cards" value={pct(retention.mature.percent)} hint={`${retention.mature.total} reviews`} />
                <Stat label="All" value={pct(retention.all.percent)} hint={`${retention.all.total} reviews`} />
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">
                Share of review answers that were not “Again” over the last {range} days. Mature = interval of 21 days or more.
              </p>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="pb-2"><CardTitle className="text-base">Card counts</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                <Stat label="New" value={String(counts.new)} />
                <Stat label="Learning" value={String(counts.learning)} />
                <Stat label="Young" value={String(counts.young)} />
                <Stat label="Mature" value={String(counts.mature)} />
                <Stat label="Suspended" value={String(counts.suspended)} />
                <Stat label="Buried" value={String(counts.buried)} />
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">{counts.total} cards in total.</p>
            </CardContent>
          </Card>

          <ChartCard title="Reviews" label={`Answers per day over the last ${range} days`} empty={history.every((d) => d.total === 0)}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history.map((d) => ({ ...d, date: d.day.slice(5) }))} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={chartText} interval="preserveStartEnd" minTickGap={28} />
                <YAxis tick={chartText} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={chartText} />
                <Bar dataKey="new" name="New" stackId="a" fill="var(--chart-1)" />
                <Bar dataKey="learning" name="Learning" stackId="a" fill="var(--chart-4)" />
                <Bar dataKey="review" name="Review" stackId="a" fill="var(--chart-2)" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Forecast: reviews due" label="Review cards due on each of the next 30 days" empty={ahead.every((d) => d.count === 0)}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ahead.map((d) => ({ ...d, date: d.day.slice(5) }))} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={chartText} interval="preserveStartEnd" minTickGap={28} />
                <YAxis tick={chartText} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Due" fill="var(--chart-1)" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Review intervals" label="Number of review cards by interval" empty={intervals.every((b) => b.count === 0)}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={intervals} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={chartText} />
                <YAxis tick={chartText} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Cards" fill="var(--chart-2)" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Card ease" label="Number of studied cards by ease" empty={ease.every((b) => b.count === 0)}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ease} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={chartText} />
                <YAxis tick={chartText} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Cards" fill="var(--chart-3)" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}
    </div>
  );
}
