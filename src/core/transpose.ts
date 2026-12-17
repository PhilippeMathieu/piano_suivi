// Tonalités, transposition d'une grille et d'une phrase écrite (notes + accords).
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const NAT: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const mod = (n: number, m: number): number => ((n % m) + m) % m;

/** Les 12 tonalités, en cycle de quartes. */
export const KEYS_CYCLE = ['C', 'F', 'B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'B', 'E', 'A', 'D', 'G'];

export function rootPc(name: string): number {
  const m = /^([A-G])([♭♯b#]?)/.exec(name.trim());
  if (!m) return 0;
  return mod(NAT[m[1]] + (m[2] === '♭' || m[2] === 'b' ? -1 : m[2] ? 1 : 0), 12);
}
export const useFlats = (tonicPc: number): boolean => [5, 10, 3, 8, 1, 6].includes(mod(tonicPc, 12));
export const pcName = (pc: number, flats: boolean): string => (flats ? FLAT : SHARP)[mod(pc, 12)];

/** Écart en demi-tons pour passer de la tonalité d'origine à la tonalité choisie (le plus court chemin). */
export const semisBetween = (from: string, to: string): number => {
  const d = mod(rootPc(to) - rootPc(from), 12);
  return d > 6 ? d - 12 : d;
};

export function transposeChord(tok: string, semis: number, flats: boolean): string {
  const m = /^([A-G][♭♯b#]?)(.*)$/.exec(tok.trim());
  if (!m) return tok;
  return pcName(rootPc(m[1]) + semis, flats) + m[2];
}
export const transposeBar = (bar: string, semis: number, flats: boolean): string => bar.split(/\s+/).map((t) => transposeChord(t, semis, flats)).join(' ');

// ---------- Phrases ----------
export type Dur = 'w' | 'h' | 'q' | 'e';
export type PNote = { midi: number | null; dur: Dur; name: string };
export type PBar = { chord: string; notes: PNote[] };
export type Phrase = { clef: 'treble' | 'bass'; bars: PBar[] };
export const BEATS: Record<Dur, number> = { w: 4, h: 2, q: 1, e: 0.5 };

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/** Lit une phrase : { clef, bars: [{ chord, notes: "D4/e F4/e A4/q r/q …" }] }. Renvoie null si elle est incorrecte (mesure ≠ 4 temps, note illisible). */
export function parsePhrase(raw: unknown): Phrase | null {
  const r = rec(raw);
  if (!Array.isArray(r.bars) || r.bars.length === 0 || r.bars.length > 16) return null;
  const bars: PBar[] = [];
  for (const b of r.bars) {
    const x = rec(b);
    if (typeof x.notes !== 'string') return null;
    const notes: PNote[] = [];
    let beats = 0;
    for (const tok of x.notes.trim().split(/\s+/)) {
      let m = /^([A-G])([♭♯b#]?)(-?\d)\/([whqe])$/.exec(tok);
      if (m) {
        const acc = m[2] === '♭' || m[2] === 'b' ? -1 : m[2] ? 1 : 0;
        const oct = Number(m[3]);
        notes.push({ midi: 12 * (oct + 1) + NAT[m[1]] + acc, dur: m[4] as Dur, name: m[1] + (acc < 0 ? '♭' : acc > 0 ? '♯' : '') + oct });
        beats += BEATS[m[4] as Dur];
        continue;
      }
      m = /^r\/([whqe])$/.exec(tok);
      if (!m) return null;
      notes.push({ midi: null, dur: m[1] as Dur, name: 'r' });
      beats += BEATS[m[1] as Dur];
    }
    if (beats !== 4) return null;
    bars.push({ chord: typeof x.chord === 'string' ? x.chord : '', notes });
  }
  return { clef: r.clef === 'bass' ? 'bass' : 'treble', bars };
}

/** Nom d'une note (« B♭4 ») à partir de son numéro MIDI, avec dièses ou bémols. */
export const midiName = (midi: number, flats: boolean): string => pcName(midi, flats) + (Math.floor(midi / 12) - 1);

export function transposePhrase(p: Phrase, semis: number, flats: boolean): Phrase {
  return {
    clef: p.clef,
    bars: p.bars.map((b) => ({
      chord: b.chord ? transposeBar(b.chord, semis, flats) : '',
      notes: b.notes.map((n) => (n.midi === null || semis === 0 ? n : { ...n, midi: n.midi + semis, name: midiName(n.midi + semis, flats) }))
    }))
  };
}
