import { describe, expect, it } from 'vitest';
import { KEYS_CYCLE, midiName, parsePhrase, semisBetween, transposeBar, transposePhrase, useFlats } from './transpose';
import { chordsOf, noteName, voiceBars } from './theory';

const ph = { clef: 'treble', bars: [{ chord: 'Dm7', notes: 'F4/e A4/e C5/e E5/e D5/q C5/q' }, { chord: 'G7', notes: 'B4/w' }] };
describe('transposition', () => {
  it('transpose les accords avec la bonne orthographe', () => {
    expect(transposeBar('Dm7 G7', 5, true)).toBe('Gm7 C7');
    expect(transposeBar('Dm7 G7', -2, true)).toBe('Cm7 F7');
    expect(transposeBar('Dm7 G7', 3, true)).toBe('Fm7 B♭7');
    expect(transposeBar('Dm7 G7', 4, false)).toBe('F♯m7 B7');
    expect(KEYS_CYCLE).toHaveLength(12);
    expect(semisBetween('C', 'F')).toBe(5);
    expect(semisBetween('C', 'B')).toBe(-1);
    expect(useFlats(5)).toBe(true);
    expect(useFlats(7)).toBe(false);
  });
  it('lit une phrase et refuse une mesure fausse', () => {
    const p = parsePhrase(ph)!;
    expect(p.bars[0].notes[0]).toEqual({ midi: 65, dur: 'e', name: 'F4' });
    expect(parsePhrase({ bars: [{ notes: 'C4/q C4/q' }] })).toBeNull();
    expect(parsePhrase({ bars: [{ notes: 'H4/w' }] })).toBeNull();
    expect(parsePhrase({ bars: [{ notes: 'r/h C4/h' }] })).not.toBeNull();
  });
  it('transpose une phrase', () => {
    const p = transposePhrase(parsePhrase(ph)!, 5, true);
    expect(p.bars[0].chord).toBe('Gm7');
    expect(p.bars[0].notes[0]).toEqual({ midi: 70, dur: 'e', name: 'B♭4' });
    expect(midiName(61, true)).toBe('D♭4');
  });
});

describe('accords sans fondamentale', () => {
  const names = (bars: string[], shape: 'guide' | 'A' | 'B', start: 'A' | 'B' = 'A') => voiceBars(bars, shape, start).map((b) => b.map((v) => v!.names.join(' ')));
  it('2-5-1 en Do, forme de départ B : Do Mi Fa La / Si Mi Fa La / Si Ré Mi Sol', () => {
    expect(names(['Dm7', 'G7', 'Cmaj7'], 'B')).toEqual([['C E F A'], ['B E F A'], ['B D E G']]);
  });
  it('2-5-1 en Do, forme de départ A : Fa La Do Mi / Fa La Si Mi / Mi Sol Si Ré', () => {
    expect(names(['Dm7', 'G7', 'Cmaj7'], 'A')).toEqual([['F A C E'], ['F A B E'], ['E G B D']]);
  });
  it('reste dans le registre du clavier et bouge peu', () => {
    const v = voiceBars(['Dm7', 'G7', 'Cmaj7', 'Cmaj7', 'F7', 'B♭7'], 'A').flat().map((x) => x!);
    for (const x of v) {
      expect(x.rh[0]).toBeGreaterThanOrEqual(52);
      expect(x.rh[x.rh.length - 1]).toBeLessThanOrEqual(78);
      expect(x.lh).toBeGreaterThanOrEqual(40);
      expect(x.lh).toBeLessThanOrEqual(51);
    }
    for (let i = 1; i < 3; i++) expect(Math.abs(v[i].rh[0] - v[i - 1].rh[0])).toBeLessThanOrEqual(2);
  });
  it('notes-guides : tierce et septième, racine à la main gauche', () => {
    const v = voiceBars(['F7', 'B♭7'], 'guide').flat().map((x) => x!);
    expect(v[0].names.slice().sort()).toEqual(['A', 'E♭']);
    expect(noteName({ l: 3, pc: 5 })).toBe('F');
    expect(v[0].lh).toBe(41);
    expect(chordsOf('F7')).toHaveLength(1);
  });
});
