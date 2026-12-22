import { rhythmById } from './rhythm';
import { parsePhrase } from './transpose';
import type { Exercise, Grid, Step, Week } from './types';

const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : v == null ? d : String(v));
const num = (v: unknown, d: number): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : d;
};
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => str(x)).filter(Boolean) : []);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

function normGrid(v: unknown): Grid | null {
  const g = rec(v);
  return Array.isArray(g.bars) && g.bars.length >= 3 ? { name: str(g.name, 'Grille'), bars: g.bars.map((b) => str(b)), degs: strs(g.degs) } : null;
}

/** Remet une semaine (reçue du dépôt ou collée) au format de l'appli. Lève une erreur si elle est inutilisable. */
export function normWeek(o: unknown): Week {
  const r = rec(o);
  const date = str(r.date || r.id);
  if (!/^\d{4}-\d{2}-\d{2}/.test(date)) throw new Error('date');
  if (!Array.isArray(r.exercises) || r.exercises.length === 0) throw new Error('exercices');
  const seen = new Set<string>();
  const exercises: Exercise[] = r.exercises.map((e, i) => {
    const x = rec(e);
    const id = str(x.id, 'e' + (i + 1));
    const steps: Step[] = (Array.isArray(x.steps) ? x.steps : []).map((s, j) => {
      const y = rec(s);
      let sid = str(y.id, id + '-' + (j + 1));
      while (seen.has(sid)) sid += 'b';
      seen.add(sid);
      const bpm = num(y.bpm, 60);
      const step: Step = { id: sid, label: str(y.label, 'Étape ' + (j + 1)), text: strs(y.text), bpm, target: Math.max(bpm, num(y.target, bpm)) };
      if (rhythmById(str(y.rhythm))) step.rhythm = str(y.rhythm);
      if (/^[A-G][♭♯]?$/.test(str(y.key))) step.key = str(y.key);
      if (y.voicing === 'guide' || y.voicing === 'A' || y.voicing === 'B') step.voicing = y.voicing;
      const sg = normGrid(y.grid);
      if (sg) step.grid = sg;
      if (parsePhrase(y.phrase)) {
        const ph = rec(y.phrase);
        step.phrase = { clef: str(ph.clef, 'treble'), bars: (ph.bars as unknown[]).map((b) => ({ chord: str(rec(b).chord), notes: str(rec(b).notes) })) };
      }
      const pages = strs(y.pages).filter((p) => /^partitions\/[\w-]+(\/[\w-]+)*\.(png|jpg)$/.test(p));
      if (pages.length) step.pages = pages;
      return step;
    });
    if (steps.length === 0) throw new Error('étapes');
    return { id, title: str(x.title, 'Exercice ' + (i + 1)), tag: str(x.tag), intro: strs(x.intro), steps, grid: x.grid !== false };
  });
  const grid = normGrid(r.grid);
  return {
    id: str(r.id, date),
    rev: Math.floor(num(r.rev, 1)),
    date: date.slice(0, 10),
    title: str(r.title, 'Semaine du ' + date.slice(0, 10)),
    recap: str(r.recap),
    doubts: strs(r.doubts),
    bpmDefault: num(r.bpmDefault, 100),
    grid,
    exercises
  };
}

export const findStep = (w: Week, stepId: string): { ex: Exercise; step: Step } | null => {
  for (const ex of w.exercises) {
    const step = ex.steps.find((s) => s.id === stepId);
    if (step) return { ex, step };
  }
  return null;
};
