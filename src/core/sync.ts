// Échanges avec le dépôt privé : récupérer les semaines, déposer un cours, envoyer le travail à Claude.
import { audioGet } from './storage';
import { CHUNK, GhError, getFile, b64Of, b64OfText, dataPath, getText, listDir, partName, putFile, safeName } from './github';
import { extOf } from './recorder';
import { applyMerged, applyQuiz, curProfile, setOnPersist, curProgress, curWeek, get, markSent, putWeek, selectWeek, setConseils, status } from './state';
import { normWeek } from './week';
import { mergeResults, type Result } from './quiz';
import { mergeNotes, mergeProgressMap } from './progress';
import type { Conseil, GhConfig, Progress, VoiceNote } from './types';

function cfgOrThrow(): GhConfig {
  const c = get().cfg;
  if (!c || !c.token) throw new Error('Renseigne d’abord le jeton (onglet Cours, rubrique Connexion).');
  return c;
}

/** Récupère les semaines nouvelles ou révisées. Ta progression n'est jamais touchée. */
export async function pullWeeks(): Promise<number> {
  const c = cfgOrThrow();
  const pid = get().pid;
  const items = (await listDir(c, dataPath(pid, 'semaines'))).filter((i) => i.type === 'file' && i.name.endsWith('.json'));
  let n = 0;
  for (const it of items) {
    const txt = await getText(c, it.path);
    if (!txt) continue;
    try {
      const w = normWeek(JSON.parse(txt));
      const cur = get().weeks[w.id];
      if (!cur || w.rev > cur.rev) {
        putWeek(w, false);
        n++;
      }
    } catch {
      /* fichier illisible : ignoré */
    }
  }
  if (n > 0) {
    const ids = Object.keys(get().weeks).sort().reverse();
    if (ids[0]) selectWeek(ids[0]);
  }
  return n;
}

/** Récupère les conseils écrits par Claude (les 8 plus récents). */
export async function pullConseils(): Promise<number> {
  const c = cfgOrThrow();
  const items = (await listDir(c, dataPath(get().pid, 'conseils')))
    .filter((i) => i.type === 'file' && i.name.endsWith('.md'))
    .sort((a, b) => b.name.localeCompare(a.name))
    .slice(0, 8);
  const have = new Map(get().conseils.map((x) => [x.name, x]));
  const out: Conseil[] = [];
  let n = 0;
  for (const it of items) {
    const old = have.get(it.name);
    if (old) {
      out.push(old);
      continue;
    }
    const t = await getText(c, it.path);
    if (t) {
      out.push({ name: it.name, text: t });
      n++;
    }
  }
  if (n) setConseils(out);
  return n;
}

/** Progression et notes partagées entre tes appareils : fichier profiles/<profil>/etat.json, fusionné sans rien perdre. */
let syncing = false;
export async function syncState(): Promise<void> {
  const s0 = get();
  const c = s0.cfg;
  if (!c?.token || !navigator.onLine || syncing) return;
  syncing = true;
  try {
    const path = dataPath(s0.pid, 'etat.json');
    for (let k = 0; k < 2; k++) {
      const remote = await getFile(c, path);
      let rp: Record<string, Progress> = {};
      let rn: VoiceNote[] = [];
      let rq: Result[] = [];
      if (remote) {
        try {
          const j = JSON.parse(remote.text) as { progress?: Record<string, Progress>; notes?: VoiceNote[]; quiz?: Result[] };
          rq = j.quiz ?? [];
          rp = j.progress ?? {};
          rn = j.notes ?? [];
        } catch {
          /* fichier illisible : on le réécrit */
        }
      }
      const s = get();
      if (s.pid !== s0.pid) return;
      const progress = mergeProgressMap(s.progress, rp);
      const notes = mergeNotes(s.notes, rn);
      const quiz = mergeResults(s.quiz, rq);
      if (quiz.length !== s.quiz.length) applyQuiz(s.pid, quiz);
      if (JSON.stringify(progress) !== JSON.stringify(s.progress) || JSON.stringify(notes) !== JSON.stringify(s.notes)) applyMerged(s.pid, progress, notes);
      const body = JSON.stringify({ progress, notes, quiz, updatedAt: new Date().toISOString() }, null, 1);
      if (remote && JSON.stringify({ progress: rp, notes: rn, quiz: rq }) === JSON.stringify({ progress, notes, quiz })) return;
      try {
        await putFile(c, path, b64OfText(body), 'Progression synchronisée', remote?.sha);
        return;
      } catch (e) {
        if (!(e instanceof GhError) || (e.status !== 409 && e.status !== 422) || k) throw e;
      }
    }
  } catch {
    /* hors ligne ou jeton expiré : on réessaiera à la prochaine modification */
  } finally {
    syncing = false;
  }
}

