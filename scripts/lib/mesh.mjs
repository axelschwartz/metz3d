import { Document, NodeIO, Logger } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { weld, quantize, reorder } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import earcutMod from 'earcut';
export const earcut = earcutMod.default ?? earcutMod;
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
export const BASE = 165; // altitude NGF du y = 0
// Accumulateur de géométrie. Entrées en [e, n, altitude] ; sortie Three.js (x=e, y=alt-BASE, z=-n), relative à (oe, on).
export class Mesh { constructor(oe = 0, on = 0) { Object.assign(this, { oe, on, p: [], n: [], uv: [], c: [], f: [], i: [] }); }
  v(e, n, y, nx, ny, nz, u = 0, v = 0, col = null, fac = null) { this.p.push(e - this.oe, y - BASE, -(n - this.on)); this.n.push(nx, ny, nz); this.uv.push(u, v); if (col) this.c.push(...col); if (fac) this.f.push(...fac); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  get tris() { return this.i.length / 3; } }
export const flat = poly => { const v = [], h = []; poly.forEach((r, k) => { if (k) h.push(v.length / 2); for (const p of r.slice(0, -1)) v.push(p[0], p[1]); }); return { v, t: earcut(v, h) }; };
export async function writeGlb(file, meshes, extras) { const doc = new Document().setLogger(new Logger(Logger.Verbosity.WARN)), buf = doc.createBuffer(), sc = doc.createScene();
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const mats = {};
  for (const [name, m] of Object.entries(meshes)) { if (!m.i.length) continue;
    const acc = (a, t) => doc.createAccessor().setArray(a).setType(t).setBuffer(buf), P = doc.createPrimitive().setIndices(acc(new Uint32Array(m.i), 'SCALAR'));
    P.setAttribute('POSITION', acc(new Float32Array(m.p), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(m.n), 'VEC3')).setAttribute('TEXCOORD_0', acc(new Float32Array(m.uv), 'VEC2'));
    if (m.c.length) P.setAttribute('COLOR_0', acc(new Uint8Array(m.c.map(x => Math.max(0, Math.min(255, Math.round(x ** 2.2 * 255))))), 'VEC3').setNormalized(true));
    if (m.f.length) P.setAttribute('_FACADE', acc(new Float32Array(m.f), 'VEC4'));
    P.setMaterial(mats[m.mat ?? 'x'] ??= doc.createMaterial(m.mat ?? 'x'));
    sc.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(P))); }
  if (extras) sc.setExtras(extras);
  await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeColor: 8, pattern: /^(POSITION|NORMAL|COLOR_0)$/ }));
  await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }).write(file, doc); }
