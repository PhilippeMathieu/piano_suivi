import { useEffect, useState } from 'preact/hooks';
import { collectBackup, curProfile, curProgress, curWeek, restoreBackup, saveCfg, saveProfile, seeConseils, setQuestions, status, useApp } from '../core/state';
import type { Backup } from '../core/state';
import { bilanText, dayStr } from '../core/progress';
import { ghTest } from '../core/github';
import { depositCourse, pendingCourses, pullConseils, pullWeeks, sendToClaude } from '../core/sync';
import { lsGet, lsSet } from '../core/storage';
import { Md, toast } from '../ui/kit';

function download(name: string, text: string): void {
  const u = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(u), 5000);
}

/** Vide le cache de l'appli et la recharge : les données (semaines, séances, notes) ne sont pas touchées. */
async function refreshApp(): Promise<void> {
  try {
    for (const r of (await navigator.serviceWorker?.getRegistrations()) ?? []) await r.unregister();
    for (const k of await caches.keys()) await caches.delete(k);
  } catch {
    /* on recharge quand même */
  }
  location.reload();
}

export function Cours() {
  const s = useApp();
  useEffect(() => {
    seeConseils();
  }, [s.conseils.length]);
  const w = curWeek(s);
  const pr = curProgress(s);
  const p = curProfile(s);
  const [date, setDate] = useState(dayStr());
  const [files, setFiles] = useState<File[]>([]);
  const [recap, setRecap] = useState('');
  const [pending, setPending] = useState<string[] | null>(null);
  const [owner, setOwner] = useState(s.cfg?.owner ?? 'PhilippeMathieu');
  const [repo, setRepo] = useState(s.cfg?.repo ?? 'piano_suivi_data');
  const [token, setToken] = useState(s.cfg?.token ?? '');
  const [name, setName] = useState(p.name);
  const [level, setLevel] = useState(p.level);
  const [restore, setRestore] = useState<Backup | null>(null);

  const run = async (label: string, fn: () => Promise<string>): Promise<void> => {
    status(true, label + '…');
    try {
      const m = await fn();
      status(false, '');
      toast(m);
    } catch (e) {
      status(false, '');
      toast((e as Error).message || 'Échec.');
    }
  };
  const lastBackup = lsGet<number>('lastBackup', 0);

  return (
    <div class="page">
      <div class="head">
        <p class="eyebrow">Pour {p.name}</p>
        <h1>Cours</h1>
      </div>
      {s.msg && <p class="muted">{s.msg}</p>}

      <div class="card">
        <h2>Déposer un cours</h2>
        <p class="muted small">Choisis l’enregistrement du dictaphone (et, si tu veux, ton récap de 2 minutes). Claude le transcrit et prépare la semaine ; elle apparaît ici ensuite.</p>
        <label>
          Date du cours
          <input type="date" value={date} onInput={(e) => setDate((e.target as HTMLInputElement).value)} />
        </label>
        <label>
          Fichiers audio
          <input type="file" multiple onChange={(e) => setFiles(Array.from((e.target as HTMLInputElement).files ?? []))} />
        </label>
        {files.length > 0 && <p class="small">{files.length} fichier(s) : {files.map((f) => `${f.name} (${(f.size / 1048576).toFixed(1)} Mo)`).join(', ')}</p>}
        <p class="muted small">Un audio WhatsApp : appuie longuement sur le message, Partager, « Enregistrer dans Fichiers ». Choisis-le ensuite ici.</p>
        <label>
          Un mot pour Claude (facultatif)
          <textarea value={recap} placeholder="Ce qui m’a semblé important, ce que je n’ai pas compris…" onInput={(e) => setRecap((e.target as HTMLTextAreaElement).value)} />
        </label>
        <button
          class="btn block"
          disabled={s.busy || files.length === 0 || !s.cfg}
          onClick={() =>
            void run('Dépôt', async () => {
              await depositCourse(files, date, recap);
              setFiles([]);
              setRecap('');
              return 'Cours déposé. Claude s’en occupe.';
            })
          }
        >
          Déposer
        </button>
        {!s.cfg && <p class="muted small">Renseigne d’abord la connexion (plus bas).</p>}
        <div class="row">
          <button
            class="btn quiet small"
            disabled={s.busy || !s.cfg}
            onClick={() =>
              void run('Vérification', async () => {
                const l = await pendingCourses();
                setPending(l);
                return l.length ? `${l.length} cours en attente de traitement.` : 'Aucun cours en attente.';
              })
            }
          >
            Cours en attente ?
          </button>
          <button
            class="btn quiet small"
            disabled={s.busy || !s.cfg}
            onClick={() =>
              void run('Récupération', async () => {
                const n = await pullWeeks();
                const c = await pullConseils();
                return n || c ? `${n} semaine(s) et ${c} conseil(s) récupéré(s).` : 'Rien de nouveau.';
              })
            }
          >
            Récupérer semaines et conseils
          </button>
        </div>
        {pending && pending.length > 0 && (
          <ul class="plain small muted">
            {pending.map((x) => (
              <li>{x}</li>
            ))}
          </ul>
        )}
      </div>

      {s.conseils.length > 0 && (
        <div class="card">
          <h2>Conseils de Claude</h2>
          {s.conseils.map((c, i) => (
            <details open={i === 0}>
              <summary>{c.text.split('\n')[0].replace(/^#+\s*/, '') || c.name}</summary>
              <Md text={c.text} />
            </details>
          ))}
        </div>
      )}

      {w && (
        <div class="card">
          <h2>Mon travail</h2>
          <label>
            Questions pour le prochain cours
            <textarea value={pr.questions} onChange={(e) => setQuestions((e.target as HTMLTextAreaElement).value)} />
          </label>
          <button
            class="btn block"
            disabled={s.busy || !s.cfg}
            onClick={() =>
              void run('Envoi', async () => {
                const n = await sendToClaude();
                return n ? `Envoyé, avec ${n} enregistrement(s).` : 'Envoyé.';
              })
            }
          >
            Envoyer à Claude
          </button>
          <p class="muted small">Séances, notes et enregistrements de cette semaine : Claude les analyse et te conseille.</p>
          <button
            class="btn quiet block"
            onClick={() =>
              void navigator.clipboard.writeText(bilanText(w, pr, s.notes)).then(
                () => toast('Bilan copié.'),
                () => toast('Copie impossible ici.')
              )
            }
          >
            Copier le bilan
          </button>
        </div>
      )}

      <div class="card">
        <details>
          <summary>Connexion au dépôt</summary>
          <div class="card" style="border:0;padding:0">
            <label>
              Compte GitHub
              <input type="text" value={owner} onInput={(e) => setOwner((e.target as HTMLInputElement).value)} />
            </label>
            <label>
              Dépôt de données
              <input type="text" value={repo} onInput={(e) => setRepo((e.target as HTMLInputElement).value)} />
            </label>
            <label>
              Jeton (reste sur cet appareil)
              <input type="password" autocomplete="off" value={token} onInput={(e) => setToken((e.target as HTMLInputElement).value)} />
            </label>
            <button
              class="btn block"
              disabled={s.busy || !token}
              onClick={() =>
                void run('Test', async () => {
                  const c = { owner: owner.trim(), repo: repo.trim(), token: token.trim() };
                  const r = await ghTest(c);
                  saveCfg(c);
                  return 'Connecté : ' + r;
                })
              }
            >
              Tester et enregistrer
            </button>
            {s.cfg && (
              <button class="btn quiet block" onClick={() => (saveCfg(null), setToken(''), toast('Jeton effacé de cet appareil.'))}>
                Effacer le jeton
              </button>
            )}
          </div>
        </details>
      </div>

      <div class="card">
        <details>
          <summary>Sauvegarde</summary>
          <div class="card" style="border:0;padding:0">
            <p class="muted small">
              Dernière sauvegarde : {lastBackup ? new Date(lastBackup).toLocaleString('fr-FR') : 'jamais'}. Les enregistrements audio n’en font pas partie.
            </p>
            <button
              class="btn block"
              onClick={() => {
                download('sauvegarde-piano-' + dayStr() + '.json', JSON.stringify(collectBackup(), null, 1));
                lsSet('lastBackup', Date.now());
                toast('Sauvegarde téléchargée.');
              }}
            >
              Télécharger la sauvegarde
            </button>
            <label>
              Restaurer depuis un fichier
              <input
                type="file"
                accept="application/json,.json"
                onChange={async (e) => {
                  const f = (e.target as HTMLInputElement).files?.[0];
                  (e.target as HTMLInputElement).value = '';
                  if (!f) return;
                  try {
                    const b = JSON.parse(await f.text()) as Backup;
                    if (b.app !== 'piano-suivi') throw new Error('format');
                    setRestore(b);
                  } catch {
                    toast('Ce fichier n’est pas une sauvegarde de l’appli.');
                  }
                }}
              />
            </label>
            {restore && (
              <div class="row">
                <span class="small">Remplacer les données de cet appareil ?</span>
                <button
                  class="btn small"
                  onClick={() => {
                    try {
                      restoreBackup(restore);
                      setRestore(null);
                      toast('Sauvegarde restaurée.');
                    } catch {
                      toast('Restauration impossible.');
                    }
                  }}
                >
                  Confirmer
                </button>
                <button class="btn quiet small" onClick={() => setRestore(null)}>
                  Annuler
                </button>
              </div>
            )}
          </div>
        </details>
      </div>

      <div class="card">
        <details>
          <summary>Profil</summary>
          <div class="card" style="border:0;padding:0">
            <label>
              Prénom
              <input type="text" maxLength={24} value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
            </label>
            <label>
              Domaine et niveau
              <input type="text" maxLength={80} value={level} onInput={(e) => setLevel((e.target as HTMLInputElement).value)} />
            </label>
            <button class="btn block" onClick={() => (saveProfile(p.id, name, level), toast('Profil enregistré.'))}>
              Enregistrer
            </button>
          </div>
        </details>
      </div>
      <div class="row" style="justify-content:center">
        <button class="btn quiet small" onClick={() => void refreshApp()}>
          Mettre à jour l’appli
        </button>
      </div>
      <p class="muted small" style="text-align:center">
        Piano · suivi, version 3.0, du {__BUILD__}
      </p>
    </div>
  );
}
