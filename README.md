# Piano · suivi de la semaine (V1.1)

Appli web installable (une page, sans compte, sans serveur) pour suivre les exercices de piano d'un cours à l'autre.

## Mettre en ligne (GitHub Pages)
1. Pousser ce dossier dans un dépôt GitHub.
2. Réglages du dépôt > Pages > « Deploy from a branch » > `main` / racine.
3. Ouvrir l'adresse sur iPad ou iPhone (Safari) > Partager > « Sur l'écran d'accueil ». Installée ainsi, l'appli garde ses données et marche hors ligne.

## Cycle de la semaine
cours -> récap -> semaine (6 jours, 15 à 20 min) -> séances notées -> bilan -> cours suivant.
- Onglet Cours : copier la demande pour Claude (avec le récap), puis coller le JSON reçu.
- Chaque semaine est aussi un fichier `semaines/AAAA-MM-JJ.json` ; l'ajouter à `semaines/index.json` permet de l'importer depuis le dépôt (onglet Cours ou écran vide).
- Bilan > « Télécharger la semaine (.json) » exporte la semaine avec ses séances.

## Données
- Sur l'appareil : `localStorage` (semaines, séances, profils) et IndexedDB (photos et PDF).
- Onglet Cours > Sauvegarde : fichier JSON des données (sans les fichiers de partitions). À faire chaque semaine.

## Fichiers
`index.html` (tout le code) · `manifest.webmanifest`, `icon*.{png,svg}`, `sw.js` (installation et hors ligne) · `semaines/`.
Changer de version : modifier `VERSION` dans `index.html` et `C` dans `sw.js`.

## Prévu
V2 : bandes-son Aebersold (importées sur l'appareil). V3 : courbes de tempo sur plusieurs semaines.
