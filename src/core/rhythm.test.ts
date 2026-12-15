import { describe, expect, it } from 'vitest';
import { RHYTHMS, rhythmById } from './rhythm';

describe('rhythm', () => {
  it('positions valides (0 à 7), triées, sans doublon', () => {
    for (const r of RHYTHMS) {
      expect(r.slots.length).toBeGreaterThan(0);
      expect(r.slots.every((s) => Number.isInteger(s) && s >= 0 && s <= 7)).toBe(true);
      expect([...r.slots].sort((a, b) => a - b)).toEqual(r.slots);
      expect(new Set(r.slots).size).toBe(r.slots.length);
    }
  });
  it('identifiants uniques et retrouvables', () => {
    expect(new Set(RHYTHMS.map((r) => r.id)).size).toBe(RHYTHMS.length);
    expect(rhythmById('charleston')?.slots).toEqual([0, 3]);
    expect(rhythmById('inconnu')).toBeNull();
    expect(rhythmById(undefined)).toBeNull();
  });
});
