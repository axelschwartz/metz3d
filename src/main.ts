import '@fontsource/alegreya/latin-700.css'; import '@fontsource/alegreya/latin-800.css'; import '@fontsource/alegreya-sans/latin-400.css'; import '@fontsource/alegreya-sans/latin-500.css'; import '@fontsource/alegreya-sans/latin-700.css';
import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { World } from './world'; import { Sky } from './sky'; import { Player } from './player'; import { loadMonuments, collide } from './monuments'; import { env } from './env'; import { Decor, waterGrid } from './decor'; import { UI } from './ui'; import { LIEUX, cap } from './lieux';
const CAPTURE = location.hash === '#capture'; // rendu piloté image par image par scripts/shot.mjs
const canvas = document.querySelector<HTMLCanvasElement>('#vue')!, r = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: CAPTURE, powerPreference: 'high-performance' }); r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = .95; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap;
const scene = new Scene(), cam = new PerspectiveCamera(68, 1, .15, 2600), world = new World(), sky = new Sky(scene), player = new Player(world, cam), decor = new Decor(); scene.add(world.root, decor.root);
const ui = new UI(player, sky, canvas); let echelle = 1;
const size = () => { r.setPixelRatio(Math.min(devicePixelRatio, 1.5) * echelle); r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
await Promise.all([world.load(f => ui.progres(f)), player.init(), decor.load()]); const mon = await loadMonuments(); scene.add(mon.root); collide(player.world, mon.solid); player.waterAt = await waterGrid(world.zone, world.base);
player.teleport(...LIEUX[0].de, cap(LIEUX[0]), .2); await ui.pret(world);
function frame(dt: number, draw = true) { env.uTime.value += dt; if (!ui.carteOuverte) player.update(dt); ui.tick(dt); world.update(cam.position); decor.update(cam.position); sky.update(cam.position, Math.max(0, cam.position.y - 20)); if (draw) r.render(scene, cam); }
// Résolution adaptative : baisse si les images dépassent 21 ms en moyenne, remonte avec de la marge.
let last = performance.now(), somme = 0, nb = 0; const cpu: number[] = [], ft: number[] = [], note = (a: number[], v: number) => { a.push(v); if (a.length > 600) a.shift(); };
const adapter = (ms: number) => { if (CAPTURE || ms > 1000) return; somme += ms; if (++nb < 45) return; const m = somme / nb, e = Math.max(.5, Math.min(1, m > 21 ? echelle - .125 : m < 17.5 ? echelle + .0625 : echelle)); somme = nb = 0; if (e !== echelle) { echelle = e; size(); } };
r.setAnimationLoop(() => { const t = performance.now(), ms = t - last, dt = Math.min(.05, ms / 1000); last = t; if (!ui.started) return; note(ft, ms); adapter(ms); frame(dt); note(cpu, performance.now() - t); });
Object.assign(window, { __metz: { player, world, sky, r, cam, scene, ft, cpu, frame, ui, start: () => ui.start(), freeze: () => { ui.cycle = false; } } });
