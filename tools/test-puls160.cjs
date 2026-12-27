'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const lies = f => fs.readFileSync(path.resolve(__dirname,'..',f));
async function stimmen(modus) {
  const window = {};
  vm.runInNewContext(lies('stimmen.js').toString(), {
    window, fetch: async url => {
      const file = url.split('?')[0];
      const bytes = lies(file);
      if (modus==='fehlt' && file.endsWith('160.bin')) return {ok:false,status:404};
      return {
        ok:true, json:async () => JSON.parse(bytes.toString()),
        arrayBuffer:async () => bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length-
          (modus==='abbruch' && file.endsWith('160.bin') ? 1 : 0))
      };
    }
  });
  const k = window.CITY_STIMMEN({SFX:{kontext:()=>({decodeAudioData(){}})}});
  await k.lade();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(k.da,true);
  return k;
}
test('Untertitel und Sprachpaket wechseln zusammen',async()=>{
  const k = await stimmen('an');
  assert.equal(k.bossText('ENFORCER','„Du stehst mir im Weg.“'),'„Die Straße gehört heute mir.“');
  assert.equal(k.bossText('SCHATTEN','„Ganz still jetzt.“'),'„Still. Da war was.“');
  assert.equal(k.bossText('ABRISS','„Dieses Viertel steht mir im Weg.“'),'„Dieses Viertel steht mir im Weg.“');
});
for (const typ of ['fehlt','abbruch']) test('Ursprüngliche Filmzeile bei fehlerhaftem Zusatzpaket – '+typ,async()=>{
  const k=await stimmen(typ);
  assert.equal(k.bossText('ENFORCER','„Du stehst mir im Weg.“'),'„Du stehst mir im Weg.“');
});
function strasse(){
  const tueren=[], posen=[];
  const window={CITY_WAGEN:{
    tuer:()=>({griff:[0,0,.3],s:-1}),
    oeffnen:(_m,offen)=>tueren.push(offen)
  }};
  vm.runInNewContext(lies('taxi.js').toString(),{window});
  const c={pos:{x:-7,y:.25,z:23},state:'walk',speed:1.55,facing:0,visual:{root:{visible:true}}};
  const car={typ:{art:'taxi'},mesh:{visible:true,position:{x:-4.4,z:11},rotation:{y:0}},
    axis:'z',lane:-4.4,s:11,dir:1,tempoJetzt:4};
  const leben={HALT:{},frei:z=>!z.vorhaben,beginne:(z,art,daten)=>
    (z.vorhaben={...daten,art,t:0,phase:0,pT:0})};
  const taxis=window.CITY_TAXI({},{
    leben,cars:[car],leute:[c],held:()=>({x:-10,z:13,y:.25}),linien:()=>[0,50],
    spuren:()=>[-4.4],platz:()=>true,wegFrei:()=>true,parkt:()=>false,pause:()=>false,
    ueberFahrbahn:()=>false,vergiss(){},klang(){},ende:z=>{z.vorhaben=null}
  });
  function schritt(){
    const w=c.vorhaben,dt=.05;
    w.pT+=dt;w.t+=dt;
    taxis.fuehrt(c,w,dt,x=>posen.push(x),phase=>{w.phase=phase;w.pT=0});
    if(c.wG){c.pos.x+=c.wG.dirX*c.wG.speed*dt;c.pos.z+=c.wG.dirZ*c.wG.speed*dt}
  }
  return {c,car,taxis,schritt,tueren,posen};
}
test('Taxi hält, Fahrgast winkt und steigt erst nach dem Halt ein',()=>{
  const {c,car,taxis,schritt,tueren,posen}=strasse();
  taxis.takt(6);
  assert.equal(taxis.zaehler.gerufen,1);
  assert.ok(car.taxiHalt);
  for(let i=0;i<80;i++)schritt();
  assert.ok(posen.includes('rufen'));
  assert.equal(c.vorhaben.phase,2);
  assert.equal(tueren.length,0);
  car.tempoJetzt=0; car.s=car.mesh.position.z=car.taxiHalt.s;
  for(let i=0;i<150 && car.taxiHalt;i++)schritt();
  assert.equal(taxis.zaehler.ein,1);
  assert.ok(posen.includes('griff')&&posen.includes('ducken'));
  assert.equal(c.ausser,true);
  assert.ok(tueren.includes(true)&&tueren.at(-1)===false);
  assert.equal(car.taxiHalt,null);
});
test('Privatwagen wartet auf Fahrer und geschlossene Tür',()=>{
  const {c,car,taxis,schritt,tueren}=strasse();
  car.typ.art='pkw'; car.s=car.mesh.position.z=23;car.tempoJetzt=0;
  const ein=taxis.steigEin(car,c);
  assert.equal(ein.fertig,false);assert.equal(car.wartetFahrer,true);
  for(let i=0;i<150&&!ein.fertig;i++)schritt();
  assert.ok(ein.fertig&&ein.sitzt);assert.equal(car.wartetFahrer,false);
  assert.equal(tueren.at(-1),false);
  assert.equal(taxis.zaehler.selbst,1);
  assert.equal(taxis.zaehler.ein,0);
});

