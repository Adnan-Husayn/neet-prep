import { useNavigate } from 'react-router-dom';
import { Compass, FlaskConical, Layers } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

/**
 * Friendly guidance for new users — real next steps, not zero charts (spec Section 4).
 */
export default function DashboardEmptyState() {
  const navigate = useNavigate();

  const steps = [
    {
      icon: Layers,
      title: 'Pick up your flashcards',
      body: '120 cards are ready across 12 starter chapters — a gentle way to warm up.',
      cta: 'Review flashcards',
      href: '/flashcards',
    },
    {
      icon: FlaskConical,
      title: 'Try 10 practice questions',
      body: 'Pick any chapter. Your first attempts teach the dashboard what to recommend.',
      cta: 'Start practicing',
      href: '/practice',
    },
    {
      icon: Compass,
      title: 'Browse the syllabus',
      body: 'See every unit and chapter of the NEET syllabus and how your prep is shaping up, topic by topic.',
      cta: 'Open syllabus',
      href: '/syllabus',
    },
  ];

  return (
    <Card className="border-dashed">
      <CardContent className="space-y-4 p-6 text-center sm:p-8">
        <p className="mx-auto max-w-md text-lg font-semibold tracking-tight">
          Your dashboard is waiting for its first data
        </p>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">
          Nothing to chart yet — and that's completely fine. Every topper's graph started
          exactly here. Pick any one of these to get going:
        </p>
        <div className="mx-auto grid max-w-2xl gap-3 text-left sm:grid-cols-3">
          {steps.map((s) => (
            <button
              key={s.title}
              type="button"
              onClick={() => navigate(s.href)}
              className="group rounded-xl border border-border p-4 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <s.icon className="h-5 w-5 text-primary" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold">{s.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.body}</p>
              <p className="mt-2 text-xs font-medium text-primary group-hover:underline">{s.cta} →</p>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
