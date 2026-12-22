// Lecture des sources et outils géométriques. Coordonnées locales [e, n] en mètres ; altitudes NGF.
import fs from 'node:fs'; import path from 'node:path'; import proj4 from 'proj4'; import pcMod from 'polygon-clipping';
import { ORIGIN, ZONE, MARGIN } from '../config.mjs';
export const pc = pcMod.default ?? pcMod;
proj4.defs('L93', '+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs');
export const ROOT = path.resolve(import.meta.dirname, '../..'), RAW = ROOT + '/data/raw/';
const f32 = n => { const q = fs.readFileSync(RAW + n); return new Float32Array(q.buffer.slice(q.byteOffset, q.byteOffset + q.length)); };
const X0 = ZONE.minE - MARGIN, Y1 = ZONE.maxN + MARGIN, W = ZONE.maxE - ZONE.minE + 2 * MARGIN, H = ZONE.maxN - ZONE.minN + 2 * MARGIN;
const raster = (name, res) => { const d = f32(name), w = W / res, h = H / res;
  const at = (i, j) => d[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))];
  return { d, w, h, res, at, near: (e, n) => at(Math.floor((e - X0) / res), Math.floor((Y1 - n) / res)),
    get(e, n) { const x = (e - X0) / res - .5, y = (Y1 - n) / res - .5, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; } }; };
export const mnt = raster('mnt.bil', 1), mns = raster('mns.bil', .5);
export const loc = c => [c[0] - ORIGIN.E, c[1] - ORIGIN.N];
export const ll = p => loc(proj4('EPSG:4326', 'L93', [p.lon, p.lat]));
export const layer = n => JSON.parse(fs.readFileSync(RAW + n + '.json')).features;
export const osm = () => JSON.parse(fs.readFileSync(RAW + 'osm.json')).elements;
export const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
export const inRing = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j];
  if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const inPoly = (p, x, y) => inRing(p[0], x, y) && !p.slice(1).some(h => inRing(h, x, y));
export const bbox = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of r) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; };
export const rect = (a, b, c, d) => [[[a, b], [c, b], [c, d], [a, d], [a, b]]];
export const REGION = rect(X0, Y1 - H, X0 + W, Y1);
// Index spatial de polygones
export class PolyIndex { constructor(cell = 25) { this.c = cell; this.m = new Map(); }
  add(poly, data) { const b = bbox(poly[0]), o = { poly, b, data }, c = this.c; for (let i = Math.floor(b[0] / c); i <= Math.floor(b[2] / c); i++) for (let j = Math.floor(b[1] / c); j <= Math.floor(b[3] / c); j++) { const k = i + '_' + j; (this.m.get(k) ?? this.m.set(k, []).get(k)).push(o); } }
  all(x, y) { return (this.m.get(Math.floor(x / this.c) + '_' + Math.floor(y / this.c)) ?? []).filter(o => x >= o.b[0] && x <= o.b[2] && y >= o.b[1] && y <= o.b[3] && inPoly(o.poly, x, y)); }
  hit(x, y) { return this.all(x, y)[0]; } }
const clean = r => r.filter((p, i) => !i || Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) > .05);
export const polys = f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(p => p.map(r => clean(r.map(loc))).filter(r => r.length > 3));
// Polygones d'une emprise OSM fermée (way ou multipolygone)
export function osmPolys(e) { const close = g => g.length > 3 && g[0].lat === g.at(-1).lat && g[0].lon === g.at(-1).lon;
  if (e.type === 'way') return e.geometry && close(e.geometry) ? [[e.geometry.map(ll)]] : [];
  if (e.type !== 'relation') return [];
  const rings = role => { const segs = e.members.filter(m => m.geometry && (m.role || 'outer') === role).map(m => m.geometry.slice()), out = [];
    while (segs.length) { let r = segs.shift(), go = true; while (go && !close(r)) { go = false; for (let i = 0; i < segs.length; i++) { const s = segs[i], q = (a, b) => a.lat === b.lat && a.lon === b.lon;
      const t = q(r.at(-1), s[0]) ? s : q(r.at(-1), s.at(-1)) ? s.reverse() : null; if (t) { r = r.concat(t.slice(1)); segs.splice(i, 1); go = true; break; } } } if (close(r)) out.push(r.map(ll)); } return out; };
  const inn = rings('inner'); return rings('outer').map(o => [o, ...inn.filter(h => inRing(o, h[0][0], h[0][1]))]); }
export const waterMP = () => pc.union(...layer('surface_hydrographique').filter(f => !/bassin/i.test(f.properties.nature)).flatMap(polys).map(p => pc.intersection(p, REGION)).filter(m => m.length));
