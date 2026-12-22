// Pages de partition que l'utilisateur a fournies : lues dans son dépôt privé, puis gardées sur l'appareil.
import { useEffect, useState } from 'preact/hooks';
import { dataPath, getBlob } from '../core/github';
import { audioPut, audioUrl } from '../core/storage';
import { get } from '../core/state';

async function pageUrl(pid: string, path: string): Promise<string> {
  const id = 'pg:' + pid + ':' + path;
  const cached = await audioUrl(id);
  if (cached) return cached;
  const c = get().cfg;
  if (!c?.token) throw new Error('Saisis le jeton dans Cours → Connexion pour afficher la partition.');
  const blob = await getBlob(c, dataPath(pid, path));
  await audioPut(id, new Blob([blob], { type: path.endsWith('.png') ? 'image/png' : 'image/jpeg' }));
  const u = await audioUrl(id);
  if (!u) throw new Error('Partition illisible.');
  return u;
}

function Page({ pid, path }: { pid: string; path: string }) {
  const [src, setSrc] = useState('');
  const [err, setErr] = useState('');
  const [big, setBig] = useState(false);
  useEffect(() => {
    let off = false;
    setSrc('');
    setErr('');
    pageUrl(pid, path).then(
      (u) => !off && setSrc(u),
      (e: unknown) => !off && setErr(e instanceof Error ? e.message : 'Partition indisponible.')
    );
    return () => {
      off = true;
    };
  }, [pid, path]);
  if (err) return <p class="muted small">{err}</p>;
  if (!src) return <p class="muted small">Chargement de la partition…</p>;
  return (
    <>
      <div class="partimg">
        <img src={src} alt="Partition de l’étape" style={{ width: big ? '220%' : '100%' }} />
      </div>
      <div class="pills" style="justify-content:center">
        <button class="pill" aria-pressed={big} onClick={() => setBig(!big)}>
          Agrandir
        </button>
      </div>
    </>
  );
}

export function Pages({ pid, paths }: { pid: string; paths: string[] }) {
  return (
    <>
      {paths.map((p) => (
        <Page key={p} pid={pid} path={p} />
      ))}
    </>
  );
}
