'use strict';
/* Schaerferegler mit gestellten Rechenzeiten: Die Aufloesung darf nur sinken,
   wenn das Spiel dadurch wirklich schneller laeuft. */
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');const g=fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8');const a=g.indexOf('function regleQualitaet(msJetzt) {'),b=g.indexOf('let knopfCd = 0;',a);
const limit=g.slice(g.indexOf('function displayLimit181()'),g.indexOf('renderer.setPixelRatio(displayLimit181()'));
const code=limit+g.slice(a,b);
function lauf(name,cpu,karteBei,grafik,sek,BILD312=null){let t=0;const F={faktor:1,proben:0,gpuZeit:0,messungen:0,moeglich:()=>true};const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const f=new Function('FEINBILD','window','clamp','BILD312',`let bildZeit=33,letzteMessung=0,pixelStufe=1,regelCd=60,rechenZeit=${cpu},grafikNot=null;const EINST={grafik:'${grafik}'},TEMPO=null,renderer={},document={getElementById:()=>null};function setzeSchaerfe(){FEINBILD.faktor=pixelStufe}function wechsleGrafik(){}\n${code}\nreturn {t(ms){regleQualitaet(ms)},s:()=>[pixelStufe,FEINBILD.proben,EINST.grafik,+bildZeit.toFixed(1)]}`)(F,{devicePixelRatio:1,innerWidth:1920,innerHeight:957},clamp,BILD312);
 const log=[];let nr=0;while(t<sek*1000){const k=karteBei(F.faktor,F.proben,BILD312?BILD312.raum:0);const roh=Math.max(k,cpu+2);const bild=Math.ceil(roh/16.67-.02)*16.67;t+=bild;if(++nr%4===0){F.gpuZeit=F.gpuZeit?F.gpuZeit*.8+k*.2:k;F.messungen++;}f.t(t);const s=JSON.stringify(f.s().slice(0,3));if(!log.length||log[log.length-1][1]!==s)log.push([(t/1000).toFixed(1),s]);}return f.s();}
test('Laptop, den die Dreiecke bremsen: volle Schaerfe bleibt',()=>{const s=lauf('',16.5,(f,p)=>15+4.3*f*f+(p>1?3:0),'mittel',58);assert.strictEqual(s[0],1);assert.strictEqual(s[2],'mittel');});
test('Laptop, den die Bildpunkte bremsen: kleiner, dafuer doppelt so fluessig',()=>{const s=lauf('',9,(f,p)=>6+14*f*f+(p>1?3:0),'hoch',58);assert.ok(s[0]<1&&s[0]>=.75);assert.ok(s[3]<18);});
test('Kontaktschatten gehen vor der Schaerfe aus: reicht das, bleibt das Bild voll aufgeloest',()=>{const B={raum:2,moeglich:()=>true},s=lauf('',9,(f,p,r)=>5+8*f*f+(r?6:0)+(p>1?3:0),'hoch',60,B);assert.equal(s[0],1);assert.equal(B.raum,0);assert.equal(s[2],'hoch');assert.ok(s[3]<18);});
test('Starke Karte behaelt die Kontaktschatten',()=>{const B={raum:2,moeglich:()=>true},s=lauf('',8,(f,p,r)=>4*f*f+(r?2:0)+(p===4?2:p===2?1:0),'hoch',30,B);assert.equal(B.raum,2);assert.equal(s[0],1);});
test('Kontaktschatten pendeln nicht: nach dem zweiten Ruckeln bleiben sie weg',()=>{let an=0;const B={_r:2,get raum(){return this._r},set raum(x){if(x)an++;this._r=x},moeglich:()=>true};lauf('',5,(f,p,r)=>4+2*f*f+(r?12:0),'hoch',240,B);assert.ok(an<=1,'wieder an: '+an);assert.equal(B.raum,0);});
test('Starke Karte bekommt vierfache Glaettung',()=>{const s=lauf('',8,(f,p)=>4*f*f+(p===4?2:p===2?1:0),'hoch',30);assert.deepStrictEqual(s.slice(0,3),[1,4,'hoch']);});
test('Sehr schwacher Rechner: die Grafikstufe geht herunter',()=>{assert.strictEqual(lauf('',12,(f,p)=>40+20*f*f,'hoch',50)[2],'niedrig');});
test('Touch-Limit reagiert auf Auflösung und belässt Desktop bei 2',()=>{
 const d=new Function('window',limit+'return displayLimit181()');
 const o={innerWidth:1280,innerHeight:800,devicePixelRatio:3,matchMedia:()=>({matches:true})};
 assert.ok(d(o)**2*1280*800<=1500001);assert.equal(d({...o,matchMedia:null}),2);
});
