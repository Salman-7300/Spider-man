/* Dynamische Bänder, Staub und Glut. Alle Koordinaten bleiben in der Spielwelt.
   Ein VBO für die Leuchteffekte, einer für die Rauchwirbel. Keine Zufallszahlen
   aus der Spiellogik und keine einzelnen Objekte pro Funken. */
(function(root){
  'use strict';
  root.CITY_FEST190=function(T,szene,viertel,boden){
    const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), TAU=Math.PI*2;
    const clamp=x=>Math.max(0,Math.min(1,x)), zuf=i=>{const x=Math.sin(93.7*i+11.73)*10389.319;return x-Math.floor(x)};
    const daten={baender:0,wirbel:0,brueche:0,boegen:0,feuer:0,schutt:0};
    function feld(max,rauch){
      const g=new T.BufferGeometry(), p=new T.BufferAttribute(new Float32Array(max*18),3).setUsage(T.DynamicDrawUsage);
      const c=new T.BufferAttribute(new Float32Array(max*18),3).setUsage(T.DynamicDrawUsage);
      g.setAttribute('position',p);g.setAttribute('color',c);g.setDrawRange(0,0);
      if(rauch){
        const uv=new Float32Array(max*12);
        for(let i=0;i<max;i++)uv.set([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1],i*12);
        g.setAttribute('uv',new T.BufferAttribute(uv,2));
      }
      const m=rauch?new T.ShaderMaterial({
        vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
        vertexShader:`varying vec2 v; varying vec3 a;
          void main(){v=uv;a=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 v; varying vec3 a;
        float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
        float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
          return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+1.),u.x),u.y);}
        void main(){
          float r=dot(v,v);if(r>1.) discard;
          vec2 q=v*2.7+vec2(a.z,-a.z*.32);
          float t=.7*n(q)+.3*n(q*2.3);
          float f=smoothstep(.04,.77,(1.-r)*(.43+t));
          vec3 col=mix(vec3(.058,.071,.089),vec3(.39,.42,.49),clamp(t*.48+a.y*.52+v.y*.16,0.,1.));
          col+=vec3(.6,.21,.03)*max(0.,1.-a.y*3.)*max(0.,-v.y+.34);
          gl_FragColor=vec4(col,f*a.x);
        }`
      }):new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true,
          blending:T.AdditiveBlending,toneMapped:false,fog:false});
      const mesh=new T.Mesh(g,m);mesh.name=rauch?'Aufwind · Rauch':'Entladung · Licht';mesh.frustumCulled=false;
      mesh.visible=false;mesh.renderOrder=rauch?6:7;szene.add(mesh);
      return {p,c,mesh,n:0,max:max*6,ende(){
        mesh.visible=this.n>0;g.setDrawRange(0,this.n);
        if(this.n>0)for(const b of [p,c]){b.updateRange.offset=0;b.updateRange.count=this.n*3;b.needsUpdate=true;}
      }};
    }
    const l=feld(1024,false),s=feld(48,true);
    const seite=V(),achs=V(),zum=V(),blick=V(),rechts=V(),oben=V();
    const A=V(),B=V(),C=V(),D=V(),q=V(),z=V(),r=V(),ziel=V();
    function quad(f,a,b,c,d,rot,gruen,blau){
      if(f.n>=f.max)return;
      for(let j=0;j<6;j++){
        const v=j===0||j===3?a:j===1?b:j===5?d:c;
        f.p.setXYZ(f.n,v.x,v.y,v.z);f.c.setXYZ(f.n++,rot,gruen,blau);
      }
    }
    function band(a,b,w,h,col,hell,flach=false){
      if(hell<.009||w<.0002)return;
      achs.subVectors(b,a);
      if(flach)seite.set(achs.z,0,-achs.x);else seite.crossVectors(achs,zum.subVectors(blick,a));
      seite.normalize();
      A.copy(a).addScaledVector(seite,-w);B.copy(a).addScaledVector(seite,w);
      C.copy(b).addScaledVector(seite,h);D.copy(b).addScaledVector(seite,-h);
      quad(l,A,B,C,D,col[0]*hell,col[1]*hell,col[2]*hell);
    }
    function puff(p,breite,hoehe,alpha,alter,phase){
      A.copy(p).addScaledVector(rechts,-breite).addScaledVector(oben,-hoehe);
      B.copy(p).addScaledVector(rechts,breite).addScaledVector(oben,-hoehe);
      C.copy(p).addScaledVector(rechts,breite).addScaledVector(oben,hoehe);
      D.copy(p).addScaledVector(rechts,-breite).addScaledVector(oben,hoehe);
      quad(s,A,B,C,D,alpha,alter,phase);
    }
    const BLAU=[.13,.37,1],KERN=[.62,.92,1],FEUER=[1,.27,.043],GLUT=[1,.65,.19],GOLD=[1,.78,.41];
    const farben={haupt:[.26,.91,1],kobalt:[.39,.7,1],sehne:[.65,1,.22],basalt:GLUT,orkan:KERN};
    const spuren=[];
    function stoss(pos,t,wucht,col,crash,block){
      if(spuren.length===8)spuren.shift();
      spuren.push({p:V().copy(pos),t,wucht,col,crash,block});
    }
    function spruehen(a,t,klein){
      const dauer=a.crash?.67:a.block?.21:.29,u=(t-a.t)/dauer;
      if(u<0||u>=1)return;
      const n=(klein?5:a.crash?28:a.block?8:13);
      for(let i=0;i<n;i++){
        const k=i*91+Math.floor(a.t*56), phi=TAU*zuf(k),rad=(.19+.7*zuf(k+1))*a.wucht;
        const x=rad*Math.sin(phi),y=rad*(2*zuf(k+3)-(a.crash?.22:.78)),zz=rad*Math.cos(phi);
        const fall=a.crash?2.36:.35;
        const v=Math.max(.0,u-.23+.12*u);
        z.set(a.p.x+u*x,a.p.y+u*(y-u*fall),a.p.z+zz*u);
        q.set(a.p.x+v*x,a.p.y+v*(y-v*fall),a.p.z+zz*v);
        if(z.y<a.p.y-(a.crash?.36:1.04))continue;
        band(z,q,.015*(1-u)*Math.min(1.7,a.wucht),.001,a.col,1-u*u);
      }
    }
    const felder=[],stein=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
      new T.MeshStandardMaterial({color:0x493a36,roughness:.94,metalness:.02}),60);
    stein.frustumCulled=false;stein.visible=false;stein.name='Bruch · Gestein';
    stein.instanceMatrix.setUsage(T.DynamicDrawUsage);szene.add(stein);
    const wurf=new T.Object3D();
    function bruch(p,t){
      if(felder.length>=2)felder.shift();
      const linien=[];
      for(let i=0;i<11;i++){
        let a=V(p.x,p.y+.043,p.z),winkel=(i+zuf(i)*.67)*TAU/11;
        for(let j=0;j<10;j++){
          const k=i*101+j, w=winkel+(zuf(k)-.5)*.81, f=.69+.54*zuf(k+71);
          const b=V(a.x+Math.sin(w)*f,0,a.z+Math.cos(w)*f);
          b.y=boden(b.x,b.z,p.y+.52)+.051;
          if(!Number.isFinite(b.y)||Math.abs(b.y-a.y)>.25||Math.abs(b.y-p.y)>.38)break;
          const start=.38+.049*j;
          linien.push({a,b,k,start,j,i});
          if(j%3===2){
            const d=b.clone().add(V(Math.sin(w+.94),0,Math.cos(w+.94)).multiplyScalar(.78));
            d.y=boden(d.x,d.z,p.y+.52)+.043;
            if(Math.abs(d.y-b.y)<.2)linien.push({a:b,b:d,k,start:start+.05,j,i,ast:true});
          }
          a=b;
        }
      }
      felder.push({linien,t,p:V().copy(p)});
    }
    function beben(f,t,klein){
      if(f.p.distanceToSquared(blick)>110*110)return;
      for(const m of f.linien){
        const u=t-f.t-m.start;
        if(u<0||klein && (m.ast||m.i%2))continue;
        const h=clamp(1-u/2.5), w=(.05-.003*m.j)*(m.ast?.48:1)*(.35+.65*h);
        q.lerpVectors(m.a,m.b,clamp(u*18));
        band(m.a,q,w*2.8,w*1.6,FEUER,.19*h*h,true);
        band(m.a,q,w,w*.64,u<.22?GLUT:FEUER,h,true);
        if(m.ast || m.j%3!==1 || u>.9 || stein.count>=60)continue;
        const v=2.7+zuf(m.k)*4.5;
        const y=v*u-9*u*u;
        if(y<=0)continue;
        const g=.068+.125*zuf(m.k+9);
        wurf.position.copy(m.b).lerp(m.a,-.63*u).y+=y;
        wurf.rotation.set(4*u,m.k+u*7,3*u);wurf.scale.set(g*.8,g*1.42,g).multiplyScalar(Math.min(1,y*6));
        wurf.updateMatrix();stein.setMatrixAt(stein.count++,wurf.matrix);
      }
    }
    const mitte=V(),ecke=V();
    function auge(a,k,klein){
      const t=a.t,hell=clamp(t*10)*clamp((.83-t)*5);
      mitte.copy(a.q).y+=.88+.75*clamp((t-.1)/.29);
      const zeit=Math.floor(t*19);
      for(let i=0;i<(klein?3:6);i++){
        const w=i*2.39+zeit*1.73,rad=(1+zuf(i)*2.1)*(.5+clamp(t*3));
        ziel.set(a.q.x+rad*Math.sin(w),a.q.y+.07,a.q.z+rad*Math.cos(w));
        const op=k.zug?.ziele?.[i];
        if(op && !op.dead && op.pos.distanceToSquared(mitte)<125)ziel.copy(op.pos).y+=.95;
        if(i===2 && !klein)ziel.copy(a.q).y+=8+Math.sin(7*t)*3;
        z.copy(mitte);
        for(let j=1;j<=10;j++){
          const b=zeit*93+i*18+j,h=.6*Math.sin(Math.PI*j/10);
          q.lerpVectors(mitte,ziel,j/10);q.x+=h*(zuf(b)-.5);q.y+=h*(zuf(b+11)-.5);q.z+=h*(zuf(b+51)-.5);
          const w=.026-.0015*j;
          band(z,q,w*4,w*3,BLAU,.22*hell);band(z,q,w,w*.68,KERN,hell);
          if(j===4||j===7){
            ecke.copy(q).addScaledVector(r.subVectors(q,z),1.2);ecke.y-=.35;
            band(q,ecke,.013,.001,KERN,hell*.68);
          }
          z.copy(q);
        }
        daten.boegen++;
      }
    }
    function brand(a,t,i,klein){
      if(!(a.brand>.028) || a.kern.distanceToSquared(blick)>90*90)return;
      const h=clamp(a.brand),p=a.kern;
      daten.feuer++;
      for(let j=0;j<(klein?4:11);j++){
        const n=j+93*i,u=(t*(.33+.14*zuf(n))+zuf(n+21))%1,w=n*4+t;
        const g=(.38+u*.88)*(.67+.48*h);
        q.set(p.x+.47*Math.sin(w)+u*u*1.83,p.y+.29+u*(3.25+2*h),p.z+.47*Math.cos(w)+u*.5);
        puff(q,g,g*1.24,.39*h*Math.sin(Math.PI*u)**.43,u,n+u*1.24);
      }
      for(let j=0;j<(klein?6:23);j++){
        const n=j+56*i,u=(t*(.59+zuf(n)*.37)+zuf(n+155))%1,w=4*j+1.6*t;
        q.set(p.x+.54*Math.sin(w)+u*u*1.6,p.y-.19+u*(1.9+1.5*h),p.z+.73*Math.cos(w*.68));
        z.copy(q).y+=.061+.076*zuf(j);z.x+=.057*u;
        band(q,z,.024,.006,GLUT,(1-u)*h);
      }
    }
    let bekannt,sturm;
    return {daten,
      treffer(pos,block,stark,spieler,t,id){stoss(pos,t,block?.68:stark?1.52:1,block?KERN:stark?GOLD:farben[id]||GOLD,false,block)},
      crash(pos,t,v){stoss(pos,t,Math.min(3,v*.13),GLUT,true,false)},
      bild(t,effekt,id,p,k,cam,feuer,aus,grafik,touch){
        if (!k?.trichter && k?.geste?.n!=='beben' && !feuer?.length &&
            !spuren.length && !felder.length && !l.mesh.visible && !s.mesh.visible && !stein.visible) return;
        l.n=s.n=stein.count=daten.boegen=daten.feuer=0;
        const klein=touch||effekt<.6||grafik==='niedrig'||grafik==='mittel';
        const sichtbar=!aus && effekt>0;
        blick.copy(cam.position);
        rechts.set(1,0,0).applyQuaternion(cam.quaternion);oben.set(0,1,0).applyQuaternion(cam.quaternion);
        if(!aus){
          if(id==='basalt' && k?.geste?.n==='beben'){
            if(bekannt!==k.geste){
              bekannt=k.geste;
              if(sichtbar)bruch(p.pos,t-k.geste.t);
            }
            if(k.geste.t>.39 && k.geste.t<.85)viertel.melde('beben',p.pos,t,16,2.4);
          }
          if(id==='orkan' && k?.trichter){
            if(k.trichter!==sturm){sturm=k.trichter;viertel.melde('sturm',sturm.q,t,12,2);}
            if(sichtbar)auge(k.trichter,k,klein);
          }
          if(feuer)for(let i=0;i<feuer.length;i++){
            const a=feuer[i];if(a.brand>.14)viertel.melde('brand',a.kern,t,7+5*clamp(a.brand),.7);
            if(sichtbar && i<(klein?1:3))brand(a,t,i,klein);
          }
        }
        for(let i=spuren.length-1;i>=0;i--){
          const a=spuren[i];
          if(a.t>t||t-a.t>.73||!sichtbar)spuren.splice(i,1);else spruehen(a,t,klein);
        }
        for(let i=felder.length-1;i>=0;i--){
          const f=felder[i];if(t-f.t>3.5||t<f.t||!sichtbar)felder.splice(i,1);else beben(f,t,klein);
        }
        stein.visible=stein.count>0;if(stein.count)stein.instanceMatrix.needsUpdate=true;
        l.ende();s.ende();daten.baender=l.n/6;daten.wirbel=s.n/6;daten.schutt=stein.count;daten.brueche=felder.length;
      }
    };
  };
})(window);
