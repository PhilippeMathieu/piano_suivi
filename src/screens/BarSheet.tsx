import { Sheet } from '../ui/kit';
import { Keyboard } from '../ui/Keyboard';
import { QUALITIES, chordsOf, nameOf, parseChord, tones, tritone, twoFive, withKind, type Voiced } from '../core/theory';

type Props = {
  i: number;
  bars: string[];
  orig: string[];
  voiced: (Voiced | null)[];
  onChange: (bars: string[]) => void;
  onLoop: () => void;
  onClose: () => void;
};

export function BarSheet({ i, bars, orig, voiced, onChange, onLoop, onClose }: Props) {
  const n = bars.length;
  const bar = bars[i];
  const tokens = bar.split(/\s+/);
  const chords = chordsOf(bar);
  const prev = (i + n - 1) % n;
  const next = (i + 1) % n;
  const here = chordsOf(bar)[0];
  const nextFirst = chordsOf(bars[next])[0];
  const doms = tokens.map(parseChord).filter((c) => c?.kind === 'dom');
  const set = (k: number, text: string, close: boolean): void => {
    const b = [...bars];
    b[k] = text;
    onChange(b);
    if (close) onClose();
  };
  const setQuality = (idx: number, kind: Parameters<typeof withKind>[1]): void => {
    const c = parseChord(tokens[idx]);
    if (!c) return;
    const t = [...tokens];
    t[idx] = nameOf(withKind(c, kind));
    set(i, t.join(' '), false);
  };
  const sub = tokens.map((t) => {
    const c = parseChord(t);
    return c?.kind === 'dom' ? nameOf(tritone(c)) : t;
  });
  return (
    <Sheet onClose={onClose}>
      <h2>Mesure {i + 1}</h2>
      {tokens.map((tk, idx) => {
        const c = parseChord(tk);
        if (!c) return <p class="muted">{tk}</p>;
        const t = tones(c);
        return (
          <div class="chordbox">
            <b class="big">{nameOf(c)}</b>
            {voiced[idx] && (
              <Keyboard
                marks={[{ midi: voiced[idx]!.lh, hand: 'l', label: voiced[idx]!.lhName }, ...voiced[idx]!.rh.map((m, k) => ({ midi: m, hand: 'r' as const, label: voiced[idx]!.names[k] }))]}
              />
            )}
            <p class="muted small">
              Main gauche : <b>{t.root}</b> (la racine ; en marche : {t.root}, {t.third}, {t.fifth}).
              <br />
              Main droite : <b>{t.third}</b> et <b>{t.seventh}</b> (tierce et septième, les notes-guides).
            </p>
            <div class="pills" role="group" aria-label="Qualité de l’accord">
              {QUALITIES.map((q) => (
                <button class="pill" aria-pressed={c.kind === q.kind} onClick={() => setQuality(idx, q.kind)}>
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <div class="col">
        <button class="btn quiet" onClick={() => (onLoop(), onClose())}>
          Boucler sur cette mesure
        </button>
        {here && (
          <button class="btn quiet" onClick={() => set(prev, twoFive(here), true)}>
            2-5 dans la mesure {prev + 1} : {twoFive(here)} → {nameOf(here)}
          </button>
        )}
        {nextFirst && (
          <button class="btn quiet" onClick={() => set(i, twoFive(nextFirst), true)}>
            2-5 ici : {twoFive(nextFirst)} → {nameOf(nextFirst)}
          </button>
        )}
        {doms.length > 0 && (
          <button class="btn quiet" onClick={() => set(i, sub.join(' '), true)}>
            Triton : {bar} → {sub.join(' ')}
          </button>
        )}
        {bar !== orig[i] && (
          <button class="btn quiet" onClick={() => set(i, orig[i], true)}>
            Remettre {orig[i]}
          </button>
        )}
      </div>
      {chords.length === 0 && <p class="muted small">Accord non reconnu : seules la boucle est disponible.</p>}
      <div class="row end">
        <button class="btn" onClick={onClose}>
          Fermer
        </button>
      </div>
    </Sheet>
  );
}
