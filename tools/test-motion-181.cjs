'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { runtime, model, loadClip, THREE } = require('./animation-test-runtime.cjs');
const V = (...xyz) => new THREE.Vector3(...xyz);
const sides = ['left', 'right'];

// Das echte Spiel-Skelett auf einer verschobenen Fassade. Eine Änderung am
// normalen Kriechen darf nicht die neue Pose an der Wand ermöglichen.
function wand(hz, crawl = loadClip('kriechen')) {
  const r = runtime(), clips = [loadClip('idle'), loadClip('run')];
  if (crawl) clips.push(crawl);
  const v = r.env.makeGlbVisual(model(clips));
  const plane = -63, dt = 1/hz, center = V(0,20,plane+.23);
  const at = name => v.knochen[name].getWorldPosition(V());
  v.root.rotation.y = Math.PI;
  function step(x, y, run = false, extra = {}) {
    const vel = V(x,y,0);
    center.addScaledVector(vel,dt);
    v.root.position.copy(center);
    r.env.player.pos.copy(center);
    v.play('climb', { wandModus: run ? 'lauf' : 'kriechen', wandKriechen:true,
      wandKontakt:true, tempo: run ? 1.4 : vel.length(), speed:0 },dt);
    v.wandKriechen(1,.30,0,run,true,dt,run);
    v.root.position.z += plane + (run ? .455 : .23) - at('hips').z;
    if (run) v.kletternEnde(true);
    else v.laufWand=null;
    if (run) v.wandLaufschritt({nx:0,nz:1,fl:plane},vel,dt,1);
    else v.poseWandKontakt(0,1,plane,vel,dt,1,{luft:18,...extra});
  }
  return { v, at, step, plane };
}

test('Die Wand nutzt eine eigene Kopie der Hüftspur. Ohne Kriechdatei bleiben Griffe möglich', () => {
  const crawl = loadClip('kriechen');
  const hip = crawl.tracks.find(t => /hips\.quaternion$/i.test(t.name));
  const samples = hip.values.slice();
  for (const clip of [crawl,null]) {
    const {v,step,at} = wand(60,clip);
    for (let i=0;i<80;i++) step(0,2.6);
    assert.equal(v.aktuellerClip,clip ? 'wandzug' : 'idle');
    assert.ok(at('head').y > at('hips').y+.3);
    assert.ok(['lefthand','righthand','leftfoot','rightfoot'].some(n=>v.kletterAnker(n)));
  }
  assert.deepEqual(hip.values,samples);
});

