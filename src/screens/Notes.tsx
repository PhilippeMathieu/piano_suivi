import { useState } from 'preact/hooks';
import { patchNote, removeNote, useApp } from '../core/state';
import { KIND_LABEL } from '../core/progress';
import type { NoteKind } from '../core/types';
import { AudioPlayer, fmtClock, fmtDate } from '../ui/kit';
import { Mic } from '../ui/Mic';

const FILTERS: { k: NoteKind | 'all'; t: string }[] = [
  { k: 'all', t: 'Toutes' },
  { k: '', t: 'Non classées' },
  { k: 'astuce', t: 'Astuces' },
  { k: 'difficulte', t: 'Difficultés' },
  { k: 'remarque', t: 'Remarques' },
  { k: 'question', t: 'Questions' },
  { k: 'appli', t: 'Idées appli' }
];

export function Notes() {
  const s = useApp();
  const [f, setF] = useState<NoteKind | 'all'>('all');
  const [arm, setArm] = useState('');
  const list = s.notes.filter((n) => f === 'all' || n.kind === f);
  const where = (exId: string, stepId: string): string => {
    for (const w of Object.values(s.weeks)) {
      const ex = w.exercises.find((e) => e.id === exId);
      if (ex) {
        const st = ex.steps.find((x) => x.id === stepId);
        return ex.title + (st ? ' › ' + st.label : '');
      }
    }
    return '';
  };
  return (
    <div class="page">
      <div class="head">
        <p class="eyebrow">Astuces, difficultés, remarques</p>
        <h1>Notes</h1>
      </div>
      <div class="pills">
        {FILTERS.map((x) => (
          <button class="pill" aria-pressed={f === x.k} onClick={() => setF(x.k)}>
            {x.t}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p class="muted">Aucune note ici. Touche le micro, sur n’importe quel écran, pour en ajouter une.</p>
      ) : (
        <div class="list">
          {list.map((n) => (
            <div class="note">
              <div class="row" style="justify-content:space-between">
                <span class="muted small">
                  {fmtDate(n.ts)} · {fmtClock(n.dur)}
                  {where(n.exId, n.stepId) ? ' · ' + where(n.exId, n.stepId) : ''}
                </span>
                <button class="btn quiet small" onClick={() => (arm === n.id ? (setArm(''), void removeNote(n.id)) : setArm(n.id))}>
                  {arm === n.id ? 'Confirmer ?' : 'Supprimer'}
                </button>
              </div>
              <AudioPlayer id={n.audio} />
              <select aria-label="Catégorie" value={n.kind} onChange={(e) => patchNote(n.id, { kind: (e.target as HTMLSelectElement).value as NoteKind })}>
                {(Object.keys(KIND_LABEL) as NoteKind[]).map((k) => (
                  <option value={k}>{KIND_LABEL[k]}</option>
                ))}
              </select>
              <input type="text" placeholder="Une ligne de texte (facultatif)" value={n.text} onChange={(e) => patchNote(n.id, { text: (e.target as HTMLInputElement).value })} />
            </div>
          ))}
        </div>
      )}
      <Mic />
    </div>
  );
}
