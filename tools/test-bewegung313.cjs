/* Prüfungen zu 3.13: Sechs Arme bleiben sichtbar, Stürze aus gekippter Lage, Karussell, Pfeilhagel, Kräftemessen */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), T = require('three');
global.window = global.window || {}; for (const f of ['entfesselt310', 'bossarena310', 'sturz', 'stufen', 'symbiont', 'finisher']) require('../' + f + '.js');
const V = (...a) => new T.Vector3(...a), lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const leer = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : leer, apply: () => leer });

/* ---------------- Sechs Arme ---------------- */
function mitArbeiter(f) { const alt = global.Worker, post = []; global.Worker = class { postMessage(m) { post.push(m); } }; try { return f(post); } finally { global.Worker = alt; } }
test('Netze, deren Form erst im Shader entsteht, bekommen nie eine Fernfassung', () => mitArbeiter(() => {
  const S = window.CITY_STUFEN({ THREE: T }), szene = new T.Scene(), geo = () => new T.PlaneGeometry(1, 1, 20, 20);
  const normal = new T.Mesh(geo(), new T.MeshBasicMaterial()), form = new T.Mesh(geo(), new T.ShaderMaterial()); form.frustumCulled = false; szene.add(normal, form);
  assert.equal(S.geht, true); S.einzeln(szene, null); assert.equal(S.einzelne, 1, 'nur das normale Netz'); assert.equal(S.offen, 1);
}));
test('Die Rückenarme sind selbst als „immer ganz zeichnen“ markiert', () => {
  const szene = new T.Scene(), S = window.CITY_SYMBIONT(T, { szene, boden: () => 0 }); assert.equal(S.mesh.userData.immer, true); assert.equal(S.mesh.frustumCulled, false); assert.ok(S.mesh.material.isShaderMaterial);
  for (let i = 0; i < 60; i++) S.takt(1 / 60, { darf: true, pos: V(160, 0, 90), facing: 0, knochen: null, angriff: null, kampf: false, auf: i < 48 ? i / 48 : -1, zu: 0 });
  assert.equal(S.mesh.visible, true); const K = S.mesh.material.uniforms.K.value, A = S.mesh.material.uniforms.A.value; assert.ok(K.every((k) => Number.isFinite(k.x + k.y + k.z))); assert.ok(A.every((a) => a.x > .5), 'alle sechs sind ausgefahren');
});
test('Die Arme werden nach der Haltung gerechnet, nicht davor', () => {
  const g = lies('game.js'); for (const X of ['FINISHER.poseHeld(heroVisual);', 'ENTFESSELT310.pose(heroVisual);', 'BOSSARENA310.pose(heroVisual);']) assert.ok(g.includes("symSpaeter313 = true; updateHeroVisual(dt); symSpaeter313 = false; " + X + ' symBild(); return;'), X);
  assert.ok(g.includes('if (!symSpaeter313) symBild();'));
});
test('Beim Verwandeln kreuzen sich die Arme nie, und der Kopf kippt nicht aus dem Bild', () => {
  const q = lies('finisher.js'), i = q.indexOf('const AUSBRUCH = {'), z = q.slice(i, q.indexOf('kamera:', i)); const L = [...z.matchAll(/hl: \[([^\]]+)\], hr: \[([^\]]+)\]/g)]; assert.ok(L.length >= 6);
  for (const [, l, r] of L) { const a = l.split(',').map(Number), b = r.split(',').map(Number); assert.ok(a[1] > .2 && b[1] < -.2, 'links ' + l + ' rechts ' + r); }
  for (const [, h] of z.matchAll(/\bh: \[([^\]]+)\]/g)) assert.ok(Number(h.split(',')[3]) > -.3, 'Rücklage ' + h);
});

