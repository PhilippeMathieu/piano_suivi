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
