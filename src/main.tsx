import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Offline-first (Section 31): the service worker precaches the app shell
// on first visit; updates apply automatically on the next launch.
registerSW({ immediate: true });

// Best-effort: ask the browser not to evict our IndexedDB data.
if (navigator.storage?.persist) {
  navigator.storage.persist().catch(() => {
    /* non-fatal — eviction protection is best-effort */
  });
}

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('#root element missing');

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
