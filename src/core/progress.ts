import type { Exercise, Progress, Step, VoiceNote, Week } from './types';

export const emptyProgress = (): Progress => ({ done: {}, attempts: [], questions: '' });
export const dayStr = (t: number = Date.now()): string => new Date(t).toLocaleDateString('sv-SE');
export const uid = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const minutesOn = (p: Progress, date: string): number => p.attempts.filter((a) => a.date === date).reduce((s, a) => s + a.min, 0);

export const stepCounts = (ex: Exercise, p: Progress): { done: number; total: number } => ({
  done: ex.steps.filter((s) => p.done[s.id]).length,
  total: ex.steps.length
});

/** Tempo conseillé pour la prochaine séance : le dernier tempo atteint, +5 après 3 séances de suite réussies (ressenti ≥ 3). */
export function suggestBpm(p: Progress, step: Step): number {
  const a = p.attempts.filter((x) => x.stepId === step.id);
  if (a.length === 0) return step.bpm;
  const last = a[a.length - 1];
  const last3 = a.slice(-3);
  const climb = last3.length === 3 && last3.every((x) => x.mood >= 3 && x.bpm >= last.bpm);
  const base = Math.max(step.bpm, last.bpm);
  return Math.min(step.target, climb ? base + 5 : base);
}

export const KIND_LABEL: Record<string, string> = {
  '': 'Non classée',
  astuce: 'Astuce',
  difficulte: 'Difficulté',
  remarque: 'Remarque',
  question: 'Question pour le prof',
  appli: 'Idée pour l’appli'
};

export function bilanText(w: Week, p: Progress, notes: VoiceNote[]): string {
  const total = w.exercises.reduce((s, e) => s + e.steps.length, 0);
  const done = w.exercises.reduce((s, e) => s + stepCounts(e, p).done, 0);
  const min = p.attempts.reduce((s, a) => s + a.min, 0);
  const L = [`Bilan · ${w.title} (cours du ${w.date})`, `${min} min de travail, ${done}/${total} étapes validées.`];
  for (const ex of w.exercises) {
    const c = stepCounts(ex, p);
    L.push(`- ${ex.title} : ${c.done}/${c.total}`);
    for (const s of ex.steps) {
      const a = p.attempts.filter((x) => x.stepId === s.id);
      const best = a.length ? Math.max(...a.map((x) => x.bpm)) : 0;
      L.push(`  · ${s.label} : ${p.done[s.id] ? 'validée' : 'en cours'}, ${a.length} séance(s)${best ? ', tempo max ' + best + ' bpm' : ''}`);
    }
  }
  const mine = notes.filter((n) => n.weekId === w.id);
  for (const k of ['difficulte', 'remarque', 'astuce', 'question'] as const) {
    const t = mine.filter((n) => n.kind === k && n.text);
    if (t.length) L.push(`${KIND_LABEL[k]}s :`, ...t.map((n) => `- ${n.text}`));
  }
  const nc = mine.filter((n) => n.kind === '').length;
  if (nc) L.push(`${nc} note(s) vocale(s) non classée(s).`);
  if (p.questions) L.push('Questions pour le prof : ' + p.questions);
  return L.join('\n');
}