for (const hz of [24,30,60,120]) {
  test('Kriechbewegung mit wechselnder Schulter und angezogenem Knie, '+hz+' Hz', () => {
    const { step, at, plane } = wand(hz);
    const hoch = {left:-1,right:-1}, tief = {left:1,right:1};
    let links = 0, rechts = 0;
    for (let i=0;i<2*hz;i++) {
      step(0,2.6);
      if (i<hz*.4) continue;
      const hip = at('hips'), diff = at('leftarm').y-at('rightarm').y;
      links = Math.max(links,diff);
      rechts = Math.max(rechts,-diff);
      assert.ok(at('head').z-plane>.15);
      for (const side of sides) {
        const knee = at(side+'leg');
        hoch[side] = Math.max(hoch[side],knee.y-hip.y);
        tief[side] = Math.min(tief[side],knee.y-hip.y);
        assert.ok(knee.z>plane+.075 && knee.z<hip.z+.04,'Beugung zur Wand');
        assert.ok(knee.distanceTo(at(side+'hand'))>.17,'Platz zum Umgreifen');
      }
    }
    assert.ok(links>.085 && rechts>.085,'beide Schultern führen abwechselnd');
    for (const side of sides) assert.ok(hoch[side]>.05 && tief[side]<-.27,side);
  });

  test('Hoch- und Quersprint mit Abdruck und Armwechsel, '+hz+' Hz', () => {
    for (const dir of [-1,0,1]) {
      const {v,step,at,plane} = wand(hz);
      const weg = V(dir,dir ? 0 : 1,0);
      const count = {left:0,right:0}, start = {}, len = {};
      let vor = 0, zurueck = 0, prev = {};
      for (let i=0;i<2*hz;i++) {
        step(weg.x*10.25,weg.y*10.25,true);
        if (i<hz*.4) continue;
        const hip = at('hips'), kopf = at('head');
        assert.ok(kopf.sub(hip).dot(weg)>.39,'Körper zeigt in Laufrichtung');
        const diff = at('lefthand').sub(at('righthand')).dot(weg);
        vor = Math.max(vor,diff);
        zurueck = Math.max(zurueck,-diff);
        for (const side of sides) {
          const foot = at(side+'foot'), rel = foot.clone().sub(hip);
          if (prev[side]) assert.ok(rel.distanceTo(prev[side])*hz<14,'Ruck beim Abheben');
          prev[side] = rel;
          assert.ok(at(side+'hand').z>plane+.125,'Hand vor dem Glas');
          if (!v.laufWand[side]) { len[side]=0; continue; }
          if (!len[side]) { start[side]=foot; len[side]=0; }
          assert.ok(foot.distanceTo(start[side])<.012,'tragender Fuß rutscht');
          // Beim Abdruck liegt der Vorfuß an. Das Sprunggelenk ist
          // wegen der angehobenen Ferse weiter vom Glas entfernt.
          assert.ok(Math.abs(foot.z-plane-.20)<.012);
          pruefeSchuh(v,at,plane,side);
          if (++len[side]===Math.ceil(.06*hz)) count[side]++;
        }
      }
      assert.ok(count.left>=3 && count.right>=3,'beide Füße tragen');
      assert.ok(vor>.4 && zurueck>.4,'beide Arme schwingen');
    }
  });
}

test('Beim Queren nach links und rechts sind die Griffe höhenversetzt und vor dem Gesicht frei', () => {
  for (const hz of [30,60,120]) {
    const {at,step,v} = wand(hz);
    for (const dir of [1,-1]) {
      const phasen = {left:0,right:0}, dauer = {left:0,right:0};
      for (let i=0;i<2.5*hz;i++) {
        step(dir*2.6,0);
        if (i<.4*hz) continue;
        assert.ok(at('lefthand').distanceTo(at('righthand'))>.17,'Hände überlagern sich');
        for (const side of sides) {
          const hand = side+'hand';
          assert.ok(at(hand).distanceTo(at('head'))>.17,'Griff am Kopf');
          if (!v.kletterAnker(hand)) dauer[side]=0;
          else if (++dauer[side]===Math.ceil(.105*hz)) phasen[side]++;
        }
      }
      assert.ok(phasen.left>=2 && phasen.right>=2,'beide Hände belasten');
    }
  }
});

