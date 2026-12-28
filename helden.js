/* ======================= Helden =======================
   Wer gespielt wird und wie er aussieht. Jeder Held haengt an DEMSELBEN
   Skelett wie der Hauptheld: getauscht wird nur die Haut. Damit laufen
   alle Bewegungen, Netze, Kampf und Kamera unveraendert weiter. SALTOs
   eigener Anzug steckt direkt im Grundmodell (hero.glb).

   Aufruf: window.CITY_HELDEN({ T, visual, saum, optik, einst, speichern,
     frei, laden, clip }) - siehe game.js. */
(function () {
  'use strict';
  const LISTE = [
    { id: 'haupt', name: 'SALTO', rolle: 'Netz und Tempo', farbe: 0x35e6dc, wer: 'faden',
      text: 'Schwingen, klettern, einwickeln, verwandeln' },
    { id: 'kobalt', name: 'KOBALT', rolle: 'Flug und Technik', farbe: 0xffa63d, wer: 'kobalt', datei: 'assets/held-kobalt.glb',
      text: 'Fliegen, Energiestrahl, Raketen, Schild',
      ruestungen: [{ id: 'falke', name: 'FALKE', art: 'leicht und schnell' }, { id: 'bollwerk', name: 'BOLLWERK', art: 'langsam, aber viel stärker · Taste B', datei: 'assets/held-bollwerk.glb', stand: 'idle' }] },
    { id: 'orkan', name: 'ORKAN', rolle: 'Blitz und Wucht', farbe: 0x9d8bff, wer: 'orkan', datei: 'assets/held-orkan.glb',
      text: 'Blitzspeer werfen und zurückrufen, Gewitter', schloss: 'Kapitel 1', fehlt: 'Kommt mit Kapitel 1' },
    { id: 'sehne', name: 'SEHNE', rolle: 'Abstand und Tricks', farbe: 0x9be25a, wer: 'sehne', datei: 'assets/held-sehne.glb',
      text: 'Bogen, Seilpfeil, Rauch und Pfeilhagel', schloss: 'Kapitel 2', fehlt: 'Kommt mit Kapitel 2' },
    { id: 'basalt', name: 'BASALT', rolle: 'Rohe Kraft', farbe: 0xff6a3a, wer: 'basalt', datei: 'assets/held-basalt.glb',
      text: 'Riesensprung, Autos werfen, Bodenschlag', schloss: 'Kapitel 3', fehlt: 'Kommt mit Kapitel 3' },
  ];
  /* SALTO hat genau einen Anzug, er steckt im Grundmodell. Alte Spielstaende
     mit dem frueheren Anzug landen von selbst hier. */
  const ANZUEGE = [{ id: 'nachtfaden', name: 'Nachtfaden' }];

  window.CITY_HELDEN = function (o) {
    const T = o.T, H = { LISTE, ANZUEGE, da: {}, jetzt: 'haupt', anzug: 'nachtfaden', ruestung: 'falke', getragen: null, laedt: false };
    const held = (id) => LISTE.find((h) => h.id === id) || LISTE[0];
    H.held = held;
    H.offen = (id) => { const h = held(id); return !h.schloss || o.frei(id); };
    H.fertig = (id) => { const h = held(id); return !h.datei || !!H.bereit[id]; };
    /* Welche Modelle es schon gibt. */
    H.bereit = { haupt: true, nachtfaden: true, kobalt: true, orkan: true, sehne: true, basalt: true };
    H.ist = (id) => H.jetzt === id;

    /* ---- Modell holen (einmal) ---- */
    const holen = {};
    // Die alte Steinfaust war als geschlossene Hülle modelliert. Die Flächen
    // der Hand ersetzen, die Armschiene behalten. Auch die Bergform verwendet
    // ihre eigenen Bindepositionen. Alle 30 Fingersegmente teilen ein Mesh.
    function steinhand(szene) {
      let basis=null;
      szene.traverse(k=>{if(!basis&&k.isSkinnedMesh&&!/Visier/.test(k.material.name))basis=k});
      if(!basis||!basis.geometry.index)return;
      const ske=basis.skeleton,geo=basis.geometry,attr=geo.attributes,kn=new Map(),punkt=new Map();
      ske.bones.forEach((b,i)=>{
        const n=b.name.toLowerCase().replace(/^mixamorig:?/,'');
        kn.set(n,i);punkt.set(n,new T.Vector3().setFromMatrixPosition(ske.boneInverses[i].clone().invert()));
      });
      if(!kn.has('lefthandindex3')||!kn.has('righthandpinky3'))return;
      const hand=new Set();for(const [n,i] of kn)if(/^(left|right)hand/.test(n))hand.add(i);
      const alt=geo.index.array,bleibt=[],cut=new Uint8Array(attr.position.count);
      for(let j=0;j<cut.length;j++){
        let f=0;for(let k=0;k<4;k++)if(hand.has(attr.skinIndex.array[j*4+k]))f+=attr.skinWeight.array[j*4+k]/(attr.skinWeight.normalized?(attr.skinWeight.array.BYTES_PER_ELEMENT===1?255:65535):1);
        cut[j]=f>.56?1:0;
      }
      for(let j=0;j<alt.length;j+=3)if(cut[alt[j]]+cut[alt[j+1]]+cut[alt[j+2]]<2)bleibt.push(alt[j],alt[j+1],alt[j+2]);
      const pos=[],farben=[],indices=[],gewichte=[],form=new T.IcosahedronGeometry(1,1);
      const teil=(name,a,b,rad,ton,breit=1,oben=null)=>{
        const n=kn.get(name),d=b.clone().sub(a),y=d.clone().normalize(),z=(oben||new T.Vector3(0,0,1)).clone().cross(y).normalize(),x=y.clone().cross(z);
        const laenge=d.length(),farbe=new T.Color(ton).convertSRGBToLinear(),m=a.clone().lerp(b,.5),p=new T.Vector3(),v=new T.Vector3();
        for(let i=0;i<form.attributes.position.count;i++){
          v.fromBufferAttribute(form.attributes.position,i);
          p.copy(m).addScaledVector(y,v.y*(laenge*.5+rad*.52)).addScaledVector(x,v.x*rad*breit).addScaledVector(z,v.z*rad);
          pos.push(p.x,p.y,p.z);farben.push(farbe.r,farbe.g,farbe.b);indices.push(n,0,0,0);gewichte.push(1,0,0,0);
        }
      };
      for(const s of ['lefthand','righthand']){
        const w=punkt.get(s),knauf=punkt.get(s+'middle1').clone().lerp(punkt.get(s+'ring1'),.5),quer=punkt.get(s+'index1').clone().sub(punkt.get(s+'pinky1'));
        // Unterarmschiene und Kugelgelenk überlappen sich auch bei
        // abgewinkelter Hand. Die Schiene wird vom Unterarm getragen.
        const arm=s.replace('hand','forearm'), el=punkt.get(arm);
        if(el){
          const bei=u=>w.clone().lerp(el,u);
          teil(arm,bei(.56),bei(-.04),.073,0x454451,1.11,quer);
          teil(arm,bei(.24),bei(.16),.079,0x956741,1.14,quer);
          teil(arm,bei(.13),bei(.10),.075,0xfa8532,1.12,quer);
          teil(arm,bei(.08),bei(-.08),.068,0x454555,1.09,quer);
        }
        teil(s,w.clone().lerp(knauf,-.23),knauf,.052,0x494958,1.37,quer);
        teil(s,w.clone().lerp(knauf,-.15),w.clone().lerp(knauf,.32),.059,0x625260,1.12,quer);
        teil(s,knauf.clone().lerp(w,.4),knauf,.043,0x52515c,1.45,quer);
        for(const [finger,r] of [['thumb',.026],['index',.021],['middle',.022],['ring',.020],['pinky',.018]]){
          const n=s+finger;
          const ballen=punkt.get(n+1);
          teil(s,w.clone().lerp(ballen,.34),ballen,r*1.24,0x54505a);
          for(let j=1;j<=3;j++){
            const start=punkt.get(n+j),ende=j<3?punkt.get(n+(j+1)):start.clone().lerp(punkt.get(n+2),-.79);
            teil(n+j,start,ende,r*(1-(j-1)*.08),j===1?0x626371:0x403e46);
            if(j<3)teil(n+j,ende.clone().lerp(start,.04),ende,r*.79,0xc37840);
          }
        }
      }
      form.dispose();
      const finger=new T.BufferGeometry();
      finger.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      finger.setAttribute('color',new T.Float32BufferAttribute(farben,3));
      finger.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
      finger.setAttribute('skinWeight',new T.Float32BufferAttribute(gewichte,4));
      finger.computeVertexNormals();
      const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.18,skinning:true});
      mat.name='Steinhand';
      const neu=new T.SkinnedMesh(finger,mat);neu.bind(ske,basis.bindMatrix.clone());
      geo.setIndex(bleibt);
      basis.parent.add(neu);
    }
    let basis;
    function paket(loader,datei){
      const pfad=/^assets\/held-(kobalt|bollwerk|sehne|basalt|basaltberg|orkan)\.glb$/.test(datei);
      if(!pfad || !window.MeshoptDecoder?.supported || !T.KTX2Loader || !o.renderer || !window.Worker)
        return loader.loadAsync(datei);
      try {
        basis ||= new T.KTX2Loader().setTranscoderPath('lib/pack/').setWorkerLimit(2).detectSupport(o.renderer);
        loader.setMeshoptDecoder(window.MeshoptDecoder).setKTX2Loader(basis);
        return loader.loadAsync(datei.replace('assets/','assets/pack/')).then(g=>{
          let ok=true;g.scene.traverse(n=>{if(n.isMesh&&!n.material.normalMap)ok=false});
          if(!ok)throw Error('Normalmap fehlt');
          return g;
        }).catch(e=>{console.warn('Originalmodell',datei,e);return loader.loadAsync(datei)});
      }catch(e){return loader.loadAsync(datei)}
    }
    function lade(datei) {
      if (!holen[datei]) holen[datei] = new Promise((ja, nein) => {
        const l = new T.GLTFLoader();
        paket(l,datei).then((g) => { try { o.optik(() => { const s = g.scene;
          if (/held-basalt/.test(datei))steinhand(s);
          const karte = /kobalt|bollwerk|orkan|sehne|basalt|boss-/.test(datei); s.traverse((k) => { if (k.isBone) k.name = o.knochenName(k.name); if (karte && k.isMesh && k.material && k.material.roughness !== undefined) { k.material.userData.glanzKarte = true; if (/sehne/.test(datei)) k.material.color.setRGB(1.3, 1.32, 1.42); if (/basalt/.test(datei)) k.material.color.setScalar(/berg/.test(datei) ? 1.9 : 1.75); } }); }); const GL = window.CITY_GLANZ; if (GL && GL.licht) GL.licht.then(() => { GL.lichtAn(datei.split('/').pop().replace(/\.glb.*$/, ''), g.scene); ja(g); }); else ja(g); } catch (e) { nein(e); } }, nein);
      }).catch((e) => { delete holen[datei]; throw e; });
      return holen[datei];
    }
    H.lade = lade;

    /* ---- Material wie beim Haupthelden: kein Metall ohne Umgebung ---- */
    function stoff(m) {
      m.metalness = Math.min(m.metalness, .10); m.envMapIntensity = 0;
      if (m.name==='Steinhand') {m.emissive.setHex(0x26150f);m.emissiveIntensity=.75;m.color.setScalar(1.46);return m;}
      if (m.emissive) m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 1.25;
      if (m.map) m.map.anisotropy = 4;
      return m;
    }
    /* Haut aus der Datei an ein vorhandenes Skelett binden. */
    function haut(gltf, wurzel, vorbild) {
      const knochen = new Map(); wurzel.traverse((k) => { if (k.isBone && !knochen.has(k.name)) knochen.set(k.name, k); });
      const teile = [];
      gltf.scene.traverse((k) => {
        if (!k.isSkinnedMesh) return;
        const b = k.skeleton.bones.map((q) => knochen.get(q.name) || knochen.values().next().value);
        const n = new T.SkinnedMesh(k.geometry, stoff(k.material.clone()));
        n.name = 'Heldenhaut'; n.castShadow = true; n.frustumCulled = false;
        n.material.userData.visier=/Visier/.test(k.material.name);
        n.material.userData.finger=k.material.name==='Steinhand';
        n.material.name = n.material.userData.finger ? 'Steinhand' : n.material.userData.visier ? 'Model001_Material005.eigen' : 'Model001_Material001.eigen';
        n.bind(new T.Skeleton(b, k.skeleton.boneInverses.map((q) => q.clone())), vorbild.bindMatrix.clone());
        teile.push(n);
      });
      return teile;
    }

    /* ---- Anziehen ---- */
    let alt = null;
    function originale() {
      if (alt) return alt; alt = [];
      const v = o.visual(); v.root.traverse((k) => { if (k.isSkinnedMesh && !k.userData.lose && k.name !== 'Heldenhaut') alt.push(k); });
      return alt;
    }
    const garderobe = {};
    function zeige(schluessel) {
      const a = originale(); if (!a.length) return;
      for (const k in garderobe) for (const m of garderobe[k]) m.visible = k === schluessel;
      const eigen = !!garderobe[schluessel];
      for (const m of a) m.visible = !eigen;
      H.getragen = eigen ? schluessel : null;
    }
    /* schluessel: 'nachtfaden' oder die Kennung eines Helden; null = Original */
    /* Nur naehen, noch nicht zeigen: gibt die Hautteile zurueck. */
    H.naehe = function (schluessel, datei) {
      if (garderobe[schluessel]) return Promise.resolve(garderobe[schluessel]);
      return lade(datei).then((g) => {
        if (garderobe[schluessel]) return garderobe[schluessel]; const v = o.visual(), a = originale(); if (!a.length) return null;
        o.optik(() => {
          const teile = haut(g, v.root, a[0]), tuch = new T.Group();
          for (const m of teile) { m.material.userData.montur = schluessel; tuch.add(m); }
          o.saum(tuch);
          for (const m of teile) { m.visible = false; a[0].parent.add(m); }
          garderobe[schluessel] = teile;
        });
        return garderobe[schluessel];
      });
    };
    H.kleide = function (schluessel, datei, warte) {
      const dann = () => (warte ? warte() : Promise.resolve()).then(() => { zeige(schluessel); return true; });
      if (!schluessel || garderobe[schluessel]) return dann();
      H.laedt = true;
      return H.naehe(schluessel, datei).then((t) => { H.laedt = false; return t ? dann() : false; }).catch((e) => { H.laedt = false; console.warn('Held:', e && e.message || e); return false; });
    };
    function kleidFuer(id, anzug) {
      if (id === 'haupt') { const a = ANZUEGE.find((q) => q.id === anzug); return a && a.datei ? [a.id, a.datei] : [null]; }
      const h = held(id), r = h.ruestungen && h.ruestungen.find((q) => q.id === (anzug || H.ruestung)); return r && r.datei ? [r.id, r.datei] : [h.id, h.datei];
    }

    /* Fuer den schnellen Wechsel: die Haut schon annaehen, ohne sie zu zeigen */
    H.vorbereiten = (id) => { const [k, d] = kleidFuer(id, held(id).ruestungen ? H.ruestung : H.anzug); return k ? H.naehe(k, d) : Promise.resolve(null); };

    /* ---- Waehlen ----
       Gibt ein Versprechen zurueck: true, sobald die Figur getragen wird. */
    H.waehle = function (id, anzug, warte) {
      const h = held(id); if (!H.offen(h.id) || !H.fertig(h.id)) return Promise.resolve(false);
      const rue = h.ruestungen ? (h.ruestungen.some((q) => q.id === anzug) ? anzug : H.ruestung) : null; if (!anzug || rue) anzug = H.anzug;
      const [k, d] = kleidFuer(h.id, rue || anzug);
      return H.kleide(k, d, warte).then((ok) => {
        if (!ok) return false;
        const vorher = H.jetzt; H.jetzt = h.id; if (h.id === 'haupt') H.anzug = ANZUEGE.some((q) => q.id === anzug) ? anzug : ANZUEGE[0].id; if (rue) H.ruestung = rue;
        o.einst.held = H.jetzt; o.einst.anzug = H.anzug; o.einst.ruestung = H.ruestung; o.speichern();
        if (o.gewechselt) o.gewechselt(h, vorher);
        return true;
      });
    };
    H.naechsterAnzug = () => ANZUEGE[(ANZUEGE.findIndex((a) => a.id === H.anzug) + 1) % ANZUEGE.length];
    H.naechsteRuestung = (id) => { const l = held(id).ruestungen; return l ? l[(l.findIndex((a) => a.id === H.ruestung) + 1) % l.length] : null; };
    H.ruestungVon = (id) => { const l = held(id).ruestungen; return l ? l.find((a) => a.id === H.ruestung) || l[0] : null; };
    H.farbe = () => held(H.jetzt).farbe;

    /* ---- Beim Start: zuletzt gewaehlten Helden wieder anziehen ---- */
    H.start = function () {
      const e = o.einst; if (held('kobalt').ruestungen.some((a) => a.id === e.ruestung)) H.ruestung = e.ruestung; H.anzug = ANZUEGE.some((a) => a.id === e.anzug) ? e.anzug : 'nachtfaden';
      const id = LISTE.some((h) => h.id === e.held) && H.offen(e.held) && H.fertig(e.held) ? e.held : 'haupt';
      if (id === 'haupt') return Promise.resolve(true);
      return H.waehle(id, H.anzug);
    };

    /* ---- Zweite Figur desselben Helden: Helfer im Kampf ----
       o.neueFigur baut eine vollstaendige Spielfigur mit allen Bewegungen,
       sie bekommt nur eine andere Haut. */
    H.figur = (id) => { const d = id === 'haupt' ? (ANZUEGE.find((a) => a.id === H.anzug) || {}).datei : held(id).datei; return d ? lade(d).then((g) => H.figurAus(g)) : Promise.resolve(o.optik(() => o.neueFigur())); };
    /* Zweite Haut auf eine Helferfigur, erst einmal unsichtbar (Bergform im Film) */
    H.zweiteHaut = (v, datei) => lade(datei).then((g) => o.optik(() => { let vorbild = null; v.root.traverse((q) => { if (q.isSkinnedMesh && !vorbild) vorbild = q; }); if (!vorbild) return null; const teile = haut(g, v.root, vorbild); for (const m of teile) { m.material.userData.visier = /Material005/.test(m.material.name); m.material.name = 'Helferhaut'; m.visible = false; vorbild.parent.add(m); } return teile; }));
    H.figurAus = function (g) {
      return o.optik(() => {
        const v = o.neueFigur(); let vorbild = null; const weg = []; v.root.traverse((q) => { if (q.isSkinnedMesh) { vorbild = vorbild || q; weg.push(q); } }); if (!vorbild) return null;
        const teile = haut(g, v.root, vorbild); for (const m of teile) { if(!m.material.userData.finger)m.material.name = 'Helferhaut'; vorbild.parent.add(m); } for (const q of weg) q.visible = false; return v;
      });
    };

    /* ---- Standfigur fuer die Base ----
       Eigenes Skelett in fester Haltung, danach steht es still. */
    const schatten = { value: 0 };
    function umriss(farbe) {
      const m = new T.MeshStandardMaterial({ color: 0x05070a, roughness: 1, metalness: 0, skinning: true });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uf = { value: new T.Color(farbe) };
        sh.fragmentShader = 'uniform vec3 uf;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', `
          float ur=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.4);
          gl_FragColor.rgb=gl_FragColor.rgb*.25+uf*(.02+.95*ur);
          #include <tonemapping_fragment>`);
      };
      m.customProgramCacheKey = () => 'cs-umriss-1';
      return m;
    }
    H.statue = function (id, wahl) {
      wahl = wahl || {};
      const vorlage = o.modell(); if (!vorlage) return Promise.resolve(null);
      const [k, d] = kleidFuer(id, wahl.anzug || 'nachtfaden'), h = held(id);
      const baue = (g) => o.optik(() => {
        const gruppe = new T.Group(), s = T.SkeletonUtils.clone(vorlage.scene); let vorbild = null; const weg = [];
        s.traverse((q) => { if (q.isSkinnedMesh) { vorbild = vorbild || q; q.castShadow = true; q.frustumCulled = false; if (g) weg.push(q); } });
        if (g) { const teile = haut(g, s, vorbild), e = vorbild.parent; for (const m of teile) { if (wahl.umriss) m.material = umriss(wahl.farbe || h.farbe); e.add(m); } for (const q of weg) q.parent.remove(q); }
        else if (wahl.umriss) for (const q of weg) q.material = umriss(wahl.farbe || h.farbe);
        if (vorlage.halten) vorlage.halten(s);
        s.scale.setScalar(vorlage.scale * (wahl.gross || 1)); s.position.y = vorlage.yOffset * vorlage.scale * (wahl.gross || 1);
        const c = o.clip(wahl.clip || 'idle');
        if (c) { const mx = new T.AnimationMixer(s); mx.clipAction(c).play(); mx.setTime((wahl.zeit || .1) * c.duration); }
        gruppe.add(s); gruppe.updateMatrixWorld(true);
        /* Fuesse auf den Boden der Gruppe */
        let tief = 9; const p = new T.Vector3(); s.traverse((q) => { if (q.isBone && /ToeBase$/i.test(q.name)) { q.getWorldPosition(p); tief = Math.min(tief, p.y); } });
        if (tief < 9) s.position.y -= tief - .012;
        gruppe.name = 'Standfigur_' + id; return gruppe;
      });
      return d ? lade(d).then(baue).catch(() => null) : Promise.resolve(baue(null));
    };
    H.schatten = schatten;
    return H;
  };
})();
