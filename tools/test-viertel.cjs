'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {weiter,ankunft,stationsname}=require('../quartiere.js');
const halt=6;
const netz=[[-150,-50,50,150],[-100,0,100],[-100,0,100]];
function zug(statX,richtung){
  return {linie:{statX},x:richtung===1?statX[0]:statX.at(-1),richtung,
    tempo:richtung===1?19:22,warten:halt,haelt:true};
}
test('Zehn eindeutig bezeichnete Stationen, auch am Treppenanfang',()=>{
  const namen=new Set();
  for(const [i,l] of netz.entries())for(const x of l){
    const name=stationsname(i+1,x);
    assert.ok(name);
    namen.add(name);
    for(const a of [-18,18])assert.equal(stationsname(i+1,x+a),name);
  }
  assert.equal(namen.size,10);
});
for(const hz of [30,60,120])test('Alle sechs Züge halten ohne Sprung, stimmen mit der Tafel überein und wenden bei '+hz+' Hz',()=>{
  for(const l of netz)for(const r of [-1,1]){
    const t=zug(l,r),start=t.x,besucht=new Set([t.x]);
    const vorschau=ankunft(t,l[r>0?1:l.length-2],halt);
    const dt=1/hz;
    let v=0,zeit=0,anzahl=0;
    for(let i=0;i<100*hz;i++){
      const vorher=t.x,hielt=t.haelt;
      weiter(t,dt,halt);
      zeit+=dt;
      const speed=(t.x-vorher)*hz;
      assert.ok(Math.abs(speed)<=t.tempo+1e-6);
      assert.ok(Math.abs(speed-v)*hz<=t.tempo/1.65+.001);
      v=speed;
      assert.ok(t.x>=l[0]&&t.x<=l.at(-1));
      if(t.haelt && !hielt){
        assert.ok(l.includes(t.x));
        besucht.add(t.x);
        assert.equal(ankunft(t,t.x,halt).da,true);
        assert.ok(t.warten>halt-dt-1e-6);
        if(!anzahl)assert.equal(Math.ceil(zeit),vorschau.sek);
        anzahl++;
        if(t.x===start)break;
      }
    }
    assert.equal(besucht.size,l.length);
    assert.equal(anzahl,2*(l.length-1));
    assert.equal(t.richtung,r);
  }
});
test('Verspäteter Takt überspringt keine Station, auch über die Endwende hinweg',()=>{
  for(const r of [-1,1]){
    const a=zug(netz[0],r),b=zug(netz[0],r);
    weiter(a,56.9,halt);
    for(let i=0;i<5690;i++)weiter(b,.01,halt);
    assert.ok(Math.abs(a.x-b.x)<1e-6);
    assert.equal(a.halt,b.halt);
    for(const ort of netz[0])assert.deepEqual(ankunft(a,ort,halt),ankunft(b,ort,halt));
  }
});
