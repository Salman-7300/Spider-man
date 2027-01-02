'use strict';
// node tools/pruef/schlagabtausch.js
// Reale Eingaben, Mixer, Kamera und Schadenslogik im Browser. Bei der
// Abwehr wird nur die Typverteilung der Prüffigur gezielt eingestellt.
const {starte}=require('./basis');

(async()=>{
  const {b,page}=await starte(768,432,4711,{frierSofort:true});
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  try{
    const ergebnis=await page.evaluate(()=>{
      const d=window.__dbg,p=d.player, V=THREE.Vector3;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.evAlleBeenden(); d.mega.blockiere(true);
      for(const auto of d.cars)auto.mesh.visible=false;
      d.cars.length=0;
      if(d.stufe<3)d.addScore(60000);
      let hz=60;
      const t=(n=1)=>d.schritt(1/hz,n);
      const pruefe=(ok,info)=>{if(!ok)throw Error(info+' bei '+hz+' Hz');};
      function bis(test,max=2) {
        for(let i=0;i<hz*max && !test();i++)t();
        pruefe(test(),'Zeitlimit '+test+' '+JSON.stringify([p.combo,p.attack?.art,p.attack?.t,p.state]));
      }
      function neu() {
        for(const e of d.enemies){e.dead=true;e.deadT=.01;e.liegt=true;}
        t(Math.ceil(hz*.65));
        d.setzePos(25,d.groundYAt(25,21,2),21);d.kamStart(Math.PI,.12);
        Object.assign(p,{dead:false,onGround:true,state:'ground',attack:null,attackCd:0,attackBuffer:null,
          facing:0,combo:0,comboTimer:0,landT:0,anlaufT:0,stufe:0,rollT:0,hartLandung:0,
          hp:100,regenCd:9,iFrames:0,ziel:null,hitT:0,konterT:0,konterZiel:null,netzChance:null,
          netzSchuss:null,dodgeT:0,luftKombo:0,luftFenster:0,zip:null,duell:null,gleiten:false,schmetter:null,luftDreh:null});
        t(Math.ceil(.25*hz));
      }
      function gegner(art='schlaeger',z=1.8,x=0) {
        const e=d.spawnGang(25+x,21+z,1,'event').enemies[0];
        e.pos.set(25+x,d.groundYAt(25+x,21+z,2),21+z);
        Object.assign(e,{typ:{...d.mega.ganoven().find(o=>o.art===art)},hp:600,hpMax:600,state:'chase',
          target:'player',anfuehrer:false,elite:false,blockT:0,blockCd:99,paradeCd:99,ausweichCd:99,
          attackCd:99,mut:1,facing:Math.PI});
        return e;
      }
      const taste=code=>{
        for(const type of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code}));
      };
      const klick=()=>document.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}));
      const aktion=c=>c==='M'?klick():taste('Key'+c);
      const folge=txt=>{for(const c of txt){bis(()=>p.attackCd<=0);aktion(c);}};
      const hinweis=()=>document.querySelector('#kampfHinweis:not([hidden])')?.dataset.aktion;
      const stelle=(id,w)=>{const a=document.getElementById(id);a.value=w;a.dispatchEvent(new Event('change'));};
      const teil=n=>d.heroVisual.knochen[n].getWorldPosition(new V()).sub(p.pos);
      const r={netz:[],schritt:[],film:[],abwehr:[],konter:[]};
      for(hz of [30,60,120]){
        neu();let e=gegner();klick();taste('KeyQ');
        pruefe(p.attackBuffer?.type==='web' && !e.webStufe,'Netz zu früh');
        bis(()=>p.combo===1);
        let max=0,alt=teil('righthand');
        for(let i=0;i<Math.ceil(.23*hz);i++){
          t();
          const neu=teil('righthand');max=Math.max(max,neu.distanceTo(alt));alt=neu;
        }
        pruefe(p.attack?.anschluss && p.schussHand==='R' && e.webStufe===1 && p.netzChance?.e===e,'Faust zu Netz');
        pruefe(max*hz<13.8,'Handsprung '+max);
        r.netz.push([hz,+max.toFixed(3)]);
        for(const code of ['KeyA','KeyD','KeyS']){
          neu();gegner();klick();bis(()=>p.combo===1);
          const start=p.pos.clone();
          d.taste(code,true);d.dodge();d.taste(code,false);
          let schritt=0,alt=['lefthand','righthand'].map(teil);
          for(let i=0;i<Math.ceil(.55*hz);i++){
            t();const h=['lefthand','righthand'].map(teil);
            for(let j=0;j<2;j++)schritt=Math.max(schritt,h[j].distanceTo(alt[j]));
            alt=h;
          }
          const weg=p.pos.clone().sub(start);
          const v=code==='KeyS'?-weg.z:code==='KeyD'?-weg.x:weg.x;
          pruefe(v>1.92 && v<2.66 && !p.attack && p.iFrames<=0 && p.rollT<=0,'Ausweichweg '+code+' '+JSON.stringify(weg));
          pruefe(schritt*hz<17,'Ausweichruck '+schritt);
          r.schritt.push([hz,code,+v.toFixed(2),+schritt.toFixed(3)]);
        }
        neu();e=gegner('flink');e.typ.ausweichen=1;e.ausweichCd=0;
        const x=e.pos.x;
        klick();pruefe(!e.iFrames,'Keine Abwehr vor der Ausholbewegung');
        bis(()=>p.attack?.hitDone);
        pruefe(e.hp===600 && p.combo===0 && e.iFrames>0,'Seitenschritt fehlt '+JSON.stringify([e.pos,e.abwehrBis,e.hp,e.iFrames]));
        t(Math.ceil(hz*.32));
        pruefe(Math.abs(e.pos.x-x)>.52 && e.iFrames<=0,'Seitenschritt bleibt stehen');
        r.abwehr.push([hz,+(e.pos.x-x).toFixed(2)]);
        neu();e=gegner();folge('RMF');
        pruefe(!d.abschlussBild(),'Zeitlupe vor dem Abschluss');
        bis(()=>!!d.abschlussBild());
        let w=0,tempo=1,maxY=0,langsam=0;
        for(let i=0;i<Math.ceil(hz*.86);i++){
          const f=d.abschlussBild();
          if(f){
            w=Math.max(w,f.gewicht);tempo=Math.min(tempo,f.tempo);
            if(f.tempo<.99)langsam+=1/hz;
            d.camera.updateMatrixWorld(true);
            if(f.gewicht>.6)for(const o of [p,e]){
              const proj=o.pos.clone().add(new V(0,1,0)).project(d.camera);
              maxY=Math.max(maxY,Math.abs(proj.y));
              pruefe(Math.abs(proj.x)<.94 && proj.z<1 && proj.z>0,'Figur außerhalb des Bilds');
            }
          }
          t();
        }
        pruefe(w>.96 && tempo<.32 && langsam>.26 && langsam<.4 && maxY<.82 && !d.abschlussBild(),'Kamerabogen '+[w,tempo,langsam,maxY]);
        r.film.push([hz,+tempo.toFixed(3),+langsam.toFixed(3),+maxY.toFixed(2)]);
      }
      hz=60;
      for(const art of ['Netz','Strg','Treffer']){
        let e;
        for(let i=0;i<10;i++){
          neu();e=gegner('duellant');e.typ.blockChance=1;e.blockCd=0;e.guard=94;
          klick();bis(()=>p.attack?.hitDone);
          if(e.antwort)break;
        }
        pruefe(e.antwort && e.blockT>0 && e.hp>593 && !p.combo && !d.abschlussBild(),'Deckung vor '+art+' '+JSON.stringify([e.hp,e.blockT,e.antwort]));
        bis(()=>e.warnT>0);
        pruefe(hinweis()==='antwort' && e.schlagPlan?.konter==='block','Konter ankündigen '+hinweis());
        const a=e.warnMax;
        if(art==='Netz'){
          taste('KeyQ');t(40);
          pruefe(e.webStufe && !e.attack && !e.antwort && !e.schlagPlan && e.warnT<=0 && p.hp===100,'Netz stoppt Konter');
        }else if(art==='Strg'){
          bis(()=>hinweis()==='ausweg');d.dodge();klick();bis(()=>p.combo===1);
          pruefe(!e.attack && p.hp===100 && e.hp<566 && !p.konterZiel,'Gegenkonter');
        }else{
          bis(()=>p.hp<100);
          pruefe(e.attack?.hitDone && e.attack.konter==='block','Unbeantworteter Konter');
        }
        r.konter.push([art,a,p.hp]);
      }
      for(const status of ['web','hinten','taumelt']){
        neu();const e=gegner('flink',1.25);
        e.typ.ausweichen=1;e.ausweichCd=0;
        if(status==='web'){e.webStufe=1;e.webT=1;}
        if(status==='hinten')e.facing=0;
        if(status==='taumelt')e.staggerT=.7;
        klick();bis(()=>p.attack?.hitDone);
        pruefe(e.hp<600 && !e.iFrames && !e.antwort,'Abwehr trotz '+status);
      }
      for(const fall of ['daneben','block','reduziert','aus','manuell','normal']){
        neu();const e=gegner();
        if(['aus','reduziert'].includes(fall))stelle('setEffekte',fall);
        if(fall==='manuell')stelle('setAutokam','aus');
        p.stufe=3;p.combo=p.comboTimer=2;taste('KeyF');
        if(fall==='daneben')e.pos.x+=8;
        if(fall==='block'){e.blockT=1;e.typ.guard=e.guard=500;}
        bis(()=>p.attack?.hitDone);t(6);
        const f=d.abschlussBild();
        if(['daneben','block','aus'].includes(fall))pruefe(!f,'Unerwünschtes Finale '+fall);
        else if(fall==='normal')pruefe(f?.gewicht>.28 && f.art==='tritt','Kein Abschluss');
        else pruefe(f && !f.gewicht,'Bewegung trotz '+fall);
        stelle('setEffekte','dynamisch');stelle('setAutokam','gleiten');
      }
      // Enger Durchgang neben einem Fahrzeug oder einer Hauskante.
      // Beide Flanken sind geschlossen, ein Gegner direkt vor uns.
      neu();
      const hindernisse=[-1,1].map(i=>d.testHindernis(25+1.6*i,22.58,1.63,0,4.2));
      try {
        const e=gegner('flink');e.typ.ausweichen=1;e.ausweichCd=0;
        klick();bis(()=>p.attack?.hitDone);
        pruefe(e.hp<600 && e.iFrames<=0,'Seitlich durch Hindernis');
        bis(()=>p.attackCd<=0);
        e.staggerT=1;e.ausweichCd=99;
        p.stufe=3;p.combo=p.comboTimer=2;taste('KeyF');
        bis(()=>!!d.abschlussBild());
        let max=0,versatz=0;
        const alt=d.camera.position.clone();
        for(let i=0;i<48;i++){
          t();
          const c=d.camera.position;
          versatz=Math.max(versatz,c.distanceTo(alt));alt.copy(c);
          max=Math.max(max,d.abschlussBild()?.gewicht||0);
          pruefe(Math.abs(c.x-25)<.785 || Math.abs(c.z-22.58)>.815 || c.y>4.2,'Kamera in Hindernis');
        }
        pruefe(max<.90 && versatz<.78,'Kamerabremse '+[max,versatz]);
        r.eng=[+max.toFixed(2),+versatz.toFixed(3)];
      } finally {for(const id of hindernisse)d.testHindernisWeg(id);}
      // Bei einem frühen Richtungswechsel darf die Faust keinen unbeteiligten
      // Gegner zu einer Abwehr verleiten. W bleibt beim Netzschuss gehalten.
      neu();
      const nah=gegner(),daneben=gegner('flink',2.4,1.2);
      daneben.typ.ausweichen=1;daneben.ausweichCd=0;
      d.taste('KeyW',true);
      klick();taste('KeyQ');bis(()=>!!p.attack?.anschluss);
      const stand=p.pos.clone();t(6);d.taste('KeyW',false);
      pruefe(!daneben.iFrames && daneben.ausweichCd<=0 && !daneben.antwort && nah.webStufe===1,
        'Zielwechsel oder Abwehr am falschen Ziel');
      pruefe(stand.distanceTo(p.pos)<.11,'Rutschen beim Netzschuss');
      return r;
    });
    if(fehler.length)throw Error(fehler.join('\n'));
    console.log(JSON.stringify(ergebnis));
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
