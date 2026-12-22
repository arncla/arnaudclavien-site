---
name: verify
description: Vérifie un changement du site arnaudclavien.ch en le faisant tourner dans un vrai navigateur. À utiliser avant chaque commit qui touche la page, ses images ou ses polices, et avant de dire « terminé ».
---

# Vérifier un changement du site

Depuis la racine du dépôt. Rien à installer dans une session cloud. Ailleurs, si Playwright manque, dis-le et arrête-toi : le script échoue exprès au lieu de sauter les parcours.

## Quand ne pas l'appliquer
Commit de sauvegarde, `CLAUDE.md`, `.claude/` : rien à faire tourner. Si `.github/check.mjs` change, lance-le tel quel, puis avec une erreur introduite exprès.

## Petit changement (texte, lien, couleur, image)
1. `node .github/check.mjs --captures /tmp/captures`
2. Ouvre les captures de la section modifiée en `390x844` et en `1680x940` : le changement est visible, rien n'est coupé ni recouvert.
3. Pour un texte sur une app, cherche un mot clé de l'ancienne formule sans tenir compte de la casse, par exemple `grep -ni 'bientôt' index.html` : la section l'écrit en capitales, la carte en minuscules et les données structurées parfois autrement.

## Mise en page, navigation, animation ou script
1. La même commande, puis les captures des cinq sections en `320x568`, `390x844`, `1680x940` et `5120x1440`. Le script a balayé l'écran sur mobile et utilisé le clavier sur ordinateur.
2. Essaie à la main, avec un script Playwright jetable hors du dépôt, ce que le script ne couvre pas et que tu as touché : molette, menu, clic sur une carte, retour en arrière, `prefers-reduced-motion`.
3. Tente un cas qui doit échouer ou ne rien faire : balayer vers le bas sur la première section, continuer après Contact, ouvrir la page avec une ancre inconnue (`/#inconnu`). La page reste sur une section valide, sans erreur en console.
4. Pour la fluidité, mesure avant et après dans les mêmes conditions.

## Preuve à joindre
La commande, sa sortie, son code de sortie, et une ou deux captures de la partie modifiée. Dis ce qui n'est pas vérifié : Safari, iPhone réel, écran de 49 pouces, site en ligne après la fusion.

Les captures vont hors du dépôt : tout ce qui y est ajouté finit en ligne.
