# Interface de la boutique Attache

Page privée pour voir toute la boutique, toucher un texte, une photo, un prix ou une couleur, puis publier sur Shopify.

- `src/` : l'interface. `etat.js` garde le brouillon, `shopify.js` lit et publie, `pont.js` vit dans les pages de la boutique.
- `construit-atelier.js` : fabrique `site/` (interface + pages du vrai thème). À lancer avec `liquidjs` installé, après `construit.js`.
- `copie.sh` : remet seulement `src/` dans `site/`.
- `test/` : essais avec Playwright. `node test/serveur.js`, puis `node test/t5.js`.

Dans `src/panneaux.js`, remplacer `TA-BOUTIQUE` par l'adresse de la boutique avant la mise en ligne.
Les photos de `site/photos/` ne sont pas ici : elles restent dans la page en ligne, qui garde les fichiers non renvoyés.

## Ce que la page enregistre

| Document | Contenu |
|---|---|
| `boutique/brouillon` | `{ modifs: [{ c, v }], maj }`, seulement ce qui n'est pas encore en ligne |
| `boutique/publie` | `{ contenu, produits, infos: { fermee, commandes, theme, quand }, maj }` |
| `boutique/photos` | `{ liste: [{ f, id, u }] }`, photos de la personne déjà posées sur Shopify |
| `historique/<id>` | `{ quand, cle, quoi, avant, apres, page, par }` |
| `demandes/<id>` | `{ quand, type: 'texte' ou 'publication', texte, page, etat: 'à faire' ou 'fait', reponse }` |
| `chat/fil` | `{ messages: [{ de, t, quand, fait }] }` |
| `prive/couts` | `{ produits: { <id>: { cout, lien } }, duo }` |

Clés d'une modification : `c:<champ>` (texte ou photo, `null` = origine), `s:<bloc>` (caché), `k:<couleur>`, `p:<id>:<titre, prix, promesse, description, points, matiere, visible>`.
Une photo envoyée par la personne vaut `blob:<id>` tant qu'elle n'est pas sur Shopify.

Sur Shopify, tout est dans le champ `attache.contenu` de la boutique et `attache.fiche` de chaque produit.

## Passage automatique

À chaque passage, dans cet ordre, en relisant toujours avant d'écrire (`compareDigest` sur Shopify, `ifVersion` dans la base de la page).

1. Photos : chaque modification `c:<champ>` = `blob:<id>` de `boutique/brouillon`. Lire la photo avec `read_asset`, l'envoyer dans les fichiers Shopify, puis :
   - `attache.contenu[<champ>]` = son adresse `cdn.shopify.com` ;
   - ajouter `{ f: <nom du fichier>, id, u: <adresse> }` à `boutique/photos.liste` ;
   - même valeur dans `boutique/publie.contenu`, avec `maj` à jour ;
   - retirer cette modification de `boutique/brouillon`.
2. Demandes avec `etat: 'à faire'`, de la plus ancienne à la plus récente :
   - `type: 'publication'` : envoyer `boutique/brouillon` à Shopify comme le fait `src/shopify.js`, mettre à jour `boutique/publie`, retirer du brouillon ce qui est passé ;
   - `type: 'texte'` : faire ce qui est demandé, de préférence par `attache.contenu` ou la fiche du bijou, pour que l'aperçu reste juste ;
   - puis `etat: 'fait'` et `reponse` en une phrase simple.
3. Après un changement du thème lui-même : relancer `construit.js` et `construit-atelier.js`, puis renvoyer seulement les fichiers changés de `site/`.
