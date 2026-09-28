import { greetingFor, supportiveLine } from '@/lib/greeting';
import { useAuth } from '@/store/auth';

/** Time-of-day greeting with the stored display name + a supportive line (spec Section 4). */
export default function GreetingHeader() {
  const displayName = useAuth((s) => s.record?.displayName ?? 'there');
  const now = new Date();

  return (
    <div className="space-y-1">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {greetingFor(now)}, {displayName}
      </h1>
      <p className="text-sm text-muted-foreground">{supportiveLine(now)}</p>
    </div>
  );
}
