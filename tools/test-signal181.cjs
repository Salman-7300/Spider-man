const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const window={inkjs:require('../lib/ink181')};
for(const name of ['signal181','folge181'])vm.runInNewContext(fs.readFileSync(__dirname+'/../'+name+'.js','utf8'),{window});
for(const side of [0,1])test('Signal – Pfad '+side,()=>{
 let save,store={getItem:()=>save,setItem:(k,v)=>save=v};
 let s=window.CITY_SIGNAL(store),id={},arts=[];
 assert.equal(s.choose(side,()=>false),false);
 assert.ok(s.choose(side,()=>id));assert.ok(!s.finish({},true));s.finish(id,false);
 assert.equal(s.view().phase,0);
 assert.ok(s.choose(side,()=>id));s.sync(id);assert.equal(s.view().art,side?"rtw":"zeuge");s.sync(null);assert.ok(!s.view().active);
 for(const i of [side,0,0]){
   assert.ok(s.choose(i,a=>{arts.push(a);return id}));assert.ok(!s.choose(i,()=>id));
   assert.ok(s.finish(id,true));s=window.CITY_SIGNAL(store)
 }
 assert.deepEqual(arts,side?['rtw','zeuge','lager']:['zeuge','kuehl','lager']);
 assert.ok(s.choose(0,()=>assert.fail()));assert.equal(s.view().art,'ende');s.reset();assert.equal(s.view().phase,0)
});
test('Zwei neue vollständige Folgen pro Held drehen durch und haben einen Abschluss',()=>{
 const g=fs.readFileSync(__dirname+'/../game.js','utf8');
 const p={},hit=new Function('player','heroVisual','KRAFT',g.slice(g.indexOf('const pulsFolgen ='),g.indexOf('function tryAttack(type'))+';return pulsSchlag')(p,{hatClip:()=>true},{});
 for(const id of ['haupt','kobalt','orkan','sehne','basalt']){
   let list=new Set();
   for(let j=0;j<5;j++){
     let a=hit(id,'punch',0,null);if(!j){assert.equal(a,null);continue}
     let seq=[a.art];
     for(let i=1;i<6&&!a.finisher;i++){a=hit(id,'punch',i,null);seq.push(a.art);assert.ok(a.ziel>0)}
     assert.ok(a.finisher);list.add(seq.join(' '));
   }
   assert.equal(list.size,4)
 }
});
