// Rapier 3D 0.17.3 (Dimforge, Apache 2.0). Lokale Simulation nur bei Bedarf.
(function(root){
  function simulation(R){
    const welt=new R.World({x:0,y:-19,z:0}), active=new Map();
    const stats={schritte:0,splitter:0,kontakte:0};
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
        if(!q||q===e||q.dead||q.gehalten||q.anWand||!q.vel||q.pos.distanceToSquared(p)>bereich*bereich)continue;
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
    return {wurf,takt,entfernen,stats,hat:f=>active.has(f),anzahl:()=>active.size};
  }
  root.CITY_PHYSIK237={simulation};
  if(typeof document!=='undefined'){
    root.CITY_PHYSIK237.bereit=import('./vendor/rapier-0.17.3.js').then(async R=>{
      await R.init();return root.CITY_PHYSIK237.welt=simulation(R);
    }).catch(e=>{console.warn('Rapier nicht geladen, Standardphysik aktiv',e);return null});
  }
})(globalThis);
