import { lazy } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import AppLayout from '@/components/layout/AppLayout';
import { AuthGate } from '@/components/auth/AuthGate';
import { AppearanceEffects } from '@/components/appearance/AppearanceEffects';
import { PersistenceBanner } from '@/components/pwa/PersistenceBanner';
import { UpdateBanner } from '@/components/pwa/UpdateBanner';
import { useUiStore } from '@/store/ui';

/**
 * Makes framer-motion honor both the OS reduced-motion preference
 * ("user") and the in-app "animations off" toggle ("always").
 * The CSS `.no-motion` class covers CSS transitions/animations;
 * MotionConfig covers JS-driven motion components.
 */
function MotionPrefs({ children }: { children: React.ReactNode }) {
  const animationsEnabled = useUiStore((s) => s.animationsEnabled);
  return (
    <MotionConfig reducedMotion={animationsEnabled ? 'user' : 'always'}>
      {children}
    </MotionConfig>
  );
}

/*
 * Route-level lazy loading (Section 39): each section is its own chunk,
 * so the first paint only downloads the shell.
 *
 * HashRouter is deliberate: the build is a static site (Section 1) and
 * hash routing works on Netlify, Vercel and GitHub Pages with zero
 * server rewrites.
 */
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const SyllabusPage = lazy(() => import('@/pages/SyllabusPage'));
const ChapterPage = lazy(() => import('@/pages/ChapterPage'));
const PracticePage = lazy(() => import('@/pages/PracticePage'));
const PyqPage = lazy(() => import('@/pages/PyqPage'));
const MocksPage = lazy(() => import('@/pages/MocksPage'));
const RevisionPage = lazy(() => import('@/pages/RevisionPage'));
const FlashcardsPage = lazy(() => import('@/pages/FlashcardsPage'));
const DiagramsPage = lazy(() => import('@/pages/DiagramsPage'));
const MistakesPage = lazy(() => import('@/pages/MistakesPage'));
const SavedPage = lazy(() => import('@/pages/SavedPage'));
const NotesPage = lazy(() => import('@/pages/NotesPage'));
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage'));
const PlannerPage = lazy(() => import('@/pages/PlannerPage'));
const FocusPage = lazy(() => import('@/pages/FocusPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

export default function App() {
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppearanceEffects />
      <UpdateBanner />
      <PersistenceBanner />
      <MotionPrefs>
      <AuthGate>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="syllabus" element={<SyllabusPage />} />
            <Route path="syllabus/:chapterId" element={<ChapterPage />} />
            <Route path="practice" element={<PracticePage />} />
            <Route path="pyq" element={<PyqPage />} />
            <Route path="mocks/*" element={<MocksPage />} />
            <Route path="revision/*" element={<RevisionPage />} />
            <Route path="flashcards/*" element={<FlashcardsPage />} />
            <Route path="diagrams/*" element={<DiagramsPage />} />
            <Route path="mistakes" element={<MistakesPage />} />
            <Route path="saved" element={<SavedPage />} />
            <Route path="notes" element={<NotesPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="planner" element={<PlannerPage />} />
            <Route path="focus" element={<FocusPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AuthGate>
      </MotionPrefs>
    </HashRouter>
  );
}
