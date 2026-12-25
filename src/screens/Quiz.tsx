import { useEffect, useState } from 'preact/hooks';
import { DEGREES, QUALS, TONICS, degreeNote, keyLabel, makeGame, newResult, toNote, type Game, type Mode, type Qual, type Result } from '../core/quiz';
import { addResult, get, useApp } from '../core/state';
import { lsGet, lsSet } from '../core/storage';
import { fmtClock } from '../ui/kit';

type Kind = 'degres' | 'accords';
type Opts = { mode: Mode | 'both'; ext: boolean; hard: boolean };
type Miss = { chord: string; said: string; want: string };

const levelOf = (k: Kind, o: Opts): string => [o.mode === 'maj' ? 'majeur' : o.mode === 'min' ? 'mineur' : 'majeur et mineur', o.ext ? 'avec 9 et 13' : 'accords de 7e', k === 'accords' && o.hard ? 'qualité à trouver' : ''].filter(Boolean).join(', ');

function Play({ kind, opts, onQuit }: { kind: Kind; opts: Opts; onQuit: () => void }) {
  const fresh = (avoid?: string): Game => makeGame({ mode: opts.mode, ext: opts.ext && !(kind === 'accords' && opts.hard), diatonic: kind === 'accords' && opts.hard, avoid });
  const [g, setG] = useState<Game>(() => fresh());
  const [keyMode, setKeyMode] = useState<Mode>('maj');
  const [step, setStep] = useState(kind === 'degres' ? -1 : 0);
  const [miss, setMiss] = useState<Miss[]>([]);
  const [last, setLast] = useState<{ ok: boolean; text: string } | null>(null);
  const [root, setRoot] = useState<number | null>(null);
  const [t0, setT0] = useState(() => Date.now());
  const [sec, setSec] = useState(0);
  const done = step >= g.chords.length;
  const total = g.chords.length + (kind === 'degres' ? 1 : 0);

  useEffect(() => {
    if (done) return;
    const iv = window.setInterval(() => setSec(Math.floor((Date.now() - t0) / 1000)), 250);
    return () => window.clearInterval(iv);
  }, [t0, done]);

  const answer = (ok: boolean, m: Miss): void => {
    const list = ok ? miss : [...miss, m];
    setMiss(list);
    setLast({ ok, text: ok ? 'Juste.' : `Non : ${m.chord} = ${m.want}.` });
    setRoot(null);
    const next = step + 1;
    setStep(next);
    if (next >= g.chords.length) {
      const s = Math.max(1, Math.round((Date.now() - t0) / 1000));
      setSec(s);
      addResult(newResult({ kind, level: levelOf(kind, opts), good: total - list.length, total, sec: s, title: `${g.name} en ${keyLabel(g)}` }));
    }
  };
  const restart = (): void => {
    setG(fresh(g.name));
    setStep(kind === 'degres' ? -1 : 0);
    setMiss([]);
    setLast(null);
    setRoot(null);
    setSec(0);
    setT0(Date.now());
  };
  const sym = (i: number): string => g.chords[i].name + g.chords[i].shown;
  const c = g.chords[step];
  const hard = kind === 'accords' && opts.hard;
  const degLabel = (i: number): string => g.chords[i].deg + (hard ? '' : g.chords[i].shown);
  const flatsKey = !/♯/.test(keyLabel(g)) && !['G', 'D', 'A', 'E', 'B'].includes(keyLabel(g).split(' ')[0]);
  const roots = flatsKey ? ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'] : ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const giveRoot = (pc: number, qual: Qual | null): void => {
    const ok = pc === c.pc && (!hard || qual === c.qual);
    const said = roots.find((r) => toNote(r).pc === pc)! + (hard ? qual : c.shown);
    answer(ok, { chord: degLabel(step), said, want: sym(step) });
  };

  return (
    <>
      <div class="row">
        <button class="pill" onClick={onQuit}>
          ‹ Quiz
        </button>
        <span class="muted small">
          {fmtClock(sec)}
          {step >= 0 && !done ? ` · accord ${step + 1} sur ${g.chords.length}` : ''}
        </span>
      </div>
      {kind === 'accords' && (
        <h1 style="text-align:center">
          {keyLabel(g)}
        </h1>
      )}
      {kind === 'degres' && step >= 0 && <p class="muted" style="text-align:center">Tonalité : <b>{keyLabel(g)}</b></p>}
      <div class="grid">
        {g.chords.map((_, i) => {
          const wrong = i < step && miss.some((m) => m.want === (kind === 'degres' ? g.chords[i].deg : sym(i)) && m.chord === (kind === 'degres' ? sym(i) : degLabel(i)));
          return (
            <div class={'gbar' + (i === step ? ' on' : '') + (wrong ? ' bad' : i < step ? ' good' : '')}>
              <div class="n">{i + 1}</div>
              <div class="c">{kind === 'degres' ? sym(i) : i < step ? sym(i) : degLabel(i)}</div>
              <div class="d">{i < step ? (kind === 'degres' ? g.chords[i].deg : degLabel(i)) : ''}</div>
            </div>
          );
        })}
      </div>
      <p class={'qfb' + (last ? (last.ok ? ' ok' : ' ko') : '')} role="status">
        {last?.text ?? ''}
      </p>

      {step === -1 && (
        <>
          <h2 style="text-align:center">Quelle est la tonalité ?</h2>
          <div class="pills" style="justify-content:center">
            <button class="pill" aria-pressed={keyMode === 'maj'} onClick={() => setKeyMode('maj')}>
              Majeur
            </button>
            <button class="pill" aria-pressed={keyMode === 'min'} onClick={() => setKeyMode('min')}>
              Mineur
            </button>
          </div>
          <div class="answers">
            {TONICS[keyMode].map((t) => (
              <button
                class="ans"
                onClick={() => {
                  const ok = keyMode === g.mode && toNote(t).pc === g.tonic.pc;
                  answer(ok, { chord: 'la tonalité', said: t, want: keyLabel(g) });
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}
      {kind === 'degres' && step >= 0 && !done && (
        <>
          <h2 style="text-align:center">Quel degré est {sym(step)} ?</h2>
          <div class="answers">
            {DEGREES.map((d) => (
              <button class="ans" onClick={() => answer(d === c.deg || degreeNote(g.tonic, d).pc === c.pc, { chord: sym(step), said: d, want: c.deg })}>
                {d}
              </button>
            ))}
          </div>
        </>
      )}
      {kind === 'accords' && !done && (
        <>
          <h2 style="text-align:center">
            {degLabel(step)} : quel accord ?
          </h2>
          <div class="answers">
            {roots.map((r) => (
              <button class="ans" aria-pressed={root === toNote(r).pc} onClick={() => (hard ? setRoot(toNote(r).pc) : giveRoot(toNote(r).pc, null))}>
                {r}
              </button>
            ))}
          </div>
          {hard && (
            <div class="answers four">
              {QUALS.map((q) => (
                <button class="ans" disabled={root === null} onClick={() => root !== null && giveRoot(root, q)}>
                  {q}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {done && (
        <>
          <div class="card">
            <h2>
              {total - miss.length} sur {total} en {fmtClock(sec)}
            </h2>
            <p class="muted">
              {g.name} en {keyLabel(g)}. {(sec / total).toFixed(1).replace('.', ',')} s par réponse.
            </p>
            {miss.map((m) => (
              <p>
                <b>{m.chord}</b> : tu as dit {m.said}, c’était {m.want}.
              </p>
            ))}
            {!miss.length && <p>Aucune erreur.</p>}
          </div>
          <button class="btn" onClick={restart}>
            Grille suivante
          </button>
        </>
      )}
    </>
  );
}

export function Quiz() {
  const s = useApp();
  const [opts, setOpts] = useState<Opts>(() => lsGet<Opts>('qzo:' + get().pid, { mode: 'maj', ext: false, hard: false }));
  const [kind, setKind] = useState<Kind | null>(null);
  const set = (o: Partial<Opts>): void => {
    const n = { ...opts, ...o };
    setOpts(n);
    lsSet('qzo:' + s.pid, n);
  };
  if (kind) return <div class="page"><Play kind={kind} opts={opts} onQuit={() => setKind(null)} /></div>;
  const res: Result[] = s.quiz;
  const best = (k: Kind): Result | undefined => res.filter((r) => r.kind === k && r.good === r.total).sort((a, b) => a.sec / a.total - b.sec / b.total)[0];
  return (
    <div class="page">
      <h1>Quiz</h1>
      <div class="card">
        <h2>Réglages</h2>
        <div class="pills" role="group" aria-label="Mode">
          {(['maj', 'min', 'both'] as const).map((m) => (
            <button class="pill" aria-pressed={opts.mode === m} onClick={() => set({ mode: m })}>
              {m === 'maj' ? 'Majeur' : m === 'min' ? 'Mineur' : 'Les deux'}
            </button>
          ))}
        </div>
        <div class="pills">
          <button class="pill" aria-pressed={opts.ext} onClick={() => set({ ext: !opts.ext })}>
            Avec 9 et 13
          </button>
          <button class="pill" aria-pressed={opts.hard} onClick={() => set({ hard: !opts.hard })}>
            Trouver aussi la qualité
          </button>
        </div>
        <p class="muted small">« Trouver aussi la qualité » vaut pour le 2e jeu, avec les accords naturels de la tonalité (accords de 7e, sans 9 ni 13).</p>
      </div>
      {(
        [
          ['degres', 'Lire une grille', 'Une grille s’affiche : trouve la tonalité, puis le degré de chaque accord.'],
          ['accords', 'Trouver les accords', 'La tonalité et les degrés sont donnés : trouve les accords le plus vite possible.']
        ] as [Kind, string, string][]
      ).map(([k, t, d]) => {
        const b = best(k);
        return (
          <div class="card">
            <h2>{t}</h2>
            <p class="muted">{d}</p>
            {b && <p class="small">Meilleur sans faute : {(b.sec / b.total).toFixed(1).replace('.', ',')} s par réponse.</p>}
            <button class="btn" onClick={() => setKind(k)}>
              Jouer
            </button>
          </div>
        );
      })}
      <p class="muted small">Les degrés sont comptés comme dans la gamme majeure : en mineur, on dit ♭3, ♭6, ♭7.</p>
      {res.length > 0 && (
        <div class="card">
          <h2>Derniers résultats</h2>
          {res.slice(0, 6).map((r) => (
            <p class="small">
              <b>
                {r.good}/{r.total}
              </b>{' '}
              en {fmtClock(r.sec)}, {r.title} ({new Date(r.ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })})
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
