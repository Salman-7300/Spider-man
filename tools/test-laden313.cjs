/* Der echte Laden hinter der Scheibe (3.13) */
const test=require('node:test'),assert=require('node:assert/strict'),T=require('three'),fs=require('fs'),path=require('path'),L=require('../laden313.js');
const wurzel=path.join(__dirname,'..');
/* Masse eines Ladens wie in laden312.js: Laengen von der Mitte aus */
const masse=()=>({a:-4,b:4,g0:-3.8,g1:3.8,t0:1.2,t1:2.3,k:2.2,yG:2.9,H:3.7,schild:.8,seed:3,felder:[[-3.6,-1.3,.5,2.2],[-1.2,1.1,.5,2.2],[2.4,3.6,.5,2.2]],tuer:[1.2,2.3,.05,2.2],ober:[[-3.6,3.6,2.3,2.8]]});
function aufbau(){
 const h={x:0,z:0,w:12,d:12,h:20};h.koll={x0:-6,x1:6,z0:-6,z1:6,h:20};const ruf={scheibe:0,frei:[],geh:[]},szene=new T.Scene(),D=require('../dynamik224.js').CITY_DYNAMIK;
 const S=L(T,{haeuser:[h],szene,fronten:[{x:0,z:6.03,nx:0,nz:1,y:.15,laden:0}],masse,schneide:(m,b)=>D.schneide(T,m,b),scheibeWeg:()=>ruf.scheibe++,raumFrei:b=>ruf.frei.push(b),begehbar:(l,b)=>ruf.geh.push(...b),glas:()=>new T.MeshBasicMaterial(),zerstoert:()=>false});
 return {S,h,ruf,szene};
}
test('Die Datei mit den zwoelf Raeumen ist da und laesst sich lesen',async()=>{
 const b=fs.readFileSync(path.join(wurzel,'assets/raeume313.bin'));assert.equal(b.subarray(0,4).toString(),'R313');const n=b.readUInt32LE(4),K=JSON.parse(b.subarray(8,8+n).toString());assert.equal(K.length,12);
 for(const k of K){assert.ok(k.v>100&&k.i>300&&k.saetze.length>5,k.n);for(const s of k.saetze)assert.ok(s[3]>=s[0]&&s[4]>=s[1]&&s[5]>=s[2],k.n)}assert.ok(b.length<700000);
});
test('Der Laden gehoert zum Haus hinter seiner Front und oeffnet erst beim Bruch',()=>{
 const {S,ruf}=aufbau();assert.equal(S.zu(0).length,1);assert.equal(S.offen.size,0);const l=S.an(0,'z1',-1,1);assert.ok(l);assert.equal(S.an(0,'x1',-1,1),null);S.oeffnen(l);assert.equal(S.offen.size,1);assert.equal(ruf.scheibe,2);assert.equal(ruf.frei.length,1);assert.ok(ruf.geh.length>=1);S.oeffnen(l);assert.equal(ruf.scheibe,2,'nur einmal');
});
test('Eine Scheibe zerspringt allein, durch Tuer und Feld passt man hindurch',()=>{
 const {S,ruf}=aufbau(),q=new T.Vector3(0,1.4,6),t=S.trifft(0,'z1',q);assert.ok(t&&t.heil&&t.feld);const vor=ruf.geh.length;assert.equal(S.scheibe(t.L,t.k),true);assert.ok(ruf.geh.length>vor);assert.equal(S.scheibe(t.L,t.k),false);assert.equal(S.trifft(0,'z1',q).heil,false);assert.equal(S.felder(0,'z1').length,3);
});
test('Gespeichert und geladen, nach zwanzig Minuten repariert',()=>{
 const a=aufbau(),t=a.S.trifft(0,'z1',new T.Vector3(0,1.4,6));a.S.scheibe(t.L,t.k);const text=JSON.parse(JSON.stringify(a.S.sichern()));assert.equal(text.length,1);
 const b=aufbau();b.S.laden(text);assert.equal(b.S.offen.size,1);assert.equal(b.S.trifft(0,'z1',new T.Vector3(0,1.4,6)).heil,false);const c=aufbau();c.S.laden(text,Date.now()+1201000);assert.equal(c.S.offen.size,0);
 const d=aufbau();for(const x of [null,[1],[[0,'x',[],1]],[[99,[],[],Date.now()]],[['a',[],[],Date.now()]]])d.S.laden(x);assert.equal(d.S.offen.size,0);
});
test('Wiederaufbau macht den Laden zu, danach geht alles von vorn',()=>{
 const {S,ruf,szene}=aufbau(),t=S.trifft(0,'z1',new T.Vector3(0,1.4,6));S.scheibe(t.L,t.k);S.heile(0);assert.equal(S.offen.size,0);assert.equal(szene.getObjectByName('Laden313'),undefined);assert.equal(S.trifft(0,'z1',new T.Vector3(0,1.4,6)).heil,true);assert.equal(S.scheibe(t.L,t.k),true);assert.equal(ruf.scheibe,4);
});
test('3.14: Hinter jeder Ladentuer ist Platz zum Hineingehen',()=>{
 const F={};new Function('window',fs.readFileSync(path.join(wurzel,'laden312.js'),'utf8'))(F);const masse=F.CITY_LADEN312.masse;
 const b=fs.readFileSync(path.join(wurzel,'assets/raeume313.bin')),n=b.readUInt32LE(4),K=JSON.parse(b.subarray(8,8+n).toString());
 K.forEach((k,i)=>{for(const ww of [5.5,6.5,8.3]){const m=masse({ww,hh:3.6,laden:i,x:0,z:0}),w=m.g1-m.g0,lo=(m.t0+m.t1)/2-.42-m.g0,hi=(m.t0+m.t1)/2+.42-m.g0;
  for(const s of k.saetze){if(!s[6]||s[2]>=.4||s[5]<=.6||s[1]>=1.35)continue;const x0=s[0]*w/8,x1=s[3]*w/8;assert.ok(x1<=lo+.02||x0>=hi-.02,k.n+' ist bei '+ww+' m Breite verstellt')}}});
});
