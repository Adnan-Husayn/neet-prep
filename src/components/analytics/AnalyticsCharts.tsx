/**
 * Analytics charts (spec Section 18). Recharts, theme-aware via CSS
 * variables, every chart with a proper empty state.
 */
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowDownUp } from 'lucide-react';
import type { TrendPoint } from '@/lib/dashboard';
import type {
  ChapterPoint,
  DayPoint,
  DifficultyPoint,
  MockPoint,
  SubjectPoint,
} from '@/lib/analytics';
import { SUBJECT_LABELS } from '@/types/content';

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground" role="status">
      {children}
    </p>
  );
}

const chartText = { fontSize: 11 } as const;

export function AccuracyChart({ series }: { series: TrendPoint[] }) {
  const data = useMemo(
    () =>
      series.map((p) => ({
        date: p.date.slice(5),
        Daily: p.accuracy === null ? null : Math.round(p.accuracy * 10) / 10,
        '7-day avg': p.rolling7 === null ? null : Math.round(p.rolling7 * 10) / 10,
      })),
    [series],
  );
  const hasData = series.some((p) => p.accuracy !== null);
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Accuracy over time</CardTitle>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="h-56" role="img" aria-label="Accuracy over time with 7-day rolling average">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={chartText} interval="preserveStartEnd" minTickGap={32} />
                <YAxis domain={[0, 100]} tick={chartText} tickFormatter={(v: number) => `${v}%`} />
                <Tooltip formatter={(v) => [`${v}%`, '']} />
                <Line type="monotone" dataKey="Daily" stroke="var(--chart-2)" strokeWidth={1.5} dot={false} connectNulls />
                <Line type="monotone" dataKey="7-day avg" stroke="var(--chart-1)" strokeWidth={2.5} dot={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty>Your accuracy trend will appear here once you start practising.</Empty>
        )}
      </CardContent>
    </Card>
  );
}

export function QuestionsChart({ series }: { series: DayPoint[] }) {
  const data = useMemo(
    () => series.map((p) => ({ date: p.date.slice(5), Questions: p.questions })),
    [series],
  );
  const hasData = series.some((p) => p.questions > 0);
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Questions per day</CardTitle>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="h-56" role="img" aria-label="Questions solved per day">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={chartText} interval="preserveStartEnd" minTickGap={32} />
                <YAxis tick={chartText} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="Questions" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty>Nothing here yet. Solve a few questions and this bar chart will fill in.</Empty>
        )}
      </CardContent>
    </Card>
  );
}

export function SubjectRadar({ subjects }: { subjects: SubjectPoint[] }) {
  const data = useMemo(
    () =>
      subjects.map((s) => ({
        subject: SUBJECT_LABELS[s.subject] ?? s.subject,
        Accuracy: s.accuracy,
        questions: s.questions,
      })),
    [subjects],
  );
  const hasData = subjects.some((s) => s.questions > 0);
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Subject performance</CardTitle>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="h-64" role="img" aria-label="Accuracy radar across subjects">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={data} outerRadius="70%">
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="subject" tick={chartText} />
                <Radar dataKey="Accuracy" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.35} />
                <Tooltip formatter={(v) => [`${v}%`, 'Accuracy']} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty>Attempt questions in each subject to see your radar take shape.</Empty>
        )}
      </CardContent>
    </Card>
  );
}

type ChapterSort = 'accuracy' | 'questions' | 'name';

export function ChapterBars({ chapters }: { chapters: ChapterPoint[] }) {
  const [sort, setSort] = useState<ChapterSort>('accuracy');
  const data = useMemo(() => {
    const rows = chapters
      .filter((c) => c.questions > 0)
      .map((c) => ({
        chapter: c.chapter.length > 26 ? `${c.chapter.slice(0, 25)}…` : c.chapter,
        Accuracy: c.accuracy ?? 0,
        Questions: c.questions,
      }));
    switch (sort) {
      case 'accuracy':
        return rows.sort((a, b) => a.Accuracy - b.Accuracy);
      case 'questions':
        return rows.sort((a, b) => b.Questions - a.Questions);
      case 'name':
        return rows.sort((a, b) => a.chapter.localeCompare(b.chapter));
    }
  }, [chapters, sort]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base">Chapter performance</CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSort(sort === 'accuracy' ? 'questions' : sort === 'questions' ? 'name' : 'accuracy')}
          aria-label={`Sort chapters, currently by ${sort}`}
        >
          <ArrowDownUp className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {sort === 'accuracy' ? 'Accuracy' : sort === 'questions' ? 'Questions' : 'Name'}
        </Button>
      </CardHeader>
      <CardContent>
        {data.length > 0 ? (
          <div
            className="h-72"
            role="img"
            aria-label={`Chapter accuracy bars sorted by ${sort}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={chartText} tickFormatter={(v: number) => `${v}%`} />
                <YAxis type="category" dataKey="chapter" tick={chartText} width={130} />
                <Tooltip formatter={(v, name) => (name === 'Accuracy' ? [`${v}%`, name] : [v, name])} />
                <Bar dataKey="Accuracy" fill="var(--chart-2)" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty>Chapter bars appear once you've attempted questions across chapters.</Empty>
        )}
      </CardContent>
    </Card>
  );
}

const DIFFICULTY_LABELS: Record<string, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export function DifficultyChart({ difficulties }: { difficulties: DifficultyPoint[] }) {
  const data = useMemo(
    () =>
      difficulties.map((d) => ({
        difficulty: DIFFICULTY_LABELS[d.difficulty] ?? d.difficulty,
        Accuracy: d.accuracy ?? 0,
        Questions: d.questions,
      })),
    [difficulties],
  );
  const hasData = difficulties.some((d) => d.questions > 0);
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Difficulty performance</CardTitle>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="h-56" role="img" aria-label="Accuracy by difficulty">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="difficulty" tick={chartText} />
                <YAxis domain={[0, 100]} tick={chartText} tickFormatter={(v: number) => `${v}%`} />
                <Tooltip formatter={(v) => [`${v}%`, 'Accuracy']} />
                <Bar dataKey="Accuracy" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty>Easy, Medium and Hard accuracy will show here after your first attempts.</Empty>
        )}
      </CardContent>
    </Card>
  );
}

export function MockTrend({ mocks }: { mocks: MockPoint[] }) {
  const data = useMemo(
    () =>
      mocks.map((m) => ({
        name: m.date.slice(5),
        Score: m.score,
        full: `${m.name} · ${m.score}/${m.maxScore}`,
      })),
    [mocks],
  );
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Mock score trend</CardTitle>
      </CardHeader>
      <CardContent>
        {data.length > 0 ? (
          <div className="h-56" role="img" aria-label="Mock scores over time">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={chartText} interval="preserveStartEnd" minTickGap={32} />
                <YAxis tick={chartText} />
                <Tooltip formatter={(_v, _n, p) => [(p.payload as { full?: string } | undefined)?.full ?? '', 'Score']} />
                <Line type="monotone" dataKey="Score" stroke="var(--chart-4)" strokeWidth={2.5} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty>
            No mocks yet. Finish your first mock test and watch your scores climb here.
          </Empty>
        )}
      </CardContent>
    </Card>
  );
}
