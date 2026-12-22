# État du projet (22/12/2026, sprints 1 à 5 terminés)

## Reprendre
- `npx vite --port 5210 --strictPort` et `export URL=http://localhost:5210/` (le 5199 peut être pris par un autre projet), puis `node scripts/shot.mjs <dossier> 'nom:x,z,yaw,pitch[,hauteurVol][,heure]'` pour les captures et `node scripts/test-physique.mjs` pour les déplacements.
- Régénérer : `node scripts/01-fetch.mjs`, `02-build-tiles.mjs`, puis `03-ground.mjs`, `04-props.mjs`, `05-monuments.mjs` (05 dépend de 02).
- `data/raw` n'est pas dans git : 01-fetch le retélécharge.

## Fait
- Sprint 1 (relief, bâtiments, toits ajustés sur le LiDAR) et sprint 2 (déplacements, collisions) : lancés, capturés, corrigés. Dernier test physique complet sans échec, mais AVANT l'ajout des monuments et de la galerie Saint-Louis.
- Sprint 3 (rues, eau, ponts, arbres, mobilier, façades) : affiché et capturé. Couleurs de toits désaturées depuis, à revoir.
- Sprint 4 : monuments contrôlés et corrigés (parapets, arcs, contreforts de la place Saint-Louis, pont de la porte des Allemands relevé au LiDAR, sols). Captures `captures/sprint4.jpg`.
- Sprint 5 : accueil, plan et téléportation, rue courante, fiches, heure, cycle jour/nuit (1 h par minute), résolution adaptative, build statique, README. Captures `captures/sprint5.jpg`. Les trois tests (`test-physique`, `test-monuments`, `test-interface`) passent sur le build.

## Reste
1. Mesurer la fluidité sur un vrai portable avec carte graphique (`__metz.ft` contient les durées d'image en ms).
2. Date de consécration de la cathédrale non tranchée : volontairement absente de la fiche.

3. Place d'Armes photoréaliste (en cours, tiers sud-ouest seulement, 3D sous CC BY-SA 4.0). Fait : étude de couverture (`data/place-armes/`), page `armes.html` et `src/armes/` écrites mais pas encore testées, chaîne `scripts/armes/` (sfm, align, prep, entraînement OpenSplat, rendus, mesures). Reste : positions des 45 panoramas, entraînement, contrôle sur 20 vues. La page n'entre dans le build que si `public/armes/place.spz` existe. Travail dans `data/raw/armes` (hors git).

## Limites à signaler (README et jeu)
- FPS : pas de GPU sur cette machine (SwiftShader, environ 0,5 à 3,5 s par image). 60 FPS NON vérifiés ; à mesurer sur un vrai portable. Au plus 575 draw calls et 575 000 triangles relevés, monuments et ombres compris.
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
