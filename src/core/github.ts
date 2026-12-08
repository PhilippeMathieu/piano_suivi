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
  const r = await fetch(u, {
    ...init,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${c.token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers ?? {}) }
  });
  return r;
}

const explain = (s: number): string =>
  s === 401 ? 'Jeton refusé ou expiré.' : s === 403 ? 'Accès refusé (droits du jeton ?).' : s === 404 ? 'Introuvable (nom du dépôt ?).' : s === 422 ? 'Fichier refusé par GitHub.' : 'Erreur GitHub ' + s + '.';

export type DirItem = { name: string; type: string; path: string; size: number };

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

export async function putFile(c: GhConfig, path: string, content64: string, message: string): Promise<void> {
  const r = await call(c, url(c, path), { method: 'PUT', body: JSON.stringify({ message, content: content64 }), headers: { 'Content-Type': 'application/json' } });
  if (!r.ok) throw new GhError(r.status, explain(r.status));
}

export async function ghTest(c: GhConfig): Promise<string> {
  const r = await call(c, `${API}/repos/${c.owner}/${c.repo}`);
  if (!r.ok) throw new GhError(r.status, explain(r.status));
  const j = (await r.json()) as { full_name: string; private: boolean; permissions?: { push?: boolean } };
  if (j.permissions && j.permissions.push === false) throw new GhError(403, 'Le jeton ne peut pas écrire dans ce dépôt.');
  return `${j.full_name} (${j.private ? 'privé' : 'public'})`;
}
