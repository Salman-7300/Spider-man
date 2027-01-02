/* Schreibt fern.js: vereinfachte Dreieckslisten fuer Strassenmoebel, die
   sicht.js ab etwa 45 m Entfernung und fuer den Schatten benutzt. Die Ecken
   bleiben die des Modells, deshalb reicht die Liste. Schluessel: Zahl der
   Ecken und Dreiecke des Originals.
     MESHOPT=.../meshoptimizer/index.js node tools/fernmodelle.mjs            */
import fs from 'node:fs';
const { MeshoptSimplifier: S } = await import(process.env.MESHOPT || 'meshoptimizer'); await S.ready;
const root = new URL('..', import.meta.url).pathname, aus = {};
const WAHL = { 'stadtmoebel.glb': { traffic_light_01: .2, street_lamp_01: .2, plaza_planter_01: .45, plaza_bench_01: .5 }, 'bahnhofmoebel.glb': { trash_bin_01: .16, station_clock: .25 } };
for (const f in WAHL) {
  const d = fs.readFileSync(root + 'assets/' + f), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n)), b = d.subarray(28 + n);
  const lies = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], K = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], z = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], st = v.byteStride || z * K.BYTES_PER_ELEMENT, o = (v.byteOffset || 0) + (a.byteOffset || 0), q = new K(a.count * z), u = new Uint8Array(q.buffer); for (let k = 0; k < a.count; k++) u.set(b.subarray(o + k * st, o + k * st + z * K.BYTES_PER_ELEMENT), k * z * K.BYTES_PER_ELEMENT); return q; };
  for (const m of j.meshes) { const a = WAHL[f][m.name]; if (!a) continue; const p = m.primitives[0], P = lies(p.attributes.POSITION), N = lies(p.attributes.NORMAL), I = Uint32Array.from(lies(p.indices));
    const [R, w] = S.simplifyWithAttributes(I, P, 3, new Float32Array(N), 3, [.25, .25, .25], null, Math.floor(I.length / 3 * a) * 3, .03, ['Permissive']);
    aus[P.length / 3 + '/' + I.length / 3] = Buffer.from(Uint16Array.from(R).buffer).toString('base64'); console.log(m.name, I.length / 3, '->', R.length / 3, w.toFixed(4)); }
}
fs.writeFileSync(root + 'fern.js', '/* erzeugt von tools/fernmodelle.mjs - nicht von Hand aendern */\nwindow.CITY_FERN = ' + JSON.stringify(aus, null, 1) + ';\n');
