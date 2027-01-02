'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const T = require('three');
const datei = f => path.resolve(__dirname, '..', f), lies = f => fs.readFileSync(datei(f), 'utf8');
const V = (...a) => new T.Vector3(...a);
const fenster = {THREE:T}, env = {window:fenster, THREE:T};
const klemm = (v,m=0,M=1) => Math.min(M,Math.max(m,v));
const weich = x => klemm(x)**2*(3-2*klemm(x));
for(const file of ['atem175','impuls175','film','introbuch'])vm.runInNewContext(lies(file+'.js'), env, {filename:file});
const film = fenster.CITY_FILM(T,{player:{pos:V()},enemies:[],SFX:{}});
fenster.CITY_INTROBUCH.setzeHaltung(film.HALTUNG);
const B = fenster.CITY_INTROBUCH(T,{V,klemm,weich});
function position(n,t) {
  const z = B.szenen.find(z => z.ab<=t && t<z.bis);
  const gelenk = {rotateX:r=>assert.ok(Number.isFinite(r))};
  const v = {root:new T.Group(), knochen:new Proxy({}, {get:()=>gelenk}), marionette(p,x,w){
    for(const a of [p.h,p.s,p.k,p.hl,p.hr,p.fl,p.fr,x.toArray(),[w]])assert.ok(a.every(Number.isFinite),n+' @ '+t);
    this.root.position.copy(x);
  }};
  z.stellt[n](v,t-z.ab,{t});
  return v.root.position;
}

test('Die Rettung ist lückenlos und sämtliche Posen sind berechenbar',()=>{
  let t=0, events=-1;
  for(const z of B.szenen){
    assert.equal(z.ab,t);
    assert.ok(z.bis>t && z.kamera.fov.every(x=>x>=25 && x<90));
    for(const n of Object.keys(z.stellt||{})){
      for(const dt of [0,.5,.999])position(n,t+(z.bis-t)*dt);
    }
    t=z.bis;
  }
  assert.equal(t,B.dauer);
  for(const [t,f] of B.ereignis){
    assert.ok(t>=events && t<B.dauer);
    assert.equal(typeof f,'function'); events=t;
  }
});

test('Mira bleibt bis zur Türöffnung drinnen, überquert die Schwelle und erreicht Salto',()=>{
  for(const t of [2,6,11,22.9,24.7,30,37,43.4,47,51,54.1])assert.ok(position('mira',t).z<-.5);
  let z=-2;
  for(let i=0;i<125;i++){
    const p=position('mira',54.8+i/60);
    assert.ok(p.z>=z-1e-6 && (Math.abs(p.z)>.4 || Math.abs(p.x)<.36));
    z=p.z;
  }
  assert.ok(z>1.5);
  const abstand=position('mira',61).distanceTo(position('salto',61));
  assert.ok(abstand>.29 && abstand<.5);
});

test('Alle Filmstimmen enthalten die vollständigen Worte der zugehörigen Rolle und einen eigenen Opus-Clip',()=>{
  const text=JSON.parse(lies('stimmen.js').match(/const bahnText = (.*?);/s)[1]);
  const ton=fs.readFileSync(datei('assets/ton/bahn164.bin'));
  const saetze=Object.values(text).flat().sort((a,b)=>a[0]-b[0]);
  let pos=0, ende=0;
  for(const [a,b] of saetze){
    assert.equal(a,pos);
    assert.equal(ton.toString('ascii',a,a+4),'OggS');
    assert.ok(ton.subarray(a,a+128).includes('OpusHead'));
    pos+=b;
  }
  assert.equal(pos,ton.length);
  assert.equal(saetze.length,B.text.length);
  for(const [t,d,name,,wort] of B.text){
    const rolle=name==='SALTO'?'haupt':name.toLowerCase();
    const s=text[rolle].find(q=>q[3]===wort);
    assert.ok(s,wort); assert.ok(t>=ende-.01 && Math.abs(d-s[2])<.15,wort);
    ende=t+s[2];
  }
});

function fuhrpark(){
  // Nur die 2D-Drucke für den Kofferaufbau werden hier nicht gerendert.
  const ctx=new Proxy({}, {get:(obj,key)=>obj[key]||(()=>({addColorStop(){}}))});
  env.document={createElement:()=>({getContext:()=>ctx})};
  for(const f of ['karosse','wagen','city-visuals'])vm.runInNewContext(lies(f+'.js'),env,{filename:f});
  return fenster.WEB_HERO_VISUALS;
}

