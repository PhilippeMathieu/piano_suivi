import { useEffect, useRef, useState } from 'preact/hooks';
import { addAttempt, curProgress, curWeek, setDone, useApp } from '../core/state';
import { dayStr, suggestBpm, uid } from '../core/progress';
import { findStep } from '../core/week';
import { Metronome } from '../core/metronome';
import { RHYTHMS, rhythmById } from '../core/rhythm';
import { Recorder, recSupported } from '../core/recorder';
import { audioPut } from '../core/storage';
import { sendToClaude } from '../core/sync';
import { BarSheet } from './BarSheet';
import { Docs } from './Docs';
import { Pages } from './Pages';
import { PhrasePanel, flatsFor } from './PhrasePanel';
import { KEYS_CYCLE, parsePhrase, rootPc, semisBetween, transposeBar } from '../core/transpose';
import { voiceBars, type Shape } from '../core/theory';
import { Keyboard, type Mark } from '../ui/Keyboard';
import { GridView, Sheet, fmtClock, go, toast } from '../ui/kit';
import { Mic } from '../ui/Mic';

type Wake = { release: () => Promise<void> };

const COUNT_IN = 4;

export function Seance({ exId, stepId }: { exId: string; stepId: string }) {
  const s = useApp();
  const w = curWeek(s);
  const pr = curProgress(s);
  const found = w ? findStep(w, stepId) : null;

  const met = useRef<Metronome>(new Metronome());
  const rec = useRef<Recorder | null>(null);
  const recBlob = useRef<Blob | null>(null);
  const wake = useRef<Wake | null>(null);
  const [bpm, setBpm] = useState(() => (found ? suggestBpm(pr, found.step) : 100));
  const [running, setRunning] = useState(false);
  const [sec, setSec] = useState(0);
  const [raw, setRaw] = useState(-1);
  /* 4 temps de décompte avant la grille : la mesure 1 commence au 5ᵉ clic */
  const counting = raw >= 0 && raw < COUNT_IN;
  const beat = raw >= COUNT_IN ? raw - COUNT_IN : -1;
  const [useMet, setUseMet] = useState(true);
  const [rhythm, setRhythm] = useState(found?.step.rhythm ?? '');
  const [swing, setSwing] = useState(false);
  const [only24, setOnly24] = useState(false);
  const [recOn, setRecOn] = useState(false);
  const [hasRec, setHasRec] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [done, setDone2] = useState(false);
  const [sending, setSending] = useState(false);
  const [loop, setLoop] = useState<[number, number] | null>(null);
  const [edited, setEdited] = useState<string[] | null>(null);
  const [atelier, setAtelier] = useState(false);
  const [tonesOn, setTonesOn] = useState(!!found?.step.voicing);
  const [shape, setShape] = useState<Shape>(found?.step.voicing ?? 'guide');
  const [semis, setSemisRaw] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [fMin, setFMin] = useState(1);
  const [fBpm, setFBpm] = useState(bpm);
  const [mood, setMood] = useState(0);
  const [note, setNote] = useState('');
  const [valid, setValid] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const tc = document.querySelector('meta[name="theme-color"]');
    root.classList.add('night');
    tc?.setAttribute('content', '#0d1030');
    return () => {
      root.classList.remove('night');
      tc?.setAttribute('content', '#edeffc');
    };
  }, []);
  useEffect(() => {
    met.current.onBeat = setRaw;
    const m = met.current;
    return () => {
      m.onBeat = () => {};
      m.stop();
      rec.current?.cancel();
      void wake.current?.release();
    };
  }, []);
  useEffect(() => {
    met.current.bpm = bpm;
  }, [bpm]);
  useEffect(() => {
    const m = met.current;
    m.slots = rhythmById(rhythm)?.slots ?? [];
    m.swing = swing;
    m.only24 = only24;
    m.countIn = COUNT_IN;
  }, [rhythm, swing, only24]);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSec((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  if (!w || !found) {
    return (
      <div class="page">
        <button class="back" onClick={() => go('/')}>
          ‹ Semaine
        </button>
        <p class="muted">Étape introuvable.</p>
      </div>
    );
  }
  const { ex, step } = found;
  const baseGrid = step.grid ?? (ex.grid ? w.grid : null);
  const refKey = step.key ?? 'C';
  const flats = flatsFor(refKey, semis);
  const grid = baseGrid && step.key && semis !== 0 ? { ...baseGrid, bars: baseGrid.bars.map((b) => transposeBar(b, semis, flats)) } : baseGrid;
  const phrase = step.phrase ? parsePhrase(step.phrase) : null;
  const setSemis = (n: number): void => {
    setSemisRaw(n);
    setEdited(null);
  };
  const curPc = (((rootPc(refKey) + semis) % 12) + 12) % 12;

  const keepAwake = async (): Promise<void> => {
    try {
      const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Wake> } };
      wake.current = (await nav.wakeLock?.request('screen')) ?? null;
    } catch {
      /* l'écran suivra le réglage de verrouillage */
    }
  };

  const toggleRun = (): void => {
    if (!running) {
      setRunning(true);
      if (useMet && !met.current.start()) toast('Son indisponible.');
      void keepAwake();
    } else {
      setRunning(false);
      met.current.stop();
      void wake.current?.release();
    }
  };

  const toggleRec = async (): Promise<void> => {
    if (!recOn) {
      try {
        rec.current = new Recorder();
        await rec.current.start(true);
        recBlob.current = null;
        setHasRec(false);
        setRecOn(true);
      } catch {
        toast('Micro refusé ou indisponible.');
      }
    } else {
      setRecOn(false);
      try {
        recBlob.current = (await rec.current!.stop()).blob;
        setHasRec(true);
        toast('Enregistrement gardé. Il sera joint à la séance.');
      } catch {
        toast('Enregistrement impossible.');
      }
    }
  };

  const finish = async (): Promise<void> => {
    setRunning(false);
    met.current.stop();
    void wake.current?.release();
    if (recOn) await toggleRec();
    setFMin(Math.max(1, Math.round(sec / 60)));
    setFBpm(bpm);
    setValid(!!pr.done[step.id]);
    setSheet(true);
  };

  const save = async (): Promise<void> => {
    let recId = '';
    if (recBlob.current) {
      recId = uid();
      try {
        await audioPut(recId, recBlob.current);
      } catch {
        recId = '';
        toast('Enregistrement non gardé (stockage plein ?).');
      }
    }
    addAttempt({ id: uid(), ts: Date.now(), date: dayStr(), exId: ex.id, stepId: step.id, min: fMin, bpm: fBpm, mood, note: note.trim(), rec: recId });
    if (valid) setDone(step.id, true);
    else if (pr.done[step.id]) setDone(step.id, false);
    if (s.cfg?.token) setDone2(true);
    else go('/ex/' + ex.id);
  };

  const sendNow = async (): Promise<void> => {
    setSending(true);
    try {
      const n = await sendToClaude();
      toast(n ? `Envoyé à Claude, avec ${n} enregistrement(s).` : 'Envoyé à Claude.');
      go('/ex/' + ex.id);
    } catch (e) {
      toast((e as Error).message);
      setSending(false);
    }
  };

  /* Boucle : la grille et le décompte tournent sur les mesures choisies seulement */
  const nb = grid?.bars.length ?? 0;
  const lo: [number, number] = loop ?? [1, Math.max(1, nb)];
  const active = grid && beat >= 0 ? lo[0] - 1 + (Math.floor(beat / 4) % (lo[1] - lo[0] + 1)) : -1;
  const moveLoop = (i: 0 | 1, d: number): void =>
    setLoop((l) => {
      const [a, b] = l ?? [1, nb];
      return i === 0 ? [Math.max(1, Math.min(b, a + d)), b] : [a, Math.min(nb, Math.max(a, b + d))];
    });
  const shownBars = edited ?? grid?.bars ?? [];
  const voiced = grid ? voiceBars(shownBars, shape) : [];
  const lines = tonesOn && grid ? voiced.map((bar) => bar.filter((v) => !!v).map((v) => (shape === 'guide' ? v!.names.join(' · ') : v!.names.join(' ')))) : undefined;
  const focus = grid ? (active >= 0 ? active : pick ?? (loop ? loop[0] - 1 : 0)) : 0;
  const fb = voiced[focus]?.filter((v) => !!v) ?? [];
  const fv = fb.length > 1 && active >= 0 ? fb[Math.min(fb.length - 1, Math.floor((beat % 4) / (4 / fb.length)))] : fb[0];
  const marks: Mark[] = fv ? [{ midi: fv.lh, hand: 'l', label: fv.lhName }, ...fv.rh.map((m, k) => ({ midi: m, hand: 'r' as const, label: fv.names[k] }))] : [];
  const tempoStep = (d: number): void => setBpm((b) => Math.max(30, Math.min(200, b + d)));

  return (
    <div class="page">
      <button class="back" onClick={() => go('/ex/' + ex.id)}>
        ‹ {ex.title}
      </button>
      <div class="head">
        <p class="eyebrow">Objectif : de {step.bpm} à {step.target} bpm</p>
        <h1>{step.label}</h1>
      </div>
      {step.text.map((t) => (
        <p class="muted">{t}</p>
      ))}
      {step.pages && <Pages pid={s.pid} paths={step.pages} />}
      {phrase && <PhrasePanel phrase={phrase} refKey={refKey} semis={semis} onSemis={setSemis} bpm={bpm} />}
      {!phrase && step.key && (
        <div class="chips" role="group" aria-label="Tonalité">
          {KEYS_CYCLE.map((k) => (
            <button class="pill" aria-pressed={rootPc(k) === curPc} onClick={() => setSemis(semisBetween(refKey, k))}>
              {k}
            </button>
          ))}
        </div>
      )}

      <div class="tempo">
        <button aria-label="Moins 5" onClick={() => tempoStep(-5)}>
          −
        </button>
        <output aria-live="off">{bpm}</output>
        <button aria-label="Plus 5" onClick={() => tempoStep(5)}>
          +
        </button>
      </div>
      <p class="unit">{counting ? `Décompte : ${raw + 1}` : 'battements par minute'}</p>
      <input type="range" min={30} max={160} value={bpm} aria-label="Tempo" onInput={(e) => setBpm(Number((e.target as HTMLInputElement).value))} />
      <div class="beats" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <i class={raw >= 0 && raw % 4 === i ? 'on' : ''} />
        ))}
      </div>

      <div class="chips" role="group" aria-label="Rythme de la main droite">
        <button class="pill" aria-pressed={!rhythm} onClick={() => setRhythm('')}>
          Sans rythme
        </button>
        {RHYTHMS.map((r) => (
          <button class="pill" aria-pressed={rhythm === r.id} onClick={() => setRhythm(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
      {rhythmById(rhythm) && (
        <div class="strip" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <span class={'cell' + (rhythmById(rhythm)!.slots.includes(i) ? ' hit' : '') + (raw >= COUNT_IN && Math.floor(i / 2) === raw % 4 ? ' now' : '')}>{i % 2 ? 'et' : i / 2 + 1}</span>
          ))}
        </div>
      )}

      {grid && (
        <GridView
          grid={{ ...grid, bars: shownBars }}
          active={active}
          range={loop ?? undefined}
          lines={lines}
          changed={edited ? edited.map((b, i) => b !== grid.bars[i]) : undefined}
          onPick={(i) => (atelier ? setPick(i) : setLoop(loop && loop[0] === i + 1 && loop[1] === i + 1 ? null : [i + 1, i + 1]))}
        />
      )}
      {grid && (
        <>
          <div class="pills" style="justify-content:center">
            <button class="pill" aria-pressed={tonesOn} onClick={() => setTonesOn(!tonesOn)}>
              Notes à jouer
            </button>
            <button class="pill" aria-pressed={atelier} onClick={() => setAtelier(!atelier)}>
              Modifier la grille
            </button>
            {edited && edited.some((b, i) => b !== grid.bars[i]) && (
              <button class="pill" onClick={() => setEdited(null)}>
                Grille d’origine
              </button>
            )}
          </div>
          {tonesOn && (
            <div class="chips" role="group" aria-label="Notes à jouer à la main droite">
              {(['guide', 'A', 'B'] as Shape[]).map((sh) => (
                <button class="pill" aria-pressed={shape === sh} onClick={() => setShape(sh)}>
                  {sh === 'guide' ? 'Notes-guides' : 'Forme ' + sh}
                </button>
              ))}
            </div>
          )}
          {tonesOn && marks.length > 0 && <Keyboard marks={marks} />}
          <p class="muted small" style="text-align:center">
            {atelier ? 'Touche une mesure pour la modifier : 2-5, triton, qualité de l’accord.' : 'Touche une mesure pour boucler dessus.'}
            {tonesOn ? (shape === 'guide' ? ' Sous chaque accord : tierce · septième (main droite). Main gauche : la racine.' : ` Sous chaque accord : l’accord sans fondamentale, forme ${shape} (main droite). Main gauche : la racine. Les formes A et B alternent pour bouger le moins possible.`) : ''}
          </p>
        </>
      )}
      {grid && (
        <div class="loop">
          <button class="pill" aria-pressed={!!loop} onClick={() => setLoop(loop ? null : [1, nb])}>
            Boucle
          </button>
          {loop && (
            <>
              <span class="stepper" role="group" aria-label="Première mesure">
                <button aria-label="Une mesure plus tôt" onClick={() => moveLoop(0, -1)}>−</button>
                <b>{loop[0]}</b>
                <button aria-label="Une mesure plus tard" onClick={() => moveLoop(0, 1)}>+</button>
              </span>
              <span>à</span>
              <span class="stepper" role="group" aria-label="Dernière mesure">
                <button aria-label="Une mesure plus tôt" onClick={() => moveLoop(1, -1)}>−</button>
                <b>{loop[1]}</b>
                <button aria-label="Une mesure plus tard" onClick={() => moveLoop(1, 1)}>+</button>
              </span>
            </>
          )}
        </div>
      )}

      <Docs pid={s.pid} stepId={step.id} />

      <div class="chrono">{fmtClock(sec)}</div>
      <div class="row" style="justify-content:center">
        <button class="btn" style="min-width:150px" onClick={toggleRun}>
          {running ? 'Pause' : sec > 0 ? 'Reprendre' : 'Démarrer'}
        </button>
        <button class="btn quiet" onClick={() => void finish()}>
          Terminer
        </button>
      </div>
      <div class="pills" style="justify-content:center">
        <button class="pill" aria-pressed={useMet} onClick={() => setUseMet(!useMet)}>
          Métronome
        </button>
        <button class="pill" aria-pressed={only24} onClick={() => setOnly24(!only24)}>
          Clic sur 2 et 4
        </button>
        <button class="pill" aria-pressed={swing} onClick={() => setSwing(!swing)}>
          Swing
        </button>
        {recSupported() && (
          <button class="pill" aria-pressed={recOn} onClick={() => void toggleRec()}>
            <span class={'rec' + (recOn ? ' live' : '')}>
              <span class="led" />
              {recOn ? 'Arrêter' : 'Enregistrer mon jeu'}
            </span>
          </button>
        )}
        <Mic exId={ex.id} stepId={step.id} inline />
      </div>
      {hasRec && !recOn && <p class="muted small" style="text-align:center">Un enregistrement est prêt pour cette séance.</p>}

      {grid && pick !== null && (
        <BarSheet
          i={pick}
          bars={shownBars}
          orig={grid.bars}
          voiced={voiced[pick] ?? []}
          onChange={setEdited}
          onLoop={() => setLoop([pick + 1, pick + 1])}
          onClose={() => setPick(null)}
        />
      )}
      {sheet && (
        <Sheet onClose={() => (done ? go('/ex/' + ex.id) : setSheet(false))}>
          {done ? (
            <>
              <h2>Séance enregistrée</h2>
              <p class="muted">Envoie-la à Claude pour avoir des conseils{hasRec ? ' sur ton enregistrement' : ''}.</p>
              <div class="row end">
                <button class="btn quiet" onClick={() => go('/ex/' + ex.id)}>
                  Plus tard
                </button>
                <button class="btn" disabled={sending} onClick={() => void sendNow()}>
                  {sending ? 'Envoi…' : 'Envoyer à Claude'}
                </button>
              </div>
            </>
          ) : (
            <>
          <h2>Séance terminée</h2>
          <label>
            Minutes travaillées
            <input type="number" inputMode="numeric" min={1} max={120} value={fMin} onInput={(e) => setFMin(Number((e.target as HTMLInputElement).value))} />
          </label>
          <label>
            Tempo atteint sans faute (bpm)
            <input type="number" inputMode="numeric" min={30} max={220} value={fBpm} onInput={(e) => setFBpm(Number((e.target as HTMLInputElement).value))} />
          </label>
          <label>
            Ressenti
            <div class="moods">
              {['😖', '😕', '🙂', '😀', '🤩'].map((m, i) => (
                <button aria-pressed={mood === i + 1} aria-label={`Ressenti ${i + 1} sur 5`} onClick={() => setMood(i + 1)}>
                  {m}
                </button>
              ))}
            </div>
          </label>
          <label>
            Une remarque (facultatif)
            <input type="text" value={note} onInput={(e) => setNote((e.target as HTMLInputElement).value)} />
          </label>
          <button class="check wide" aria-pressed={valid} onClick={() => setValid(!valid)}>
            <span style={valid ? '' : 'visibility:hidden'}>✓</span> J’ai validé cette étape
          </button>
          <div class="row end">
            <button class="btn quiet" onClick={() => setSheet(false)}>
              Annuler
            </button>
            <button class="btn" onClick={() => void save()}>
              Enregistrer
            </button>
          </div>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
