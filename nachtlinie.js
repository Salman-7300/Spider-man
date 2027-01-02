/* Das Set der Nachtlinie gehört nur dem Vorspann. Alle Bewegungen werden aus
   der Filmzeit berechnet. Kein Spielzug, Fahrplan oder Gegner wird versetzt. */
(function(){
  'use strict';
  window.CITY_NACHTLINIE=function(T,o,Y){
    const V=(...a)=>new T.Vector3(...a), pi=Math.PI;
    const clamp=n=>Math.max(0,Math.min(1,n)), ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
    // Lautstärke der Vokale aus Miras drei Aufnahmen in bahn164.bin.
    // 25 Werte je Sekunde, Band 160–2700 Hz, zwischen den Werten überblenden.
    const stimmen=[[5.16,"001efef5ad1daedd698bbcb87114443200000000035659b509ffcbc842fe23cfd143befffdbff357a20000"],[8.95,"0005bc5ccfd4cf83ea9dfedf8403cfee98e7000000000009c36bccd969fffffefc522210000"],[56.81,"013dfe73200001223beefc537ffeffc4100000018d435ae5ff6323becaa6300"]].map(([ab,spur])=>[ab,Array.from(spur,c=>parseInt(c,16)/15)]);
    // Rhubarb 1.14 · phonetic. Mouth shapes are authored in clip time.
    const phon=[[5.16,3.41,[[0.0,"X"],[0.08,"B"],[0.31,"A"],[0.39,"C"],[0.52,"B"],[0.66,"C"],[0.87,"B"],[0.94,"C"],[1.08,"B"],[1.29,"X"],[1.63,"B"],[1.78,"A"],[1.86,"B"],[2.37,"G"],[2.51,"F"],[2.58,"B"],[2.65,"G"],[2.72,"B"],[3.0,"F"],[3.21,"B"],[3.28,"X"]]],[8.95,2.979,[[0.0,"X"],[0.09,"B"],[0.66,"C"],[0.87,"B"],[0.94,"A"],[1.02,"B"],[1.45,"X"],[1.86,"B"],[1.93,"F"],[1.99,"A"],[2.07,"E"],[2.13,"F"],[2.39,"C"],[2.46,"B"],[2.53,"F"],[2.67,"B"],[2.74,"A"],[2.86,"X"]]],[56.81,2.509,[[0.0,"X"],[0.04,"G"],[0.11,"C"],[0.17,"B"],[0.38,"X"],[0.51,"B"],[0.59,"A"],[0.69,"B"],[0.93,"D"],[1.13,"C"],[1.21,"G"],[1.28,"B"],[1.35,"X"],[1.57,"B"],[1.82,"C"],[1.89,"B"],[2.45,"X"]]]];
    // Opening, rounding, width, lower-lip tension.
    const shapes={X:[0,0,0,0],A:[0,0,-.17,-.41],B:[.17,0,.54,0],C:[.57,.04,.57,0],D:[.96,.07,.28,0],
      E:[.6,.62,-.42,0],F:[.33,1,-.82,0],G:[.08,0,.42,.93],H:[.43,.04,.21,.12]};
    function lips(q,t,amp){
      const shape=q.formMund;if(!shape)return amp;
      shape.set(0,0,0);
      for(const [start,len,keys] of phon){
        const x=t-start+.026;if(x<0||x>=len)continue;
        let a=0;
        while(a+1<keys.length&&x>=keys[a+1][0])a++;
        const left=keys[a][0],right=keys[a+1]?.[0]??len;
        const towards=x>(left+right)*.5?1:-1;
        const b=keys[a+towards],cur=shapes[keys[a][1]],next=b?shapes[b[1]]:cur;
        const span=Math.min(.052,(right-left)*.49);
        const u=.5*(1-ease(0,span,towards>0?right-x:x-left));
        const val=i=>cur[i]*(1-u)+next[i]*u;
        const weight=ease(0,.14,amp);
        shape.set(val(1)*weight,val(2)*weight,val(3)*Math.max(.4,weight));
        return val(0)*(.28+.79*amp)*(.5+.5*weight);
      }
      return amp;
    }
    function miene(q,t){
      if(!q.filmMiene)return;
      let mund=0;
      for(const [ab,spur] of stimmen){
        const x=(t-ab+.024)*25, i=Math.floor(x);
        if(i>=0&&i<spur.length)mund=spur[i]+((spur[i+1]||0)-spur[i])*(x-i);
      }
      const hoch=ease(4.93,5.75,t)*(1-ease(10.49,12,t))+.68*ease(25,27,t)*(1-ease(31,32,t));
      const frei=ease(56.7,57.56,t)*(1-ease(59.04,59.64,t));
      const blick=ease(6.23,6.52,t)-ease(7.21,7.53,t)-ease(56.6,57.02,t)+ease(57.28,57.6,t);
      const lid=x=>ease(x-.064,x,t)*(1-ease(x+.022,x+.117,t));
      const blinzeln=lid(6.158)+lid(8.832)+lid(29.419)+lid(57.92)+ease(59.364,59.56,t);
      const alarm=ease(5.77,6.12,t)*(1-ease(6.26,6.76,t));
      const bremse=ease(28.6,29.24,t)*(1-ease(29.48,30.23,t));
      // Augen gehen dem Kopf voraus, beim Bremsen spannen sich die Wangen an.
      const pult=ease(6.11,6.27,t)-ease(6.85,7.15,t)+ease(27.42,27.7,t)-ease(28.3,28.46,t);
      const ruck=Math.max(0,t-28.7);
      const schnell=ease(5.46,5.55,t)-ease(5.91,6.03,t);
      const schreck=ease(5.78,5.95,t)-ease(6.11,6.58,t);
      const suchen=ease(6.31,6.42,t)-ease(6.61,6.79,t);
      q.regie199?.set(.6*alarm-.93*pult-.32*frei+.34*schreck,Math.min(1,bremse+.38*hoch+.18*frei),
        Math.sin(14*ruck)*Math.exp(-2.2*ruck)+.12*Math.sin(2.9*t));
      q.filmMiene.set(Math.min(1,lips(q,t,mund)+.095*alarm+.12*bremse),.84*hoch-.9*frei+.34*alarm-.56*bremse+.23*schreck-.21*schnell,
        Math.min(1,blick+.42*bremse-.23*alarm-.51*schnell+.24*suchen),Math.min(1,blinzeln+.27*bremse+.045*frei));
    }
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
    phoneParts.box(.088,.171,.011,0,0,-.006,0x294457);
    phoneParts.box(.066,.024,.009,0,.064,-.012,0x132334);
    for(let i of [-.022,.001,.024])phoneParts.box(.016,.016,.009,i,.063,-.017,0x548695);
    phoneParts.box(.083,.159,.004,0,.001,.012,0x16416a);
    phoneParts.box(.041,.009,.006,0,-.036,.013,0x91ffd5);
    for (const x of [-.038,.038])phoneParts.box(.003,.166,.003,x,0,-.013,0x6091a9);
    phoneParts.box(.015,.004,.002,0,.003,-.014,0x7bbec9);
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
      phone.position.y+=.075;phone.scale.setScalar(.86);phone.rotation.set(0,y+pi/2,-.12);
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
    for(let j=0;j<7;j++){
      const a=j*.897;let p=[-5,-.006,-6.967];
      for(let i=1;i<=5;i++){
        const b=a+.091*Math.sin(i*12.3+j*4.2), q=[-5+.149*i*Math.cos(b),-.006,-6.967+.149*i*Math.sin(b)];
        lava.beam(p,q,.017-i*.002,.011,0xff9d36);p=q;
      }
    }
    fertig(rock,stein);fertig(lava,stein,hell);
    // Seitliche Stützen schließen die Lücke zur Unterseite der Brücke.
    const stuetzen=gruppe(), saeulen=new Batch(), glimmen=new Batch();
    for(const i of [-1,1]){
      const x=-5+1.236*i;
      saeulen.beam([x+.43*i,-9,-7.601],[x,-.15,-7.38],.952,.964,0x684338);
      saeulen.box(1.02,.261,1.24,x,-.13,-7.38,0x895032);
      saeulen.box(.857,.521,1.063,x-i*.144,-.536,-7.34,0x4a3839,.124*i);
      glimmen.beam([x+.241*i,-3.7,-6.925],[x-.268*i,-.78,-6.783],.043,.051,0xff6821);
      glimmen.box(.809,.042,.034,x-.089*i,-.269,-6.795,0xffb746);
    }
    fertig(saeulen,stuetzen);fertig(glimmen,stuetzen,hell);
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
    steg.box(1.62,.056,.893,-5,-1.71,-7.126,0x243b52);
    // Auflager aus Stahl mit Versteifungsrippen und zwei genieteten Griffflächen.
    for(const i of [-1,1]){
      const x=-5+i*.296;
      steg.box(.319,.012,.51,x,-1.74,-7.127,0x273b48);
      for(const z of [-7.36,-6.91])for(const a of [-1,1])
        steg.box(.036,.024,.036,x+a*.135,-1.746,z,0x627588);
      steg.box(.074,.05,.79,-5+.685*i,-1.741,-7.127,0x1e2c36);
      for(let j=0;j<4;j++)warn.box(.092,.012,.036,-5+i*(.118+.183*j),-1.719,-6.675,0xe6a24f);
    }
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
      if(!u){
        for(const s of [-1,1]) {
          m.box(.103,.77,.128,.004,1.42,1.362*s,stahl);
          for(let j=0;j<3;j++)m.box(.112,.039,.151,.011,1.178+.083*(2*j+(s<0?1:0)),1.367*s,alu);
        }
        m.box(1.043,.137,2.493,.357,.039,0,stahl);e.box(.014,.019,2.41,.884,.061,0,band);
        for(let j=0;j<12;j++)m.box(.027,.008,2.42,.18+j*.057,.109,0,rand);
      }else{
        // Laibung vor der Scheibe statt Handballen im Glas.
        m.box(.079,.141,2.581,.039,1.224,0,stahl);
        for(let s of [-1,1]){
          m.box(.108,.241,.205,.065,1.225,s*.283,rand);
          e.box(.026,.026,.148,.111,1.121,s*.283,band);
        }
      }
      m.box(.082,.107,2.49,.018,.624,0,rand);
      e.box(.03,.047,1.279,.055,.487,0,band);
      // Stoßfänger, Wartungsfugen, Lampenfassungen und Frontgitter
      for(const s of [-1,1]){
        for(let i=0;i<5;i++){
          m.box(.028,.017,.336,.076,.24+i*.028,s*.928,rand);
          m.box(.044,.018,.046,.026,.577,s*(.092+.125*i),alu);
          m.box(11.25,.014,.014,-5.7,.067+i*.046,s*1.404,stahl);
        }
        m.beam([.052,.73,s*1.283],[-.12,2.014,s*1.264],.049,.021,alu);
        m.box(.108,.17,.424,.04,.418,s*.94,dunk);
        m.box(.101,.032,.47,.051,.514,s*.94,alu);
        m.box(.147,.14,.483,.064,-.15,s*.99,rand);
        e.box(.082,.043,.202,.095,.559,s*1.026,gelb);
        for(let i=0;i<7;i++)m.box(.044,.011,.451,.05,.19+.034*i,s*.328,rand);
      }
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
      // Die Griffachse bleibt bei 21,9 cm, damit die Finger beim Ziehen mitlaufen.
      const bremsgriff=new Batch(), sockel=new Batch();
      bremsgriff.box(.032,.198,.03,0,.102,0,stahl);
      bremsgriff.box(.017,.164,.035,.01,.095,0,alu);
      for(let j=0;j<5;j++)bremsgriff.box(.046,.008,.049,0,.042+.015*j,0,rand);
      const walze=(radius,laenge,ort,ton)=>{
        const form=new T.CylinderGeometry(radius,radius,laenge,16);
        const m=geo(form,new T.MeshStandardMaterial({color:ton,metalness:.27,roughness:.43}),hand);
        m.rotation.x=pi*.5;m.position.set(0,.219,ort);
      };
      // Schmaler Griff unter den gebeugten Fingern, dickere Enden für Halt.
      walze(.0095,.18,0,rand);
      for(const s of [-1,1])walze(.0145,.037,s*.071,rand);
      for(const s of [-1,1]){
        walze(.021,.017,s*.09,orange);
        walze(.013,.005,s*.101,alu);
        sockel.box(.26,.021,.022,-1.072,.812,-.274+.066*s,stahl);
        for(let i=0;i<6;i++)sockel.box(.008,.003,.018,-1.174+.042*i,.824,-.274+.067*s,i<2?orange:eis);
      }
      sockel.box(.263,.036,.115,-1.072,.785,-.274,dunk);
      fertig(sockel,g);fertig(bremsgriff,hand);griffe.push(hand);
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
    const kopfBindung=new T.Quaternion(-.14184,.00332,.02318,.98961).normalize();
    const kappe=gruppe(),stoff=new Batch();
    // Tapered navy cap, brass piping and transit insignia in one mesh.
    function hut(oben,unten,h,y,farbe,sx=1,sz=1,z=0,tilt=0) {
      const g=new T.CylinderGeometry(oben,unten,h,36,1).toNonIndexed();
      const M=new T.Matrix4().compose(V(0,y,z),new T.Quaternion().setFromAxisAngle(V(1,0,0),tilt),V(sx,1,sz));
      stoff.geometry(g,farbe,M);g.dispose();
    }
    hut(.116,.115,.033,-.006,0x0b1626,.94,1.02);
    hut(.119,.116,.005,.006,0xd59f47,.94,1.025);
    hut(.131,.117,.037,.026,0x142440,.94,1.04,0,-.045);
    hut(.122,.131,.013,.049,0x1e3854,.94,1.04,0,-.042);
    hut(.099,.122,.009,.057,0x213c58,.94,1.04,0,-.042);
    hut(.089,.09,.008,-.018,0x0c1520,1.05,.651,.091,.055);
    hut(.019,.019,.006,.02,0xffc15b,1,1,.133,pi/2);
    hut(.015,.015,.006,.02,0x103953,1,1,.135,pi/2);
    for(const s of [-1,1]) {
      stoff.box(.004,.015,.004,.006*s,.021,.14,0xffcc66);
      stoff.beam([.012*s,.021,.132],[.048*s,.028,.118],.004,.003,0xe9a64a);
      stoff.beam([.013*s,.014,.132],[.037*s,.018,.121],.003,.003,0xce9648);
    }
    stoff.box(.011,.004,.004,0,.014,.14,0xffcc66);
    fertig(stoff,kappe);
    // Je einer der gelben Griffe bei -3.44, -5.52, -7.60 und -9.68 m,
    // jeweils um 57 cm versetzt. Haltepunkte sind im Wagen befestigt.
    const gaesteDaten=[
      [-3.24,.948,-Math.PI,.97,true],[-4.92,-.968,0,1.02,true],[-5.252,.376,1.88,.97,false],
      [-7.36,.998,-Math.PI,.94,true],[-8.336,-.355,1.22,1.019,false]
    ];
    function menschen(t,r,B){
      for(let i=0;i<gaeste.length;i++){
        const v=gaeste[i];if(!v)continue;
        const u=i>=5,q=u?B:{x:r.a,z:-1.42,w:0};
        v.root.visible=root.visible&&(u?(t>9.9&&t<12.36||t>=20.48&&t<54):(t<12.36||t>=22.44&&t<63.6));
        if(!v.root.visible)continue;
        const [x,z,yaw,g,sitzt]=i===10?[-1.52,-.03,Math.PI/2,1,true]:gaesteDaten[(i+(u?2:0))%5];
        const ort=(a,b,c)=>V(q.x+a*Math.cos(q.w)+c*Math.sin(q.w),Y+b,q.z+c*Math.cos(q.w)-a*Math.sin(q.w));
        const or=ort(x,.024,z),s=z>0?1:-1;
        const zeit=t-.046*((3*i+2)%5);
        const impuls=(a,d)=>ease(a,a+.192,zeit)*(1-ease(a+.192,a+d,zeit));
        const reaktion=ease(4+i*.15,8.3,t)*(1-ease(52.35,55.46,t));
        const ruck=impuls(u?10.83:6.14,1)+impuls(u?20.96:23.36,1.2)+impuls(u?30.39:29.24,1.37)
          -.32*impuls(30.98,.72)+impuls(38.33,.81)+impuls(u?50.67:53.16,1.12);
        const woge=.044*Math.sin(4*t+i)+.074*Math.sin(t*.8+i)*reaktion;
        const k=[-.12+Math.sin(2*t+i)*.09+.22*ruck,.28*Math.cos(t+i*.4)+.44*Math.sin(i)*reaktion-.19*ruck];
        const stop=sitzt?.12:.17,links=z>0?'L':'R';
        const schutz=.38*reaktion+.48*ruck;
        const p={b:0,h:[sitzt?0:.056*ruck,sitzt?.029*s*ruck:woge*.74,sitzt?.583:.889-.095*ruck,
          sitzt?.08+.27*ruck:.017+.18*ruck,.085*Math.sin(i),woge*.38+s*stop*ruck],
          s:[.053+reaktion*.081+.18*ruck,.175*Math.sin(i+3),woge*.44],k,kopf:k,
          hl:i===10?[.493,.27,1.02]:[.389,.189,.638+(i%2?.83:.25)*schutz],
          hr:i===10?[.42,-.19,.95]:[.368,-.203,.634+(i%2?.31:.74)*schutz],
          fl:[sitzt?.424:.185,.154,.104,0],fr:[sitzt?.452:-.206,-.162,.109,.09]};
        if(!sitzt){
          const offen=links==='L'?'hl':'hr';
          p[offen]=[.288+.131*ruck,s*(.314+.087*ruck),1.054+.312*schutz+.124*Math.sin(4*t+i)];
          p[links==='L'?'hr':'hl']=[.23,-s*.372,1.793];
        }
        v.marionette(p,or,q.w+yaw,g);
        if(!sitzt){
          const px=s>0?-4.95:-8.17;
          const ziel=ort(px-.028,1.765,s*.685);
          const seite=s>0?'R':'L';
          v.handAn?.(seite,ziel,1,.143);
          v.handForm?.(seite,'halten',V(0,1,0),V(Math.sin(q.w+yaw),0,Math.cos(q.w+yaw)));
          v.handForm?.(links,'offen');
        }else{
          v.handForm?.('L','locker');v.handForm?.('R',ruck>.48?'offen':'locker');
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
    const seil=pool(438,0xd4f7ff), blauLicht=pool(135,0x537dff,.39),blitz=pool(141,0xc0fbff),partikel=pool(146,0xffbb60);
    const ladungen=Array.from({length:6},()=>licht(0,0,0,0x81edff,1.58));
    const stromLicht=licht(0,0,0,0x71a1ff,3.8),wucht=licht(0,0,0,0xff9947,1);
    const jet=Array.from({length:2},()=>[geo(new T.ConeGeometry(1,1,12),uni(0x279eff,.49)),
      geo(new T.ConeGeometry(1,1,12),uni(0xfff3db)),licht(0,0,0,0x57b8ff,1.08)]);
    const pfeil=gruppe(), p=new Batch();
    p.box(.823,.026,.026,0,0,0,0xd7ff85);p.box(.357,.064,.043,-.195,0,0,0x87ce35);
    p.box(.136,.071,.071,.358,0,0,kalt);
    for(const i of [-1,1]){
      p.beam([-.43,0,.09*i],[-.18,0,.019*i],.018,.039,0xb6fc43);
      p.beam([.368,0,0],[.283,.072*i,0],.024,.027,kalt);
    }
    fertig(p,pfeil,hell);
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
    // Die Zugfäden kommen beim Schuss aus dem Handgelenk. Beim Anlegen
    // laufen sie in die Finger. Eine geflochtene Schlaufe bleibt pro Faust.
    const griff=[V(),V()];
    function gewebe(v,r,t,flug){
      if(!v||!v.root.visible||t<flug[0]||t>53.13)return;
      const frei=ease(52.95,53.13,t);
      for(let i=0;i<2;i++){
        const s=i?'R':'L',name=i?'righthand':'lefthand',f=griff[i];
        let wurf=0;
        for(let j=i;j<6;j+=2)wurf=Math.max(wurf,ease(flug[j]-.125,flug[j],t)*(1-ease(flug[j]+.066,flug[j]+.232,t)));
        const pack=ease(flug[i]+.051,flug[i]+.243,t)*(1-frei);
        const dir=V(-.5,.18,i?-.38:.38).normalize();
        v.handForm?.(s,'locker',dir,V(0,-1,0));
        v.handForm?.(s,'seil',null,null,pack);
        v.handForm?.(s,'netz',null,null,wurf);
        v.root.updateMatrixWorld(true);
        const hand=punkt(v,name);
        f.copy(hand);
        if(v.netzGriff){
          v.netzGriff(s,f);f.y-=Y;
          f.lerp(hand,1-pack);
        }
      }
      for(let j=0;j<6;j++){
        const s=j%2?-1:1, u=ease(flug[j],flug[j]+.277,t);
        if(u<=0)continue;
        const h=griff[j%2],a=anker[j],f=h.clone().lerp(a,u*(1-frei));
        const start=j>=2&&t<flug[j]+.22?punkt(v,s>0?'lefthand':'righthand').lerp(h,ease(flug[j]+.05,flug[j]+.22,t)):h;
        // Über beide vorderen Außenkanten, seitlich am Wagen vorbei.
        const b=V(r.a+.074,1.203+.083*j,-1.42+1.438*s).lerp(start,1-u+u*frei);
        const end=f.clone().lerp(b,.107);
        const k=.009+.004*r.zug;
        const straff=ease(.53,1,u)*(.64+.36*r.zug);
        // Sechs Seile gleiten über die Rundung des Eckpfostens.
        const ein=b.clone().lerp(start,.115),aus=b.clone().lerp(end,Math.min(.4,.126/Math.max(.01,b.distanceTo(end))));
        let prev=ein;
        for(let i=1;i<=5;i++){
          const x=i*.2,z=ein.clone().lerp(b,x).lerp(b.clone().lerp(aus,x),x);
          seil.strich(prev,z,k);prev=z;
        }
        for(let st=0;st<2;st++){
          const von=st?aus:start, bis=st?end:ein;
          const n=st?7:10,laenge=von.distanceTo(bis);
          const sag=Math.min(.33,laenge*.11)*(1-straff)*(.57+.43*Math.cos(t*14+j));
          // Kurze Fasern winden sich vor der Hand um den tragenden Strang.
          let alt=von,vorFaser=von;
          for(let l=1;l<=n;l++){
            const q=l/n,p=von.clone().lerp(bis,q),w=Math.sin(q*pi);
            p.y-=sag*w;p.z+=w*.049*Math.sin(q*7+t*23)*(1-straff);
            seil.strich(alt,p,k*(st?1.12:.87));alt=p;
            if(!st&&straff>.1&&staerke()>.35){
              const rot=12.56*q+j*2.08, d=w*(.025-.011*r.zug)*u;
              const neben=p.clone().add(V(0,d*Math.cos(rot),d*Math.sin(rot)));
              seil.strich(vorFaser,neben,.0047);vorFaser=neben;
            }
          }
        }
        let vor=null, innen=null;
        for(let i=0;i<=6;i++){
          const w=i*pi/3,q=f.clone().add(V(0,.468*Math.cos(w)*u,.483*Math.sin(w)*u));
          if(i)seil.strich(vor,q,.008);
          if(i!==6)seil.strich(end,q,.012);
          const stern=end.clone().lerp(q,.38+.062*(i%2));
          if(innen)seil.strich(innen,stern,.006);
          innen=stern;vor=q;
        }
        if(j>=2&&u>.951)for(let k=1;k<=5;k++){
          const q=k/6,p=b.clone().lerp(end,q),d=b.clone().lerp(anker[j-2],q);
          seil.strich(p,d,.008);
        }
      }
    }
    const staerke=()=>o.impuls?.()??1;
    // Länge und Endpunkte bleiben lesbar, auch wenn die Kamera am Speer vorbeifährt.
    function bogen(a,b,t){
      const lang=Math.min(1,a.distanceTo(b)*.125), k=staerke(), breite=.019+lang*.028;
      let vor=a;
      for(let i=1;i<=23;i++){
        // Feinere Verästelungen, je näher der Bogen an die Faust kommt.
        const j=1-(1-i/23)**1.64, f=t*(4+9*k)+i*437, e=(.043+lang*.53)*Math.sin(j*pi)*(.41+.59*k);
        const q=a.clone().lerp(b,j).add(V(Math.cos(f)*.61*e,Math.sin(f*1.7)*e,Math.sin(2.13*f)*.71*e));
        blitz.strich(vor,q,breite);blauLicht.strich(vor,q,breite*2.7);
        if(k>.4&&i%4===0)blitz.strich(vor,vor.clone().add(V(Math.cos(f)*1.62*e,-.98*e,.71*e)),breite*.41);
        vor=q;
      }
    }
    // Gerichtete Notlampen und Korona bleiben an der Lok bzw. am Speer.
    const notlicht=[licht(.1,1.03,0,0x36dcff,2,blauZug[0]),licht(.1,1.03,0,0xff8826,2,gelbZug[0])];
    const split=pool(68,0x604e47);
    function geröll(t,r){
      split.start();
      if(t>=43.65&&t<48.3&&staerke()>0) for(const ab of [43.72,44.52,45.4,46.83]){
        for(let i=0;i<17;i++){
          const u=t-ab-(i%6)*.026;
          if(u<0||u>1.17||i>16*staerke())continue;
          const winkel=i*2.4+ab, d=.65+u*(.24+i%5*.25);
          const q=V(-5+Math.cos(winkel)*d,r.hub-1.785+u*(.32+.34*(i%4)-4.9*u),-7+Math.sin(winkel)*d);
          const gr=(.031+.018*(i%4))*(1-ease(.6,1.17,u));
          split.strich(q,q.clone().add(V(Math.sin(7*u+i)*gr,gr*.98,Math.cos(6*u+i)*gr)),gr);
        }
      }
      split.ende();
    }
    function sprueht(a,t,k,richtung=1,n=19){
      if(k<.01)return;
      for(let i=0;i<n;i++){
        const u=(t*2.906+i*.483)%1,f=53.4*i;
        const q=a.clone().add(V(richtung*u*(.5+1.36*Math.abs(Math.cos(f))),u*(1.85+1.47*Math.sin(f))-2.27*u*u,.88*u*Math.cos(f*2)));
        partikel.strich(q,q.clone().add(V(richtung*.164,.08-.221*u,.069*Math.cos(f))),k*(.041-.03*u)*staerke());
      }
    }
    function antrieb(v,t,r){
      for(const [i,[a,b,c]] of jet.entries()){
        a.visible=b.visible=c.visible=!!v&&t>=20.48&&t<=54.08;
        if(!a.visible)continue;
        const fus=punkt(v,i?'rightfoot':'leftfoot'),w=v.root.rotation.y;
        const seite=(i?1:-1)*(.12+.18*r.stoss);
        const druck=V(-Math.sin(w)+seite*Math.cos(w),-.17-.34*r.stoss,-Math.cos(w)-seite*Math.sin(w)).normalize();
        const schub=(.90-.56*r.stoss+.53*ease(21.22+i*.056,21.65,t)*(1-ease(22,22.64,t)))*
          (.98+.035*Math.sin(t*23+1.9*i));
        // Der innere, heißere Teil brennt kurz und hell am Stiefel.
        const kern=.49+.052*Math.sin(16*t+2.2*i);
        c.position.copy(fus).addScaledVector(druck,.127);
        c.scale.setScalar(.41+.46*schub);
        for(const [p,f] of [[a,1],[b,kern]]){
          const d=(.916+.064*Math.sin(33*t+i))*f*schub;
          const radius=.082*(p===a?1:.72)*(.65+.35*schub);
          p.scale.set(radius,d,radius);
          p.quaternion.setFromUnitVectors(V(0,1,0),druck);
          p.position.copy(fus).addScaledVector(druck,.07+d*.5);
        }
      }
    }
    let p0=null;
    const funken=window.CITY_IMPULS175?.(T,root) || {begin(){},emit(){},end(){}};
    function effekt(A,r){
      const t=A.t,v=A.figs;
      for(const p of [seil,blauLicht,blitz,partikel])p.start();
      funken.begin(t,staerke());
      if(t>=20.49&&t<22.44&&v.kobalt)for(const s of ['left','right'])funken.emit(punkt(v.kobalt,s+'foot'),'jet');
      if(t>24.15&&t<28.99&&v.salto)for(const [i,t0] of A.B.abschuss.entries()){
        if(t>t0&&t<t0+.33)funken.emit(punkt(v.salto,i%2?'righthand':'lefthand'),'web',1-(t-t0)/.33);
      }
      if(t>33.45&&t<38.4&&v.orkan){
        const w=ease(33.45,34.4,t)*(1-ease(37.8,38.4,t));
        funken.emit(punkt(v.orkan,'hips').add(V(0,-1.2,0)),'wind',w);
        for(const s of ['left','right'])funken.emit(punkt(v.orkan,s+'hand'),'wind',.31*w);
      }
      if(t>43.34&&t<47&&v.basalt)for(const s of ['left','right']){
        const w=.33+.35*Math.exp(-(((t-45.03)/.23)**2));
        funken.emit(punkt(v.basalt,s+'hand').add(V(0,-.09,0)),'rock',w);
      }
      if(t>=39.29&&t<47.4&&v.sehne)funken.emit(punkt(v.sehne,'lefthand'),'arrow',ease(39.35,40.86,t));
      if(t>47.84&&t<48.43)funken.emit(V(11.92,.74,1.38),'rock',1-ease(47.86,48.43,t));
      funken.end();
      geröll(t,r);gewebe(v.salto,r,t,A.B.abschuss);antrieb(v.kobalt,t,r);
      if((t>20.96&&t<53.47)&&staerke()>.01){
        for(let s of [-1,1]){
          sprueht(V(r.a-.19,-.379,-1.42+1.367*s),t,t>23.34?.94:0,-1);
          sprueht(V(r.b+.21,-.287,r.z+1.37*s),t,.84);
        }
      }
      stromLicht.visible=!!(v.orkan&&t>=33.35&&t<=38.88);
      for(const m of ladungen)m.visible=false;
      if(stromLicht.visible){
        const rechts=punkt(v.orkan,'righthand'),links=punkt(v.orkan,'lefthand');
        stromLicht.position.copy(rechts);stromLicht.scale.setScalar((.46+.24*staerke()*Math.abs(Math.sin(16*t)))*(1-ease(38.26,38.85,t)));
        const a=V(r.a-.91,2.82,-1.42),z=V(r.b+.91,2.82,r.z);
        if(t<38.27){
          const speicher=ease(34.15,35.86,t)*(1-ease(37.72,38.26,t));
          if(speicher>0 && staerke()>.05){
            // Die Ladung wickelt sich um den erhobenen Arm und zerfällt
            // beim Abschalten vom Handgelenk zur Speerspitze.
            let alt=rechts;
            for(let i=1;i<=27;i++){
              const u=i/27, w=u*14-t*5, k=speicher*Math.sin(pi*u)*.39;
              const q=rechts.clone().add(V(k*Math.cos(w),1.31*u,k*Math.sin(w)));
              blitz.strich(alt,q,.022*speicher);blauLicht.strich(alt,q,.073*speicher);alt=q;
            }
          }
          bogen(a,rechts,t);bogen(z,links,t+.314);
          // Ladungsimpulse ziehen von den Motoren in Orkans Hände.
          for(let i=0;i<6;i++){
            const u=(t*1.17+i/6)%1, q=ladungen[i];
            q.visible=true;q.position.lerpVectors(i%2?a:z,i%2?rechts:links,u);
            q.scale.setScalar((.27+.66*Math.sin(Math.PI*u))*staerke());
          }

        }
        if(t>37.78&&t<38.47)bogen(rechts,V(2.48,0,2.94),t);
      }
      if(t>41.44&&t<47.06&&staerke()>.01)for(let x of [-10.91,.86])sprueht(V(x,r.hub-1.11,-6.83),t,.87,Math.sign(x));
      pfeil.visible=t>=47.36&&t<48.43;
      if(t<47.36&&t>=39.29&&v.sehne?.root.visible){
        p0=punkt(v.sehne,'lefthand');
        const n=v.sehne.pfeilStart;
        if(n){const a=n.clone();a.y-=Y;if(a.distanceToSquared(p0)<.42)p0=a}
      }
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
        wucht.position.set(11.92,.74,1.38);wucht.scale.setScalar(1.6*(1-r.weiche)*staerke());
        sprueht(wucht.position,t,.61,1,27);
      }
      for(const p of [seil,blauLicht,blitz,partikel])p.ende();
    }
    let eingerichtet=false;
    const setze=(g,{x,z,w})=>{g.position.set(x,0,z);g.rotation.y=w;};
    return {
      kino:window.CITY_KINOLICHT?.(T,root,welt,gaeste),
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
        for(const [i,m] of griffe.entries())m.rotation.z=.123*ease(5.45,6.04,t)+.81*ease(28.17+i,28.76+i,t)-.114*ease(28.76+i,28.94+i,t)+.109*ease(28.96+i,29.21+i,t);
        for(let i=0;i<2;i++)zeiger[i].position.x=(i?1:-1)*(.271-.153*ease(4.6,12.41,t));
        for(const m of lichter)m.material.opacity=.55+.44*Math.sin(5.96*t);
        for(const m of kopflicht)m.scale.setScalar(.64+.46*r.strom);
        for(const m of notlicht){
          m.visible=t>=41.55&&t<42.64||t>=49.86&&t<51.96;
          m.material.opacity=t<43?.93:.67;
          m.scale.set(t<43?9.47:4.08,t<43?4.25:1.75,1);
        }
        warnDisplay.visible=t<51.52;
        for(const m of motoren)m.visible=r.strom>.07&&(r.strom>.9||Math.sin(54*t)>-.3);
        bruecke.position.y=r.hub;stein.position.y=r.hub-1.738-r.druckHoehe;
        stuetzen.visible=t>51.58;
        stuetzen.position.y=-1.57-9.85*(1-ease(51.58,52.48,t));
        hebel.rotation.x=-1.13*r.weiche;
        ziel.material.color.setHex(r.weiche>.88?0x26ff94:0xff361b);signal.material.color.copy(ziel.material.color);
        for(let i=0;i<2;i++){
          const z=-1.42+(i?1:-1)*.73;
          stange(zunge[i],V(15.5,-.767,z),V(10,-.767,z-.98*r.weiche),.101);
        }
        kappe.visible=!!v.mira&&zeigt.has(v.mira);
        if(kappe.visible){
          const q=v.mira;
          miene(q,t);
          // Der Hals zeigt schon in der Bindepose nach vorn. Die Inverse
          // des Kopfknochens richtet den Schirm auf das Gesicht aus.
          q.knochen.head.getWorldQuaternion(kappe.quaternion);
          kappe.quaternion.multiply(kopfBindung);
          kappe.position.copy(punkt(q,'head')).add(V(0,.163,-.004).applyQuaternion(kappe.quaternion));
          q.handForm?.('L','halten');if(!phone.visible)q.handForm?.('R','locker');
          if(t<52.6){
            const w=griffe[0].rotation.z;
            const ansatz=V(r.a-1.024-.219*Math.sin(w)-.074,Y+.811+.219*Math.cos(w)+.023,-1.694);
            q.handAn?.('L',ansatz,1,.11);
            q.handForm?.('L','hebel',V(1,.06,.12),V(.06,-1,0));
            // Kontakt zwischen den gebeugten Fingern und der Achse des Griffs nachführen.
            if(q.netzGriff && q.knochen.lefthandmiddle1){
              q.knochen.lefthand.updateWorldMatrix(true,true);
              const griff=q.netzGriff('L',V(0,0,0));
              const delta=ansatz.clone().add(V(.074,-.023,0)).sub(griff).clampLength(0,.068);
              q.handAn('L',ansatz.add(delta),1,.11);
              q.handForm('L','hebel',V(1,.06,.12),V(.06,-1,0));
            }
            if(t>28.4&&t<30.21){
              const kontakt=ease(28.41,28.988,t)*(1-ease(29.96,30.19,t));
              q.handAn?.('R',V(r.a-.922,Y+.856,-1.024),kontakt,.042);
              q.handForm?.('R','stuetzen',V(.96,-.24,0),V(-.24,-.96,0),kontakt);
            }
          }
        }
        if(t>=53.43&&v.salto){
          for(const s of ['L','R'])v.salto.handForm?.(s,'locker',null,null,.98);
          if(t>56.22&&v.mira){
            // Getrennte Initiativen. Mira sucht Halt, Salto schließt später die Arme.
            const kontakt=ease(56.24,56.74,t);
            for(const [ich,du,verzug] of [[v.mira,v.salto,0],[v.salto,v.mira,.419]]){
              for(const [s,n,j] of [['L','rightarm',1],['R','leftarm',-1]]){
                const u=ease(58.944+verzug,59.676+verzug,t);
                const hand=du.knochen[n].getWorldPosition(V());
                const vor=V(Math.sin(ich.root.rotation.y),0,Math.cos(ich.root.rotation.y));
                const li=V(vor.z,0,-vor.x);
                const hoch=(ich===v.mira?j:-j)>0;
                // Salto fasst Miras Oberarm von außen. Am Ärmel ansetzen und
                // erst beim Umarmen hinter die Schulter wechseln.
                const aermel=ich===v.salto ? 1-u : 0;
                hand.addScaledVector(vor,-.087+.221*u-.039*aermel)
                  .addScaledVector(li,j*(.038+.116*Math.sin(u*pi)+.067*aermel));
                hand.y-=(hoch?.016:.151)+.068*(1-u);
                if(verzug)hand.y+=.012*Math.sin(31*t)*(1-u);
                ich.handAn?.(s,hand,kontakt,.152);
                if(aermel>0)ich.handForm?.(s,'stuetzen',null,null,kontakt*aermel);
                ich.handForm?.(s,'locker',vor.clone().multiplyScalar(1-u).addScaledVector(li,-j*u).setY(.33-.66*u+.13*aermel),
                  li.clone().multiplyScalar(-j*(1-u)).addScaledVector(vor,-u),kontakt*.88);
              }
              ich.root.updateMatrixWorld(true);
            }
          }
        }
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
            const but=V(r.b,Y+1.183,r.z).addScaledVector(avant,-.152).addScaledVector(V(Math.cos(w),0,-Math.sin(w)),.283*i);
            const schliesst=ease(20.79+(i<0?.035:0),20.987,t);
            // Stoß beim ersten Kontakt am Zug über versetzte Ellbogen abfedern.
            const druck=ease(20.97,21.105,t)*(1-ease(21.105,21.57,t));
            kobalt.handAn?.(s,but,schliesst,.224+.181*druck+.038*i);
            kobalt.handForm?.(s,'stuetzen',V(.12*avant.x,.98,-i*.18),avant,schliesst);
          }
          kobalt.root.updateMatrixWorld(true);
        }
        if(basalt&&basalt.root.visible&&t>43.4&&t<54){
          for(const [s,i] of [['L',1],['R',-1]]){
            const start=s==='L'?52.52:52.638, kontakt=1-ease(start,start+.112,t);
            if(kontakt>0)basalt.handAn?.(s,V(-5+i*.296,Y+r.hub-1.789,-7.062),kontakt,.22+.095*Math.sin((t-43.4)*3.1+i*.36));
            basalt.handForm?.(s,'locker',null,null,1-kontakt);
            if(kontakt>0)basalt.handForm?.(s,'stuetzen',V(-.26*i,0,-1),V(0,1,0),kontakt);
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