test('Sitz und Lenkrad aller 15 Pkw liegen unter dem Dach. Die Geometrie enthält keine ungültigen Punkte',()=>{
  const pool=fuhrpark();
  for(let i=0;i<15;i++){
    const auto=pool.createCar(0x129cea,i), {seat,wheel,roof}=auto.userData.cockpit;
    assert.ok(seat.y<wheel.y && wheel.y<roof && wheel.z-seat.z>.26, 'Variante '+i);
    auto.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),'Variante '+i+' '+m.name)});
  }
});

test('Das Lkw-Fahrerhaus lässt die Rückenlehne und den Oberkörper auf beiden Seiten frei',()=>{
  const truck=fuhrpark().createTruck({art:'lkw',laenge:6.4,breite:2.4},0xfdfdfd);
  const {seat,wheel,floor}=truck.userData.cockpit;
  assert.equal(seat,truck.userData.fahrerSitz);
  assert.ok(floor<seat.y-.38 && wheel.y>seat.y && wheel.z>seat.z);
  const body=truck.getObjectByName('Body');
  truck.updateMatrixWorld(true);
  for(const s of [-1,1]){
    for(const y of [seat.y,seat.y+.14,seat.y+.4,seat.y+.61]){
      const ray = new T.Raycaster(V(s*seat.x,y,seat.z-.27),V(0,0,1),0,.58);
      body.material.side=T.DoubleSide;
      assert.equal(ray.intersectObject(body).length,0,'Karosserie durch Sitz bei '+y);
    }
  }
});

test('Filmkulisse räumt Geometrie, Telefon und Tor auf und lässt die Stadt bestehen',()=>{
  fuhrpark();
  vm.runInNewContext(lies('nachtlinie.js'),env);
  const szene=new T.Scene(),stadt=new T.Group();
  szene.add(stadt);
  for(const t of [6.8,43.48,55.6,71.2]){
    const f=B.aufbau({szene}),z=B.szenen.find(z=>t<z.bis)||B.szenen.at(-1);
    const A={Z:z,B,t,figs:{}};
    f.bild(A,new Set()); f.nachPose(A);
    if(t===55.6)assert.ok(f.tor[0].position.x<-3 && B.route(t).tuer===1);
    if(t===6.8)assert.equal(f.tor[0].position.x,-1.52);
    f.weg();
    assert.equal(szene.children.length,1);
    assert.equal(szene.children[0],stadt);
  }
});

test('Vorspann spielt alle 15 Rollenbeiträge unabhängig von der großen Sprachdatei',async()=>{
  const window={}, requests=[], sounds=[], dekodiert=[];
  const data=fs.readFileSync(datei('assets/ton/bahn164.bin'));
  const fetch=async u=>{ requests.push(u); return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.length)} };
  const ctx={currentTime:0,decodeAudioData:async q=>{dekodiert.push(q.byteLength);assert.equal(Buffer.from(q).toString('ascii',0,4),'OggS');return {duration:1}},
    createGain:()=>({gain:{setTargetAtTime(){}},connect(){}}),
    createBufferSource:()=>({playbackRate:{},connect(){},start(){sounds.push(this.buffer)},stop(){}})};
  vm.runInNewContext(lies('stimmen.js'),{window,fetch});
  const k=window.CITY_STIMMEN({SFX:{kontext:()=>ctx,stumm:()=>false,pegel:()=>1,ziel:()=>({})}});
  await Promise.all([k.vorspann(),k.vorspann()]);
  assert.equal(requests.length,1);
  assert.match(requests[0],/bahn164\.bin/);
  assert.equal(k.da,false);
  assert.equal(dekodiert.length,B.text.length);
  for(const [,d,n,,text] of B.text){
    assert.ok(Math.abs(k.film(n,text)-d)<.15,n);
    await new Promise(resolve=>setImmediate(resolve));
    k.takt(d+.5,{});
  }
  assert.equal(k.zaehler.fehlt,0); assert.equal(sounds.length,15);
  assert.equal(k.spricht(),false);
});

