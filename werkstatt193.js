/* City Swing 1.91–1.93. Zusatzgeometrie in der Bindepose. Die Originalhaut
   bleibt spielbar, selbst wenn eine Datei fehlt oder ein anderer Anzug
   gewählt wird, während die vorherige Anfrage noch läuft. */
(function(global){
'use strict';
const v22=!!global.location&&new URLSearchParams(global.location?.search||'').get('salto')!=='alt';
const rollen=['haupt','kobalt','orkan','sehne','basalt'];
function lese(T,buf) {
  const d=new DataView(buf);
  if(d.byteLength<12||d.getUint32(0)!==0x43533933)throw Error('Modellkennung');
  const n=d.getUint32(4,true),e=d.getUint32(8,true);
  if(n<3||n>65535||!e||e%3||d.byteLength!==12+n*14+e*2)throw Error('Länge');
  const P=new Float32Array(3*n),N=new Float32Array(3*n),C=new Float32Array(3*n);
  const K=new Uint8Array(4*n),W=new Float32Array(4*n),M=new Uint8Array(n);
  const c=new T.Color();
  for(let i=0,o=12;i<n;i++,o+=14){
    for(let j=0;j<3;j++){
      P[3*i+j]=d.getInt16(o+2*j,true)*.0001; N[3*i+j]=d.getInt8(o+6+j)/127;
    }
    K[4*i]=d.getUint8(o+9); W[4*i]=1; M[i]=d.getUint8(o+13);
    if(K[4*i]>=66||M[i]>5)throw Error('Bindung');
    c.setRGB(d.getUint8(o+10)/255,d.getUint8(o+11)/255,d.getUint8(o+12)/255).convertSRGBToLinear().toArray(C,i*3);
  }
  const geo=new T.BufferGeometry(),I=new Uint16Array(buf,12+n*14,e);
  if(I.some(i=>i>=n))throw Error('Index');
  geo.setIndex(new T.BufferAttribute(I,1));
  for(const [k,a,s] of [['position',P,3],['normal',N,3],['color',C,3],['skinIndex',K,4],['skinWeight',W,4],['werkstoff',M,1]])
    geo.setAttribute(k,new T.BufferAttribute(a,s));
  geo.computeBoundingSphere();return geo;
}
function bau(T,optik=fn=>fn()){
  const daten=new Map(),befestigt=new WeakMap(),konturen=new Map();
  const feld={value:new T.Vector4(1,0,0,0)},moment={value:new T.Vector4()},licht={value:new T.Vector3()};
  const wasser={value:0},blick={value:0},last={value:new T.Vector4()},energie={value:new T.Vector4()};
  const ein=sh=>Object.assign(sh.uniforms,{csOrt193:feld,csWetter193:moment,csLicht193:licht,csNass193:wasser,csBlick193:blick,csLast193:last,csEnergie193:energie});
  const kopf='uniform vec4 csOrt193, csWetter193, csLast193, csEnergie193; uniform vec3 csLicht193; uniform float csNass193, csBlick193;\n';
  const lichtband=`
    vec3 n193=normalize(normal);
    vec3 b193=normalize(vViewPosition);
    float rand193=1.-clamp(dot(n193,b193),0.,1.);
    vec3 r193=inverseTransformDirection(reflect(-b193,n193),viewMatrix);
    vec3 welt193=inverseTransformDirection(n193,viewMatrix);
    float tag193=csOrt193.x, warm193=csOrt193.y, unten193=csOrt193.z;
    vec3 blau193=mix(vec3(.067,.135,.32),vec3(.39,.64,.97),tag193);
    vec3 band193=mix(blau193,vec3(1.,.51,.19),warm193);
    float licht193=clamp(.65*dot(welt193,csLicht193)+.35,0.,1.);
    float s193=max(0.,dot(r193,csLicht193));
    float str193=1.-smoothstep(.0,.14,abs(r193.y-.28+r193.x*.088));
    float stahl193=1.-smoothstep(.03,.16,abs(r193.y-.57));
    vec3 stadt193=mix(band193*(.18+.36*str193+.23*rand193*rand193)+mix(vec3(1.,.93,.79),vec3(1.,.5,.15),warm193)*pow(s193,28.)*.86*tag193,
      vec3(.38,.63,.8)*(.15+stahl193*.93),unten193);
  `;
  function lade(id,fern=false) {
    if(!rollen.includes(id)||typeof global.fetch!=='function')return Promise.resolve(null);
    const key=id+(fern?'-fern':'');
    if(!daten.has(key))daten.set(key,global.fetch(v22&&id==='haupt'?'assets/salto22'+(fern?'-fern':'')+'.bin?v=2200':'assets/form193-'+key+'.bin?v=1930').then(r=>{
      if(!r.ok)throw Error(String(r.status));return r.arrayBuffer();
    }).then(b=>optik(()=>lese(T,b))).catch(e=>{console.warn('Grundmodell bleibt aktiv',key,e.message);return null;}));
    return daten.get(key);
  }
  // Im Vorspann und bei Nahaufnahmen bleibt die vollständige Bindepose aktiv.
  // Nur die aktive Spielfigur wechselt die Geometrie, nie ihr Skelett.
  function abstand(v,cam,stufe,film){
    const l=v?.detail193;
    if(!l?.mesh || !l.fern || !l.nah || !cam)return;
    const dist=cam.distanceToSquared(v.root.position);
    const limit=stufe==='niedrig'?2.9:stufe==='mittel'?3.55:4.25;
    if(film || dist<(limit-.34)**2)l.grob=false;
    else if(dist>limit**2)l.grob=true;
    l.mesh.geometry=l.grob?l.fern:l.nah;
  }
  const material=new T.MeshStandardMaterial({name:'Werkstoff 193',vertexColors:true,skinning:true,roughness:.48,metalness:.085});
  material.customProgramCacheKey=()=>'Werkstoff193';
  material.onBeforeCompile=sh=>{
    ein(sh);
    sh.vertexShader=kopf+'attribute float werkstoff; varying float w193; varying vec3 p193;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      w193=werkstoff;p193=vec3(position.x,-position.z,position.y);
    `);
    sh.fragmentShader=kopf+'varying float w193; varying vec3 p193;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float stufe193=1.-step(.4,abs(w193-3.));
      float fels193=1.-step(.4,abs(w193-4.));
      float lack193=1.-step(.4,abs(w193-1.));
      float alu193=1.-step(.4,abs(w193-2.));
      float metall193=alu193+.56*lack193;
      roughnessFactor=clamp(.77-.46*metall193-.16*csNass193,.21,.9);
    `).replace('#include <tonemapping_fragment>',`{
      ${lichtband}
      float druck193=csEnergie193.x+csEnergie193.y+csEnergie193.z+csEnergie193.w;
      vec3 grund193=gl_FragColor.rgb;
      float oben193=clamp(.5+.5*welt193.y,0.,1.);
      grund193=grund193*(.91-.17*csNass193)+diffuseColor.rgb*(.25+.21*oben193+.06*licht193);
      grund193+=stadt193*(.057+metall193*.51+.22*csNass193)*(.3+.70*rand193);
      ${v22?`
      if(w193<.5){
        vec2 uv=vec2(p193.x+p193.z,p193.y)*435.;
        float nah=1.-smoothstep(.8,2.4,length(fwidth(uv)));
        grund193*=1.+.085*nah*sin(uv.x+uv.y)*sin(uv.x-uv.y);
      }`:''}
      grund193+=blau193*.073*rand193*rand193;
      if(fels193>.5){
        float erde=sin(85.*p193.y+17.*sin(18.*p193.x+37.*p193.z));
        grund193*=.92+.19*erde;
        grund193+=vec3(.2,.044,.004)*csEnergie193.w*max(0.,erde-.67);
      }
      vec3 glimmen193=diffuseColor.rgb*mix(1.,.55,csOrt193.x)*(1.15+.63*druck193+.13*sin(csWetter193.x*4.+p193.y*11.))+.03;
      gl_FragColor.rgb=mix(grund193,glimmen193,stufe193);
    }
    #include <tonemapping_fragment>`);
  };
  // Gemeinsame Geometrie und ein Material pro sichtbar ausgerüsteter Figur.
  function anlegen(v,id,teile){
    if(!v?.root||!rollen.includes(id))return;
    // Schalen und Finger sind ab 2.5 im Grundnetz. Keine zweite Rüstung aufsetzen.

    let trag;
    const suche=o=>{if(!trag&&(teile||o.visible)&&o.isSkinnedMesh&&o.material?.map&&/Model001_Material001|Helferhaut/.test(o.material.name)
      &&!o.material.userData.visier)trag=o;};
    if(teile)teile.forEach(suche);else v.root.traverse(suche);
    if(trag?.geometry?.userData?.ensemble25){v.detail193=null;v.form193=Promise.resolve(true);return;}
    if(!trag || !trag.skeleton || trag.skeleton.bones.length!==66 || !/LeftArm$/i.test(trag.skeleton.bones[9]?.name))return;
    if(befestigt.has(trag)){v.detail193=befestigt.get(trag);v.form193=v.detail193.fertig;return;}
    
    const bind=trag.skeleton;
    let formen=konturen.get(id);
    if(!formen)konturen.set(id,formen=new WeakMap());
    // Korrektur der Kontur an Brust, Schulter, Oberarm und Wade im lokalen Raum.
    // Kopierte Positionen verändern weder das geladene Original noch andere Skins.
    if(v22&&id==='haupt')formen.set(trag.geometry,trag.geometry);
    if(!formen.has(trag.geometry)){
      const alt=trag.geometry;
      const geo=new T.BufferGeometry();
      geo.index=alt.index;
      for(const [attr,a] of Object.entries(alt.attributes))geo.setAttribute(attr,attr==='position'?a.clone():a);
      const p=geo.attributes.position;
      const breite=[.089,.108,.073,.043,.15][rollen.indexOf(id)];
      const weich=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)};
      for(let j=0;j<p.count;j++){
        const X=p.getX(j),x=Math.abs(X),y=-p.getZ(j),z=p.getY(j);
        const brust=weich(1.48,1.88,y)*(1-weich(1.99,2.139,y))*(1-weich(.196,.41,x));
        const bizeps=weich(.288,.395,x)*(1-weich(.432,.546,x))*weich(1.55,1.75,y);
        const wade=weich(.24,.48,y)*(1-weich(.48,.695,y));
        const arm=y-2.16+x*.727;
        const bein=weich(.747,1.04,y)*(1-weich(1.1,1.27,y));
        p.setXYZ(j,X+breite*(X*brust+Math.sign(X)*(.45*bizeps*arm+wade*(x-.164)+.54*bein*(x-.13))),
          z+breite*(brust*z*.68+1.23*bizeps*(z+.035)+wade*(z+.081)+bein*z*.65),
          -y-breite*bizeps*arm*.80);
      }
      geo.computeBoundingBox();geo.computeBoundingSphere();formen.set(alt,geo);formen.set(geo,geo);
    }
    trag.geometry=formen.get(trag.geometry);
    const l=v.detail193={nah:null,fern:null,grob:false,mesh:null};
    const einhaengen=geo=>{
      if(!geo || trag.skeleton!==bind)return false;
      if(!l.mesh){
        const m=l.mesh=optik(()=>new T.SkinnedMesh(geo,material));
        m.name='Detail193_'+id;m.userData.lose=true;m.frustumCulled=false;
        m.bind(bind,trag.bindMatrix.clone());
        trag.add(m);
      }
      l.mesh.geometry=l.nah||l.fern;
      if(v22&&id==='haupt')l.mesh.name='Nachtfaden22';
      return true;
    };
    const nah=lade(id).then(geo=>einhaengen(l.nah=geo));
    // Filmfiguren bleiben bei der hohen Auflösung. Der Fernsatz ist optional.
    const fern=v.film193?null:lade(id,true).then(geo=>einhaengen(l.fern=geo));
    v.form193=l.fertig=Promise.all([nah,fern]).then(([a,b])=>!!(a||b));
    befestigt.set(trag,l);
  }
  function stoff(sh,id,glas,film,nurForm){
    ein(sh);
    const nr=rollen.indexOf(id);
    sh.vertexShader=kopf+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      {
        vec3 p=vec3(position.x,-position.z,position.y);
        float x=abs(p.x), y=p.y;
        ${glas && id==='haupt' ? `
        float k=csBlick193;
        transformed.z+=k*(p.y-2.357)*.36;
        transformed.y+=.001*k;`:!glas?`
        // Gelenkvolumen beim Beugen bewahren. Pro Seite der echte Kniewinkel.
        float seite=step(0.,p.x);
        float elle=1.-smoothstep(.038,.157,length(p-vec3(sign(p.x)*.5365,1.756,-.043)));
        float knie=1.-smoothstep(.039,.162,length(p-vec3(sign(p.x)*.161,.696,-.04)));
        float stauch=elle*mix(csLast193.y,csLast193.x,seite)+knie*mix(csLast193.w,csLast193.z,seite);
        transformed+=normal*stauch*${nr===4?'.019':'.012'};
        ${nr===2?`float wind=smoothstep(.04,.18,abs(p.z))*(1.-smoothstep(1.15,1.42,p.y))*smoothstep(.8,1.,p.y);
          float haar=smoothstep(2.19,2.39,y)*(1.-smoothstep(-.30,-.18,p.z));
          transformed.x+=(wind*.034+haar*.026)*sin(csWetter193.x*4.8+p.x*9.+3.*p.y)*(1.+csEnergie193.z);
          transformed.y-=haar*.039*csEnergie193.z;`:''}
        ${nr===3?`float zopf=(1.-smoothstep(-.265,-.19,p.z))*smoothstep(2.12,2.23,p.y);
          transformed.x+=.018*zopf*sin(csWetter193.x*3.+p.y*7.);`:''}
        `:''}
      }`);
    if(nurForm)return;      // 3.12: Oberflaeche kommt aus held312.js, hier bleibt nur das Gelenkvolumen
    sh.fragmentShader=kopf+sh.fragmentShader.replace('#include <tonemapping_fragment>',`{
      ${lichtband}
      vec3 p=vAnzug;
      float x=abs(p.x), y=p.y;
      float nah193=csOrt193.w*(1.-smoothstep(4.,10.,length(vViewPosition)));
      vec3 farbe193=gl_FragColor.rgb;
      ${glas?`
        float film193=1.-smoothstep(.015,.083,abs(r193.y-.18+.32*r193.x));
        farbe193*=.63+.24*r193.y;
        farbe193+=stadt193*.69+vec3(.48,.84,1.)*.37*film193;
        farbe193+=pow(rand193,3.)*vec3(.14,.37,.45);
      `:`
        float suit193=${nr===3||nr===4?'(1.-smoothstep(2.07,2.15,y))*(1.-smoothstep(.295,.35,x)*(1.-smoothstep(.5,.57,x)))':'1.'};
        float me193=clamp(metalnessFactor*9.5,0.,1.);
        float web193=1.-me193;
        float nass193=csNass193*clamp(.46+.54*welt193.y,0.,1.);
        float bieg193=1.-smoothstep(.045,.17,abs(y-1.58));
        float hals193=(1.-smoothstep(.047,.138,x))*smoothstep(1.995,2.058,y)*(1.-smoothstep(2.099,2.19,y));
        float grund193=dot(diffuseColor.rgb,vec3(.21,.72,.07));
        float fas193=1.-smoothstep(.035,.18,grund193);
        vec3 schatten193=vec3(.70,.77,.88);
        vec3 a193=farbe193*mix(vec3(1.),schatten193,fas193*.73);
        a193*=1.-.24*hals193-.18*nass193;
        a193+=stadt193*(.04+me193*.43+nass193*.66)*(.36+.64*rand193);
        if(nah193>.001){
          vec2 uv193=vec2(x+.63*p.z,y+.29*p.z);
          float rippe193=sin(dot(uv193,vec2(356.,292.)))*sin(dot(uv193,vec2(-277.,319.)));
          float alias193=1.-smoothstep(.003,.011,max(fwidth(uv193.x),fwidth(uv193.y)));
          float falte193=sin(119.*p.y+sin(28.*p.x)*2.1+11.*p.z);
          a193*=1.+nah193*web193*(rippe193*.155*alias193+.093*falte193*bieg193);
          float naht193=abs(x-.112-.063*smoothstep(1.53,1.89,y));
          float aa193=max(.001,fwidth(naht193));
          float pfad193=smoothstep(1.31,1.49,y)*(1.-smoothstep(1.9,1.99,y));
          float garn193=1.-smoothstep(.0008,.0028+aa193,abs(naht193-.008));
          a193+=vec3(.135,.16,.18)*garn193*pfad193*nah193*(.64+.35*sin(263.*y))*alias193;
          float grat193=smoothstep(.62,.95,rand193);
          a193+=grat193*me193*nah193*.13*vec3(1.,.9,.75);
          ${nr===2?`float ast=abs(fract(4.5*y+1.2*sin(x*11.)+.16*sin(56.*x+csWetter193.x*8.)+.16*sin(23.*y))-.5);
          a193+=vec3(.24,.67,1.)*(1.-smoothstep(.013,.076,ast))*csEnergie193.z*max(smoothstep(.26,.41,x),smoothstep(.45,.89,rand193));`:''}
          ${nr===4?`float l=abs(fract(6.7*y+2.6*x+.17*sin(y*57.+x*42.)+.06*sin(122.*p.z))-.5);
          a193+=vec3(1.,.195,.017)*(1.-smoothstep(.012,.065,l))*(.12+csEnergie193.w)*smoothstep(.22,.37,x);`:''}
        }
        farbe193=mix(farbe193,a193,suit193);
      `}
      gl_FragColor.rgb=farbe193;
    }
    #include <tonemapping_fragment>`);
  }
  function bild(t,stufe,tag,regen,innen,sonne,v,p,k,film,cam){
    abstand(v,cam,stufe,film);
    const zeit=tag.zeit||0,hoch=-Math.cos(zeit*Math.PI*2);
    const warm=Math.max(0,1-Math.abs(hoch-.11)*3.3);
    feld.value.set(tag.licht??.7,warm,innen?1:0,stufe==='niedrig'?0:1);
    moment.value.x=t;licht.value.copy(sonne);wasser.value=innen?0:regen;
    blick.value=film?0:Math.min(1,(p.attack?.t||0)*2+(p.state==='swing'?.53:0)+(p.landT>0?.51:0));
    energie.value.set(film?0:k?.kobalt?.schacht||0,0,film?0:Math.min(1,Math.max(k?.orkan?.sturm||0,k?.orkan?.augeT||0,k?.orkan?.zug193||0)),film?0:k?.basalt?.stoss193||0);
    const b=v?.knochen;
    if(!b||film){last.value.set(0,0,0,0);return;}
    const r=(a)=>a?Math.min(1,Math.max(0,(1-Math.abs(a.quaternion.w))*3.6)):0;
    last.value.set(r(b.leftforearm),r(b.rightforearm),r(b.leftleg),r(b.rightleg));
  }
  return {lade,anlegen,bild,stoff,abstand,material};
}
global.CITY_WERKSTATT={bau,lese};
})(window);
