// Accès au dépôt privé de données par l'API GitHub, avec un jeton limité à ce seul dépôt.
import type { GhConfig } from './types';

const API = 'https://api.github.com';

export class GhError extends Error {
  status: number;
  constructor(status: number, msg: string) {
    super(msg);
    this.status = status;
  }
}

export const safeName = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .slice(0, 80) || 'fichier';

export const dataPath = (pid: string, ...parts: string[]): string => ['profiles', pid, ...parts].join('/');

export function b64Of(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] ?? '');
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}

export const b64OfText = (t: string): string => {
  const bytes = new TextEncoder().encode(t);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

const url = (c: GhConfig, path: string): string => `${API}/repos/${c.owner}/${c.repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;

async function call(c: GhConfig, u: string, init: RequestInit = {}, accept = 'application/vnd.github+json'): Promise<Response> {
  try {
    return await fetch(u, {
      ...init,
      cache: 'no-store',
      headers: { Authorization: `Bearer ${c.token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers ?? {}) }
    });
  } catch {
    throw new GhError(0, 'Connexion interrompue : vérifie le réseau (wifi de préférence) et garde l’appli ouverte.');
  }
}

const explain = (s: number): string =>
  s === 401 ? 'Jeton refusé ou expiré.' : s === 403 ? 'Accès refusé (droits du jeton ?).' : s === 404 ? 'Introuvable (nom du dépôt ?).' : s === 413 ? 'Fichier trop gros pour un seul envoi.' : s === 422 ? 'Fichier refusé par GitHub.' : 'Erreur GitHub ' + s + '.';

export type DirItem = { name: string; type: string; path: string; size: number };

/** Fichier binaire (image), tel quel. */
export async function getBlob(c: GhConfig, path: string): Promise<Blob> {
  const r = await call(c, url(c, path), {}, 'application/vnd.github.raw+json');
  if (!r.ok) throw new GhError(r.status, explain(r.status));
  return r.blob();
}

/** Liste un dossier. Un dossier absent donne une liste vide. */
export async function listDir(c: GhConfig, path: string): Promise<DirItem[]> {
  const r = await call(c, url(c, path));
  if (r.status === 404) return [];
  if (!r.ok) throw new GhError(r.status, explain(r.status));
  const j = (await r.json()) as DirItem[];
  return Array.isArray(j) ? j : [];
}

export async function getText(c: GhConfig, path: string): Promise<string | null> {
  const r = await call(c, url(c, path), {}, 'application/vnd.github.raw+json');
  if (r.status === 404) return null;
  if (!r.ok) throw new GhError(r.status, explain(r.status));
  return r.text();
}

/** Envoie un fichier ; réessaie 3 fois si le réseau coupe ou si GitHub répond 5xx. */
export async function getFile(c: GhConfig, path: string): Promise<{ text: string; sha: string } | null> {
  const r = await call(c, url(c, path));
  if (r.status === 404) return null;
  if (!r.ok) throw new GhError(r.status, explain(r.status));
  const j = (await r.json()) as { content: string; sha: string };
  const bin = atob(j.content.replace(/\n/g, ''));
  const text = new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
  return { text, sha: j.sha };
}

export async function putFile(c: GhConfig, path: string, content64: string, message: string, sha?: string): Promise<void> {
  let last: GhError = new GhError(0, 'Échec.');
  for (let k = 0; k < 3; k++) {
    if (k) await new Promise((ok) => setTimeout(ok, 1500 * k));
    try {
      const r = await call(c, url(c, path), { method: 'PUT', body: JSON.stringify(sha ? { message, content: content64, sha } : { message, content: content64 }), headers: { 'Content-Type': 'application/json' } });
      if (r.ok) return;
      last = new GhError(r.status, explain(r.status));
      if (r.status < 500) throw last;
    } catch (e) {
      if (!(e instanceof GhError) || e.status !== 0) throw e;
      last = e;
    }
  }
  throw last;
}

/** Taille d'un morceau : un gros enregistrement est envoyé en plusieurs fichiers (la mémoire d'un iPhone n'aime pas 60 Mo d'un coup). */
export const CHUNK = 6 * 1024 * 1024;
export const partName = (name: string, j: number): string => `${name}.part${String(j + 1).padStart(3, '0')}`;

export async function ghTest(c: GhConfig): Promise<string> {
  const r = await call(c, `${API}/repos/${c.owner}/${c.repo}`);
  if (!r.ok) throw new GhError(r.status, explain(r.status));
  const j = (await r.json()) as { full_name: string; private: boolean; permissions?: { push?: boolean } };
  if (j.permissions && j.permissions.push === false) throw new GhError(403, 'Le jeton ne peut pas écrire dans ce dépôt.');
  return `${j.full_name} (${j.private ? 'privé' : 'public'})`;
}
