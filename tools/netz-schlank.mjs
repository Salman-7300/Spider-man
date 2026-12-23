/* Vereinfacht einzelne Netze einer GLB-Datei (nur die Dreiecksliste; Ecken,
   Bildkoordinaten und Knochengewichte bleiben unveraendert).

     node tools/netz-schlank.mjs datei.glb Ch26_Hair=0.45 Ch02_Hair=0.5

   Braucht das Paket meshoptimizer (npm i meshoptimizer), Pfad zur Not in
   der Umgebungsvariable MESHOPT.                                         */
import fs from 'node:fs';
const { MeshoptSimplifier: S } = await import(process.env.MESHOPT || 'meshoptimizer');
await S.ready;
const [datei, ...wuensche] = process.argv.slice(2), ziel = Object.fromEntries(wuensche.map((w) => { const [n, a] = w.split('='); return [n, +a]; }));
const d = fs.readFileSync(datei), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n)), b = d.subarray(28 + n);
const GR = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, TEILE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function lies(i) {
  const a = j.accessors[i], v = j.bufferViews[a.bufferView], K = GR[a.componentType], z = TEILE[a.type], schritt = v.byteStride || K.BYTES_PER_ELEMENT * z, o = (v.byteOffset || 0) + (a.byteOffset || 0);
  const aus = new K(a.count * z); for (let k = 0; k < a.count; k++) { const s = b.subarray(o + k * schritt, o + k * schritt + z * K.BYTES_PER_ELEMENT); new Uint8Array(aus.buffer, k * z * K.BYTES_PER_ELEMENT, s.length).set(s); } return aus;
}
const neu = new Map();
for (const m of j.meshes) m.primitives.forEach((p, i) => {
  const a = ziel[m.name + ':' + i] || ziel[m.name]; if (!a) return;
  const P = lies(p.attributes.POSITION), N = lies(p.attributes.NORMAL), U = p.attributes.TEXCOORD_0 === undefined ? null : lies(p.attributes.TEXCOORD_0), I = Uint32Array.from(lies(p.indices));
  const E = P.length / 3, A = new Float32Array(E * 5); for (let k = 0; k < E; k++) { A.set(N.subarray(k * 3, k * 3 + 3), k * 5); if (U) A.set(U.subarray(k * 2, k * 2 + 2), k * 5 + 3); }
  const [R, f] = S.simplifyWithAttributes(I, P, 3, A, 5, [.4, .4, .4, 1.2, 1.2], null, Math.floor(I.length / 3 * a) * 3, +(process.env.FEHLER || .03), process.env.LOCKER ? ['Permissive'] : []);
  console.log(m.name, i, I.length / 3, '->', R.length / 3, 'Abweichung', f.toFixed(4)); neu.set(p.indices, R);
});
/* Datei neu zusammensetzen: betroffene Listen kuerzen */
const jeView = new Map(); j.accessors.forEach((a, i) => { if (a.bufferView === undefined) return; if (!jeView.has(a.bufferView)) jeView.set(a.bufferView, []); jeView.get(a.bufferView).push(i); });
const teile = j.bufferViews.map((v, vi) => {
  const drin = jeView.get(vi) || [];
  if (!drin.some((i) => neu.has(i))) return b.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  const st = []; let o = 0;
  for (const i of drin) { const a = j.accessors[i], K = GR[a.componentType], w = neu.get(i) || lies(i), q = K.from(w), r = Buffer.from(q.buffer); a.byteOffset = o; a.count = w.length; if (neu.has(i)) { delete a.min; delete a.max; } st.push(r); o += r.length; if (o % 4) { st.push(Buffer.alloc(4 - o % 4)); o += 4 - o % 4; } }
  return Buffer.concat(st);
});
let o = 0; const st = []; teile.forEach((t, i) => { if (o % 4) { st.push(Buffer.alloc(4 - o % 4)); o += 4 - o % 4; } j.bufferViews[i].byteOffset = o; j.bufferViews[i].byteLength = t.length; st.push(t); o += t.length; });
if (o % 4) { st.push(Buffer.alloc(4 - o % 4)); o += 4 - o % 4; } j.buffers = [{ byteLength: o }];
let s = Buffer.from(JSON.stringify(j)); s = Buffer.concat([s, Buffer.alloc((4 - s.length % 4) % 4, 32)]);
const k = Buffer.alloc(20); k.writeUInt32LE(0x46546C67, 0); k.writeUInt32LE(2, 4); k.writeUInt32LE(28 + s.length + o, 8); k.writeUInt32LE(s.length, 12); k.writeUInt32LE(0x4E4F534A, 16);
const k2 = Buffer.alloc(8); k2.writeUInt32LE(o, 0); k2.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(datei, Buffer.concat([k, s, k2, ...st]));
