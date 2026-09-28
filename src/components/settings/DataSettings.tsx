import { Database } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Data section. Export / import / reset ship in Phase 15 — this card marks
 * that clearly instead of faking the buttons.
 */
export function DataSettings() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle className="text-base">Data</CardTitle>
          <Badge variant="secondary">Coming in Phase 15</Badge>
        </div>
        <CardDescription>
          Your data lives in this browser&apos;s IndexedDB and never leaves the device.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled aria-describedby="data-phase-note">
            <Database className="size-4" aria-hidden />
            Export backup
          </Button>
          <Button variant="outline" disabled aria-describedby="data-phase-note">
            Import backup
          </Button>
          <Button variant="destructive" disabled aria-describedby="data-phase-note">
            Reset all data
          </Button>
        </div>
        <p id="data-phase-note" className="text-xs text-muted-foreground">
          Full JSON export, validated import, and a guarded reset with backup reminders arrive in
          Phase 15. Nothing here is wired up yet — the buttons stay disabled until then.
        </p>
      </CardContent>
    </Card>
  );
}
