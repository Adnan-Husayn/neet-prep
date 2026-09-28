import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TrendPoint } from '@/lib/dashboard';
import type { MockTest } from '@/types/mocks';

function mockScore(m: MockTest): number | null {
  const r = m.result;
  if (!r) return null;
  return Math.round((r.score / r.maxScore) * 100);
}

/** Improvement panel: 30-day accuracy trend + last 3 mock scores (spec Section 4). */
export default function ImprovementPanel({
  trend,
  lastMocks,
}: {
  trend: TrendPoint[];
  lastMocks: MockTest[];
}) {
  const data = trend.map((p) => ({
    date: p.date.slice(5),
    Accuracy: p.accuracy,
    '7-day avg': p.rolling7 !== null ? Math.round(p.rolling7 * 10) / 10 : null,
  }));
  const hasTrendData = trend.some((p) => p.accuracy !== null);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <TrendingUp className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          Are you improving?
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasTrendData ? (
          <div className="h-44" role="img" aria-label="Accuracy trend over the last 30 days">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={6} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line type="monotone" dataKey="Accuracy" stroke="var(--chart-2)" strokeWidth={1.5} dot={false} connectNulls />
                <Line type="monotone" dataKey="7-day avg" stroke="var(--chart-1)" strokeWidth={2} dot={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
            Your accuracy trend will appear here once you start practising. Every attempt counts —
            even a short session moves this line.
          </p>
        )}

        <div>
          <p className="mb-2 text-sm font-semibold">Recent mocks</p>
          {lastMocks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No mocks yet. When you finish your first full-length mock, its score will land here.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {lastMocks.map((m) => (
                <li key={m.id} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {new Date(m.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                  </span>
                  <span className="font-semibold">
                    {mockScore(m) === null ? '—' : `${mockScore(m)}%`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
