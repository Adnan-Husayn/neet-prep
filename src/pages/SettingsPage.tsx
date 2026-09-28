import { AccountSettings } from '@/components/settings/AccountSettings';
import { AppearanceSettings } from '@/components/settings/AppearanceSettings';
import { DataSettings } from '@/components/settings/DataSettings';
import { ExamSettings } from '@/components/settings/ExamSettings';
import { StudySettings } from '@/components/settings/StudySettings';

/**
 * Settings (spec Section 30). Account, Exam, Study, and Appearance are fully
 * functional in Phase 2; Data (export/import/reset) is marked as Phase 15.
 */
export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your account, exam goals, study pace, and appearance. Changes save instantly.
        </p>
      </div>
      <div className="grid gap-6">
        <AccountSettings />
        <ExamSettings />
        <StudySettings />
        <AppearanceSettings />
        <DataSettings />
      </div>
    </div>
  );
}
