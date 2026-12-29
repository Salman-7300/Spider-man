'use strict';
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const P = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(P, f), 'utf8'), THREE = require('three');
function baue(offen = ['haupt', 'kobalt', 'orkan', 'sehne', 'basalt'], x = {}) {
  const w = {}; vm.runInNewContext(lies('wechsel.js'), { window: w, Math, Promise, Set, Number });
  const p = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), facing: 0, onGround: true, state: 'ground', iFrames: 0 }, G = [], log = [], einst = {};
  const LISTE = ['haupt', 'kobalt', 'orkan', 'sehne', 'basalt'].map((id) => ({ id, name: id.toUpperCase(), farbe: 0xffffff })), H = { LISTE, jetzt: 'haupt', held: (id) => LISTE.find((h) => h.id === id), offen: (id) => offen.includes(id), fertig: () => true, waehle: (id) => { H.jetzt = id; return Promise.resolve(true); } };
  const A = { kugel() {}, welle() {}, spritzer() {}, stosse(e) { e.gestossen = true; } }, K = { A, blitz() { log.push('blitz'); }, vomHimmel() {}, helferin: { pfeil() {}, klang: { schuss() {}, seil() {} } } }, bild = { auftritt() { log.push('auftritt'); }, finale() { log.push('finale'); }, streut() {} };
  const HF = { an: null, schlaegt: false, frei: () => !!HF.an, figur: () => ({}), lade() {}, geh() { HF.an = null; }, schein: () => ({ K }), kraft: () => K, bild: () => bild, satz(F, n, d, h, f) { F.pos.copy(n); if (f) f(); }, uebernimmFrei(id, ort, y, bleibt, z) { HF.an = { id, pos: ort.clone(), vel: new THREE.Vector3(), bleibt, z, v: {} }; log.push('hilft ' + id + ' ' + bleibt); return true; } };
  const schaden = (e, d, art) => { const f = S.staerke(e, d, art, false); e.hp -= d * f; e.letzt = f; S.treffer(d * f, e.hp <= 0); if (e.hp <= 0) e.dead = true; };
  const S = w.CITY_WECHSEL(THREE, Object.assign({ player: p, enemies: G, SFX: {}, helden: H, helfer: () => HF, visual: () => ({ knochen: {}, root: new THREE.Group() }), einst, speichern() {}, melde: (t) => log.push(t), boden: () => 0, frei: () => true, brichAb() {}, schaden, naehe: () => Promise.resolve([]), hochladen() {}, faden() {}, netz() {}, staub() {}, bruch() {}, ruck() {}, halt() {}, zeitlupe() {}, heldSchlag() {}, kraft2: () => 1, punkte: (n, t) => log.push(t), versteckt: new Set(), sprich: (id, t) => log.push(id + ': ' + t), kampf: () => G.some((e) => !e.dead), ruhig: () => false, nein: () => null }, x));
  const feind = (x, z, mehr) => { const e = Object.assign({ pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), hp: 100, hpMax: 100, state: 'chase', target: 'player', typ: {} }, mehr); G.push(e); return e; };
  const lauf = (s) => { for (let i = 0; i < s * 60; i++) { S.fuehrt(1 / 60); S.takt(1 / 60, 1 / 60); } };
  return { S, H, HF, G, p, log, einst, feind, lauf, schaden, w };
}
const ruhe = () => new Promise((r) => setTimeout(r, 5));
test('X: der Partner uebernimmt, der Alte hilft weiter, Pause dazwischen', async () => {
  const B = baue(['haupt', 'kobalt']), e = B.feind(0, 5), f = B.feind(30, 5); assert.equal(B.S.partner(), 'kobalt'); B.S.taste(true); B.S.taste(false); await ruhe(); assert.equal(B.H.jetzt, 'kobalt'); assert.ok(B.log.includes('hilft haupt 9')); assert.equal(B.S.partner(), 'haupt');
  B.lauf(.8); assert.ok(e.hp < 100 && f.hp === 100, 'nur wer daneben steht'); assert.ok(B.p.pos.distanceTo(e.pos) < 2 && B.p.pos.distanceTo(e.pos) > 1); assert.ok(!B.S.wechsle(), 'Pause'); B.lauf(4); assert.ok(B.S.wechsle()); await ruhe(); assert.equal(B.H.jetzt, 'haupt');
});
test('X halten waehlt den naechsten Partner und wechselt nicht', async () => { const B = baue(); B.S.taste(true); B.lauf(.5); B.S.taste(false); await ruhe(); assert.equal(B.H.jetzt, 'haupt'); assert.equal(B.S.partner(), 'orkan'); assert.equal(B.einst.partner, 'orkan'); });
test('Ohne zweiten Helden und bei Sperre passiert nichts', async () => { const B = baue(['haupt']); assert.ok(!B.S.wechsle()); const C = baue(undefined, { nein: () => 'Steig erst aus' }); assert.ok(!C.S.wechsle()); assert.ok(C.log.includes('Steig erst aus')); });
test('Duo-Angriff: erst bei vollem Balken, trifft alle, Boss faellt nicht um', async () => {
  const B = baue(['haupt', 'kobalt']), l = [B.feind(0, 5), B.feind(2, 6), B.feind(-2, 6)], boss = B.feind(1, 8, { boss: true, hp: 1500, hpMax: 1500 }); assert.ok(!B.S.duo()); B.S.balken = 1; assert.ok(B.S.duo()); B.lauf(3.9); assert.ok(!B.S.D); assert.ok(l.every((e) => e.hp < 40 && e.gestossen)); assert.ok(boss.hp > 1200 && boss.hp < 1500); assert.ok(B.S.balken < .2); assert.ok(B.log.includes('finale') && B.log.includes('Duo: Netz und Nova')); assert.equal(B.HF.an.z, 'kampf');
});
test('Jeder Treffer fuellt den Balken, Hilfe nur halb so viel', () => { const B = baue(), e = B.feind(0, 2, { hp: 9999 }); B.S.treffer(20, false); const a = B.S.balken; B.HF.schlaegt = true; B.S.treffer(20, false); assert.ok(a > .03 && B.S.balken - a < a * .6); for (let i = 0; i < 80; i++) B.S.treffer(20, false); assert.equal(B.S.balken, 1); assert.ok(e); });
test('Staerken: Luft, Abstand, Gruppe, Ahnungslose, Schwere', () => {
  const B = baue(), nah = B.feind(0, 2), k = (e) => B.S.staerke(e, 10, 'punch', false); assert.equal(k(nah), 1); B.p.onGround = false; assert.ok(k(nah) > 1.3); B.p.onGround = true;
  B.H.jetzt = 'kobalt'; const fern = B.feind(0, 20); assert.equal(k(nah), 1); assert.ok(k(fern) > 1.3); B.H.jetzt = 'basalt'; const schwer = B.feind(3, 2, { typ: { standfest: .85 } }); assert.equal(k(nah), 1); assert.ok(k(schwer) > 1.4);
  B.H.jetzt = 'sehne'; assert.equal(k(nah), 1); const still = B.feind(9, 9, { state: 'idle', target: null }); assert.equal(k(still), 2); assert.ok(B.S.leise); k(nah); assert.ok(!B.S.leise); assert.equal(B.S.staerke(still, 10, 'kick', true), 1);
  B.HF.schlaegt = true; B.H.jetzt = 'haupt'; B.p.onGround = false; assert.equal(k(nah), 1, 'die Hilfe zaehlt nicht');
});
test('ORKANs Schlag springt auf zwei weitere ueber, aber nicht endlos', () => { const B = baue(), l = [0, 1, 2, 3, 4].map((i) => B.feind(i, 3)); B.H.jetzt = 'orkan'; B.schaden(l[0], 20, 'punch'); assert.equal(l.filter((e) => e.hp < 100).length, 3); assert.equal(l[1].hp, 92); });
test('Zehn Paare, alle Rufe vertont', () => {
  const { w } = baue(), N = w.CITY_WECHSEL.NAMEN; assert.equal(Object.keys(N).length, 10); assert.equal(new Set(Object.values(N)).size, 10); const nur = (t) => t.toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim(), J = JSON.parse(lies('assets/ton/stimmen.json')).stimmen;
  // Die Aufnahmen ab 1.62 liegen im neuen Paket. Jede referenzierte
  // Zeile muss auf einen echten, in den Paketgrenzen liegenden Opus-Clip zeigen.
  const ensemble = JSON.parse(lies('stimmen.js').match(/const texte = (\{[\s\S]*?\});/)[1]);
  const ton = fs.readFileSync(require('node:path').join(__dirname, '../assets/ton/ensemble162.bin'));
  for(const [id,clips] of Object.entries(ensemble))for(const [ab,n,d,t] of clips){
    assert.ok(n>0 && ab>=0 && ab+n<=ton.length && d>0);
    assert.equal(ton.toString('ascii',ab,ab+4),'OggS');
    J[id][t]=[ab,n,d];
  }
  for (const art of Object.values(w.CITY_WECHSEL.RUFE)) for (const [id, l] of Object.entries(art)) { const da = new Set(Object.keys(J[id]).map(nur)); for (const t of l) assert.ok(da.has(nur(t)), id + ': ' + t); }
});

