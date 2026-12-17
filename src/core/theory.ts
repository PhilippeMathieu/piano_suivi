// Petite théorie pour la grille : lire un accord, donner ses notes, proposer 2-5, triton, changement de qualité.
const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAT = [0, 2, 4, 5, 7, 9, 11];

export type Note = { l: number; pc: number };
export type Kind = 'dom' | 'maj' | 'min' | 'hdim' | 'dim';
export type Chord = { root: Note; kind: Kind; sym: string };

const mod = (n: number, m: number): number => ((n % m) + m) % m;

export function noteName(n: Note): string {
  const acc = mod(n.pc - NAT[mod(n.l, 7)] + 6, 12) - 6;
  if (Math.abs(acc) > 2) return '?';
  return LET[mod(n.l, 7)] + (acc < 0 ? '♭'.repeat(-acc) : '♯'.repeat(acc));
}

const up = (n: Note, letters: number, semis: number): Note => ({ l: mod(n.l + letters, 7), pc: mod(n.pc + semis, 12) });

/** Lit « F7 », « B♭7 », « Gm7 », « Dm7♭5 », « Cmaj7 »… Renvoie null si l'accord n'est pas reconnu. */
export function parseChord(s: string): Chord | null {
  const m = /^([A-G])([♭♯b#]?)(.*)$/.exec(s.trim());
  if (!m) return null;
  const l = LET.indexOf(m[1]);
  const acc = m[2] === '♭' || m[2] === 'b' ? -1 : m[2] ? 1 : 0;
  const rest = m[3];
  const root: Note = { l, pc: mod(NAT[l] + acc, 12) };
  let kind: Kind;
  if (/^(m7♭5|m7b5|ø)/.test(rest)) kind = 'hdim';
  else if (/^(dim|°)/.test(rest)) kind = 'dim';
  else if (/^(maj|Δ|M7)/.test(rest)) kind = 'maj';
  else if (/^m/.test(rest)) kind = 'min';
  else if (/^(7|9|11|13)/.test(rest)) kind = 'dom';
  else if (rest === '' || /^6/.test(rest)) kind = 'maj';
  else return null;
  return { root, kind, sym: rest };
}

const QUAL: Record<Kind, string> = { dom: '7', maj: 'maj7', min: 'm7', hdim: 'm7♭5', dim: 'dim7' };
export const QUALITIES: { kind: Kind; label: string }[] = [
  { kind: 'dom', label: '7' },
  { kind: 'maj', label: 'maj7' },
  { kind: 'min', label: 'm7' },
  { kind: 'hdim', label: 'm7♭5' }
];

export const nameOf = (c: Chord): string => noteName(c.root) + (c.sym && c.kind !== 'maj' ? c.sym : c.sym || QUAL[c.kind]);
const make = (root: Note, kind: Kind): Chord => ({ root, kind, sym: QUAL[kind] });

export type Tones = { root: string; third: string; fifth: string; seventh: string };
export function tones(c: Chord): Tones {
  const minorThird = c.kind === 'min' || c.kind === 'hdim' || c.kind === 'dim';
  const flatFifth = c.kind === 'hdim' || c.kind === 'dim';
  const sev = c.kind === 'maj' ? 11 : c.kind === 'dim' ? 9 : 10;
  return {
    root: noteName(c.root),
    third: noteName(up(c.root, 2, minorThird ? 3 : 4)),
    fifth: noteName(up(c.root, 4, flatFifth ? 6 : 7)),
    seventh: noteName(up(c.root, 6, sev))
  };
}

export const chordsOf = (bar: string): Chord[] => bar.split(/\s+/).map(parseChord).filter((c): c is Chord => !!c);

/** Le 2-5 qui arrive sur un accord : Em7 A7 pour arriver sur D7. */
export function twoFive(target: Chord): string {
  const minor = target.kind === 'min' || target.kind === 'hdim';
  const ii = make(up(target.root, 1, 2), minor ? 'hdim' : 'min');
  const v = make(up(target.root, 4, 7), 'dom');
  return nameOf(ii) + ' ' + nameOf(v);
}

/** Substitution tritonique d'un accord de dominante : G7 devient D♭7. */
export function tritone(c: Chord): Chord {
  const r = up(c.root, 4, 6);
  const n = noteName(r);
  // C♭, F♭, E♯, B♯ : on écrit plutôt B, E, F, C
  const fix: Record<string, number> = { 'C♭': 6, 'F♭': 2, 'E♯': 3, 'B♯': 0 };
  return make(n in fix ? { l: fix[n], pc: r.pc } : r, 'dom');
}

export const withKind = (c: Chord, kind: Kind): Chord => make(c.root, kind);
