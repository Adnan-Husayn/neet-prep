import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, LogIn } from 'lucide-react';
import { useAuth, DEFAULT_USERNAME } from '@/store/auth';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Enter your username.'),
  password: z.string().min(1, 'Enter your password.'),
});

type LoginValues = z.infer<typeof loginSchema>;

/**
 * Local sign-in screen (spec Section 2). A privacy lock for this device —
 * the UI says plainly that it is not genuine client-side security.
 */
export function LoginPage() {
  const login = useAuth((s) => s.login);
  const serverError = useAuth((s) => s.error);
  const stillDefault = useAuth((s) => s.record?.passwordChangedAt === null);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  async function onSubmit(values: LoginValues) {
    setSubmitting(true);
    try {
      await login(values.username, values.password);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo size={48} />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">NEET Prep</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Your personal exam-preparation workspace
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lock className="size-4 text-muted-foreground" aria-hidden />
              Sign in
            </CardTitle>
            <CardDescription>
              This is a <strong className="font-medium text-foreground">local privacy lock</strong>{' '}
              for your data on this device — not bank-grade security. Anyone with access to this
              device could read the stored data.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          autoComplete="username"
                          autoFocus
                          placeholder="Your username"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          autoComplete="current-password"
                          placeholder="Your password"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {serverError && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {serverError}
                  </p>
                )}
                <Button type="submit" className="w-full" disabled={submitting}>
                  <LogIn className="size-4" aria-hidden />
                  {submitting ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>
            </Form>

            {stillDefault && (
              <p className="mt-4 rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
                First launch? The default sign-in is{' '}
                <code className="font-mono font-medium text-foreground">{DEFAULT_USERNAME}</code>
                {' / '}
                <code className="font-mono font-medium text-foreground">kian</code>. You&apos;ll be
                asked to change it after signing in.
              </p>
            )}
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Your data never leaves this device. Closing the browser never loses progress.
        </p>
      </div>
    </div>
  );
}
