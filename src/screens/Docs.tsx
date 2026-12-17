import { useEffect, useRef, useState } from 'preact/hooks';
import { addImage, addTrack, getImages, getTrackChoice, getTracks, removeImage, removeTrack, setTrackChoice, type Doc } from '../core/docs';
import { audioUrl } from '../core/storage';
import { Sheet, fmtClock, toast } from '../ui/kit';

const RATES = [0.5, 0.6, 0.75, 0.9, 1];

function TrackPlayer({ id }: { id: string }) {
  const el = useRef<HTMLAudioElement>(null);
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  const [rate, setRate] = useState(1);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [loop, setLoop] = useState(true);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let off = false;
    setSrc(undefined);
    void audioUrl(id).then((u) => !off && setSrc(u));
    return () => {
      off = true;
    };
  }, [id]);
  useEffect(() => {
    const e = el.current as (HTMLAudioElement & { webkitPreservesPitch?: boolean }) | null;
    if (!e) return;
    e.playbackRate = rate;
    e.preservesPitch = true;
    e.webkitPreservesPitch = true;
  }, [rate, src]);
  useEffect(() => {
    const iv = window.setInterval(() => {
      const e = el.current;
      if (!e) return;
      if (loop && a !== null && b !== null && b > a && e.currentTime >= b) e.currentTime = a;
      setT(e.currentTime);
    }, 80);
    return () => window.clearInterval(iv);
  }, [a, b, loop]);
  useEffect(() => () => el.current?.pause(), []);

  if (src === undefined) return <p class="muted small">Chargement…</p>;
  if (src === null) return <p class="muted small">Piste absente de cet appareil.</p>;
  const toggle = (): void => {
    const e = el.current;
    if (!e) return;
    if (e.paused) void e.play().then(() => setPlaying(true), () => toast('Lecture impossible.'));
    else {
      e.pause();
      setPlaying(false);
    }
  };
  return (
    <div class="track">
      <audio ref={el} src={src} preload="metadata" onLoadedMetadata={(e) => setDur((e.target as HTMLAudioElement).duration || 0)} onEnded={() => setPlaying(false)} />
      <div class="row">
        <button class="btn" style="min-width:110px" onClick={toggle}>
          {playing ? 'Pause' : 'Lecture'}
        </button>
        <span class="muted small">
          {fmtClock(Math.floor(t))} / {fmtClock(Math.floor(dur))}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={Math.max(1, dur)}
        step={0.1}
        value={t}
        aria-label="Position dans la piste"
        onInput={(e) => {
          if (el.current) el.current.currentTime = Number((e.target as HTMLInputElement).value);
        }}
      />
      <div class="pills" role="group" aria-label="Vitesse">
        {RATES.map((r) => (
          <button class="pill" aria-pressed={rate === r} onClick={() => setRate(r)}>
            {r === 1 ? 'Normal' : '×' + r}
          </button>
        ))}
      </div>
      <div class="pills">
        <button class="pill" onClick={() => setA(el.current?.currentTime ?? 0)}>
          Début A{a !== null ? ' : ' + fmtClock(Math.floor(a)) : ''}
        </button>
        <button class="pill" onClick={() => setB(el.current?.currentTime ?? 0)}>
          Fin B{b !== null ? ' : ' + fmtClock(Math.floor(b)) : ''}
        </button>
        <button class="pill" aria-pressed={loop} onClick={() => setLoop(!loop)}>
          Boucle A-B
        </button>
        {(a !== null || b !== null) && (
          <button class="pill" onClick={() => (setA(null), setB(null))}>
            Effacer A-B
          </button>
        )}
      </div>
    </div>
  );
}

function Photo({ id, big }: { id: string; big: boolean }) {
  const [u, setU] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    void audioUrl(id).then((x) => !off && setU(x));
    return () => {
      off = true;
    };
  }, [id]);
  return u ? <img src={u} alt="Partition" style={`width:${big ? 220 : 100}%;display:block`} /> : <p class="muted small">Photo absente de cet appareil.</p>;
}

