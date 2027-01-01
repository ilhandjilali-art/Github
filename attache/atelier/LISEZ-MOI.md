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
