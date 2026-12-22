# arnaudclavien.ch

Page unique en HTML, CSS et JavaScript, sans build ni dépendance.

## Vérifier
- `node .github/check.mjs` : tous les contrôles, environ 15 secondes, code 1 au premier échec. À passer avant de dire « terminé ». Il lui faut Node et Playwright avec Chromium, déjà présents dans les sessions cloud.
- `node .github/check.mjs --captures /tmp/captures` : la même chose, plus une capture par section et par taille d'écran.
- Le skill `verify` dit quoi regarder selon le changement.

## Publier
- `main` est le site en ligne : GitHub Pages publie chaque commit dès qu'il y arrive. Travaille donc sur une branche et ouvre une pull request ; c'est moi qui la fusionne.
- Tout le dépôt est public, et tout sauf `.git` et `.github` est aussi publié avec le site. N'y écris aucune information privée. Un nouvel outil va dans `.github/`, un fichier de travail reste hors du dépôt.
- `CNAME` (domaine), `.nojekyll` (publication sans transformation) et `googlea85d778e39217ad9.html` (preuve de propriété pour Google) paraissent inutiles mais ne se suppriment pas.

## Pièges
- Sous 820 px, la page ne défile pas (classe `fx`) : un balayage lance une animation jouée par le navigateur. Le défilement piloté par script se bloquait sur iPhone, n'y reviens pas.
- Sur mobile, les cartes hors champ restent à une opacité de .001 au lieu d'être masquées, et l'adresse ne change qu'une fois le mouvement fini : l'inverse faisait saccader les balayages.
- Les tailles sont en `rem`, parce que la mise en page grossit d'un bloc sur les très grands écrans. Une taille fixe en `px` y paraîtrait minuscule.
- Les particules coûtent un recalcul de style par image. Si le site rame sur téléphone, ce sont elles qu'il faut couper en premier.
- Un texte sur une app existe à plusieurs endroits d'`index.html` : la section, la carte, les métadonnées et les données structurées. Change-les ensemble.
- Aucune ressource chargée depuis un autre site : les polices et les images sont dans le dépôt.

## Ce que seul mon regard valide
Chromium simulé n'a montré ni les blocages sur iPhone, ni le vide sur mon écran de 49 pouces. Pour la mise en page ou la fluidité, dis ce qui reste à regarder sur ces deux écrans.
