# Format d'une semaine (JSON)

Écrit par Claude après un cours, dans `piano_suivi_data/profiles/<profil>/semaines/AAAA-MM-JJ.json`. L'appli ne le modifie jamais ; ta progression est stockée à part, donc une semaine peut être révisée (`rev` plus grand) sans rien perdre.

```json
{
  "id": "2026-12-08", "rev": 1, "date": "2026-12-08",
  "title": "Blues en fa : walking bass",
  "bpmDefault": 100,
  "recap": "Résumé du cours en quelques phrases.",
  "doubts": ["Points à confirmer avec le prof"],
  "grid": { "name": "Blues en fa", "bars": ["F7", "B♭7", "..."], "degs": ["I7", "IV7", "..."] },
  "exercises": [
    { "id": "e1", "title": "…", "tag": "Main gauche", "intro": ["…"], "grid": true,
      "steps": [ { "id": "e1-1", "label": "…", "text": ["…"], "bpm": 60, "target": 100 } ] }
  ]
}
```
`steps[].rhythm` (facultatif) : rythme de la main droite présélectionné en séance, parmi `noires`, `deux-quatre`, `charleston`, `contretemps`, `et-1-3`, `anticipation` (8 positions par mesure : 1 et 2 et 3 et 4 et). Un identifiant inconnu est ignoré.

Règles : pas de tableau dans un tableau ; identifiants d'étapes uniques dans la semaine ; `bpm` = tempo de départ, `target` ≥ `bpm`. `grid` (facultatif) : la grille d'accords, une case par mesure ; `exercises[].grid: false` pour ne pas l'afficher.

## Champs facultatifs d'une étape (versions 3.0 et 3.1)
- `key` : tonalité d'écriture (« C », « F », « B♭ »). Affiche les 12 tonalités ; la grille de l'étape et la phrase sont transposées.
- `grid` : grille propre à l'étape `{ name, bars[], degs[] }` (au moins 3 mesures). Sinon : celle de la semaine, si l'exercice a `grid: true`.
- `voicing` : `guide`, `A` ou `B`. Active « Notes à jouer » avec cette forme (clavier, notes sous les accords).
- `phrase` : `{ clef: "treble"|"bass", bars: [{ chord: "Dm7", notes: "F4/e A4/e C5/e E5/e D5/q C5/q" }] }`. Notes : lettre, `♭` ou `♯`, octave (Do central = C4), `/` puis la durée (`w` ronde, `h` blanche, `q` noire, `e` croche) ; silence : `r/q`. Chaque mesure doit faire exactement 4 temps, sinon la phrase est ignorée. Au plus 16 mesures.
- `pages` : images de partition fournies par l'utilisateur, chemins relatifs au profil dans le dépôt **privé** (`partitions/<nom>/f01.png`). Ne jamais les mettre dans le dépôt public.
