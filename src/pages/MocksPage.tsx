import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

const MockHub = lazy(() => import('./mocks/MockHub'));
const MockSetup = lazy(() => import('./mocks/MockSetup'));
const MockExam = lazy(() => import('./mocks/MockExam'));
const MockResult = lazy(() => import('./mocks/MockResult'));

/**
 * Mocks section (spec Sections 10–11): hub, setup, exam, results.
 * The exam route keeps the mock id in the URL so a refresh resumes
 * the same in-progress test.
 */
export default function MocksPage() {
  return (
    <Routes>
      <Route index element={<MockHub />} />
      <Route path="new" element={<MockSetup />} />
      <Route path=":id" element={<MockExam />} />
      <Route path=":id/result" element={<MockResult />} />
      <Route path="*" element={<Navigate to="." replace />} />
    </Routes>
  );
}
