// Rythmes de main droite : sur une mesure à 4 temps, 8 positions (1 et 2 et 3 et 4 et).
// Un même enchaînement d'accords se joue sur n'importe lequel : seule la place des accords change.
export type Rhythm = { id: string; label: string; slots: number[] };

export const RHYTHMS: Rhythm[] = [
  { id: 'noires', label: 'Noires', slots: [0, 2, 4, 6] },
  { id: 'deux-quatre', label: 'Temps 2 et 4', slots: [2, 6] },
  { id: 'charleston', label: 'Charleston', slots: [0, 3] },
  { id: 'contretemps', label: 'Contretemps', slots: [1, 3, 5, 7] },
  { id: 'et-1-3', label: '« Et » de 1 et de 3', slots: [1, 5] },
  { id: 'anticipation', label: 'Temps 1 + « et » du 4', slots: [0, 7] }
];

export const rhythmById = (id: string | undefined): Rhythm | null => RHYTHMS.find((r) => r.id === id) ?? null;
