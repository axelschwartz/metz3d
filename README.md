# Metz à pied

Le centre de Metz (1 250 × 875 m) en 3D, à l'échelle 1, dans le navigateur. Three.js, Rapier et données ouvertes IGN et OpenStreetMap.

**Jouer en ligne : https://axelschwartz.github.io/metz3d/**

## Lancer

```sh
npm install
npm run dev        # développement
npm run build      # site statique dans dist/
npm run preview    # sert dist/
```

`dist/` se dépose tel quel sur n'importe quel hébergement statique, même dans un sous-dossier. Il doit être servi en HTTP : l'ouvrir en `file://` ne marche pas. Clavier et souris sont nécessaires ; il n'y a pas de commandes tactiles.

## Commandes

| Touche | Action |
|---|---|
| Z Q S D (W A S D en QWERTY) ou flèches | marcher |
| Maj | courir |
| Espace | sauter, ou monter en vol |
| F, puis C | voler, descendre |
| M | plan de la ville et téléportation |
| E | fiche du monument proche |
| Échap | libérer la souris |

## Régénérer les données

Les données prêtes sont dans `public/data`. Pour les refaire depuis les sources, dans cet ordre :

```sh
node scripts/01-fetch.mjs        # télécharge IGN et OSM dans data/raw
node scripts/02-build-tiles.mjs  # relief, bâtiments, ponts
node scripts/03-ground.mjs       # textures de sol et plan
node scripts/04-props.mjs        # arbres et mobilier
node scripts/05-monuments.mjs    # monuments (après 02)
```

## Tester

Avec un serveur lancé, et `URL` pointant dessus (par défaut `http://localhost:5199/`) :

```sh
node scripts/test-physique.mjs    # marche, saut, chute à l'eau, vol, ponts
node scripts/test-monuments.mjs   # traversée des passages, points d'arrivée
node scripts/test-interface.mjs   # accueil, fiche, plan, heure
node scripts/test-reseau.mjs      # pannes réseau simulées
```

Ils sont indépendants et peuvent tourner en parallèle. `CHROME` indique le chemin de Chromium si besoin.

## Ce qui est mesuré, ce qui est interprété

- **Mesuré** : relief, emprises et hauteurs des bâtiments, pentes des toits, volumes des monuments, ponts, position de la plupart des arbres.
- **Interprété** : fenêtres, portes, volets, couleurs d'enduit, vitraux, pinacles, arches des ponts.
- 26 petits bâtiments sans hauteur connue sont absents.
- 2 842 segments de murs et haies sur 3 606 ont une hauteur par défaut.
- Place Saint-Louis : 39 arcades modélisées, contre une soixantaine dans la réalité.
- La Mutte culmine à 86,6 m dans le LiDAR, contre 88 m dans les sources.
- Les intérieurs ne se visitent pas, sauf la galerie, le portique de l'Opéra et le passage de la porte des Allemands.
- La fluidité n'a pas été mesurée sur une vraie carte graphique. La résolution baisse d'elle-même si les images dépassent 21 ms.

## Sources et licences

- IGN : BD TOPO, BD ORTHO, LiDAR HD. Licence Ouverte. Téléchargé le 22/12/2026.
- © OpenStreetMap contributors, ODbL : https://www.openstreetmap.org/copyright
- Polices Alegreya et Alegreya Sans, licence OFL.
- Textes des fiches : faits tirés des pages Wikipédia citées dans chaque fiche.
