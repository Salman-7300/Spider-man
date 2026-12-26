'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {runtime, THREE} = require('./animation-test-runtime.cjs');

function kampf() {
  const r = runtime();
  const e = r.env;
  const lade = (a,b) => {
    const i = r.source.indexOf(a), j = r.source.indexOf(b,i+1);
    assert.ok(i >= 0 && j > i);
    r.run(r.source.slice(i,j));
  };
  Object.assign(e, {enemies:[], cars:[], motMelden:()=>{}, NAHKAMPF:1.05});
  Object.assign(e.player,{onGround:true, state:'ground', facing:0, radius:.45, height:1.75,
    combo:0, comboTimer:0, attackCd:0, rollT:0, stufe:0});
  lade('function kampfFreierWeg(', 'function tryAttack(');
  lade('function schlagSchritt(', 'function updateAnlauf(');
  lade('function nahendeAttacke(', 'function konterVersuch(');
  const gegner = (x,z,werte) => {
    const g = {pos:new THREE.Vector3(x,0,z),...werte};
    e.enemies.push(g);
    return g;
  };
  return Object.assign(e,{gegner});
}

test('Mit Richtung gewinnt der anvisierte Gegner, ohne Richtung bleibt der Fokus', () => {
  const k = kampf(), p = k.player;
  const vorn = k.gegner(0,2.7), rechts = k.gegner(-1,.8);
  k.gegner(0,-.8);
  Object.assign(p,{comboTimer:2,combo:2,ziel:vorn});
  assert.equal(k.kampfZiel(null),vorn);
  assert.equal(k.kampfZiel({x:-1,z:0}),rechts);
  assert.equal(k.kampfZiel({x:1,z:0}),null);
  Object.assign(p,{konterT:1,konterZiel:vorn});
  assert.equal(k.kampfZiel({x:-1,z:0}),vorn);
  vorn.dead = true;
  assert.equal(k.kampfZiel({x:-1,z:0}),rechts);
});

test('Keine Fernwirkung und kein Ersatztreffer bei einem verlorenen Ziel', () => {
  const k = kampf(), g = k.gegner(0,.9);
  k.gegner(.25,.7);
  const a = {tritt:{ziel:g, reichweite:.89}};
  assert.equal(k.schlagZiel(a),g);
  g.iFrames = .1;
  assert.equal(k.schlagZiel(a),null);
  g.iFrames = 0;
  for (const [x,y,z] of [[0,0,1.8],[0,0,-.8],[0,1.4,.8],[.9,0,0]]) {
    g.pos.set(x,y,z);
    assert.equal(k.schlagZiel(a),null);
  }
  g.pos.set(0,0,.9);
  a.tritt.verloren = true;
  assert.equal(k.schlagZiel(a),null);
  a.tritt.verloren = false;
  k.nahkampfZielFrei = () => false;
  assert.equal(k.schlagZiel(a),null);
  assert.equal(k.kampfZiel(null),null);
});

test('Der Konter gehört dem ersten erreichbaren Angreifer und hat klare Zeitgrenzen', () => {
  const k = kampf();
  const a = k.gegner(0,1,{warnT:.25,warnMax:1});
  const b = k.gegner(-2,1,{warnT:.15,warnMax:.5});
  const c = k.gegner(.9,0,{warnT:.01,warnMax:.5,wurfGeplant:true});
  assert.equal(k.nahendeAttacke(true),b);
  b.warnKeinKonter = true;
  assert.equal(k.nahendeAttacke(true),a);
  a.warnT = .451;
  assert.equal(k.nahendeAttacke(true),null);
  assert.equal(k.nahendeAttacke(false),a);
  a.warnT = .45;
  assert.equal(k.nahendeAttacke(true),a);
  a.pos.y = 2;
  c.wurfGeplant = false;
  k.nahkampfZielFrei = e => e !== c;
  assert.equal(k.nahendeAttacke(true),null);
});

