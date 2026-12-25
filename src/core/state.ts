import { mergeResults, type Result } from './quiz';
import { useEffect, useState } from 'preact/hooks';
import { audioDel, audioForget, lsGet, lsSet } from './storage';
import { emptyProgress } from './progress';
import type { Attempt, Conseil, GhConfig, NoteKind, Profile, Progress, VoiceNote, Week } from './types';

export type App = {
  profiles: Profile[];
  pid: string;
  weeks: Record<string, Week>;
  wid: string;
  progress: Record<string, Progress>;
  notes: VoiceNote[];
  sent: Record<string, 1>;
  conseils: Conseil[];
  quiz: Result[];
  cseen: string;
  cfg: GhConfig | null;
  busy: boolean;
  msg: string;
};

export const DEFAULT_PROFILES: Profile[] = [
  { id: 'p1', name: 'Moi', level: 'Piano jazz : blues, walking bass' }
];

/** Profils proposés pour le moment. Le profil 2 (p2) reviendra : ses données ne sont pas effacées. */
const ACTIVE = ['p1'];
const visible = (ps: Profile[]): Profile[] => ps.filter((p) => ACTIVE.includes(p.id));

let S: App = { profiles: DEFAULT_PROFILES, pid: 'p1', weeks: {}, wid: '', progress: {}, notes: [], sent: {}, conseils: [], cseen: '', quiz: [], cfg: null, busy: false, msg: '' };
const subs = new Set<() => void>();
const emit = (): void => subs.forEach((f) => f());

export const get = (): App => S;
export function useApp(): App {
  const [, n] = useState(0);
  useEffect(() => {
    const f = (): void => n((x) => x + 1);
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, []);
  return S;
}

const set = (p: Partial<App>): void => {
  S = { ...S, ...p };
  emit();
};

export const weekIds = (s: App = S): string[] => Object.keys(s.weeks).sort().reverse();
export const curWeek = (s: App = S): Week | null => s.weeks[s.wid] ?? null;
export const curProgress = (s: App = S): Progress => s.progress[s.wid] ?? emptyProgress();
export const curProfile = (s: App = S): Profile => s.profiles.find((p) => p.id === s.pid) ?? s.profiles[0];

function loadProfile(pid: string): Partial<App> {
  const weeks = lsGet<Record<string, Week>>('w:' + pid, {});
  const ids = Object.keys(weeks).sort().reverse();
  const saved = lsGet<string>('wid:' + pid, '');
  return {
    pid,
    weeks,
    wid: weeks[saved] ? saved : ids[0] ?? '',
    progress: lsGet<Record<string, Progress>>('pr:' + pid, {}),
    notes: lsGet<VoiceNote[]>('n:' + pid, []),
    sent: lsGet<Record<string, 1>>('sent:' + pid, {}),
    conseils: lsGet<Conseil[]>('c:' + pid, []),
    cseen: lsGet<string>('cs:' + pid, ''),
    quiz: lsGet<Result[]>('qz:' + pid, [])
  };
}

export function init(): void {
  const stored = visible(lsGet<Profile[]>('profiles', DEFAULT_PROFILES));
  const profiles = stored.length ? stored : DEFAULT_PROFILES;
  const pid = lsGet<string>('active', 'p1');
  S = { ...S, profiles, cfg: lsGet<GhConfig | null>('cfg', null), ...loadProfile(profiles.some((p) => p.id === pid) ? pid : profiles[0].id) };
  emit();
}

/** Appelé après chaque enregistrement local : sert à lancer la synchronisation entre appareils. */
export let onPersist: () => void = () => {};
export const setOnPersist = (f: () => void): void => {
  onPersist = f;
};

const persist = (): boolean => {
  const ok = [
    lsSet('w:' + S.pid, S.weeks),
    lsSet('wid:' + S.pid, S.wid),
    lsSet('pr:' + S.pid, S.progress),
    lsSet('n:' + S.pid, S.notes),
    lsSet('sent:' + S.pid, S.sent)
  ].every(Boolean);
  if (!ok) S = { ...S, msg: 'Enregistrement impossible : stockage plein ?' };
  else onPersist();
  return ok;
};

export const status = (busy: boolean, msg: string): void => set({ busy, msg });

export function switchProfile(id: string): void {
  persist();
  lsSet('active', id);
  set(loadProfile(id));
}

export function saveProfile(id: string, name: string, level: string): void {
  const profiles = S.profiles.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name, level: level.trim() || p.level } : p));
  lsSet('profiles', profiles);
  set({ profiles });
}

export function selectWeek(id: string): void {
  set({ wid: id });
  persist();
}

