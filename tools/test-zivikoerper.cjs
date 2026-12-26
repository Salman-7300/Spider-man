'use strict';
/* Die acht Passanten: vollstaendig, leicht genug, am richtigen Skelett - und
   ein neues Modell darf die Stadt nicht umbauen. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '..'), slots = ['civilian', ...[2, 3, 4, 5, 6, 7, 8].map((i) => 'civilian' + i)];
const lies = (n) => { const b = fs.readFileSync(path.join(W, 'assets', n + '.glb')), l = b.readUInt32LE(12); return { J: JSON.parse(b.slice(20, 20 + l)), B: b.slice(28 + l), kb: b.length / 1024 }; };
const spiel = fs.readFileSync(path.join(W, 'game.js'), 'utf8'), passanten = fs.readFileSync(path.join(W, 'passanten.js'), 'utf8');

test('Acht Koerper mit Haut, Augen, Haar und Kleidung, je hoechstens 17.000 Dreiecke und 1,8 MB', () => {
  for (const s of slots) {
    const { J, kb } = lies(s), namen = J.meshes.map((m) => m.name), dreiecke = J.meshes.reduce((a, m) => a + J.accessors[m.primitives[0].indices].count / 3, 0);
    for (const n of ['Body', 'Eyes', 'Hair', 'Tops', 'Shoes']) assert.ok(namen.includes(n), s + ' ohne ' + n);
    assert.ok(dreiecke < 17000, s + ' ' + dreiecke); assert.ok(kb < 1800, s + ' ' + kb); assert.ok(J.meshes.length <= 7);
    assert.match(J.asset.extras.hinweis, /CC0/);
    for (const m of J.materials) assert.match(m.name, /^(Haut|Auge|Hairmat|Topmat|Innenmat|Bottommat|Shoesmat)$/);
  }
});

test('Jede Ecke haengt vollstaendig am Mixamo-Skelett', () => {
  for (const s of slots) {
    const { J, B } = lies(s), k = J.skins[0].joints.map((i) => J.nodes[i].name.replace('mixamorig:', ''));
    for (const n of ['Hips', 'Spine2', 'Neck', 'Head', 'LeftHand', 'RightHand', 'LeftHandIndex3', 'RightFoot', 'LeftToeBase']) assert.ok(k.includes(n), s + ' ' + n);
    for (const m of J.meshes) { const a = J.accessors[m.primitives[0].attributes.WEIGHTS_0], v = J.bufferViews[a.bufferView]; assert.equal(a.normalized, true); for (let i = 0; i < a.count; i += 7) { let q = 0; for (let j = 0; j < 4; j++) q += B[v.byteOffset + i * 4 + j]; assert.equal(q, 255, s + ' ' + m.name + ' ' + i); } }
  }
});

test('Jeder Koerper hat Kleiderregeln, eine Groesse und einen Platz im Spiel', () => {
  for (const s of slots) { assert.match(passanten, new RegExp('\\n      ' + s + ': \\{')); assert.match(spiel, new RegExp("  " + s + ": 'assets/" + s + ".glb'")); assert.match(spiel, new RegExp('ZIVI_GROESSE = \\{[^}]*\\b' + s + ': 1\\.')); }
});

test('Das Laden der Modelle verschiebt den Zufall der Stadt nicht', () => {
  assert.match(spiel, /const keimVorher = ZUFALL_SEED, LADE_ZUEGE = 5264;/);
  assert.match(spiel, /function loadCompanionClips\(\) \{\n    zufallKeimSetzen\(keimVorher\);/);
});