// 1.8.2 – In der Rückansicht kann ein Handgelenk trotz genügend 3D-Abstand
// vor dem Kopf verschwinden. Darum auch die Projektion auf die Fassade messen.
for (const hz of [24,30,60,120]) {
  test('Quergang hält Gesicht und Knie frei, Hand vor gleichseitigem Fuß, '+hz+' Hz', () => {
    const {v,step,at} = wand(hz);
    const winkel = (a,b,c) => a.sub(b).angleTo(c.sub(b))*180/Math.PI;
    for (const dir of [-1,1]) {
      const kontakt = new Set(), griff = {}, folge = {left:0,right:0};
      for (let i=0;i<2.2*hz;i++) {
        step(dir*2.6,0);
        if (i<.45*hz) continue;
        const kopf = at('head'), becken = at('hips');
        // A und D drehen die Körperachse um 90°. Rechts vom Körper
        // liegt jetzt bei D unterhalb, bei A oberhalb der Hüfte.
        const breite = -dir*(at('rightfoot').y-at('leftfoot').y);
        assert.ok(dir*(kopf.x-becken.x)>.41,'Kopf muss vorausgehen');
        assert.ok(breite>.16 && breite<.94,'Knöchel kreuzen oder spreizen sich zu weit');
        for (const seite of sides) {
          const s = seite==='left' ? -1 : 1;
          const hand = at(seite+'hand'), fuss = at(seite+'foot');
          assert.ok(-dir*s*(hand.y-kopf.y)>.14,'Hand vor dem Gesicht');
          assert.ok(-dir*s*(fuss.y-becken.y)>.045,'Fuß unter die andere Hüfte gezogen');
          assert.ok(winkel(at(seite+'arm'),at(seite+'forearm'),hand)>49,'Ellbogen eingeklappt');
          assert.ok(winkel(at(seite+'upleg'),at(seite+'leg'),fuss)>60,'Knie eingeklappt');
          for (const art of ['hand','foot']) {
            const name = seite+art;
            if (!v.kletterAnker(name)) { kontakt.delete(name); continue; }
            if (kontakt.has(name)) continue;
            kontakt.add(name);
            if (art==='hand') griff[seite]=i;
            else if (griff[seite]!==undefined) {
              // Etwa ein Viertel des Schritts, mit einer Bilddauer Spielraum.
              const dt = (i-griff[seite])/hz;
              if (dt>=.09-1/hz && dt<=.13+1/hz) folge[seite]++;
              delete griff[seite];
            }
          }
        }
      }
      for (const seite of sides) assert.ok(folge[seite]>=3,seite+' setzt nicht nach');
    }
  });

  test('Direkte Umkehr in unterschiedlichen Schrittphasen, '+hz+' Hz', () => {
    const {v,step,at} = wand(hz);
    const glieder = sides.flatMap(s=>['forearm','hand','leg','foot'].map(n=>s+n));
    const pose = () => glieder.map(n=>at(n).sub(at('hips')));
    for (let n=0;n<12;n++) {
      const tempo = n%2 ? -2.6 : 2.6;
      for (let i=0;i<Math.round(hz*(.6+n*.037));i++) step(tempo,0);
      let davor = pose();
      for (let i=0;i<hz*.4;i++) {
        step(-tempo,0);
        assert.ok(glieder.some(name=>v.kletterAnker(name)),'alle Stützen gelöst');
        const jetzt = pose();
        jetzt.forEach((ort,j)=>{
          assert.ok(ort.distanceTo(davor[j])*hz<8,glieder[j]+' springt bei der Umkehr');
        });
        davor = jetzt;
      }
    }
  });
}

// 1.8.3 – Beide Abdrücke aus dem hohen Griff nachstellen. Wenn die Hand
// gerade durch die Schulter fährt, klappt der Ellenbogen auf 22–31° zu.
test('Die obere Hand löst sich im Bogen neben der Schulter',()=>{
  const hz=60;
  for (const [s,dauer] of [['left',.51],['right',.76]]) {
    const {at,step}=wand(hz);
    for (let i=0;i<.75*hz;i++) step(0,0);
    for (let i=0;i<Math.round(dauer*hz);i++) step(0,2.6);
    assert.ok(at(s+'hand').y-at(s+'arm').y>.38,'Ausgangsgriff oben');
    for (let i=0;i<.2*hz;i++) {
      step(0,10.4-5.9*Math.exp(-15*i/hz),true);
      const ellbogen=at(s+'forearm');
      const winkel=at(s+'arm').sub(ellbogen).angleTo(at(s+'hand').sub(ellbogen));
      assert.ok(winkel>Math.PI/4,s+' klappt beim Lösen ein');
    }
  }
});

