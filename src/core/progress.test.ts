import { describe, expect, it } from 'vitest';
import { bilanText, emptyProgress, minutesOn, stepCounts, suggestBpm } from './progress';
import { SEED_WEEK } from './seed';
import type { Attempt } from './types';

const att = (stepId: string, bpm: number, mood: number, min = 5, date = '2026-12-09'): Attempt => ({ id: stepId + bpm + mood + Math.random(), ts: 0, date, exId: 'e1', stepId, min, bpm, mood, note: '', rec: '' });
const step = SEED_WEEK.exercises[0].steps[0]; // 60 → 100

describe('suggestBpm', () => {
  it('commence au tempo de départ', () => expect(suggestBpm(emptyProgress(), step)).toBe(60));
  it('garde le dernier tempo atteint', () => {
    const p = { ...emptyProgress(), attempts: [att('e1-1', 65, 3), att('e1-1', 70, 2)] };
    expect(suggestBpm(p, step)).toBe(70);
  });
  it('monte de 5 après 3 séances réussies de suite', () => {
    const p = { ...emptyProgress(), attempts: [att('e1-1', 70, 3), att('e1-1', 70, 4), att('e1-1', 70, 3)] };
    expect(suggestBpm(p, step)).toBe(75);
  });
  it('ne dépasse jamais le tempo cible', () => {
    const p = { ...emptyProgress(), attempts: [att('e1-1', 100, 5), att('e1-1', 100, 5), att('e1-1', 100, 5)] };
    expect(suggestBpm(p, step)).toBe(100);
  });
});

describe('suivi', () => {
  it('compte les minutes du jour et les étapes validées', () => {
    const p = { ...emptyProgress(), attempts: [att('e1-1', 60, 3, 10, '2026-12-09'), att('e1-2', 60, 3, 7, '2026-12-09'), att('e1-1', 60, 3, 4, '2026-12-10')], done: { 'e1-1': 1 } };
    expect(minutesOn(p, '2026-12-09')).toBe(17);
    expect(stepCounts(SEED_WEEK.exercises[0], p)).toEqual({ done: 1, total: 3 });
  });
  it('écrit un bilan lisible', () => {
    const p = { ...emptyProgress(), attempts: [att('e1-1', 80, 4, 12)], done: { 'e1-1': 1 }, questions: 'Le motif exact ?' };
    const t = bilanText(SEED_WEEK, p, []);
    expect(t).toContain('12 min de travail, 1/14 étapes validées');
    expect(t).toContain('tempo max 80 bpm');
    expect(t).toContain('Questions pour le prof : Le motif exact ?');
  });
});
