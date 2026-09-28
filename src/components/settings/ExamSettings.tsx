import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Save } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { numberField, numberInputOnChange } from '@/lib/forms';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const examSchema = z.object({
  targetYear: numberField({ min: 2024, max: 2040, label: 'Target year' }),
  targetScore: numberField({ min: 0, max: 720, label: 'Target score' }),
});

/** Exam section (spec Section 30): NEET year + target score. */
export function ExamSettings() {
  const settings = useSettings((s) => s.settings);
  const update = useSettings((s) => s.update);
  const [saved, setSaved] = useState(false);

  const form = useForm<z.infer<typeof examSchema>>({
    resolver: zodResolver(examSchema),
    values: {
      targetYear: settings?.targetYear ?? new Date().getFullYear() + 1,
      targetScore: settings?.targetScore ?? 650,
    },
  });

  async function onSubmit(values: z.infer<typeof examSchema>) {
    await update(values);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Exam</CardTitle>
        <CardDescription>Your NEET-UG target. Drives countdowns and plan intensity.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
            <FormField
              control={form.control}
              name="targetYear"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>NEET-UG target year</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="number"
                      inputMode="numeric"
                      min={2024}
                      max={2040}
                      onChange={numberInputOnChange(field.onChange)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="targetScore"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Target score (out of 720)</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={720}
                      onChange={numberInputOnChange(field.onChange)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex items-center gap-3 sm:col-span-2">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                <Save className="size-4" aria-hidden />
                {form.formState.isSubmitting ? 'Saving…' : 'Save exam goals'}
              </Button>
              {saved && (
                <p role="status" className="text-sm font-medium text-[var(--success)]">
                  Saved.
                </p>
              )}
            </div>
            <FormDescription className="sm:col-span-2">
              Used by the dashboard countdown (Phase 4) and the study planner (Phase 13).
            </FormDescription>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
