# Piano · suivi

Appli web (PWA) pour suivre ses exercices de piano d'un cours à l'autre. Preact + TypeScript + Vite, comme `jazz_app`.

- **Semaine** : les exercices du dernier cours, découpés en étapes, validées à la main. Jauge de travail du jour (objectif 15 à 20 min).
- **Séance** : tempo, métronome, grille d'accords qui s'allume, chrono, enregistrement du jeu, ressenti.
- **Notes** : notes vocales (un seul bouton micro), classées après coup : astuce, difficulté, remarque, question.
- **Cours** : dépôt de l'enregistrement du dictaphone, envoi du travail à Claude, connexion, sauvegarde, profil.

## Données
- Sur l'appareil : `localStorage` (semaines, séances, notes) et IndexedDB (enregistrements).
- Dépôt privé `piano_suivi_data` (accès par un jeton GitHub limité à ce dépôt, collé dans l'appli) :
  `profiles/<profil>/inbox/` (cours déposés), `semaines/` (semaines préparées), `envois/` (travail envoyé).
  Le format d'une semaine est décrit dans `docs/format-semaine.md`.

## Développer
```
npm install
npm run dev      # serveur local
npm test         # tests (vitest)
npm run build    # vérifie les types puis construit dist/
```
Déploiement : GitHub Pages par GitHub Actions (`.github/workflows/deploy.yml`) ; Réglages > Pages > Source : « GitHub Actions ».
