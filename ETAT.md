# État du projet (pause du 22/12/2026)

## Reprendre
- `npx vite --port 5199 --strictPort`, puis `node scripts/shot.mjs <dossier> 'nom:x,z,yaw,pitch[,hauteurVol][,heure]'` pour les captures et `node scripts/test-physique.mjs` pour les déplacements.
- Régénérer : `node scripts/01-fetch.mjs`, `02-build-tiles.mjs`, puis `03-ground.mjs`, `04-props.mjs`, `05-monuments.mjs` (05 dépend de 02).
- `data/raw` n'est pas dans git : 01-fetch le retélécharge.

## Fait
- Sprint 1 (relief, bâtiments, toits ajustés sur le LiDAR) et sprint 2 (déplacements, collisions) : lancés, capturés, corrigés. Dernier test physique complet sans échec, mais AVANT l'ajout des monuments et de la galerie Saint-Louis.
- Sprint 3 (rues, eau, ponts, arbres, mobilier, façades) : affiché et capturé. Couleurs de toits désaturées depuis, à revoir.
- Sprint 4 : les cinq monuments sont modélisés et exportés, matériau et chargement écrits. Six vues chargées sans erreur de console ; capture `captures/sprint4-a-controler.jpg` PAS ENCORE EXAMINÉE.

## Reste
1. Sprint 4 : contrôler les captures des monuments, corriger, relancer le test physique (passages de la porte des Allemands, galerie Saint-Louis).
2. Sprint 5 : interface (accueil avec attributions, mini-carte `public/data/carte.webp`, rue courante `rues.json`, téléportation, fiches, réglage de l'heure), jour/nuit (ciel et matériaux prêts, cycle non branché), optimisation, build statique, README.
   `@fontsource/alegreya` et `alegreya-sans` sont installés pour l'interface.

## Limites à signaler (README et jeu)
- FPS : pas de GPU sur cette machine (SwiftShader, environ 0,5 à 3,5 s par image). 60 FPS NON vérifiés ; à mesurer sur un vrai portable. Au plus 575 draw calls et 533 000 triangles relevés, monuments et ombres compris.
- 26 petits bâtiments sans hauteur (ni BD TOPO ni LiDAR) ignorés ; 15 utilisent la hauteur BD TOPO. Voir `data/out/rapport.json`.
- Murs et haies : 2842 segments sur 3606 ont une hauteur par défaut. 17 arbres OSM ont une hauteur par défaut. Voir `data/out/rapport-decor.json`.
- Façades, fenêtres, arches des ponts et décors des monuments : stylisés. Matériaux des murs souvent absents de BD TOPO.
- Clôtures OSM non représentées. Intérieurs non visitables.
- Place Saint-Louis : 39 arcades modélisées, contre « une soixantaine » selon les sources.
- Un bâtiment au sud de la zone (couronne de décor) est flouté dans l'orthophoto et lissé dans le LiDAR IGN.

## Licences (vérifiées)
- IGN BD TOPO, BD ORTHO, LiDAR HD et MNT LiDAR HD : Licence Ouverte, lue dans les métadonnées CSW de data.geopf.fr. Mention : source IGN et date de mise à jour.
- OSM : ODbL. « © OpenStreetMap contributors » accepté ; écran d'accueil admis pour un jeu ; indiquer l'ODbL. https://osmfoundation.org/wiki/Licence/Attribution_Guidelines
- Limites IGN : WMS-Raster 40 requêtes/s, WFS 30 requêtes/s. https://cartes.gouv.fr/cgu/

## Faits vérifiés pour les fiches
- Cathédrale (fr.wikipedia.org/wiki/Cathédrale_Saint-Étienne_de_Metz) : travaux vers 1235-1240 ; consacrée le 11 avril 1552 selon cette page (Geneawiki dit 1522 : À TRANCHER) ; voûtes 41,41 m ; vitraux 6 496 m² ; Chagall au déambulatoire ; Mutte 88 m, 93 m avec la flèche (le MNS LiDAR culmine à 86,6 m au-dessus du sol retenu : écart à signaler).
- Temple Neuf (en.wikipedia.org/wiki/Temple_Neuf,_Metz) : première pierre le 25/11/1901, inauguré le 14/05/1904, architecte Conrad Wahn, néo-roman. Grès gris : vu seulement dans des résultats de recherche (Tourisme Metz, Waymarking).
- Opéra-Théâtre (fr.wikipedia.org/wiki/Opéra-théâtre_de_Metz) : architecte Jacques Oger, construit de 1738 à 1752, inauguré le 3/02/1752, « le plus ancien de France encore en activité », fermé pour travaux depuis 2025.
- Porte des Allemands (fr.wikipedia.org/wiki/Porte_des_Allemands) : vers 1230, châtelet vers 1445, nom venant des chevaliers Teutoniques, pont sur la Seille, classée MH le 3/12/1966.
- Place Saint-Louis (fr.wikipedia.org/wiki/Place_Saint-Louis_(Metz)) : une soixantaine d'arcades, soixante changeurs au XIVe siècle, nom dû à une statue de Louis XIII prise pour saint Louis.
