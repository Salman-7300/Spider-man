/* Das Set der Nachtlinie gehört nur dem Vorspann. Alle Bewegungen werden aus
   der Filmzeit berechnet. Kein Spielzug, Fahrplan oder Gegner wird versetzt. */
(function(){
  'use strict';
  window.CITY_NACHTLINIE=function(T,o,Y){
    const V=(...a)=>new T.Vector3(...a), pi=Math.PI;
    const clamp=n=>Math.max(0,Math.min(1,n)), ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
    const root=new T.Group(), welt=new T.Group(), Batch=window.WEB_HERO_VISUALS.werkstatt.Batch;
    root.name='EastEndFilm'; root.position.y=Y; o.szene.add(root,welt);
    function gruppe(g=root){const q=new T.Group(); g.add(q);return q}
    const plastik=new T.MeshLambertMaterial({vertexColors:true,emissive:0x09131f,side:T.DoubleSide});
    const hell=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
    const glas=new T.MeshBasicMaterial({color:0x4c8799,side:T.DoubleSide,transparent:true,opacity:.115,depthWrite:false});
    const b=new Batch(), l=new Batch(), fenster=new Batch(), stahl=0x465d72,rand=0x152338, alu=0xaac0ca,
      blau=0x0862ab, gold=0xf5a435, gelb=0xffce68, kalt=0xcefbff,rot=0xff4728, dunk=0x0b141f;
    const fertig=(B,g=root,m=plastik)=>{const obj=B.mesh(m,'Kulisse');obj.castShadow=obj.receiveShadow=false;g.add(obj);return obj};
    const box=new T.BoxGeometry(1,1,1), ebene=new T.PlaneGeometry(1,1);
    function geo(form,mat,g=root){
      const m=new T.Mesh(form,mat);g.add(m);return m;
    }
    const uni=(f,alpha=1)=>new T.MeshBasicMaterial({color:f,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,toneMapped:false,side:T.DoubleSide});
    function schild(x,y,z,w,h,farbe,text,farbe2='#eff6ff',winkel=0,g=root){
      const c=document.createElement('canvas'),k=c.getContext('2d');
      c.width=768;c.height=Math.max(68,Math.round(768*h/w));k.fillStyle=farbe;k.fillRect(0,0,c.width,c.height);
      k.fillStyle=farbe2;k.font='bold '+Math.floor(c.height*.64)+'px Arial';k.textAlign='center';k.textBaseline='middle';
      k.fillText(text,384,c.height*.54,720);
      const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;
      const m=geo(ebene,new T.MeshBasicMaterial({map:t,toneMapped:false}),g);
      m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.y=winkel;return m;
    }
    // Durchgehendes Gleisbett, Bahnsteig mit Warnstreifen und Schattenfugen.
    b.box(53,.2,16,-7,-1.23,-4,dunk); b.box(51,.19,11,-7,-.103,5.699,0x354151);
    b.box(51,.84,.18,-7,-.6,.296,rand);
    for(let i=-25;i<23;i++){
      b.box(.021,.004,10,i,.001,5.47,rand);
      b.box(.974,.021,.235,i+.5,.001,.395,gold);
      for(let j=0;j<4;j++)b.box(.095,.003,.069,i+.15+.23*j,.013,.403,0xbc7330);
      b.box(.23,.095,3,i,-1.065,-1.61,0x253343);
      if(i%2===0)b.box(1.95,.018,.024,i,.003,.583,alu);
    }
    for(let i=1;i<12;i++)b.box(46,.003,.02,-4,.001,i,rand);
    for(let z of [-2.46,-.795])b.box(50,.16,.098,-7,-.955,z,stahl);
    b.box(50,6,.22,-7,1.8,-5.7,0x1d2a3d);b.box(50,6,.22,-7,1.8,8.5,0x263e50);
    b.box(50,.215,17,-7,4.62,1,rand);
    for(const z of [-5.47,8.19]){
      for(let j=0;j<8;j++)b.box(44,.205,.048,-4,.1+.228*j,z,j===5?blau:0x697e8b);
      for(let i=-15;i<=9;i++)b.box(.017,1.85,.074,i*1.04,.89,z,0x253541);
      for(let j=0;j<3;j++)b.box(42,.043,.09,0,3+j*.08,z,j?stahl:gold);
    }
    for(let x=-18;x<16;x+=4){
      b.box(.172,.25,13,x,4.322,1,0x36485b);
      for(let z of [-4.6,6.53]){
        b.box(.34,4.31,.354,x,2.14,z,0x174853);b.box(.485,.56,.45,x,.278,z,dunk);
        b.box(.392,.15,.394,x,1.622,z,0x448290);
        b.box(.86,.29,.505,x,4.063,z,stahl);
      }
      for(let z of [-1.6,1.24,4.72]){
        b.box(3.64,.108,.39,x,4.124,z,0x101827);
        l.box(3.42,.046,.255,x,4.069,z,kalt);
      }
      for(let z of [-5.34,8.09])l.box(3.77,.038,.058,x,2.92,z,0x65b4db);
    }
    for(const x of [-6.59,.8,6.31]){
      schild(x,2.295,8.074,3.54,.616,'#102434','U1     EAST END','#edf5ff',pi);
      schild(x,2.268,-5.231,3.45,.64,'#152c40','East End     →');
    }
    b.box(.21,6,16,13,1.63,1.1,dunk);b.box(.21,6,16,-23,1.61,1.1,dunk);
    for(let j=0;j<9;j++){
      b.box(.41,.44+(.288*j),2.75,7.36+j*.39,.22+.144*j,4.171,0x596a76);
      b.box(.042,.051,2.75,7.16+j*.39,.413+.288*j,4.171,alu);
    }
    schild(7.46,3.58,4.04,2.44,.55,'#142234','↗   Ausgang','#ffd887',-pi/2);
    // Silberner Steuerwagen. Führerraum und seitliche Schiebetür sind hohl.
    b.box(22,.748,3.2,-9,-.422,-1.682,0x324359);
    b.box(22,.089,3.152,-9,-.048,-1.614,0x283344);
    b.box(22,.25,3.22,-9,2.415,-1.64,stahl);
    b.box(22,2.41,.106,-9,1.18,-3.19,0x334557);
    for(let z of [-.22,-2.83])l.box(19,.029,.08,-8,2.275,z,0xd1f4ff);
    for(let i=0;i<11;i++){
      const x=-1.05-i*1.775;
      b.box(1.755,.823,.096,x,.407,-.047,alu);
      b.box(1.76,.191,.026,x,.375,.017,blau);
      b.box(1.768,.236,.13,x,2.176,-.068,alu);
      for(let q=0;q<3;q++)b.box(1.754,.02,.031,x,.084+.07*q,.022,0x728a9b);
      b.box(.18,1.25,.125,x-.776,1.431,-.067,alu);
      for(let y of [.838,2.016])b.box(1.737,.094,.084,x, y,-.08,rand);
      if(!i)continue;
      b.box(1.567,1.14,.026,x,1.422,-.126,0x152e43);
      for(let j=0;j<2;j++)l.box(1.282-j*.352,.012,.02,x+.09,1.8+j*.07,-.101,0x59748b);
      b.box(.054,1.16,.06,x,1.44,-.062,0x65727f);
    }
    // Aussparung für die Schiebetür.
    for(const [x,w] of [[-1.024,.88],[1.274,1.413]]){
      b.box(w,.841,.14,x,.412,-.044,alu);
      b.box(w,.172,.028,x,.373,.04,blau);
      b.box(w,.244,.145,x,2.176,-.046,alu);
      for(const s of [-1,1]) b.box(.066,1.326,.149,x+s*(w/2-.025),1.455,-.048,rand);
      fenster.box(w,1.22,.011,x,1.428,-.053,0xffffff);
    }
    // Die Stirnseite ist vom Bahnsteig aus schräg zu sehen.
    b.box(.14,.862,3.08,1.955,.395,-1.65,alu);b.box(.143,.376,3.13,1.949,2.135,-1.636,alu);
    b.box(.064,.209,3.11,2.032,.328,-1.636,blau);
    for(let z of [-3.12,-1.63,-.155])b.box(.149,1.381,.106,1.94,1.42,z,rand);
    fenster.box(.032,1.195,2.926,1.941,1.388,-1.64,0xffffff);
    schild(2.035,2.12,-1.656,2.14,.31,'#151c25','U1   EAST END','#ffbe55',pi/2);
    for(let z of [-.48,-2.8]){
      b.box(.062,.29,.451,2.05,.498,z,dunk);l.box(.072,.18,.31,2.084,.51,z,0xffefbf);
    }
    b.box(.195,.29,2.75,2.055,-.164,-1.624,dunk);
    for(let x of [-.65,.65]){b.box(.105,2.242,.176,x,1.114,-.01,rand);l.box(.027,1.981,.02,x,1.135,.098,0xee8d24);}
    b.box(1.28,.222,.18,0,2.214,0,rand);
    schild(0,2.209,.103,1.16,.174,'#0c1926','U1    EAST END','#ffc957');
    b.box(1.231,.057,.31,0,-.013,.115,stahl);
    b.box(.11,2.3,3.166,-1.54,1.146,-1.625,0x253747);
    b.box(2.769,1.02,.051,.095,1.345,-3.075,0x0b2436);
    for(let j=0;j<8;j++)b.box(.012,1.0,.04,-1.03+j*.33,1.349,-3.036,stahl);
    schild(-.33,1.815,-2.982,1.825,.275,'#122c43','U1     |    EAST END','#ffd679');
    b.box(2.596,.716,.415,.056,.38,-2.848,dunk);
    for(let i=0;i<6;i++)b.box(.347,.46,.03,-.963+.404*i,.433,-2.622,stahl);
    // Sitz, Fahrpult, Notruf und Anzeigen im Innenraum.
    b.box(.57,.177,.581,.823,.536,-1.944,0x183555);
    b.box(.588,.809,.116,.558,.944,-1.944,0x254967);
    b.box(.39,.187,.134,.562,1.45,-1.944,rand);
    b.box(.19,.475,.192,.823,.232,-1.944,stahl);
    b.box(.443,1.023,2.637,1.65,.522,-1.645,rand);
    b.box(.496,.084,2.56,1.59,1.093,-1.644,stahl);
    for(let i=0;i<3;i++){
      const z=-2.11+i*.601;
      b.box(.15,.303,.485,1.49,1.248,z,dunk);
      l.box(.041,.185,.411,1.406,1.254,z,0x163754);
      for(let j=0;j<5;j++)l.box(.02,.04+.02*j,.038,1.374,1.205+.012*j,z-.142+.067*j,j===3?gold:0x56bddd);
      for(let j=0;j<4;j++)l.box(.072,.024,.044,1.281,1.13,z-.13+.098*j,j===0?rot:kalt);
    }
    for(let i=0;i<4;i++){b.box(.044,.552,.432,-1.47,1.287,-.27-i*.61,stahl);}
    l.box(.048,.051,1.862,1.73,2.099,-1.629,0x86dfff);
    b.box(.06,2.2,.06,-1.05,1.11,-2.6,gold);
    b.box(1.61,.14,.069,.197,2.134,-3.005,rand);l.box(1.217,.043,.03,.184,2.132,-2.94,kalt);
    // Schaltergehäuse, Halter und rot markierter Sägeschnitt.
    b.box(.178,1.021,.23,2.213,.511,.733,stahl);
    const stuetzrest=gruppe(), pfosten=new Batch();
    pfosten.box(.178,2.109,.23,0,1.061,0,stahl);
    pfosten.box(.191,.055,.244,0,.037,0,0x762d23);
    stuetzrest.position.set(2.213,1.048,.733);
    fertig(pfosten,stuetzrest);
    b.box(.259,.389,.297,2.213,.21,.733,rand);
    b.box(.205,.063,.242,2.213,1.047,.733,rot);
    for(let x of [-2.62,2.13])b.box(.323,.23,.68,x,3.183,.756,rand);
    b.box(.081,.082,6,-3.5,3.518,1.6,stahl);
    b.beam([-3.5,3.5,.75],[-2.8,2.86,.75],.063,.063,stahl);
    fertig(b);fertig(l,root,hell);fertig(fenster,root,glas);

    const tor=gruppe(), door=new Batch();
    door.box(1.152,.831,.101,0,.402,.014,0x65819a);
    door.box(1.147,.169,.116,0,2.024,.021,0x71879b);
    door.box(1.123,.162,.024,0,.379,.079,blau);
    for(let x of [-.538,.538])door.box(.073,1.219,.138,x,1.396,.023,rand);
    for(let y of [.833,1.944])door.box(1.064,.064,.125,0,y,.031,rand);
    door.box(.051,.508,.038,.375,1.207,.109,alu);
    door.box(.199,.06,.062,.28,1.07,.124,rand);
    fertig(door,tor);
    const scheibe=geo(box,glas,tor);scheibe.position.set(0,1.38,.023);scheibe.scale.set(1.02,1.1,.011);
    const riegel=gruppe(tor), r=new Batch();
    r.box(.291,.19,.076,0,0,0,dunk);r.box(.216,.11,.08,0,0,.011,rot);
    r.box(.091,.077,.081,0,.019,.036,0xe5ae42);fertig(r,riegel,hell);
    const traeger=gruppe(), e=new Batch();
    e.box(5.11,.304,.125,0,.166,0,0x9c4a24);
    for(let s of [0,.332])e.box(5.14,.052,.511,0,s,0,0xb36732);
    for(let i=0;i<20;i++){
      const x=-2.39+i*.25;e.box(.076,.224,.128,x,.159,.051,i%2?rand:gold);
      e.box(.026,.031,.153,x,.042,.054,alu);
    }
    fertig(e,traeger);
    const werkzeug=gruppe(), saege=new Batch();
    saege.box(.359,.179,.168,.184,.073,0,0xe37521); saege.box(.061,.237,.134,.334,0,0,dunk);
    saege.box(.084,.124,.103,.08,.096,0,rand);
    fertig(saege,werkzeug);
    const blatt=geo(new T.CylinderGeometry(.163,.163,.03,22),uni(0x899aa7),werkzeug);blatt.rotation.x=pi/2;
    const funken=geo(box,uni(0xffcb71),werkzeug);funken.scale.set(.29,.017,.024);funken.position.z=.024;
    const phone=gruppe(welt), phoneParts=new Batch();
    phoneParts.box(.094,.181,.019,0,0,0,0x12171e);
    phoneParts.box(.088,.171,.011,0,0,-.006,0xc0ad86);
    phoneParts.box(.066,.024,.009,0,.064,-.012,0x132334);
    for(let i of [-.022,.001,.024])phoneParts.box(.016,.016,.009,i,.063,-.017,0x6097ab);
    phoneParts.box(.083,.159,.004,0,.001,.012,0x397288);
    phoneParts.box(.041,.009,.006,0,-.036,.013,0x91ffd5);
    fertig(phoneParts,phone,hell);
    const pfeil=gruppe(), p=new Batch();p.box(.656,.019,.019,0,0,0,0xc3ff50);p.box(.345,.046,.037,-.095,0,0,0x87ce35);
    fertig(p,pfeil,hell);
    const schutt=gruppe(), stein=new Batch();
    for(let x of [-2.03,1.889]){
      for(let i=-1;i<=1;i++){
        const d=x+i*.162, h=i===0?2.45:1.55;
        stein.beam([d,0,.732],[d+i*.127,h,.774],.248,.327,0x432f30);
        stein.beam([d,0,.905],[d+i*.127,h,.952],.035,.035,0xe7792a);
      }
      for(let j=0;j<5;j++)stein.box(.46,.13,.489,x,.327+j*.39,.747,0x62453c,.27*j);
    }
    fertig(stein,schutt);
    // Ein Atlas für weiche Lichtkegel und die Schatten unter den Figuren.
    const cv=document.createElement('canvas');cv.width=cv.height=96; const ctx=cv.getContext('2d');
    const gr=ctx.createRadialGradient(48,48,0,48,48,48);
    for(const [r,a] of [[0,1],[.21,.64],[.55,.18],[1,0]])gr.addColorStop(r,'rgba(255,255,255,'+a+')');
    ctx.fillStyle=gr;ctx.fillRect(0,0,96,96);
    const glow=new T.CanvasTexture(cv);
    function licht(x,y,z,f,d,g=root){
      const m=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,color:f}));
      m.position.set(x,y,z);m.scale.setScalar(d);g.add(m);return m;
    }
    const signal=licht(.426,1.091,.234,0xff3820,.61,tor), schimmer=licht(.188,1.732,-2.922,0x397dfb,2.1);
    for(let z of [-2.779,-.482])licht(2.172,.51,z,0xffde9d,1.35);
    const lichtbogen=licht(2.242,1.054,.912,0xffa11f,1.05), energie=licht(0,0,0,0x81d8ff,1.89);
    const voll=licht(0,0,0,0xffc167,.82);
    const schattenMat=new T.MeshBasicMaterial({map:glow,opacity:.83,color:0x02060c,depthWrite:false,transparent:true});
    const schatten=Array.from({length:8},()=>{const m=geo(ebene,schattenMat);m.rotation.x=-pi/2;return m});
    const stange=(m,a,b,r)=>{const d=b.clone().sub(a);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.scale.set(r,a.distanceTo(b),r)};
    const seil=geo(box,uni(0x41404a)), spannung=geo(box,uni(0x92e4ff));
    const koerner=new T.InstancedMesh(box,uni(0xffc65a),39), tmp=new T.Object3D();root.add(koerner);koerner.frustumCulled=false;
    const schlag=[[23.385,.78,.08,2.075],[24.687,2,1.39,2.094],[26.306,2.265,1.41,2.107],
      [28.117,1.451,.07,1.56],[29.573,2.19,1.33,1.528],[30.084,2.615,1.381,1.55],
      [33.37,1.26,1.777,.834],[38.49,-3.057,.224,2.122],[43.461,.442,1.106,.201],[45.216,-.875,.1,1.052],[47.143,-1.209,2,.924],[54.11,-1.22,1,.331]];
    const streifen=new Float32Array(2*3*56), leitungen=new T.BufferGeometry();
    leitungen.setAttribute('position',new T.BufferAttribute(streifen,3));
    const blitz=new T.LineSegments(leitungen,new T.LineBasicMaterial({color:0xa9fcff,transparent:true,opacity:.9,blending:T.AdditiveBlending}));
    blitz.frustumCulled=false;root.add(blitz);
    function punkt(v,n){const q=v.knochen[n].getWorldPosition(V());q.y-=Y;return q}
    function effekt(A){
      const t=A.t, v=A.figs, schleift=t>9.15&&t<22.035, an=t<38.555;
      const u=ease(31.48,33.48,t), griff=ease(33.48,34.18,t), zitter=ease(34.18,38.05,t);
      const hebt=ease(45.75,47.51,t), stuetze=ease(47.52,48.72,t);
      const oben=2.951-1.311*u+.256*griff-.26*zitter+.499*hebt+.33*stuetze;
      // Das obere Stück kippt auf die freie Seite und rutscht zu Boden.
      const knick=ease(31.23,32.96,t);
      stuetzrest.rotation.z=-knick*1.572;
      stuetzrest.position.y=1.048-.948*ease(32.16,33.27,t);
      traeger.position.set(-.21,oben,.713);traeger.rotation.z=-.165*u*(1-griff)-.042*zitter*(1-hebt);
      const auf=ease(52.62,54.16,t);
      tor.position.x=-1.238*auf;tor.position.z=.128*ease(52.22,52.6,t);
      const ab=clamp((t-43.46)/.51);riegel.position.set(.428+.153*ab,1.106-1.051*ab*ab,.158+.35*ab);
      riegel.rotation.z=-4*ab;riegel.visible=ab<.99;
      signal.visible=t<43.46;signal.material.opacity=.56+.325*Math.sin(t*7);
      schimmer.material.opacity=.42+.169*Math.cos(t*4.55);
      schutt.visible=t>47.17;schutt.scale.y=.001+ease(47.17,48.72,t);
      const teil=clamp((t-22.035)/.52);werkzeug.position.set(2.305+teil*.73,1.042+.046*Math.sin(t*9)-.855*teil*teil,.886+.24*teil);
      werkzeug.visible=t<31.65&&!!v.a1?.root.visible;
      if(werkzeug.visible&&t<22.21){
        const w=1-ease(22,22.21,t), y=Y+werkzeug.position.y;
        v.a1.handAn?.('R',V(2.718,y+.025,.806),w);
        v.a1.handAn?.('L',V(2.504,y+.182,.976),w);
        for(const s of ['L','R'])v.a1.handForm?.(s,'faust',null,null,w);
        v.a1.root.updateMatrixWorld(true);
      }
      funken.visible=schleift;werkzeug.rotation.z=-.088-teil*3.1;funken.rotation.z=t*21;
      lichtbogen.visible=schleift;lichtbogen.material.opacity=.63+.33*Math.sin(t*43);
      const aktion=schlag.find(x=>t>=x[0]&&t<x[0]+.415);
      voll.visible=!!aktion;koerner.visible=!!aktion||schleift;
      if(koerner.visible){
        const [start,x,y,z]=aktion||[0,2.247,1.038,.959], dt=t-start;
        voll.position.set(x,y,z);voll.material.opacity=1-ease(0,.204,dt);
        for(let i=0;i<39;i++){
          const a=2.402*i,r=.331+(i*17%19)/19;
          const p=schleift?((t*2.9+i*.128)%1):dt*2.408;
          tmp.position.set(x+Math.cos(a)*p*r*1.27,Math.max(.048,y+p*(.244+r*Math.sin(a)*.94)-p*p*(schleift?1.64:.47)),z+.55*p*Math.cos(i));
          tmp.rotation.set(a,.24*i,pi*.49+a);tmp.scale.set(.017*(1-p),(.053+.1*r)*(1-p),.012*(1-p));tmp.updateMatrix();koerner.setMatrixAt(i,tmp.matrix);
        }
        koerner.instanceMatrix.needsUpdate=true;
      }
      const ende=V(-2.086,Math.min(2.99,oben+.074),.762);
      stange(seil,V(-3.52,3.52,.75),ende,.058);
      const greift=t>35.09 && an && v.orkan && A.Z.speer;
      const erde=greift?punkt(v.orkan,'righthand').add(V(0,1.095,0)):V(-1.861,.063,1.112);
      if(greift)erde.lerp(V(-3.17,.107,2.2),ease(37.56,38.56,t));
      const aktiv=an && t>31.8;
      energie.visible=blitz.visible=spannung.visible=aktiv;
      if(aktiv){
        energie.position.copy(erde);energie.material.opacity=.69+.27*Math.sin(t*46);
        stange(spannung,ende,erde,.018);
        let q=0;
        for(let i=0;i<4;i++){
          const P=ende.clone();
          for(let j=1;j<=14;j++){
            P.toArray(streifen,q);q+=3;P.lerpVectors(ende,erde,j/14);
            if(j<14)P.add(V(.14*Math.sin(t*55+j+i),.19*Math.sin(t*46+4*j+i*1.4),.15*Math.sin(t*34+3*j+i*1.7)));
            P.toArray(streifen,q);q+=3;
          }
        }
        leitungen.attributes.position.needsUpdate=true;
      }
      pfeil.visible=t>=42.86&&t<43.469;
      if(pfeil.visible){
        if(!A.abschuss&&v.sehne)A.abschuss=punkt(v.sehne,'lefthand');
        const von=A.abschuss||V(-3,1.46,3.64), nach=V(.424,1.108,.156);
        // An der Spitze messen, damit der Schaft nicht durch das Türglas sticht.
        pfeil.position.lerpVectors(von,nach,clamp((t-42.86)/.603))
          .addScaledVector(nach.clone().sub(von).normalize(),-.328);
        pfeil.quaternion.setFromUnitVectors(V(1,0,0),nach.clone().sub(von).normalize());
      }
    }
    function anruf(v,w){
      const k=v.knochen, y=v.root.rotation.y, links=V(Math.cos(y),0,-Math.sin(y)), vor=V(Math.sin(y),0,Math.cos(y));
      const ohr=k.head.getWorldPosition(V()).addScaledVector(links,-.169).addScaledVector(vor,.069);
      ohr.y-=.031;
      v.telefonArm?.(ohr,w);v.handForm?.('R','halten',V(0,1,0),links,.97);
      v.root.updateMatrixWorld(true);
      phone.position.copy(k.righthand.getWorldPosition(V())).addScaledVector(links,.045);
      phone.position.y+=.075;phone.scale.setScalar(.91);phone.rotation.set(0,y+pi/2,-.12);
      phone.visible=true;
    }
    const halten=(v,y)=>{
      if(!v)return;
      for(const [s,r] of [['L',1],['R',-1]]){
        const hand=v.knochen[s==='L'?'lefthand':'righthand'].getWorldPosition(V());
        hand.y=y-.069;hand.z=.742;hand.x=v.root.position.x-r*.297;
        v.handAn?.(s,hand,1,.23);v.handForm?.(s,'stuetzen',V(0,0,-1),V(0,1,0));
      }
      v.root.updateMatrixWorld(true);
    };
    return {
      root,tor,traeger,phone,schutt,riegel,pfeil,
      bild(A,zeigt){
        const t=A.t, v=A.figs;
        root.visible=!!A.Z.bahn;phone.visible=false;
        if(t<14.98){const aufDach=!A.Z.bahn, person=aufDach?v.salto:v.mira;
          if(person&&zeigt.has(person))anruf(person,aufDach?ease(2.67,3.18,t)*(1-ease(14.55,14.977,t)):ease(.29,1.2,t)*(1-ease(12.48,13.07,t)));
        }
        if(!root.visible)return;
        for(const f of zeigt)if(f===v.mira){
          f.handForm?.('L','locker');
          if(!phone.visible)f.handForm?.('R','locker');
        }
        // Der Filmgegner benutzt die Säge statt seiner normalen Ausrüstung.
        if(v.a1)for(const m of v.a1.rolleNetze||[])if(m.parent===v.a1.knochen.righthand)m.visible=false;
        // Die lose Schildgeometrie des normalen Wächters gehört nicht zum Film.
        for(const m of v.a2?.schild||[])m.visible=false;
        if(t>=22.14&&t<26.9&&v.kobalt)v.kobalt.root.visible=false;
        if(t>28.965&&t<30.277&&v.salto&&v.a2){
          const a=v.salto.knochen.lefthand.getWorldPosition(V()), b=v.a2.knochen.rightforearm.getWorldPosition(V());
          A.netz=[a,a.clone().lerp(b,ease(28.965,29.194,t))];
        }
        if(t>=54.41&&t<59.38&&v.salto){
          const w=ease(54.41,55.25,t)*(1-ease(59.01,59.38,t));
          for(const s of ['L','R'])v.salto.handForm?.(s,'locker',null,null,w);
        }
        if(t>=51.12&&t<54.29&&v.salto){
          const a=v.salto.knochen.lefthand.getWorldPosition(V()), b=V(.316-1.238*ease(52.62,54.16,t),Y+1.106,.164+.128*ease(52.22,52.6,t));
          A.netz=[a,a.clone().lerp(b,ease(51.12,51.358,t))];
          v.salto.handForm?.('L','faust');
        }
        let j=0;
        for(const m of schatten)m.visible=false;
        for(const f of zeigt){
          if(!f.root.visible || j>=schatten.length)continue;
          const m=schatten[j++], q=punkt(f,'hips');m.visible=true;
          m.position.set(q.x,.026,q.z);
          m.scale.set(1.17,.71,1).multiplyScalar(1+Math.max(0,q.y-.94)*.14);
        }
      },
      nachPose(A){
        if(!root.visible)return;
        effekt(A);
        const t=A.t;
        if(t>=33.08&&t<47.7)halten(A.figs.kobalt,Y+traeger.position.y-.065);
        if(t>=45.815&&t<48.18)halten(A.figs.basalt,Y+traeger.position.y+.016);
      },
      weg(){
        o.szene.remove(root,welt);
        const teile=new Set();
        for(const g of [root,welt])g.traverse(m=>{
          if(!m.isSprite&&m.geometry)teile.add(m.geometry);
          if(m.material){teile.add(m.material);if(m.material.map)teile.add(m.material.map);}
          if(m.isInstancedMesh)m.dispose?.();
        });
        for(const m of teile)m.dispose();
      }
    };
  };
})();
