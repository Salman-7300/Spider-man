/* BASALT: Stein, Steintritte, Bergform und Dachposen */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), W = path.join(__dirname, '..');
const lies = (n) => fs.readFileSync(path.join(W, n), 'utf8');
test('Neue Module stehen vor basalt.js und game.js in der Seite', () => { const h = lies('index.html'), i = (n) => h.indexOf('src="' + n); for (const n of ['fels.js', 'steig.js', 'berg.js', 'dachpose.js']) { assert.ok(i(n) > 0, n); assert.ok(i(n) < i('game.js'), n + ' vor game.js'); } assert.ok(i('fels.js') < i('basalt.js')); });
test('BASALT klettert nicht mehr wie SALTO: die Wandtaste startet die Steintritte', () => { const b = lies('basalt.js'); assert.match(b, /case 'klettern': \{[^}]*return true;/); assert.match(b, /STEIG\.start\(a\)/); assert.match(lies('game.js'), /heldAktion\('klettern', col\)/); });
test('Jeder Held ausser SALTO hat eine eigene Dachpose', () => { const d = lies('dachpose.js'); for (const n of ['kobalt', 'orkan', 'sehne', 'basalt']) assert.match(d, new RegExp('\\n      ' + n + '\\(K, dt')); });
test('Bergform: Figur liegt bei, Groesse wird zurueckgesetzt', () => { assert.ok(fs.existsSync(path.join(W, 'assets/held-basaltberg.glb'))); const b = lies('berg.js'); assert.ok((b.match(/groesse\(1\)/g) || []).length >= 2); assert.match(b, /R\.weg = function \(sofort\)/); });