test('Zehn Duos, zehn Inszenierungen. Beide Rollen erreichen das Finale ohne doppelte Treffer.', () => {
  const ids = ['haupt','kobalt','orkan','sehne','basalt'], namen = new Set();
  for (const a of ids) for (const b of ids) {
    if (a===b) continue;
    const szene=new THREE.Scene(), B=baue([a,b],{szene});
    B.H.jetzt=a;
    const e=B.feind(0,5);
    B.S.balken=1;
    assert.ok(B.S.duo()); namen.add(B.S.D.name);
    B.lauf(1.81); B.S.haende();
    assert.equal(B.S.D.mit,b);
    const spur=szene.getObjectByName('Duo · Kraftlinien');
    assert.ok(spur.visible && spur.geometry.drawRange.count>0);
    assert.ok(spur.geometry.attributes.position.array.every(Number.isFinite));
    B.lauf(1.65); B.S.haende();
    assert.equal(B.log.filter(x=>x==='finale').length,1);
    assert.ok(!B.S.D && !spur.visible && e.hp<100);
  }
  assert.equal(namen.size,10);
});
test('Netzfasern folgen dem Durchhang, bleiben endlich und verwenden den Puffer erneut', () => {
  const w={}; vm.runInNewContext(lies('netz.js'),{window:w});
  const g=new THREE.Group(), fach=w.CITY_GEFLECHT(THREE,g), geo=fach.m.geometry;
  const oben=new THREE.Vector3(0,20,0), unten=new THREE.Vector3();
  fach.stelle(unten,oben,(v,t)=>v.set(4*t*(1-t),20*t,0));
  const pos=geo.attributes.position;
  assert.ok(fach.m.visible && geo.drawRange.count<=pos.count);
  assert.ok(pos.array.every(Number.isFinite)); assert.ok(pos.array.some((x,i)=>i%3===0 && x>.9));
  fach.stelle(unten,unten);assert.ok(!fach.m.visible);
  fach.stelle(unten,oben);assert.equal(g.children.length,1);assert.equal(geo.attributes.position,pos);
});

