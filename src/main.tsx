import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/outfit';
import '@fontsource-variable/fraunces/opsz.css';
import App from './App';
import { Provider } from './state/store';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');

/**
 * This app does not register a service worker. If an older visit left one
 * behind, drop it and its caches so the phone does not keep stale CSS or JS.
 */
function dropStaleServiceWorkers(): void {
  if (!('serviceWorker' in navigator)) return;
  void navigator.serviceWorker.getRegistrations().then(async (registrations) => {
    if (registrations.length === 0) return;
    await Promise.all(registrations.map((registration) => registration.unregister()));
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    if (navigator.serviceWorker.controller && sessionStorage.getItem('nlns-sw-cleared') !== '1') {
      sessionStorage.setItem('nlns-sw-cleared', '1');
      window.location.reload();
    }
  }).catch(() => undefined);
}

dropStaleServiceWorkers();

createRoot(root).render(
  <StrictMode>
    <Provider>
      <App />
    </Provider>
  </StrictMode>,
);
