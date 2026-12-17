import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Synth, type Ev } from '../core/synth';
import { KEYS_CYCLE, pcName, rootPc, semisBetween, transposePhrase, useFlats, BEATS, type Phrase } from '../core/transpose';
import { parseChord } from '../core/theory';
import { Score } from '../ui/Score';

type Props = { phrase: Phrase; refKey: string; semis: number; onSemis: (s: number) => void; bpm: number };

export const flatsFor = (refKey: string, semis: number): boolean => useFlats(rootPc(refKey) + semis);

export function PhrasePanel({ phrase, refKey, semis, onSemis, bpm }: Props) {
  const flats = flatsFor(refKey, semis);
  const shown = useMemo(() => transposePhrase(phrase, semis, flats), [phrase, semis, flats]);
  const synth = useRef(new Synth());
  const [playing, setPlaying] = useState(false);
  const [bass, setBass] = useState(true);
  const curPc = (((rootPc(refKey) + semis) % 12) + 12) % 12;
  const keyName = KEYS_CYCLE.find((k) => rootPc(k) === curPc) ?? pcName(curPc, flats);

  useEffect(() => {
    const s = synth.current;
    return () => s.stop();
  }, []);
  useEffect(() => {
    synth.current.stop();
    setPlaying(false);
  }, [semis]);

  const toggle = (): void => {
    if (playing) {
      synth.current.stop();
      setPlaying(false);
      return;
    }
    const sec = 60 / bpm;
    const evs: Ev[] = [];
    shown.bars.forEach((b, bi) => {
      let beat = bi * 4;
      for (const n of b.notes) {
        if (n.midi !== null) evs.push({ midi: n.midi, t: beat * sec, d: BEATS[n.dur] * sec * 0.9 });
        beat += BEATS[n.dur];
      }
      if (bass) {
        const cs = b.chord.split(/\s+/).map(parseChord).filter((c) => !!c);
        [0, 2].forEach((p, k) => {
          const c = cs[cs.length >= 2 ? k : 0];
          if (c) evs.push({ midi: 40 + ((((c.root.pc - 40) % 12) + 12) % 12), t: (bi * 4 + p) * sec, d: 1.8 * sec, v: 0.9 });
        });
      }
    });
    if (synth.current.play(evs, () => setPlaying(false))) setPlaying(true);
  };

  return (
    <div class="phrase">
      <Score phrase={shown} />
      <div class="pills" style="justify-content:center">
        <button class="pill" aria-pressed={playing} onClick={toggle}>
          {playing ? 'Arrêter' : 'Écouter'} à {bpm} bpm
        </button>
        <button class="pill" aria-pressed={bass} onClick={() => setBass(!bass)}>
          Avec la basse
        </button>
      </div>
      <div class="chips" role="group" aria-label="Tonalité">
        {KEYS_CYCLE.map((k) => (
          <button class="pill" aria-pressed={rootPc(k) === curPc} onClick={() => onSemis(semisBetween(refKey, k))}>
            {k}
          </button>
        ))}
      </div>
      <div class="pills" style="justify-content:center">
        <button class="pill" onClick={() => onSemis(semisBetween(refKey, KEYS_CYCLE[(KEYS_CYCLE.indexOf(keyName) + 1) % 12]))}>
          Tonalité suivante (cycle des quartes) : {KEYS_CYCLE[(KEYS_CYCLE.indexOf(keyName) + 1) % 12]}
        </button>
      </div>
    </div>
  );
}
