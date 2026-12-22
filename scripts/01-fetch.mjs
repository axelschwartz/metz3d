// Télécharge toutes les sources dans data/raw. Les fichiers déjà présents sont conservés (--force pour tout reprendre).
import fs from 'node:fs'; import path from 'node:path'; import proj4 from 'proj4';
import { l93, MARGIN, UA, TILE, COLS, ROWS, ORIGIN, ZONE } from './config.mjs';
proj4.defs('EPSG:2154', '+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs');
const RAW = path.resolve(import.meta.dirname, '../data/raw'), force = process.argv.includes('--force');
fs.mkdirSync(RAW + '/ortho', { recursive: true });
const b = l93(MARGIN), log = {};
async function get(url, opt = {}) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { ...opt, headers: { 'User-Agent': UA, ...opt.headers }, signal: AbortSignal.timeout(90000) });
      if (!r.ok) throw Error(`HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { if (i >= 3) throw Error(url.slice(0, 160) + ' : ' + e.message); await new Promise(r => setTimeout(r, 3000 * (i + 1))); }
  }
}
async function save(name, fn) {
  const f = path.join(RAW, name);
  if (!force && fs.existsSync(f)) return;
  const buf = await fn(); fs.writeFileSync(f + '.tmp', buf); fs.renameSync(f + '.tmp', f);
  log[name] = { octets: buf.length, date: new Date().toISOString() };
}
const WFS = 'https://data.geopf.fr/wfs/ows', WMS = 'https://data.geopf.fr/wms-r/wms';
const wfs = layer => save(layer + '.json', async () => {
  const features = [];
  for (let start = 0; ; start += 5000) {
    const q = new URLSearchParams({ SERVICE: 'WFS', VERSION: '2.0.0', REQUEST: 'GetFeature', TYPENAMES: 'BDTOPO_V3:' + layer, SRSNAME: 'EPSG:2154',
      OUTPUTFORMAT: 'application/json', COUNT: 5000, STARTINDEX: start, SORTBY: 'cleabs', BBOX: `${b.minE},${b.minN},${b.maxE},${b.maxN},urn:ogc:def:crs:EPSG::2154` });
    const d = JSON.parse(await get(WFS + '?' + q)); features.push(...d.features);
    if (d.features.length < 5000) break;
  }
  console.log(layer, features.length); return Buffer.from(JSON.stringify({ features }));
});
const wms = (name, layer, bb, w, h, format) => save(name, async () => {
  const buf = await get(WMS + '?' + new URLSearchParams({ SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetMap', LAYERS: layer, STYLES: '', CRS: 'EPSG:2154',
    BBOX: [bb.minE, bb.minN, bb.maxE, bb.maxN].join(), WIDTH: w, HEIGHT: h, FORMAT: format }));
  if (format.includes('bil') && buf.length !== w * h * 4) throw Error(name + ' inattendu : ' + buf.toString().slice(0, 200));
  return buf;
});
const W = b.maxE - b.minE, H = b.maxN - b.minN, bil = 'image/x-bil;bits=32';
const lidar = k => `IGNF_LIDAR-HD_${k}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`;
const jobs = ['batiment', 'surface_hydrographique', 'zone_de_vegetation', 'troncon_de_route', 'construction_surfacique', 'construction_lineaire'].map(wfs);
jobs.push(wms('mnt.bil', lidar('MNT'), b, W, H, bil), wms('mns.bil', lidar('MNS'), b, W * 2, H * 2, bil));
jobs.push(wms('ortho_large.jpg', 'ORTHOIMAGERY.ORTHOPHOTOS', b, 1850, 1475, 'image/jpeg'));
const corners = [[b.minE, b.minN], [b.maxE, b.minN], [b.minE, b.maxN], [b.maxE, b.maxN]].map(c => proj4('EPSG:2154', 'EPSG:4326', c));
const bb = [Math.min(...corners.map(c => c[1])), Math.min(...corners.map(c => c[0])), Math.max(...corners.map(c => c[1])), Math.max(...corners.map(c => c[0]))].join();
jobs.push(save('osm.json', async () => {
  const d = await get('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data:
    `[out:json][timeout:80];(way[highway](${bb});nwr[natural](${bb});nwr[waterway](${bb});nwr[water](${bb});nwr[leisure](${bb});nwr[landuse](${bb});nwr[barrier](${bb});nwr[man_made](${bb});node[highway=street_lamp](${bb});node[amenity~"bench|fountain|waste_basket|bicycle_parking"](${bb});nwr[historic](${bb});nwr["building:part"](${bb});nwr[building][wikidata](${bb}););out body geom;` }) });
  const j = JSON.parse(d); if (j.remark) throw Error(j.remark); console.log('osm', j.elements.length, j.osm3s.timestamp_osm_base); return d;
}));
// Orthophotos par tuile, 6 requêtes à la fois (limite IGN : 40/s)
const tiles = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) tiles.push([c, r]);
jobs.push(Promise.all([...Array(6)].map(async () => { for (let t; (t = tiles.shift());) { const [c, r] = t;
  const minE = ORIGIN.E + ZONE.minE + c * TILE, maxN = ORIGIN.N + ZONE.maxN - r * TILE;
  await wms(`ortho/${c}_${r}.jpg`, 'ORTHOIMAGERY.ORTHOPHOTOS', { minE, maxE: minE + TILE, minN: maxN - TILE, maxN }, 1024, 1024, 'image/jpeg'); } })));
const res = await Promise.allSettled(jobs);
const mf = RAW + '/manifest.json', old = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf)) : {};
fs.writeFileSync(mf, JSON.stringify({ ...old, ...log }, null, 1));
const bad = res.filter(r => r.status === 'rejected'); bad.forEach(r => console.error('ÉCHEC', r.reason.message));
process.exitCode = bad.length ? 1 : 0;