test('X am Dachrand prueft auch den Ersatzplatz und bleibt oben', async () => {
  for (const id of ['haupt','kobalt','orkan','basalt','sehne']) {
    const B = baue([id==='haupt'?'basalt':'haupt',id], {
      boden: (x,z) => z > .45 || x > .45 ? .25 : 32.37
    });
    B.p.pos.y=32.37;
    assert.ok(B.S.wechsle()); await ruhe();
    assert.equal(B.S.E.nach.y,32.37,id);
    B.lauf(1); assert.equal(B.p.pos.y,32.37,id);
  }
});
test('X weicht Verkehr aus und bleibt bei ganz belegtem Platz am Start', async () => {
  for(const gesperrt of [false,true]) {
    const B=baue(['haupt','kobalt'],{standFrei:(x,y,z)=>!gesperrt && x<-.55});
    assert.ok(B.S.wechsle()); await ruhe();
    B.lauf(1);
    assert.ok(gesperrt ? B.p.pos.length()===0 : B.p.pos.x<-.55);
  }
});
test('2.1 – vor dem ersten X nur das aktuelle Paar vorbereiten', async()=>{
  const geladen=[], B=baue(undefined,{naehe:async id=>{geladen.push(id);return []}});
  B.lauf(.24);await ruhe(); B.lauf(1);
  assert.deepEqual(geladen,['kobalt']);
  B.S.naechster(); B.lauf(.04);await ruhe();
  assert.deepEqual(geladen,['kobalt','orkan']);
  assert.equal(B.H.jetzt,'haupt');
});
test('2.1 – gleichzeitiges Laden, kein Rücksprung zum alten Standort',async()=>{
  let fertig,gestartet=false;
  const B=baue(undefined,{naehe:async()=>{gestartet=true;return []}});
  B.HF.figur=()=>null;
  B.HF.lade=()=>new Promise(r=>{fertig=r});
  B.S.taste(true);B.S.taste(false);
  assert.ok(gestartet);assert.equal(B.H.jetzt,'haupt');
  B.p.pos.x=8;fertig(null);await ruhe();
  assert.equal(B.S.E.von.x,8);
});
test('2.1 – Basalt endet an der Oberfläche, Sehne schließt die Rolle ab',async()=>{
  for(const id of ['basalt','sehne','kobalt','haupt','orkan']){
    const B=baue(['haupt',id==='haupt'?'kobalt':id]);if(id==='haupt')B.H.jetzt='kobalt';
    assert.ok(B.S.wechsle());await ruhe();
    const E=B.S.E;assert.equal(E.id,id);
    E.t=E.vor+E.d-.00001;
    const root=new THREE.Group();root.position.copy(B.p.pos);
    B.S.nachBild({root});
    assert.ok(root.position.distanceTo(E.nach)<.002,id);
  }
});

test('Kamerafahrt lässt Verkehr und Figuren im Vordergrund sichtbar', () => {
  const auto = new THREE.Group(), gast = new THREE.Group(), cam = new THREE.PerspectiveCamera();
  const { S, HF, p, feind } = baue(undefined, { wagen: () => [auto], versteckt: new Set(), kraft2: () => 1 });
  cam.position.copy(p.pos).add(new THREE.Vector3(0, 2, 5));
  auto.position.copy(p.pos).add(new THREE.Vector3(0, 1, 2));
  gast.position.copy(auto.position);
  HF.an = { visual: { root: gast }, pos: gast.position };
  const gegner = new THREE.Group();
  gegner.position.copy(gast.position);
  feind(0, 2, { visual: { root: gegner } });
  S.nah = { t: 0, d: 1 };
  for (let i = 0; i < 60; i++) {
    S.kamera(cam, () => {}, 1/60);
    assert.ok(auto.visible && gast.visible && gegner.visible);
    assert.ok(Number.isFinite(cam.fov));
  }
});
