'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const lies = f => fs.readFileSync(path.resolve(__dirname, '..', f));
const js = lies('stimmen.js').toString();
const rollen = JSON.parse(js.match(/const texte = (.*?);/s)[1]);
const anlaesse = JSON.parse(js.match(/const anlaesse = (.*?);/s)[1]);
const film = JSON.parse(js.match(/const bahnText = (.*?);/s)[1]);
const basis = JSON.parse(lies('assets/ton/stimmen.json'));
const weiter = () => new Promise(resolve => setImmediate(resolve));

test('Jede Sprachdatei ist vollständig, die Zeitangaben stimmen mit Opus überein', () => {
  for (const [file, cast] of [['ensemble162.bin',rollen],['bahn164.bin',film]]) {
    const bytes=lies('assets/ton/'+file);
    let pos=0;
    for (const [ab,n,d,t] of Object.values(cast).flat().sort((a,b)=>a[0]-b[0])) {
      assert.equal(ab,pos,t);
      assert.ok(t.length && n>100 && ab+n<=bytes.length);
      const ogg=bytes.subarray(ab,ab+n);
      let offset=0, last;
      while (offset<ogg.length) {
        assert.equal(ogg.toString('ascii',offset,offset+4),'OggS',t);
        last=offset;
        const count=ogg[offset+26];
        offset+=27+count+ogg.subarray(offset+27,offset+27+count).reduce((s,n)=>s+n,0);
      }
      assert.equal(offset,n,t);
      assert.ok(ogg[last+5]&4,t);
      const header=ogg.indexOf('OpusHead');
      assert.ok(header>0 && header<128,t);
      const samples=Number(ogg.readBigUInt64LE(last+6))-ogg.readUInt16LE(header+10);
      assert.ok(Math.abs(samples/48000-d)<.001,t);
      pos+=n;
    }
    assert.equal(pos,bytes.length);
  }
});

test('Heldenaufträge, Wechsel, Duo und spontane Zurufe sind der richtigen Figur zugeordnet',()=>{
  const window={};
  vm.runInNewContext(lies('wechsel.js').toString(),{window});
  assert.deepEqual(Object.keys(rollen).sort(),Object.keys(basis.held).sort());
  for(const [id,clips] of Object.entries(rollen)){
    const hat = t => clips.some(q=>q[3]===t);
    for(const text of basis.held[id].auftrag)assert.ok(hat(text),id+' '+text);
    for(const gruppe of Object.values(window.CITY_WECHSEL.RUFE)){
      for(const text of gruppe[id])assert.ok(hat(text),id+' '+text);
    }
    for (const [anlass,liste] of Object.entries(basis.held[id])) {
      const ix=anlaesse[id][anlass];
      if (!ix) assert.ok(liste.every(hat),id+' '+anlass);
      else {
        assert.ok(ix.length>0);
        for(const i of ix)assert.ok(Number.isInteger(i) && clips[i]?.[3],anlass);
      }
    }
  }
});

function welt(opt={}) {
  const starts=[], lippen=[], fenster={}, vis={root:{position:{x:240,z:0},visible:true}};
  const ctx={
    currentTime:0,
    decodeAudioData(bytes){
      const b={size:bytes.byteLength,duration:1.75,sampleRate:48000,getChannelData:()=>new Float32Array(84000).fill(.1)};
      return opt.verzoegert ? new Promise(done=>{opt.fertig=()=>done(b)}) : Promise.resolve(b);
    },
    createBufferSource:()=>({playbackRate:{},connect(){},start(t){starts.push([this.buffer.size,this.playbackRate.value,t])},stop(){}}),
    createGain:()=>({gain:{setTargetAtTime(){}},connect(){}})
  };
  vm.runInNewContext(js,{window:fenster,fetch:async url=>{
    const f=url.split('?')[0], b=lies(f);
    return {ok:true, json:async()=>JSON.parse(b),arrayBuffer:async()=>
      b.buffer.slice(b.byteOffset,b.byteOffset+b.length-(f.endsWith(opt.defekt)?1:0))};
  }});
  const k=fenster.CITY_STIMMEN({SFX:{kontext:()=>ctx,stumm:()=>false,pegel:()=>1,ziel:()=>({})},
    figur:()=>vis, film:()=>!!opt.intro, vorspann:()=>!!opt.intro,
    mund:()=>({auf(v,w){lippen.push(w)},nicke(){},takt(){}}),
    ohr:()=>({x:0,z:0}), held:()=>opt.held||'haupt', leute:()=>[],
    modus:()=>opt.modus||'an'});
  return {k,starts,lippen,vis};
}

test('Aufnahme und Stimme bleiben beim Wechsel im Originaltempo und kommen aus der neuen Fassung',async()=>{
  const {k,starts}=welt();
  await k.lade();
  assert.equal(k.ensemble,Object.values(rollen).flat().length);
  for(const [id,liste] of Object.entries(rollen)){
    const [,n,d,t]=liste[0];
    assert.equal(k.sprich(id,t),d);
    await weiter();
    assert.deepEqual(starts.at(-1),[n,1,0]);
  }
});

test('Miras Sprechbewegung folgt dem Filmton auch fern vom Spielstandort',async()=>{
  const {k,lippen,vis}=welt({intro:true});
  assert.ok(await k.vorspann());
  assert.equal(k.da,false);
  const [,n,d,text]=film.mira[0];
  assert.ok(n>0);
  assert.equal(k.film('MIRA',text),d);
  await weiter();k.koepfe(.2);
  assert.ok(lippen[0]>0);
  vis.root.visible=false;k.koepfe(.3);
  assert.equal(lippen.length,1);
  k.still(); k.takt(.05,{}); assert.equal(k.spricht(),false);
});

test('Ein später Decoder startet nach Überspringen, Stummschalten oder Ablauf keinen Satz',async()=>{
  for(const abbruch of ['sprung','stumm','ende']){
    const opt={verzoegert:true};
    const {k,starts}=welt(opt);
    await k.lade();
    assert.ok(k.sprich('haupt',rollen.haupt[0][3]));
    if (abbruch==='sprung') k.still();
    if (abbruch==='stumm') opt.modus='aus';
    if (abbruch==='ende') k.takt(6,{film:true});
    opt.fertig();await weiter();
    assert.equal(starts.length,0,abbruch);
  }
});

test('Unvollständige Zusatzpakete greifen nie mit neuen Indizes auf die Grundfassung zu',async()=>{
  const {k,starts}=welt({defekt:'ensemble162.bin'});
  await k.lade();
  assert.equal(k.da,true);
  assert.ok(!k.ensemble);
  const t=basis.held.haupt.auftrag[0], e=basis.stimmen.haupt['eine katze in einem ballonkorb klar warum auch nicht'];
  assert.equal(k.sprich('haupt',t),e[2]);
  await weiter();assert.deepEqual(starts[0],[e[1],1,0]);
  const {k:zug}=welt({defekt:'bahn164.bin',intro:true});
  assert.equal(await zug.vorspann(),false);
  assert.equal(zug.film('MIRA',film.mira[0][3]),0);
});
