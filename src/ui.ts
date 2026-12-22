import { DATA, lireJson, type World } from './world'; import type { Player } from './player'; import type { Sky } from './sky'; import { LIEUX, cap, type Lieu } from './lieux';
const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const fleche = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-8 6 7 0 3.500-6 7Z"/></svg>';
type Rue = [string, [number, number][]];
export class UI {
  root = document.querySelector<HTMLElement>('#ui')!; started = false; cycle = true; carteOuverte = false; fiche: Lieu | null = null; proche: Lieu | null = null; private rues: Rue[] = []; private t = 1; private z = { minE: 0, maxE: 1, minN: 0, maxN: 1 };
  private q = <T extends HTMLElement = HTMLElement>(s: string) => this.root.querySelector<T>(s)!;
  constructor(private p: Player, private sky: Sky, private canvas: HTMLCanvasElement) {
    this.root.innerHTML = `
<section id="accueil" style="background-image:url('${DATA}carte.webp')"><div class="volet">
  <h1>Metz à pied</h1>
  <p class="chapo">Le centre de Metz en 3D, à l’échelle 1, reconstitué à partir des relevés de l’IGN et d’OpenStreetMap. Marchez de la cathédrale à la porte des Allemands.</p>
  <button id="entrer" class="plaque" disabled><span>Chargement de la ville</span><i></i></button>
  <dl class="touches"><div><dt>Z Q S D ou flèches</dt><dd>marcher</dd></div><div><dt>Maj</dt><dd>courir</dd></div><div><dt>Espace</dt><dd>sauter</dd></div><div><dt>F</dt><dd>voler, puis C pour descendre</dd></div><div><dt>M</dt><dd>plan de la ville</dd></div><div><dt>E</dt><dd>fiche du monument</dd></div><div><dt>Échap</dt><dd>libérer la souris</dd></div></dl>
  <p class="credits">Bâtiments, relief et photographie aérienne : <a href="https://geoservices.ign.fr" target="_blank" rel="noopener">IGN</a>, BD TOPO, BD ORTHO et LiDAR HD, Licence Ouverte, données téléchargées le 22/12/2026. Rues, arbres et mobilier : © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, licence ODbL. Façades et décors stylisés.</p>
</div></section>
<div id="jeu" hidden>
  <div id="rue" class="plaque" aria-live="polite"></div>
  <button id="mini" aria-label="Ouvrir le plan"><div class="fond" style="background-image:url('${DATA}carte.webp')"></div>${fleche}</button>
  <button id="invite" hidden></button>
  <form id="heure"><label for="h">Heure <output></output></label><input id="h" type="range" min="0" max="24" step="0.1"><label class="coche"><input type="checkbox" checked> Le temps passe</label></form>
  <p id="reprendre">Cliquez sur la vue pour regarder autour de vous</p><p id="message" role="status"></p>
  <article id="fiche" hidden></article>
  <section id="plan" hidden aria-label="Plan de la ville"><div class="cadre"><header><h2>Plan de la ville</h2><p>Cliquez sur une rue ou un monument pour vous y rendre.</p><button class="fermer">Fermer</button></header><div class="feuille"><img src="${DATA}carte.webp" alt="Plan du centre de Metz">${fleche}</div><nav></nav></div></section>
</div>`;
    const inp = this.q<HTMLInputElement>('#h'); inp.oninput = () => { sky.hour = +inp.value % 24; this.heure(); }; this.q<HTMLInputElement>('.coche input').onchange = e => { this.cycle = (e.target as HTMLInputElement).checked; }; this.q('#heure').onsubmit = e => e.preventDefault();
    this.q('#entrer').onclick = () => { this.start(); this.capture(); }; this.q('#mini').onclick = () => this.plan(true); this.q('#plan .fermer').onclick = () => this.plan(false); this.q('#plan').onclick = e => { if (e.target === this.q('#plan')) this.plan(false); };
    this.q('#invite').onclick = () => this.montrer(this.proche);
    canvas.onclick = () => this.capture(); document.addEventListener('pointerlockchange', () => { this.q('#reprendre').hidden = !!document.pointerLockElement; if (!document.pointerLockElement) p.keys.clear(); });
    addEventListener('mousemove', e => { if (document.pointerLockElement) { p.yaw -= e.movementX * .0022; p.pitch = Math.max(-1.5, Math.min(1.5, p.pitch - e.movementY * .0022)); } });
    addEventListener('keydown', e => { if (!this.started || e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey) return; if (e.code === 'KeyM' && !e.repeat) return this.plan(!this.carteOuverte); if (e.code === 'Escape') { if (this.carteOuverte) this.plan(false); else this.montrer(null); return; } if (this.carteOuverte || e.target instanceof HTMLInputElement && e.code.startsWith('Arrow')) return;
      if (e.code === 'KeyE' && !e.repeat) return this.montrer(this.fiche ? null : this.proche); if (e.code === 'KeyF' && !e.repeat) { p.fly = !p.fly; this.dire(p.fly ? 'Vol : Espace pour monter, C pour descendre' : ''); } if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement) || e.code.startsWith('Arrow')) e.preventDefault(); p.keys.add(e.code); });
    addEventListener('keyup', e => p.keys.delete(e.code)); addEventListener('blur', () => p.keys.clear()); p.onSplash = () => this.dire('Vous êtes tombé à l’eau. Retour à la berge.'); }
  capture() { if (this.started && !this.carteOuverte) Promise.resolve(this.canvas.requestPointerLock?.()).catch(() => {}); }
  progres(f: number) { this.q('#entrer i').style.transform = `scaleX(${f})`; }
  echec() { const b = this.q<HTMLButtonElement>('#entrer'); b.disabled = false; b.classList.add('pret'); b.querySelector('span')!.textContent = 'Chargement interrompu. Réessayer'; b.onclick = () => location.reload(); }
  async pret(w: World) { this.z = w.zone; this.rues = await lireJson('rues.json'); const f = this.q('.feuille'), nav = this.q('#plan nav');
    for (const l of LIEUX) { const go = () => { this.plan(false); this.p.teleport(...l.de, cap(l), .12); this.tick(1); this.capture(); }; const b = h(`<button class="repere" aria-label="${l.nom}" title="${l.nom}"></button>`), [a, c] = this.pc(l.x, l.z); b.style.left = a + '%'; b.style.top = c + '%'; b.onclick = e => { e.stopPropagation(); go(); }; f.append(b); const n = h(`<button>${l.nom}</button>`); n.onclick = go; nav.append(n); }
    f.onclick = e => { const r = f.getBoundingClientRect(), x = this.z.minE + (e.clientX - r.left) / r.width * (this.z.maxE - this.z.minE), y = -this.z.maxN + (e.clientY - r.top) / r.height * (this.z.maxN - this.z.minN); const [nx, nz, , , cote] = this.voisin(x, y); this.plan(false); this.p.teleport(nx, nz, cote); this.tick(1); this.capture(); };
    const b = this.q<HTMLButtonElement>('#entrer'); b.disabled = false; b.classList.add('pret'); b.querySelector('span')!.textContent = 'Entrer dans la ville'; b.focus(); }
  start() { if (this.started) return; this.started = true; this.q('#accueil').remove(); this.q('#jeu').hidden = false; this.tick(1); }
  private pc(x: number, z: number) { const o = this.z; return [(x - o.minE) / (o.maxE - o.minE) * 100, (z + o.maxN) / (o.maxN - o.minN) * 100]; }
  /** Point de rue le plus proche : on n'arrive jamais sur un toit ou dans l'eau. */
  voisin(x: number, z: number): [number, number, string, number, number] { let b: [number, number, string, number, number] = [x, z, '', 1e9, 0]; const o = this.z; for (const [n, g] of this.rues) for (let i = 1; i < g.length; i++) { const [ax, az] = g[i - 1], dx = g[i][0] - ax, dz = g[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z); if (d < b[3] && px > o.minE + 3 && px < o.maxE - 3 && pz > -o.maxN + 3 && pz < -o.minN - 3) b = [px, pz, n, d, Math.atan2(-dx, -dz)]; } return b; }
  plan(v: boolean) { this.carteOuverte = v; this.q('#plan').hidden = !v; this.p.keys.clear(); if (v) { document.exitPointerLock?.(); this.q('#plan .fermer').focus(); } else (document.activeElement as HTMLElement)?.blur(); this.tick(1); }
  montrer(l: Lieu | null) { this.fiche = l; const f = this.q('#fiche'); f.hidden = !l; if (l) { f.innerHTML = `<h2>${l.nom}</h2><p class="date">${l.date}</p><p>${l.texte}</p><dl>${l.faits.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="note">${l.note} <a href="${l.source}" target="_blank" rel="noopener">Source : Wikipédia</a></p><button>Fermer la fiche</button>`; f.querySelector('button')!.onclick = () => this.montrer(null); } this.tick(1); }
  private dt = 0; dire(s: string) { this.q('#message').textContent = s; clearTimeout(this.dt); this.dt = window.setTimeout(() => { this.q('#message').textContent = ''; }, 3500); }
  private heure() { const m = Math.floor(this.sky.hour * 60), s = `${Math.floor(m / 60) % 24} h ${String(m % 60).padStart(2, '0')}`; this.q('#heure output').textContent = s; const i = this.q<HTMLInputElement>('#h'); if (document.activeElement !== i || this.cycle) i.value = String(this.sky.hour); i.setAttribute('aria-valuetext', s); }
  tick(dt: number) { if (!this.started) return; if (this.cycle) this.sky.hour = (this.sky.hour + (dt === 1 ? 0 : dt / 60)) % 24; const { x, z } = this.p.pos, [a, b] = this.pc(x, z), rot = `rotate(${-this.p.yaw}rad)`;
    const mini = this.q('#mini'), k = 2.6, W = (this.z.maxE - this.z.minE) / 1250 * 1250 * k / 2, H = W * (this.z.maxN - this.z.minN) / (this.z.maxE - this.z.minE), fond = this.q('#mini .fond'), R = mini.clientWidth / 2; fond.style.backgroundSize = `${W}px ${H}px`; fond.style.backgroundPosition = `${R - a / 100 * W}px ${R - b / 100 * H}px`; this.q('#mini svg').style.transform = rot;
    if (this.carteOuverte) { const s = this.q('#plan svg'); s.style.left = a + '%'; s.style.top = b + '%'; s.style.transform = 'translate(-50%,-50%) ' + rot; }
    if ((this.t += dt) < .25) return; this.t = 0; this.heure(); const [, , n, d] = this.voisin(x, z), r = this.q('#rue'); if (d < 28 && n) { if (r.textContent !== n) r.textContent = n; r.hidden = false; } else r.hidden = true;
    this.proche = LIEUX.map(l => ({ l, d: Math.hypot(l.x - x, l.z - z) })).filter(o => o.d < o.l.r).sort((p, q) => p.d - q.d)[0]?.l ?? null; if (this.fiche && this.fiche !== this.proche) { this.fiche = null; this.q('#fiche').hidden = true; } const i = this.q('#invite'); i.hidden = !this.proche || !!this.fiche; if (this.proche) i.innerHTML = `<kbd>E</kbd> ${this.proche.nom}`; }
}