/* ---------------- Sturz aus gekippter Lage ---------------- */
function skelett(kipp) {
  const wurzel = new T.Group(), kn = {}, ort = { hips: [0, 1, 0], spine: [0, .1, 0], spine1: [0, .1, 0], spine2: [0, .12, 0], neck: [0, .2, 0], head: [0, .1, 0] }, neu = (n, e, p) => { const b = new T.Bone(); b.position.set(...p); e.add(b); kn[n] = b; return b; };
  let e = wurzel; for (const n of ['hips', 'spine', 'spine1', 'spine2', 'neck', 'head']) e = neu(n, e, ort[n]);
  for (const [s, k] of [['left', 1], ['right', -1]]) { neu(s + 'shoulder', kn.spine2, [k * .08, .12, 0]); neu(s + 'arm', kn[s + 'shoulder'], [k * .10, 0, 0]); neu(s + 'forearm', kn[s + 'arm'], [k * .10, -.18, -.18]); neu(s + 'hand', kn[s + 'forearm'], [0, -.06, .24]); neu(s + 'upleg', kn.hips, [k * .10, -.05, 0]); neu(s + 'leg', kn[s + 'upleg'], [0, -.30, .30]); neu(s + 'foot', kn[s + 'leg'], [0, -.30, -.28]); }
  wurzel.position.y = 3; wurzel.rotation.x = kipp; wurzel.updateMatrixWorld(true); return { wurzel, kn };
}
test('Wer waagerecht in der Luft losgelassen wird, fliegt dorthin, wohin er geworfen wurde', () => {
  const wurf = (kipp, blick) => { const { wurzel, kn } = skelett(kipp), W = window.CITY_STURZ(T, { boden: () => -50, waende: () => [] }), S = W.start(kn, wurzel, { x: 0, z: 1, vx: 0, vy: 3, vz: 12, stoss: 0, hoch: 0, art: 'alle', dreh: 0, blick }); assert.ok(S); const von = S.p[0].clone(); let v = 0; for (let i = 0; i < 18; i++) { W.schritt(S, 1 / 60); v = Math.max(v, S.v[0].length()); } return { d: S.p[0].clone().sub(von), v }; };
  const gerade = wurf(0, 0); assert.ok(gerade.d.z > 3);
  for (const [kipp, blick] of [[1.42, 0], [1.42, Math.PI], [2.6, 0], [2.6, 1.5], [.9, 3.1]]) { const a = wurf(kipp, blick), weg = a.d.distanceTo(gerade.d); assert.ok(weg < .15, `Neigung ${kipp}, Blick ${blick.toFixed(1)}: ${weg.toFixed(2)} m daneben`); assert.ok(a.v < gerade.v * 1.1, `Neigung ${kipp}: ${a.v.toFixed(1)} m/s, wird weggeschleudert`); }
});

