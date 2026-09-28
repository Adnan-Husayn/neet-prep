import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

const SheetList = lazy(() => import('./revision/SheetList'));
const RevisionSession = lazy(() => import('./revision/RevisionSession'));

/** Quick revision section (spec Section 14). */
export default function RevisionPage() {
  return (
    <Routes>
      <Route index element={<SheetList />} />
      <Route path=":sheetId" element={<RevisionSession />} />
      <Route path="*" element={<Navigate to="." replace />} />
    </Routes>
  );
}
