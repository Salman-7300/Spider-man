'use strict';
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const P = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(P, f), 'utf8');
const kopf = (f) => { const b = fs.readFileSync(path.join(P, 'assets', f)); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))); };
test('SALTO traegt seinen eigenen Anzug, der alte ist weg', () => {
  const j = kopf('hero.glb'), namen = j.materials.map((m) => m.name).sort(); assert.deepEqual(namen, ['Model001_Material001.eigen', 'Model001_Material005.eigen']); assert.equal(j.skins[0].joints.length, 66);
  assert.ok(!fs.existsSync(path.join(P, 'assets/held-anzug.glb'))); const h = lies('helden.js'); assert.ok(!/klassisch/.test(h)); assert.equal((h.match(/id: 'nachtfaden'/g) || []).length, 1);
});
test('Kein fremder Name in den Modellen der Figuren', () => {
  for (const f of fs.readdirSync(path.join(P, 'assets')).filter((n) => /^(hero|held-|gegner-|boss-|thug|civilian)[^@]*\.glb$/.test(n))) { const j = kopf(f); for (const q of [...j.nodes, ...j.meshes, ...(j.materials || [])]) assert.ok(!/spider|amazing|sketchfab/i.test(q.name || ''), f + ' ' + q.name); }
});
test('Ersatzfigur ohne Modell ist auch SALTO', () => { const g = lies('game.js'); assert.ok(!g.includes('0xc8102e') && !g.includes("'#c8102e'")); });
