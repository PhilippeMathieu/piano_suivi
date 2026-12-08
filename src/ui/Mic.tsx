import { useRef, useState } from 'preact/hooks';
import { Recorder, recSupported } from '../core/recorder';
import { audioPut } from '../core/storage';
import { addNote, curWeek, get } from '../core/state';
import { uid } from '../core/progress';
import { toast } from './kit';

/** Un seul bouton pour toutes les notes vocales : on parle, on classe plus tard dans l'onglet Notes. */
export function Mic({ exId = '', stepId = '', inline = false }: { exId?: string; stepId?: string; inline?: boolean }) {
  const [live, setLive] = useState(false);
  const rec = useRef<Recorder | null>(null);
  if (!recSupported()) return null;

  const toggle = async (): Promise<void> => {
    if (!live) {
      try {
        rec.current = new Recorder();
        await rec.current.start(false);
        setLive(true);
      } catch {
        toast('Micro refusé ou indisponible.');
      }
      return;
    }
    setLive(false);
    try {
      const { blob, dur } = await rec.current!.stop();
      if (dur < 1) return;
      const id = uid();
      await audioPut(id, blob);
      addNote({ id, ts: Date.now(), weekId: curWeek(get())?.id ?? '', exId, stepId, kind: '', text: '', audio: id, dur });
      toast('Note enregistrée. Classe-la dans l’onglet Notes.');
    } catch {
      toast('Enregistrement impossible.');
    }
  };

  return (
    <button class={'mic' + (inline ? ' inline' : '') + (live ? ' live' : '')} aria-label={live ? 'Arrêter la note vocale' : 'Enregistrer une note vocale'} onClick={() => void toggle()}>
      {live ? '■' : '🎙'}
    </button>
  );
}
