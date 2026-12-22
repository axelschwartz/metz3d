// Construit les tuiles glTF (relief, quais, eau, bâtiments en deux niveaux de détail) et data/out/rapport.json.
import fs from 'node:fs'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { ZONE, TILE, COLS, ROWS } from './config.mjs'; import { ROOT, bbox, REGION } from './lib/geo.mjs'; import { Mesh, writeGlb, BASE } from './lib/mesh.mjs'; import { terrainTile } from './lib/terrain.mjs'; import { bridgeTile, wallTile } from './lib/bridges.mjs'; import { all, model, emit, fronts, stats as st } from './lib/buildings.mjs';
const OUT = ROOT + '/public/data/tiles/'; fs.mkdirSync(OUT, { recursive: true });
const skipFile = ROOT + '/scripts/monuments.json', skip = new Set(fs.existsSync(skipFile) ? JSON.parse(fs.readFileSync(skipFile)).remplaces : []);
const RING = 2, T = Date.now();
if (!isMainThread) {
const tiles = [], by = new Map();
for (const o of all) { if (skip.has(o.id)) continue; const b = bbox(o.p[0]), c = Math.floor(((b[0] + b[2]) / 2 - ZONE.minE) / TILE), r = Math.floor((ZONE.maxN - (b[1] + b[3]) / 2) / TILE); const k = c + '_' + r; (by.get(k) ?? by.set(k, []).get(k)).push(o); }
for (const r of workerData) for (let c = -RING; c < COLS + RING; c++) { const core = c >= 0 && r >= 0 && c < COLS && r < ROWS, e0 = ZONE.minE + c * TILE, n0 = ZONE.maxN - r * TILE, cx = e0 + TILE / 2, cy = n0 - TILE / 2, meshes = {};
  if (core) { const t = terrainTile(e0, n0, TILE, 2.5); Object.assign(meshes, { sol0: t.m, quai: t.quay, eau: t.wat }); } const t1 = terrainTile(e0, n0, TILE, 12.5); meshes.sol1 = t1.m; if (!core) { meshes.quai = t1.quay; meshes.eau = t1.wat; }
  const b0 = new Mesh(cx, cy), b1 = new Mesh(cx, cy); b0.mat = b1.mat = 'bati'; b0.arc = true;
  for (const o of by.get(c + '_' + r) ?? []) { const B = model(o); if (!B) continue; if (core) emit(b0, B, B.pieces); emit(b1, B, [B.one]); }
  const M = mat => Object.assign(new Mesh(cx, cy), { mat }), pd = M('sol'), ps = M('quai'), mu = M('quai'), ha = M('haie'); bridgeTile(e0, n0, TILE, pd, ps); if (core) wallTile(e0, n0, TILE, mu, ha); Object.assign(meshes, { solpont: pd, pont: ps, mur: mu, haie: ha });
  if (core) meshes.bat0 = b0; meshes.bat1 = b1; await writeGlb(`${OUT}${c}_${r}.glb`, meshes); tiles.push({ c, r, core, x: cx, z: -cy, tris: Object.fromEntries(Object.entries(meshes).map(([k, m]) => [k, m.tris])) }); }
parentPort.postMessage({ tiles, stats: st, fronts });
} else {
const rows = [...Array(ROWS + 2 * RING)].map((_, i) => i - RING), parts = await Promise.all(rows.map(r => new Promise((ok, ko) => new Worker(new URL(import.meta.url), { workerData: [r] }).on('message', ok).on('error', ko))));
fs.mkdirSync(ROOT + '/data/out', { recursive: true }); fs.writeFileSync(ROOT + '/data/out/arcades.json', JSON.stringify(parts.flatMap(p => p.fronts)));
const tiles = parts.flatMap(p => p.tiles), stats = parts.map(p => p.stats).reduce((a, b) => Object.fromEntries(Object.keys(a).map(k => [k, Array.isArray(a[k]) ? a[k].concat(b[k]) : a[k] + b[k]])));
fs.writeFileSync(ROOT + '/public/data/tiles.json', JSON.stringify({ base: BASE, tile: TILE, zone: ZONE, tiles }));
const q = (a, p) => +[...a].sort((x, y) => x - y)[a.length * p | 0].toFixed(2), sum = k => tiles.reduce((s, t) => s + (t.tris[k] ?? 0), 0);
const rep = { batiments: stats.total, sansHauteurBDTOPO: stats.hauteurBDTOPO, sansLidarExploitable_hauteurBDTOPO: stats.lidarAbsent - stats.sansHauteur.length, ignoresSansAucuneHauteur: stats.sansHauteur, pansDeToit: stats.pieces, ecartToitLidar_m: { mediane: q(stats.rmse, .5), p90: q(stats.rmse, .9) }, ecartGouttiere_vs_BDTOPO_m: { p10: q(stats.ecarts, .1), mediane: q(stats.ecarts, .5), p90: q(stats.ecarts, .9) }, triangles: Object.fromEntries(['sol0', 'sol1', 'quai', 'eau', 'solpont', 'pont', 'mur', 'haie', 'bat0', 'bat1'].map(k => [k, sum(k)])) };
fs.mkdirSync(ROOT + '/data/out', { recursive: true }); fs.writeFileSync(ROOT + '/data/out/rapport.json', JSON.stringify(rep, null, 1)); console.log(JSON.stringify({ ...rep, ignoresSansAucuneHauteur: rep.ignoresSansAucuneHauteur.length }), (Date.now() - T) / 1000 + ' s');
}
