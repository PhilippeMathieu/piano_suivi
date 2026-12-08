import { curProgress, curWeek, setDone, useApp } from '../core/state';
import { go } from '../ui/kit';
import { Mic } from '../ui/Mic';

export function Exercise({ exId }: { exId: string }) {
  const s = useApp();
  const w = curWeek(s);
  const pr = curProgress(s);
  const ex = w?.exercises.find((e) => e.id === exId);
  if (!w || !ex) {
    return (
      <div class="page">
        <button class="back" onClick={() => go('/')}>
          ‹ Semaine
        </button>
        <p class="muted">Exercice introuvable.</p>
      </div>
    );
  }
  return (
    <div class="page">
      <button class="back" onClick={() => go('/')}>
        ‹ Semaine
      </button>
      <div class="head">
        <p class="eyebrow">{ex.tag}</p>
        <h1>{ex.title}</h1>
      </div>
      {ex.intro.map((t) => (
        <p class="muted">{t}</p>
      ))}
      <div class="list">
        {ex.steps.map((st, i) => {
          const a = pr.attempts.filter((x) => x.stepId === st.id);
          const last = a[a.length - 1];
          const on = !!pr.done[st.id];
          return (
            <div class="step">
              <button class="check" aria-pressed={on} aria-label={on ? 'Étape validée, annuler' : 'Valider cette étape'} onClick={() => setDone(st.id, !on)}>
                ✓
              </button>
              <div class="grow">
                <div class="t">
                  {i + 1}. {st.label}
                </div>
                {st.text.map((t) => (
                  <p>{t}</p>
                ))}
                <p class="small">
                  {st.bpm} → {st.target} bpm{last ? ` · dernier : ${last.bpm} bpm` : ''}
                </p>
                <div class="row" style="margin-top:6px">
                  <button class={on ? 'btn quiet small' : 'btn small'} onClick={() => go(`/seance/${ex.id}/${st.id}`)}>
                    Travailler
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <Mic exId={ex.id} />
    </div>
  );
}
