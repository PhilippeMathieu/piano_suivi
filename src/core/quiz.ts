// Jeux de lecture : trouver la tonalité et les degrés d'une grille, ou l'inverse (les accords à partir des degrés).
import { noteName, type Note } from './theory';
import { uid } from './progress';

export type Qual = 'maj7' | 'm7' | '7' | 'm7♭5';
export type Mode = 'maj' | 'min';
export type Deg = { d: string; q: Qual };
export type Prog = { name: string; mode: Mode; degs: Deg[] };
export type QChord = { deg: string; qual: Qual; shown: string; pc: number; name: string };
export type Game = { name: string; mode: Mode; tonic: Note; chords: QChord[] };
export type Result = { id: string; ts: number; kind: 'degres' | 'accords'; level: string; good: number; total: number; sec: number; title: string };

const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAT = [0, 2, 4, 5, 7, 9, 11];
const mod = (n: number, m: number): number => ((n % m) + m) % m;

/** Degrés comptés par rapport à la gamme majeure de la tonique (« ♭3 » en mineur). */
export const DEGREES = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'];
const DEG: Record<string, [number, number]> = { '1': [0, 0], '♭2': [1, 1], '2': [1, 2], '♭3': [2, 3], '3': [2, 4], '4': [3, 5], '♯4': [3, 6], '5': [4, 7], '♭6': [5, 8], '6': [5, 9], '♭7': [6, 10], '7': [6, 11] };
export const QUALS: Qual[] = ['maj7', 'm7', '7', 'm7♭5'];

const P = (name: string, mode: Mode, text: string): Prog => ({
  name,
  mode,
  degs: text.split(' ').map((t) => {
    const [d, q] = t.split(':');
    return { d, q: q as Qual };
  })
});

export const PROGS: Prog[] = [
  P('2-5-1', 'maj', '2:m7 5:7 1:maj7'),
  P('1-6-2-5', 'maj', '1:maj7 6:m7 2:m7 5:7'),
  P('1-6-4-5', 'maj', '1:maj7 6:m7 4:maj7 5:7'),
  P('3-6-2-5-1', 'maj', '3:m7 6:7 2:m7 5:7 1:maj7'),
  P('2-♭2-1 (triton)', 'maj', '2:m7 ♭2:7 1:maj7'),
  P('Retour par la porte de derrière', 'maj', '4:m7 ♭7:7 1:maj7 1:maj7'),
  P('Début type « A train »', 'maj', '1:maj7 2:7 2:m7 5:7 1:maj7'),
  P('Huit mesures', 'maj', '4:maj7 4:m7 3:m7 6:7 2:m7 5:7 1:maj7 1:maj7'),
  P('Anatole sur 8', 'maj', '1:maj7 6:7 2:m7 5:7 3:m7 6:7 2:m7 5:7'),
  P('Blues de 12 mesures', 'maj', '1:7 4:7 1:7 1:7 4:7 4:7 1:7 6:7 2:m7 5:7 1:7 1:7'),
  P('Grille de 12 accords', 'maj', '1:maj7 6:m7 2:m7 5:7 3:m7 6:m7 2:m7 5:7 4:maj7 3:m7 5:7 1:maj7'),
  P('2-5-1 mineur', 'min', '2:m7♭5 5:7 1:m7'),
  P('Mineur en quatre', 'min', '1:m7 ♭6:maj7 2:m7♭5 5:7'),
  P('Descente mineure', 'min', '1:m7 ♭7:7 ♭6:maj7 5:7'),
  P('Cycle en mineur', 'min', '1:m7 4:m7 ♭7:7 ♭3:maj7 ♭6:maj7 2:m7♭5 5:7 1:m7'),
  P('Blues mineur de 12 mesures', 'min', '1:m7 4:m7 1:m7 1:m7 4:m7 4:m7 1:m7 1:m7 ♭6:7 5:7 1:m7 5:7')
];

const DIATONIC: Record<Mode, string[]> = {
  maj: ['1:maj7', '2:m7', '3:m7', '4:maj7', '5:7', '6:m7', '7:m7♭5'],
  min: ['1:m7', '2:m7♭5', '♭3:maj7', '4:m7', '5:7', '♭6:maj7', '♭7:7']
};
export const isDiatonic = (p: Prog): boolean => p.degs.every((x) => DIATONIC[p.mode].includes(x.d + ':' + x.q));

export const TONICS: Record<Mode, string[]> = {
  maj: ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'],
  min: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']
};
export const toNote = (name: string): Note => {
  const l = LET.indexOf(name[0]);
  return { l, pc: mod(NAT[l] + (name[1] === '♭' ? -1 : name[1] === '♯' ? 1 : 0), 12) };
};

/** Note d'un degré, avec une orthographe lisible (pas de double altération). */
export function degreeNote(tonic: Note, d: string): { pc: number; name: string } {
  const [letters, semis] = DEG[d];
  const n: Note = { l: mod(tonic.l + letters, 7), pc: mod(tonic.pc + semis, 12) };
  const name = noteName(n);
  if (name.length < 3 && name !== '?') return { pc: n.pc, name };
  const i = TONICS.maj.findIndex((t) => toNote(t).pc === n.pc);
  return { pc: n.pc, name: TONICS.maj[i] };
}

const EXT: Record<Qual, string[]> = { maj7: ['maj7', 'maj9'], m7: ['m7', 'm9'], '7': ['7', '9', '13'], 'm7♭5': ['m7♭5'] };

export function makeGame(o: { mode: Mode | 'both'; ext: boolean; diatonic?: boolean; rand?: () => number; avoid?: string }): Game {
  const rand = o.rand ?? Math.random;
  const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)];
  let pool = PROGS.filter((p) => (o.mode === 'both' || p.mode === o.mode) && (!o.diatonic || isDiatonic(p)));
  if (pool.length > 1) pool = pool.filter((p) => p.name !== o.avoid);
  const prog = pick(pool);
  const tonicName = pick(TONICS[prog.mode]);
  const tonic = toNote(tonicName);
  const chords = prog.degs.map((x): QChord => {
    const n = degreeNote(tonic, x.d);
    let shown: string = x.q;
    if (o.ext) shown = prog.mode === 'min' && x.d === '5' && x.q === '7' ? pick(['7', '7♭9']) : pick(EXT[x.q]);
    return { deg: x.d, qual: x.q, shown, pc: n.pc, name: n.name };
  });
  return { name: prog.name, mode: prog.mode, tonic, chords };
}

export const keyLabel = (g: Game): string => noteName(g.tonic) + (g.mode === 'maj' ? ' majeur' : ' mineur');

export const newResult = (r: Omit<Result, 'id' | 'ts'>): Result => ({ ...r, id: 'qz' + uid(), ts: Date.now() });

export function mergeResults(a: Result[], b: Result[]): Result[] {
  const seen = new Set<string>();
  return [...a, ...b]
    .filter((x) => !seen.has(x.id) && !!seen.add(x.id))
    .sort((x, y) => y.ts - x.ts)
    .slice(0, 200);
}
