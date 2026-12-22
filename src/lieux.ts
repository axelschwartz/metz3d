// Lieux : point d'arrivée, point visé, et fiche. Les faits viennent des pages citées ; voir ETAT.md.
export type Lieu = { id: string; nom: string; x: number; z: number; de: [number, number]; r: number; date: string; texte: string; faits: [string, string][]; note: string; source: string };
const W = 'https://fr.wikipedia.org/wiki/';
export const LIEUX: Lieu[] = [
  { id: 'cathedrale', nom: 'Cathédrale Saint-Étienne', x: -6, z: -12, de: [25, 55], r: 75, date: 'Travaux à partir de 1235-1240',
    texte: 'Une nef portée à plus de quarante mètres et des murs presque entièrement ouverts en vitraux. Marc Chagall a dessiné ceux du déambulatoire.',
    faits: [['Voûtes', '41,41 m'], ['Vitraux', '6 496 m²'], ['Tour de la Mutte', '88 m']],
    note: 'Volumes relevés au LiDAR ; remplages, roses et pinacles stylisés.', source: W + 'Cathédrale_Saint-Étienne_de_Metz' },
  { id: 'temple-neuf', nom: 'Temple Neuf', x: -275, z: -51, de: [-232, -88], r: 55, date: '1901-1904',
    texte: 'Temple protestant néo-roman posé à la pointe de l’île du Petit-Saulcy, entre deux bras de la Moselle.',
    faits: [['Première pierre', '25 novembre 1901'], ['Inauguration', '14 mai 1904'], ['Architecte', 'Conrad Wahn']],
    note: 'Volumes relevés au LiDAR ; fenêtres et portail stylisés.', source: 'https://en.wikipedia.org/wiki/Temple_Neuf,_Metz' },
  { id: 'opera', nom: 'Opéra-Théâtre', x: -222, z: -172, de: [-192, -132], r: 55, date: '1738-1752',
    texte: 'Le plus ancien opéra-théâtre de France encore en activité. Il est fermé pour travaux depuis 2025.',
    faits: [['Architecte', 'Jacques Oger'], ['Inauguration', '3 février 1752']],
    note: 'Volumes relevés au LiDAR ; façade et arcades stylisées.', source: W + 'Opéra-théâtre_de_Metz' },
  { id: 'porte-des-allemands', nom: 'Porte des Allemands', x: 733, z: 226, de: [684, 229], r: 60, date: 'Vers 1230, châtelet vers 1445',
    texte: 'Porte de ville et pont fortifié sur la Seille. Son nom vient des chevaliers Teutoniques. Traversez-la à pied : le passage ressort sur le pont.',
    faits: [['Rivière', 'la Seille'], ['Monument historique', '3 décembre 1966']],
    note: 'Volumes et pont relevés au LiDAR ; créneaux et passage intérieur stylisés.', source: W + 'Porte_des_Allemands' },
  { id: 'place-saint-louis', nom: 'Place Saint-Louis', x: 238, z: 400, de: [264, 402], r: 60, date: 'Place des changeurs au XIVe siècle',
    texte: 'Une soixantaine de changeurs y tenaient boutique. La place doit son nom à une statue de Louis XIII, prise pour celle de saint Louis.',
    faits: [['Arcades', 'une soixantaine'], ['Dans le jeu', '39 modélisées']],
    note: 'Façades issues de la BD TOPO ; on peut marcher sous la galerie.', source: W + 'Place_Saint-Louis_(Metz)' } ];
export const cap = (l: Lieu) => Math.atan2(-(l.x - l.de[0]), -(l.z - l.de[1]));
