import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { usePersistence } from './store/persistence';
import { usePwaUpdate } from './store/pwaUpdate';
import './index.css';

// Offline-first (Section 31): the service worker precaches the app shell
// on first visit. A new build never takes over silently: it waits until the
// student clicks "Reload" in the update banner.
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    usePwaUpdate.getState().setWaiting(() => void updateSW(true));
  },
  onRegisteredSW(_url, registration) {
    if (!registration) return;
    // Long-lived tabs / installed PWAs: check for a new build hourly and
    // whenever the app comes back to the foreground.
    const check = () => {
      if (navigator.onLine) registration.update().catch(() => {});
    };
    window.setInterval(check, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
  },
});

// Ask the browser not to evict our IndexedDB data: asks on the very first open,
// then only re-checks. A refusal is surfaced by PersistenceBanner and Settings.
void usePersistence.getState().init();

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('#root element missing');

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
