'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), vm = require('vm'), path = require('path'), T = require('three');
const laden = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function versuch() {
  const window = {}, rauch = [], brand = [];
  vm.runInNewContext(laden('auto.js'), {window});
  const U = {
    wolke: (p, v, d, g, farbe) => rauch.push({p,farbe}),
    stelle: b => {b.kern = b.ort.clone(); brand.push(b); return b;}
  };
  const F = window.CITY_FAHREN(T, {player:{pos:new T.Vector3()}, cars:[], zeit:()=>1,
    funken(){}, unfall:()=>U, zurueck:()=>true});
  const c = F.nimm({mesh:new T.Group(), typ:{art:'pkw', breite:1.9, laenge:4.5}}, 0);
  return {c,F,rauch,brand};
}

test('Am stehenden Wagen kommt zuerst Dampf, dann dunkler Rauch und erst bei Motorausfall Feuer',()=>{
  const {c,F,rauch,brand} = versuch();
  const lauf = n => {for(let i=0;i<n;++i)F.schritt(1/60)};
  c.held.schaden=20; lauf(60); assert.equal(rauch.length,0);
  c.held.schaden=32; lauf(60); assert.ok(rauch[0].p.z>1);
  c.held.schaden=82; lauf(60); assert.ok(rauch.at(-1).farbe[0]<rauch[0].farbe[0]);
  assert.equal(brand.length,0);
  c.held.schaden=100; lauf(20); assert.equal(brand.length,0);
  lauf(120); assert.ok(c.kaputt && brand.length===1 && brand[0].brand>.7);
  const x = brand[0].kern.x;
  c.mesh.position.x += 3; lauf(1); assert.ok(Math.abs(brand[0].kern.x-x-3)<1e-5);
  lauf(1500); const n=rauch.length; lauf(120);
  assert.ok(brand[0].weg && !brand[0].brand); assert.equal(brand.length,1); assert.equal(rauch.length,n);
});

test('Entfernte Fahrzeuge lassen keine brennende Motorhaube in der Stadt zurück',()=>{
  for (const weg of ['abgeben','entfernen']) {
    const {F,c,brand}=versuch();
    c.held.schaden=100;
    for(let i=0;i<80;i++)F.schritt(1/60);
    assert.ok(brand[0].brand>.1);
    if(weg==='abgeben') F.lass(c);
    else {c.mesh.position.x = 200; F.schritt(1/60);}
    assert.equal(F.wagen.length,0); assert.ok(brand[0].weg); assert.equal(brand[0].brand,0);
  }
});

test('Beim Verbeulen bleibt die geteilte Karosserie des zweiten Wagens unverändert',()=>{
  const window={};
  vm.runInNewContext(laden('wagen.js'),{window});
  const WG=window.CITY_WAGEN;
  assert.deepEqual([12,13,14].map(k=>WG.V[k].name),['Strada GT','Nordkap','Sillage']);
  const m=new T.Group(), geo=new T.BoxGeometry(1.8,1,4), k=new T.Mesh(geo);
  k.name='Body'; m.add(k); const zweiter=m.clone();
  const alt=geo.attributes.position.array.slice();
  WG.beule(T,m,new T.Vector3(.2,.3,2),new T.Vector3(0,0,-1),.23);
  assert.notEqual(k.geometry, geo); assert.deepEqual(zweiter.children[0].geometry.attributes.position.array,alt);
  assert.ok(k.geometry.attributes.color.array.some(x=>x<.8));
  for (const v of ['normal','position','color']) assert.ok(k.geometry.attributes[v].array.every(Number.isFinite));
});

test('Alte Punkte erhalten einmalig den Rang, die bereits erworbenen Helden-EP zählen einmal',()=>{
  const src=laden('game.js');
  const fn=s=>src.slice(src.indexOf('function '+s+'('), src.indexOf('\n}',src.indexOf('function '+s+'('))+2);
  const init=src.slice(src.indexOf('const altEP = Math.max(zahl(roh.bestPunkte'),src.indexOf('g.baumV = roh.baumV'));
  const check=vm.runInNewContext(fn('teamErfahrung')+'\n'+fn('zahl')+
    '\n(roh=>{const g={heldStand:roh.heldStand,startErfahrung:0};'+init+';return [g,teamErfahrung(g)]})',
    {clamp:(n,a,b)=>Math.max(a,Math.min(b,n))});
  const [g,n]=check({beste:0,punkte:60000,bestPunkte:79000,heldStand:{haupt:{ep:18000},basalt:{ep:7000}}});
  assert.equal(n,79000); assert.equal(g.startErfahrung,54000);
  assert.equal(check(g)[1],79000);
  assert.equal(check({punkte:400,heldStand:{kobalt:{ep:500}}})[1],500);
  assert.doesNotMatch(src,/\bplayer\.score\b/);
  assert.doesNotMatch(laden('index.html'),/id="(?:score|bestScore|punkte|rekord)"/);
  assert.match(laden('index.html'),/id="ruf"/);
});
