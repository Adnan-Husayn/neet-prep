import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Minus, Plus } from 'lucide-react';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';
import { defaultSettings, defaultTargetYear } from '@/lib/onboarding';
import { numberField, numberInputOnChange } from '@/lib/forms';
import type { PrepLevel, StudyTimePreference, SubjectConfidence } from '@/types/settings';
import { Logo } from '@/components/brand/Logo';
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
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';

const confidenceLevel = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);

const confidenceSchema = z.object({
  physics: confidenceLevel,
  chemistry: confidenceLevel,
  biology: confidenceLevel,
});

const setupSchema = z.object({
  displayName: z.string().trim().max(40, 'Keep it under 40 characters.'),
  targetYear: numberField({ min: 2024, max: 2040, label: 'Target year' }),
  targetScore: numberField({ min: 0, max: 720, label: 'Target score' }),
  prepLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  studyTimePreference: z.enum(['morning', 'afternoon', 'evening', 'night']),
  dailyStudyMinutes: numberField({ min: 15, max: 960, label: 'Daily study goal' }),
  dailyQuestionTarget: numberField({ min: 5, max: 1000, label: 'Daily question goal' }),
  subjectConfidence: confidenceSchema,
});

type SetupValues = z.infer<typeof setupSchema>;

const STEPS = [
  { title: 'Welcome', description: 'What should we call you?' },
  { title: 'Exam goals', description: 'When is your NEET-UG, and what are you aiming for?' },
  { title: 'Preparation level', description: 'Where are you starting from?' },
  { title: 'Study rhythm', description: 'When do you focus best?' },
  { title: 'Daily targets', description: 'Set a sustainable daily pace.' },
  { title: 'Subject confidence', description: 'Rate yourself 1–5. Weaker subjects get more weight in your plan.' },
  { title: 'All set', description: 'Review and start.' },
] as const;

const PREP_LEVELS: { value: PrepLevel; title: string; description: string }[] = [
  { value: 'beginner', title: 'Beginner', description: 'Starting fresh or restarting after a gap.' },
  { value: 'intermediate', title: 'Intermediate', description: 'Syllabus partly covered, concepts need work.' },
  { value: 'advanced', title: 'Advanced', description: 'Syllabus mostly done — focused on revision and mocks.' },
];

const STUDY_TIMES: { value: StudyTimePreference; title: string; description: string }[] = [
  { value: 'morning', title: 'Morning', description: 'Before noon' },
  { value: 'afternoon', title: 'Afternoon', description: 'Noon to evening' },
  { value: 'evening', title: 'Evening', description: 'Evening hours' },
  { value: 'night', title: 'Night', description: 'Late night' },
];

const SUBJECTS: { key: keyof SubjectConfidence; label: string }[] = [
  { key: 'physics', label: 'Physics' },
  { key: 'chemistry', label: 'Chemistry' },
  { key: 'biology', label: 'Biology' },
];

const CONFIDENCE_LABELS = ['Shaky', 'Weak', 'Okay', 'Solid', 'Strong'] as const;

