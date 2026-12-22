import '@fontsource/alegreya/latin-700.css'; import '@fontsource/alegreya/latin-800.css'; import '@fontsource/alegreya-sans/latin-400.css'; import '@fontsource/alegreya-sans/latin-700.css';
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'; import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark'; import { Marche, type Plan } from './marche';
type Source = { source: string; facade: string; titre: string; auteur: string; licence: string; licence_url: string; date: string; url: string };
const D = import.meta.env.BASE_URL + 'armes/', CAPTURE = location.hash === '#capture', $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
$('#ui').innerHTML = `
<section id="accueil"><div><h1>Place d’Armes, Metz</h1>
<p>Une promenade dans le tiers sud-ouest de la place, reconstruit en 3D à partir de photos réelles prises le 19 août 2025. Rien n’est inventé : ce qui n’a pas été photographié reste flou ou vide.</p>
<button id="entrer" disabled><span>Chargement</span><i></i></button>
<p class="touches"><b>Z Q S D</b> ou flèches pour marcher, <b>Maj</b> pour presser le pas, souris pour regarder, <b>Échap</b> pour la libérer.</p>
<p class="petit">Panoramas © GabGut, via <a href="https://panoramax.fr" target="_blank" rel="noopener">Panoramax</a>. La reconstruction 3D est publiée sous licence <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Échelle et relief : IGN, Licence Ouverte.</p></div></section>
<p id="bord" role="status" hidden>Limite de la zone photographiée</p><p id="aide" hidden>Cliquez sur la vue pour regarder autour de vous</p>
<nav hidden><a href="./">Jeu Metz à pied</a><button id="credits">Crédits et licences</button></nav>
<dialog><h2>Crédits et licences</h2><p>La scène 3D est une adaptation des panoramas ci-dessous : découpés, recalés, puis convertis en nuage de gaussiennes. Elle est publiée sous <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a> : vous pouvez la réutiliser en citant GabGut et ce projet, sous la même licence.</p><p>Échelle, position et relief : IGN, BD TOPO et LiDAR HD, Licence Ouverte, téléchargés le 22/12/2026.</p><div class="liste"><table><thead><tr><th>Image</th><th>Auteur</th><th>Date</th><th>Licence</th></tr></thead><tbody></tbody></table></div><button id="fermer">Fermer</button></dialog>`;
const canvas = $<HTMLCanvasElement>('#vue'), r = new WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: CAPTURE, powerPreference: 'high-performance' }), scene = new Scene(), cam = new PerspectiveCamera(70, 1, .05, 1500); r.setClearColor(0x9aa3ae);
const spark = new SparkRenderer({ renderer: r }); scene.add(spark); let echelle = 1;
const taille = () => { r.setPixelRatio(Math.min(devicePixelRatio, 1.5) * echelle); r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', taille); taille();
const echec = () => { const b = $<HTMLButtonElement>('#entrer'); b.disabled = false; b.className = 'pret'; b.firstElementChild!.textContent = 'Chargement interrompu. Réessayer'; b.onclick = () => location.reload(); };
const lire = async (u: string) => { for (let i = 0; ; i++) try { const x = await fetch(D + u); if (!x.ok) throw new Error(`${u} : ${x.status}`); return await x.json(); } catch (e) { if (i === 3) throw e; await new Promise(k => setTimeout(k, 500 * 2 ** i)); } };
try {
  const [plan, sources] = await Promise.all([lire('plan.json') as Promise<Plan>, lire('sources.json') as Promise<Source[]>]);
  const mesh = new SplatMesh({ url: D + 'place.spz', onProgress: e => { if (e.lengthComputable) $('#entrer i').style.transform = `scaleX(${e.loaded / e.total})`; } }); await mesh.initialized; scene.add(mesh);
  for (const s of sources) { const tr = document.createElement('tr'); for (const [t, u] of [[s.titre.slice(0, 8), s.url], [s.auteur], [s.date.slice(0, 16).replace('T', ' ')], [s.licence, s.licence_url]]) { const td = document.createElement('td'); if (u) { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = t; td.append(a); } else td.textContent = t; tr.append(td); } $('tbody').append(tr); }
  const m = new Marche(plan), dlg = $<HTMLDialogElement>('dialog'); let parti = false;
  const saisir = () => { if (parti && !dlg.open) Promise.resolve(canvas.requestPointerLock?.()).catch(() => {}); }, partir = () => { if (parti) return; parti = true; $('#accueil').remove(); $('nav').hidden = false; $('#aide').hidden = false; };
  canvas.onclick = saisir; $('#credits').onclick = () => { document.exitPointerLock?.(); m.touches.clear(); dlg.showModal(); }; $('#fermer').onclick = () => dlg.close();
  document.addEventListener('pointerlockchange', () => { const l = !!document.pointerLockElement; $('#aide').hidden = l; if (!l) m.touches.clear(); });
  addEventListener('mousemove', e => { if (document.pointerLockElement) { m.yaw -= e.movementX * .0022; m.pitch = Math.max(-1.4, Math.min(1.4, m.pitch - e.movementY * .0022)); } });
  addEventListener('keydown', e => { if (!parti || dlg.open || e.metaKey || e.ctrlKey) return; if (e.code.startsWith('Arrow')) e.preventDefault(); m.touches.add(e.code); }); addEventListener('keyup', e => m.touches.delete(e.code)); addEventListener('blur', () => m.touches.clear());
  const image = (dt: number, dessine = true) => { m.avance(dt); $('#bord').hidden = !m.bord; cam.position.set(m.x, m.y + 1.65 + Math.sin(m.pas * 2.2) * .018, m.z); cam.rotation.set(m.pitch, m.yaw, 0, 'YXZ'); if (dessine) r.render(scene, cam); };
  let av = performance.now(), somme = 0, nb = 0; const ft: number[] = [];
  r.setAnimationLoop(() => { const t = performance.now(), ms = t - av; av = t; if (!parti) return; ft.push(ms); if (ft.length > 600) ft.shift(); if (!CAPTURE && ms < 1000) { somme += ms; if (++nb === 45) { const q = somme / nb, e = Math.max(.5, Math.min(1, q > 21 ? echelle - .125 : q < 17.5 ? echelle + .0625 : echelle)); somme = nb = 0; if (e !== echelle) { echelle = e; taille(); } } } image(Math.min(.05, ms / 1000)); });
  const b = $<HTMLButtonElement>('#entrer'); b.disabled = false; b.className = 'pret'; b.firstElementChild!.textContent = 'Entrer sur la place'; b.onclick = () => { partir(); saisir(); }; b.focus();
  Object.assign(window, { __armes: { m, plan, r, cam, scene, mesh, spark, image, partir, ft } });
} catch (e) { console.error(e); echec(); }