/* ---------------- Entfesseln ---------------- */
const gegner = (x, z, o = {}) => { const { wurzel, kn } = skelett(0); wurzel.position.set(x, 0, z); wurzel.updateMatrixWorld(true); return { pos: V(x, 0, z), vel: V(), hp: 300, hpMax: 300, dead: false, facing: 0, onGround: true, state: 'chase', target: 'player', typ: { groesse: 1, standfest: 0 }, hpBar: { g: { visible: true } }, visual: { root: wurzel, knochen: kn, play() {} }, ...o }; };
function entfesselt(held, G, extra = {}) {
  const P = { pos: V(), vel: V(), facing: 0, state: 'ground', onGround: true, iFrames: 0, attack: null, hp: 100 }, flug = [];
  const S = window.CITY_ENTFESSELT310(T, new Proxy({ player: P, enemies: G, szene: new T.Scene(), optik: (f) => f(), held: () => held, nein: () => null, gier: () => .66, boden: () => 0, trifft: () => 1, echt: () => 1 / 60, eingabe: () => null, wandBei: () => null, wackeln: () => 0, faden: () => ({ lege() {}, weg() {} }), hand: (v) => v.set(0, 1, 0), bogenOrt: null, bogen: null, melde() {}, brichAb() {}, schaden: (e, n) => { e.hp -= n; }, flieg: (e, x, y, z) => { flug.push([e, x, y, z]); return true; }, nieder: { ende() {} }, kraft: () => new Proxy({}, { get: () => () => leer }), orkan: () => null, basalt: () => null, wagen: () => false, ...extra }, { get: (t, k) => k in t ? t[k] : leer })); return { S, P, flug };
}
test('Karussell: alle fliegen geschlossen in eine Richtung, von der Kamera weg', () => {
  const G = [0, 1, 2, 3, 4, 5, 6].map((i) => gegner(Math.sin(i * 2.4) * (3 + i * .6), Math.cos(i * 2.4) * (3 + i * .6))), { S, flug } = entfesselt('haupt', G); assert.equal(S.start(), true); for (let i = 0; i < 300 && S.an; i++) S.schritt(1 / 60); assert.equal(S.an, null); assert.equal(flug.length, 7);
  const w = flug.map(([, x, , z]) => Math.atan2(x, z)), m = Math.atan2(w.reduce((a, b) => a + Math.sin(b), 0), w.reduce((a, b) => a + Math.cos(b), 0)), ab = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (const a of w) assert.ok(ab(a, m) < .35, 'einer schert aus: ' + ab(a, m).toFixed(2)); assert.ok(ab(m, .66 + Math.PI) < 1.0, 'nicht zur Kamera: ' + ab(m, .66 + Math.PI).toFixed(2));
});
test('Hundert Pfeile: sie stecken in Knochen, höchstens acht je Gegner, und wandern mit', () => {
  const G = [0, 1, 2, 3, 4, 5, 6].map((i) => gegner(Math.sin(i * 2.4) * (3 + i * .6), Math.cos(i * 2.4) * (3 + i * .6))), { S } = entfesselt('sehne', G); assert.equal(S.start(), true); for (let i = 0; i < 400 && S.an; i++) S.schritt(1 / 60); assert.equal(S.an, null);
  const P = S.pfeile().filter((p) => p.da), fest = P.filter((p) => p.b); assert.ok(P.length > 80, 'nur ' + P.length); assert.ok(fest.length >= 30, 'nur ' + fest.length + ' im Ziel'); for (const e of G) { const n = fest.filter((p) => p.e === e).length; assert.ok(n >= 3 && n <= 8, n + ' in einem Gegner'); } assert.ok(P.every((p) => p.b || p.steckt), 'einer hängt in der Luft');
  const p = fest[0], m = () => V().setFromMatrixPosition(new T.Matrix4().multiplyMatrices(p.b.matrixWorld, p.lokal)), a = m(); p.e.visual.root.position.x += 5; p.e.visual.root.updateMatrixWorld(true); assert.ok(Math.abs(m().x - a.x - 5) < .01);
  const nah = (q) => { let d = 9; for (const k in q.e.visual.knochen) { const o = q.e.visual.knochen[k].getWorldPosition(V()); d = Math.min(d, o.distanceTo(V().setFromMatrixPosition(new T.Matrix4().multiplyMatrices(q.b.matrixWorld, q.lokal)))); } return d; }; for (const q of fest) assert.ok(nah(q) < .45, 'Spitze ' + nah(q).toFixed(2) + ' m neben dem Körper');
  for (let i = 0; i < 60 * 9; i++) S.takt(1 / 60); assert.equal(S.pfeile().length, 0, 'sie verschwinden wieder');
});
test('In der Luft darf die Kamera unter der Figur stehen, danach gilt wieder der Boden', () => {
  const G = [gegner(0, 5), gegner(4, -3), gegner(-4, -2)], { S, P } = entfesselt('sehne', G); S.start(); for (let i = 0; i < 90; i++) S.schritt(1 / 60); assert.ok(P.pos.y > 3.5); const cam = new T.PerspectiveCamera(60, 1.6, .1, 500), am = []; cam.position.set(0, 2, 8); for (let i = 0; i < 40; i++) S.kamera(cam, (a, b) => { am.push(P.onGround); return 1; }, 1 / 60);
  assert.ok(am.length && am.every((x) => x === false)); assert.equal(P.onGround, true); assert.ok(cam.position.y < P.pos.y); const blick = V(P.pos.x, P.pos.y + 1, P.pos.z).project(cam); assert.ok(Math.abs(blick.x) < .9 && Math.abs(blick.y) < .95 && blick.z < 1, 'sie ist im Bild');
});

