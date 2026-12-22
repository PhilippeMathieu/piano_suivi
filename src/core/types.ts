export type Profile = { id: string; name: string; level: string };

/** Une étape d'un exercice : un tempo de départ, un tempo à atteindre, validée à la main. */
export type PhraseData = { clef?: string; bars: { chord?: string; notes: string }[] };
/**
 * `key` : tonalité d'écriture (« C ») ; elle autorise le changement de tonalité de la grille et de la phrase.
 * `grid` : grille propre à l'étape (sinon celle de la semaine). `voicing` : forme présélectionnée (guide, A ou B).
 */
export type Step = { id: string; label: string; text: string[]; bpm: number; target: number; rhythm?: string; key?: string; voicing?: 'guide' | 'A' | 'B'; grid?: Grid; phrase?: PhraseData; pages?: string[] };
export type Exercise = { id: string; title: string; tag: string; intro: string[]; steps: Step[]; grid: boolean };
export type Grid = { name: string; bars: string[]; degs: string[] };

/** Le contenu d'une semaine : écrit par Claude après le cours, jamais modifié par l'appli. */
export type Week = {
  id: string;
  rev: number;
  date: string;
  title: string;
  recap: string;
  doubts: string[];
  bpmDefault: number;
  grid: Grid | null;
  exercises: Exercise[];
};

/** Une séance de travail sur une étape. `rec` : identifiant de l'enregistrement du jeu (IndexedDB). */
export type Attempt = {
  id: string;
  ts: number;
  date: string;
  exId: string;
  stepId: string;
  min: number;
  bpm: number;
  mood: number;
  note: string;
  rec: string;
};

/** Ce qui est à toi : étapes validées, séances, questions. Séparé du contenu de la semaine. */
export type Progress = { done: Record<string, number>; attempts: Attempt[]; questions: string; undone?: Record<string, number>; qts?: number };

/** Réponse de Claude à un envoi : fichier .md du dépôt de données. */
export type Conseil = { name: string; text: string };

export type NoteKind = '' | 'astuce' | 'difficulte' | 'remarque' | 'question' | 'appli';
export type VoiceNote = {
  id: string;
  ts: number;
  weekId: string;
  exId: string;
  stepId: string;
  kind: NoteKind;
  text: string;
  audio: string;
  dur: number;
};

export type GhConfig = { token: string; owner: string; repo: string };
