'use strict';
// Feste Karte, feste Zeitschritte, echte Eingaben und das geladene Spielmodell.
// Von der Projektwurzel aus mit node tools/pruef/animation-186.js starten.
const {starte}=require('./basis');
const assert=require('node:assert/strict');

(async()=>{
  const {page,b}=await starte(548,344,4711,{frierSofort:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try {
    const daten=await page.evaluate(()=>{
      const d=window.__dbg,p=d.player,v=d.heroVisual;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.setzeRegen(0);
      d.evAlleBeenden();
      d.mega.blockiere(true);
      for(const l of [d.enemies,d.cars,d.civilians])l.length=0;
      const ort=k=>v.knochen[k].getWorldPosition(new THREE.Vector3()).sub(p.pos);
      const w='KeyW',y='KeyZ',rechts='KeyD';
      const tasten=(...codes)=>{
        for(const k of [w,y,rechts])d.taste(k,codes.includes(k));
        d.mausRechts(codes.includes('netz'));
      };
      const tick=(n=1)=>d.schritt(1/60,n);
      function start(x,z,h,vy=0,vz=0,winkel=0,boden=false){
        tasten();
        d.setzePos(x,h,z);
        Object.assign(p,{state:boden?'ground':'air',onGround:boden,facing:winkel,attack:null,
          swing:null,wallInfo:null,zip:null,wall:null,kante:null,wandlauf:false,wandSchwung:0,
          wandSperre:0,jumps:0,landT:0,gleiten:false,wandSteuerung:null,eckBogen:null,eckT:0,
          luftSalto:0,saltoCd:0,warSchwung:0,rollT:0,hartLandung:0,fangPause:0,swingLock:false,
          luftDreh:null,aufprall:null,gleitAus:0,dreiPunktT:0,aktivGesprungen:false,hockeT:0});
        p.vel.set(0,vy,vz);
        d.kamStart(Math.PI+winkel,.12);
      }
      const pruefe=(ok,info)=>{if(!ok)throw Error(info+' ('+p.state+')');};
      const h=d.colliders.filter(c=>c.h>=40 && !c.klein && !c.keinKlettern &&
        c.x1-c.x0>=12 && c.z1-c.z0>=12).sort((a,b)=>b.h-a.h)[0];
      const x=(h.x0+h.x1)/2,z=h.z0-.48;
      const griff=()=>{
        start(x,z,d.groundYAt(x,z,2),0,0,0,true);
        tick(7);tasten(w,y);tick(100);
        pruefe(p.state==='climb','Wand nicht erreicht');
      };
      function folge(zustand,n){
        const namen=['head','lefthand','righthand','leftfoot','rightfoot'];
        let alt=namen.map(ort),max=0;
        for(let i=0;i<n;i++){
          tick();
          pruefe(p.state===zustand,zustand+' abgebrochen, Bild '+(i+1));
          const neu=namen.map(ort);
          max=Math.max(max,...neu.map((p,j)=>p.distanceTo(alt[j])));
          alt=neu;
        }
        pruefe(max<.36,'Gelenksprung '+max);
        return max.toFixed(3);
      }
      griff();tasten(w,'netz');
      const wand=folge('swing',53);
      pruefe(p.swing.anchor.z<h.z0 && p.pos.z<z-4,'Absprung in die Fassade');
      griff();tasten(y,rechts);tick(44);
      d.tippeSprung();tasten();
      const abstoss=folge('air',33);

      // Das höchste Haus hat freie Sicht auf die Straße. Am zweiten
      // Dach gegenüber dem Hochhaus ist auch ein Netzanker in Reichweite.
      const dach=()=>{start(-6.99266,-17.64,28.05,0,-6,Math.PI,true);tasten(w);tick(8);};
      start(x,h.z0+1.9,h.h,0,-6,Math.PI,true);tasten(w);tick(39);
      pruefe(p.state==='air' && p.vel.y<0 && !p.luftDreh,'Dachkante ohne Netz');
      dach();tick(24);
      pruefe(p.state==='air' && p.vel.y<0 && p.pos.z< -19.2,'Am 20-cm-Dachrand gestoppt');
      dach();tasten(w,'netz');tick(4);
      const dachnetz=folge('swing',25);
      start(25,-68,15,-3,19);tasten('netz',w);tick(67);tasten();tick();
      pruefe(p.luftDreh && p.luftSalto>.7,'Salto bei freier Flugbahn fehlt');
      const salto=folge('air',61);
      pruefe(!p.luftDreh,'Salto endet nicht');
      start(25,-68,23,-1.5,17);tasten('netz',w);tick(57);tasten(w);tick();
      pruefe(!p.luftDreh && p.vel.y<0,'Salto ohne Zeit zum Öffnen');

      const effekt=name=>d.szene.getObjectByName('Aufprall · '+name);
      const fall=hoehe=>{
        start(25,-68,hoehe);
        for(let i=0;!p.onGround && i<160;i++)tick();
        pruefe(p.onGround,'Boden verfehlt');
        tick(11);
        return p.aufprall;
      };
      const mittel=fall(7);
      pruefe(mittel && !mittel.gross && !effekt('Risse')?.visible,'Kleiner Fall beschädigt die Straße');
      const hoch=fall(53);
      pruefe(hoch?.gross && hoch.kraft>mittel.kraft && hoch.dauer>mittel.dauer,'Landung skaliert nicht');
      pruefe(ort('righthand').y<.15 && ort('rightleg').y<.14,'Faust und Knie fehlen');
      // Die Knochen liegen im Inneren der Hand und des Schuhs.
      // Für den sichtbaren Kontakt die tatsächlich verformte Haut messen.
      const tief={righthand:Infinity,leftfoot:Infinity,rightfoot:Infinity};
      const punkt=new THREE.Vector3();
      v.root.updateMatrixWorld(true);
      v.root.traverseVisible(mesh=>{
        if(!mesh.isSkinnedMesh)return;
        const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
        // Die GPU normalisiert gepackte GLB-Gewichte. In Three r128 liest
        // boneTransform dagegen bei Uint8 die ganzen Zahlen von 0 bis 255.
        // Nur den Messwert umrechnen, ohne das Spielmodell zu verändern.
        const g=skinWeight.array, div=!skinWeight.normalized?1:
          g instanceof Uint8Array?255:g instanceof Uint16Array?65535:1;
        let probe=mesh;
        if(div!==1){
          const gewichte=new Float32Array(skinWeight.count*4);
          for(let j=0;j<skinWeight.count;j++)for(let k=0;k<4;k++){
            const offset=skinWeight.isInterleavedBufferAttribute?j*skinWeight.data.stride+skinWeight.offset:j*4;
            gewichte[j*4+k]=g[offset+k]/div;
          }
          probe=Object.create(mesh);
          probe.geometry={attributes:{position,skinIndex,skinWeight:new THREE.BufferAttribute(gewichte,4)}};
        }
        for(let i=0;i<position.count;i++){
          const name=mesh.skeleton.bones[skinIndex.getX(i)].name.toLowerCase()
            .replace(/^mixamorig\d*:?/,'').replace(/_\d+$/,'').replace(/toe.*$/,'foot').replace(/hand.*$/,'hand');
          if(!(name in tief))continue;
          probe.boneTransform(i,punkt);
          punkt.applyMatrix4(mesh.matrixWorld);
          tief[name]=Math.min(tief[name],punkt.y-p.pos.y);
        }
      });
      for(const [k,dy] of Object.entries(tief))pruefe(dy>=-.003 && dy<.015,k+' Bodenabstand '+dy);
      const steine=effekt('Splitter');
      pruefe(effekt('Risse')?.visible && steine?.visible && steine.count>0 &&
        steine.instanceColor.count>=steine.count,'Bodenbruch oder Splitterfarben fehlen');
      d.tippeSprung();tick();
      pruefe(p.state==='air' && !p.aufprall,'Landung blockiert Sprung');
      tick(630);
      pruefe(!effekt('Risse').visible && !steine.visible,'Effekt bleibt stehen');
      const option=document.getElementById('setEffekte');
      option.value='aus'; option.dispatchEvent(new Event('change'));
      fall(53);
      pruefe(!effekt('Risse').visible && !steine.visible,'Effekte trotz ausgeschalteter Option');
      start(25,-68,53); tasten(w);
      for(let i=0;!p.onGround && i<160;i++)tick();
      pruefe(p.aufprall?.gross,'Landung mit gehaltenem W fehlt');
      const aufsetzpunkt=p.pos.clone();
      tick(9);
      pruefe(ort('righthand').y<.15 && p.pos.distanceTo(aufsetzpunkt)<.01,'Wegrutschen beim Stützen');
      tick(8);
      pruefe(!p.aufprall && p.vel.z>2,'W bleibt nach dem Abstützen blockiert');
      return {wand,abstoss,dachnetz,salto,mittel:mittel.dauer,hoch:hoch.dauer,tief};
    });
    assert.deepEqual(errors,[]);
    console.log('Wand, Dach, Netz, Salto, Landung und Bodenbruch geprüft',daten);
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
