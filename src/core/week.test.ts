import { describe, expect, it } from 'vitest';
import { normWeek, findStep } from './week';
import { SEED_WEEK } from './seed';

describe('normWeek', () => {
  it('accepte la semaine embarquée telle quelle', () => {
    const w = normWeek(JSON.parse(JSON.stringify(SEED_WEEK)));
    expect(w.exercises).toHaveLength(4);
    expect(w.exercises.flatMap((e) => e.steps)).toHaveLength(14);
    expect(w.grid?.bars).toHaveLength(12);
  });
  it('garde un rythme connu sur une étape et ignore un rythme inconnu', () => {
    const w = JSON.parse(JSON.stringify(SEED_WEEK));
    w.exercises[0].steps[0].rhythm = 'charleston';
    w.exercises[0].steps[1].rhythm = 'valse-inconnue';
    const n = normWeek(w);
    expect(n.exercises[0].steps[0].rhythm).toBe('charleston');
    expect(n.exercises[0].steps[1].rhythm).toBeUndefined();
  });
  it('garde phrase, tonalité, forme et grille d’étape ; ignore une phrase fausse', () => {
    const w = JSON.parse(JSON.stringify(SEED_WEEK));
    const s0 = w.exercises[0].steps[0];
    s0.key = 'F';
    s0.voicing = 'B';
    s0.grid = { name: 'g', bars: ['Dm7', 'G7', 'Cmaj7'], degs: [] };
    s0.phrase = { clef: 'treble', bars: [{ chord: 'Dm7', notes: 'F4/e A4/e C5/e E5/e D5/q C5/q' }] };
    w.exercises[0].steps[1].phrase = { bars: [{ notes: 'C4/q' }] };
    const n = normWeek(w);
    expect(n.exercises[0].steps[0]).toMatchObject({ key: 'F', voicing: 'B' });
    expect(n.exercises[0].steps[0].grid?.bars).toHaveLength(3);
    expect(n.exercises[0].steps[0].phrase?.bars).toHaveLength(1);
    expect(n.exercises[0].steps[1].phrase).toBeUndefined();
  });
  it('garde les chemins de partitions valides seulement', () => {
    const w = JSON.parse(JSON.stringify(SEED_WEEK));
    w.exercises[0].steps[0].pages = ['partitions/a/f01.png', '../secret.png', 'etat.json', 'partitions/../x.png'];
    expect(normWeek(w).exercises[0].steps[0].pages).toEqual(['partitions/a/f01.png']);
  });
  it('complète les champs manquants et garde des identifiants d’étape uniques', () => {
    const w = normWeek({ date: '2026-12-15', exercises: [{ title: 'A', steps: [{ label: 'x' }, { label: 'y', id: 'e1-1' }] }, { id: 'e1', steps: [{ label: 'z', id: 'e1-1', bpm: 80 }] }] });
    const ids = w.exercises.flatMap((e) => e.steps.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(w.rev).toBe(1);
    expect(w.bpmDefault).toBe(100);
    expect(w.exercises[1].steps[0].target).toBeGreaterThanOrEqual(80);
  });
  it('refuse une semaine sans date, sans exercice ou sans étape', () => {
    expect(() => normWeek({ exercises: [] })).toThrow();
    expect(() => normWeek({ date: '2026-12-15', exercises: [] })).toThrow();
    expect(() => normWeek({ date: '2026-12-15', exercises: [{ title: 'A', steps: [] }] })).toThrow();
    expect(() => normWeek('texte')).toThrow();
  });
  it('retrouve une étape', () => {
    expect(findStep(SEED_WEEK, 'e2-3')?.ex.id).toBe('e2');
    expect(findStep(SEED_WEEK, 'nope')).toBeNull();
  });
});
