import { chordsOf, tones } from '../core/theory';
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

const ICONS: Record<string, string> = {
  '': 'M3 6h18v12H3zM8 6v12M13 6v12M18 6v12',
  notes: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  cours: 'M12 4v12M7 9l5-5 5 5M5 20h14'
};
export function Tabs({ route }: { route: string }) {
  const items: [string, string][] = [
    ['', 'Semaine'],
    ['notes', 'Notes'],
    ['cours', 'Cours']
  ];
  return (
    <nav class="tabs">
      {items.map(([k, t]) => (
        <a href={'#/' + k} aria-current={route === k ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d={ICONS[k]} />
          </svg>
          {t}
        </a>
      ))}
    </nav>
  );
}

/** Une touche blanche par étape : elle s'enfonce et jaunit quand l'étape est validée. */
export function Keys({ done }: { done: boolean[] }) {
  const n = done.length;
  return (
    <div class="keys" role="img" aria-label={`${done.filter(Boolean).length} étapes validées sur ${n}`}>
      {done.map((d) => (
        <span class={'key' + (d ? ' on' : '')} />
      ))}
      {done.map((_, i) => i < n - 1 && i % 7 !== 2 && i % 7 !== 6 && <span class="bkey" style={`left:${((i + 1) / n) * 100}%`} />)}
    </div>
  );
}

type GridProps = { grid: Grid; active: number; range?: [number, number]; onPick?: (i: number) => void; showTones?: boolean; changed?: boolean[] };

export function GridView({ grid, active, range, onPick, showTones, changed }: GridProps) {
  return (
    <div class="grid">
      {grid.bars.map((c, i) => (
        <div
          class={'gbar' + (i === active ? ' on' : '') + (range && (i + 1 < range[0] || i + 1 > range[1]) ? ' out' : '') + (changed?.[i] ? ' ch' : '') + (onPick ? ' pick' : '')}
          role={onPick ? 'button' : undefined}
          tabIndex={onPick ? 0 : undefined}
          aria-label={onPick ? `Mesure ${i + 1}, ${c}` : undefined}
          onClick={onPick ? () => onPick(i) : undefined}
          onKeyDown={onPick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(i)) : undefined}
        >
          <div class="n">{i + 1}</div>
          <div class="c">{c}</div>
          {showTones ? (
            chordsOf(c).map((ch) => {
              const t = tones(ch);
              return <div class="t">{t.third} · {t.seventh}</div>;
            })
          ) : (
            <div class="d">{changed?.[i] ? 'modifiée' : grid.degs[i] ?? ''}</div>
          )}
        </div>
      ))}
    </div>
  );
}

/** Texte de conseils (markdown simple : titres, listes à tirets, paragraphes). */
export function Md({ text }: { text: string }) {
  const out: ComponentChildren[] = [];
  let list: string[] = [];
  const clean = (t: string): string => t.replace(/[*`]/g, '');
  const flush = (): void => {
    if (list.length) out.push(<ul class="plain">{list.map((x) => <li>{x}</li>)}</ul>);
    list = [];
  };
  for (const raw of text.split('\n')) {
    const l = raw.trim();
    if (!l) flush();
    else if (l.startsWith('- ')) list.push(clean(l.slice(2)));
    else {
      flush();
      if (l.startsWith('## ')) out.push(<h3>{clean(l.slice(3))}</h3>);
      else if (l.startsWith('# ')) continue;
      else out.push(<p>{clean(l)}</p>);
    }
  }
  flush();
  return <div class="md">{out}</div>;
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
