const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../mocap231');
require('../bewegung231');
const m=CITY_MOCAP, p=()=>new Float32Array(22);
test('Sieben Aufnahmen, stabile Interpolation ohne Skalensprung',()=>{
  assert.equal(Object.keys(CITY_TAKES231).length,7);
  for(const name in CITY_TAKES231){
    const out=p();
    for(let i=0;i<=200;i++){
      assert.equal(m.sample(name,i/200,out),out);
      assert.ok(out.every(v=>Number.isFinite(v)&&Math.abs(v)<2));
      for(const j of [4,13])assert.ok(Math.hypot(...out.slice(j,j+3))<1.02);
    }
  }
});
test('Zyklische Schritte haben eine glatte Naht',()=>{
  for(const name of ['walk','run']){
    const q=t=>m.sample(name,t,p());
    assert.deepEqual(q(0),q(1));
    assert.deepEqual(q(-.125),q(.875));
    const a=q(-.0001),b=q(.0001),c=q(0);
    assert.ok(c.every((v,i)=>Math.abs(a[i]+b[i]-2*v)<.0001));
  }
});
test('Zeitversatz hält die Streckung im Trefferfenster',()=>{
  for(const treff of [.36,.5,.68]){
    for(const stufe of [0,1,2]){
      const clip=m.attack({t:treff,type:'punch',stufe},treff,p());
      assert.deepEqual(clip,m.sample('jab'+stufe,.5,p()));
      assert.ok(clip[15]>.8);
    }
    assert.ok(m.attack({type:'kick',t:treff},treff,p())[21]>.7);
  }
});
test('Fehlende Aufnahme oder ungültige Phase schaltet auf Originalpose zurück',()=>{
  assert.equal(m.sample('unknown',.2,p()),null);
  assert.equal(m.sample('jump',NaN,p()),null);
});
