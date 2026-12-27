/* Das Set der Nachtlinie gehört nur dem Vorspann. Alle Bewegungen werden aus
   der Filmzeit berechnet. Kein Spielzug, Fahrplan oder Gegner wird versetzt. */
(function(){
  'use strict';
  window.CITY_NACHTLINIE=function(T,o,Y){
    const V=(...a)=>new T.Vector3(...a), pi=Math.PI;
    const clamp=n=>Math.max(0,Math.min(1,n)), ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
    const root=new T.Group(), welt=new T.Group(), Batch=window.WEB_HERO_VISUALS.werkstatt.Batch;
    root.name='KraftwerkFilm'; root.position.y=Y; o.szene.add(root,welt);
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
    const phone=gruppe(welt), phoneParts=new Batch();
    phoneParts.box(.094,.181,.019,0,0,0,0x12171e);
    phoneParts.box(.088,.171,.011,0,0,-.006,0xc0ad86);
    phoneParts.box(.066,.024,.009,0,.064,-.012,0x132334);
    for(let i of [-.022,.001,.024])phoneParts.box(.016,.016,.009,i,.063,-.017,0x6097ab);
    phoneParts.box(.083,.159,.004,0,.001,.012,0x397288);
    phoneParts.box(.041,.009,.006,0,-.036,.013,0x91ffd5);
    fertig(phoneParts,phone,hell);
    const cv=document.createElement('canvas');cv.width=cv.height=96; const ctx=cv.getContext('2d');
    const gr=ctx.createRadialGradient(48,48,0,48,48,48);
    for(const [r,a] of [[0,1],[.21,.64],[.55,.18],[1,0]])gr.addColorStop(r,'rgba(255,255,255,'+a+')');
    ctx.fillStyle=gr;ctx.fillRect(0,0,96,96);
    const glow=new T.CanvasTexture(cv);
    function licht(x,y,z,f,d,g=root){
      const m=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,color:f}));
      m.position.set(x,y,z);m.scale.setScalar(d);g.add(m);return m;
    }
    const schattenMat=new T.MeshBasicMaterial({map:glow,opacity:.83,color:0x02060c,depthWrite:false,transparent:true});
    const schatten=Array.from({length:8},()=>{const m=geo(ebene,schattenMat);m.rotation.x=-pi/2;return m});
    const stange=(m,a,b,r)=>{const d=b.clone().sub(a);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.scale.set(r,a.distanceTo(b),r)};
    function punkt(v,n){const q=v.knochen[n].getWorldPosition(V());q.y-=Y;return q}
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
    // Die Anlage ist Kulisse, kein Teil des Verkehrsnetzes der offenen Welt.
    const kreis=(b,r,h,x,y,z,f,rz=0,rx=0)=>{
      const form=new T.CylinderGeometry(r,r,h,12).toNonIndexed(), m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,rz));
      m.setPosition(x,y,z);b.geometry(form,f,m);form.dispose();
    };
    const bruecke=gruppe(), steg=new Batch(), warn=new Batch();
    const dunkel=0x20324b, rost=0xb56539, eis=0xb4e1f3, orange=0xff722d, mint=0x32ebff;
    // Ein eigenes Brückenstück trägt beide Schienen, Querträger und Warnstreifen.
    function gleis(B,x,X,z,Z){
      for(const s of [-1,1]){
        B.beam([x,-.85,z+.73*s],[X,-.85,Z+.73*s],.119,.12,alu);
        B.beam([x,-1.23,z+1.52*s],[X,-1.23,Z+1.52*s],.29,.43,stahl);
      }
      B.beam([x,-1.41,z],[X,-1.41,Z],.38,1.79,rand);
    }
    gleis(b,-354,343,-1.42,-1.42);
    b.box(697,.21,3.55,-5.5,-1.147,-1.42,dunk);
    for(let i=-333;i<323;i+=2){
      b.box(.23,.134,2.52,i,-.987,-1.42,0x514b4c);
      if(i%6===1||i%6===-1)l.box(.6,.063,.043,i,-1.26,.27,gelb);
    }
    for(let i=-171;i<168;i+=12){
      b.box(2.4,11,2.05,i,-7.2,-1.42,0x334356);b.box(3.47,1.061,4.14,i,-2.176,-1.42,stahl);
      if(i>21||i<-24){
        for(let z of [1.32,-4.16]){
          b.box(.15,6.51,.18,i,1.156,z,stahl);l.box(.048,2,.07,i+.072,2.19,z,gelb);
        }
        b.box(.17,.18,5.8,i,4.32,-1.42,rand);
        l.box(.38,.083,1.22,i,4.167,-1.42,eis);
      }
    }
    // Ein S-Bogen für das Ausweichgleis, mit fester Einfahrt vor der Zunge.
    function strecke(Z){
      const aussen=new Batch(), streifen=new Batch();
      for(let x=-78;x<16;x++){
        const q=x>=-11&&x<1, B=q?steg:aussen, W=q?warn:streifen;
        const z=Z(x), end=Z(x+1);
        gleis(B,x,x+1,z,end);
        B.box(.23,.109,2.65,x+.5,-.978,(z+end)*.5,stahl);
        if(x<8)for(const d of [-1,1]){
          B.beam([x,-1.464,z+1.45*d],[x+1,-1.464,end+1.45*d],.15,.22,rost);
          W.box(.51,.089,.073,x+.5,-1.28,(z+end)*.5+d*1.715,gold);
        }
        if(x%6===0&&!q&&x<4){
          B.box(1.47,11,1.51,x,-7,z,stahl);B.box(2.36,.63,3.76,x,-1.93,z,dunkel);
        }
      }
      fertig(aussen);fertig(streifen,root,hell);
      fertig(steg,bruecke);fertig(warn,bruecke,hell);
    }
    const stein=gruppe(), rock=new Batch(), lava=new Batch();
    for(let i=-3;i<=3;i++){
      const x=-5+i*.47,d=-7.55+.28*Math.sin(i*3),höhe=i===0?0:-.24*Math.abs(i);
      rock.beam([x,-8,d],[x+i*.18,höhe-.22,d],.854,.98,i%2?0x463c3d:0x774a40);
      lava.beam([x,-5,d+.51],[x+i*.18,höhe-.354,d+.51],.037,.04,0xff7827);
      rock.box(.85,.218,1.37,x,höhe-.14,d,0x714634,.31*i);
    }
    rock.box(1.58,.246,1.62,-5,-.133,-6.967,0x56434a);
    fertig(rock,stein);fertig(lava,stein,hell);
    // Bedienhebel und gekoppelter Zungenantrieb.
    const schalter=gruppe(),hebel=gruppe(schalter);schalter.position.set(12,0,1.28);
    function klotz(g,x,y,z,dx,dy,dz,f){
      const m=geo(box,uni(f),g);m.position.set(x,y,z);m.scale.set(dx,dy,dz);return m;
    }
    klotz(schalter,0,.135,0,.63,.27,.54,dunkel);
    hebel.position.y=.23;klotz(hebel,0,.25,0,.069,.51,.077,alu);
    const ziel=klotz(hebel,0,.51,0,.125,.25,.345,rot);
    const signal=licht(0,.51,0,rot,.63,hebel);
    const zunge=[-1,1].map(s=>geo(box,uni(0xffcb69)));
    schild(12,1.44,1.28,1.29,.297,'#081622','WEICHE  04','#ffe9b7',-pi/2);
    b.box(.13,1.47,.125,12.455,.68,1.28,stahl);
    // Werksbahnsteig und Rückhaltewand.
    b.box(31,.29,5.89,2,-.15,3.098,0x485666);b.box(31,1,.21,2,-.61,.246,rand);
    for(let i=-13;i<17;i++){
      b.box(.019,.006,5.82,i,.001,3.177,dunkel);
      b.box(.96,.012,.239,i+.5,.006,.374,gold);
      b.box(.08,.99,.073,i,.485,6.02,rand);
      if(i%4===0)l.box(1.12,.07,.07,i,1.081,6.018,gelb);
    }
    b.box(30,.118,.089,2,1.028,6.02,rand);
    b.box(18,6.8,5.86,1,-3.65,3.15,dunkel);
    // Kraftwerk am Fluss. Eigene Nacht-Silhouette, Kühltürme, Schaltfeld,
    // Leitungsmasten, Reflektionen im Wasser und befeuerte Schornsteine.
    b.box(710,1,285,0,-12.19,-30,0x071831);
    // Zusätzliche Lastplatte für Basalts Hände, direkt unter dem Träger.
    steg.box(1.58,.18,.88,-5,-1.62,-7.126,0x4c3a32);
    steg.box(1.62,.056,.893,-5,-1.71,-7.126,rost);
    const lichter=[];
    for(let i=-4;i<=4;i++){
      const x=17*i,y=6.4+Math.sin(5*i)*3.3,z=-30-Math.abs(i%2)*6;
      b.box(16.87,y+12,14,x,y/2-6,z,i%2?0x433745:0x3c465e);
      b.box(17,.75,14.6,x,y,z,rand);
      l.box(16.98,.105,.28,x,y-.38,z+7.13,gold);
      for(let a=-3;a<=3;a++){
        b.box(.37,y+11,.38,x+2.32*a,(y-12)/2,z+7,stahl);
        for(let j=0;j<4;j++)l.box(1.51,1.07,.14,x+2.32*a,y-2-2.36*j,z+7.03,(a+3*j+i)%4===0?0x473c35:j%2?0xff9654:0xffdb94);
        for(let j=0;j<5;j++)l.box(.095+.073*(a%2),.016,1.49,x+2.32*a+.39*Math.sin(28*j),-11.68,-20+4*j+.32*Math.sin(4*a),j%3===0?0xd1763a:0x3f5060);
      }
      if(i%2===0){
        kreis(b,1.25,28,x,8,z-1,0x8c7268);
        for(let j=0;j<3;j++)kreis(b,1.291,2,x,21-j*4,z-1,0x9e3d30);
        kreis(l,1.316,.177,x,22,z-1,0xff3820);
        lichter.push(licht(x,22.26,z-.21,0xff3112,2.6));
      }else{
        kreis(b,4.51,14,x,2,z,stahl);
        for(let d of [5,6.6,8.2])kreis(b,4.613,.43,x,d,z,alu);
        kreis(l,4.681,.147,x,8.68,z,mint);
      }
    }
    schild(1,4.11,-22.431,15.88,2.382,'#132134','⚡  EAST RIVER   /   KRAFTWERK','#ffda85');
    for(let x of [-55,-19,21,62]){
      for(let i=0;i<5;i++){
        const r=2.8-i*.44,y=i*4-6;
        for(let s of [-1,1]){
          b.beam([x+s*r,y,-15],[x+s*(r-.44),y+4,-15],.165,.201,stahl);
          b.beam([x+s*r,y,-15],[x-s*(r-.44),y+4,-15],.095,.125,stahl);
        }
        if(i>2)b.box(7,.26,.23,x,y+2,-15,alu);
      }
      if(x===62)continue;
      for(let s of [-1,1])for(let i=0;i<8;i++){
        const p=j=>[x+3*s+j*(x===-55?36:x===-19?40:41)/8,12-2.7*Math.sin(pi*j/8),-15];
        b.beam(p(i),p(i+1),.061,.061,dunk);
      }
    }
    for(let i=-16;i<=16;i++){
      const h=7.4+13.8*(1+Math.sin(34*i+1)),x=i*13.8;
      b.box(13.45,h+18,18,x,(h-18)/2,-78,0x192641);
      for(let j=0;j<6;j++)for(let m=0;m<6;m++)if((j*m+i)%4)
        l.box(.966,.63,.075,x-5.77+2.13*m,h-2-j*2.39,-68.956,(i+j+m)%3===0?0xffc777:0x7397b7);
    }
    // Entlang der Zufahrten stiften die Lichtbänder Geschwindigkeit.
    for(let i of [-1,1])for(let j of [-1,1]){
      const x=i*211,z=j*9-1.42;
      b.box(311,3,.77,x,-.56,z,rand);
      l.box(311,.08,.19,x,.87,z-.41*j,0x58a7cf);
      for(let k=-15;k<=15;k++){
        b.box(.64,9.3,.61,x+10*k,1.41,z,dunkel);
        l.box(.25,2.6,.19,x+10*k,2.1,z-.38*j,k%3?eis:orange);
      }
    }
    fertig(b);fertig(l,root,hell);
    const tor=[],griffe=[],gaeste=Array.from({length:11},(_,i)=>o.fahrgast?.(i));
    const zeiger=[], kopflicht=[], motoren=[];let warnDisplay;
    function zug(n){
      const g=gruppe(), m=new Batch(),e=new Batch(),gl=new Batch(),u=n!==0;
      const lack=u?0xf28321:0x007fae, band=u?0xffad39:0x37e9ff;
      g.name=u?'U2 West End':'U1 East End';
      m.box(11.42,.211,2.77,-5.7,-.105,0,stahl);
      m.box(11.44,.037,2.655,-5.7,.003,0,0x29354a);
      m.box(11.4,.155,2.791,-5.7,2.461,0,alu);
      m.box(10.98,.158,2.418,-5.8,2.585,0,stahl);
      m.box(9,.41,2.24,-5.47,-.367,0,dunk);
      for(let x of [-9,-5,-2.36]){
        m.box(1.69,.184,1.51,x,2.732,0,0x475465);
        for(let i=0;i<8;i++)m.box(.11,.035,1.33,x-.677+i*.18,2.838,0,rand);
      }
      for(let s of [-1,1]){
        const z=1.347*s;
        m.box(11.33,.364,.103,-5.7,.171,z,lack);
        m.box(11.33,.388,.092,-5.7,2.247,z,rand);
        e.box(11.33,.041,.092,-5.7,2.32,z+.019*s,band);
        m.box(9,.527,.12,-6.865,.528,z,alu);
        m.box(9,.093,.132,-6.865,.776,z,dunk);
        for(let x of [-11.31,-9.07,-6.88,-4.64,-2.41,-.681,-.068])m.box(.17,2.431,.138,x,1.19,z,dunk);
        gl.box(8.65,1.37,.024,-6.86,1.415,z,0xffffff);gl.box(.56,1.73,.021,-.327,1.199,z,0xffffff);
        e.box(10.86,.037,.14,-5.791,2.343,s*.788,0xffefcf);
        m.box(7.633,.04,.04,-6.89,2.061,.713*s,gelb);
        for(let j=0;j<4;j++){
          const x=-3.44-j*2.08;
          m.box(1.896,.168,.52,x,.418,1.012*s,u?0x92494a:0x368196);
          m.box(1.899,.63,.104,x,.777,1.236*s,0x28455d);
          m.box(.046,2.092,.046,x-.91,1.038,.713*s,gelb);
          m.box(.042,.59,.049,x,2.134,s*.713,gelb);
          for(let d of [-.57,.57]){
            m.box(.022,.249,.029,x+d,1.95,s*.713,rand);
            m.box(.204,.039,.037,x+d,1.823,s*.713,gelb);
          }
        }
        m.box(1.61,.39,.09,-1.521,.176,z,alu);
        const deur=gruppe(g),deurM=new Batch();
        deur.position.set(-1.521,0,1.415*s);
        deurM.box(1.574,.6,.046,0,.331,0,lack);
        for(let a of [-1,1])deurM.box(.072,2.154,.056,a*.753,1.114,0,alu);
        deurM.box(1.545,.102,.049,0,2.064,0,alu);
        deurM.box(.05,.485,.053,.619,1.14,.043*s,gelb);
        fertig(deurM,deur);const vitre=geo(box,glas,deur);vitre.position.y=1.282;vitre.scale.set(1.47,1.32,.031);
        if(!u&&s>0)tor.push(deur);
        for(let x of [-1.57,-2.92,-8.56,-9.95]){
          kreis(m,.332,.19,x,-.481,s*.76,dunk,0,pi/2);kreis(m,.197,.217,x,-.481,s*.76,stahl,0,pi/2);
        }
        m.beam([.012,.62,s*1.31],[-.201,2.45,s*1.28],.133,.118,rand);
        m.box(.34,.168,.468,-.097,.419,s*.938,rand);
        e.box(.102,.098,.387,.059,.42,s*.938,kalt);
        const f=licht(.143,.425,s*.944,kalt,1.04,g);kopflicht.push(f);
        m.box(.125,.084,.331,.019,.157,s*1.034,stahl);
        m.box(.158,2.36,.108,-2.36,1.18,s*1.08,dunk);
        m.box(.149,1.17,.64,-2.36,.584,s*.965,stahl);
      }
      m.box(.133,2.275,2.67,-11.411,1.155,0,dunkel);
      e.box(.093,.051,1.576,-11.334,1.847,0,band);
      m.box(.188,.742,2.568,-.06,.27,0,lack);m.box(.142,.228,2.684,.011,.036,0,rand);
      if(!u){m.box(.835,.137,2.493,.254,.039,0,stahl);e.box(.014,.019,2.41,.671,.061,0,band);}
      m.box(.082,.107,2.49,.018,.624,0,rand);
      e.box(.03,.047,1.279,.055,.487,0,band);
      m.box(.31,.366,2.636,-.148,2.198,0,lack);
      gl.box(.026,1.416,2.562,-.03,1.335,0,0xffffff);
      for(let s of [-1,1])m.beam([.015,.643,s*.91],[.015,.949,s*.25],.026,.03,rand);
      // Offener Führerstand mit Fahrhebel, beleuchteten Anzeigen und Sitz.
      m.box(.562,.721,2.533,-.377,.398,0,rand);
      m.box(.81,.125,2.569,-.5,.743,0,stahl);
      m.box(.219,.215,1.22,-.428,.898,0,dunk);
      m.box(.539,.119,.586,-1.571,.456,-.03,rand);m.box(.102,.798,.567,-1.833,.792,-.03,dunk);
      m.box(.28,.472,.326,-1.67,.222,-.03,stahl);
      for(let i=0;i<6;i++)e.box(.063,.021,.089,-.792,.813,.296+.102*i,i<2?rot:i<3?mint:gold);
      const hand=gruppe(g);hand.position.set(-1.024,.811,-.274);
      klotz(hand,0,.095,0,.038,.236,.043,rand);klotz(hand,0,.219,0,.094,.084,.219,orange);griffe.push(hand);
      schild(.017,2.211,0,2.25,.279,'#0c1822',u?'U2   WEST END':'U1   EAST END',u?'#ffca65':'#70ffff',pi/2,g);
      schild(-.551,.918,0,1.164,.164,'#071625',u?'U2    WEST END':'U1    EAST END','#ffca68',-pi/2,g);
      schild(-2.256,2.11,0,1.81,.242,'#0b1322',u?'U2   WEST END':'U1   EAST END',u?'#ffb566':'#70ffff',pi/2,g);
      schild(-11.33,1.54,0,2.12,.362,'#141e33',u?'U2    WEST END':'U1    EAST END','#ffcb6e',pi/2,g);
      if(!u){
        const Tafel=warnDisplay=gruppe(g);Tafel.position.set(-.428,1.161,.812);Tafel.rotation.y=-pi/2-.2;
        schild(0,0,0,.795,.381,'#07111d',' ','#e6f4ff',0,Tafel);
        schild(0,.098,.007,.76,.14,'#140c16','!  GEGENVERKEHR','#ff6640',0,Tafel);
        klotz(Tafel,0,-.074,.008,.715,.012,.007,alu);
        for(let i of [-1,1])zeiger.push(klotz(Tafel,.238*i,-.074,.016,.107,.041,.009,i<0?mint:orange));
      }
      const motor=gruppe(g);
      for(let d of [-1,1])klotz(motor,-5.7,2.59,d*1.214,10.753,.078,.054,band);
      for(let j=0;j<3;j++)klotz(motor,-1.035,.836,.328+.103*j,.057,.032,.069,mint);
      motoren.push(motor);
      fertig(m,g);fertig(e,g,hell);fertig(gl,g,glas);
      // Zweiter Wagen mit beleuchtetem Abteil und Faltenbalg.
      const heck=gruppe(), h=new Batch(),a=new Batch();
      h.box(11.3,.81,2.718,-5.68,.22,0,lack);h.box(11.3,.276,2.718,-5.68,2.36,0,alu);
      h.box(11.3,.44,2.04,-5.68,-.414,0,rand);h.box(.56,2.21,2.05,.049,1.14,0,rand);
      h.box(11.3,1.64,.21,-5.68,1.4,0,dunkel);
      for(let s of [-1,1]){
        for(let j=0;j<7;j++){
          h.box(.328,1.65,.134,-.18-j*1.825,1.426,1.282*s,rand);
          if(j<6)a.box(1.56,1.056,.089,-1-j*1.825,1.428,1.235*s,0x658697);
        }
        a.box(11.12,.061,.092,-5.68,2.195,1.341*s,band);
      }
      fertig(h,heck);fertig(a,heck,hell);return [g,heck];
    }
    const blauZug=zug(0), gelbZug=zug(1);
    // Die Fahrerin trägt die Dienstmütze auch beim Aussteigen.
    const kappe=gruppe(),stoff=new Batch();kreis(stoff,.123,.064,0,.01,0,0x132339);
    kreis(stoff,.119,.012,0,-.01,0,0xd78f32);stoff.box(.187,.018,.112,0,-.027,.092,rand);
    stoff.box(.038,.037,.014,0,.016,.122,0xffcd6a);kreis(stoff,.134,.022,0,.046,0,0x293f69);fertig(stoff,kappe);
    const gaesteDaten=[
      [-3.24,.948,-Math.PI,.97,true],[-4.92,-.968,0,1.02,true],[-5.32,.23,1.88,.97,false],
      [-7.36,.998,-Math.PI,.94,true],[-8.23,-.33,1.22,1.019,false]
    ];
    function menschen(t,r,B){
      for(let i=0;i<gaeste.length;i++){
        const v=gaeste[i];if(!v)continue;
        const u=i>=5,q=u?B:{x:r.a,z:-1.42,w:0};
        v.root.visible=root.visible&&(u?(t>9.9&&t<12.36||t>=20.48&&t<54):(t<12.36||t>=22.44&&t<63.6));
        if(!v.root.visible)continue;
        const [x,z,yaw,g,sitzt]=i===10?[-1.52,-.03,Math.PI/2,1,true]:gaesteDaten[(i+(u?2:0))%5];
        const or=V(q.x+x*Math.cos(q.w)+z*Math.sin(q.w),Y+.024,q.z+z*Math.cos(q.w)-x*Math.sin(q.w));
        const reaktion=ease(4+i*.15,8.3,t)*(1-ease(52.35,55.46,t)),woge=.06*Math.sin(4*t+i)+.18*Math.sin(t*.8+i)*reaktion;
        const k=[-.12+Math.sin(2*t+i)*.09,.28*Math.cos(t+i*.4)+.44*Math.sin(i)*reaktion];
        v.marionette({b:0,h:[0,0,sitzt?.583:.922,sitzt?.09:.015,.093*Math.sin(i),woge*.34],
          s:[.096+reaktion*.105,.21*Math.sin(i+3),woge*.44],k,kopf:k,
          hl:i===10?[.493,.27,1.02]:sitzt?[.389,.189,.638+.55*reaktion*(i%2)]:[.27,.28,z>0?1.13:1.75],
          hr:i===10?[.42,-.19,.95]:[.368,-.203,sitzt?.634+.287*reaktion:1.168+.23*reaktion],
          fl:[sitzt?.424:.13,.154,.104,0],fr:[sitzt?.452:-.206,-.162,.109,.09]},or,q.w+yaw,g);
        if(!sitzt){
          const px=z>0?-4.95:-8.17,pz=z>0?.713:-.713;
          const ziel=V(q.x+px*Math.cos(q.w)+pz*Math.sin(q.w),Y+1.795,q.z+pz*Math.cos(q.w)-px*Math.sin(q.w));
          v.handAn?.(z>0?'R':'L',ziel,1,.12);
          v.handForm?.(z>0?'R':'L','halten');
        }
      }
    }
    // Wiederverwendete Geometrie für Zugseile, Verästelungen, Lichtbögen
    // und Bremsfunken. Keine neue Geometrie während einer Einstellung.
    function pool(n,farbe,alpha=1){
      const o=new T.InstancedMesh(box,uni(farbe,alpha),n), m=new T.Object3D(), achse=V(0,1,0),d=V();
      o.count=0;o.frustumCulled=false;root.add(o);
      return {o,start(){o.count=0},strich(a,b,r){
        if(o.count>=n)return; d.subVectors(b,a);if(d.lengthSq()<1e-8)return;
        m.position.lerpVectors(a,b,.5);m.scale.set(r,d.length(),r);
        m.quaternion.setFromUnitVectors(achse,d.normalize());m.updateMatrix();o.setMatrixAt(o.count++,m.matrix);
      },ende(){o.visible=o.count>0;o.instanceMatrix.needsUpdate=true}};
    }
    const seil=pool(168,0xeaffff), blauLicht=pool(135,0x537dff,.39),blitz=pool(141,0xc0fbff),partikel=pool(109,0xffbb60);
    const ladungen=Array.from({length:6},()=>licht(0,0,0,0x81edff,1.58));
    const stromLicht=licht(0,0,0,0x71a1ff,3.8),wucht=licht(0,0,0,0xff9947,1);
    const jet=Array.from({length:2},()=>[geo(new T.ConeGeometry(1,1,12),uni(0x279eff,.49)),
      geo(new T.ConeGeometry(1,1,12),uni(0xfff3db)),licht(0,0,0,0x57b8ff,1.08)]);
    const pfeil=gruppe(), p=new Batch();
    p.box(.823,.026,.026,0,0,0,0xd7ff85);p.box(.357,.064,.043,-.195,0,0,0x87ce35);
    p.box(.136,.071,.071,.358,0,0,kalt);fertig(p,pfeil,hell);
    const matte=gruppe(), anker=[];
    for(const x of [-111,-104,-97]){
      for(let s of [-1,1]){
        const z=-1.42+s*5.08;
        bogenmast(x,z);
        anker.push(V(x,2.4+.68*Math.sin(x),z));
      }
    }
    function bogenmast(x,z){
      const q=new Batch();q.box(.32,8,.35,x,.11,z,stahl);
      q.box(.48,.47,.49,x,2.4+.68*Math.sin(x),z,gold);
      q.beam([x,-1.23,-1.42],[x,.076,z],.19,.25,rand);fertig(q,matte);
    }
    function gewebe(v,r,t){
      if(!v||t<24.18||t>53.13)return;
      const flug=[24.18,24.63,25.49,25.92,26.73,27.1], finger=[];
      for(let i=0;i<2;i++){
        v.handForm?.(i?'R':'L',t<27.32?'locker':'faust');
        const q=punkt(v,i?'righthand':'lefthand');
        finger.push(q);
      }
      for(let j=0;j<6;j++){
        const s=j%2?-1:1, h=finger[j%2], u=ease(flug[j],flug[j]+.293,t);if(u<=0)continue;
        const ziel=anker[j], f=h.clone().lerp(ziel,u*(1-ease(52.95,53.13,t)));
        // Enges Aufspreizen direkt an den Handflächen. Die Fäden laufen
        // außerhalb des Lichtraums, damit sie den Wagen nicht schneiden.
        const knick=V(r.a+.18,1.165+j*.114,-1.42+1.79*s).lerp(h,1-u);
        seil.strich(h,knick,.017);seil.strich(knick,f,.027);
        for(let i=0;i<5;i++){
          const w=i*2*pi/5, punkt=f.clone().add(V(.08*Math.sin(w),.65*Math.cos(w)*u,.34*Math.sin(w)*u));
          seil.strich(f.clone().lerp(knick,.16),punkt,.014);
        }
        if(j>=2&&u>.92)for(let k=1;k<=5;k++){
          const a=knick.clone().lerp(f,k/6),d=knick.clone().lerp(anker[j-2],k/6);
          seil.strich(a,d,.018);
        }
      }
    }
    function bogen(a,b,t){
      let vor=a;
      for(let k=1;k<=23;k++){
        const j=k/23, e=Math.sin(j*pi), f=t*52+k*437;
        const q=a.clone().lerp(b,j).add(V(Math.cos(f)*.51*e,Math.sin(f*1.7)*1.13*e,Math.sin(3.13*f)*.945*e));
        blitz.strich(vor,q,.091);blauLicht.strich(vor,q,.24);
        if(k%3===0)blitz.strich(vor,vor.clone().add(V(Math.cos(f)*1.92,-1.28,1.12)),.03);
        vor=q;
      }
    }
    function sprueht(a,t,k,richtung=1,n=19){
      if(k<.01)return;
      for(let i=0;i<n;i++){
        const u=(t*2.906+i*.483)%1,f=53.4*i;
        const q=a.clone().add(V(richtung*u*(.5+1.36*Math.abs(Math.cos(f))),u*(1.85+1.47*Math.sin(f))-2.27*u*u,.88*u*Math.cos(f*2)));
        partikel.strich(q,q.clone().add(V(richtung*.164,.08-.221*u,.069*Math.cos(f))),k*(.027-.019*u));
      }
    }
    function antrieb(v,t,r){
      for(const [i,[a,b,c]] of jet.entries()){
        a.visible=b.visible=c.visible=!!v&&t>=20.48&&t<=54.08;
        if(!a.visible)continue;
        const fus=punkt(v,i?'rightfoot':'leftfoot'),w=v.root.rotation.y;
        const druck=V(-Math.sin(w),-.36,-Math.cos(w)).normalize();
        c.position.copy(fus).addScaledVector(druck,.142);
        for(const [p,f] of [[a,1],[b,.57]]){
          const d=(1.03+.16*Math.sin(50*t+i))*f;
          p.scale.set(.133*f,d,.133*f);
          p.quaternion.setFromUnitVectors(V(0,1,0),druck);
          p.position.copy(fus).addScaledVector(druck,.07+d*.5);
        }
      }
    }
    let p0=null;
    function effekt(A,r){
      const t=A.t,v=A.figs;
      for(const p of [seil,blauLicht,blitz,partikel])p.start();
      gewebe(v.salto,r,t);antrieb(v.kobalt,t,r);
      if(t>=20.96&&t<53.47){
        for(let s of [-1,1]){
          sprueht(V(r.a-.19,-.379,-1.42+1.367*s),t,t>23.34?.94:0,-1);
          sprueht(V(r.b+.21,-.287,r.z+1.37*s),t,.84);
        }
      }
      stromLicht.visible=!!(v.orkan&&t>=33.35&&t<=38.88);
      for(const m of ladungen)m.visible=false;
      if(stromLicht.visible){
        const rechts=punkt(v.orkan,'righthand'),links=punkt(v.orkan,'lefthand');
        stromLicht.position.copy(rechts);stromLicht.scale.setScalar((.885+1.019*Math.abs(Math.sin(19*t)))*(1-ease(38.26,38.85,t)));
        const a=V(r.a-.91,2.82,-1.42),z=V(r.b+.91,2.82,r.z);
        if(t<38.27){
          bogen(a,rechts,t);bogen(z,links,t+.314);
          // Ladungsimpulse ziehen von den Motoren in Orkans Hände.
          for(let i=0;i<6;i++){
            const u=(t*1.17+i/6)%1, q=ladungen[i];
            q.visible=true;q.position.lerpVectors(i%2?a:z,i%2?rechts:links,u);
            q.scale.setScalar(.87+1.58*Math.sin(Math.PI*u));
          }
          bogen(rechts,links,t+.597);
        }
        if(t>37.78&&t<38.47)bogen(rechts,V(2.48,0,2.94),t);
      }
      if(t>41.44&&t<47.06)for(let x of [-10.91,.86])sprueht(V(x,r.hub-1.11,-6.83),t,.87,Math.sign(x));
      pfeil.visible=t>=47.36&&t<48.43;
      if(t<47.36&&t>=39.29&&v.sehne?.root.visible)p0=punkt(v.sehne,'lefthand');
      if(pfeil.visible){
        const a=p0||V(3.65,1.37,3.68),end=V(11.62,.766,1.369),u=clamp((t-47.36)/.5);
        const dir=end.clone().sub(a).normalize();
        pfeil.position.lerpVectors(a,end,u);pfeil.position.y+=.16*Math.sin(u*pi);
        pfeil.quaternion.setFromUnitVectors(V(1,0,0),dir);
        pfeil.position.z-=.36*r.weiche;pfeil.position.y-=.151*r.weiche;
        if(u>.3&&u<1)seil.strich(pfeil.position,pfeil.position.clone().addScaledVector(dir,-2.62),.031);
      }
      wucht.visible=t>=47.86&&t<48.33;
      if(wucht.visible){
        wucht.position.set(11.92,.74,1.38);wucht.scale.setScalar(1.6*(1-r.weiche));
        sprueht(wucht.position,t,.61,1,27);
      }
      for(const p of [seil,blauLicht,blitz,partikel])p.ende();
    }
    let eingerichtet=false;
    const setze=(g,{x,z,w})=>{g.position.set(x,0,z);g.rotation.y=w;};
    return {
      root,tor,phone,bruecke,gaeste,blauZug,gelbZug,pfeil,signal,
      bild(A,zeigt){
        const {t,figs:v}=A;
        root.visible=!!A.Z.bahn;phone.visible=false;
        if(t<14.98){const aufDach=!A.Z.bahn, person=aufDach?v.salto:v.mira;
          if(person&&zeigt.has(person))anruf(person,aufDach?ease(2.67,3.18,t)*(1-ease(14.55,14.977,t)):ease(.29,1.2,t)*(1-ease(12.48,13.07,t)));
        }
        if(!root.visible){for(const v of gaeste)if(v)v.root.visible=false;return}
        if(!eingerichtet){strecke(A.B.abzweig);eingerichtet=true}
        const r=A.B.route(t), B=A.B.wagen(r,1);
        menschen(t,r,B);
        setze(blauZug[0],A.B.wagen(r,0));blauZug[1].position.set(r.a-11.6,0,-1.42);
        setze(gelbZug[0],B);setze(gelbZug[1],A.B.wagen(r,2));
        for(const m of tor)m.position.x=-1.52-1.566*r.tuer;
        for(const m of griffe)m.rotation.z=.92*ease(28.18,29.24,t);
        for(let i=0;i<2;i++)zeiger[i].position.x=(i?1:-1)*(.271-.153*ease(4.6,12.41,t));
        for(const m of lichter)m.material.opacity=.55+.44*Math.sin(5.96*t);
        for(const m of kopflicht)m.scale.setScalar(.433+.85*r.strom);
        warnDisplay.visible=t<51.52;
        for(const m of motoren)m.visible=r.strom>.07&&(r.strom>.9||Math.sin(54*t)>-.3);
        bruecke.position.y=r.hub;stein.position.y=r.hub-3.13-.49*ease(43.86,46.97,t);
        hebel.rotation.x=-1.13*r.weiche;
        ziel.material.color.setHex(r.weiche>.88?0x26ff94:0xff361b);signal.material.color.copy(ziel.material.color);
        for(let i=0;i<2;i++){
          const z=-1.42+(i?1:-1)*.73;
          stange(zunge[i],V(15.5,-.767,z),V(10,-.767,z-.98*r.weiche),.101);
        }
        kappe.visible=!!v.mira&&zeigt.has(v.mira);
        if(kappe.visible){
          const q=v.mira;const yaw=q.root.rotation.y;
          kappe.position.copy(punkt(q,'head')).add(V(.014*Math.sin(yaw),.145,.014*Math.cos(yaw)));
          kappe.rotation.set(0,yaw,0);
          q.handForm?.('L','halten');if(!phone.visible)q.handForm?.('R','locker');
          if(t<52.6){
            const w=griffe[0].rotation.z;
            q.handAn?.('L',V(r.a-1.024-.206*Math.sin(w),Y+.82+.206*Math.cos(w),-1.694),1,.25);
          }
        }
        if(t>=54.41&&t<59.38&&v.salto)for(const s of ['L','R'])v.salto.handForm?.(s,'locker',null,null,.98);
        let j=0;
        for(const m of schatten)m.visible=false;
        for(const f of zeigt){
          if(!f.root.visible || j>=schatten.length||f===v.basalt||f===v.kobalt)continue;
          const m=schatten[j++], q=punkt(f,'hips');m.visible=true;
          m.position.set(q.x,f===v.salto&&t<53.37?.113:.029,q.z);m.scale.set(1.05,.68,1);
        }
      },
      nachPose(A){
        if(!root.visible)return;
        const t=A.t,r=A.B.route(t), {basalt,kobalt}=A.figs;
        if(kobalt&&t>20.86&&t<54.12&&kobalt.root.visible){
          const w=kobalt.root.rotation.y,avant=V(Math.sin(w),0,Math.cos(w));
          for(const [s,i] of [['L',1],['R',-1]]){
            const but=V(r.b,Y+1.24,r.z).addScaledVector(avant,-.068).addScaledVector(V(Math.cos(w),0,-Math.sin(w)),.325*i);
            kobalt.handAn?.(s,but,ease(20.86,21,t),.22);kobalt.handForm?.(s,'stuetzen',avant,V(0,1,0));
          }
          kobalt.root.updateMatrixWorld(true);
        }
        if(basalt&&basalt.root.visible&&t>43.4&&t<54){
          for(const [s,i] of [['L',1],['R',-1]]){
            basalt.handAn?.(s,V(-5+i*.346,Y+r.hub-1.717,-7.064),ease(43.4,43.9,t),.219);
            basalt.handForm?.(s,'stuetzen',V(0,1,0),V(0,0,-1));
          }
          basalt.root.updateMatrixWorld(true);
        }
        effekt(A,r);
      },
      weg(){
        for(const v of gaeste)if(v)v.root.visible=false;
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
