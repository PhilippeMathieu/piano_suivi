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

import { mergeProgress, mergeNotes } from './progress';
describe('fusion entre appareils', () => {
  const at = (id: string, ts: number) => ({ id, ts, date: '2026-12-16', exId: 'e1', stepId: 's', min: 5, bpm: 60, mood: 3, note: '', rec: '' });
  it('réunit séances et validations, la plus récente gagne', () => {
    const a = { done: { s1: 10 }, undone: { s2: 30 }, attempts: [at('x', 1)], questions: 'a', qts: 5 };
    const b = { done: { s2: 20, s3: 5 }, attempts: [at('x', 1), at('y', 2)], questions: 'bb', qts: 9 };
    const m = mergeProgress(a, b);
    expect(Object.keys(m.done).sort()).toEqual(['s1', 's3']);
    expect(m.attempts.map((x) => x.id)).toEqual(['x', 'y']);
    expect(m.questions).toBe('bb');
  });
  it('une étape dévalidée plus récemment reste dévalidée', () => {
    expect(mergeProgress({ done: { s: 5 }, attempts: [], questions: '' }, { done: {}, undone: { s: 9 }, attempts: [], questions: '' }).done).toEqual({});
  });
  it('réunit les notes sans doublon', () => {
    const n = (id: string, ts: number) => ({ id, ts, weekId: 'w', exId: '', stepId: '', kind: '' as const, text: '', audio: '', dur: 0 });
    expect(mergeNotes([n('a', 1)], [n('a', 1), n('b', 2)]).map((x) => x.id)).toEqual(['b', 'a']);
  });
});
