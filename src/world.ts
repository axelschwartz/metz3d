import { BufferAttribute, BufferGeometry, Group, type Material, Mesh, SRGBColorSpace, TextureLoader, Vector3, type Texture, type MeshLambertMaterial } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { buildingMat, groundMat, hedgeMat, quayMat, waterMat } from './materials';
export type TileInfo = { c: number; r: number; core: boolean; x: number; z: number };
export type Tile = TileInfo & { g: Group; parts: Record<string, Mesh>; mat: MeshLambertMaterial; lo: Texture; hd?: Texture; hdWait?: boolean };
export const DATA = import.meta.env.BASE_URL + 'data/';
export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); const tex = new TextureLoader();
/** Reprise sur échec ou blocage réseau : quatre essais, 20 s au plus chacun. */
export async function essais<T>(f: () => Promise<T>): Promise<T> { for (let i = 0; ; i++) { let m = 0; try { return await Promise.race([f(), new Promise<never>((_, ko) => { m = window.setTimeout(() => ko(new Error('délai dépassé')), 20000); })]); } catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 400 * 2 ** i)); } finally { clearTimeout(m); } } }
const lire = (u: string) => essais(async () => { const r = await fetch(DATA + u); if (!r.ok) throw new Error(`${u} : ${r.status}`); return r.arrayBuffer(); });
export const lireBin = lire, lireJson = async (u: string) => JSON.parse(new TextDecoder().decode(await lire(u))), lireGlb = (u: string) => essais(() => loader.loadAsync(DATA + u));
export const loadTex = async (u: string) => { const t = await essais(() => tex.loadAsync(DATA + u)); t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; };
export class World { root = new Group(); tiles: Tile[] = []; base = 165; size = 125; zone = { minE: 0, maxE: 0, minN: 0, maxN: 0 }; lodNear = 230;
  async load(progress: (f: number) => void) { const j = await lireJson('tiles.json'); this.base = j.base; this.size = j.tile; this.zone = j.zone; const q: TileInfo[] = j.tiles.slice(); const total = q.length; let done = 0;
    await Promise.all([...Array(10)].map(async () => { for (let t; (t = q.shift());) { await this.loadTile(t); progress(++done / total); } })); }
  private async loadTile(t: TileInfo) { const k = `${t.c}_${t.r}`, [gl, lo] = await Promise.all([lireGlb(`tiles/${k}.glb`), loadTex(`ground/${k}.webp`)]); const g = new Group(); g.position.set(t.x, 0, t.z); const mat = groundMat(lo), parts: Record<string, Mesh> = {};
    for (const o of [...gl.scene.children] as Mesh[]) { const n = o.name; o.material = (n.startsWith('sol') ? mat : n.startsWith('bat') ? buildingMat : n === 'eau' ? waterMat : n === 'haie' ? hedgeMat : quayMat) as Material; o.receiveShadow = n !== 'eau'; o.castShadow = n.startsWith('bat') || n === 'mur' || n === 'haie' || n === 'pont'; parts[n] = o; g.add(o); }
    g.updateMatrixWorld(true); g.traverse(o => { o.matrixAutoUpdate = false; }); this.root.add(g); this.tiles.push({ ...t, g, parts, mat, lo }); }
  update(p: Vector3) { for (const t of this.tiles) { const d = Math.hypot(Math.max(0, Math.abs(p.x - t.x) - this.size / 2), Math.max(0, Math.abs(p.z - t.z) - this.size / 2), Math.max(0, p.y - 60)); const near = t.core && d < this.lodNear;
      for (const n of ['mur', 'haie']) if (t.parts[n]) t.parts[n].visible = near;
      for (const n of ['sol', 'bat']) { const a = t.parts[n + '0'], b = t.parts[n + '1'];  if (a) a.visible = near; if (b) b.visible = !near || !a; }
      if (t.core && d < 45 && !t.hd && !t.hdWait) { t.hdWait = true; loadTex(`ground/${t.c}_${t.r}_hd.webp`).then(x => { t.hd = x; t.mat.map = x; t.hdWait = false; }, () => { t.hdWait = false; }); }
      if (d > 110 && t.hd) { t.mat.map = t.lo; t.hd.dispose(); t.hd = undefined; } } }
}
/** Sommets en coordonnées monde et indices d'un maillage (attributs quantifiés compris). */
export function worldGeo(ms: Mesh[]) { let nv = 0, ni = 0; for (const m of ms) { nv += m.geometry.attributes.position.count; ni += m.geometry.index!.count; } const v = new Float32Array(nv * 3), ix = new Uint32Array(ni), a = new Vector3(); let o = 0, k = 0;
  for (const m of ms) { const p = m.geometry.attributes.position as BufferAttribute, i = (m.geometry as BufferGeometry).index!; m.updateWorldMatrix(true, false); for (let q = 0; q < p.count; q++) { a.fromBufferAttribute(p, q).applyMatrix4(m.matrixWorld); a.toArray(v, (o + q) * 3); } for (let q = 0; q < i.count; q++) ix[k++] = i.getX(q) + o; o += p.count; } return { v, ix }; }
