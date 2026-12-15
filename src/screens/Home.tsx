import { useState } from 'preact/hooks';
import { curProgress, curWeek, selectWeek, switchProfile, useApp, putWeek, weekIds } from '../core/state';
import { dayStr, minutesOn, stepCounts } from '../core/progress';
import { SEED_WEEK } from '../core/seed';
import { pullConseils, pullWeeks } from '../core/sync';
import { Keys, go, toast } from '../ui/kit';
import { Mic } from '../ui/Mic';

const GOAL_MIN = 15;
const GOAL_MAX = 20;

export function Home() {
  const s = useApp();
  const w = curWeek(s);
  const pr = curProgress(s);
  const [busy, setBusy] = useState(false);
  const today = dayStr();
  const min = Object.values(s.progress).reduce((t, p) => t + minutesOn(p, today), 0);

  const pull = async (): Promise<void> => {
    setBusy(true);
    try {
      const n = await pullWeeks();
      const c = await pullConseils();
      toast(n || c ? `${n} semaine(s) et ${c} conseil(s) récupéré(s).` : 'Rien de nouveau.');
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
  };

  const profiles =
    s.profiles.length > 1 ? (
      <div class="pills">
        {s.profiles.map((p) => (
          <button class="pill" aria-pressed={p.id === s.pid} onClick={() => switchProfile(p.id)}>
            {p.name}
          </button>
        ))}
      </div>
    ) : null;

  if (!w) {
    return (
      <div class="page">
        {profiles}
        <div class="head">
          <p class="eyebrow">Piano · suivi</p>
          <h1>Pas encore de semaine</h1>
        </div>
        <div class="card">
          <p class="muted">Dépose le cours de la semaine (onglet Cours) : tu retrouves ici tes exercices, étape par étape.</p>
          {s.cfg && (
            <button class="btn" disabled={busy} onClick={() => void pull()}>
              Récupérer mes semaines
            </button>
          )}
          <button class={s.cfg ? 'btn quiet' : 'btn'} onClick={() => go('/cours')}>
            Déposer un cours
          </button>
          {s.pid === 'p1' && (
            <button class="btn quiet" onClick={() => putWeek(SEED_WEEK, true)}>
              Charger la semaine d’exemple (8 déc.)
            </button>
          )}
        </div>
      </div>
    );
  }

  const ids = weekIds(s);
  const allSteps = w.exercises.flatMap((e) => e.steps);
  const nDone = allSteps.filter((st) => pr.done[st.id]).length;
  return (
    <div class="page">
      {profiles}
      {ids.length > 1 && (
        <div class="weeks" role="tablist" aria-label="Semaines">
          {ids.map((id) => (
            <button class="wk" role="tab" aria-selected={id === s.wid} onClick={() => selectWeek(id)}>
              {new Date(s.weeks[id].date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
            </button>
          ))}
        </div>
      )}
      <div class="hero">
        <div>
          <p class="eyebrow">Cours du {new Date(w.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p>
          <h1>{w.title}</h1>
        </div>
        <Keys done={allSteps.map((st) => !!pr.done[st.id])} />
        <p class="count">
          <b>{nDone}</b> étape{nDone > 1 ? 's' : ''} validée{nDone > 1 ? 's' : ''} sur {allSteps.length}
        </p>
      </div>

      {s.conseils[0] && s.conseils[0].name !== s.cseen && (
        <div class="list">
          <button class="row-item c3" onClick={() => go('/cours')}>
            <span class="badge">!</span>
            <div class="grow">
              <div class="t">Nouveaux conseils</div>
              <div class="muted small">Claude a répondu à ton dernier envoi.</div>
            </div>
            <span class="chev">›</span>
          </button>
        </div>
      )}

      <div class="today">
        <div class="big">
          <b>{min}</b>
          <span>min aujourd’hui, objectif {GOAL_MIN} à {GOAL_MAX}</span>
        </div>
        <div class="bar" aria-hidden="true">
          <i class={min >= GOAL_MIN ? 'ok' : ''} style={`width:${Math.min(100, (min / GOAL_MAX) * 100)}%`} />
          <b style={`left:${(GOAL_MIN / GOAL_MAX) * 100}%`} />
        </div>
      </div>

      <div class="list">
        {w.exercises.map((ex, i) => {
          const c = stepCounts(ex, pr);
          return (
            <button class={'row-item c' + (i % 4)} onClick={() => go('/ex/' + ex.id)}>
              <span class="badge">
                {c.done}
                <small>/{c.total}</small>
              </span>
              <div class="grow">
                <div class="t">{ex.title}</div>
                {ex.tag && <div class="muted small">{ex.tag}</div>}
                <div class="segs" aria-hidden="true">
                  {ex.steps.map((st) => (
                    <span class={'seg' + (pr.done[st.id] ? ' on' : '')} />
                  ))}
                </div>
              </div>
              <span class="chev">›</span>
            </button>
          );
        })}
      </div>

      {(w.doubts.length > 0 || w.recap) && (
        <div class="card">
          {w.doubts.length > 0 && (
            <details>
              <summary>À confirmer avec le prof</summary>
              <ul class="plain">
                {w.doubts.map((d) => (
                  <li>{d}</li>
                ))}
              </ul>
            </details>
          )}
          {w.recap && (
            <details>
              <summary>Récap du cours</summary>
              <p class="muted">{w.recap}</p>
            </details>
          )}
        </div>
      )}

      <Mic />
    </div>
  );
}
