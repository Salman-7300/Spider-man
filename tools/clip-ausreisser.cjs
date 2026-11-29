/* City Swing 2.0: einzelne fehlerhafte Schluesselbilder in Bewegungsdateien glaetten.
   Ein Ausreisser ist ein Schluesselbild, das weit wegspringt und im naechsten Bild zurueckkommt
   (Winkel zu beiden Nachbarn gross, die Nachbarn untereinander nahe). Nur diese werden durch die
   Mitte der Nachbarn ersetzt - echte schnelle Bewegungen bleiben unberuehrt.
   Aufruf: node tools/clip-ausreisser.cjs [--schreiben] [muster]   (ohne --schreiben nur Bericht) */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'assets');
const schreiben = process.argv.includes('--schreiben');
const muster = new RegExp(process.argv.find((a, i) => i > 1 && !a.startsWith('--')) || '@.*\.glb$');
function lies(p) { const b = fs.readFileSync(p); const jl = b.readUInt32LE(12); return { b, jl, j: JSON.parse(b.slice(20, 20 + jl)), binOff: 20 + jl + 8 }; }
const winkel = (q, i, k) => { const d = Math.abs(q[i]*q[k] + q[i+1]*q[k+1] + q[i+2]*q[k+2] + q[i+3]*q[k+3]); return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI; };
function slerpMitte(q, a, c, o) {
  let ax = q[a], ay = q[a+1], az = q[a+2], aw = q[a+3], cx = q[c], cy = q[c+1], cz = q[c+2], cw = q[c+3];
  if (ax*cx + ay*cy + az*cz + aw*cw < 0) { cx = -cx; cy = -cy; cz = -cz; cw = -cw; }
  let x = ax + cx, y = ay + cy, z = az + cz, w = aw + cw; const l = Math.hypot(x, y, z, w) || 1;
  q[o] = x / l; q[o+1] = y / l; q[o+2] = z / l; q[o+3] = w / l;
}
let gesamt = 0;
for (const f of fs.readdirSync(dir).filter((f) => muster.test(f))) {
  const p = path.join(dir, f), g = lies(p), an = (g.j.animations || [])[0];
  if (!an) continue;
  let n = 0;
  for (const ch of an.channels) {
    if (ch.target.path !== 'rotation') continue;
    const s = an.samplers[ch.sampler], acc = g.j.accessors[s.output], bv = g.j.bufferViews[acc.bufferView];
    if (acc.componentType !== 5126) continue;
    const off = g.binOff + (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const q = new Float32Array(g.b.buffer, g.b.byteOffset + off, acc.count * 4);
    for (let i = 1; i < acc.count - 1; i++) {
      const vor = winkel(q, (i - 1) * 4, i * 4), nach = winkel(q, i * 4, (i + 1) * 4), quer = winkel(q, (i - 1) * 4, (i + 1) * 4);
      if (vor > 15 && nach > 15 && quer < Math.min(vor, nach) * 0.5) { slerpMitte(q, (i - 1) * 4, (i + 1) * 4, i * 4); n++; }
    }
  }
  if (n) { gesamt += n; console.log(f.padEnd(28), n, 'Ausreisser'); if (schreiben) fs.writeFileSync(p, g.b); }
}
console.log('gesamt', gesamt, schreiben ? '(geschrieben)' : '(nur Bericht)');