/* ---------------- Kräftemessen ---------------- */
test('Kräftemessen: Held und Boss fassen dieselben zwei Punkte, egal wie groß der Boss ist', () => {
  for (const gr of [1.05, 1.35, 1.6]) {
    const alt = global.document, el = () => new Proxy({ style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, children: [0, 1, 2].map(() => ({ textContent: '', innerHTML: '', append() {}, style: {}, children: [] })), append() {}, appendChild() {} }, { get: (t, k) => k === 'firstChild' ? t.children[0].k || (t.children[0].k = { children: [0, 1, 2].map(() => ({ append() {}, style: {} })) }) : k in t ? t[k] : k === 'querySelector' ? () => el() : undefined, set: (t, k, v) => { t[k] = v; return true; } });
    const kette = { style: {}, children: [], firstChild: { children: [{ append() {} }, { append() {} }, { append() {} }] } }; kette.children = [kette.firstChild, { children: [{ style: {} }, {}, { style: {} }] }]; Object.assign(kette, { classList: { toggle() {} }, append() {}, appendChild() {} }); kette.style.setProperty = () => {};
    global.document = { createElement: (n) => n === 'div' ? kette : el(), body: el(), head: el(), getElementById: () => el() };
    try {
      const fest = { held: null, boss: null }, vis = (wer) => ({ root: new T.Group(), play() {}, handForm() {}, marionette(A, ort, yaw, g) { fest[wer] = [A.hl, A.hr].map((h) => V(ort.x + (Math.sin(yaw) * h[0] + Math.cos(yaw) * h[1]) * g, ort.y + h[2] * g, ort.z + (Math.cos(yaw) * h[0] - Math.sin(yaw) * h[1]) * g)); } });
      const P = { pos: V(2, 0, 3), vel: V(), facing: 0, hp: 190, iFrames: 0, dead: false, onGround: true }, b = { pos: V(0, 0, 0), vel: V(), hp: 1000, hpMax: 1000, boss: true, bossName: 'ENFORCER', bossPhase: 0, dead: false, facing: 0, onGround: true, state: 'chase', target: 'player', typ: { groesse: gr }, hpBar: { g: { visible: true } }, visual: vis('boss') };
      const S = window.CITY_BOSSARENA310(T, new Proxy({ player: P, enemies: [b], szene: new T.Scene(), optik: (f) => f(), zeit: () => 1, film: () => false, leiste() {}, boden: () => 0, trifft: () => 1, wandBei: () => null, koerper() {}, brichAb() {}, schaden() {}, melde() {}, sagt() {}, welt() {}, heber: { nahe: () => null, takt() {} }, hud: () => ({ appendChild() {}, append() {} }), leicht: () => 1, heldBild: () => ({ name: 'SALTO', farbe: 0x2fe0c0 }), schlagTaste: () => 'KLICK' }, { get: (t, k) => k in t ? t[k] : leer }));
      S.beginneProbe(b); const held = vis('held'); for (let i = 0; i < 70; i++) { if (i % 12 === 0) S.zapp(); S.heldSchritt(1 / 60); S.pose(held); S.fuehrt(b, 1 / 60); }
      assert.ok(S.probe, 'läuft noch'); const d = (a, c) => a.distanceTo(c), H = fest.held, B = fest.boss, weit = Math.max(Math.min(d(H[0], B[0]), d(H[0], B[1])), Math.min(d(H[1], B[0]), d(H[1], B[1]))); assert.ok(weit < .28, `Größe ${gr}: Hände ${weit.toFixed(2)} m auseinander`); assert.ok(Math.abs(H[0].y - B[0].y) < .05 && Math.abs(H[1].y - B[1].y) < .05, 'gleiche Höhe');
    } finally { global.document = alt; }
  }
});
