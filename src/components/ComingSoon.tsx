import { CircleDashed, ListChecks } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NAV_ITEMS } from '@/lib/navigation';

interface ComingSoonProps {
  /** Route path, used to look up the section's metadata in NAV_ITEMS. */
  path: string;
}

/**
 * Placeholder for sections built in later phases (Section 0 rule):
 * clearly marked "Coming in Phase N" with the real plan — never a fake UI.
 */
export default function ComingSoon({ path }: ComingSoonProps) {
  const item = NAV_ITEMS.find((i) => i.path === path);
  if (!item) return null;
  const Icon = item.icon;

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-6">
      <Card className="overflow-hidden">
        <CardHeader className="items-center pb-2 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Icon className="h-7 w-7" aria-hidden="true" />
          </span>
          <Badge variant="info" className="mt-3">
            <CircleDashed className="h-3 w-3" aria-hidden="true" />
            Coming in Phase {item.phase}
          </Badge>
          <CardTitle className="mt-2 text-xl">{item.label}</CardTitle>
          <CardDescription className="max-w-md text-center">{item.blurb}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <ListChecks className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Planned for this section
          </p>
          <ul className="space-y-1.5">
            {item.planned.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm text-muted-foreground">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-border" />
                {feature}
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
            This page is intentionally quiet for now — Phase {item.phase} will replace it with the
            real, working section. Nothing here pretends to work.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
