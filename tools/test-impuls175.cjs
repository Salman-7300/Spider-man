const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),T=require('../lib/three.min.js');
const window={};
for(const file of ['atem175','impuls175'])vm.runInNewContext(fs.readFileSync(__dirname+'/../'+file+'.js','utf8'),{window});
test('Atemkanäle sind stetig am Loop',()=>{
 for(const a of Object.values(window.ATEM175)){assert.equal(a.length,120);assert.ok(Math.abs(a[119]-a[0])<.02)}
});
test('Alle fünf Fähigkeiten, Stufenwechsel und begrenzte Kapazität',()=>{
 const scene=new T.Scene(),fx=window.CITY_IMPULS175(T,scene),obj=scene.children[0],player={pos:new T.Vector3(),swing:{hand:'L'}},k=new T.Bone();
 const v={knochen:{lefthand:k,righthand:k,leftfoot:k,rightfoot:k}};
 for(const [id,h] of Object.entries({haupt:{},kobalt:{flug:true},basalt:{geste:{n:'beben',t:.5}},sehne:{zieht:true,spann:1},orkan:{trichter:{q:player.pos,t:.23}}})){
  fx.play(1,1,id,player,v,h);assert.ok(obj.visible);const n=obj.geometry.drawRange.count;
  fx.play(1,.3,id,player,v,h);assert.ok(obj.geometry.drawRange.count<n);
  fx.play(1,0,id,player,v,h);assert.ok(!obj.visible);
 }
 fx.begin(10,1);for(let i=0;i<99;i++)fx.emit(player.pos,'wind');fx.end();
 assert.equal(obj.geometry.drawRange.count,384);
 assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite));
 assert.equal(scene.children.length,1);
});
