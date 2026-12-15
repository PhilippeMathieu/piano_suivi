import { describe, expect, it } from 'vitest';
import { CHUNK, b64OfText, dataPath, partName, safeName } from './github';

describe('github', () => {
  it('nettoie les noms de fichiers', () => {
    expect(safeName('Cours du 8 décembre (final).m4a')).toBe('Cours_du_8_decembre_final_.m4a');
    expect(safeName('///')).toBe('_');
    expect(safeName('é'.repeat(200)).length).toBeLessThanOrEqual(80);
  });
  it('construit les chemins du dépôt de données', () => {
    expect(dataPath('p1', 'inbox', '2026-12-08_x')).toBe('profiles/p1/inbox/2026-12-08_x');
  });
  it('nomme les morceaux d’un gros fichier dans l’ordre', () => {
    expect(partName('1_cours.mp4', 0)).toBe('1_cours.mp4.part001');
    expect(partName('1_cours.mp4', 11)).toBe('1_cours.mp4.part012');
    expect(CHUNK).toBe(6291456);
  });
  it('encode le texte accentué en base64 lisible', () => {
    const b = b64OfText('Si♭ é');
    expect(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)))).toBe('Si♭ é');
  });
});
