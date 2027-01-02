/* City Swing · Gebäude, Nahverkehr und Orientierung. Die Reliefdaten
   der Mauern und die Steuerung des Spielers bleiben im Hauptspiel. */
(function(host){
'use strict';
const namen=[
  ['West End','Riverside','Park Avenue','East End'],
  ['Hudson Sq','Grand Central','Lexington Ave'],
  ['Canal St','SoHo','Bowery']
];
const linien=['#237bea','#e47719','#098060'];
function stationsname(linie,x) {
  const pos=linie===1 ? (x+150)/100 : (x+100)/100;
  const liste=namen[linie-1];
  return liste[Math.max(0,Math.min(liste.length-1,Math.round(pos)))];
}
// Ein gemeinsames Trapezprofil für Bahn, Fahrgast und Anzeigetafel.
// Beschleunigungs- und Bremsweg sind auch bei großen Zeitschritten stetig.
const rampe=1.65;
function fahrtDauer(t,a,b){return Math.abs(b-a)/t.tempo+rampe;}
function fahrweg(t,sek,dauer){
  if(sek<rampe)return t.tempo*.5*sek*sek/rampe;
  const rest=dauer-sek;
  if(rest<rampe)return t.tempo*(dauer-rampe-.5*rest*rest/rampe);
  return t.tempo*(sek-.5*rampe);
}
function weiter(t,dt,halt) {
  const orte=t.linie.statX;
  if(t.halt==null){t.halt=t.richtung>0 ? 0 : orte.length-1;t.fahrt=0;}
  while(dt>1e-8){
    if(t.warten>0){
      const pause=Math.min(dt,t.warten); t.warten-=pause;dt-=pause;
      if(t.warten>0)break;
    }
    const a=orte[t.halt], b=orte[t.halt+t.richtung];
    const dauer=fahrtDauer(t,a,b),schritt=Math.min(dt,dauer-t.fahrt);
    t.fahrt+=schritt;dt-=schritt;
    t.x=a+t.richtung*fahrweg(t,t.fahrt,dauer);
    if(t.fahrt>=dauer-1e-8){
      t.x=b;t.halt+=t.richtung;t.warten=halt;t.fahrt=0;
      if(t.halt===0 || t.halt===orte.length-1)t.richtung*=-1;
    }
  }
  t.haelt=t.warten>0;
}
function ankunft(t,x,halt) {
  const orte=t.linie.statX;
  let i=t.halt??(t.richtung>0?0:orte.length-1),r=t.richtung;
  let zeit=t.warten-(t.fahrt||0);
  if(t.haelt && orte[i]===x)return {da:true,sek:Math.ceil(t.warten),r};
  for(let n=0;n<2*orte.length;n++){
    zeit+=fahrtDauer(t,orte[i],orte[i+r]);i+=r;
    if(i===0 || i===orte.length-1)r*=-1;
    if(orte[i]===x)return {da:false,sek:Math.ceil(Math.max(zeit,0)),r};
    zeit+=halt;
  }
  return null;
}
const anzeigen=[],nacht={value:0},zeit={value:0},zuege={value:null};
function flaeche(T,gruppe,w,h,x,y,z,ry,pixelX,pixelY){
  const c=document.createElement('canvas');c.width=pixelX;c.height=pixelY;
  const map=new T.CanvasTexture(c);map.anisotropy=4;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  m.position.set(x,y,z);m.rotation.y=ry;gruppe.add(m);
  return {m,g:c.getContext('2d'),map};
}
function bahnsteig(T,gruppe,box,x,dz,nr,seite,mitte,wand,kante,boden,decke){
  const farbe=parseInt(linien[nr-1].slice(1),16);
  const gleis=seite>0?1:2;
  const zielZ=kante+seite*1.35;
  // Signalträger über dem Laufweg, auf beiden Seiten lesbar.
  const h=decke-1.08;
  box(.19,1.02,4.23,x,h,zielZ+seite*.72,0x101822);
  for(const off of [-.98,2.4])box(.095,.69,.095,x,decke-.29,zielZ+seite*off,0x282f34);
  box(.22,.063,4.2,x,h+.46,zielZ+seite*.72,farbe);
  const tafel=flaeche(T,gruppe,4.1,.85,x+.106,h,zielZ+seite*.72+dz,Math.PI/2,768,160);
  const hinten=tafel.m.clone();hinten.position.x=x-.106;hinten.rotation.y=-Math.PI/2;
  gruppe.add(hinten);
  anzeigen.push({...tafel,hinten,nr,dz,x,seite,gleis,alt:''});
  // Das Wandbild sitzt über der Sitzbank auf der geschlossenen Seite.
  const wx=x-seite*7.7;
  const bild=flaeche(T,gruppe,7.55,1.64,wx,boden+2.42,wand-seite*.127+dz,seite>0?Math.PI:0,1024,224);
  const g=bild.g,grad=g.createLinearGradient(0,0,1024,224);
  grad.addColorStop(0,'#101f33');grad.addColorStop(.63,linien[nr-1]);grad.addColorStop(1,['#ed865e','#f5bd5e','#72c7c7'][nr-1]);
  g.fillStyle=grad;g.fillRect(0,0,1024,224);
  g.fillStyle='#ffe2a1';g.beginPath();g.arc(857,81,57,0,Math.PI*2);g.fill();
  for(let j=0;j<2;j++)for(let k=0;k<34;k++){
    const u=k*32-j*9,v=138+30*j-Math.abs(Math.sin(k*752+j+x*.19))*78;
    g.fillStyle=j?'#14233a':'rgba(24,38,65,.56)';g.fillRect(u,v,31,224-v);
    if((k+nr)%6===1){g.fillRect(u+7,v-19,16,24);g.fillRect(u+14,v-46,3,44);}
    g.fillStyle='#ffcf87';
    for(let i=0;i<8;i++)if((i+k)%3!==0)g.fillRect(u+6+(i%2)*11,v+6+Math.floor(i/2)*10,6,4);
  }
  g.fillStyle='#0a1525';g.fillRect(0,169,1024,55);
  g.fillStyle='#fffbec';g.font='900 83px Arial';g.fillText(stationsname(nr,x),36,111,685);
  g.font='bold 27px Arial';g.fillText('CITY TRANSIT    /    U'+nr+'      '+namen[nr-1].join('   •   '),34,207,956);
  g.fillStyle='rgba(16,26,34,.21)';
  for(let u=0;u<1024;u+=10)g.fillRect(u,0,1,224);
  for(let v=0;v<224;v+=10)g.fillRect(0,v,1024,1);
  for(const i of [-1,1])box(7.7,.065,.09,wx,boden+2.42+i*.85,wand-seite*.14,0x142436);
  // Farbige Träger ergeben eine Fluchtlinie, ohne die Türen zu kreuzen.
  for(const off of [.85,3.54]){
    box(58,.27,.15,x,decke-.32,kante+seite*off,0x1e2e38);
    box(58,.061,.18,x,decke-.468,kante+seite*off,farbe);
  }
  for(let i=-4;i<=4;i++){
    box(.11,.18,4.45,x+i*5.7,decke-.29,kante+seite*2.52,0x293541);
    box(1.95,.016,.12,x+i*5.7,boden+.024,kante+seite*.8,farbe);
  }
}
function aktualisiereTafeln(zugliste,spieler,halt){
  for(const a of anzeigen){
    const sichtbar=spieler.y<.3 && Math.abs(spieler.x-a.x)<52 && Math.abs(spieler.z-a.dz-25)<34;
    a.m.visible=a.hinten.visible=sichtbar;
    if(!sichtbar)continue;
    const t=zugliste[(a.nr-1)*2+(a.seite>0?1:0)];
    if(!t)continue;
    const r=ankunft(t,a.x,halt);
    if(!r)continue;
    const schliesst=r.da&&t.warten<=.9;
    const status=r.da ? (schliesst?'Türen schließen':t.tuer<.68?'Türen öffnen':'Einstieg') : r.sek<=2?'Einfahrt':'in '+r.sek+' s';
    const key=status+r.r+r.sek;if(a.alt===key)continue;
    a.alt=key;
    const g=a.g,farbe=linien[a.nr-1],reihe=namen[a.nr-1];
    g.fillStyle='#070e15';g.fillRect(0,0,768,160);
    g.fillStyle=farbe;g.beginPath();g.arc(59,57,39,0,Math.PI*2);g.fill();
    g.fillStyle='white';g.font='bold 54px Arial';g.fillText(''+a.nr,44,76);
    g.font='bold 53px Arial';g.fillText(reihe[r.r>0?reihe.length-1:0],120,76,365);
    g.textAlign='right';g.fillStyle=r.da&&!schliesst?'#71fbc2':'#ffb34e';
    g.font='bold 43px Arial';g.fillText(status,746,73,239);g.textAlign='left';
    g.fillStyle='#324a5b';g.fillRect(20,103,726,2);
    g.fillStyle='#e3f2ff';g.font='bold 29px Arial';g.fillText('Gleis '+a.gleis+'    /    '+stationsname(a.nr,a.x),25,143,418);
    g.textAlign='right';g.fillText(r.da?'Abfahrt in '+r.sek+' s':'City Transit',744,143);g.textAlign='left';
    a.map.needsUpdate=true;
  }
}
function karte(g,x,y,mp,p,netz,zuege,schacht){
  const tief=p.y<-1.35;
  g.save();
  if(tief){g.fillStyle='rgba(6,16,29,.84)';g.fillRect(0,0,2*x,2*y);
    // Umsteigetunnel zwischen den Linien
    g.strokeStyle='#e8f1f5';g.lineWidth=3;g.setLineDash([5,4]);
    for(const ux of [-75,75]){g.beginPath();g.moveTo(x+(ux-p.x)*mp,y+(-65.5-p.z)*mp);g.lineTo(x+(ux-p.x)*mp,y+(115.5-p.z)*mp);g.stroke();}
    g.setLineDash([]);
  }
  for(let i=0;i<netz.length;i++){
    const l=netz[i],farbe=linien[i],py=y+(25+l.dz-p.z)*mp;
    if(Math.abs(py-y)>y+18)continue;
    g.lineCap='round';
    if(tief){
      g.strokeStyle=farbe;g.lineWidth=4;g.beginPath();
      g.moveTo(x+(l.x0-p.x)*mp,py);g.lineTo(x+(l.x1-p.x)*mp,py);g.stroke();
    }
    for(const sx of l.statX){
      for(const sch of schacht){
        const ax=x+(sx+sch.xKopf-p.x)*mp,ay=y+(l.dz+(sch.z0+sch.z1)/2-p.z)*mp;
        if(Math.hypot(ax-x,ay-y)>x-6)continue;
        if(tief){
          g.strokeStyle='#c9dbe3';g.lineWidth=1.6;g.beginPath();g.moveTo(x+(sx-p.x)*mp,py);g.lineTo(ax,ay);g.stroke();
        }
        g.beginPath();g.fillStyle=farbe;g.strokeStyle='#d5efff';g.lineWidth=1.3;
        g.arc(ax,ay,tief?7.3:6.4,0,Math.PI*2);g.fill();g.stroke();
        g.fillStyle='#fff';g.font='bold 10px Arial';g.textAlign='center';g.fillText(''+(i+1),ax,ay+3.6);
      }
    }
    if(tief)for(const t of zuege)if(t.linie===l){
      const ax=x+(t.x-p.x)*mp,ay=py+Math.sign(t.z-l.dz-25)*4;
      g.lineWidth=5;g.strokeStyle='#fff0c1';g.beginPath();g.moveTo(ax-6,ay);g.lineTo(ax+6,ay);g.stroke();
    }
  }
  g.restore();
}

// Ein Material für das gesamte U-Bahn-Bauwerk. Lampen werfen lokale
// Lichtinseln, das Licht des einfahrenden Zuges läuft über die Bahnsteigkante.
function bahnLicht(T,mat){
  zuege.value=Array.from({length:6},()=>new T.Vector4(-800,0,1,0));
  mat.onBeforeCompile=sh=>{
    sh.uniforms.csZuege=zuege;
    sh.vertexShader='varying vec3 csOrt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n csOrt=position;');
    sh.fragmentShader='varying vec3 csOrt; uniform vec4 csZuege[6];\n'+sh.fragmentShader.replace('#include <tonemapping_fragment>',`
      vec3 p=csOrt;
      float gleis=25.+100.*floor((p.z-25.)*.01+.5);
      float rand=abs(p.z-gleis);
      float x=abs(fract(p.x*.2+.5)-.5);
      float licht=1.-smoothstep(.0,.56,x*x+pow(abs(rand-5.8)*.21,2.));
      // Umsteigetunnel bei x = +-75: eigene Leuchten alle sechs Meter.
      float gang=(1.-smoothstep(2.5,2.9,abs(abs(p.x)-75.)))*step(9.3,rand);
      licht=max(licht,gang*(.62+.5*(1.-smoothstep(.05,.5,abs(fract((abs(p.z-25.)-9.5-4.)/6.+.5)-.5)))));
      vec3 farbe=diffuseColor.rgb;
      float warm=step(.93,farbe.r)*step(.89,farbe.g);
      float gelb=step(.79,farbe.r)*(1.-step(.4,farbe.b));
      vec3 grund=farbe*(vec3(.39,.455,.54)+licht*vec3(.42,.4,.32));
      float zug=0.;
      for(int j=0;j<6;j++){
        vec4 v=csZuege[j];
        vec2 delta=p.xz-v.xy;
        float vor=delta.x*v.z;
        float front=smoothstep(23.,28.,vor)*(1.-smoothstep(28.,45.,vor));
        float fenster=(1.-smoothstep(24.,28.,abs(vor)))*(.66+.24*cos(delta.x*2.7));
        zug+=(front*.65+fenster*.36+v.w*.13)*(1.-smoothstep(1.,6.2,abs(delta.y)))*(1.-smoothstep(41.,55.,abs(vor)));
      }
      float versatz=abs(gleis-25.)<1.?50.:0.;
      float abstand=abs(mod(p.x-versatz+50.,100.)-50.);
      float roehre=smoothstep(27.,32.,abstand)*(1.-smoothstep(6.,8.4,rand));
      float lampe=abs(fract((p.x-versatz-31.625)/10.5+.5)-.5);
      float hof=1.-smoothstep(.01,.49,lampe);
      float kies=fract(52.982*fract(dot(floor(p.xz*22.),vec2(.06711056,.00583715))));
      grund*=1.+(kies-.5)*.51*(1.-smoothstep(-10.2,-10.03,p.y));
      grund*=mix(vec3(1.),vec3(.29,.38,.48)+hof*vec3(.59,.53,.42),roehre);
      float naht=1.-smoothstep(.02,.076,abs(fract(p.x*.41667+.5)-.5));
      grund+=zug*vec3(.24,.265,.255);
      grund=mix(grund,vec3(.92,.66,.16)*(.87+.25*licht)-naht*.14,gelb);
      grund=mix(grund,vec3(.99,.966,.88),warm);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,grund, .86*(1.-smoothstep(-5.4,-3.6,p.y)));
      #include <tonemapping_fragment>`);
  };
  mat.customProgramCacheKey=()=>'cs-bahn-1150';
}
function takt(dt,licht,spieler,fahrzeuge,halt,tag){
  uhr.value=tag;
  nacht.value=licht;zeit.value+=dt;
  if(!zuege.value)return;
  for(let i=0;i<fahrzeuge.length;i++){
    const t=fahrzeuge[i];zuege.value[i].set(t.x,t.z,t.richtung,t.tuer);
  }
  aktualisiereTafeln(fahrzeuge,spieler,halt);
}


// Fenster eines Modellhauses können sich dieselbe Textur teilen. Nur
// verbundene Punkte gehören zur selben Scheibe. Im Spiel reicht ein Attribut
// pro Eckpunkt statt eines eigenen Materials oder Lichtes pro Wohnung.
function scheiben(T,g){
  if(g.attributes.csFenster)return;
  const p=g.attributes.position,ii=g.index,n=p.count;
  const parent=Int32Array.from({length:n},(_,i)=>i),ids=new Map();
  function wurzel(i){while(parent[i]!==i)i=parent[i];return i;}
  function verbinde(i,j){parent[wurzel(i)]=wurzel(j);}
  for(let i=0;i<n;i++){
    const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1000)).join(',');
    if(ids.has(k))verbinde(i,ids.get(k));else ids.set(k,i);
  }
  for(let i=0;i<(ii?ii.count:n);i+=3){
    for(let j=1;j<=2;j++)verbinde(ii?ii.getX(i):i,ii?ii.getX(i+j):i+j);
  }
  const arr=new Float32Array(2*n);
  for(let i=0;i<n;i++){
    const w=wurzel(i);
    arr[i*2]=p.getX(w)*.743+p.getZ(w)*.531+p.getY(w)*.217;
    arr[i*2+1]=p.getY(i);
  }
  g.setAttribute('csFenster',new T.BufferAttribute(arr,2));
}
const behandelt=new WeakSet();
function fassade(T,obj,haus){
  const mat=obj.material;
  if(!mat||!mat.isMeshStandardMaterial)return;
  const glas=haus&&mat.name==='MI_FakeInterior',ziegel=haus&&mat.name==='MI_RedBrick_Pale';
  if(glas)scheiben(T,obj.geometry);
  if(haus&&mat.name==='MI_Innenraum'&&window.CITY_SCHAU&&!mat.userData.schau)window.CITY_SCHAU.schaufenster(T,mat,0xcdb99a,0x9a4a32,'laden');
  if(behandelt.has(mat))return;
  behandelt.add(mat);
  if(haus&&mat.map){
    mat.map.encoding=T.LinearEncoding;mat.map.needsUpdate=true;
    mat.roughness=glas?.36:.87;
    mat.metalness=0;
  }
  const alt=mat.onBeforeCompile,alterKey=mat.customProgramCacheKey();
  mat.onBeforeCompile=function(sh,r){
    alt.call(this,sh,r);
    sh.uniforms.csNacht=nacht;sh.uniforms.csZeit=zeit;
    // Zwei Modelle haben ein blickdichtes Blindglas. Die Raumscheibe
    // direkt dahinter sitzt jetzt zwischen Blindglas und Rahmen.
    const vary='varying float csHaus;\n'+(glas?'varying vec2 csScheibe;\n':'');
    sh.vertexShader=vary+(glas?'attribute vec2 csFenster;\n':'')+sh.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      csHaus=fract(dot(modelMatrix[3].xz,vec2(.0791,.1398)));
      `+(glas?'csScheibe=csFenster; transformed.z+=abs(position.z+.195)<.003?.043:abs(position.z+.1412)<.0006?.077:0.;':''));
    let optik;
    if(glas){
      optik=`
      float mixNr=fract(csScheibe.x+csHaus);
      float glanz=.5+.5*dot(normalize(vViewPosition),normal);
      float daemmerung=csNacht+.058*sin(csZeit*.13+mixNr*29.);
      float an=smoothstep(.03,.24,daemmerung-.97*mixNr)*.93;
      vec3 himmel=vec3(.11,.205,.28)*(.45+.55*glanz)*(1.-csNacht*.79);
      float jalousie=mix(1.,.79+.2*sin(csScheibe.y*50.),step(.5,fract(mixNr*5.7)));
      vec3 lampe=mix(vec3(1.,.61,.28),vec3(.9,.91,1.),smoothstep(.65,.97,fract(mixNr*7.)));
      gl_FragColor.rgb=himmel+diffuseColor.rgb*.24+lampe*an*jalousie*(.48+.85*diffuseColor.g);
      `;
    }else{
      optik=`
      vec3 t=diffuseColor.rgb;
      float hell=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
      float schatten=(1.-smoothstep(.18,.55,hell))*(1.-.68*csNacht);
      vec3 farbe=mix(vec3(.82,.945,1.08),vec3(1.13,.934,.79),csHaus);
      gl_FragColor.rgb=(gl_FragColor.rgb+(`+(haus?'t*.26+vec3(.013,.019,.027)':'t*.084')+`)*schatten)
          *mix(vec3(1.),farbe,`+(ziegel?'1.':haus?'.27':'.76')+`);
      `;
    }
    sh.fragmentShader=vary+'uniform float csNacht,csZeit;\n'+sh.fragmentShader.replace(
      '#include <tonemapping_fragment>',optik+'\n#include <tonemapping_fragment>');
  };
  mat.customProgramCacheKey=()=>alterKey+'-viertel-'+(glas?'glas':ziegel?'ziegel':haus?'putz':'block');
  mat.needsUpdate=true;
}

// Drei Orientierungspunkte entlang der großen Avenues. Jede Turmuhr
// hat vier Ansichten in einem Mesh. Uhrzeit im Shader statt pro Bild
// eine neue Textur zu zeichnen.
const uhr={value:.5};
function turmuhren(T,bauten) {
  const gewaehlt=new Set();
  for(const [x,z,schrift,metall] of [
    [10,40,'PARK  AVENUE','#efc986'],
    [40,-90,'LEXINGTON','#b0d7e2'],
    [10,101,'SOHO','#d99e70']
  ]){
    let haus,best=44;
    for(const eintrag of bauten){
      if(eintrag.obj.userData.visualKind!=='tower'||gewaehlt.has(eintrag.obj))continue;
      const k=eintrag.kiste,dist=Math.hypot(k.x-x,k.z-z);
      if(dist<best){best=dist;haus=eintrag;}
    }
    if(!haus)continue;
    gewaehlt.add(haus.obj);
    const {w,d,h}=haus.kiste;
    const c=document.createElement('canvas');c.width=c.height=512;
    const g=c.getContext('2d');
    const gr=g.createLinearGradient(0,0,500,500);
    gr.addColorStop(0,'#273949');gr.addColorStop(.52,'#172029');gr.addColorStop(1,'#0e202e');
    g.fillStyle=gr;g.fillRect(0,0,512,512);
    g.strokeStyle=metall;
    for(const k of [6,14]){
      g.lineWidth=k===6?6:1.75;
      g.strokeRect(k,k,512-2*k,512-2*k);
    }
    g.fillStyle=metall;
    for(let i=0;i<4;i++){
      g.save();g.translate(256,256);g.rotate(i*Math.PI/2);
      for(let j=0;j<5;j++){
        g.fillRect(-231+j*8,-231,4,126-j*17);
        g.fillRect(-231,-231+j*8,126-j*17,4);
      }
      g.restore();
    }
    g.translate(256,239);
    function kreis(r,f){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle=f;g.fill();}
    kreis(199,metall);kreis(193,'#0e2432');kreis(184,metall);kreis(177,'#fce5b5');
    g.fillStyle='#192e38';
    for(let i=0;i<60;i++){
      g.fillRect(i%5===0?-5:-1.6,-168,i%5===0?10:3.2,i%5===0?29:11);
      g.rotate(Math.PI/30);
    }
    g.font='bold 33px Georgia';g.textAlign='center';g.textBaseline='middle';
    for(let i=1;i<=12;i++)g.fillText(''+i,Math.sin(i*Math.PI/6)*115,-Math.cos(i*Math.PI/6)*115);
    g.fillStyle=metall;g.font='800 24px Arial';g.fillText(schrift,0,225);
    const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c)});
    mat.onBeforeCompile=sh=>{
      sh.uniforms.csTag=uhr;sh.uniforms.csNacht=nacht;
      sh.fragmentShader=`uniform float csTag,csNacht;
        float zeiger(vec2 p,float a,float l,float w){
          vec2 n=vec2(sin(a),cos(a));
          return 1.-smoothstep(w-.003,w+.002,length(p-n*clamp(dot(n,p),-.041,l)));
        }
        `+sh.fragmentShader.replace('#include <tonemapping_fragment>',`
        vec2 st=vUv-vec2(.5,.533203125);
        float h=zeiger(st,csTag*12.5663706,.174,.012);
        float m=zeiger(st,csTag*150.796447,.281,.007);
        gl_FragColor.rgb*=.79+.21*csNacht;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.042,.104,.135),max(h,m));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.9,.36,.12),1.-smoothstep(.012,.017,length(st)));
        #include <tonemapping_fragment>`);
    };
    mat.customProgramCacheKey=()=>'cs-uhr-114';
    const pos=[],uv=[],breite=Math.min(w,d)*.58;
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,z0=(i%2?w:d)/2+.016;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const x0=breite*(u-.5);
        pos.push(x0*Math.cos(a)+z0*Math.sin(a),h-2.88+breite*(v-1),z0*Math.cos(a)-x0*Math.sin(a));uv.push(u,v);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const u=new T.Mesh(geo,mat);u.name='Turmuhr '+schrift;haus.obj.add(u);
  }
}

