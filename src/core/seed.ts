import type { Week } from './types';

/** Semaine d'exemple embarquée (cours du 8 décembre), pour démarrer sans connexion. */
export const SEED_WEEK: Week = {
  id: '2026-12-08',
  rev: 1,
  date: '2026-12-08',
  title: 'Blues en fa : walking bass',
  bpmDefault: 100,
  recap:
    "Devoir du 8 décembre : plusieurs exercices, beaucoup de walking bass. Main gauche en fa, si♭ et do (fondamentale, tierce, quinte). Exo 1 : walking bass sur la grille de blues classique. Exo 2 : 5 notes pour aller à l'accord suivant : fondamentale, tierce majeure du dessous, puis chromatique. Pour complexifier : 6 notes par temps (2 triolets) à la main droite sur Gm7 et C7.",
  doubts: [
    "Motif exact de l'exo 1 à la main gauche (ici : fondamentale – tierce – quinte – tierce) : à confirmer avec le prof.",
    'Variante « départ sur Mi, arrivée sur Fa » : les notes intermédiaires ne sont pas précisées.',
    'Triolets : mesures 9, 10 et 12 retenues (Gm7 et C7) : à confirmer.'
  ],
  grid: {
    name: 'Blues en fa',
    bars: ['F7', 'B♭7', 'F7', 'F7', 'B♭7', 'B♭7', 'F7', 'D7', 'Gm7', 'C7', 'F7 D7', 'Gm7 C7'],
    degs: ['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'VI7', 'IIm7', 'V7', 'I7 VI7', 'IIm7 V7']
  },
  exercises: [
    {
      id: 'e1',
      title: 'Walking bass, main gauche',
      tag: 'Main gauche',
      intro: ['Suivre la grille de blues en fa sans t’arrêter : le temps passe avant les notes justes.'],
      grid: true,
      steps: [
        { id: 'e1-1', label: 'Fondamentale, tierce, quinte', text: ['Sur chaque accord : fondamentale – tierce – quinte – tierce.', 'F7 : Fa La Do La · B♭7 : Si♭ Ré Fa Ré · C7 : Do Mi Sol Mi'], bpm: 60, target: 100 },
        { id: 'e1-2', label: 'Un chorus complet', text: ['Les 12 mesures sans t’arrêter, même avec des fautes.'], bpm: 60, target: 100 },
        { id: 'e1-3', label: 'Deux chorus enchaînés', text: ['Deux fois la grille de suite.'], bpm: 80, target: 100 }
      ]
    },
    {
      id: 'e2',
      title: 'Chemins chromatiques',
      tag: 'Main gauche',
      intro: ['5 notes pour aller à l’accord suivant : fondamentale, tierce (la grave pour Fa), puis montée chromatique.'],
      grid: true,
      steps: [
        { id: 'e2-1', label: 'Chemin vers Do', text: ['Fa – La – Si♭ – Si – Do'], bpm: 60, target: 100 },
        { id: 'e2-2', label: 'Chemin vers Si♭', text: ['Fa – Sol – La♭ – La – Si♭'], bpm: 60, target: 100 },
        { id: 'e2-3', label: 'Sur tous les changements de la grille', text: ['Utiliser les deux chemins à chaque changement d’accord.'], bpm: 70, target: 100 },
        { id: 'e2-4', label: 'Variante : départ sur Mi', text: ['5 notes depuis le Mi, arrivée sur Fa, puis on reboucle.'], bpm: 60, target: 100 }
      ]
    },
    {
      id: 'e3',
      title: 'Main droite : fondamentale et deux notes',
      tag: 'Main droite',
      intro: ['Main droite seule d’abord, puis avec la main gauche.'],
      grid: true,
      steps: [
        { id: 'e3-1', label: 'Sur F7', text: ['Fa – (Si♭ Ré) – Fa – (La Do) – Fa'], bpm: 60, target: 100 },
        { id: 'e3-2', label: 'Sur C7 et B♭7', text: ['C7 : Do – (Fa La) – Do – (Mi Sol) – Do', 'B♭7 : Si♭ – (Mi♭ Sol) – Si♭ – (Ré Fa) – Si♭'], bpm: 60, target: 100 },
        { id: 'e3-3', label: 'Sur toute la grille', text: ['Enchaîner les accords de la grille.'], bpm: 60, target: 100 },
        { id: 'e3-4', label: 'Deux mains ensemble', text: ['Main gauche (exo 1) et main droite en même temps.'], bpm: 60, target: 100 }
      ]
    },
    {
      id: 'e4',
      title: 'Complexifier : 6 notes par temps',
      tag: 'Main droite',
      intro: ['2 triolets par temps à la main droite, sur Gm7 et C7. À 100 bpm : 10 notes par seconde, commencer vers 50.'],
      grid: true,
      steps: [
        { id: 'e4-1', label: 'Un seul accord : Gm7', text: ['6 notes par temps sur Gm7.'], bpm: 50, target: 80 },
        { id: 'e4-2', label: 'Gm7 puis C7', text: ['Mesures 9, 10 et 12.'], bpm: 50, target: 80 },
        { id: 'e4-3', label: 'Dans la grille', text: ['Intégrer les triolets au chorus complet.'], bpm: 50, target: 80 }
      ]
    }
  ]
};