/** Ajoute ou met à jour le contenu d'une semaine ; la progression n'est jamais touchée. */
export function putWeek(w: Week, select: boolean): void {
  set({ weeks: { ...S.weeks, [w.id]: w }, wid: select || !S.wid ? w.id : S.wid });
  persist();
}

export function setDone(stepId: string, on: boolean): void {
  const p = curProgress();
  const done = { ...p.done };
  const undone = { ...(p.undone ?? {}) };
  if (on) {
    done[stepId] = Date.now();
    delete undone[stepId];
  } else {
    delete done[stepId];
    undone[stepId] = Date.now();
  }
  set({ progress: { ...S.progress, [S.wid]: { ...p, done, undone } } });
  persist();
}

export function addAttempt(a: Attempt): void {
  const p = curProgress();
  set({ progress: { ...S.progress, [S.wid]: { ...p, attempts: [...p.attempts, a] } } });
  persist();
}

export function setQuestions(q: string): void {
  set({ progress: { ...S.progress, [S.wid]: { ...curProgress(), questions: q, qts: Date.now() } } });
  persist();
}

export function addNote(n: VoiceNote): void {
  set({ notes: [n, ...S.notes] });
  persist();
}

export function patchNote(id: string, patch: Partial<Pick<VoiceNote, 'kind' | 'text'>>): void {
  set({ notes: S.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) });
  persist();
}

export async function removeNote(id: string): Promise<void> {
  const n = S.notes.find((x) => x.id === id);
  set({ notes: S.notes.filter((x) => x.id !== id) });
  persist();
  if (n) {
    audioForget(n.audio);
    try {
      await audioDel(n.audio);
    } catch {
      /* déjà absent */
    }
  }
}

/** Remplace progression et notes du profil actif par la fusion avec l'autre appareil. */
export function applyMerged(pid: string, progress: Record<string, Progress>, notes: VoiceNote[]): void {
  if (pid !== S.pid) return;
  S = { ...S, progress, notes };
  lsSet('pr:' + pid, progress);
  lsSet('n:' + pid, notes);
  emit();
}

export function addResult(r: Result): void {
  const quiz = mergeResults([r], S.quiz);
  lsSet('qz:' + S.pid, quiz);
  set({ quiz });
  onPersist();
}
export function applyQuiz(pid: string, quiz: Result[]): void {
  if (pid !== S.pid) return;
  lsSet('qz:' + pid, quiz);
  set({ quiz });
}

export function setConseils(list: Conseil[]): void {
  lsSet('c:' + S.pid, list);
  set({ conseils: list });
}

/** Les conseils affichés à l'écran sont marqués comme lus. */
export function seeConseils(): void {
  const last = S.conseils[0]?.name ?? '';
  if (last && last !== S.cseen) {
    lsSet('cs:' + S.pid, last);
    set({ cseen: last });
  }
}

export function markSent(ids: string[]): void {
  const sent = { ...S.sent };
  ids.forEach((i) => (sent[i] = 1));
  set({ sent });
  persist();
}

export function saveCfg(cfg: GhConfig | null): void {
  if (cfg) lsSet('cfg', cfg);
  else lsSet('cfg', null);
  set({ cfg });
}

export type Backup = { app: 'piano-suivi'; v: 2; ts: number; profiles: Profile[]; data: Record<string, { weeks: Record<string, Week>; progress: Record<string, Progress>; notes: VoiceNote[] }> };

export function collectBackup(): Backup {
  persist();
  const data: Backup['data'] = {};
  for (const p of S.profiles) {
    data[p.id] = { weeks: lsGet('w:' + p.id, {}), progress: lsGet('pr:' + p.id, {}), notes: lsGet('n:' + p.id, []) };
  }
  return { app: 'piano-suivi', v: 2, ts: Date.now(), profiles: S.profiles, data };
}

export function restoreBackup(b: Backup): void {
  if (!b || b.app !== 'piano-suivi' || !Array.isArray(b.profiles)) throw new Error('format');
  const profiles = visible(b.profiles);
  if (!profiles.length) throw new Error('format');
  lsSet('profiles', profiles);
  for (const p of profiles) {
    const d = b.data[p.id];
    if (!d) continue;
    lsSet('w:' + p.id, d.weeks);
    lsSet('pr:' + p.id, d.progress);
    lsSet('n:' + p.id, d.notes);
  }
  set({ profiles, ...loadProfile(profiles.some((p) => p.id === S.pid) ? S.pid : profiles[0].id) });
}

export const noteKinds: NoteKind[] = ['', 'astuce', 'difficulte', 'remarque', 'question', 'appli'];