// Linienband im Wagen. Bei der Endwende kehrt nur der Richtungspfeil um.
// Die Namen und die Position auf der Karte bleiben von West nach Ost.
function linienband(t,linienListe){
  const band=document.getElementById('fahrplan');
  if(!band)return;
  if(!t){if(!band.hidden)band.hidden=true;return;}
  const nr=linienListe.indexOf(t.linie),liste=namen[nr],orte=t.linie.statX;
  if(!liste||t.halt==null){band.hidden=true;return;}
  if(band.dataset.nr!==String(nr)){
    band.dataset.nr=nr;
    band.style.setProperty('--linie',linien[nr]);
    band.querySelector('b').textContent='U'+(nr+1);
    const route=band.querySelector('.stationen');
    route.replaceChildren();
    for(const name of liste){
      const o=document.createElement('span');o.textContent=name;route.append(o);
    }
  }
  band.hidden=false;
  const neu=t.haelt?t.halt:t.halt+t.richtung;
  const text=t.haelt ? liste[neu]+' · Gleis '+(t.seite>0?1:2) : (t.richtung>0?'→ ':'← ')+liste[neu];
  const dauer=t.haelt?t.warten:fahrtDauer(t,orte[t.halt],orte[neu])-t.fahrt;
  const info=t.haelt?(t.warten<=.9?'Türen schließen':t.tuer<.84?'Türen öffnen':'Abfahrt in '+Math.ceil(dauer)+' s'):'Ankunft in '+Math.ceil(dauer)+' s';
  const key=text+info;
  if(band.dataset.aktuell!==key){
    band.dataset.aktuell=key;
    band.querySelector('strong').textContent=text;
    band.querySelector('em').textContent=info;
    const kinder=band.querySelector('.stationen').children;
    for(let i=0;i<kinder.length;i++)kinder[i].classList.toggle('ziel',i===neu);
  }
  const pos=(.5+(t.x-orte[0])/100)/orte.length;
  band.style.setProperty('--ort',(100*pos).toFixed(2)+'%');
}
const api={stationsname,weiter,ankunft,bahnsteig,karte,takt,bahnLicht,fassade,turmuhren,linienband};
if(typeof module==='object' && module.exports)module.exports=api;
else host.CITY_VIERTEL=api;
})(typeof window==='object'?window:this);
