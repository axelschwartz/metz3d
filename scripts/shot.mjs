// Captures et mesures : node scripts/shot.mjs <sortie> 'nom:x,z,yaw,pitch[,hauteurVol][,heure]' ...
// Avec une altitude de départ dans FROM (hauteur maximale de recherche du sol), on peut viser l'intérieur d'un passage.
import { chromium } from 'playwright-core';
const [out, ...views] = process.argv.slice(2), url = process.env.URL ?? 'http://localhost:5199/';
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome', args: ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const q = [...views];
await Promise.all([...Array(Math.min(4, views.length))].map(async () => {
  const p = await b.newPage({ viewport: { width: +(process.env.W ?? 1100), height: +(process.env.H ?? 620) } }); let err = [];
  p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && err.push(m.text().slice(0, 600))); p.on('pageerror', e => err.push(String(e).slice(0, 400)));
  await p.goto(url + '#capture'); try { await p.waitForFunction(() => window.__metz, null, { timeout: 50000 }); } catch { console.log('PAS PRÊT', err.slice(0, 4)); process.exitCode = 1; return p.close(); }
  await p.evaluate(() => { const m = window.__metz; m.r.setAnimationLoop(null); m.start?.(); });
  for (let v; (v = q.shift());) { const [n, a] = v.split(':'), [x, z, yaw, pit, alt, h] = a.split(',').map(Number);
    const s = await p.evaluate(async ([x, z, yaw, pit, alt, h, from]) => { const m = window.__metz, t0 = performance.now(); if (h) { m.sky.hour = h; m.freeze?.(); } m.player.teleport(x, z, yaw, pit, from); if (alt) { m.player.fly = true; m.player.pos.y = alt; }
      const wait = ms => new Promise(r => setTimeout(r, ms)); m.frame(1 / 60, false); m.ui.tick(1); for (let i = 0; i < 40 && m.world.tiles.some(t => t.hdWait); i++) await wait(50); let ms = performance.now(); m.frame(1 / 60, true); ms = performance.now() - ms; const i = m.r.info;
      return { ms: +ms.toFixed(0), draws: i.render.calls, tris: i.render.triangles, pos: m.player.pos.toArray().map(v => +v.toFixed(1)) }; }, [x, z, yaw, pit, alt || 0, h || 0, +(process.env.FROM ?? 300)]);
    await p.screenshot({ path: `${out}/${n}.png` }); console.log(n, JSON.stringify(s), err.length ? [...new Set(err)].slice(0, 3) : 'sans erreur'); if (err.length) process.exitCode = 1; err = []; }
  await p.close(); })); await b.close();
