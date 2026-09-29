import { AccountSettings } from '@/components/settings/AccountSettings';
import { AppearanceSettings } from '@/components/settings/AppearanceSettings';
import { DataSettings } from '@/components/settings/DataSettings';
import { ExamSettings } from '@/components/settings/ExamSettings';
import { FlashcardSchedulingSettings } from '@/components/settings/FlashcardSchedulingSettings';
import { StudySettings } from '@/components/settings/StudySettings';

/**
 * Settings (spec Section 30). Account, Exam, Study, Appearance, and Data
 * (export/import/reset) are all functional.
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
        <FlashcardSchedulingSettings />
        <AppearanceSettings />
        <DataSettings />
      </div>
    </div>
  );
}
