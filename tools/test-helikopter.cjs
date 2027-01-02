/* Eigene Hubschrauber: Modell vollstaendig, sparsam, Einbindung vorhanden. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const W = path.resolve(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f));
const b = lies('assets/heli.glb'), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));

test('Das Modell hat alle Teile, die helikopter.js erwartet', () => {
  const t = lies('helikopter.js').toString('utf8').match(/const TEILE = \[([^\]]+)\]/)[1].match(/'(\w+)'/g).map((x) => x.slice(1, -1));
  const da = new Set(j.nodes.map((n) => n.name)); for (const n of t) assert.ok(da.has(n), n + ' fehlt im Modell');
});
test('Nah unter 50 000 Dreiecken, fern unter 6 000', () => {
  const zahl = (n) => { const k = j.nodes.find((q) => q.name === n), m = k.mesh !== undefined ? k.mesh : j.nodes[k.children[0]].mesh; return j.meshes[m].primitives.reduce((a, p) => a + j.accessors[p.indices].count / 3, 0); };
  const fern = zahl('LackFern') + zahl('RestFern'); assert.ok(fern < 6000, 'fern ' + fern);
  let nah = 0; for (const n of ['Lack', 'Rest', 'Innenraum', 'Leucht', 'Glas', 'Rotor', 'Nabe', 'Heckrotor']) nah += zahl(n); assert.ok(nah < 50000, 'nah ' + nah);
});
test('Der Lack hat Bildkoordinaten, alle drei Lackierungen liegen bei', () => {
  const m = j.meshes.find((q) => q.primitives.some((p) => j.materials[p.material].name === 'Lack')); assert.ok(m.primitives[0].attributes.TEXCOORD_0 !== undefined);
  for (const a of ['polizei', 'news', 'rettung']) assert.ok(lies('assets/texturen/heli-' + a + '.webp').length > 20000);
});
test('Seite und Spiel binden die Hubschrauber ein, die einfachen bleiben als Ersatz', () => {
  assert.match(lies('index.html').toString('utf8'), /helikopter\.js\?v=\d+/); const g = lies('game.js').toString('utf8');
  assert.match(g, /heliLaden\(loader\)/); assert.match(g, /if \(HELI && HELI\.da\) \{ HELI\.takt\(dt\); return; \}/); assert.match(g, /function makeHeliMesh\(/);
});
