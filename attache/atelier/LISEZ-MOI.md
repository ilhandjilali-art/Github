# Interface de la boutique Attache

Page privée pour voir toute la boutique, toucher un texte, une photo, un prix ou une couleur, puis publier sur Shopify.

- `src/` : l'interface. `etat.js` garde le brouillon, `shopify.js` lit et publie, `commandes.js` montre les commandes, `pont.js` vit dans les pages de la boutique.
- `construit-atelier.js` : fabrique `site/` (interface + pages du vrai thème). À lancer avec `liquidjs` installé, après `construit.js`.
- `copie.sh` : remet seulement `src/` dans `site/`.
- `test/` : essais avec Playwright. `node test/serveur.js`, puis `node test/t5.js` (`t19.js` pour les commandes et le stock).
- `stock.py` : compare le stock du fournisseur avec celui de la boutique.

Dans `src/panneaux.js`, remplacer `TA-BOUTIQUE` par l'adresse de la boutique avant la mise en ligne.
Les photos de `site/photos/` ne sont pas ici : elles restent dans la page en ligne, qui garde les fichiers non renvoyés.

## Ce que la page enregistre

| Document | Contenu |
|---|---|
| `boutique/brouillon` | `{ modifs: [{ c, v }], maj }`, seulement ce qui n'est pas encore en ligne |
| `boutique/publie` | `{ contenu, produits, infos: { fermee, commandes, aFaire, forfait, stock, theme, quand }, maj }`. `stock` : `{ <id du bijou>: [[choix, quantité], …] }` |
| `boutique/photos` | `{ liste: [{ f, id, u }] }`, photos de la personne déjà posées sur Shopify |
| `historique/<id>` | `{ quand, cle, quoi, avant, apres, page, par }` |
| `demandes/<id>` | `{ quand, type: 'texte' ou 'publication', texte, page, etat: 'à faire' ou 'fait', reponse }` |
| `chat/fil` | `{ messages: [{ de, t, quand, fait }] }` |
| `prive/couts` | `{ taxe, duo, stock_le, produits: { <id>: { lien, port, article, cout, options: { <id du choix>: { nom, en, sku, article, inv, choix, lettre ou lettres } } } } }` |

Clés d'une modification : `c:<champ>` (texte ou photo, `null` = origine), `s:<bloc>` (caché), `k:<couleur>`, `p:<id>:<titre, prix, promesse, description, points, matiere, visible>`.
Une photo envoyée par la personne vaut `blob:<id>` tant qu'elle n'est pas sur Shopify.

Sur Shopify, tout est dans le champ `attache.contenu` de la boutique et `attache.fiche` de chaque produit.

## Commandes

L'écran lit les commandes dans Shopify à chaque ouverture. Rien n'est gardé dans la base de la page : ni nom, ni adresse, ni gravure.
« C'est commandé » pose l'étiquette `commande-fournisseur` sur la commande Shopify, et « Annuler » la retire.
Une commande passe de « Argent en route » à « À commander maintenant » quand le virement de Shopify a eu le temps d'arriver (4 à 6 jours ouvrés).

## Stock

La boutique montre « Disponible », puis le nombre exact à partir de 20 pièces (réglage `stock_bas` du thème), puis « Épuisé ».
Le nombre vient de Shopify, qui doit donc toujours être celui du fournisseur :

1. enregistrer la réponse de chaque annonce ;
2. lire dans Shopify la quantité de chaque choix, et les pièces payées mais pas encore commandées au fournisseur ;
3. `python3 -I stock.py couts.json shopify.txt annonce1.json …` ;
4. envoyer la liste avec `inventorySetQuantities` (motif `correction`, `changeFromQuantity` = la quantité lue) ;
5. une lettre ou une écriture presque épuisée va dans `sans` de la question, dans `attache.fiche` : `{ n: 'Lettre', t: 'lettre', sans: ['Q'] }` ;
6. mettre à jour `stock_le` dans `prive/couts` et `stock` dans `boutique/publie.infos`.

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
