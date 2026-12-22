// Déplacement à la première personne : sol du MNT IGN, murs BD TOPO, limite de la zone reconstruite.
export type Plan = { sol: { x0: number; z0: number; pas: number; nx: number; nz: number; h: number[] }; murs: number[][]; zone: number[][]; obstacles: number[][]; depart: number[] };
const R = .35;
export class Marche { x: number; z: number; y = 0; yaw: number; pitch = 0; vx = 0; vz = 0; pas = 0; touches = new Set<string>(); bord = false;
  constructor(private p: Plan) { [this.x, this.z, this.yaw] = p.depart; this.y = this.sol(this.x, this.z); }
  sol(x: number, z: number) { const s = this.p.sol, a = Math.max(0, Math.min(s.nx - 1.001, (x - s.x0) / s.pas)), b = Math.max(0, Math.min(s.nz - 1.001, (z - s.z0) / s.pas)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, h = (i: number, j: number) => s.h[j * s.nx + i]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }
  /** Repousse le cercle du joueur hors d'un segment ; vrai s'il y a eu contact. */
  private hors([ax, az, bx, bz]: number[]) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((this.x - ax) * dx + (this.z - az) * dz) / (dx * dx + dz * dz || 1))), ex = this.x - ax - dx * t, ez = this.z - az - dz * t, d = Math.hypot(ex, ez); if (d >= R || d < 1e-6) return false; this.x += ex / d * (R - d); this.z += ez / d * (R - d); return true; }
  dedans(x: number, z: number) { const p = this.p.zone; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  avance(dt: number) { const k = this.touches, on = (...a: string[]) => a.some(c => k.has(c)) ? 1 : 0, f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), v = (on('ShiftLeft', 'ShiftRight') ? 4.2 : 1.9) / (Math.hypot(f, s) || 1), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), e = 1 - Math.exp(-dt * 10);
    this.vx += ((-sn * f + cs * s) * v - this.vx) * e; this.vz += ((-cs * f - sn * s) * v - this.vz) * e; const L = Math.hypot(this.vx, this.vz) * dt, n = Math.max(1, Math.ceil(L / .15)); this.bord = false;
    for (let i = 0; i < n; i++) { const ox = this.x, oz = this.z; this.x += this.vx * dt / n; this.z += this.vz * dt / n; for (let r = 0; r < 3; r++) { let c = false; for (const m of this.p.murs) c = this.hors(m) || c; for (const [x, z, q] of this.p.obstacles) { const dx = this.x - x, dz = this.z - z, d = Math.hypot(dx, dz); if (d < q + R && d > 1e-6) { this.x = x + dx / d * (q + R); this.z = z + dz / d * (q + R); c = true; } } if (!c) break; }
      if (!this.dedans(this.x, this.z)) { this.bord = true; if (this.dedans(this.x, oz)) this.z = oz; else if (this.dedans(ox, this.z)) this.x = ox; else { this.x = ox; this.z = oz; } } }
    this.pas += L; this.y += (this.sol(this.x, this.z) - this.y) * (1 - Math.exp(-dt * 14)); }
}
