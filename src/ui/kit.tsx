import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { audioUrl } from '../core/storage';
import type { Grid } from '../core/types';

/* Navigation par le hash : #/ex/e1, #/seance/e1/e1-2, #/notes, #/cours */
export const go = (path: string): void => {
  location.hash = '#' + path;
};
export function useRoute(): string[] {
  const read = (): string[] => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [r, setR] = useState(read);
  useEffect(() => {
    const f = (): void => {
      setR(read());
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return r;
}

/* Message bref en bas de l'écran */
let setter: ((m: string) => void) | null = null;
let timer: number | undefined;
export const toast = (m: string): void => {
  setter?.(m);
  window.clearTimeout(timer);
  timer = window.setTimeout(() => setter?.(''), 3600);
};
export function Toast() {
  const [m, setM] = useState('');
  useEffect(() => {
    setter = setM;
    return () => {
      setter = null;
    };
  }, []);
  return m ? (
    <div class="toast" role="status">
      {m}
    </div>
  ) : null;
}

export function Tabs({ route }: { route: string }) {
  const items: [string, string, string][] = [
    ['', '♩', 'Semaine'],
    ['notes', '🎙', 'Notes'],
    ['cours', '＋', 'Cours']
  ];
  return (
    <nav class="tabs">
      {items.map(([k, i, t]) => (
        <a href={'#/' + k} aria-current={route === k ? 'page' : undefined}>
          <b>{i}</b>
          {t}
        </a>
      ))}
    </nav>
  );
}

export function GridView({ grid, active }: { grid: Grid; active: number }) {
  return (
    <div class="grid">
      {grid.bars.map((c, i) => (
        <div class={'gbar' + (i === active ? ' on' : '')}>
          <div class="n">{i + 1}</div>
          <div class="c">{c}</div>
          <div class="d">{grid.degs[i] ?? ''}</div>
        </div>
      ))}
    </div>
  );
}

export function Sheet({ children, onClose }: { children: ComponentChildren; onClose: () => void }) {
  return (
    <div class="sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div>{children}</div>
    </div>
  );
}

/** Lecteur d'un enregistrement gardé sur l'appareil. */
export function AudioPlayer({ id }: { id: string }) {
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let off = false;
    void audioUrl(id).then((u) => !off && setSrc(u));
    return () => {
      off = true;
    };
  }, [id]);
  if (src === undefined) return <p class="muted small">Chargement…</p>;
  if (src === null) return <p class="muted small">Enregistrement absent de cet appareil.</p>;
  return <audio controls preload="metadata" src={src} />;
}

export const fmtDate = (ts: number): string => new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export const fmtClock = (s: number): string => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
