/* Die Liste in vorab.js: jede Datei gibt es, keine doppelt, und die
   gemeinsamen Bewegungen werden nur einmal geholt. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
function liste() {
  const geholt = [];
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'vorab.js'), 'utf8'), { window, location: { protocol: 'https:', search: '' }, setTimeout,
    fetch: (u) => { geholt.push(u); return Promise.resolve({ ok: true, arrayBuffer: () => new ArrayBuffer(0) }); } });
  return { geholt, V: window.CITY_VORAB };
}
test('jede vorab geholte Datei liegt in assets', () => {
  const { geholt } = liste(); assert.ok(geholt.length > 80);
  assert.deepStrictEqual(geholt.filter((u) => !fs.existsSync(path.join(root, u))), []);
  assert.strictEqual(new Set(geholt).size, geholt.length);
});
test('gemeinsame Bewegungen nur vom Helden', () => {
  const { geholt } = liste(); assert.deepStrictEqual(geholt.filter((u) => /assets\/(civilian2|thug)@/.test(u)), []);
});
test('der Lader bekommt die geholten Daten, Unbekanntes laeuft wie frueher', async () => {
  const { V } = liste(); let alt = 0, da = null;
  class FileLoader { constructor() { this.manager = { itemStart() {}, itemEnd() {} }; this.responseType = 'arraybuffer'; } load() { alt++; } }
  V.einhaengen({ FileLoader });
  new FileLoader().load('assets/hero.glb', (b) => { da = b; }); await new Promise((r) => setTimeout(r, 20));
  assert.ok(da && da.byteLength === 0); assert.strictEqual(alt, 0);
  new FileLoader().load('assets/hero.glb'); new FileLoader().load('assets/gibtsnicht.glb'); assert.strictEqual(alt, 2);
});
