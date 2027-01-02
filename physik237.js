// Rapier 3D 0.17.3 (Dimforge, Apache 2.0). Lokale Simulation nur bei Bedarf.
(function(root){
  function simulation(R){
    let welt=new R.World({x:0,y:-19,z:0}); const active=new Map();
    const stats={schritte:0,splitter:0,kontakte:0,abbrueche:0,grund:''};
    /* 3.13: Bricht die Bibliothek mitten in einem Schritt ab, bleibt ihr Raum gesperrt und jeder weitere Aufruf
       wirft. Dann wird der Raum verworfen (nicht freigegeben, auch das wuerfe) und beim naechsten Mal neu angelegt. */
    function abbruch(wo,err){ stats.abbrueche++; stats.grund=wo+': '+String(err&&err.message||err).slice(0,160); if(stats.abbrueche<4)console.warn('Physik neu aufgesetzt',stats.grund); }
    let rest=0;
    welt.timestep=1/90;
    function entfernen(f){
      const eintrag=active.get(f);
      if(!eintrag)return;
      welt.removeRigidBody(eintrag.body);
      welt.removeRigidBody(eintrag.floor);
      active.delete(f);
    }
    function takt(dt,teile,o,gegner){
      try{ taktRoh(dt,teile,o,gegner); }
      catch(err){ abbruch('Splitter',err); for(const f of active.keys())f.ruht=true; active.clear(); rest=0; welt=new R.World({x:0,y:-19,z:0}); welt.timestep=1/90; }
    }
    function taktRoh(dt,teile,o,gegner){
      for(const f of teile){
        if(f.ruht||active.has(f)||f.t>0)continue;
        const p=f.m.position,r=f.r;
        const floor=welt.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(p.x,o.boden(p.x,p.z,p.y)+0.01,p.z));
        // Die kleinen Kontaktflächen folgen der lokalen Bodenhöhe.
        const body=welt.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z)
          .setLinvel(f.v.x,f.v.y,f.v.z).setAngvel({x:4,y:f.v.z,z:f.v.x}).setCcdEnabled(true));
        welt.createCollider(R.ColliderDesc.cuboid(r*.82,r*.68,r*1.1).setDensity(1250)
          .setRestitution(.26).setFriction(.76).setCollisionGroups(0x00010003),body);
        const tile=welt.createCollider(R.ColliderDesc.cuboid(.24,.04,.24).setCollisionGroups(0x00020001),floor);
        active.set(f,{body,floor,tile});stats.splitter++;
      }
      if(!active.size){rest=0;return}
      rest=Math.min(rest+dt,.1);
      while(rest>=1/90){
        for(const [f,{body,floor}] of active){
          const p=body.translation();
          floor.setTranslation({x:p.x,y:o.boden(p.x,p.z,p.y+.1)-.04,z:p.z},false);
        }
        welt.step();rest-=1/90;stats.schritte++;
        for(const [f,{body}] of active){
          const q=body.translation(),p=f.m.position;
          const ziel=f.ziel||(f.ziel=p.clone());
          ziel.set(q.x,q.y,q.z);
          const t=o.trifft(p,ziel);
          if(t<1 && q.y>o.boden(q.x,q.z,q.y+.15)+f.r*.5){
            const v=body.linvel();
            p.lerp(ziel,Math.max(0,t-.02));
            body.setTranslation(p,true);
            body.setLinvel({x:-v.x*.24,y:v.y*.58,z:-v.z*.24},true);
          }else p.copy(ziel);
          f.m.quaternion.copy(body.rotation());f.v.copy(body.linvel());
        }
      }
      // Stoß gegen den Rumpf, mit Impulsbegrenzung und ohne zusätzlichen Schaden.
      for(const [f,{body}] of active){
        if(f.getroffen||f.v.lengthSq()<12)continue;
        for(const e of gegner){
          if(e.dead||e.gehalten||e.boss||!e.vel)continue;
          const p=f.m.position,h=p.y-e.pos.y;
          if(h<.12||h>1.8||(p.x-e.pos.x)**2+(p.z-e.pos.z)**2>(.32+f.r)**2)continue;
          const k=Math.min(.38,body.mass()/90);
          e.vel.x+=k*f.v.x;e.vel.z+=k*f.v.z;
          body.setLinvel({x:-.27*f.v.x,y:.72*f.v.y,z:-.27*f.v.z},true);
          f.getroffen=true;stats.kontakte++;break;
        }
      }
    }
    // Separater Raum für geworfene Gegner. Die Stadt behält die Wand- und Bodenprüfung.
    let wurfraum=null,kapsel=null;
    stats.wuerfe=0;
    function wurf(e,dt,alle){
      if(!Number.isFinite(e.pos.x+e.pos.y+e.pos.z+e.vel.x+e.vel.y+e.vel.z))return;
      try{ wurfRoh(e,dt,alle); }
      catch(err){ abbruch('Wurf',err); wurfraum=null; kapsel=null; e.pos.x+=e.vel.x*dt; e.pos.y+=e.vel.y*dt; e.pos.z+=e.vel.z*dt; }
    }
    function wurfRoh(e,dt,alle){
      if(!wurfraum){
        wurfraum=new R.World({x:0,y:0,z:0});
        kapsel=wurfraum.createRigidBody(R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true));
        wurfraum.createCollider(R.ColliderDesc.capsule(.54,.31).setMass(80).setRestitution(.22),kapsel);
      }
      stats.wuerfe++;
      const p=e.pos,bereich=1.1+dt*Math.hypot(e.vel.x,e.vel.z);
      kapsel.setTranslation({x:p.x,y:p.y+.87,z:p.z},true);kapsel.setLinvel(e.vel,true);
      const nah=[];
      for(const q of alle){
        if(!q||q===e||q.dead||q.gehalten||q.anWand||!q.vel||!(q.pos.distanceToSquared(p)<=bereich*bereich)||!Number.isFinite(q.vel.x+q.vel.y+q.vel.z))continue;
        const b=wurfraum.createRigidBody(R.RigidBodyDesc.dynamic().lockRotations().setTranslation(q.pos.x,q.pos.y+.87,q.pos.z).setLinvel(q.vel.x,q.vel.y,q.vel.z));
        wurfraum.createCollider(R.ColliderDesc.capsule(.54,.31).setMass(q.boss?340:85),b);
        nah.push([b,q]);if(nah.length>=4)break;
      }
      wurfraum.timestep=dt;
      wurfraum.step();
      const pos=kapsel.translation();
      p.set(pos.x,pos.y-.87,pos.z);e.vel.copy(kapsel.linvel());
      for(const [b,q] of nah){
        const v=b.linvel();
        q.vel.x+=Math.max(-7,Math.min(7,v.x-q.vel.x));q.vel.z+=Math.max(-7,Math.min(7,v.z-q.vel.z));
        wurfraum.removeRigidBody(b);
      }
    }
    // One physics tick for the whole crowd. Per-actor scenery uses separate
    // filter bits so a roof underneath A cannot become an invisible floor for B.
    const slots244=[];
    let raum=null,frame=0,last=-1;
    function bild254(){
      frame++;
      for(const slot of [...slots244])if(frame-slot.seen>120)slot.ende();
    }
    function sturz244(T,S,o){
      for(const q of S.p)if(!Number.isFinite(q.x+q.y+q.z))throw new Error('Ort ohne Zahl');
      for(const q of S.v)if(!Number.isFinite(q.x+q.y+q.z))q.set(0,0,0);
      if(slots244.length===2)slots244[0].ende();
      const world=raum ||= new R.World({x:0,y:-17.5,z:0});
      let live=true;
      const bodies=[],wall=new Map(),bit=slots244.some(z=>z.bit===1)?2:1;
      const ende=()=>{
        if(!live)return;
        live=false;
        const nr=slots244.indexOf(slot); if(nr>=0)slots244.splice(nr,1);
        if(world.tot313)return;
        try{
          for(const c of wall.values())world.removeCollider(c,false);
          for(const body of bodies)world.removeRigidBody(body);
          if(!slots244.length){world.free();raum=null;last=-1}
        }catch(err){ verwerfen(err); }
      };
      /* Der gemeinsame Raum ist hin: alle Koerper darin fallen mit der einfachen Rechnung weiter */
      const verwerfen=(err)=>{ if(world.tot313)return; world.tot313=true; abbruch('Sturz',err); if(raum===world){raum=null;last=-1;} for(const x of [...slots244])x.ende(); };
      const slot={ende,bit,seen:frame};
      slots244.push(slot);
      const umgebung=((bit<<2)<<16)|bit;
      const figur=(bit<<16)|(3^bit)|(bit<<2);
      try{
        const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();
        const p=S.p.slice(), speeds=S.v.slice(), mass=S.masz, right=p[13].clone().sub(p[10]).normalize();
        const forward=V(Math.sin(S.blick),0,Math.cos(S.blick));
        const up=V(0,1,0), parts=[], rot=[];
        world.numSolverIterations=6;
        function extra(a,b,f,delta=V()){
          speeds.push(speeds[a].clone().lerp(speeds[b],f));
          return p.push(p[a].clone().lerp(p[b],f).add(delta))-1;
        }
        function part(a,b,r,kg){
          const center=p[a].clone().lerp(p[b],.5), v=speeds[a].clone().lerp(speeds[b],.5).clampLength(0,20);
          v.y=Math.min(S.hochMax,v.y);
          const delta=p[b].clone().sub(p[a]), len=delta.length();
          const omega=delta.clone().cross(speeds[b].clone().sub(speeds[a])).multiplyScalar(1/Math.max(.01,len*len)).clampLength(0,10);
          const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(center.x,center.y,center.z)
            .setLinvel(v.x,v.y,v.z).setAngvel(omega).setLinearDamping(.42).setAngularDamping(3.35).setCcdEnabled(true));
          const rad=r*mass;
          const shape=len<.01?R.ColliderDesc.ball(rad):R.ColliderDesc.capsule(Math.max(.01,len*.5-rad*.56),rad)
            .setRotation(Q().setFromUnitVectors(up,delta.normalize()));
          bodies.push(body);
          world.createCollider(shape.setCollisionGroups(figur).setFriction(.87).setRestitution(.059).setMass(kg),body);
          const k=parts.length;parts.push({body,center});rot[k]=Q();return k;
        }
        const motoren=[];
        function joint(a,b,pivot,axis,min,max){
          const x=pivot.clone().sub(parts[a].center),y=pivot.clone().sub(parts[b].center);
          const kind=axis?R.JointData.revolute(x,y,axis):R.JointData.spherical(x,y);
          const j=world.createImpulseJoint(kind,parts[a].body,parts[b].body,true);
          j.setContactsEnabled(false);
          if(axis){
            j.setLimits(min,max);
            if(S.aktiv246 && j.configureMotorPosition) motoren.push({j,b,min,max,ziel:b>=15?0:Math.min(max*.7,b===1?.06:.32)});
          }
        }
        const l1=extra(0,1,.32),l2=extra(0,1,.64),l3=extra(0,1,.94),neck=extra(2,3,.52);
        const hip=part(10,13,.131,13), torso=part(l3,2,.133,10), head=part(3,3,.116,4);
        const point=[],links=[];
        function bind(i,k){point[i]={k,offset:p[i].clone().sub(parts[k].center)}}
        bind(0,hip);bind(1,torso);bind(2,torso);bind(3,head);
        for(const i of [4,7,10,13]){
          const leg=i>=10;
          const a=part(i,i+1,leg?.085:.058,leg?7.4:2.6);
          const b=part(i+1,i+2,leg?.064:.047,leg?4.7:1.75);
          const end=part(i+2,i+2,leg?.071:.054,leg?1.6:.85);
          const d=p[i+1].clone().sub(p[i]).normalize(), e=p[i+2].clone().sub(p[i+1]).normalize();
          const bend=Math.acos(Math.max(-1,Math.min(1,d.dot(e))));
          const axis=d.clone().cross(e);
          if(axis.length()<.13)axis.copy(d).cross(forward).multiplyScalar(leg?-1:1);
          if(axis.length()<.01)axis.copy(right);
          axis.normalize();
          if(leg)joint(hip,a,p[i]);
          joint(a,b,p[i+1],axis,-bend,Math.max(.01,(leg?2.36:2.46)-bend));
          joint(b,end,p[i+2],axis,-.39,.42);
          bind(i,a);bind(i+1,b);bind(i+2,end);links.push({i,a,b,end});
        }
        // Preserve the original fifteen indices for saved poses and limbs.
        const lower=part(0,l1,.095,5),mid=part(l1,l2,.095,5),upper=part(l2,l3,.096,4),cerv=part(2,neck,.06,1);
        joint(hip,lower,p[0],right,-.22,.25);
        joint(lower,mid,p[l1],right,-.18,.22);
        joint(mid,upper,p[l2],forward,-.19,.19);
        joint(upper,torso,p[l3],right,-.16,.22);
        joint(torso,cerv,p[2],right,-.28,.32);
        joint(cerv,head,p[neck],right,-.27,.28);
        for(const {i,a,end} of links){
          if(i<10){
            const base=extra(1,i,.23),bone=part(base,i,.048,.8);
            joint(torso,bone,p[base],forward,-.29,.29);
            joint(bone,a,p[i]);
          }else{
            const toe=extra(i+2,i+2,0,forward.clone().multiplyScalar(.16*mass));
            joint(end,part(i+2,toe,.043,.4),p[i+2],right,-.32,.42);
          }
        }
        const getroffen=new Set();
        const floor=world.createRigidBody(R.RigidBodyDesc.fixed());
        bodies.push(floor);
        world.createCollider(R.ColliderDesc.cuboid(5,.12,5).setCollisionGroups(umgebung).setFriction(.94),floor);
        let lastWalls;
        function scene(){
          const h=p[0],y=o.boden(h.x,h.z,h.y+.38);
          floor.setTranslation({x:h.x,y:(Number.isFinite(y)?y:-1000)-.12,z:h.z},false);
          if(lastWalls===S.waende)return;
          lastWalls=S.waende;
          const wanted=new Set();
          for(const c of S.waende||[]){
            const min=c.y0??0;
            if(c.h<=min||c.x1<=c.x0||c.z1<=c.z0||c.h<h.y-3||min>h.y+3)continue;
            const key=[c.x0,c.x1,c.z0,c.z1,min,c.h].join('/');
            wanted.add(key);
            if(!wall.has(key)){
              const box=R.ColliderDesc.cuboid((c.x1-c.x0)/2,(c.h-min)/2,(c.z1-c.z0)/2)
                .setTranslation((c.x0+c.x1)/2,(min+c.h)/2,(c.z0+c.z1)/2);
              const col=world.createCollider(box.setCollisionGroups(umgebung));
              col.auto276=c.auto276;
              wall.set(key,col);
            }
            if(wanted.size>=32)break;
          }
          for(const [key,c] of wall)if(!wanted.has(key)){world.removeCollider(c,false);wall.delete(key)}
        }
        const temp=V();
        function step(dt){
          if(!live||world.tot313)return false;
          try{ return stepRoh(dt); }catch(err){ verwerfen(err); return false; }
        }
        function stepRoh(dt){
          if(!(dt>0))return true;
          scene();
          const n=Math.max(1,Math.ceil(dt*90));
          // Abfangen, nachgeben und vor dem Aufstehen wieder anspannen.
          if(motoren.length){
            // Predict the support point at touchdown from hip velocity.
            const foot=i=>p[i].y-S.boden[i]<.135;
            const support=foot(12)||foot(15);
            const left=foot(12)&&!foot(15)?1:foot(15)&&!foot(12)?0:.5;
            const dx=p[0].x+S.v[0].x*.095-(left*p[12].x+(1-left)*p[15].x);
            const dz=p[0].z+S.v[0].z*.095-(left*p[12].z+(1-left)*p[15].z);
            const drift=Math.min(1,Math.hypot(dx,dz)/(.5*mass));
            const stand=support&&p[0].y-S.boden[0]>.53*mass&&p[2].y>p[0].y+.18;
            const brace=Math.min(1,Math.max(0,-S.v[0].y*.18));
            const kraft=stand?1.12:S.t<.18?.8:S.t<.57?.13:.43;
            S.balance264={support,stand,drift,brace};
            for(const m of motoren){
              const knee=m.b===10||m.b===13,elbow=m.b===4||m.b===7;
              const delta=knee?.54*brace+.24*drift:elbow?.48*(1-brace):m.b===1?-.3*drift:0;
              const target=Math.max(m.min,Math.min(m.max,m.ziel+delta));
              m.j.configureMotorPosition(target,49*kraft,5.2*kraft);
            }
            if(stand&&drift<.87&&S.t<.28){
              const scale=-Math.min(1,dt*60)*1.5;
              parts[hip].body.applyImpulse({x:dx*scale,y:brace*.68,z:dz*scale},true);
            }
          }
          slot.seen=frame;
          if(!frame||last!==frame){
            last=frame;
            world.timestep=dt/n;
            for(let j=0;j<n;j++)world.step();
          }
          if(o.aufprall)for(const col of wall.values()){
            const car=col.auto276;
            if(!car||getroffen.has(car))continue;
            for(const {body} of parts){
              const v=body.linvel(),speed=Math.hypot(v.x,v.y,v.z);
              if(speed<2.4)continue;
              let hit=false;
              world.contactPair(body.collider(0),col,m=>{if(m.numSolverContacts()>0)hit=true});
              if(hit){
                getroffen.add(car);o.aufprall(car,V().copy(body.translation()),Math.min(.56,speed*.031));break;
              }
            }
          }
          for(let k=0;k<parts.length;k++){
            const q=parts[k].body.rotation();
            rot[k].set(q.x,q.y,q.z,q.w);
          }
          for(let i=0;i<point.length;i++){
            const {k,offset}=point[i],body=parts[k].body;
            temp.copy(offset).applyQuaternion(rot[k]).add(body.translation());
            if(!Number.isFinite(temp.x+temp.y+temp.z)||temp.distanceToSquared(p[i])>4)return false;
            p[i].copy(temp);
            S.v[i].copy(body.velocityAtPoint(temp));
          }
          return true;
        }
        return {step,ende,rot,links,motoren:motoren.length};
      }catch(err){verwerfen(err);ende();throw err}
    }
    // Short lived island per damaged bay. Coordinates relative to the facade.
    function platten257(anzahl,breite,hoehe){
      const w=new R.World({x:0,y:-18,z:0}),teile=[];
      w.timestep=1/60;
      w.createCollider(R.ColliderDesc.cuboid(18,.2,15).setTranslation(0,-.18,0));
      for(let j=0;j<anzahl;j++){
        const reihe=Math.floor(j/2),seite=j%2?1:-1;
        const y=1.5+(hoehe-2.4)*(reihe+.5)/(anzahl/2),r=breite*.205;
        const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(seite*breite*.235,y,-1.3)
          .setLinvel(seite*(.48+.12*(j%3)),0,.9+Math.sin(j)*.68)
          .setAngvel(.35*Math.cos(j),.25*Math.sin(j),seite*(.55+.21*(j%4))).setCcdEnabled(true));
        w.createCollider(R.ColliderDesc.cuboid(r,.145,.91).setFriction(.87).setRestitution(.06),body);
        body.setEnabled(false);teile.push({body,ab:reihe*.058,aktiv:false});
      }
      let tick=0;
      return {teile,schritt(t){
        while(tick/60<t){
          for(const k of teile)if(!k.aktiv&&tick/60>=k.ab){k.body.setEnabled(true);k.aktiv=true}
          w.step();tick++;
        }
      },ende:()=>w.free()};
    }
    return {platten257,bild254,anzahl254:()=>slots244.length,sturz244,wurf,takt,entfernen,stats,hat:f=>active.has(f),anzahl:()=>active.size};
  }
  root.CITY_PHYSIK237={simulation};
  if(typeof document!=='undefined'){
    root.CITY_PHYSIK237.bereit=import('./vendor/rapier-0.17.3.js').then(async R=>{
      await R.init();root.CITY_PHYSIK237.R=R;return root.CITY_PHYSIK237.welt=simulation(R);
    }).catch(e=>{console.warn('Rapier nicht geladen, Standardphysik aktiv',e);return null});
  }
})(globalThis);
