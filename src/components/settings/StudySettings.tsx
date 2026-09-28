import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Save } from 'lucide-react';
import { useSettings } from '@/store/settings';
import type { StudyTimePreference } from '@/types/settings';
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
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const studySchema = z.object({
  dailyStudyMinutes: numberField({ min: 15, max: 960, label: 'Daily study goal' }),
  dailyQuestionTarget: numberField({ min: 1, max: 2000, label: 'Daily question goal' }),
  studyTimePreference: z.enum(['morning', 'afternoon', 'evening', 'night']),
  revisionDueDays: numberField({ min: 1, max: 90, label: 'Revision interval' }),
  flashcardsNewPerDay: numberField({ min: 0, max: 200, label: 'New flashcards' }),
  flashcardsMaxReviews: numberField({ min: 10, max: 1000, label: 'Max reviews' }),
  includeOutOfSyllabus: z.boolean(),
});

const STUDY_TIME_LABELS: Record<StudyTimePreference, string> = {
  morning: 'Morning (before noon)',
  afternoon: 'Afternoon (noon to evening)',
  evening: 'Evening',
  night: 'Night (late)',
};

/** Study section (spec Section 30): daily goals, rhythm, revision + flashcard limits. */
export function StudySettings() {
  const settings = useSettings((s) => s.settings);
  const update = useSettings((s) => s.update);
  const [saved, setSaved] = useState(false);

  const form = useForm<z.infer<typeof studySchema>>({
    resolver: zodResolver(studySchema),
    values: {
      dailyStudyMinutes: settings?.dailyStudyMinutes ?? 240,
      dailyQuestionTarget: settings?.dailyQuestionTarget ?? 100,
      studyTimePreference: settings?.studyTimePreference ?? 'evening',
      revisionDueDays: settings?.revisionDueDays ?? 14,
      flashcardsNewPerDay: settings?.flashcardsNewPerDay ?? 20,
      flashcardsMaxReviews: settings?.flashcardsMaxReviews ?? 100,
      includeOutOfSyllabus: settings?.includeOutOfSyllabus ?? false,
    },
  });

  async function onSubmit(values: z.infer<typeof studySchema>) {
    await update(values);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Study</CardTitle>
        <CardDescription>Daily pace and review cadence. Everything here feeds your plans.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
            <FormField
              control={form.control}
              name="dailyStudyMinutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Daily study goal (minutes)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" inputMode="numeric" min={15} max={960}  onChange={numberInputOnChange(field.onChange)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dailyQuestionTarget"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Daily question goal</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" inputMode="numeric" min={5} max={1000}  onChange={numberInputOnChange(field.onChange)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="studyTimePreference"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Preferred study time</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(Object.keys(STUDY_TIME_LABELS) as StudyTimePreference[]).map((v) => (
                        <SelectItem key={v} value={v}>
                          {STUDY_TIME_LABELS[v]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="revisionDueDays"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Revision due interval (days)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" inputMode="numeric" min={1} max={90}  onChange={numberInputOnChange(field.onChange)} />
                  </FormControl>
                  <FormDescription>A revised topic becomes due again after this long.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="flashcardsNewPerDay"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New flashcards per day</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" inputMode="numeric" min={0} max={200}  onChange={numberInputOnChange(field.onChange)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="flashcardsMaxReviews"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max flashcard reviews per day</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" inputMode="numeric" min={10} max={1000}  onChange={numberInputOnChange(field.onChange)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="includeOutOfSyllabus"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start gap-3 space-y-0 sm:col-span-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <div className="space-y-1">
                    <FormLabel>Include out-of-syllabus content</FormLabel>
                    <FormDescription>
                      Chapters and topics removed from the NMC NEET-UG 2024 syllabus (e.g. Digestion and
                      Absorption, Potentiometer) are shown with a badge but excluded from practice, mocks,
                      weak topics, recommendations and syllabus progress. Turn this on to study them anyway.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
            <div className="flex items-center gap-3 sm:col-span-2">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                <Save className="size-4" aria-hidden />
                {form.formState.isSubmitting ? 'Saving…' : 'Save study settings'}
              </Button>
              {saved && (
                <p role="status" className="text-sm font-medium text-[var(--success)]">
                  Saved.
                </p>
              )}
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
