// Galerie de la place Saint-Louis : axe OSM (« Les Arcades de la Place Saint-Louis »), façades BD TOPO.
import { osm, ll } from './geo.mjs';
const L = osm().filter(e => e.tags?.name === 'Les Arcades de la Place Saint-Louis' && e.geometry).map(e => e.geometry.map(ll)); export const H_ARC = 4.3;
export function near(e, n) { let b = null; for (const g of L) for (let i = 1; i < g.length; i++) { const [p, q] = [g[i - 1], g[i]], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), t = ((e - p[0]) * dx + (n - p[1]) * dy) / (l * l); if (t < -.02 || t > 1.02) continue; const d = ((e - p[0]) * dy - (n - p[1]) * dx) / l, s = dy > 0 ? 1 : -1; const D = d * s; if (!b || Math.abs(D) < Math.abs(b.d)) b = { d: D, nx: dy / l * s, ny: -dx / l * s }; } return b; } // d > 0 : côté est
