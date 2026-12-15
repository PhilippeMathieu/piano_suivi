import { rhythmById } from '../core/rhythm';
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
  const ci = 'c' + (w.exercises.findIndex((x) => x.id === exId) % 4);
  return (
    <div class={'page ' + ci}>
      <button class="back" onClick={() => go('/')}>
        ‹ Semaine
      </button>
      <div class="xhead">
        {ex.tag && <p class="eyebrow">{ex.tag}</p>}
        <h1>{ex.title}</h1>
        {ex.intro.map((t) => (
          <p>{t}</p>
        ))}
      </div>
      <div class="list">
        {ex.steps.map((st, i) => {
          const a = pr.attempts.filter((x) => x.stepId === st.id);
          const last = a[a.length - 1];
          const on = !!pr.done[st.id];
          return (
            <div class="step">
              <span class="num">{i + 1}</span>
              <div class="grow">
                <div class="t">{st.label}</div>
                {st.text.map((t) => (
                  <p>{t}</p>
                ))}
                <p class="tempo-line">
                  {st.bpm} → {st.target} bpm{rhythmById(st.rhythm) ? `, rythme : ${rhythmById(st.rhythm)!.label}` : ''}{last ? `, dernier essai à ${last.bpm}` : ''}
                </p>
                <div class="row" style="margin-top:6px">
                  <button class={on ? 'btn quiet small' : 'btn small'} onClick={() => go(`/seance/${ex.id}/${st.id}`)}>
                    Travailler
                  </button>
                </div>
              </div>
              <button class="check" aria-pressed={on} aria-label={on ? 'Étape validée, annuler' : 'Valider cette étape'} onClick={() => setDone(st.id, !on)}>
                ✓
              </button>
            </div>
          );
        })}
      </div>
      <Mic exId={ex.id} />
    </div>
  );
}
