'use strict';
/* Eigene Koerper der sieben Gegnerrollen: Datei, Skelett, Gewicht, Bewaffnung
   und die Schlagspur, die der echten Hand folgt. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const W = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8'), THREE = require('three');
const ROLLEN = ['schlaeger', 'waechter', 'werfer', 'flink', 'brecher', 'duellant', 'stuermer'];
const glb = (f) => { const d = fs.readFileSync(path.join(W, f)); return { d, j: JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString()) }; };
const bildMasse = (d) => { for (let i = 2; i < d.length;) { const m = d[i + 1], l = d.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return [d.readUInt16BE(i + 7), d.readUInt16BE(i + 5)]; i += 2 + l; } return [0, 0]; };
for (const r of ROLLEN) test('Koerper ' + r, () => {
  const { d, j } = glb('assets/gegner-' + r + '.glb'), namen = j.nodes.map((q) => (q.name || '').toLowerCase().replace(/^mixamorig:?/, ''));
  assert.ok(d.length < 2.2e6, 'Datei zu schwer'); assert.strictEqual(j.meshes.length, 1, 'ein Netz'); assert.ok(j.skins && j.skins.length === 1);
  for (const k of ['hips', 'spine', 'spine1', 'spine2', 'head', 'leftarm', 'rightarm', 'leftforearm', 'rightforearm', 'lefthand', 'righthand', 'leftupleg', 'rightupleg', 'leftleg', 'rightleg', 'leftfoot', 'rightfoot']) assert.ok(namen.includes(k), 'Knochen fehlt: ' + k);
  const tri = j.meshes[0].primitives.reduce((s, p) => s + j.accessors[p.indices].count / 3, 0); assert.ok(tri > 12000 && tri <= 15100, tri + ' Dreiecke');
  const o = 28 + d.readUInt32LE(12); let mb = 0; for (const b of j.images) { const v = j.bufferViews[b.bufferView], [x, y] = bildMasse(d.subarray(o + (v.byteOffset || 0), o + (v.byteOffset || 0) + v.byteLength)); assert.ok(x > 0 && x <= 1536, 'Bildmasse ' + x); mb += x * y * 4 * 1.33 / 1048576; } assert.ok(mb < 23, 'Grafikspeicher ' + mb.toFixed(1) + ' MB');
  assert.ok(lies('game.js').includes("assets/gegner-" + r + ".glb"), 'im Spiel eingetragen'); assert.ok(lies('vorab.js').includes('gegner-' + r), 'wird vorab geladen');
});
function figur() {                                                   // kleines Skelett: Arm nach unten
  const root = new THREE.Group(), k = {}, n = (name, eltern, y) => { const b = new THREE.Bone(); b.name = name; b.position.y = y; (eltern || root).add(b); return k[name] = b; };
  n('hips', null, 1); n('spine2', k.hips, .4); n('rightforearm', k.spine2, 0); n('righthand', k.rightforearm, -.28); n('leftforearm', k.spine2, 0); n('lefthand', k.leftforearm, -.28); root.updateMatrixWorld(true);
  const g = new THREE.BoxGeometry(.1, .1, .1), c = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(c * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(c * 4).fill(.25), 4));
  const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()), L = Object.values(k); root.add(m); m.bind(new THREE.Skeleton(L)); return { root, knochen: k, eigenerKoerper: 'rolle' };
}
function modul() { const w = { window: {}, console, Math }; vm.runInNewContext(lies('gegner.js'), w); return w.window.CITY_GEGNER(THREE, {}); }
test('Waffen und Haltung an eigenen Koerpern', () => {
  const G = modul(); for (const [art, anzahl] of [['schlaeger', 1], ['duellant', 1], ['waechter', 2], ['brecher', 0]]) { const v = figur(); G.bewaffne(v, art); assert.strictEqual(v.rolleNetze.length, anzahl, art); assert.strictEqual(v.rolleZeug, art, 'Haltung der Rolle'); }
  const v = figur(); G.bewaffne(v, 'schlaeger'); G.bewaffne(v, 'brecher'); assert.strictEqual(v.knochen.righthand.children.length, 0, 'alte Waffe weg');
});
test('Schlagspur folgt der Hand, bleibt endlich und verschwindet', () => {
  const G = modul(), szene = new THREE.Scene(), E = [0, 1, 2, 3].map((i) => { const v = figur(); v.root.position.x = i * 3; G.bewaffne(v, i ? 'brecher' : 'duellant'); return { visual: v, spurK: 0 }; });
  for (let b = 0; b < 14; b++) { for (const e of E) { e.visual.knochen.rightforearm.rotation.x = b * .5; e.spurK = 1; } G.spuren(szene, E, 1 / 30); }
  const B = szene.children.filter((o) => /Schlagspur/.test(o.name)); assert.ok(B.length <= 3 && B.length > 0); assert.ok(B.some((o) => o.visible));
  for (const o of B) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { assert.ok(Number.isFinite(P.getX(i)) && Number.isFinite(P.getY(i))); } }
  const e0 = E[0].visual.root.position, P = B[0].geometry.attributes.position; for (let i = 0; i < P.count; i++) assert.ok(Math.hypot(P.getX(i) - e0.x, P.getY(i) - 1.3, P.getZ(i)) < 2.6, 'Band bleibt an der Figur');
  for (let b = 0; b < 12; b++) G.spuren(szene, E, 1 / 30); assert.ok(B.every((o) => !o.visible), 'verschwindet nach dem Schlag');
});
test('Der alte flache Ring ist weg', () => { assert.ok(!/klingenBogen/.test(lies('game.js'))); });
