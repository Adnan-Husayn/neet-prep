import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound, LogOut, Save } from 'lucide-react';
import { useAuth } from '@/store/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

const displayNameSchema = z.object({
  displayName: z.string().trim().min(1, 'Display name cannot be empty.').max(40, 'Keep it under 40 characters.'),
});

const usernameSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{3,32}$/, 'Use 3–32 characters: letters, numbers, . _ -'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: z.string().min(4, 'Use at least 4 characters.').max(128, 'Keep it under 128 characters.'),
    confirmPassword: z.string().min(1, 'Repeat the new password.'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'The two passwords do not match.',
    path: ['confirmPassword'],
  });

function SavedNote({ show, children }: { show: boolean; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <p role="status" className="text-sm font-medium text-[var(--success)]">
      {children}
    </p>
  );
}

/** Account section (spec Section 30): display name, username, password, logout. */
export function AccountSettings() {
  const record = useAuth((s) => s.record);
  const changeDisplayName = useAuth((s) => s.changeDisplayName);
  const changeUsername = useAuth((s) => s.changeUsername);
  const changePassword = useAuth((s) => s.changePassword);
  const logout = useAuth((s) => s.logout);

  const [nameSaved, setNameSaved] = useState(false);
  const [usernameSaved, setUsernameSaved] = useState(false);
  const [pwDialogOpen, setPwDialogOpen] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaved, setPwSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const nameForm = useForm<z.infer<typeof displayNameSchema>>({
    resolver: zodResolver(displayNameSchema),
    values: { displayName: record?.displayName ?? '' },
  });

  const usernameForm = useForm<z.infer<typeof usernameSchema>>({
    resolver: zodResolver(usernameSchema),
    values: { username: record?.username ?? '' },
  });

  const pwForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  async function onSaveName(values: z.infer<typeof displayNameSchema>) {
    setFormError(null);
    try {
      await changeDisplayName(values.displayName);
      setNameSaved(true);
      setTimeout(() => setNameSaved(false), 3000);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not save.');
    }
  }

  async function onSaveUsername(values: z.infer<typeof usernameSchema>) {
    setFormError(null);
    try {
      await changeUsername(values.username);
      setUsernameSaved(true);
      setTimeout(() => setUsernameSaved(false), 3000);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not save.');
    }
  }

  async function onChangePassword(values: z.infer<typeof passwordSchema>) {
    setPwError(null);
    try {
      await changePassword(values.currentPassword, values.newPassword);
      pwForm.reset();
      setPwDialogOpen(false);
      setPwSaved(true);
      setTimeout(() => setPwSaved(false), 4000);
    } catch (e) {
      setPwError(e instanceof Error ? e.message : 'Could not change password.');
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Account</CardTitle>
        <CardDescription>
          Signed in as <span className="font-medium text-foreground">{record?.username}</span> on
          this device. This is a local privacy lock — not bank-grade security.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <Form {...nameForm}>
          <form onSubmit={nameForm.handleSubmit(onSaveName)} className="grid gap-3" noValidate>
            <FormField
              control={nameForm.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Display name</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input {...field} maxLength={40} placeholder="e.g. Abdul" />
                    </FormControl>
                    <Button type="submit" variant="outline" disabled={nameForm.formState.isSubmitting}>
                      <Save className="size-4" aria-hidden />
                      Save
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        <SavedNote show={nameSaved}>Display name saved.</SavedNote>

        <Separator />

        <Form {...usernameForm}>
          <form onSubmit={usernameForm.handleSubmit(onSaveUsername)} className="grid gap-3" noValidate>
            <FormField
              control={usernameForm.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input {...field} autoComplete="username" maxLength={32} />
                    </FormControl>
                    <Button type="submit" variant="outline" disabled={usernameForm.formState.isSubmitting}>
                      <Save className="size-4" aria-hidden />
                      Save
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        <SavedNote show={usernameSaved}>Username saved.</SavedNote>

        {formError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {formError}
          </p>
        )}

        <Separator />

        <div className="flex flex-wrap items-center gap-3">
          <Dialog open={pwDialogOpen} onOpenChange={(open) => { setPwDialogOpen(open); setPwError(null); }}>
            <Button variant="outline" onClick={() => setPwDialogOpen(true)}>
              <KeyRound className="size-4" aria-hidden />
              Change password
            </Button>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Change password</DialogTitle>
                <DialogDescription>
                  You&apos;ll need your current password. The new one is stored only as a salted
                  hash on this device.
                </DialogDescription>
              </DialogHeader>
              <Form {...pwForm}>
                <form onSubmit={pwForm.handleSubmit(onChangePassword)} className="grid gap-4" noValidate>
                  <FormField
                    control={pwForm.control}
                    name="currentPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current password</FormLabel>
                        <FormControl>
                          <Input {...field} type="password" autoComplete="current-password" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={pwForm.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>New password</FormLabel>
                        <FormControl>
                          <Input {...field} type="password" autoComplete="new-password" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={pwForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Repeat new password</FormLabel>
                        <FormControl>
                          <Input {...field} type="password" autoComplete="new-password" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {pwError && (
                    <p role="alert" className="text-sm font-medium text-destructive">
                      {pwError}
                    </p>
                  )}
                  <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setPwDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={pwForm.formState.isSubmitting}>
                      {pwForm.formState.isSubmitting ? 'Saving…' : 'Change password'}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          <Button variant="ghost" onClick={() => logout()}>
            <LogOut className="size-4" aria-hidden />
            Sign out
          </Button>
          <SavedNote show={pwSaved}>Password changed.</SavedNote>
        </div>
      </CardContent>
    </Card>
  );
}
