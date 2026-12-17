import { describe, expect, it } from 'vitest';
import { chordsOf, nameOf, parseChord, tones, tritone, twoFive, withKind } from './theory';

const t = (s: string) => tones(parseChord(s)!);
describe('theory', () => {
  it('lit les accords de la grille', () => {
    expect(chordsOf('F7 D7').map(nameOf)).toEqual(['F7', 'D7']);
    expect(chordsOf('Gm7 C7').map(nameOf)).toEqual(['Gm7', 'C7']);
    expect(nameOf(parseChord('B♭7')!)).toBe('B♭7');
    expect(nameOf(parseChord('Bb7')!)).toBe('B♭7');
    expect(parseChord('?')).toBeNull();
  });
  it('donne les notes avec la bonne orthographe', () => {
    expect(t('F7')).toEqual({ root: 'F', third: 'A', fifth: 'C', seventh: 'E♭' });
    expect(t('B♭7')).toEqual({ root: 'B♭', third: 'D', fifth: 'F', seventh: 'A♭' });
    expect(t('Gm7')).toEqual({ root: 'G', third: 'B♭', fifth: 'D', seventh: 'F' });
    expect(t('Cmaj7')).toEqual({ root: 'C', third: 'E', fifth: 'G', seventh: 'B' });
    expect(t('D7')).toEqual({ root: 'D', third: 'F♯', fifth: 'A', seventh: 'C' });
    expect(t('Dm7♭5').fifth).toBe('A♭');
  });
  it('construit le 2-5 qui arrive sur un accord', () => {
    expect(twoFive(parseChord('D7')!)).toBe('Em7 A7');
    expect(twoFive(parseChord('F7')!)).toBe('Gm7 C7');
    expect(twoFive(parseChord('Cmaj7')!)).toBe('Dm7 G7');
    expect(twoFive(parseChord('B♭7')!)).toBe('Cm7 F7');
    expect(twoFive(parseChord('Dm7')!)).toBe('Em7♭5 A7');
  });
  it('fait la substitution tritonique', () => {
    expect(nameOf(tritone(parseChord('G7')!))).toBe('D♭7');
    expect(nameOf(tritone(parseChord('C7')!))).toBe('G♭7');
    expect(nameOf(tritone(parseChord('F7')!))).toBe('B7');
    expect(t('D♭7').third).toBe('F');
  });
  it('change la qualité', () => {
    expect(nameOf(withKind(parseChord('F7')!, 'maj'))).toBe('Fmaj7');
    expect(nameOf(withKind(parseChord('F7')!, 'min'))).toBe('Fm7');
  });
});
