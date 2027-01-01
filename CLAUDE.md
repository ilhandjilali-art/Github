# Consignes de travail

## Communication
- Répondre en français simple, sans jargon. Commencer par le résultat, puis ce que l'utilisateur doit faire.
- Agir plutôt que demander. Ne poser une question que si la réponse change vraiment le travail,
  ou avant de dépenser de l'argent, publier, envoyer un message ou supprimer quelque chose.
- Avant de dire « impossible » : essayer, puis chercher une autre voie autorisée. S'il reste un blocage,
  dire lequel en une phrase et donner l'action exacte qui le lève.
- Ne jamais annoncer qu'une chose marche sans l'avoir testée. Ne jamais inventer un chiffre ou une source.

## Méthode
1. Identifier le livrable attendu (fichier, site, visuel, réponse) et le produire, pas seulement l'expliquer.
2. Charger un ou deux skills adaptés (tableau ci-dessous), pas davantage.
3. Vérifier l'information récente (prix, versions, lois, tendances) sur le web avant de répondre.
4. Contrôler le rendu réel : ouvrir la page, regarder l'image, recalculer le tableau, lancer les tests.

## Quel skill pour quoi
| Besoin | Skill à utiliser en premier |
|---|---|
| Site ou interface | `frontend-design`, puis `impeccable` pour la finition |
| Logo, marque | `logo-design` |
| Boutique Shopify | `shopify`, `boutique-shopify:boutique-shopify` |
| Produit à vendre, niche | `veille-produits-gagnants:veille-produits-gagnants`, `trouver-niche:trouver-niche` |
| Idée ou plan de business | `founder-plan`, `founder-pricing`, `founder-cfo` |
| Publicité, réseaux sociaux | `copywriting:copywriting`, `creer-visuel-pub:creer-visuel-pub`, `creer-pub-video:creer-pub-video` |
| Vidéo animée | `hyperframes` |
| Word, Excel, PowerPoint, PDF | `anthropic-skills:docx`, `:xlsx`, `:pptx`, `:pdf` |
| Recherche approfondie | `anthropic-skills:deep-research` |
| Cours, examens, SAE | `revision-examens:revision-examens`, `sae-but:sae-but` |
| Base de données, back-end | `supabase` |
| Bug | `superpowers:systematic-debugging` |

Les skills `omni-*`, `cli-*` et `config-codex-cli` ne servent qu'à piloter un serveur OmniRoute.
Il n'est pas installé : les ignorer sauf si l'utilisateur parle d'OmniRoute.

## Outils ajoutés par le script de l'environnement
S'ils manquent, les installer (apt et pip sont accessibles).
- Texte dans une image : `tesseract image.png - -l fra` (aussi `eng`, `ara`)
- Audio vers texte : `faster-whisper`, modèle `base`, `device="cpu"`, `compute_type="int8"`
- PDF : `qpdf`, `gs`, `pdftotext` ; création soignée avec le module Python `typst`
- Données : `duckdb`, `pandas`, `scikit-learn`, `statsmodels`, `scipy`, `sympy`
- Graphiques et images : `matplotlib`, `plotly`, `graphviz`, `cv2`, `exiftool`

Pièges déjà rencontrés :
- `faster-whisper` 1.2.1 plante avec `av` 19.2 ; `av<17` fonctionne.
- Les modèles Hugging Face demandent `HF_HUB_DISABLE_XET=1` (déjà réglé dans `.claude/settings.json`).
- `duckdb` récent : `.fetchall()` sur une relation, `.fetchone()` n'existe plus.

## Mémoire
Quand l'utilisateur corrige quelque chose ou qu'un piège coûte du temps, ajouter une ligne ici.
Garder ce fichier court et supprimer ce qui n'est plus vrai.