let timer = 0;
setOnPersist(() => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void syncState(), 4000);
});

let lastAuto = 0;
/** À l'ouverture et au retour dans l'appli : semaines et conseils, en silence (au plus une fois toutes les 2 min). */
export async function autoSync(): Promise<{ weeks: number; conseils: number }> {
  const s = get();
  const r = { weeks: 0, conseils: 0 };
  if (!s.cfg?.token || !navigator.onLine || s.busy || Date.now() - lastAuto < 120000) return r;
  lastAuto = Date.now();
  try {
    r.weeks = await pullWeeks();
    r.conseils = await pullConseils();
    await syncState();
  } catch {
    /* pas de réseau ou jeton expiré : on réessaiera plus tard */
  }
  return r;
}

export async function depositCourse(files: File[], date: string, recap: string): Promise<void> {
  const c = cfgOrThrow();
  const p = curProfile();
  const folder = dataPath(p.id, 'inbox', `${date}_${Date.now().toString(36)}`);
  const names: string[] = [];
  const parts: Record<string, number> = {};
  const total = files.reduce((t, f) => t + Math.max(1, Math.ceil(f.size / CHUNK)), 0);
  let sent = 0;
  for (const [i, file] of files.entries()) {
    const name = `${i + 1}_${safeName(file.name)}`;
    const n = Math.max(1, Math.ceil(file.size / CHUNK));
    for (let j = 0; j < n; j++) {
      status(true, `Envoi ${++sent}/${total} (${Math.round((100 * (sent - 1)) / total)} %)…`);
      const blob = n === 1 ? file : file.slice(j * CHUNK, (j + 1) * CHUNK);
      await putFile(c, `${folder}/${n === 1 ? name : partName(name, j)}`, await b64Of(blob), `Cours du ${date} (${p.name}) : ${name}${n > 1 ? ` ${j + 1}/${n}` : ''}`);
    }
    if (n > 1) parts[name] = n;
    names.push(name);
  }
  // meta.json arrive en dernier : c'est le signal « dépôt complet » pour le traitement.
  const meta = { date, profile: { id: p.id, name: p.name, level: p.level }, files: names, parts, recap, sentAt: new Date().toISOString() };
  await putFile(c, `${folder}/meta.json`, b64OfText(JSON.stringify(meta, null, 1)), `Dépôt complet du cours du ${date}`);
}

export async function pendingCourses(): Promise<string[]> {
  const c = cfgOrThrow();
  return (await listDir(c, dataPath(get().pid, 'inbox'))).filter((i) => i.type === 'dir').map((i) => i.name);
}

/** Envoie la progression, les notes et les enregistrements pas encore envoyés. Renvoie le nombre d'enregistrements. */
export async function sendToClaude(): Promise<number> {
  const c = cfgOrThrow();
  const s = get();
  const w = curWeek(s);
  if (!w) throw new Error('Aucune semaine à envoyer.');
  const p = curProfile(s);
  const pr = curProgress(s);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const folder = dataPath(p.id, 'envois', stamp);
  const notes = s.notes.filter((n) => n.weekId === w.id);
  const files: { id: string; audio: string; dur: number }[] = [
    ...pr.attempts.filter((a) => a.rec && !s.sent[a.rec]).map((a) => ({ id: a.rec, audio: a.rec, dur: a.min * 60 })),
    ...notes.filter((n) => n.audio && !s.sent[n.audio]).map((n) => ({ id: n.audio, audio: n.audio, dur: n.dur }))
  ];
  const sentIds: string[] = [];
  for (const f of files) {
    const blob = await audioGet(f.audio);
    if (!blob) continue;
    await putFile(c, `${folder}/${safeName(f.id)}.${extOf(blob.type)}`, await b64Of(blob), `Enregistrement ${f.id}`);
    sentIds.push(f.audio);
  }
  const payload = { profile: { id: p.id, name: p.name, level: p.level }, week: w.id, progress: pr, notes, quiz: s.quiz.slice(0, 50), sentAt: new Date().toISOString() };
  await putFile(c, `${folder}/progress.json`, b64OfText(JSON.stringify(payload, null, 1)), `Travail de la semaine ${w.id} (${p.name})`);
  markSent(sentIds);
  return sentIds.length;
}
