# Portfolio — Ethan Lebeul

Portfolio de 3e année de BUT Informatique (IUT de Lannion, parcours C).
HTML/CSS pour la structure et le style, un peu de JavaScript pour les animations,
et **Three.js** (embarqué dans le projet) pour les deux scènes 3D.

## Contenu

```
index.html           la page
style.css            les styles et les animations CSS
script.js            animations, menu mobile, filtre des réalisations, scènes 3D
vendor/three.min.js  Three.js r149 (licence MIT), copie locale : aucun CDN
assets/              photo et CV
```

Le site s'ouvre aussi en double-cliquant sur `index.html` (`file://`), sans serveur :
Three.js est chargé en script classique, pas en module.

## Ce qui est animé

- **Hero** : titre qui s'écrit lettre par lettre, les 6 compétences en machine à écrire,
  formes 3D qui flottent et réagissent à la souris, photo en « carte 3D » qui s'incline
- **Bandeau** de technologies qui défile (survol = pause)
- **Parcours** : la ligne de la timeline se remplit au fil du scroll
- **Compétences** : constellation 3D interactive (glisser pour tourner, survoler, cliquer
  pour aller à la compétence) + petit rail de navigation sur le côté
- **Réalisations** : cartes qui s'inclinent en 3D, halo qui suit la souris, filtre animé
- Barre de progression de lecture et lien actif dans le menu
- **Clins d'œil « explorateur »** : en lisant chaque compétence, une « note d'explorateur » se
  débloque (petite notification 1/6 … 6/6), un anneau hexagonal lumineux entoure la figure 3D,
  un mini dino court le long de la barre de progression, et un autre se promène dans le footer
  (clique dessus pour l'apprivoiser). Dessins et textes originaux, rien repris du jeu.

## Robustesse (important pour l'oral)

- **Sans JavaScript** : toute la page reste lisible, rien n'est caché.
- **Sans WebGL** (vieux poste, navigateur verrouillé) ou si `vendor/three.min.js` manque :
  les scènes 3D disparaissent, le sommaire en puces prend le relais, le reste fonctionne.
- **Réglage « réduire les animations »** du système : tout est affiché d'emblée,
  la figure 3D est dessinée une fois, sans mouvement.
- **Impression / PDF** : les effets sont masqués et tout le contenu s'imprime.
- Les scènes 3D se mettent en pause quand elles ne sont pas à l'écran.

## Mettre en ligne avec GitHub Pages

1. Crée un dépôt nommé **`Ethan-Lebeul.github.io`** sur GitHub (public).
2. Dépose tous les fichiers à la racine du dépôt, **sans oublier le dossier `vendor/`** :
   ```bash
   git init
   git add .
   git commit -m "Portfolio avec animations et scènes 3D"
   git branch -M main
   git remote add origin https://github.com/Ethan-Lebeul/Ethan-Lebeul.github.io.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Source : Deploy from a branch → `main` / `(root)`**.
4. Le site est en ligne après une minute sur `https://Ethan-Lebeul.github.io`.

> Si tu préfères un autre nom de dépôt (ex. `portfolio`), l'adresse sera `https://Ethan-Lebeul.github.io/portfolio`.

## À personnaliser

- Les couleurs des compétences : variables `--c1` … `--c6` dans `style.css`
  (et le tableau `COLORS` en haut de `script.js` pour les scènes 3D)
- Les formes du hero : tableau `defs` dans la fonction « Hero : formes flottantes » de `script.js`
- Les traces STAR : ajoute d'autres SAÉ si tu veux étoffer une compétence
- `assets/CV_Ethan_Lebeul.pdf` : remplace-le quand tu mets ton CV à jour
- Le lien LinkedIn (commenté) dans la section Contact de `index.html`

## Retirer les clins d'œil « explorateur »

Supprime dans `index.html` les blocs `.runner`, `.footer__walk` et `.hud`
(et le bloc CSS « Clins d'œil explorateur » dans `style.css`) : rien d'autre n'en dépend.

## Couper les effets 3D

Supprime la ligne `<script src="vendor/three.min.js"></script>` dans `index.html` :
le site garde toutes ses animations sauf les deux scènes 3D.
