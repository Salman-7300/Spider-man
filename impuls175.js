// One preallocated additive sprite batch per stage. No gameplay RNG or timers.
window.CITY_IMPULS175=function(T,parent){
  const n=384, geo=new T.BufferGeometry(), a=new T.BufferAttribute(new Float32Array(n*3),3),
    c=new T.BufferAttribute(new Float32Array(n*3),3), r=new T.BufferAttribute(new Float32Array(n),1);
  geo.setAttribute('position',a);geo.setAttribute('tint',c);geo.setAttribute('radius',r);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 tint;attribute float radius;varying vec3 rgb;
      void main(){rgb=tint;vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*projectionMatrix[1][1]*310./max(.3,-p.z),1.,144.);}`,
    fragmentShader:`varying vec3 rgb;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);
      float a=max(0.,1.-d);gl_FragColor=vec4(rgb,a*a*a*(.24+.76*exp(-16.*d)));}`});
  const cloud=new T.Points(geo,mat);cloud.visible=false;cloud.frustumCulled=false;cloud.renderOrder=5;
  cloud.name='Funken 175';parent.add(cloud);
  const tint=new T.Color(),origin=new T.Vector3();let count=0,time=0,k=0;
  function point(x,y,z,size,f){
    if(count>=n||f<=0)return;
    a.setXYZ(count,x,y,z);r.setX(count,size);
    c.setXYZ(count++,tint.r*f*k,tint.g*f*k,tint.b*f*k);
  }
  function emit(p,kind,power=1){
    if(!k||power<=0)return;
    const {x,y,z}=p,wind=kind==='wind',rock=kind==='rock',jet=kind==='jet',web=kind==='web';
    tint.setHex(wind?0x66bcff:rock?0xff600d:jet?0x42dfff:web?0x97eaff:0xa7ff53);
    point(x,y,z,(wind?1.35:rock?.83:.44)*power,.89*power);
    const m=Math.ceil((wind?132:rock?78:26)*(k<.5?.38:1));
    for(let i=0;i<m;i++){
      const u=(i*.618034+time*(jet?2.54:rock?.87:wind?.78:1.47))%1;
      const b=i*2.39996+time*(wind?5:1.1)+(wind?6*u:0);
      const d=(wind?(.29+u*1.1)*(1+.25*Math.sin(i*12)):rock?u*(.5+1.57*Math.abs(Math.sin(i))):jet?.065+.12*u:.31*(1-u))*power;
      const h=wind?u*2.8:rock?u*(1-u)*(1+Math.abs(Math.cos(i))*4):jet?-u*1.2:.26*Math.sin(b*3);
      point(x+d*Math.cos(b),y+h,z+d*Math.sin(b),(.036+.096*(1-u))*(wind?1.55:1),power*(1-u*u));
    }
  }
  function begin(t,f){time=t;k=f;count=0;cloud.visible=false}
  function end(){cloud.visible=count>0;if(count){geo.setDrawRange(0,count);a.needsUpdate=c.needsUpdate=r.needsUpdate=true}}
  function play(t,f,id,p,v,h){
    begin(t,f);
    if(f&&v?.knochen&&!p.dead){
      const bone=(name,type,w)=>{const b=v.knochen[name];if(b)emit(b.getWorldPosition(origin),type,w)};
      if(id==='orkan'){
        if(h?.trichter)emit(h.trichter.q,'wind',Math.min(1,h.trichter.t*9,(.83-h.trichter.t)*5));
        if(h?.sturm>0||h?.zug)for(const s of ['left','right'])bone(s+'hand','wind',.29);
      }else if(id==='basalt'&&h?.geste){
        for(const s of ['left','right'])bone(s+'hand','rock',.48);
        if(h.geste.n==='beben')emit(p.pos,'rock',Math.min(1,h.geste.t*3));
      }else if(id==='sehne'&&h?.zieht)bone('lefthand','arrow',.32+.68*h.spann);
      else if(id==='kobalt'&&h?.flug)for(const s of ['left','right'])bone(s+'foot','jet');
      else if(id==='haupt'&&p.swing)bone(p.swing.hand==='L'?'lefthand':'righthand','web',.48);
    }
    end();
  }
  return {begin,emit,end,play};
};
