import { render } from 'preact';
import './styles/app.css';
import { App } from './app';
import { registerSW } from 'virtual:pwa-register';

/* Mise à jour : on cherche une nouvelle version à chaque retour dans l'appli, et on recharge dès qu'elle est prête. */
const hadController = !!navigator.serviceWorker?.controller;
navigator.serviceWorker?.addEventListener('controllerchange', () => hadController && location.reload());
registerSW({
  immediate: true,
  onRegisteredSW(_url, r) {
    if (!r) return;
    document.addEventListener('visibilitychange', () => !document.hidden && void r.update());
    window.setInterval(() => void r.update(), 30 * 60 * 1000);
  }
});

/* iOS ignore user-scalable=no : on coupe le pincement à la main (le double-tap est coupé par touch-action) */
for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => ((e as TouchEvent & { scale?: number }).scale ?? 1) !== 1 && e.preventDefault(), { passive: false });

render(<App />, document.getElementById('app')!);
document.getElementById('boot')?.remove();