test('Rettungswagen und Stadtbus haben ein Fahrpult und gültige Sitzpunkte',()=>{
  const pool=fuhrpark(), wagen=pool.createAmbulance(),bus=pool.createBus({art:'bus',laenge:9.1,breite:2.4},0x234567);
  assert.equal(wagen.userData.fahrerSitz,wagen.userData.cockpit.seat);
  assert.ok(wagen.userData.cockpit.wheel.z>wagen.userData.fahrerSitz.z+.35);
  assert.equal(bus.userData.sitzplaetze.filter(p=>p.fahrer).length,1);
  for(const a of [wagen,bus])a.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),m.name)});
});
test('Die Weiche verriegelt nach dem Hub, vor dem ersten Wagen und vor dem Kreuzen beider Zugfronten',()=>{
  let kreuzung=0, weiche=0, alt=B.route(0);
  for(let i=1;i<=63*60;i++){
    const t=i/60,r=B.route(t),u=B.wagen(r,1),h=B.wagen(r,2);
    assert.ok(r.a>=alt.a && r.b<=alt.b,'Fahrtrichtung');
    assert.ok(Math.abs(Math.hypot(u.x-h.x,u.z-h.z)-11.6)<.0003,'Abstand der Wagen bei '+t);
    assert.ok(r.tuer===0 || r.a===alt.a,'Tür während der Fahrt');
    if(r.weiche>0)assert.equal(r.hub+0,0);
    if(u.z!==-1.42)assert.equal(r.weiche,1);
    if(!weiche&&r.weiche===1)weiche=t;
    if(alt.b>alt.a && r.b<=r.a)kreuzung=t;
    // Durchgehende Prüfung entlang beider Wagen, einschließlich der
    // Innenseite der Kurve und der beiden Filmfiguren auf den Zugfronten.
    if(r.b-r.a<5){
      for(const q of [u,h])for(let j=-1;j<=12;j++){
        const d=j*.96, x=q.x-d*Math.cos(q.w), z=q.z+d*Math.sin(q.w);
        if(x<r.a+2.42)assert.ok(Math.abs(z+1.42)>3.27,'Freiraum bei '+t);
      }
    }
    alt=r;
  }
  assert.ok(weiche>47.36&&weiche<48.49);
  assert.ok(kreuzung>50&&kreuzung<53);
  assert.deepEqual([alt.hub+0,alt.strom,alt.weiche,alt.tuer],[0,0,1,1]);
});

test('Beide Wagen nehmen Personen mit, der Pfeil erreicht den Schalter, die Brücke bleibt angehoben',()=>{
  fuhrpark();
  vm.runInNewContext(lies('nachtlinie.js'),env);
  const szene=new T.Scene();
  const fahrgast=i=>({root:new T.Group(),marionette(p,x,w){
    this.root.position.copy(x);this.root.rotation.y=w;this.root.visible=true;
    assert.ok([w,...x.toArray(),...p.h].every(Number.isFinite));
  }});
  const f=B.aufbau({szene,fahrgast});
  const zeige=t=>{
    const A={B,Z:B.szenen.find(z=>t<z.bis),t,figs:{}};
    f.bild(A,new Set()); f.nachPose(A);
  };
  zeige(6.76);
  assert.equal(f.gaeste.filter(v=>v.root.visible).length,5);
  zeige(31.3);
  assert.equal(f.gaeste.filter(v=>v.root.visible).length,11);
  assert.ok(f.gaeste.slice(0,5).every(v=>v.root.position.x<B.route(31.3).a));
  assert.ok(f.gaeste.slice(5).every(v=>v.root.position.x>B.route(31.3).b));
  zeige(43.6);assert.ok(f.bruecke.position.y<-2);
  zeige(47.59);assert.ok(f.pfeil.visible&&f.pfeil.position.x>5);
  zeige(47.86);assert.ok(f.pfeil.position.x>11.5);
  zeige(48.4);assert.equal(f.signal.material.color.getHex(),0x26ff94);
  zeige(52);assert.equal(f.bruecke.position.y+0,0);
  assert.ok(f.gelbZug[0].position.z<f.blauZug[0].position.z-5);
  f.root.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),m.name)});
  f.weg();assert.ok(f.gaeste.every(v=>!v.root.visible));assert.equal(szene.children.length,0);
});
