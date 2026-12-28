'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const T=require('three'),{CITY_VIERTEL190:ort,CITY_LESE190:lesen}=require('../viertel190.js');
const datei=name=>fs.readFileSync(path.resolve(__dirname,'..',name+'.js'),'utf8');
const spiel=datei('game'),V=(...v)=>new T.Vector3(...v);
test('Pro Held sechs verschiedene Folgen plus bisherige Standardfolge',()=>{
  const p={},h=new Function('player','heroVisual','KRAFT',spiel.slice(spiel.indexOf('const pulsFolgen ='),spiel.indexOf('function tryAttack(type'))+';return pulsSchlag')(p,{hatClip:()=>true},{});
  for(const id of ['haupt','kobalt','orkan','sehne','basalt']){
    const alle=new Set();
    for(let n=0;n<8;n++){
      const zug=[];
      for(let j=0;j<6;j++){
        const a=h(id,'punch',j,null);
        if(n===0||n===7){assert.equal(a,null);break}
        zug.push(a.art);assert.ok(a.ziel>=.25&&a.ziel<.8);
        if(a.finisher){assert.equal(j,id==='haupt'?5:4);alle.add(zug.join(' '));break}
      }
    }
    assert.equal(alle.size,6,id);
  }
});
test('Nach zwei erkannten Angriffen ist die andere Seite offen. Vergessen und Trainingsschutz',()=>{
  const e={},faust={art:'punch'},haken={art:'hook2'};
  assert.deepEqual([0,.42,.86,1.28].map(t=>lesen(e,faust,t)),[0,0,1,1.4]);
  assert.ok(lesen(e,haken,1.6)<0);assert.equal(lesen(e,haken,4.7),0);
  for(const key of ['training','boss','miniBoss']){
    const figur={[key]:true};
    for(let j=0;j<4;j++)assert.equal(lesen(figur,faust,j),0);
    assert.ok(!figur.muster190);
  }
});
test('Ein Kampf auf einem Dach schreckt weder unten noch in der U-Bahn',()=>{
  const v=ort(),e={pos:V(3,14,2)};
  const ab=spiel.indexOf('function nearestThreatTo(');
  const fn=new Function('enemies','BEZIRK190',spiel.slice(ab,spiel.indexOf('\n}',ab)+2)+';return nearestThreatTo')([e],v);
  assert.equal(fn(V(3,0,2),8),null);assert.equal(fn(V(3,14,2),8),e);
  v.melde('brand',V(2,1.4,1),2,11,1);
  assert.equal(fn(V(3,-6,2),8),null);assert.equal(fn(V(3,0,2),8).art,'brand');
  v.takt(3.2);assert.equal(fn(V(3,0,2),8),null);
});
test('Stopp vor Wrack. Keine Bremsung dahinter, auf anderer Ebene oder im Einsatz',()=>{
  for(const axis of ['x','z'])for(const dir of [-1,1]){
    const v=ort(),c={axis,dir,mesh:{position:V()}},x=V();x[axis]=dir*5;
    v.melde('brand',x,1,8,2);assert.equal(v.tempo(c,14,1.1),0);
    assert.equal(v.tempo({...c,notfall:true},14,1.1),14);
    assert.equal(v.tempo({...c,dir:-dir},14,1.1),14);
    c.mesh.position.y=8;assert.equal(v.tempo(c,14,1.1),14);c.mesh.position.y=0;
    c.mesh.position[axis==='x'?'z':'x']=7;assert.equal(v.tempo(c,14,1.1),14);
    v.takt(4);assert.equal(v.liste.length,0);
  }
});
test('Gefahren sind lokale Momentaufnahmen und bleiben begrenzt',()=>{
  const v=ort(),p=V(2,0,1);v.melde('kampf',p,0,9,1);
  p.y=32;assert.equal(v.liste[0].pos.y,0);
  for(let n=0;n<100;n++)v.melde('kampf',V(5*n,0,0),n*.01,9,1);
  assert.equal(v.liste.length,12);v.takt(3);assert.equal(v.liste.length,0);
});
function fx(){
  const env={window:{}};vm.runInNewContext(datei('funken190'),env);
  const s=new T.Scene(),v=ort(),p={pos:V()},c=new T.PerspectiveCamera();c.position.set(1,2,-6);
  const f=env.window.CITY_FEST190(T,s,v,x=>x>1? -9 : 0);
  return {s,v,f,bild:(t,k,id='orkan',e=1,aus=false,feuer=[])=>f.bild(t,e,id,p,k,c,feuer,aus,'hoch',false)};
}
test('Effekte aus unterdrückt die Darstellung und erhält die Reaktion der Stadt',()=>{
  const {s,v,f,bild}=fx(),k={trichter:{t:.2,q:V(3,0,0)}};
  bild(1,k,'orkan',0);assert.equal(v.liste.length,1);assert.ok(s.children.every(o=>!o.visible));
  bild(1.05,k);assert.equal(f.daten.boegen,6);bild(1.1,k,'orkan',.3);assert.equal(f.daten.boegen,3);
  bild(1.13,k,'orkan',1,true);assert.ok(s.children.every(o=>!o.visible));
});
test('Gestein und Risse respektieren den Dachrand, beruhigen sich und räumen auf',()=>{
  const {s,f,bild}=fx(),k={geste:{n:'beben',t:.82}};
  bild(.82,k,'basalt');assert.ok(f.daten.baender>30&&f.daten.schutt>0);
  const g=s.children[0].geometry,p=g.attributes.position;
  for(let j=0;j<g.drawRange.count;j++){
    assert.ok(p.getX(j)<1.17);assert.ok(p.getY(j)>-.01&&p.getY(j)<.2);
  }
  bild(4,{},'basalt');assert.equal(f.daten.schutt,0);assert.equal(f.daten.brueche,0);assert.ok(s.children.every(o=>!o.visible));
});
test('Keine neuen Szenenobjekte bei vielen Treffern, Glut und Rauch verschwinden',()=>{
  const {s,f,bild}=fx(),br=[{kern:V(0,1,0),brand:1}];
  for(let j=0;j<180;j++){
    f.crash(V(0,1,0),j/60,22);bild(j/60,{},'haupt',1,false,br);
    assert.equal(s.children.length,3);assert.ok(f.daten.baender<=1024&&f.daten.wirbel===11);
  }
  bild(4,{});assert.ok(s.children.every(o=>!o.visible));
});
test('Die 44 Einstellungen schließen lückenlos an, Bremse, Pfeil und Weiche liegen in ihrer Handlung',()=>{
  const env={window:{THREE:T},THREE:T};
  for(const n of ['atem175','impuls175','film','introbuch'])vm.runInNewContext(datei(n),env);
  const f=env.window.CITY_FILM(T,{player:{pos:V()},enemies:[],SFX:{}});
  env.window.CITY_INTROBUCH.setzeHaltung(f.HALTUNG);
  const B=env.window.CITY_INTROBUCH(T,{V,klemm:(x,a,b)=>Math.max(a,Math.min(x,b)),weich:x=>x*x*(3-2*x)});
  assert.equal(B.szenen.length,44);let t=0;
  for(const z of B.szenen){assert.equal(z.ab,t);assert.ok(z.kamera.fahrt190);t=z.bis}
  assert.equal(t,71.2);
  const sz=t=>B.szenen.find(z=>t<z.bis);
  assert.equal(sz(28.72).ab,28.55);assert.equal(sz(41.1).ab,40.76);
  assert.ok(sz(47.55).kamera.pfeil);assert.equal(sz(51.37).ab,50.97);
});
