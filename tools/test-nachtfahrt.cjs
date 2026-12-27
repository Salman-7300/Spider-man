'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const T = require('../lib/three.min.js');

function modul(datei) {
  const env = {window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', datei + '.js'), 'utf8'), env);
  return env.window;
}

test('Das Filmlicht bleibt auf die Aufnahme begrenzt, auch bei Abbruch und Wiederholung', () => {
  const szene=new T.Scene(), kamera=new T.PerspectiveCamera(), nebel=new T.Fog(0x56789a,15,230);
  const [zug,werk,fahrgast,held,stadt,versteckt,pfeil,blitz]=Array.from({length:8},()=>new T.Group());
  versteckt.visible=false;
  blitz.name='Kraft_Bogen';
  const licht=new T.DirectionalLight(0xfff0cc,1.3), himmel=new T.HemisphereLight(0xabcdef,0x444444,.63);
  const funke=new T.PointLight(0xffcc11,2.4);
  funke.position.set(13,24,17);
  szene.add(zug,werk,fahrgast,held,stadt,versteckt,pfeil,blitz,licht,himmel,funke);
  const set=modul('kinolicht').CITY_KINOLICHT(T,zug,werk,[{root:fahrgast}]);
  const stand=()=>[...szene.children.map(o=>o.visible),nebel.near,nebel.far,nebel.color.getHex(),
    ...funke.position.toArray(),himmel.groundColor.getHex(),
    ...[licht,himmel,funke].flatMap(o=>[o.color.getHex(),o.intensity])];
  const vorher=stand();
  kamera.position.set(4,324,20);
  set.fokus.set(3,325,15);
  for(const t of [6.6,35.86,45.03,47.91,58]) {
    const bild=()=>{
      try {
        set.vor({t,figs:{held:{root:held}}},kamera,licht,himmel,funke,nebel,szene,pfeil,1);
        assert.equal(stadt.visible,false);
        assert.equal(versteckt.visible,false);
        for(const o of [zug,werk,fahrgast,held,pfeil,blitz,licht,himmel,funke]) assert.ok(o.visible);
        assert.notEqual(nebel.far,230);
        assert.ok(Number.isFinite(funke.position.length()+funke.intensity));
        throw Error('Filmschnitt');
      } finally {set.nach();}
    };
    assert.throws(bild,/Filmschnitt/);
    set.nach();
    assert.deepEqual(stand(),vorher);
  }
});

test('Sprechen, Zuhören und Flucht gehen unabhängig voneinander ineinander über', () => {
  const m=modul('facetten').CITY_FACETTEN(T);
  const person=pose=>({gehZustand:'sozial',sozialPartner:{},ruhePose:pose,
    visual:{mimik:{versatz:0,reaktion:new T.Vector4(0,0,0,0)}}});
  const a=person('froh'), b=person('ruhig'), x=a.visual.mimik.reaktion, y=b.visual.mimik.reaktion;
  for(let i=0;i<32;i++){m.antwort(a,1/60,i/60);m.antwort(b,1/60,i/60);}
  assert.ok(x.x>y.x && x.y>y.y && y.x>0);
  const vorher=x.x;
  a.state='flee';m.antwort(a,1/60,1);
  assert.ok(x.x<vorher && x.x>-1.49);
  for(let i=0;i<22;i++)m.antwort(a,1/60,1+i/60);
  assert.ok(x.x<0 && x.w>0 && y.x>0);
  a.state='idle'; a.gehZustand=null;a.handy={visible:true};
  for(let i=0;i<80;i++)m.antwort(a,1/60,2+i/60);
  assert.ok(x.length()<.001);
});

test('Deckung, Schlag und Treffer haben verschiedene Mimik und klingen ab',()=>{
  const m=modul('facetten').CITY_FACETTEN(T), d=new T.Vector4();
  const e={visual:{miene:{reaktion:d}},blockT:.1};
  m.bild(1,'hoch',[e]); assert.ok(d.z!==0 && d.y<0);
  const block=d.y;
  e.blockT=0; e.warnT=.3; m.bild(1.1,'hoch',[e]);assert.ok(d.y<block);
  e.warnT=0; e.kippT=.34;m.bild(1.2,'hoch',[e]);assert.ok(d.x<0 && d.w>.8);
  e.kippT=0; m.bild(1.6,'niedrig',[e,{}]);assert.equal(d.length(),0);
});

test('Miras Augen und Kiefer reagieren nur in ihrer eigenen Filmfigur',()=>{
  const F=modul('facetten').CITY_FACETTEN(T);
  const mat=new T.MeshStandardMaterial(),root=new T.Group();
  for(const name of ['Body','Eyes','Tops']){
    const m=new T.SkinnedMesh(new T.BoxGeometry(.04,.04,.04),mat);
    m.geometry.translate(0,1.56,0);
    m.name=name;
    root.add(m);
  }
  F.fahrerin({modell:'civilian8',root});
  assert.ok(root.children.every(o=>o.material===mat));
  const figur={modell:'civilian2',root};
  F.fahrerin(figur);
  const [leib,augen,jacke]=root.children.map(o=>o.material);
  assert.equal(jacke,mat);
  assert.notEqual(leib,augen);
  assert.notEqual(leib.customProgramCacheKey(),augen.customProgramCacheKey());
  const shader=[leib,augen].map(m=>{
    const sh={vertexShader:T.ShaderLib.standard.vertexShader,uniforms:{}};
    m.onBeforeCompile(sh);
    assert.ok(Math.abs(sh.uniforms.csAugenY.value-1.56)<.00001);
    assert.equal(sh.uniforms.csSpielerin.value,figur.filmMiene);
    return sh.vertexShader;
  });
  assert.match(shader[0],/kiefer/);
  assert.doesNotMatch(shader[1],/kiefer/);
  F.fahrerin(figur);
  assert.equal(root.children[0].material,leib);
});