export function Docs({ pid, stepId }: { pid: string; stepId: string }) {
  const [tracks, setTracks] = useState<Doc[]>(() => getTracks(pid));
  const [choice, setChoice] = useState(() => getTrackChoice(pid, stepId));
  const [imgs, setImgs] = useState<Doc[]>(() => getImages(pid, stepId));
  const [view, setView] = useState<string | null>(null);
  const [big, setBig] = useState(false);
  const [arm, setArm] = useState('');
  const [busy, setBusy] = useState(false);

  const pickTrack = (id: string): void => {
    setChoice(id);
    setTrackChoice(pid, stepId, id);
  };
  const onTrack = async (f: File | undefined): Promise<void> => {
    if (!f) return;
    setBusy(true);
    try {
      const d = await addTrack(pid, f);
      setTracks(getTracks(pid));
      pickTrack(d.id);
      toast('Piste ajoutée sur cet appareil.');
    } catch {
      toast('Piste non gardée (stockage plein ?).');
    }
    setBusy(false);
  };
  const onImage = async (f: File | undefined): Promise<void> => {
    if (!f) return;
    setBusy(true);
    try {
      await addImage(pid, stepId, f);
      setImgs(getImages(pid, stepId));
    } catch {
      toast('Photo non gardée (stockage plein ?).');
    }
    setBusy(false);
  };
  return (
    <details class="docs">
      <summary>Ma piste d’accompagnement et mes partitions</summary>
      <p class="muted small">Tes fichiers (par exemple une piste Aebersold que tu possèdes, ou la photo d’une page) restent sur cet appareil : ils ne sont ni envoyés ni synchronisés.</p>
      <h3>Piste</h3>
      <select aria-label="Piste" value={choice} onChange={(e) => pickTrack((e.target as HTMLSelectElement).value)}>
        <option value="">Aucune piste</option>
        {tracks.map((t) => (
          <option value={t.id}>{t.name}</option>
        ))}
      </select>
      <label class="btn quiet small filebtn">
        {busy ? 'Ajout…' : 'Ajouter une piste'}
        <input type="file" accept="audio/*,.mp3,.m4a,.wav" hidden onChange={(e) => void onTrack((e.target as HTMLInputElement).files?.[0])} />
      </label>
      {choice && tracks.some((t) => t.id === choice) && (
        <>
          <TrackPlayer id={choice} />
          <button
            class="btn quiet small"
            onClick={() => {
              if (arm === choice) {
                setArm('');
                pickTrack('');
                void removeTrack(pid, choice).then(() => setTracks(getTracks(pid)));
              } else setArm(choice);
            }}
          >
            {arm === choice ? 'Confirmer : retirer cette piste ?' : 'Retirer cette piste'}
          </button>
        </>
      )}
      <h3>Partitions</h3>
      <div class="thumbs">
        {imgs.map((d) => (
          <button class="thumb" aria-label="Ouvrir la partition" onClick={() => setView(d.id)}>
            <Photo id={d.id} big={false} />
          </button>
        ))}
      </div>
      <label class="btn quiet small filebtn">
        {busy ? 'Ajout…' : 'Ajouter une photo'}
        <input type="file" accept="image/*" hidden onChange={(e) => void onImage((e.target as HTMLInputElement).files?.[0])} />
      </label>
      {view && (
        <Sheet onClose={() => setView(null)}>
          <div class="row">
            <button class="pill" aria-pressed={big} onClick={() => setBig(!big)}>
              Agrandir
            </button>
            <button
              class="pill"
              onClick={() => {
                const id = view;
                setView(null);
                void removeImage(pid, stepId, id).then(() => setImgs(getImages(pid, stepId)));
              }}
            >
              Retirer
            </button>
            <button class="btn" onClick={() => setView(null)}>
              Fermer
            </button>
          </div>
          <div class="photoview">
            <Photo id={view} big={big} />
          </div>
        </Sheet>
      )}
    </details>
  );
}
