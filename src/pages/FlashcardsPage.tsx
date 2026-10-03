import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

const DeckList = lazy(() => import('./flashcards/DeckList'));
const DeckDetail = lazy(() => import('./flashcards/DeckDetail'));
const StudySession = lazy(() => import('./flashcards/StudySession'));
const Browse = lazy(() => import('./flashcards/Browse'));

/**
 * Flashcards section (spec Section 13): deck list, deck detail with card
 * CRUD, and the SM-2 study session.
 */
export default function FlashcardsPage() {
  return (
    <Routes>
      <Route index element={<DeckList />} />
      <Route path="study" element={<StudySession />} />
      <Route path="browse" element={<Browse />} />
      <Route path=":deckId" element={<DeckDetail />} />
      <Route path=":deckId/study" element={<StudySession />} />
      <Route path="*" element={<Navigate to="." replace />} />
    </Routes>
  );
}