function ConfidenceStepper({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{CONFIDENCE_LABELS[value - 1]}</p>
      </div>
      <div className="flex items-center gap-2" role="group" aria-label={`${label} confidence`}>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          disabled={value <= 1}
          onClick={() => onChange(value - 1)}
          aria-label={`Decrease ${label} confidence`}
        >
          <Minus className="size-4" aria-hidden />
        </Button>
        <span className="w-6 text-center text-lg font-semibold tabular-nums" aria-live="polite">
          {value}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          disabled={value >= 5}
          onClick={() => onChange(value + 1)}
          aria-label={`Increase ${label} confidence`}
        >
          <Plus className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

/**
 * First-time setup wizard (spec Section 3): login → setup → dashboard.
 * Every field is skippable with sensible defaults; everything is editable
 * later in Settings.
 */
export function SetupWizard() {
  const [step, setStep] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const changeDisplayName = useAuth((s) => s.changeDisplayName);
  const authDisplayName = useAuth((s) => s.record?.displayName ?? '');
  const completeSetup = useSettings((s) => s.completeSetup);

  const defaults = defaultSettings();

  const form = useForm<SetupValues>({
    resolver: zodResolver(setupSchema),
    defaultValues: {
      displayName: authDisplayName,
      targetYear: defaultTargetYear(),
      targetScore: defaults.targetScore,
      prepLevel: defaults.prepLevel,
      studyTimePreference: defaults.studyTimePreference,
      dailyStudyMinutes: defaults.dailyStudyMinutes,
      dailyQuestionTarget: defaults.dailyQuestionTarget,
      subjectConfidence: defaults.subjectConfidence,
    },
    mode: 'onTouched',
  });

  const stepFields: (keyof SetupValues | `subjectConfidence.${keyof SubjectConfidence}`)[][] = [
    [],
    ['targetYear', 'targetScore'],
    ['prepLevel'],
    ['studyTimePreference'],
    ['dailyStudyMinutes', 'dailyQuestionTarget'],
    ['subjectConfidence.physics', 'subjectConfidence.chemistry', 'subjectConfidence.biology'],
    [],
  ];

  async function next() {
    const fields = stepFields[step] ?? [];
    const ok = await form.trigger(fields);
    if (ok) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function back() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function finish(values: SetupValues) {
    setFinishing(true);
    try {
      const name = values.displayName.trim();
      if (name && name !== authDisplayName) {
        await changeDisplayName(name);
      }
      await completeSetup({
        targetYear: values.targetYear,
        targetScore: values.targetScore,
        prepLevel: values.prepLevel,
        studyTimePreference: values.studyTimePreference,
        dailyStudyMinutes: values.dailyStudyMinutes,
        dailyQuestionTarget: values.dailyQuestionTarget,
        subjectConfidence: values.subjectConfidence,
      });
    } finally {
      setFinishing(false);
    }
  }

  /** Skip the rest of the wizard — sensible defaults fill every remaining field. */
  function skipForNow() {
    const d = defaultSettings();
    finish({
      displayName: form.getValues('displayName') || authDisplayName,
      targetYear: d.targetYear,
      targetScore: d.targetScore,
      prepLevel: d.prepLevel,
      studyTimePreference: d.studyTimePreference,
      dailyStudyMinutes: d.dailyStudyMinutes,
      dailyQuestionTarget: d.dailyQuestionTarget,
      subjectConfidence: d.subjectConfidence,
    });
  }

  const isLast = step === STEPS.length - 1;
  const values = form.watch();
  const currentStep = STEPS[step] ?? STEPS[0];

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center gap-3">
          <Logo size={36} />
          <div>
            <p className="text-sm font-semibold">Let&apos;s set up your prep</p>
            <p className="text-xs text-muted-foreground">
              Step {step + 1} of {STEPS.length}
            </p>
          </div>
        </div>
        <Progress value={((step + 1) / STEPS.length) * 100} className="mb-6" aria-hidden />

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{currentStep.title}</CardTitle>
            <CardDescription>{currentStep.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(finish)}
                className="grid gap-4"
                noValidate
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.18 }}
                    className="grid gap-4"
                  >
                    {step === 0 && (
                      <FormField
                        control={form.control}
                        name="displayName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Display name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="What should we call you?" autoFocus maxLength={40} />
                            </FormControl>
                            <FormDescription>
                              Used in greetings like “Good evening, Abdul”. You can change it anytime.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {step === 1 && (
                      <>
                        <FormField
                          control={form.control}
                          name="targetYear"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>NEET-UG target year</FormLabel>
                              <FormControl>
                                <Input {...field} type="number" inputMode="numeric" min={2024} max={2040}  onChange={numberInputOnChange(field.onChange)} />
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
                                <Input {...field} type="number" inputMode="numeric" min={0} max={720}  onChange={numberInputOnChange(field.onChange)} />
                              </FormControl>
                              <FormDescription>Aim high — this shapes your plan&apos;s intensity.</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </>
                    )}

                    {step === 2 && (
                      <FormField
                        control={form.control}
                        name="prepLevel"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="sr-only">Preparation level</FormLabel>
                            <FormControl>
                              <RadioGroup
                                value={field.value}
                                onValueChange={field.onChange}
                                className="grid gap-3"
                              >
                                {PREP_LEVELS.map((level) => (
                                  <label
                                    key={level.value}
                                    className={cn(
                                      'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors',
                                      field.value === level.value
                                        ? 'border-primary bg-accent'
                                        : 'border-border hover:border-muted-foreground/40',
                                    )}
                                  >
                                    <RadioGroupItem value={level.value} className="mt-0.5" />
                                    <span>
                                      <span className="block text-sm font-medium">{level.title}</span>
                                      <span className="block text-xs text-muted-foreground">
                                        {level.description}
                                      </span>
                                    </span>
                                  </label>
                                ))}
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {step === 3 && (
                      <FormField
                        control={form.control}
                        name="studyTimePreference"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="sr-only">Preferred study time</FormLabel>
                            <FormControl>
                              <RadioGroup
                                value={field.value}
                                onValueChange={field.onChange}
                                className="grid grid-cols-2 gap-3"
                              >
                                {STUDY_TIMES.map((t) => (
                                  <label
                                    key={t.value}
                                    className={cn(
                                      'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors',
                                      field.value === t.value
                                        ? 'border-primary bg-accent'
                                        : 'border-border hover:border-muted-foreground/40',
                                    )}
                                  >
                                    <RadioGroupItem value={t.value} className="mt-0.5" />
                                    <span>
                                      <span className="block text-sm font-medium">{t.title}</span>
                                      <span className="block text-xs text-muted-foreground">{t.description}</span>
                                    </span>
                                  </label>
                                ))}
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {step === 4 && (
                      <>
                        <FormField
                          control={form.control}
                          name="dailyStudyMinutes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Daily study target (minutes)</FormLabel>
                              <FormControl>
                                <Input {...field} type="number" inputMode="numeric" min={15} max={960}  onChange={numberInputOnChange(field.onChange)} />
                              </FormControl>
                              <FormDescription>Focused study time per day, excluding breaks.</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="dailyQuestionTarget"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Daily question target</FormLabel>
                              <FormControl>
                                <Input {...field} type="number" inputMode="numeric" min={5} max={1000}  onChange={numberInputOnChange(field.onChange)} />
                              </FormControl>
                              <FormDescription>Practice + PYQ questions per day.</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </>
                    )}

                    {step === 5 && (
                      <div className="grid gap-3">
                        {SUBJECTS.map(({ key, label }) => (
                          <FormField
                            key={key}
                            control={form.control}
                            name={`subjectConfidence.${key}`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <ConfidenceStepper
                                    label={label}
                                    value={field.value}
                                    onChange={field.onChange}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ))}
                        <p className="text-xs text-muted-foreground">
                          Be honest — subjects you rate lower will get more weight in your first
                          study plans.
                        </p>
                      </div>
                    )}

                    {step === 6 && (
                      <dl className="grid gap-3 rounded-xl bg-muted/60 p-4 text-sm">
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Name</dt>
                          <dd className="font-medium">{values.displayName || authDisplayName || '—'}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">NEET-UG</dt>
                          <dd className="font-medium">{values.targetYear}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Target score</dt>
                          <dd className="font-medium">{values.targetScore} / 720</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Level</dt>
                          <dd className="font-medium capitalize">{values.prepLevel}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Study time</dt>
                          <dd className="font-medium capitalize">{values.studyTimePreference}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Daily targets</dt>
                          <dd className="font-medium">
                            {values.dailyStudyMinutes} min · {values.dailyQuestionTarget} questions
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Confidence</dt>
                          <dd className="font-medium">
                            P {values.subjectConfidence.physics} · C {values.subjectConfidence.chemistry} · B{' '}
                            {values.subjectConfidence.biology}
                          </dd>
                        </div>
                      </dl>
                    )}
                  </motion.div>
                </AnimatePresence>

                <div className="mt-2 flex items-center justify-between gap-3">
                  <div>
                    {step > 0 && (
                      <Button type="button" variant="ghost" onClick={back} disabled={finishing}>
                        <ArrowLeft className="size-4" aria-hidden />
                        Back
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {!isLast && (
                      <Button type="button" variant="ghost" onClick={skipForNow} disabled={finishing}>
                        Skip for now
                      </Button>
                    )}
                    {isLast ? (
                      <Button type="submit" disabled={finishing}>
                        <Check className="size-4" aria-hidden />
                        {finishing ? 'Saving…' : 'Start preparing'}
                      </Button>
                    ) : (
                      <Button type="button" onClick={next} disabled={finishing}>
                        Continue
                        <ArrowRight className="size-4" aria-hidden />
                      </Button>
                    )}
                  </div>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Everything here can be changed later in Settings.
        </p>
      </div>
    </div>
  );
}
