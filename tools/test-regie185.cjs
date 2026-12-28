'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {runtime, THREE:T}=require('./animation-test-runtime.cjs');
const lies=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const sprache=lies('stimmen.js'), film=lies('nachtlinie.js');
const tabelle=(name,src=sprache)=>JSON.parse(src.match(new RegExp('const '+name+'\\s*=\\s*(.*?);','s'))[1]);
const texte=tabelle('texte'), rollen=tabelle('bahnText'), anlass=tabelle('anlaesse');

test('Die 25 neuen Spielaufnahmen sind über existierende Aktionen erreichbar',()=>{
  let n=0;
  for(const [rolle,clips] of Object.entries(texte)){
    const liste=anlass[rolle];
    assert.ok(liste);
    for(const [i,[start,size,dauer,text]] of clips.entries()){
      if(start<2878566)continue;
      assert.ok(Object.values(liste).some(a=>a.includes(i)),rolle+' '+text);
      assert.ok(size>0&&dauer>.3&&dauer<3.1);n++;
    }
  }
  assert.equal(n,25);
  assert.equal(Object.keys(rollen).length,6);
});

test('Miras Pausen und Lautwechsel liegen innerhalb der drei Aufnahmen',()=>{
  const keys=tabelle('phon',film);
  const buch=JSON.parse(lies('introbuch.js').match(/\n      text:(\[.*?\]),\n      musik:t=>/s)[1]);
  assert.equal(keys.length,3);assert.equal(buch.length,15);
  let bis=0;
  for(const [t,d] of buch){assert.ok(t>=bis);bis=t+d}
  for(const [i,[t,d,spur]] of keys.entries()){
    const zeile=buch.filter(v=>v[2]==='MIRA')[i];
    assert.equal(t,zeile[0]);assert.equal(d,rollen.mira[i][2]);
    assert.ok(spur.length>=5);assert.equal(spur[0][0],0);
    for(const [j,[ab,form]]of spur.entries()){
      assert.ok(ab<d && (j===0||ab>spur[j-1][0]));
      assert.match(form,/^[A-HX]$/);
    }
  }
});

test('Zwei Teile bleiben beim Wechsel am selben Skelett, auch nach zwanzig Wechseln',()=>{
  const env={window:{}};vm.runInNewContext(lies('facetten.js'),env);
  const f=env.window.CITY_FACETTEN(T),v=runtime().makeVisual(['idle']),geos=new Set(),teile=new Set();
  for(let n=0;n<4;n++)for(const rolle of Object.keys(texte)){
    f.ausruesten(v,rolle);
    v.root.updateMatrixWorld(true);
    for(const seite of ['left','right']){
      const k=v.knochen,ell=k[seite+'forearm'],hand=k[seite+'hand'];
      const m=ell.children.filter(x=>x.name==='Armschutz_'+seite);
      assert.equal(m.length,1);const q=m[0];teile.add(q);geos.add(q.geometry);
      assert.ok(q.getWorldPosition(new T.Vector3()).distanceTo(hand.getWorldPosition(new T.Vector3()))<1e-5);
      assert.ok(q.geometry.attributes.position.array.every(Number.isFinite));
      assert.ok(q.geometry.attributes.position.count<2400);
    }
  }
  assert.equal(teile.size,2);assert.equal(geos.size,5);
});

test('Netz, Hebel und Bogensehne führen zu getrennten Fingerstellungen auf beiden Seiten',()=>{
  const v=runtime().makeVisual(['idle']);
  for(const s of ['L','R']){
    const b=v.knochen[(s==='L'?'left':'right')+'handindex1'], formen=new Set();
    for(const form of ['seil','hebel','zug','locker']){
      v.handForm(s,form,null,null,1);v.root.updateMatrixWorld(true);
      assert.ok(v.netzGriff(s,new T.Vector3()).toArray().every(Number.isFinite));
      formen.add(b.quaternion.toArray().map(x=>x.toFixed(5)).join());
    }
    assert.equal(formen.size,4);
  }
});
