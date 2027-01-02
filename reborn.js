/* City Swing – Reborn. Körperarbeit und Taktik ohne zusätzliche Uhren im Renderpfad.
   Alle Posen folgen der Spielzeit. Keine eigene Zufallsfolge für das Spiel. */
(function(root){
  'use strict';
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const weich=x=>{x=clamp(x);return x*x*(3-2*x)};
  const nach=(x,y,k,dt)=>x+(y-x)*(1-Math.exp(-k*dt));
  // Neigung, Schultervorlauf, Armbreite, Nachlaufzeit, Asymmetrie und Handstellung.
  const gang={
    haupt: [.096,.155,.035,12,.038,-.135],
    kobalt:[-.066,.041,.086,8,0,.074],
    sehne: [.112,.101,.024,15,-.184,-.211],
    orkan: [-.112,.139,.154,7,.133,.107],
    basalt:[.088,.213,.178,5.6,-.021,.151]
  };
  function bewegen(v,p,m,id,t,dt,tempo,ph,gesperrt){
    const k=v.knochen,werte=gang[id];
    if(!k?.spine1||!werte)return;
    const s=v.motion194?.id===id?v.motion194:(v.motion194={id,lauf:0,tempo,drall:0,bremse:0,kante:0,stand:0});
    const [vor,zug,breit,rate,seite,hand]=werte;
    const frei=p.state==='ground' && p.onGround && !p.dead && !p.attack && !p.haeltObjekt && !p.haeltGegner &&
      !p.duckt&&!p.symAn&&!p.platform&&!p.ein&&!p.aufprall&&!(p.hitT>0||p.schussT>0||p.landT>0||p.rollT>0||p.perchMix>.04)&&!gesperrt;
    const ab=clamp((s.tempo-tempo)*.28,-1,1);
    s.tempo=nach(s.tempo,tempo,rate,dt);
    s.bremse=nach(s.bremse,frei?ab:0,rate*1.6,dt);
    s.kante=nach(s.kante,clamp(Math.sin(p.facing-v.root.rotation.y)*4,-1,1),11,dt);
    const laeuft=frei && /^(run|walk|gehen|sprint)$/.test(p.anim);
    s.lauf=nach(s.lauf,laeuft?weich(tempo/6):0,laeuft?13:rate,dt);
    s.stand=nach(s.stand,frei&&p.anim==='idle'&&tempo<.35?1:0,5,dt);
    // Die Beine bestimmen den Takt. Bei auslaufender Pose über die Phasengrenze nicht zurückspringen.
    const ziel=Number.isFinite(ph)?ph*2*Math.PI:s.phase||0;
    s.phase=ziel;
    const drall=Math.sin(ziel+.38);
    s.drall=nach(s.drall,drall*s.lauf,2.1*rate,dt);
    // Angular velocity survives the renderer catching up to the facing angle.
    const yaw=Number.isFinite(s.richtung)?p.facing-s.richtung:0;
    s.richtung=p.facing;
    s.neigung=nach(s.neigung||0,frei?clamp(Math.sin(yaw)/Math.max(dt,.008)*.16,-1,1)*s.lauf:0,9,dt);
    if(!frei)return;
    const weit=s.lauf,schritt=weit*drall,schulter=s.drall*zug;
    const puls=s.stand*Math.sin(1.48*t+seite*8);
    // Der Bremsimpuls ist kurz. Erst kippt der Oberkörper nach vorn,
    // dann ziehen die Unterarme nach. Die Gangphase kommt aus dem Clip.
    const last=id==='basalt'?1.26:id==='kobalt'?.78:1;
    const antritt=clamp(-s.bremse),stopp=clamp(s.bremse);
    const nachlauf=s.nachlauf=nach(s.nachlauf||0,s.bremse,rate*.8,dt);
    const tritt=weit*Math.sin(2*ziel-.38);
    const nick=vor*weit+.126*antritt+.17*stopp-.095*nachlauf+.043*tritt*last;
    const verlagerung=.063*last*s.drall+.028*puls;
    m.dreh(k.spine,.048*tritt,-.068*s.drall,-verlagerung);
    m.dreh(k.head,-.035*tritt,.055*s.drall,.48*verlagerung);
    const kurve=clamp(weit*s.kante+.78*s.neigung,-1,1);
    // Transfer the weight to the planted side, then let the shoulders follow.
    const feder=weit*Math.sin(2*ziel-.94), lastwechsel=weit*Math.sin(ziel-.36);
    const schub=id==='basalt'?1.26:id==='sehne'?.73:id==='kobalt'?.82:1;
    m.dreh(k.spine,.046*feder*schub+.075*antritt,-.069*lastwechsel,.105*kurve-.051*lastwechsel*schub);
    m.dreh(k.spine2,-.028*feder*schub,.096*s.drall,.029*lastwechsel);
    m.dreh(k.neck,-.018*feder*schub-.063*antritt,-.036*s.drall,-.069*kurve+.023*lastwechsel);

    const winkel=schulter+seite*(.72*weit+.47*s.stand)+.09*kurve;
    m.dreh(k.spine1,nick*.72+.016*puls,-.31*schritt*zug-.027*puls,-.13*kurve+.027*s.drall+seite*.11*s.stand);
    m.dreh(k.spine2,nick*.28+.032*puls,winkel,.046*s.drall+seite*.21*puls);
    m.dreh(k.neck,-.86*nick-.022*puls,-.8*winkel+.29*schritt*zug+.26*kurve,.047*kurve);
    m.dreh(k.head,-.016*puls,.16*kurve-.021*puls,-.051*s.drall);
    for(const j of [1,-1]){
      const arm=j>0?'left':'right';
      const w=weit+.31*s.stand;
      const offen=breit*w+.045*j*kurve+.04*Math.abs(s.bremse);
      m.dreh(k[arm+'shoulder'],.044*s.bremse,j*(.061*schritt+.56*offen),j*.063*s.drall);
      m.dreh(k[arm+'arm'],j*zug*(schritt-s.drall),j*offen,j*(.13*s.bremse+seite*w));
      const laden=Math.max(0,j*schritt);
      const schwung229=weit*Math.sin(ziel-.43);
      m.dreh(k[arm+'arm'],-.13*j*schwung229*schub,-.05*j*stopp,j*.047*antritt);
      m.dreh(k[arm+'forearm'],-.105*weit-.073*j*schwung229,.036*j*puls,0);
      m.dreh(k[arm+'hand'],.091*j*(schwung229-s.drall),0,.058*j*nachlauf);
      const pendel=last*(.21*stopp-.13*nachlauf);
      m.dreh(k[arm+'arm'],pendel-.095*j*schritt,0,j*(.11*stopp+.055*laden));
      m.dreh(k[arm+'forearm'],hand*w-.21*laden+.14*nachlauf,j*.079*s.drall,j*(.11*weit-.055*puls));
      m.dreh(k[arm+'hand'],.044*s.drall,-j*hand*w,j*.046*schritt);
    }
    // Sehne schützt den Bogen, Basalt stemmt die Schulter über dem belasteten Fuß.
    if(id==='sehne')m.dreh(k.leftforearm,-.18*weit,.21*weit,-.11*weit);
    if(id==='basalt')m.dreh(k.spine,.062*weit*(1-Math.cos(ziel*2)),0,.064*s.drall);
  }

  // Kombo mit Richtungswechsel nach einer gelandeten Faust. Nur bei bewusster
  // Seiteneingabe. Ohne Richtung bleibt die gesamte bestehende Rotation erhalten.
  const wechsel={
    haupt:['g_tritt_seit','hook','g_tritt_rund','punch3','g_tritt_dreh'],
    kobalt:['hook2','g_tritt_vorn','punch2','punch3'],
    sehne:['spin_l','hook2','g_tritt_seit','punch3'],
    basalt:['punch3','g_tritt_vorn','hook','hook2'],
    orkan:['g_tritt_rund','punch2','hook2','g_tritt_dreh']
  };
  function kette(p,id,type,i,dir){
    if(i===0 || type!=='punch'||!p.onGround||!p.combo||!(p.comboTimer>0))p.wechsel196=null;
    if(!p.onGround||type!=='punch'||i<1||!p.combo||!wechsel[id]||!(p.comboTimer>0))return;
    if(i===1){
      const seite=dir?dir.x*Math.cos(p.facing)-dir.z*Math.sin(p.facing):0;
      p.wechsel196=Math.abs(seite)>.72?{id,s:Math.sign(seite)}:null;
    }
    if(p.wechsel196?.id===id)return wechsel[id];
  }
  // Gegengewicht nur vor und nach dem Kontakt. Das Ende bleibt der Hand-IK überlassen.
  const stil224={haupt:[1,1,.95],basalt:[1.55,.72,1.35],sehne:[.72,1.42,.74],kobalt:[.88,.8,1.55],orkan:[1.1,1.24,1.16]};
  function auftakt(v,m,a,treff,held){
    if(!a||a.tritt?.vorlauf>0||!v.knochen)return;
    const k=v.knochen,seite=a.wechsel196||(a.arm==='L'?-1:1), x=a.t;
    const [last,schwung,schutz]=stil224[held]||stil224.haupt;
    const staerke=a.wechsel196?1:a.type==='kick'?.78:.6;
    const vor=Math.max(.08,Math.min(.86,treff));
    const hole=Math.sin(Math.PI*weich(x/(vor*.88)));
    // Free the strike pose at contact so the wrist solver owns the reach.
    const kontakt=x<vor?Math.sin(Math.PI*weich((x-vor*.28)/(.72*vor))):-.65*Math.sin(Math.PI*weich((x-vor)/(.72*(1-vor))));
    const kraft=kontakt*staerke*last, hak=a.type==='kick';
    const schlag=a.arm==='L'?'left':'right',gegen=schlag==='left'?'right':'left';
    m.dreh(k.spine1,.077*kraft,-seite*.095*kraft,.043*seite*kraft);
    m.dreh(k.spine2,.033*kraft,-seite*.074*kraft,-.028*seite*kraft);
    m.dreh(k.neck,-.091*kraft,.134*seite*kraft,0);
    m.dreh(k[gegen+'forearm'],-.26*(hole+.51*kontakt)*schutz,0,.07*seite*kontakt);
    if(!hak)m.dreh(k[schlag+'shoulder'],.037*kraft,-seite*.128*kraft,0);
    const zurueck=Math.sin(Math.PI*weich((x-treff-.04)/(1-treff-.04)));
    const d=seite*(a.stufe%2===0?-1:1)*(hole-.73*zurueck)*schwung*staerke;
    m.dreh(k.spine1,(.11*hole-.062*zurueck)*last*staerke,0,a.type==='kick'?-.12*d:.036*d);
    m.dreh(k.spine,.085*hole,.19*d,-.1*d);
    m.dreh(k.spine2,.06*hole,.135*d,-.08*d);
    m.dreh(k.neck,-.075*hole,-.24*d,.13*d);
    m.dreh(k[a.arm==='L'?'rightforearm':'leftforearm'],-.23*hole*schutz,0,.2*d);
  }
  // Den schon berechneten Stoß drehen, keine zusätzliche Energie erzeugen.
  function stoss(e,a,x,z,impuls,t){
    const s=a.wechsel196||(a.arm==='L'?-1:1);
    const haken=a.art==='hook'||a.art==='hook2',rund=/rund|dreh|spin_l/.test(a.art);
    const typ=e.typ?.art, masse=typ==='brecher'?.48:typ==='waechter'?.68:1;
    const schraeg=e.boss||e.training||e.miniBoss||a.hebt||a.feger||a.schatten||!a.tritt?0:
       masse*s*(rund?.43:haken?.19:a.wechsel196?.26:0);
    const c=Math.cos(schraeg),q=Math.sin(schraeg);
    e.vel.x+=(x*c-z*q)*impuls;e.vel.z+=(x*q+z*c)*impuls;
    if(e.boss||e.dead||e.training||!a.tritt||a.feger)return;
    const alt=e.reiz196,rest=alt?alt.kraft*clamp(1-(t-alt.t)/.32):0;
    const art=a.type||a.art;
    e.muster224={art,t,n:e.muster224?.art===art&&t-e.muster224.t<1.5?e.muster224.n+1:1};
    e.reiz196={t,s,quer:x*Math.cos(e.facing||0)-z*Math.sin(e.facing||0),hub:a.hebt?1:a.type==='kick'?.75:.4,
       kraft:Math.min(1.12*masse,masse*clamp(impuls*.17,.25,1)+rest*.34),dreh:haken||rund?1:.42};
  }
  function reaktion(e,m,t){
    const r=e.reiz196,k=e.visual?.knochen;
    if(!r||!k)return;
    const u=t-r.t;
    if(u<0||u>.41||e.dead||e.gehalten||e.attack){e.reiz196=null;return}
    const feder=(z)=>z<0?0:Math.sin(17*z)*Math.exp(-6.4*z)*(1-weich((z-.24)/.11));
    const torso=feder(u)*r.kraft,kopf=feder(u-.041)*r.kraft;
    const versatz=feder(u-.068)*r.kraft;
    m.dreh(k.head,-.15*kopf*r.hub,.13*versatz*r.s,.074*versatz*r.quer);
    for(const j of [1,-1]){
      const arm=j>0?'left':'right';
      m.dreh(k[arm+'shoulder'],-.16*torso,.21*j*versatz,-.073*j*torso);
      m.dreh(k[arm+'forearm'],-.24*versatz,0,.18*j*versatz);
    }
    m.dreh(k.spine,-.085*torso,.16*r.quer*torso,-.2*r.quer*feder(u-.028)*r.kraft);
    m.dreh(k.spine1,.23*(1-r.hub)*torso,.21*r.s*r.dreh*torso,.13*r.s*torso);
    m.dreh(k.spine2,-.33*r.hub*torso,.37*r.s*r.dreh*torso,0);
    m.dreh(k.neck,-.38*r.hub*kopf,.23*r.s*kopf,.12*r.s*kopf);
  }
  // Der reservierte Sektor bleibt erhalten. Der Flinke kreuzt nach außen,
  // der Brecher verkürzt und die Schildseite stellt sich dem Laufweg entgegen.
  function posten(e,p,zeit,abstand){
    if(e.boss||e.miniBoss||e.training||e.target!=='player'||e.state!=='chase'||e.flieht||e.vor||e.schutzBis>zeit)return 0;
    const art=e.typ?.art, j=e.fluegel||e.ringDreh||1;
    const seit=p.vel.x*Math.cos(e.facing)-p.vel.z*Math.sin(e.facing);
    const druck=clamp(seit/5,-1,1);
    const w=weich((abstand-1.6)/1.9);
    switch(art){
      case 'flink':return w*(j*.26-.16*druck);
      case 'duellant':return w*(-.21*druck+.15*Math.sin(zeit*1.85+(e.phase||0)));
      case 'waechter':return -.16*w*druck;
      case 'stuermer':return -.29*w*druck;
      default:return 0;
    }
  }
  // Nur bekannte Gegner entscheiden situativ. Nie einen laufenden Angriff umplanen.
  function taktik(e,p,d){
    if(e.boss||e.miniBoss||e.training||e.target!=='player'||!p.vel||!p.onGround||p.dead||e.flieht)return;
    const quer=Math.abs(p.vel.x*Math.cos(e.facing)-p.vel.z*Math.sin(e.facing));
    const raus=p.vel.x*Math.sin(e.facing)+p.vel.z*Math.cos(e.facing);
    let name;
    const gelesen=e.muster224?.n>=3 && e.reiz196 && p.attack;
    switch(e.typ.art){
      case 'brecher':name=gelesen?'boden':quer>2.6?'haken':d<1.17?'boden':raus>1.3?'hammer':null;break;
      case 'waechter':name=p.attack||raus< -1.5?'schild':quer>2.4?'haken':null;break;
      case 'duellant':name=raus>1.45?'stich':quer>2.35?'hieb_b':null;break;
      case 'flink':name=gelesen?'dreh':quer>2.5?'rund':raus>1.5?'dreh':d<1.1?'jab_l':null;break;
      case 'stuermer':name=quer>2?'haken':raus>1?'hart':null;break;
      case 'werfer':name=d<1.1?'jab_r':null;break;
      case 'schlaeger':name=raus>1.5?'vorn':null;break;
    }
    if(name!==e.letzterHieb)return name;
  }
  // Ergänzungen immer vor der folgenden Clip-Auswertung zurücknehmen.
  function loese(c){
    const g=c.geste198;
    if(g)for(const teil of g.teile)if(teil.aktiv){
      teil.b.quaternion.copy(teil.q);teil.aktiv=false;
    }
  }
  function alltag(c,p,t,dt,dist,speed,blockiert){
    const k=c.visual?.knochen;
    if(!k?.head||dist>17||blockiert||c.schreck190||c.state!=='walk'||c.gafft||c.handy?.visible||c.filmt){
      if(c.geste198){c.geste198.gewicht=0;c.geste198.war=false}
      return;
    }
    const paar=c.gehZustand==='sozial'&&c.sozialPartner;
    const amRand=c.gehZustand==='warten';
    const hoch=p.pos.y-c.pos.y;
    const folgt=!paar&&!amRand&&dist<11&&hoch>2.7&&
      (p.swing||p.flug)&&Math.cos(Math.atan2(p.pos.x-c.pos.x,p.pos.z-c.pos.z)-c.facing)>.25;
    if(!paar&&!amRand&&!folgt&&!c.geste198)return;
    const g=c.geste198??={gewicht:0,teile:[],x:0,y:0,z:0,rede:0,seit:-9};
    const frei=paar||amRand||folgt;
    if(frei){
      const a=t+(c.ziviNr||0)*.717;
      const redet=paar&&c.ruhePose==='froh';
      if(g.war&&!redet&&paar)g.seit=t;
      g.war=!!redet;
      const takt=t-g.seit, zustimmen=takt<.71?Math.sin(7.7*takt)*Math.sin(Math.PI*takt/.71):0;
      const zyklus=a%5.8;
      // Erst zum Verkehr von links, dann kurz nach rechts sehen.
      const blick=weich(zyklus/.41)-weich((zyklus-1.23)/.59)-weich((zyklus-2.11)/.34)+weich((zyklus-2.96)/.57);
      const ziel=paar?c.sozialPartner.pos:p.pos;
      const relativ=Math.sin(Math.atan2(ziel.x-c.pos.x,ziel.z-c.pos.z)-c.facing);
      const x=folgt?-.57:amRand?-.044:redet?.062*Math.sin(a*6.13):.186*zustimmen+.041*Math.sin(a*3.1);
      const y=amRand?.71*blick:folgt?.79*relativ:relativ*.51+.087*Math.sin(a*2.35);
      g.x=nach(g.x,x,12,dt);g.y=nach(g.y,y,8,dt);
      g.z=nach(g.z,paar?(redet?-.092:.124)*Math.sin(1.38*a):-.112*y,8,dt);
      g.rede=nach(g.rede,redet?1:0,11,dt);
    }
    g.gewicht=nach(g.gewicht,frei?1:0,9,dt);
    if(g.gewicht<.002)return;
    let i=0;
    function pose(b,x,y,z){
      if(!b)return;
      const q=g.teile[i]??={q:b.quaternion.clone()};i++;
      q.b=b;q.aktiv=true;q.q.copy(b.quaternion);
      b.rotateX(x*g.gewicht);b.rotateY(y*g.gewicht);b.rotateZ(z*g.gewicht);
    }
    pose(k.head,g.x*.73,g.y*.68,g.z);
    pose(k.neck,g.x*.27,g.y*.23,0);
    pose(k.spine2,.06*g.rede,g.y*.17,.031*g.rede*Math.sin(t*5));
    pose(k.rightshoulder,.03*g.rede,-.14*g.rede,.07*g.rede);
  }
  root.CITY_REBORN={loese,alltag,bewegen,kette,auftakt,stoss,reaktion,posten,taktik};
})(typeof window==='undefined'?module.exports:window);
