import { render } from 'preact';
import './styles/app.css';
import { App } from './app';

/* iOS ignore user-scalable=no : on coupe le pincement à la main (le double-tap est coupé par touch-action) */
for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => ((e as TouchEvent & { scale?: number }).scale ?? 1) !== 1 && e.preventDefault(), { passive: false });

render(<App />, document.getElementById('app')!);
