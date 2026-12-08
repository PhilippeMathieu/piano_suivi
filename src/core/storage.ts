// Données légères : localStorage. Enregistrements audio : IndexedDB.
const P = 'ps2:';

export function lsGet<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(P + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function lsSet(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(P + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function lsDel(key: string): void {
  try {
    localStorage.removeItem(P + key);
  } catch {
    /* rien à faire */
  }
}

let dbp: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('pianosuivi2', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('audio');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  return dbp;
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open();
  return new Promise((res, rej) => {
    const t = d.transaction('audio', mode);
    const q = fn(t.objectStore('audio'));
    t.oncomplete = () => res(q.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}

export const audioPut = (id: string, blob: Blob): Promise<IDBValidKey> => tx('readwrite', (s) => s.put(blob, id));
export const audioGet = (id: string): Promise<Blob | undefined> => tx('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>);
export const audioDel = (id: string): Promise<undefined> => tx('readwrite', (s) => s.delete(id) as IDBRequest<undefined>);

const urls = new Map<string, string>();
export async function audioUrl(id: string): Promise<string | null> {
  const c = urls.get(id);
  if (c) return c;
  try {
    const b = await audioGet(id);
    if (!b) return null;
    const u = URL.createObjectURL(b);
    urls.set(id, u);
    return u;
  } catch {
    return null;
  }
}
export function audioForget(id: string): void {
  const u = urls.get(id);
  if (u) URL.revokeObjectURL(u);
  urls.delete(id);
}
