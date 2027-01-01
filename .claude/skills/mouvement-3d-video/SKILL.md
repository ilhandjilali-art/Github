---
name: mouvement-3d-video
description: "Use when the user shares a video, screen recording or GIF and wants the same 3D movement, product spin, camera move or scroll animation recreated, especially on a Shopify store (« fais-moi un mouvement 3D comme celui-ci », « refais cette animation », « copie cet effet 3D »), or wants a 3D motion in a video measured or described precisely."
---

# Recréer un mouvement 3D vu en vidéo

Principe : **mesurer, recréer, comparer**. Ne jamais recréer de mémoire après un coup d'œil, et ne pas annoncer « c'est pareil » sans avoir regardé la comparaison côte à côte.

On reprend le *mouvement* (trajectoire, rythme, cadrage), appliqué au produit de l'utilisateur. Ne pas reprendre le modèle 3D, les images, le logo ou la musique de la vidéo d'origine.

`SK` = le dossier de ce skill ; `T` = un dossier de travail temporaire.

## 1. Mesurer

```bash
python3 $SK/scripts/mouvement.py analyser video.mp4 $T/ref --debut 2 --fin 5 --ips 10
```

Sans connaître le passage : d'abord toute la vidéo à `--ips 1`, puis cibler. Mouvement rapide : `--ips 15` à `30`.
Lire **toutes** les planches avec Read, puis remplir cette fiche :

| À relever | Comment le lire |
|---|---|
| Étapes | Instants où la vitesse, le sens ou l'axe change : autant d'entrées dans `etapes` |
| Rotation Y (toupie) | Face → tranche = 90°, dos = 180°. Sens : Y positif, l'avant part vers la droite |
| Rotation Z (penché) | Colonne `angle` : 90 → 65 = environ `-25` |
| Rotation X (bascule) | On voit le dessus (X positif) ou le dessous |
| Position, taille | Colonnes `cx cy larg haut`, en fraction de l'image |
| Objet ou caméra ? | Si le décor, l'ombre ou les reflets bougent aussi, c'est la caméra (`cam`) |
| Courbe | Écarts égaux = `lineaire` ; rapide puis lent = `sortie` ; lent puis rapide = `entree` ; lent aux deux bouts = `doux` ; dépasse puis revient = `rebond` |
| Déclenchement | Boucle, une fois, défilement (la page bouge aussi) ou survol (curseur visible) |

« NON FIABLE » : ignorer les colonnes de silhouette, lire les planches. `energie` monte à chaque mouvement ou coupure. S'il y a une coupure, traiter chaque plan séparément.

Conversions (caméra à la distance `D` = `cam[2]`, angle 35°) : hauteur visible `H = 0.63 × D` ; `pos.x = (cx − 0.5) × H × largeur/hauteur` ; `pos.y = (0.5 − cy) × H`. À `ech: 1`, la plus grande dimension de l'objet vaut 2.
Perspective marquée (bords très fuyants) = `D` petit, 3 à 4 ; presque plate = `D` 7 et plus.

Si la vidéo explique comment faire (tuto), écouter aussi le son : `python3 $SK/scripts/transcrire.py video.mp4 fr`.

## 2. Recréer

`conf.json` :

```json
{ "image": "produit.png", "forme": "plaque", "etapes": [
  { "t": 0,   "pos": [-0.5, 0, 0], "ech": 0.44, "cam": [0, 0, 6] },
  { "t": 0.9, "rot": [0, 270, 0], "pos": [0, -0.2, 0], "ech": 1, "courbe": "lineaire" },
  { "t": 2.2, "rot": [0, 360, -25], "pos": [0, 0, 0], "ech": 0.8, "courbe": "rebond" } ] }
```

Angles en degrés, cumulés (un tour = 360, deux = 720). Une valeur absente reprend l'étape précédente. `courbe` décrit l'arrivée à cette étape. Pour une boucle sans saut, la dernière étape doit avoir le même aspect que la première.

Objet, du plus fidèle au moins fidèle :
1. `"modele": "x.glb"` : vrai modèle 3D. Le demander, c'est le seul rendu réellement en volume.
2. `"forme": "boite"` + `"dimensions": [l, h, p]` (l'image est posée sur les 6 faces), ou `"cylindre"` (étiquette opaque enroulée).
3. `"image"` seule : photo détourée sur une plaque plate. **Prévenir l'utilisateur** : de profil elle disparaît. Rester sous ±40° sauf accord.

Avant d'intégrer, filmer un essai et comparer :

```bash
node $SK/scripts/filmer.cjs conf.json $SK/assets/mouvement-3d.js $T/copie.mp4 480 480 '#f4f1ec'
python3 $SK/scripts/mouvement.py comparer video.mp4 $T/copie.mp4 $T/cmp --debut 2 --fin 5
```

Donner à `filmer.cjs` les proportions de la vidéo d'origine. Lire les planches, corriger `etapes`, recommencer. Arrêter quand la pose correspond sur chaque image et que les écarts `cx`/`cy` restent sous 0,03. `larg`/`haut` diffèrent normalement si le produit n'a pas la même forme. Sur une vidéo réelle, annoncer ce qui reste approximatif.

## 3. Mettre sur Shopify

1. Copier `assets/mouvement-3d.js` dans les `assets/` du thème et `assets/mouvement-3d.liquid` dans `sections/`.
2. Remplacer `etapes` dans le fichier `.liquid`. Ajouter `dimensions` ou `couleur` si besoin. Le produit, la forme, le déclenchement, le fond et la hauteur se règlent ensuite dans l'éditeur de thème.
3. Travailler sur une **copie non publiée** du thème. Charger les skills Shopify disponibles pour l'envoi. Montrer l'aperçu et obtenir l'accord avant de publier.
4. Vérifier l'aperçu sur mobile et ordinateur.

Modèle 3D : l'ajouter aux médias du produit, la section le trouve seule. Viser moins de 5 Mo.
Déjà géré : chargement seulement à l'approche de la section (environ 160 Ko compressés), pause hors écran, mouvement réduit, image de secours si la 3D échoue. Sur téléphone, éviter `survol`.

Après modification de `mouvement-3d.src.js` : `npm i three esbuild`, puis `npx esbuild mouvement-3d.src.js --bundle --minify --format=esm --outfile=mouvement-3d.js`.

## Quand ce lecteur ne suffit pas

Il anime un objet rigide et une caméra. Pour un objet qui se déforme, des pièces qui se séparent, un liquide, des particules ou du tissu : utiliser les skills `threejs-*`, ou proposer une vidéo en boucle dans la page (plus fidèle et plus léger pour un rendu très réaliste). Le dire avant de commencer.
