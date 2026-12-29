/* City Swing 1.63 · Nahaufnahmen
   Farbauftrag, Gewebe, Masken und die Abnutzung liegen in den lokalen
   Koordinaten der Ruhepose. So haften sie auch beim Verdrehen an der Figur.
   Die Fernmodelle und die Spielphysik bleiben unabhängig davon. */
(function (global) {
  'use strict';
  function facetten(T) {
    const uhr = { value: 0 }, hoch = { value: 1 };
    const vorTon = '#include <tonemapping_fragment>', anfang = '#include <begin_vertex>';
    const palette = {
      haupt: [0x32e5ef, 0], kobalt: [0xffab49, 1], bollwerk: [0xff872b, 1],
      orkan: [0xbb9aff, 2], sehne: [0xabdc58, 3], basalt: [0xff7629, 4]
    };
    function auftrag(sh, phase, ausdruck) {
      sh.fragmentShader = sh.fragmentShader.replace(phase, ausdruck + '\n' + phase);
    }
    function einbinden(m, name, weiter) {
      const alt = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = function (sh, r) { alt.call(this, sh, r); weiter(sh); };
      m.customProgramCacheKey = () => key + '|facetten-' + name;
      m.needsUpdate = true;
    }

    /* Die Sonne trifft Metall hart, auf einem Stoff verteilt sich das
       Licht breiter. Das Spiegelband folgt der Blickrichtung zur Welt. */
    const glanz = `
      vec3 csBlick = normalize(vViewPosition);
      vec3 csN = normalize(normal);
      float csRand = 1. - clamp(dot(csN,csBlick),0.,1.);
      vec3 csR = inverseTransformDirection(reflect(-csBlick,csN),viewMatrix);
      float csHimmel = smoothstep(-.05,.26,csR.y);
      float csStreifen = 1.-smoothstep(.035,.105,abs(csR.y-.26+.13*csR.x));
      float csLicht = pow(max(0.,dot(csR,normalize(vec3(-.44,.65,-.61)))),18.);
      vec3 csSpiegel = mix(vec3(.33,.21,.13),vec3(.39,.65,.95),csHimmel) *
        (.08+.32*csStreifen+.34*csRand*csRand+.55*csLicht);
    `;
    // Abstände von der Fingerachse im gemeinsamen Rig der fünf Anzüge.
    // In der Nahaufnahme laufen die gelenknahen Protektoren mit jedem Glied.
    const handschuh=`
      vec2 csPolster(vec3 p, vec3 a,vec3 b,vec3 c) {
        vec3 achse=normalize(c-a);
        float s=dot(p-a,achse), l=length(c-a), m=length(b-a);
        float rad=length(p-a-s*achse);
        float maske=(1.-smoothstep(.017,.025,rad))*smoothstep(-.013,.003,s)*(1.-smoothstep(l,l+.018,s));
        float rille=min(abs(s-m),abs(s-l));
        float spalt=1.-smoothstep(.002,.006,rille);
        float ruecken=smoothstep(.001,.012,dot(p-a,vec3(.69,.7,-.12)));
        return vec2(maske*spalt,maske*ruecken*(1.-spalt));
      }
    `;
    // Je Arm ein zusammenhängendes Bauteil. Die lokale Y-Achse zeigt vom
    // Handgelenk zum Ellbogen. Knochenlängen gleichen die Modellskalen aus.
    const handteile=new Map(),bauteile=new WeakMap();
    function manchette(id){
      if(handteile.has(id))return handteile.get(id);
      const farbe=palette[id][0], pos=[], col=[];
      const lage=(form,f,x,y,z,a=0)=>{
        const g=form.index?form.toNonIndexed():form;
        g.translate(x,y,z);g.rotateY(a);
        const c=new T.Color(f).convertSRGBToLinear();
        pos.push(...g.attributes.position.array);
        for(let i=0;i<g.attributes.position.count;i++)col.push(c.r,c.g,c.b);
        if(g!==form)form.dispose();g.dispose();
      };
      const ring=(r,b,h,y,c,n=12)=>lage(new T.CylinderGeometry(r,b,h,n,1,true),c,0,y,0);
      const steg=(a,r,y,l,b,c)=>lage(new T.BoxGeometry(b,l,.009),c,0,y,r,a);
      if(id==='basalt'){
        ring(.086,.064,.125,.055,0x38252a,9);
        ring(.071,.067,.017,.007,0xf8aa41,9);
        for(let j=0;j<9;j++){
          const a=j*6.283/9;
          lage(new T.DodecahedronGeometry(j%2?.037:.043,0).scale(.82,1.45,.64),j%2?0x554650:0x323340,0,.043+(j%2)*.012,.076,a);
          steg(a,.092,.057,.044,.005,farbe);
        }
      }else if(id==='sehne'){
        ring(.066,.043,.147,.088,0x263328);
        for(let i=0;i<4;i++)ring(.052+.005*i,.050+.005*i,.012,.035+.036*i,i%2?0xd9a456:0x8cad2f);
        for(let j=0;j<3;j++)steg(2.094*j,.061,.10,.085,.007,0xa9d73d);
      }else if(id==='orkan'){
        ring(.067,.043,.107,.079,0x412b74);
        for(let j=0;j<3;j++){
          ring(.058+.008*j,.054+.008*j,.016,.028+.045*j,0xbda2f7);
          ring(.059+.008*j,.055+.008*j,.006,.034+.045*j,0x97faff);
        }
        for(let j=0;j<6;j++)lage(new T.OctahedronGeometry(.017).scale(.75,2.4,.74),0xd6faff,0,.083,.061,j*1.047);
      }else if(id==='kobalt'){
        ring(.068,.054,.099,.063,0x174591,10);
        ring(.061,.053,.019,.018,0xa1b7cb,10);
        ring(.074,.071,.016,.11,0xd3e0f0,10);
        for(let j=0;j<10;j++)steg(j*.6283,.064,.067,.053,.016,j%2?0x69e4ff:0x102957);
      }else{
        ring(.057,.048,.077,.047,0x162436);
        ring(.054,.051,.007,.013,0xa3f8ff);
        ring(.061,.059,.009,.08,0x28cfde);
        for(let j=0;j<3;j++){
          const a=2.094*j;
          lage(new T.BoxGeometry(.038,.063,.017),0x466579,0,.043,.054,a);
          steg(a,.064,.046,.039,.013,0x76ffff);
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
      const m=new T.MeshStandardMaterial({vertexColors:true,metalness:id==='sehne'?.12:.35,roughness:id==='basalt'?.76:.36,side:T.DoubleSide});
      const data={geo,m};handteile.set(id,data);return data;
    }
    function ausruesten(v,id){
      if(!v?.knochen||!palette[id])return;
      let s=bauteile.get(v);
      if(!s){s=[];bauteile.set(v,s)}
      const {geo,m}=manchette(id);
      for(const [i,p] of ['left','right'].entries()){
        const ell=v.knochen[p+'forearm'],hand=v.knochen[p+'hand'];
        if(!ell||!hand||hand.parent!==ell||hand.position.length()<.001)continue;
        const obj=s[i]||(s[i]=new T.Mesh(geo,m));
        if(!obj.parent)ell.add(obj);
        obj.name='Armschutz_'+p;obj.geometry=geo;obj.material=m;
        obj.position.copy(hand.position);
        obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),hand.position.clone().normalize().negate());
        obj.scale.setScalar(hand.position.length()/.278);
      }
    }
    function anzug(sh, m) {
      const [ton, art] = palette[m.userData?.montur] || palette.haupt;
      const farbe = new T.Color(ton);
      sh.uniforms.csTon = { value: new T.Vector4(farbe.r, farbe.g, farbe.b, art) };
      sh.uniforms.csFein = hoch; sh.uniforms.csImpuls=uhr;
      sh.fragmentShader = 'uniform vec4 csTon; uniform float csFein,csImpuls;\n' + sh.fragmentShader;
      if (/Material005/.test(m.name)) {
        auftrag(sh, vorTon, `{
          ${glanz}
          float k = smoothstep(-.16,.24,csR.y);
          vec3 glas = gl_FragColor.rgb;
          float polar=pow(1.-clamp(abs(csR.y-.12+csR.x*.26)*7.,0.,1.),2.);
          glas+=vec3(.11,.24,.31)*polar+csTon.rgb*.20*(.34+csRand);
          float bogen = dot(csR,vec3(-.21,.95,.08));
          float reflex = 1.-smoothstep(.018,.075,abs(bogen-.39));
          gl_FragColor.rgb = glas * (.48+.54*k) + csSpiegel*.76 +
            vec3(.70,.94,1.)*reflex*.36 + csTon.rgb*(.15+.28*csRand);
        }`);
        return;
      }
      sh.fragmentShader=handschuh+sh.fragmentShader;
      auftrag(sh, vorTon, `{
        ${glanz}
        float x=abs(vAnzug.x), h=vAnzug.y, z=vAnzug.z;
        float id=csTon.w;
        float kobalt=1.-step(.4,abs(id-1.));
        float stein=step(3.5,id);
        float sehne=1.-step(.4,abs(id-3.));
        float blitz=1.-step(.4,abs(id-2.));
        float maskiert=1.-max(stein,sehne);
        float haut=max(1.-smoothstep(2.07,2.14,h),maskiert);
        // Freie Oberarme und Basalts Gesicht bleiben frei von Gewebe und Lack.
        float oberarm=smoothstep(.30,.38,x)*(1.-smoothstep(.525,.563,x));
        haut*=1.-max(sehne,stein)*oberarm;
        float kupfer=stein*smoothstep(.035,.22,diffuseColor.r-diffuseColor.b);
        float arm=smoothstep(.285,.37,x);
        float hand=smoothstep(.70,.77,x);
        float satt=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
        float grau=dot(diffuseColor.rgb, vec3(.25,.58,.17));
        float leuchtet=smoothstep(.11,.42,satt)*smoothstep(.12,.47,grau);
        float nah=(1.-smoothstep(3.5,9.,length(vViewPosition)))*csFein;
        float platte=smoothstep(.03,.24,grau);
        float metall=mix(.14,.83,platte)*(1.-sehne*.75)+kobalt*.32+stein*.10;
        vec3 basis=gl_FragColor.rgb;
        vec3 linie=csTon.rgb;
        // Technische Doppelnaht, durchgehende Ringe am Handschuh.
        float brust = smoothstep(1.48,1.58,h)*(1.-smoothstep(2.03,2.09,h))*(1.-arm);
        float laenge = h-(1.592+.44*x+.04*smoothstep(.16,.18,x));
        float manschette = x-.702+.23*(1.55-h);
        float naht=mix(abs(laenge),abs(manschette),arm);
        float breit=max(.001,fwidth(naht)*.65);
        float rand=1.-smoothstep(.007,.009+breit,naht);
        float steg=1.-smoothstep(.002,.003+breit,abs(naht-.005));
        float maske = max(brust,arm)*nah*(1.-smoothstep(.01,.033,breit));
        // Die Schuppen werden kleiner als ein Pixel und blenden stufenlos aus.
        if(nah>.001 && haut>.01) {
          vec2 uv=vec2(x + arm*.65*z,h+.32*z);
          vec2 w=uv*vec2(56.,64.);
          vec2 fw=fwidth(w);
          float sichtbar = 1.-smoothstep(.27,.58,max(fw.x,fw.y));
          vec2 q=vec2(w.x+.5*mod(floor(w.y),2.),w.y);
          vec2 zelle=abs(fract(q)-.5);
          float ecke=max(zelle.x, zelle.y*.93+zelle.x*.44);
          float wabe=smoothstep(.31,.49,ecke)-.40;
          float koeper=sin(160.*(uv.y+uv.x))*sin(137.*(uv.y-uv.x));
          float gewebe=mix(koeper*.10,wabe*.18,clamp(1.-sehne-blitz*.68,0.,1.));
          // Gebürstete Panzerplatten und glatter Lack auf Kobalts Rüstung.
          float riefen=sin((uv.y+.31*uv.x)*304.)*.039;
          gewebe=mix(gewebe,riefen,max(kobalt,max(stein,.61*platte)));
          float zone = max(arm,1.-smoothstep(2.02,2.14,h));
          float stoff=zone*sichtbar*nah*(1.-leuchtet);
          basis=(basis+.035*zone)*(1.+gewebe*stoff)-.035*zone;
          basis*=1.-.46*rand*maske;
          basis+=linie*steg*maske*(.08+.27*csRand);
        }
        // Kanten im Binderaum. Filterbreite begrenzt das Flimmern in Bewegung.
        float vnaht=abs(h-(1.63+.52*x+.07*smoothstep(.15,.16,x)));
        float aa185=clamp(fwidth(vnaht),.001,.032);
        float rahmen=brust*(1.-smoothstep(.011,.013+aa185,vnaht));
        float keil=abs(x-.615+abs(z-.14)*.26);
        float kbreit=clamp(fwidth(keil),.001,.025);
        if(nah>.01 && haut>.01) {
          float schutz=arm*(1.-hand)*smoothstep(.5,.54,x);
          float schiene=1.-smoothstep(.004,.006+kbreit,abs(keil-.038));
          float flaeche=clamp(rahmen+schutz*schiene,0.,1.)*haut*nah;
          float bogen185=.5+.5*cos(csImpuls*2.7-h*10.-x*5.);
          float linse=1.-smoothstep(.019,.12,abs(csR.y-.34+.22*csR.x));
          basis+=kobalt*haut*nah*(csSpiegel*.41+vec3(.15,.24,.39)*linse*platte);
          basis+=stein*haut*nah*vec3(.65,.097,.012)*kupfer*(.20+.40*bogen185);
          basis+=blitz*nah*linie*(.09+.25*bogen185)*leuchtet;
          basis*=1.-.23*flaeche;
          basis+=linie*flaeche*(.29+csRand*.39+blitz*.65*bogen185);
          float steg185=1.-smoothstep(.003,.004+aa185,abs(vnaht-.024));
          basis+=brust*steg185*nah*linie*(.22+.35*sehne);
          basis+=nah*schutz*sehne*csRand*vec3(.17,.21,.03);
        }
        // Gelenkzonen mit weichem Streiflicht an den einzelnen Fingerkanten.
        float velours=pow(csRand,1.75)*(.045+.085*hand);
        float licht=.23+.77*(1.-nacht);
        vec3 reflex=mix(csSpiegel,csSpiegel*vec3(1.7,.76,.26),kupfer);
        basis+=haut*(metall*reflex*licht + vec3(.49,.67,.95)*velours);
        // Tangential reflection at lacquer seams, weighted by surface curvature.
        float fres=csRand*csRand;
        float zier=pow(max(0.,1.-abs(csR.y-.42)*3.2),3.);
        vec3 randton=mix(vec3(.24,.73,.96),linie,.61);
        basis+=haut*randton*(fres*(.12+.32*leuchtet)+zier*(.085+.18*kobalt)*metall);
        basis+=kupfer*linie*(.11+.22*fres);
        basis+=haut*leuchtet*linie*(.19+.23*blitz+.1*sehne);
        // Lichtkante an den gekrümmten Platten, bei Gegenlicht kühl.
        basis+=metall*vec3(.22,.41,.61)*csRand*csRand*licht*(1.-stein*.71);
        basis+=kobalt*vec3(.25,.55,.95)*max(0.,csN.y)*csRand*.17;
        basis+=hand*(.023+.024*max(0.,csN.y))*vec3(.59,.78,1.);
        if(x>.69 && nah>.01 && h<1.65) {
          vec3 p=vec3(x,h,z);
          vec2 kn=csPolster(p,vec3(.815,1.489,.277),vec3(.836,1.468,.304),vec3(.852,1.447,.327))
            +csPolster(p,vec3(.826,1.479,.247),vec3(.856,1.455,.272),vec3(.878,1.425,.297))
            +csPolster(p,vec3(.837,1.468,.216),vec3(.866,1.443,.235),vec3(.89,1.415,.254))
            +csPolster(p,vec3(.832,1.47,.180),vec3(.86,1.443,.193),vec3(.883,1.417,.203))
            +csPolster(p,vec3(.747,1.543,.204),vec3(.743,1.522,.251),vec3(.729,1.508,.297));
          kn=clamp(kn,0.,1.)*(1.-smoothstep(.9,2.4,length(vViewPosition)))*nah;
          basis*=1.-.52*kn.x;
          basis+=kn.y*(.033*linie+.21*csSpiegel+.024);
        }
        basis+=linie*(.085+.15*csRand)*leuchtet*haut;
        // Intarsien an Rücken und Brust, je ein Motiv für jede Montur.
        // Eigene Geometrie, Nähte und Helligkeitsverlauf bleiben sichtbar.
        float t200=h-1.785;
        float motiv=id<.5?abs(abs(t200+.13*x)+x*.87-.154):
          id<1.5?min(abs(x-.119),abs(abs(t200)-.103)+smoothstep(.119,.143,x)):
          id<2.5?abs(vAnzug.x+.38*t200-.052*sign(t200+.014)):
          id<3.5?abs(abs(t200-.087+.95*x)-.041):
          abs(max(abs(t200)*.91,.73*x+abs(t200)*.47)-.117);
        float aa200=clamp(fwidth(motiv),.002,.048);
        float kern200=brust*(1.-smoothstep(.163,.221,x))*(1.-smoothstep(.121,.191,abs(t200)));
        float vl200=1.-smoothstep(.011,.014+aa200,motiv);
        float einlass=1.-smoothstep(.024,.029+aa200,motiv);
        basis*=1.-kern200*.71*einlass;
        basis+=kern200*vl200*(linie*(.63+.29*csRand)+vec3(.092));
        // Zweifarbiger Saum fasst Unterarme und Schienbeine, keine Striche auf den Händen.
        float rand200=min(abs(x-.585)+.7*(1.-arm),abs(h-.414-.32*x)+arm);
        float kante200=1.-smoothstep(.023,.037+clamp(fwidth(rand200),.001,.041),rand200);
        basis+=linie*kante200*(.22+.42*csRand);
        vec3 kontur200=mix(vec3(.26,.64,1.),linie,.66);
        basis+=kontur200*fres*(.22+.28*max(csN.y,0.))*(1.-leuchtet);
        // Satin highlights follow the view. A narrow edge is filtered in screen space.
        float close228=1.-smoothstep(3.,7.,length(vViewPosition));
        if(close228>.001){
          float rim228=csRand*csRand;
          float satin228=csStreifen*(.25+.75*platte)+csLicht;
          float plate228=clamp(.17+.75*kobalt+.37*blitz-.15*sehne,0.,1.);
          vec3 enamel228=mix(vec3(.39,.54,.73),vec3(.95,.83,.62),smoothstep(.15,.55,csR.y));
          vec3 reflected228=enamel228*(.22*satin228+.09*rim228)*plate228;
          float seam228=abs(h-1.785-.5*x);
          float seamWidth=max(.002,fwidth(seam228));
          float trim228=1.-smoothstep(.004,.006+seamWidth,seam228);
          float stone228=sin(x*45.+sin(h*19.))+sin(h*47.+z*28.);
          float crack228=(1.-smoothstep(.01,.115+fwidth(stone228),abs(stone228)))*stein;
          float edge228=brust*smoothstep(.03,.13,z);
          vec3 coat228=basis*(1.-.15*plate228*(1.-csHimmel)) + reflected228;
          coat228+=edge228*(crack228*vec3(.67,.14,.012)+trim228*linie*(.48*sehne+.25*blitz));
          coat228+=.048*sehne*csRand*vec3(.55,.78,.34);
          basis=mix(basis,coat228,close228*(1.-.74*leuchtet));
        }
        gl_FragColor.rgb=mix(gl_FragColor.rgb,basis,haut);
      }`);
    }

    // Stabile Zuordnung. Kein Ziehen aus dem Zufallsstrom für die Spielwelt.
    function wahl(n, kanal) {
      let x=Math.imul(n+47, 747796405)+Math.imul(kanal+3, 2891336453);
      x=Math.imul(x^(x>>>16), 2246822519);
      return ((x^(x>>>13))>>>0)/4294967296;
    }
    function kopie(m) {
      const c=m.clone();
      c.defines=Object.assign({},m.defines);
      if(Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')) c.onBeforeCompile=m.onBeforeCompile;
      if(Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')) c.customProgramCacheKey=m.customProgramCacheKey;
      if(m.userData.passantU) Object.defineProperty(c.userData,'passantU',{value:m.userData.passantU});
      return c;
    }
    function augenhoehe(augen) {
      const g=augen.geometry;
      if(!g.boundingBox) g.computeBoundingBox();
      return (g.boundingBox.min.y+g.boundingBox.max.y)*.5;
    }
    /* Jede der acht Gesichtsformen hat die Augen auf einer anderen Höhe.
       Die Mitte des jeweiligen Augenpaars ist der Bezugspunkt für Lider,
       Wangen und Kiefer. Dieselbe Zeit für Augapfel, Wimpern und Lider. */
    // Glanzfilm auf dem Auge, Reflex der oberen Lichtquelle und
    // dezentes Streulicht im Wangenbereich. Nur für Köpfe im Nahbereich.
    function portrait193(sh,auge,ort){
      auftrag(sh,vorTon,`if(length(vViewPosition)<6.){
        vec3 k193=${ort};
        float a193=abs(k193.x),f193=k193.y;
        vec3 n193=normalize(normal),v193=normalize(vViewPosition);
        vec3 h193=normalize(v193+vec3(-.43,.67,.67));
        float e193=1.-smoothstep(2.,6.,length(vViewPosition));
        float haut193=smoothstep(.03,.095,k193.z)*smoothstep(-.143,-.107,f193);
        float spec193=max(0.,dot(n193,h193));
        ${auge?`
          float t193=1.-smoothstep(.0007,.00145,length(vec2(abs(k193.x+.003)-.032,f193-.002)));
          gl_FragColor.rgb+=e193*(vec3(.23,.25,.26)*pow(spec193,53.)+vec3(.33,.38,.42)*t193);
        `:`
          float w193=1.-smoothstep(.013,.05,length(vec2(a193-.051,f193+.039)));
          float li193=1.-smoothstep(.002,.015,length(vec2(1.9*max(a193-.013,0.),f193+.063)));
          float o193=1.-smoothstep(.003,.023,length(vec2(a193-.031,f193-.008)));
          vec3 farbe=gl_FragColor.rgb;
          farbe*=vec3(1.+.024*w193,1.-.019*w193,1.-.019*w193)*(1.-.048*o193);
          farbe=mix(farbe,farbe*vec3(1.095,.665,.69),li193*.24);
          float nase242=(1.-smoothstep(.006,.026,a193))*(1.-smoothstep(.006,.035,abs(f193+.031)));
          float schatten242=(1.-smoothstep(.003,.014,abs(a193-.023)))*(1.-smoothstep(.001,.013,abs(f193+.055)));
          farbe*=1.-.075*schatten242-.085*o193;
          farbe+=vec3(.053,.038,.031)*nase242*pow(spec193,14.);
          farbe+=vec3(.049,.041,.036)*pow(spec193,22.)+vec3(.043,.029,.023)*pow(1.-clamp(dot(n193,v193),0.,1.),3.);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,farbe,e193*haut193);
        `}
      }`);
    }
    function gesicht(teile, nr, grimmig, bedeckt=false, typ=1) {
      const augen=teile.find(m=>/^eyes$/i.test(m.name));
      if(!augen) return;
      const y=augenhoehe(augen);
      if(y<1.38 || y>1.82) return;
      const merkmale=new T.Vector4(y, wahl(nr,0)*2-1, wahl(nr,1)*2-1,wahl(nr,2)*29);
      // x Mundwinkel, y Brauen, z Blick, w Zusammenkneifen.
      // Ein Vektor pro Kopf. Alle Materialien der Person lesen denselben Takt.
      const reaktion=new T.Vector4(0,0,0,0),silbe={value:0};
      const impuls=new T.Vector4(); // Blickhöhe, Lippenrundung, Stoff, Haar
      const spiel=new T.Vector4(wahl(nr,3)*2-1, wahl(nr,4),grimmig?-1:wahl(nr,6),wahl(nr,7));
      for(const o of teile) {
        const klasse=/hair/i.test(o.name)?'haar':/eyes/i.test(o.name)?'auge':/lash/i.test(o.name)?'wimper':'haut';
        if(!o.material?.isMeshStandardMaterial) continue;
        const m=o.material=kopie(o.material);
        if(klasse==='auge') m.roughness=.23;
        if(klasse==='haut') m.roughness=.76;
        if(klasse==='haar') m.roughness=.66;
        einbinden(m,klasse,sh=>{
          sh.uniforms.csGesicht={value:merkmale};
          sh.uniforms.csSpiel={value:spiel};
          sh.uniforms.csFolge={value:impuls};sh.uniforms.csMiene={value:reaktion};sh.uniforms.csSilbe=silbe;
          sh.uniforms.csHut={value:bedeckt?1:0};
          sh.uniforms.csZeit=uhr;
          sh.vertexShader='uniform float csTyp226; uniform vec4 csGesicht,csSpiel,csMiene,csFolge; uniform float csZeit,csHut,csSilbe; varying vec3 csOrt;\n'+
            sh.vertexShader.replace(anfang,anfang+`
            {
              vec3 f=position-vec3(0.,csGesicht.x,0.);
              csOrt=f;
              float breite=csGesicht.y, kinn=csGesicht.z, u=csZeit+csGesicht.w;
              float oben=.19*smoothstep(-.153,-.088,f.y)*(1.-csHut*.86);
              float kiefer=1.-smoothstep(-.082,-.019,f.y);
              transformed.x*=1.+oben*(.067*breite+.078*kiefer*kinn);
              transformed.y-=.008*kinn*kiefer*oben;
              transformed.z+=.006*kiefer*oben*breite;
              ${klasse==='haar' ? `
                // Keep the fringe attached at the brow, let the ends move freely.
                float ansatz226=0.;
                float weich262=smoothstep(.031,.11,-f.z)*smoothstep(.012,.138,-f.y);
                transformed.x+=weich262*(.021*csFolge.w+.009*sin(u*3.1+f.y*22.));
                transformed.z-=weich262*.012*abs(csFolge.w);
                transformed.z+=.044*ansatz226*smoothstep(.018,.074,f.y);
                transformed.y-=.012*ansatz226*smoothstep(.025,.069,f.y);
                float strich=smoothstep(.014,.126,f.y)*(1.-.78*ansatz226);
                float knick=.18*strich*(1.-csHut);
                transformed.y+=knick*(.009+.026*csSpiel.x+f.x*csSpiel.y*.23);
                transformed.z+=knick*(.011*csSpiel.x-.019*csSpiel.w);
                transformed.x+=.021*knick*csSpiel.x;
                float spitze=knick*smoothstep(-.05,.098,f.y);
                transformed.x+=spitze*(.007*sin(u*2.7+f.z*21.)+.016*csFolge.w);
                transformed.z-=.012*spitze*abs(csFolge.w);
                transformed.z+=spitze*.004*sin(u*4.3+f.x*16.);
                float druck=csHut*smoothstep(.016,.09,f.y);
                transformed.y-=.019*druck;
                transformed.xz=mix(transformed.xz,vec2(0.,.04),.21*druck);
              ` : `
                float phase=mod(u,3.4+csSpiel.y*2.7);
                float focus263=smoothstep(.085,.124,f.z)*(1.-smoothstep(.003,.019,abs(f.y)));
                float micro263=.0016*sin(floor(u*1.35)*5.21)*smoothstep(.0,.13,fract(u*1.35));
                transformed.x+=focus263*micro263;
                float blinzeln=smoothstep(0.,.062,phase)*(1.-smoothstep(.067,.162,phase));
                // Leicht versetzte Lider und kurze Doppelschläge bei Anspannung.
                float echo=smoothstep(.204,.261,phase)*(1.-smoothstep(.275,.375,phase));
                blinzeln=max(max(blinzeln,csMiene.w),echo*max(0.,csMiene.y)*.86);
                blinzeln*=1.-.065*max(0.,sign(f.x))*(1.-blinzeln);
                float a=abs(f.x);
                float vorne=smoothstep(.063,.107,f.z);
                ${klasse==='auge' ? `
                  transformed.y-=blinzeln*(f.y*.96+.002);
                  transformed.z-=.007*blinzeln;
                  transformed.x+=.0026*csMiene.z*(1.-blinzeln);
                  transformed.y+=.0028*csFolge.x*(1.-blinzeln);
                ` : `
                  float lid=(1.-smoothstep(.012,.026,abs(a-.032)))*(1.-smoothstep(.010,.027,abs(f.y)))*vorne;
                  transformed.y-=blinzeln*lid*(f.y*.96+.002);
                  transformed.y+=.0018*csFolge.x*lid*(1.-blinzeln);
                  // Im Binderaum nur der Rumpf zwischen Gürtel und Brust.
                  float saum=smoothstep(.86,1.02,position.y)*(1.-smoothstep(1.05,1.32,position.y))*(1.-smoothstep(.14,.20,a));
                  transformed.z+=saum*csFolge.z*(.009+.004*sin(39.*position.x));
                  transformed.x+=.004*saum*csFolge.w;
                  transformed.z+=blinzeln*lid*.004;
                  float mund=vorne*(1.-smoothstep(.024,.043,abs(f.y+.065)))*(1.-smoothstep(.042,.062,a));
                  float wange=smoothstep(.009,.032,a);
                  float laecheln=csSpiel.z<0.?-.24:.009*sin(u*1.35);
                  laecheln=clamp(laecheln+csMiene.x*(csSpiel.z<0.?1.:.26),-1.,1.);
                  float heben236=max(laecheln,0.)*(1.-smoothstep(.004,.029,abs(f.y+.034)))*vorne*wange;
                  transformed.y+=.009*mund*wange*laecheln*(1.+.14*sign(f.x)*csSpiel.x)+.0006*heben236;
                  transformed.z+=.0003*heben236;
                  transformed.y-=.0015*max(0.,laecheln)*lid*sign(f.y);
                  transformed.x+=.0025*sign(f.x)*mund*wange*laecheln;
                  float braue=(csSpiel.z<0.?1.:.58)*vorne*(1.-smoothstep(.004,.019,abs(f.y-.027)))*(1.-smoothstep(.045,.065,a));
                  transformed.y+=braue*(.0025*csMiene.y+.0034*csMiene.z*sign(f.x));
                  float nerv=smoothstep(.42,.93,csMiene.y);
                  transformed.y-=.0058*kiefer*vorne*nerv;
                  transformed.z+=.0022*mund*nerv;
                  float unterlippe=1.-smoothstep(-.082,-.056,f.y);
                  transformed.y-=.004*csSilbe*vorne*unterlippe*oben;
                  transformed.z+=mund*(.003*csSilbe+.004*csFolge.y);
                  transformed.x-=.004*sign(f.x)*mund*csFolge.y;
                  transformed.y+=.0026*braue*sign(f.x)*csFolge.y;
                  transformed.x-=.004*sign(f.x)*mund*csSilbe;

                  transformed.y+=braue*(csSpiel.z<0.?((a-.032)*.27):.003*sin(.87*u+f.x*19.));
                  transformed.z+=.002*csSpiel.x*vorne*(1.-smoothstep(.008,.028,a))*(1.-smoothstep(.012,.04,abs(f.y+.03)));
                `}
              `}
            }`);
          sh.uniforms.csTyp226={value:typ};
          sh.fragmentShader='uniform float csTyp226; varying vec3 csOrt; uniform vec4 csSpiel;\n'+sh.fragmentShader;
          if(klasse==='haar')auftrag(sh,vorTon,`{
            // Follow the sweep of the hair, filtering individual strands at distance.
            float wirbel236=sin(csOrt.y*51.+csOrt.z*23.+csTyp226)*.8;
            float phase=wirbel236+csOrt.x*413.+csOrt.z*254.+sin(csOrt.y*28.+csTyp226)*2.1;
            float feine=1.-smoothstep(.65,3.,fwidth(phase));
            float locke=sin(phase*.24+sin(phase*.13));
            float faser=sin(phase+locke*2.)*.65+.35*sin(phase*1.73);
            float licht=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
            float ansatz=smoothstep(.018,.117,csOrt.y);
            float nahH=1.-smoothstep(1.7,5.,length(vViewPosition));
            vec3 grund=gl_FragColor.rgb;
            float glanz236=pow(max(0.,1.-abs(normal.y-.38)),6.)*nahH*(.7+.3*feine*faser);
            grund+=vec3(.075,.067,.058)*glanz236;
            grund*=.73+.24*ansatz+nahH*(.092*locke+.16*faser*feine);
            gl_FragColor.rgb=grund+vec3(.063,.054,.047)*licht*licht*(1.+.34*faser*feine);
          }`);
          if(klasse==='haut'||klasse==='auge')portrait193(sh,klasse==='auge','csOrt');
          if(klasse==='haut') auftrag(sh,vorTon,`{
            float a=abs(csOrt.x), y=csOrt.y;
            float vorn=smoothstep(.068,.118,csOrt.z);
            float wange=(1.-smoothstep(.0,.038,length(vec2(a-.051,y+.036))))*vorn;
            float lid=(1.-smoothstep(.0,.031,length(vec2(a-.032,y-.006))))*vorn;
            float nah236=1.-smoothstep(1.3,3.8,length(vViewPosition));
            float punkt236=sin(csOrt.x*1021.+sin(y*491.))*sin(y*1289.+csOrt.z*372.);
            float sommersprossen236=smoothstep(.71,.95,punkt236)*wange*nah236*step(.43,csSpiel.y);
            gl_FragColor.rgb*=1.-.075*lid-.06*sommersprossen236;
            gl_FragColor.rgb+=vec3(.005,.002,.001)*nah236*wange*(.5+.5*sin(a*134.+y*59.));
            gl_FragColor.rgb*=vec3(1.+.009*wange,1.-.037*wange,1.-.026*wange);
            float stoppeln=max(step(csSpiel.z,-.5),mod(csTyp226,2.)*step(.58,csSpiel.w))*smoothstep(.54,.91,csSpiel.y+abs(csOrt.x)*4.);
            float bart=(1.-smoothstep(-.079,-.048,y-a*.43))*(1.-smoothstep(.088,.125,-y))*vorn;
            gl_FragColor.rgb*=1.-.13*stoppeln*bart;
            if(abs(y)<.13 && vorn>.01 && length(vViewPosition)<6.){
              float nah226=vorn*(1.-smoothstep(3.,6.,length(vViewPosition)));
              float mann=mod(csTyp226,2.);
              float kontur=abs(y-.018-.006*sin(a*61.+csSpiel.y)+.004*mann);
              float bogen=(1.-smoothstep(.002,.006+mann*.002,kontur))*smoothstep(.007,.018,a)*(1.-smoothstep(.047,.063,a));
              float nase=1.-smoothstep(.001,.013,length(vec2(a,(y+.029)*.43)));
              float mund=abs(y+.066-.004*smoothstep(.011,.032,a));
              float lippe=(1.-smoothstep(.002,.010, mund))*(1.-smoothstep(.013,.031,a));
              vec3 farbe=gl_FragColor.rgb;
              farbe*=1.-.17*bogen+.025*nase;
              farbe*=vec3(1.+.015*wange,1.-.029*wange,1.-.016*wange);
              farbe=mix(farbe,vec3(dot(farbe,vec3(.28,.57,.15))),lippe*.27);
              float kinn=smoothstep(.066,.086,-y+.45*a)*(1.-smoothstep(.092,.116,-y))*(1.-smoothstep(.069,.094,a));
              float schnurr=(1.-smoothstep(.003,.01,abs(y+.053+.31*a)))*smoothstep(.001,.009,a)*(1.-smoothstep(.029,.039,a));
              float dichte=csTyp226==5.?.68:csTyp226==3.?.52:csTyp226==1.?.23:.47;
              float haar=.94+.06*sin(csOrt.x*1396.+sin(y*1133.)*3.);
              farbe*=1.-mann*dichte*.34*haar*max(kinn,schnurr)*(1.-lippe);
              // Reduce baked blush and add only resolvable skin detail.
              float lum=dot(farbe,vec3(.2126,.7152,.0722));
              farbe=mix(farbe,vec3(lum),.13+.03*wange);
              vec2 uvH=csOrt.xy*920.;
              float fein=1.-smoothstep(.7,2.7,max(fwidth(uvH.x),fwidth(uvH.y)));
              float pore=sin(uvH.x+sin(uvH.y*1.42))*sin(uvH.y+.53*sin(uvH.x));
              farbe*=1.+fein*.042*pore;
              float socket228=1.-smoothstep(.006,.023,length(vec2(a-.033,(y-.008)*1.41)));
              float cheek228=1.-smoothstep(.006,.028,length(vec2(a-.047,(y+.023)*1.7)));
              farbe*=1.-.04*socket228+.012*cheek228;
              float age252=smoothstep(.35,.91,csSpiel.y);
              float fold252=abs(y+.033+max(0.,a-.013)*1.46);
              float rim252=1.-smoothstep(.0003,.0021,fold252);
              farbe*=1.-.065*rim252*age252*smoothstep(.012,.019,a)*(1.-smoothstep(.029,.039,a));
              float lower252=abs(y+.012-.28*abs(a-.032));
              farbe*=1.-.14*age252*socket228*(1.-smoothstep(.0005,.0025,lower252));
              float lips252=(1.-smoothstep(.001,.0035,mund))*lippe;
              farbe*=1.-.13*lips252;
              farbe+=vec3(.047,.014,.009)*lippe*(1.-lips252);
              farbe*=mix(vec3(1.),vec3(1.05,1.,.945),wange);
              farbe=mix(farbe,vec3(lum),.105*(1.-lippe));
              farbe+=vec3(.043,.024,.016)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
              farbe+=vec3(.022,.016,.013)*max(0.,1.-lum*3.)*smoothstep(-.105,-.032,y);
              gl_FragColor.rgb=mix(gl_FragColor.rgb,farbe,nah226);
            }
          }`);
          if(klasse==='auge') auftrag(sh,vorTon,`{
            float punkt=length(vec2(abs(csOrt.x-.002)-.031,csOrt.y-.0025));
            float nahA=1.-smoothstep(1.6,4.,length(vViewPosition));
            vec3 iris=mix(vec3(.86,.61,.41),vec3(.48,.79,.85),step(.61,csSpiel.w));
            vec3 auge226=gl_FragColor.rgb;
            float hell=dot(auge226,vec3(.21,.72,.07));
            auge226=mix(auge226,vec3(.59,.55,.49),.17*smoothstep(.007,.011,length(vec2(abs(csOrt.x)-.031,csOrt.y))));
            float pigment=smoothstep(.012,.065,hell)*(1.-smoothstep(.17,.43,hell));
            auge226*=mix(vec3(.91,.90,.88),iris*1.32,pigment);
            float rad245=length(vec2(abs(csOrt.x)-.031,csOrt.y));
            float ring245=1.-smoothstep(.0007,.0019,abs(rad245-.0058));
            float theta252=atan(csOrt.y,abs(csOrt.x)-.031);
            auge226*=1.+.11*sin(theta252*31.+rad245*750.)*pigment;
            auge226*=1.-.18*ring245;
            auge226*=1.-.25*(1.-smoothstep(.0022,.0033,rad245));
            auge226+=vec3(.11,.14,.16)*(1.-smoothstep(.0005,.0015,length(vec2(abs(csOrt.x+.002)-.031,csOrt.y+.003))));
            auge226*=1.-.18*smoothstep(.001,.008,csOrt.y);
            auge226+=vec3(.13,.15,.17)*(1.-smoothstep(.0006,.002,punkt));
            gl_FragColor.rgb=mix(gl_FragColor.rgb,auge226,nahA);
          }`);
        });
      }
      return { reaktion,silbe,impuls, versatz:merkmale.w, tempo:.79+spiel.y*.4, seite:spiel.x };
    }
    // Die Fahrerin hat ein eigenes Modell ohne Kieferknochen. Der einzige
    // zusätzliche Shader läuft nur auf ihrer Haut und ihren Augen im Intro.
    // In der Ruhepose liegen die Lippen 63 mm unter der Augenmitte.
    function fahrerin(v) {
      if(!v || v.filmMiene || v.modell!=='civilian2')return;
      const teile=[];
      v.root.traverse(m=>{if(m.isSkinnedMesh && /^(body|eyes)$/i.test(m.name))teile.push(m);});
      const augen=teile.find(m=>/^eyes$/i.test(m.name));
      if(!augen)return;
      const y=augenhoehe(augen);
      if(!(y>1.54&&y<1.58))return;
      const mimik=new T.Vector4(), lip=v.formMund=new T.Vector3();
      const regie=v.regie199=new T.Vector3();
      v.root.traverse(o=>{
        if(!o.isSkinnedMesh||!/^hair$/i.test(o.name)||!o.material?.isMeshStandardMaterial)return;
        const m=o.material=kopie(o.material);
        einbinden(m,'mira-haar',sh=>{
          sh.uniforms.csMira={value:regie};
          sh.vertexShader='uniform vec3 csMira;\n'+sh.vertexShader.replace(anfang,anfang+`
            // Das Haar verjüngt sich erst unter dem Mützenband.
            float band199=smoothstep(1.603,1.674,position.y);
            transformed.xz=mix(transformed.xz,vec2(0.,.036),band199*.236);
            transformed.y-=band199*.013;
            float locker=smoothstep(.058,.136,abs(position.x))*(1.-smoothstep(1.53,1.67,position.y));
            transformed.z+=.018*locker*csMira.z;
            transformed.x+=.007*locker*csMira.z;
          `);
        });
      });
      for(const o of teile){
        const auge=/eyes/i.test(o.name);
        if(!o.material?.isMeshStandardMaterial)continue;
        const m=o.material=kopie(o.material);
        m.roughness=auge?.39:.67;
        m.color.multiplyScalar(auge?.73:.97);
        einbinden(m,auge?'mira-auge':'mira-haut',sh=>{
          sh.uniforms.csSpielerin={value:mimik};sh.uniforms.csMira={value:regie};sh.uniforms.csLippen={value:lip};
          sh.uniforms.csAugenY={value:y};
          sh.vertexShader='varying vec3 mira193;\n'+sh.vertexShader.replace(anfang,anfang+'\n mira193=position-vec3(0.,csAugenY,0.);');
          sh.fragmentShader='varying vec3 mira193;\n'+sh.fragmentShader;
          portrait193(sh,auge,'mira193');
          sh.vertexShader='uniform vec3 csMira,csLippen;uniform vec4 csSpielerin; uniform float csAugenY;\n'+
            sh.vertexShader.replace(anfang,anfang+`
            {
              float f=position.y-csAugenY, a=abs(position.x);
              float nah=smoothstep(.071,.117,position.z);
              float blinzeln=csSpielerin.w;
              float kneif=csMira.y*(1.-blinzeln);
              float seitlich=1.-smoothstep(.009,.027,abs(a-.032));
              float lid199=seitlich*(1.-smoothstep(.011,.026,abs(f)))*nah;
              transformed.y+=lid199*(.0038*csMira.x*(1.-blinzeln)-.24*f*kneif);
              transformed.y+=.0036*kneif*nah*(1.-smoothstep(.016,.052,length(vec2(f+.039,a-.047))));
              ${auge?`
                transformed.y-=blinzeln*(f*.94+.002);
                transformed.y+=.0021*csMira.x*(1.-blinzeln);
                transformed.z-=.006*blinzeln;
                transformed.x+=.0032*csSpielerin.z*(1.-blinzeln);
              `:`
                float lid=(1.-smoothstep(.012,.026,abs(a-.032)))*(1.-smoothstep(.010,.027,abs(f)))*nah;
                transformed.y-=blinzeln*lid*(f*.96+.002);
                transformed.z+=blinzeln*lid*.004;
                float wange=nah*(1.-smoothstep(.006,.032,abs(f+.044)))*(1.-smoothstep(.008,.045,abs(a-.033)));
                transformed.y+=.004*wange*max(0.,-csSpielerin.y);
                transformed.z+=.003*wange*max(0.,-csSpielerin.y);
                float braue=nah*(1.-smoothstep(.005,.021,abs(f-.024)))*(1.-smoothstep(.041,.062,a));
                transformed.y+=.009*braue*csSpielerin.y*(1.15-8.*a);
                transformed.y+=.0028*braue*sign(position.x)*csSpielerin.z;
                transformed.x-=.002*braue*sign(position.x)*max(0.,csSpielerin.y);
                float kiefer=(1.-smoothstep(-.071,-.059,f))*smoothstep(-.144,-.103,f)*nah*(1.-smoothstep(.016,.052,a));
                transformed.y-=.0115*kiefer*csSpielerin.x;
                transformed.z-=.0038*kiefer*csSpielerin.x;
                float mund=nah*(1.-smoothstep(.013,.029,abs(f+.063)))*(1.-smoothstep(.026,.043,a));
                float laut=csSpielerin.x;
                float lippe=1.-smoothstep(.002,.012,abs(f+.062));
                float crest=smoothstep(-.075,-.065,f)*(1.-smoothstep(-.063,-.056,f));
                float seite=smoothstep(.002,.022,a)*sign(position.x);
                transformed.x+=.004*mund*seite*csLippen.y;
                transformed.z+=mund*(.006*lippe*csLippen.x-.004*crest*csLippen.z);
                transformed.y+=mund*crest*.003*csLippen.z;
                transformed.z+=.0036*lippe*laut*mund;
                transformed.y+=.0055*mund*lippe*laut*clamp((f+.062)*465.,-1.,1.);
                transformed.x-=.0028*mund*seite*(laut+.62*min(0.,csSpielerin.y));
                transformed.y-=.0042*mund*smoothstep(.007,.022,a)*csSpielerin.y;
              `}
            }`);
        });
      }
      v.filmMiene=mimik;
    }

    // Formvarianten teilen sich Skinning, UVs und relative Mimikdaten.
    const formen271=new WeakMap();
    function schnitt271(teile,nr,hut){
      const auge=teile.find(m=>m.name==='Eyes'),kopf=teile.find(m=>m.name==='Body');
      if(!auge||kopf?.morphTargetInfluences?.length!==52)return;
      const y0=augenhoehe(auge);
      for(const m of teile){
        const haar=m.name==='Hair';
        if(m!==kopf&&(!haar||hut))continue;
        const id=Math.floor(wahl(nr,haar?72:71)*(haar?3:2)),basis=m.geometry;
        let s=formen271.get(basis);
        if(!s)formen271.set(basis,s=[]);
        if(!s[id]){
          const g=new T.BufferGeometry();
          g.setIndex(basis.index);
          for(const [k,v] of Object.entries(basis.attributes))g.setAttribute(k,['position','normal'].includes(k)?v.clone():v);
          g.morphAttributes=basis.morphAttributes;g.morphTargetsRelative=basis.morphTargetsRelative;
          const p=g.attributes.position,r=id?1:-1;
          for(let i=0;i<p.count;i++){
            const x=p.getX(i),y=p.getY(i)-y0,z=p.getZ(i),w=Math.abs(x);
            if(haar){
              const spitze=i<152?0:Math.floor((i-152)%25/5)/4;
              const oben=Math.max(0,Math.min(1,(y-.038)*14));
              const lang=id===2&&i>=502&&i<852?spitze*spitze:0;
              p.setXYZ(i,x+oben*(id===1?.018:-.005)+Math.sin(y*82)*.007*lang,
                y+y0+oben*(id===1?.005:id===0?-.006:.001)-lang*.047-Math.max(0,y-.114)*.62,
                z+oben*.006*Math.sin(x*63+id)-lang*.012);
            }else if(y>-.16&&y<.113&&z>.015){
              const b=(u,v,a,h)=>Math.exp(-(((w-u)/a)**2+((y-v)/h)**2))*Math.min(1,(z-.015)*24);
              const kiefer=b(.061,-.078,.034,.043),kinn=b(.012,-.098,.032,.021);
              const nase=b(0,-.031,.014,.021);
              p.setXYZ(i,x+Math.sign(x)*r*(.0034*kiefer+.0006*nase),
                y+y0+r*(.001*kinn-.0015*nase),z+r*(.002*nase-.001*kinn+.001*b(.028,.026,.034,.016)));
            }
          }
          if(haar)g.computeVertexNormals();
          g.computeBoundingSphere();s[id]=g;
        }
        m.geometry=s[id];
      }
    }
    function passant(v,nr) {
      if(!v || v.procedural || v.mimik || !/^civilian[2-8]?$/.test(v.modell)) return;
      const teile=[];
      v.root.traverse(m=>{if(m.isSkinnedMesh && /^(body|hair|eyes|.*lash.*)$/i.test(m.name))teile.push(m);});
      const hut=v.knochen?.head?.children?.find(o=>/Street_(cap|knit)|Hut|Sonnenhut|Helm/i.test(o.name));
      if(hut?.name==='Street_cap') {
        // Schirm über den Brauen. Die Zentimeter gelten im Maß des Kopfknochens.
        const s=new T.Vector3();
        hut.parent.updateWorldMatrix(true,false);
        hut.parent.getWorldScale(s);
        if(s.y>.0001) hut.position.y+=.018/s.y;
      }
      schnitt271(teile,nr,hut);
      v.mimik=gesicht(teile,nr,false,!!hut,+v.modell.slice(8)||1);
      const mund=teile.find(m=>m.morphTargetDictionary?.Smile===0);
      if(v.mimik){
        v.mimik.mund244=mund;
        v.mimik.stil243=wahl(nr,43)*2-1;
        v.mimik.schritt243=wahl(nr,44)*Math.PI*2;
      }
    }

    /* Der Mischer kann die letzte Pose behalten. Nur die tatsächlich
       unveränderte Zusatzdrehung vor dem nächsten Takt zurücknehmen. */
    const drehung=new T.Euler();
    function zurueck(v) {
      if(!v?.mimik?.basisAktiv) return;
      for(const [b,q,neu] of v.mimik.basis) if(b.quaternion.equals(neu)) b.quaternion.copy(q);
      v.mimik.basisAktiv=false;
    }
    function alltag(v,t,key) {
      const a=v.mimik;
      if(!a)return;
      if(a.mund244){
        const z=a.mund244.morphTargetInfluences,d=a.reaktion;
        const freundlich=Math.max(0,d.x), besorgt=Math.max(0,-d.x);
        z[0]=Math.min(1,freundlich+.08*(1+Math.sin(t*a.tempo+a.versatz)));
        z[1]=Math.min(1,besorgt);
        z[2]=Math.min(1,a.silbe.value);
        z[3]=Math.min(1,Math.max(0,d.y-.36*besorgt));
        if(z.length>=24){
          const sprech=z[2],f=z[0],b=z[1],blick=d.z,rund=Math.min(1,Math.max(0,a.impuls.y));
          for(let j=0;j<2;j++){
            const l=4+j*6, asym=.73+(j?1:-1)*.25*blick;
            z[l]=b*.47;z[l+1]=z[3]*asym;z[l+2]=f*asym;
            z[l+3]=Math.max(d.w,.32*f);z[l+4]=f*.64;z[l+5]=b*.41*asym;
          }
          const vokal=.5+.5*Math.sin(t*13.4+a.versatz);
          z[16]=Math.max(rund,sprech*vokal*.84);z[17]=sprech*(1-z[16]);
          z[6]*=1-.42*sprech;z[12]*=1-.42*sprech;z[18]=sprech*.67;
          z[19]=sprech*.54;z[20]=rund*.4;z[21]=b*.55;
          z[22]=Math.max(b,f*.25);z[23]=Math.max(sprech*(.39+.42*vokal),b*.53);
          if(z.length===52)for(let j=0;j<2;j++){
            const i=24+j*14,seite=j?1:-1,m=.8+.18*seite*blick;
            const blinzeln=Math.max(0,1-Math.abs(((t+a.versatz+j*.013)%4.7)-2.1)*9);
            z[i]=blinzeln*.25;z[i+1]=blinzeln*.2;z[i+2]=z[3]*.75;
            z[i+3]=b*m;z[i+4]=f*.38;z[i+5]=rund*.63;z[i+6]=b*.68;
            z[i+7]=f*m;z[i+8]=b*m;z[i+9]=sprech*vokal*m;
            z[i+10]=sprech*(1-vokal)*m;z[i+11]=rund*(1-sprech);
            z[i+12]=sprech*Math.max(0,seite*Math.sin(t*5+a.versatz))*.52;z[i+13]=f*m*.8;
          }
        }
      }
      if(!['idle','walk','warten','sitzen'].includes(key))return;
      if(!a.basis) a.basis=['neck','head','spine2','leftshoulder','rightshoulder','leftforearm','rightforearm'].map(n=>v.knochen[n]).filter(Boolean)
        .map(b=>[b,new T.Quaternion(),new T.Quaternion()]);
      const u=t*a.tempo+a.versatz;
      const schauen=Math.sin(.94*u)*Math.max(0,Math.sin(.61*u))**2+.73*(a.kopf||0);
      const ruhe=key==='walk'?.45:1;
      const stil=a.stil243||0,gang=key==='walk',sitz=key==='sitzen';
      const last=gang?0:Math.sin(u*.87+(a.schritt243||0))*.033;
      const atem=Math.sin(u*2.15+.45*stil);
      for(const [b,q,neu] of a.basis) {
        q.copy(b.quaternion);
        if(b===v.knochen.spine2) drehung.set(.015*atem+(gang?.046:.022)*stil,.033*schauen,last);
        else if(b===v.knochen.leftshoulder||b===v.knochen.rightshoulder){
          const side=b===v.knochen.leftshoulder?1:-1;
          drehung.set(0,side*(.04*stil+.009*atem),side*.019*atem-last*.46);
        }else if(b===v.knochen.leftforearm||b===v.knochen.rightforearm){
          const side=b===v.knochen.leftforearm?1:-1;
          drehung.set(0,sitz?0:side*(.057+.051*stil)*(gang?1.5:.6),0);
        }
        else drehung.set(.024*Math.sin(1.33*u)-.015,.128*schauen*ruhe,.023*ruhe*Math.sin(.82*u+a.seite));
        b.quaternion.multiply(neu.setFromEuler(drehung));
        neu.copy(b.quaternion);
      }
      a.basisAktiv=true;
    }

    // Für zwei leichte Rollen gibt es auch offene Gesichter. Die Indexlisten
    // werden einmal gebaut, die Vertexdaten der gelieferten GLBs bleiben geteilt.
    const schnitte=new WeakMap();
    function schnitt(geo, behalten) {
      if(schnitte.has(geo))return schnitte.get(geo);
      const ix=geo.index?.array, p=geo.attributes.position;
      if(!ix || !p)return null;
      const liste=[];
      for(let i=0;i<ix.length;i+=3) {
        const a=ix[i],b=ix[i+1],c=ix[i+2];
        if(behalten(p,a) && behalten(p,b) && behalten(p,c)) liste.push(a,b,c);
      }
      if(!liste.length || liste.length===ix.length)return null;
      const g=new T.BufferGeometry();
      for(const name in geo.attributes)g.setAttribute(name,geo.attributes[name]);
      g.setIndex(liste);
      g.boundingBox=geo.boundingBox;
      g.boundingSphere=geo.boundingSphere;
      schnitte.set(geo,g);
      return g;
    }
    const kraegen=new Map();
    function kragen(v,m,basis) {
      const hals=v.knochen.neck, j=m.skeleton.bones.indexOf(hals);
      if(j<0)return;
      const dunkel=v.modell==='g_schlaeger';
      if(!kraegen.has(v.modell)) {
        const farbe=new T.Color(dunkel?0x29252e:0x143740), rand=new T.Color(dunkel?0x922a23:0x917952);
        const profil=[[.07,1.996],[.171,2.018],[.19,2.053],[.17,2.068],[.182,2.096],[.175,2.114],
          [.165,2.119],[.172,2.139],[.165,2.151],[.159,2.158],[.15,2.177],[.136,2.18],[.106,2.152],[.08,2.10]];
        const g=new T.LatheGeometry(profil.map(([r,y])=>new T.Vector2(r,y)),28);
        const p=g.attributes.position, farben=[];
        for(let l=0;l<p.count;l++) {
          const i=l%profil.length;
          const f=(i===7 || i===8 ? rand : farbe).clone().multiplyScalar(i%3===0?.73:1);
          farben.push(f.r,f.g,f.b);
          const x=p.getX(l), z=p.getZ(l);
          p.setXYZ(l,x*.872,2.083+(p.getY(l)-2.09)*.89+.017*Math.sin(x*12.)-.051*z,z*.90);
        }
        g.setAttribute('color',new T.Float32BufferAttribute(farben,3));
        g.computeVertexNormals();
        kraegen.set(v.modell,[g,new T.MeshStandardMaterial({vertexColors:true,roughness:.82})]);
      }
      const netz=new T.Mesh(...kraegen.get(v.modell));
      const mat=m.skeleton.boneInverses[j].clone().multiply(basis)
        .multiply(new T.Matrix4().makeTranslation(0,0,-.021));
      mat.decompose(netz.position,netz.quaternion,netz.scale);
      netz.name='Gegner · Kragen';
      netz.frustumCulled=false;
      hals.add(netz);
    }
    function kopf(v,m,nr,modelle) {
      const b=v.knochen?.head, i=m.skeleton.bones.indexOf(b);
      if(i<0) return false;
      const vorlage=['civilian','civilian5','civilian7','civilian3'][nr%4];
      const modell=modelle[vorlage]?.scene;
      if(!modell)return false;
      const obj={};
      modell.traverse(o=>{if(o.isSkinnedMesh)obj[o.name.toLowerCase()]=o;});
      if(!obj.body || !obj.eyes || !obj.hair)return false;
      const y=augenhoehe(obj.eyes);
      const haut=schnitt(obj.body.geometry,(p,a)=>p.getY(a)>y-.193 && Math.abs(p.getX(a))<.122);
      const weste=schnitt(m.geometry,(p,a)=>-p.getZ(a)<2.132 || Math.abs(p.getX(a))>.201);
      if(!haut || !weste)return false;
      const basis=new T.Matrix4().set(1,0,0,0, 0,0,1,0, 0,-1,0,0, 0,0,0,1);
      const s=1.348;
      const matrix=m.skeleton.boneInverses[i].clone().multiply(basis)
        .multiply(new T.Matrix4().makeTranslation(0,2.325-y*s,-.051))
        .multiply(new T.Matrix4().makeScale(s,s,s));
      const teile=[];
      for(const o of [obj.body,obj.eyes,obj.hair]) {
        const teil=new T.Mesh(o===obj.body?haut:o.geometry,o.material);
        matrix.decompose(teil.position,teil.quaternion,teil.scale);
        teil.name=o.name;
        teil.castShadow=true;
        teil.frustumCulled=false;
        teile.push(teil);
      }
      v.miene=gesicht(teile,nr,true,false,+vorlage.slice(8)||1);
      for(const q of teile) {
        q.material.skinning=false;
        q.material.color.multiplyScalar(.97);
        if(q.name==='Hair')q.material.color.multiply(new T.Color([0x473233,0x211c23,0x8f6954,0x403634][nr%4]));
        q.name='Gegner · '+q.name;
        b.add(q);
      }
      kragen(v,m,basis);
      m.geometry=weste;
      return true;
    }

    // Frische Kratzer zeigen einen hellen Bruchrand und einen dunklen Kern.
    // Die Lage ist fest. Weniger Leben blendet weitere Spuren ein.
    const schramme=`
      float csRiss(vec2 p,float a,float l) {
        float t=p.y+p.x*a+.004*sin(p.x*95.);
        float d=abs(t)+max(0.,abs(p.x)-l)*.35;
        float kant=max(.001,fwidth(t)*.58);
        float linie=1.-smoothstep(.004,.006+kant,d);
        return (smoothstep(-.002,.002,t)-.43)*linie*(1.-smoothstep(.009,.036,kant));
      }
    `;
    const nummer=Object.create(null);
    function gegner(v,modelle) {
      if(!v || v.profil || v.eigenerKoerper!=='rolle')return;
      let mesh;
      v.root.traverse(o=>{if(o.isSkinnedMesh && o.name==='Anzug' && o.material?.isMeshStandardMaterial)mesh=o;});
      if(!mesh)return;
      const art=v.modell, n=nummer[art]||0;
      nummer[art]=n+1;
      const nr=art.length*11+n+art.charCodeAt(3)+(art==='g_schlaeger'?1:0);
      const frei=(art==='g_schlaeger' && n%3!==2 || art==='g_duellant' && n%3===1) && kopf(v,mesh,nr,modelle);
      const breit=/brecher|waechter|stuermer/.test(art);
      const groesse=(breit?.114:-.022)+(.5-wahl(nr,2))*.147;
      const daten=new T.Vector4(groesse,wahl(nr,3)-.5,n%4,0);
      // Zwei lesbare Merkmale pro Rolle. Die Farbe der Einfassung und der Schnitt
      // bleiben auch aus der Rückenansicht und bei vertauschter Lichtfarbe sichtbar.
      const signale={g_schlaeger:[.91,.191,.054,0],g_waechter:[.094,.49,.93,1],g_brecher:[1,.49,.038,2],
        g_flink:[.035,.85,.66,3],g_duellant:[.79,.187,.91,4],g_stuermer:[1,.052,.09,5],g_werfer:[.57,.82,.114,6]};
      const signal=new T.Vector4(...(signale[art]||signale.g_schlaeger));
      v.profil={daten, frei, nr,signal};
      const m=mesh.material=kopie(mesh.material);
      einbinden(m,'trupp',sh=>{
        sh.uniforms.csProfil={value:daten};sh.uniforms.csSignal={value:signal};
        sh.uniforms.csFein=hoch;
        const kopfzeile='varying vec3 csLeib; uniform vec4 csProfil;\n';
        sh.vertexShader=kopfzeile+sh.vertexShader.replace(anfang,anfang+`
          csLeib=vec3(position.x,-position.z,position.y);
          {
            float x=abs(csLeib.x), h=csLeib.y;
            float brust=smoothstep(1.25,1.85,h)*(1.-smoothstep(2.02,2.19,h));
            float mitte=1.-smoothstep(.33,.64,x);
            float kopf=smoothstep(2.10,2.27,h);
            transformed.x*=1.+brust*mitte*csProfil.x+kopf*csProfil.y*.16;
            transformed.y*=1.+brust*csProfil.x*1.35+kopf*csProfil.y*.15;
            transformed.z-=.054*kopf*csProfil.y;
          }`);
        sh.fragmentShader=kopfzeile+'uniform vec4 csSignal; uniform float csFein;\n'+schramme+sh.fragmentShader;
        auftrag(sh,vorTon,`{
          ${glanz}
          float h=csLeib.y,x=abs(csLeib.x);
          float variante=csProfil.z;
          vec3 a=gl_FragColor.rgb;
          vec3 grund=diffuseColor.rgb;
          float schuetzen=smoothstep(.04,.185,max(max(grund.r,grund.g),grund.b)-min(min(grund.r,grund.g),grund.b));
          float grau=dot(grund,vec3(.27,.57,.16));
          vec3 leder=variante<.5 ? vec3(.73,.82,1.) : variante<1.5 ? vec3(.53,.37,.31) :
            variante<2.5?vec3(.37,.52,.62):vec3(.62,.67,.47);
          float schulter=smoothstep(.23,.36,x)*(1.-smoothstep(.47,.52,x));
          float passe=smoothstep(1.75,1.77,h-.56*x)*(1.-smoothstep(2.04,2.08,h));
          float farbe=max(schulter,passe);
          a*=mix(leder*1.18,vec3(1.),max(max(schuetzen,farbe*.93),smoothstep(.41,.72,grau)));
          float deckel=smoothstep(2.32,2.38,h);
          float detail=(1.-smoothstep(7.,16.,length(vViewPosition)))*csFein;
          float maske=smoothstep(2.14,2.21,h);
          float art=csSignal.w;
          float abstand=art<.5?abs(h-1.727-.59*x):art<1.5?abs(x-.204):
             art<2.5?abs(abs(h-1.742)-.084):art<3.5?abs(h-1.777+.86*csLeib.x):
             art<4.5?abs(abs(h-1.773)+.82*x-.176):art<5.5?abs(abs(h-1.785)-.66*x):abs(x-.104);
          float blech=smoothstep(1.423,1.556,h)*(1.-smoothstep(1.943,2.025,h))*(1.-smoothstep(.27,.39,x));
          float aa197=clamp(fwidth(abstand),.003,.036);
          float zier=min(abstand,abs(x-.63)+.09*(1.-smoothstep(1.66,1.8,h)));
          float band=max(blech,smoothstep(.49,.57,x))*(1.-smoothstep(.024,.031+aa197,zier));
          float saum=max(blech,smoothstep(.49,.57,x))*(1.-smoothstep(.037,.045+aa197,zier));
          a=mix(a,vec3(.014,.019,.027),saum*.79);
          a=mix(a,csSignal.rgb*(.18+.68*sqrt(max(.0,grau)))+.15*csSpiegel,band*.94);
          float gewicht=.14+.36*schulter+.25*maske+.21*schuetzen;
          a+=csSpiegel*gewicht*clamp(grau*3.6,.18,.88);
          if(detail>.001){
            vec2 uv=vec2(csLeib.x+.63*csLeib.z,h);
            float aa=max(fwidth(uv.x),fwidth(uv.y));
            float kord=sin(dot(uv,vec2(309.,211.)))*sin(dot(uv,vec2(-297.,201.)));
            float naht=abs(abs(x-.115)-.053*(1.-smoothstep(1.41,1.96,h)));
            float doppelt=1.-smoothstep(.0015,.004+aa,abs(naht-.009));
            float weste=smoothstep(1.37,1.5,h)*(1.-smoothstep(1.98,2.1,h));
            float schluss=(1.-smoothstep(.004,.009+aa,x))*smoothstep(.041,.1,csLeib.z);
            a*=1.+detail*(.16*kord*(1.-smoothstep(.003,.01,aa))-.43*schluss*weste-.28*doppelt*weste);
            a+=detail*weste*schluss*(.38+.23*sin(h*178.))*vec3(.32,.33,.36);
            a+=csSpiegel*schulter*detail*.22;
          }
          if(detail>.001){
            float schild=step(0.,csLeib.x)*schulter;
            float code=mod((h+.48*x)*25.,1.);
            float streifen=(1.-smoothstep(.12,.30,abs(code-.5)))*schild;
            float band=h+.48*x-1.998;
            streifen*=smoothstep(.0,.012,band)*(1.-smoothstep(.03+.04*variante,.045+.04*variante,band));
            a=mix(a,vec3(.76,.80,.83),streifen*detail*.72);
            float schnitt=length(csLeib.xz*vec2(1.,.51));
            float kante=(1.-smoothstep(.004,.011,abs(schnitt-.071)))*deckel;
            a*=1.-.52*kante*detail;
            float w=csProfil.w;
            vec2 p=csLeib.xy;
            p.x*=csProfil.y<0.?-1.:1.;
            float r=smoothstep(.03,.20,w)*(csRiss(p-vec2(.124,1.903),-.73,.078)+
                  .81*csRiss(p-vec2(.102,1.895),-.75,.054));
            r+=smoothstep(.23,.47,w)*(csRiss(p-vec2(-.099,1.678),.78,.114)+
                  csRiss(p-vec2(-.348,2.026),-.46,.08));
            r+=smoothstep(.46,.79,w)*(csRiss(p-vec2(-.114,1.87),.41,.148)+
                  csRiss(p-vec2(-.076,1.816),.34,.084)+.87*csRiss(p-vec2(.19,.872),.56,.126));
            float staub=sin(93.*p.x+sin(62.*p.y))*sin(88.*p.y);
            float fleck=(1.-smoothstep(.02,.245,length(p-vec2(-.114,1.80))+.023*staub))*smoothstep(.2,.82,w);
            a=mix(a,vec3(.087,.068,.058),fleck*.69*detail);
            a+=vec3(.75,.72,.69)*r*detail;
          }
          float closeGuard=1.-smoothstep(4.,12.,length(vViewPosition));
          a+=closeGuard*schulter*csSpiegel*(.17+.28*csRand);
          gl_FragColor.rgb=max(vec3(.0),a);
        }`);
      });
    }
    function antwort(c,dt,t) {
      const ges=c.visual?.mimik;
      if(!ges?.reaktion)return;
      const d=ges.reaktion;
      const paar=c.gehZustand==='sozial' && !c.gafft && c.sozialPartner;
      const spricht=paar && c.ruhePose==='froh';
      const nervoes=c.state==='flee'||c.autoWeg>0||c.geisel||c.state==='hurt';
      const freut=c.jubelt && c.gafft || c.vorhaben?.art==='mit';
      const u=t*(ges.tempo||1)+(ges.versatz||0);
      // Sprung statt Pendelbewegung. Die Pupillen bleiben am Ziel stehen.
      if(ges.silbe){
        const beat=.49+.32*Math.sin(u*19.7)+.21*Math.sin(u*33.9);
        const ton=spricht&&!nervoes&&!c.handy?.visible?Math.max(0,beat)*Math.min(1,1.3+Math.sin(u*3.4)):0;
        ges.silbe.value+=(ton-ges.silbe.value)*(1-Math.exp(-dt*30));
      }
      const fixiert=Math.sin(7.31*Math.floor(u*(nervoes?2.3:.87))+(ges.versatz||0));
      const schaut=c.handy?.visible ? 0 :
        paar ? Math.sin(u*2.9)*.13 : fixiert*(nervoes?.96:.61);
      const r=1-Math.exp(-dt*(nervoes?18:7));
      d.x+=((nervoes?-1.49:freut?.73:spricht?.46:paar?.11:0)-d.x)*r;
      d.y+=((nervoes?.95:spricht?.43+.21*Math.sin(t*6):paar?.18:0)-d.y)*r;
      d.z+=(schaut-d.z)*(1-Math.exp(-dt*24));
      d.w+=((nervoes?.23:freut?.15:0)-d.w)*r;
      if(ges.impuls){
        // Der Kopf folgt dem Blick, die Haare laufen dem Kopf hinterher.
        const h=ges.impuls, alt=ges.kopf??0, dtS=Math.min(.09,Math.max(0,dt));
        ges.kopf=alt+(d.z-alt)*(1-Math.exp(-dtS*6));
        const ziel=c.handy?.visible?-1:nervoes?.65:Math.sin(Math.floor(u*.73)*8.1)*.52;
        h.x+=(ziel-h.x)*(1-Math.exp(-dtS*17));
        h.y+=((ges.silbe.value*(.5+.5*Math.sin(16*u)))-h.y)*(1-Math.exp(-dtS*27));
        const speed=Math.hypot(c.vel?.x||0,c.vel?.z||0);
        const gang=Math.min(1,speed*.32), anzug=Math.min(1,Math.max(-1,(ges.tempoAlt??speed)-speed));
        ges.tempoAlt=speed;
        h.z+=(anzug+gang*.73*Math.sin(10*u)-h.z)*(1-Math.exp(-dtS*9));
        h.w+=(Math.max(-1,Math.min(1,2.4*(ges.kopf-d.z)+gang*.28*Math.sin(8*u)))-h.w)*(1-Math.exp(-dtS*11));
      }
    }
    function bild(t,stufe,feinde) {
      uhr.value=t;
      hoch.value=stufe==='niedrig' ? 0 : 1;
      for(const e of feinde) {
        const a=e.visual?.profil;
        const d=e.visual?.miene?.reaktion;
        if(d){
          const druck=Math.min(1,Math.max(0,(e.kippT||0)/.34));
          const angriff=e.warnT>0||e.attack;
          const wach=e.blockT>0||e.paradeT>0;
          d.set(-.37*druck, druck*.72-(angriff?.53:wach?.31:0),
            wach?Math.sin(7*t)*.34:0, Math.max(druck**2*.91,angriff?.24:wach?.13:0));
        }
        if(a && e.hpMax>0) a.daten.w=Math.min(1,Math.max(0,1-e.hp/e.hpMax));
      }
    }
    return { vorbereiten: id => { if(palette[id])manchette(id); }, ausruesten,anzug,fahrerin,passant,gegner,bild,zurueck,alltag,antwort };
  }
  global.CITY_FACETTEN=facetten;
})(typeof window==='undefined'?globalThis:window);

