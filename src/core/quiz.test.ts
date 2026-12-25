import { describe, expect, it } from 'vitest';
import { DEGREES, PROGS, TONICS, degreeNote, isDiatonic, makeGame, mergeResults, toNote } from './quiz';

describe('quiz', () => {
  it('écrit les degrés dans la tonalité', () => {
    expect(degreeNote(toNote('C'), '2').name).toBe('D');
    expect(degreeNote(toNote('F'), '4').name).toBe('B♭');
    expect(degreeNote(toNote('A'), '♭3').name).toBe('C');
    expect(degreeNote(toNote('E'), '7').name).toBe('D♯');
    expect(degreeNote(toNote('G♭'), '♭2').name).toBe('G');
  });
  it('ne produit jamais de double altération ni de note illisible', () => {
    for (const mode of ['maj', 'min'] as const) for (const t of TONICS[mode]) for (const d of DEGREES) expect(degreeNote(toNote(t), d).name).toMatch(/^[A-G][♭♯]?$/);
  });
  it('a des progressions en majeur et en mineur, avec des degrés connus', () => {
    for (const p of PROGS) for (const x of p.degs) expect(DEGREES).toContain(x.d);
    for (const mode of ['maj', 'min'] as const) expect(PROGS.filter((p) => p.mode === mode && isDiatonic(p)).length).toBeGreaterThan(0);
  });
  it('tire une grille cohérente', () => {
    let n = 0;
    const rand = (): number => ((n += 0.137) % 1);
    for (let i = 0; i < 50; i++) {
      const g = makeGame({ mode: 'both', ext: true, rand });
      expect(g.chords.length).toBeGreaterThanOrEqual(3);
      for (const c of g.chords) expect(degreeNote(g.tonic, c.deg).pc).toBe(c.pc);
    }
    expect(isDiatonic({ name: '', mode: 'maj', degs: makeGame({ mode: 'maj', ext: false, diatonic: true }).chords.map((c) => ({ d: c.deg, q: c.qual })) })).toBe(true);
  });
  it('fusionne les résultats sans doublon', () => {
    const r = (id: string, ts: number) => ({ id, ts, kind: 'degres' as const, level: '', good: 1, total: 1, sec: 1, title: '' });
    expect(mergeResults([r('a', 1)], [r('a', 1), r('b', 2)]).map((x) => x.id)).toEqual(['b', 'a']);
  });
});