// Ein korrekt platzierter Knöchel reicht nicht. Auch die Spitze
// muss die Wand erreichen, ohne dass der Vorfuß zur Wade zurückklappt.
function pruefeSchuh(v,at,plane,s) {
  const fuss=at(s+'foot'), zeh=at(s+'toebase');
  const winkel=at(s+'leg').sub(fuss).angleTo(zeh.clone().sub(fuss))*180/Math.PI;
  const spitze=v.knochen[s+'toebase'].children[0].getWorldPosition(V());
  assert.ok(winkel>74 && winkel<150, s+' Sprunggelenk '+winkel);
  assert.ok(zeh.z<plane+.075 && zeh.z>plane+.05, s+' Ballen');
  assert.ok(spitze.z>=plane-.001 && spitze.z<plane+.012, s+' Spitze '+(spitze.z-plane));
  return spitze;
}

for (const hz of [24,30,60,120]) {
  test('Vorfuß trägt an der Wand in Ruhe, aufwärts, seitwärts und diagonal, '+hz+' Hz',()=>{
    const {v,step,at,plane}=wand(hz);
    for (const [x,y] of [[0,0],[0,2.6],[2.6,0],[-2.6,0],[-1.84,1.84],[0,0]]) {
      const kontakt={}, anzahl={left:0,right:0};
      for (let i=0;i<hz*1.25;i++) {
        step(x,y);
        if (i<.38*hz) continue;
        for (const s of sides) {
          if (!v.kletterAnker(s+'foot')) { kontakt[s]=null; continue; }
          const spitze=pruefeSchuh(v,at,plane,s);
          if (!kontakt[s]) kontakt[s]=spitze;
          assert.ok(spitze.distanceTo(kontakt[s])<.009, 'Spitze rutscht beim Stützen');
          anzahl[s]++;
        }
      }
      for (const s of sides) assert.ok(anzahl[s]>.12*hz,s+' trägt nicht');
    }
  });

  test('Aus dem letzten Tritt anlaufen, abbremsen und erneut antreten, '+hz+' Hz',()=>{
    for (const dir of [0,1,-1,Math.SQRT1_2]) {
      const {v,step,at,plane}=wand(hz);
      const weg=V(dir,Math.sqrt(1-dir*dir),0);
      const glieder=sides.flatMap(s=>['leg','foot','forearm','hand'].map(k=>s+k));
      let davor, becken, lief;
      function abschnitt(lauf,zeit,tempo,ziel=tempo) {
        for(let i=0;i<Math.round(zeit*hz);i++) {
          const vWand=weg.clone().multiplyScalar(ziel+(tempo-ziel)*Math.exp(-15*i/hz));
          step(vWand.x,vWand.y,lauf);
          const hip=at('hips'), pose=glieder.map(k=>at(k).sub(hip));
          if (davor && lief!==lauf) {
            assert.ok(hip.clone().sub(becken).sub(vWand.multiplyScalar(1/hz)).length()*hz<3,
              'Becken springt beim Wechsel');
            pose.forEach((ort,j)=>assert.ok(ort.distanceTo(davor[j])*hz<11,glieder[j]+' springt beim Wechsel'));
          }
          if (v.wandWechsel?.von) {
            for (const s of sides) {
              const f=at(s+'foot');
              assert.ok(f.z>plane+.196,'Knöchel zu nah am Glas');
              assert.ok(at(s+'leg').sub(f).angleTo(at(s+'toebase').sub(f))>1.28,'Schuh knickt ein');
            }
          }
          davor=pose; becken=hip; lief=lauf;
        }
      }
      abschnitt(false,.6,2.6);
      abschnitt(true,.46,4.6,10.4);
      abschnitt(true,.07,8,2.6);
      abschnitt(false,.08,3.55,2.6);
      abschnitt(true,.09,4.6,7);
      abschnitt(false,.3,3.3,0);
      abschnitt(false,.5,0);
      assert.ok(!v.wandWechsel?.von && !v.laufWand,'alter Antritt läuft weiter');
      for (const s of sides) {
        assert.ok(v.kletterAnker(s+'hand') && v.kletterAnker(s+'foot'),'kein Halt nach Abbremsen');
        pruefeSchuh(v,at,plane,s);
      }
    }
  });
}
