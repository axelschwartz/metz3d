import { mnt, pc, PolyIndex, waterMP, rect, bbox, inPoly, area } from './geo.mjs'; import { Mesh, flat } from './mesh.mjs';
export const water = waterMP(), wix = new PolyIndex(); water.forEach(p => wix.add(p));
// Niveau d'eau : 30e centile du MNT LiDAR dans l'eau, fenêtre de 30 m, sur grille de 12,5 m
const memo = new Map();
const lvlAt = (i, j) => { const k = i + '_' + j; if (memo.has(k)) return memo.get(k); const e = i * 12.5, n = j * 12.5, v = [];
  for (let r = 18; r <= 45 && v.length < 12; r += 9) { v.length = 0; for (let a = -r; a <= r; a += 3) for (let b = -r; b <= r; b += 3) if (wix.hit(e + a, n + b)) v.push(mnt.near(e + a, n + b)); }
  v.sort((a, b) => a - b); const z = v.length ? v[v.length * .3 | 0] : null; memo.set(k, z); return z; };
export const level = (e, n) => { const x = e / 12.5, y = n / 12.5, i = Math.floor(x), j = Math.floor(y); let s = 0, w = 0;
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const z = lvlAt(i + a, j + b); if (z == null) continue; const q = (a ? x - i : 1 - x + i) * (b ? y - j : 1 - y + j) + 1e-6; s += z * q; w += q; } return w ? s / w : null; };
export const nearWater = (e, n) => wix.hit(e, n) || wix.hit(e + 3, n) || wix.hit(e - 3, n) || wix.hit(e, n + 3) || wix.hit(e, n - 3);
export const ground = (e, n) => { const h = mnt.get(e, n); if (!nearWater(e, n)) return h; const l = level(e, n); return l == null ? h : Math.max(h, l + .35); };
const nrm = (e, n) => { const d = 2, x = mnt.get(e - d, n) - mnt.get(e + d, n), y = mnt.get(e, n - d) - mnt.get(e, n + d), l = Math.hypot(x, 2 * d, y); return [x / l, 2 * d / l, -y / l]; };
export function terrainTile(e0, n0, size, cell, skirt = 3) { // e0,n0 : coin nord-ouest
  const cx = e0 + size / 2, cy = n0 - size / 2, m = new Mesh(cx, cy), quay = new Mesh(cx, cy), wat = new Mesh(cx, cy), N = Math.round(size / cell);
  const tw = pc.intersection(water, rect(e0, n0 - size, e0 + size, n0)), ids = new Map();
  const V = (e, n) => { const k = Math.round(e * 100) + '_' + Math.round(n * 100); let i = ids.get(k); if (i == null) { i = m.v(e, n, ground(e, n), ...nrm(e, n), (e - e0) / size, (n0 - n) / size); ids.set(k, i); } return i; };
  const mark = new Uint8Array(N * N);
  for (const p of tw) for (const r of p) for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), K = Math.ceil(L / (cell / 5)) || 1;
    for (let k = 0; k <= K; k++) { const x = Math.floor((a[0] + (b[0] - a[0]) * k / K - e0) / cell), y = Math.floor((n0 - a[1] - (b[1] - a[1]) * k / K) / cell); if (x >= 0 && y >= 0 && x < N && y < N) mark[y * N + x] = 1; } }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = e0 + i * cell, d = n0 - j * cell, c = a + cell, b = d - cell;
    if (mark[j * N + i]) { for (const p of pc.difference(rect(a, b, c, d), tw)) { const { v, t } = flat(p); for (let k = 0; k < t.length; k += 3) { const q = [t[k], t[k + 1], t[k + 2]].map(x => [v[2 * x], v[2 * x + 1]]); const s = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); const w = q.map(x => V(...x)); s > 0 ? m.tri(...w) : m.tri(w[0], w[2], w[1]); } } }
    else if (!tw.some(p => inPoly(p, (a + c) / 2, (b + d) / 2))) { const A = V(a, d), B = V(a, b), C = V(c, b), D = V(c, d); m.tri(A, B, C); m.tri(A, C, D); } }
  for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) { const P = t => s === 0 ? [e0 + t, n0] : s === 1 ? [e0 + size, n0 - t] : s === 2 ? [e0 + size - t, n0 - size] : [e0, n0 - size + t]; const a = P(i * cell), b = P((i + 1) * cell);
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (tw.some(p => inPoly(p, ...mid) || inPoly(p, ...a) || inPoly(p, ...b))) continue;
    const lo = q => m.v(q[0], q[1], ground(...q) - skirt, 0, 1, 0, (q[0] - e0) / size, (n0 - q[1]) / size); const A = V(...a), B = V(...b), C = lo(b), D = lo(a); m.tri(A, B, C); m.tri(A, C, D); }
  // Quais verticaux et surface de l'eau
  const onB = p => Math.abs(p[0] - e0) < .01 ? 1 : Math.abs(p[0] - e0 - size) < .01 ? 2 : Math.abs(p[1] - n0) < .01 ? 3 : Math.abs(p[1] - n0 + size) < .01 ? 4 : 0;
  for (const p of tw) p.forEach((r, h) => { const s = Math.sign(area(r)) * (h ? -1 : 1); let u = 0; for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .02 || (onB(a) && onB(a) === onB(b))) continue;
    const K = Math.ceil(L / cell), nx = -(b[1] - a[1]) / L * s, ny = (b[0] - a[0]) / L * s;
    for (let k = 0; k < K; k++) { const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], q = P(k / K), w = P((k + 1) / K), l = level(...q) - 1.5, g1 = ground(...q), g2 = ground(...w);
      const A = quay.v(...q, l, nx, 0, -ny, u, 0), B = quay.v(...w, l, nx, 0, -ny, u + L / K, 0), C = quay.v(...w, g2, nx, 0, -ny, u + L / K, g2 - l), D = quay.v(...q, g1, nx, 0, -ny, u, g1 - l); u += L / K; s > 0 ? (quay.tri(A, D, C), quay.tri(A, C, B)) : (quay.tri(A, C, D), quay.tri(A, B, C)); } } });
  const wc = 12.5; if (tw.length) for (let j = 0; j < size / wc; j++) for (let i = 0; i < size / wc; i++) for (const p of pc.intersection(tw, rect(e0 + i * wc, n0 - (j + 1) * wc, e0 + (i + 1) * wc, n0 - j * wc))) { const { v, t } = flat(p), o = []; for (let k = 0; k < v.length; k += 2) o.push(wat.v(v[k], v[k + 1], level(v[k], v[k + 1]) ?? 162, 0, 1, 0, v[k], v[k + 1]));
    for (let k = 0; k < t.length; k += 3) { const [A, B, C] = [t[k], t[k + 1], t[k + 2]], s = (v[2 * B] - v[2 * A]) * (v[2 * C + 1] - v[2 * A + 1]) - (v[2 * C] - v[2 * A]) * (v[2 * B + 1] - v[2 * A + 1]); s > 0 ? wat.tri(o[A], o[B], o[C]) : wat.tri(o[A], o[C], o[B]); } }
  m.mat = 'sol'; quay.mat = 'quai'; wat.mat = 'eau'; return { m, quay, wat }; }
