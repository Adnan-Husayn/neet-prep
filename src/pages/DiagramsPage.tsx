import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

const DiagramList = lazy(() => import('./diagrams/DiagramList'));
const DiagramViewer = lazy(() => import('./diagrams/DiagramViewer'));
const DiagramPractice = lazy(() => import('./diagrams/DiagramPractice'));

/** Diagrams section (spec Section 15). */
export default function DiagramsPage() {
  return (
    <Routes>
      <Route index element={<DiagramList />} />
      <Route path=":diagramId" element={<DiagramViewer />} />
      <Route path=":diagramId/practice" element={<DiagramPractice />} />
      <Route path="*" element={<Navigate to="." replace />} />
    </Routes>
  );
}