test('Ein Pufferplatz merkt nur die letzte Eingabe samt Richtung, auch beim Ausweichen', () => {
  const r = runtime(), e = r.env, p = e.player, log = [];
  const i = r.source.indexOf('function kampfPuffern(');
  r.run(r.source.slice(i,r.source.indexOf('function kampfZiel(',i)));
  Object.assign(e,{HELDENKAMPF:null,ausweichenKuerzen:()=>false,motMelden:()=>{},tryAttack:(typ,dir)=>log.push([typ,dir]),
    webShot:()=>log.push(['web']),uppercut:()=>log.push(['uppercut']),packenUndWerfen:()=>log.push(['griff'])});
  const dir = {x:-1,z:0};
  Object.assign(p,{rollT:.1,attackCd:0});
  for (const art of ['punch','kick','uppercut','web','griff']) {
    p.rollT = .1;
    e.kampfPuffern('punch',null);
    e.kampfPuffern(art,dir);
    e.naechsterAngriff(.05);
    p.rollT = 0;
    e.naechsterAngriff(.05);
    e.naechsterAngriff(.05);
  }
  assert.deepEqual(log,[['punch',dir],['kick',dir],['uppercut'],['web'],['griff']]);
  p.attackCd = .1;
  e.kampfPuffern('web',null);
  p.state = 'swing';
  e.naechsterAngriff(.02);
  assert.equal(p.attackBuffer,null);
});

for (const hz of [30,60,120]) {
  test('Ausfallschritt kommt vor dem Kontakt zum Stehen bei '+hz+' Hz',()=>{
    for (const dist of [1.2,2.7,4.2]) {
      const k = kampf(), p = k.player, g = k.gegner(0,dist);
      const b = {ziel:g,vorlauf:Math.max(0,(dist-1.27)/11.6),reichweite:.89,vor:new THREE.Vector3(0,0,1)};
      const a = {tritt:b,art:'punch',type:'punch',dauer:.32,t:0};
      let stand;
      for(let f=0;f<hz;f++) {
        const dt = 1/hz;
        k.schlagSchritt(a,dt);
        assert.ok(p.vel.length() <= 12.51);
        p.pos.addScaledVector(p.vel,dt);
        if (b.vorlauf>0) b.vorlauf = Math.max(0,b.vorlauf-dt);
        else a.t+=dt/a.dauer;
        if(a.t>=.56) {
          if(!stand) stand = p.pos.clone();
          assert.equal(k.schlagZiel(a),g);
          assert.ok(Math.abs(g.pos.z-p.pos.z-.89)<.01);
          assert.ok(stand.distanceTo(p.pos)<.00001);
        }
      }
      assert.ok(stand);
    }
  });
}

test('Mit dem Rücken am Pfosten ist der Schritt nach vorn frei, zurück bleibt er gesperrt',()=>{
  const k = kampf(), p = k.player;
  const mast = {x0:.45,x1:1.13,z0:-.5,z1:.5,h:5.4,y0:0};
  const z = Math.floor(-k.HASH_O/k.PITCH);
  k.colliderGrid.set(z+','+z,[mast]);
  const frei = (x,z) => k.kampfFreierWeg(p.pos,new THREE.Vector3(x,0,z),p.radius,p.height);
  assert.equal(frei(-.6,.02),1);
  assert.equal(frei(0,.3),1);
  assert.equal(frei(.4,0),0);
});

test('Ein taumelnder Gegner weicht nur in freien Raum zurück, der Standfuß bleibt fest',()=>{
  const r = runtime(), e = r.env;
  const start = r.source.indexOf('function taumelAbstand(');
  r.run(r.source.slice(start,r.source.indexOf('function updateEnemies(',start)));
  const g = {pos:new THREE.Vector3(.5,0,0),vel:new THREE.Vector3(-3,0,0),radius:.38};
  e.kampfFreierWeg = ()=>0;
  e.taumelAbstand(g,1/60);
  assert.equal(g.pos.x,.5);
  e.kampfFreierWeg = ()=>1;
  for(let i=0;i<5;i++) e.taumelAbstand(g,1/60);
  assert.equal(g.pos.x,.73);
  assert.equal(e.player.pos.length(),0);
  assert.equal(g.vel.x,0);
});
