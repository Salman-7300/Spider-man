/* Nachtlinie. Alle Koordinaten und Zeiten stammen aus dem laufenden Film.
   Das Set liegt über der Karte. Beleuchtung und Sichtbarkeit gelten genau
   für dessen Renderdurchgang, auch beim Überspringen und im Fotomodus. */
(function () {
  'use strict';
  window.CITY_KINOLICHT = function (T, root, welt, gaeste) {
    const V = () => new T.Vector3(), C = () => new T.Color();
    const uni = {t:{value:0}, farbe:{value:C()}, effekt:{value:1}, blitz:{value:0}};
    const eben = 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}';
    const ort = 'varying vec3 w; void main(){w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}';
    function flaeche(form, vs, fs, p) {
      const m = new T.Mesh(form,new T.ShaderMaterial({uniforms:uni, vertexShader:vs, fragmentShader:fs, toneMapped:false, ...p}));
      m.frustumCulled=false;root.add(m);return m;
    }
    const himmel = flaeche(new T.SphereGeometry(480,32,14),ort,`
      varying vec3 w; uniform float blitz,t;
      void main(){
        vec3 n=normalize(w-cameraPosition);
        float h=exp(-abs(n.y+.012)*6.0);
        float d=max(0.,dot(n,normalize(vec3(-.69,.2,-.68))));
        vec3 rgb=mix(vec3(.016,.039,.096),vec3(.11,.202,.292),h);
        rgb+=vec3(.76,.282,.13)*pow(d,6.)*h+vec3(.09,.2,.29)*blitz;
        float g=sin(92.*n.y+2.*sin(n.x*8.)+n.z*8.)*.5+.5;
        // Schmale Wolkenbänder fangen das Licht über der Leitwarte auf.
        float zug=2.7*n.x+1.4*n.z+.016*t;
        float lage=7.*n.y+.135*sin(zug*4.)+.06*sin(zug*15.);
        float wolke=smoothstep(.04,.93,.49+.48*sin(6.7*lage+zug));
        rgb+=vec3(.026,.029,.048)*g*h;
        rgb+=mix(vec3(.104,.05,.094),vec3(.452,.127,.044),d)*wolke*pow(h,.71);
        rgb+=vec3(.79,.232,.057)*pow(d,12.)*exp(-abs(n.y-.07)*13.);
        rgb=mix(rgb,vec3(.022,.048,.132),smoothstep(.19,.81,n.y)*.58);
        gl_FragColor=vec4(rgb,1.);
      }`,{side:T.BackSide,depthWrite:false});
    himmel.renderOrder=-300;
    const wasser=flaeche(new T.PlaneGeometry(710,285),ort,`
      varying vec3 w; uniform float t;
      void main(){
        vec2 p=w.xz;
        float a=sin(p.y*8.+sin(2.4*p.x)+t*2.)+.5*sin(p.y*24.+p.x*1.77-t*3.);
        a+=.36*sin(37.*p.y+11.46*p.x+sin(28.*p.x)-t*4.);
        vec3 d=normalize(w-cameraPosition);
        float s=p.x-abs(p.y+23.)*d.x/max(.18,abs(d.z))+.57*a;
        float f=pow(max(0.,.5+.5*cos(s*.37)),9.)*smoothstep(.15,1.36,a);
        vec3 c=mix(vec3(.09,.42,.68),vec3(1.,.51,.19),smoothstep(.41,.69,sin(s*.118)*.5+.5));
        gl_FragColor=vec4(vec3(.027,.076,.133)+c*(.82*f+.055*a),1.);
      }`,{});
    wasser.rotation.x=-Math.PI/2;wasser.position.set(0,-11.665,-30);
    const linse=flaeche(new T.PlaneGeometry(2,2),eben,`
      varying vec2 v; uniform vec3 farbe; uniform float blitz,effekt,t;
      void main(){
        vec2 p=(v-.5)*2.;
        float rand=smoothstep(.31,1.86,dot(p,p));
        float schein=pow(max(0.,v.x*v.y),3.);
        float k=rand*.33+schein*.13;
        float korn=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.439,53.113)))*341.72);
        vec3 col=vec3(.006,.013,.028)+farbe*schein*.42+vec3(korn*.037);
        float b=.083*blitz*effekt;
        gl_FragColor=vec4((k*col+vec3(.59,.87,1.)*b)/(k+b+.0001),k+b);
      }`,{depthWrite:false,depthTest:false,transparent:true});
    linse.renderOrder=90000;
    const alt=[C(),C(),C(),C(),C()], pos=V(), fokus=V(), rechts=V(), ein = new Set([root,welt]), aus=[];
    let an=false, si, hi, pi, nah, fern, oben, unten, punkt, nebel;
    function vor(A,cam,s,h,p,f,szene,speer,effekt) {
      if(an)return;
      oben=s;unten=h;punkt=p;nebel=f;
      const t=A.t;
      si=s.intensity;hi=h.intensity;pi=p.intensity;pos.copy(p.position);
      alt[0].copy(s.color);alt[1].copy(h.color);alt[2].copy(h.groundColor);alt[3].copy(p.color);
      alt[4].copy(f.color);nah=f.near;fern=f.far;an=true;
      for(const v of gaeste)if(v)ein.add(v.root);
      for(const id in A.figs){const v=A.figs[id];if(v)ein.add(v.root);}
      for(const a of szene.children){
        if(!a.visible || a.isLight || ein.has(a) || a===speer || a.name.startsWith('Kraft_'))continue;
        a.visible=false;aus.push(a);
      }
      himmel.position.copy(cam.position);himmel.position.y-=root.position.y;
      const innen=t>=5.1&&t<10.37 || t>=28.55&&t<30.42, sturm=t>=31.97&&t<39.29, fels=t>=43.34&&t<47 || t>=52.51&&t<53.43;
      const nahbild=innen||t>=56.53;
      const knall=x=>Math.exp(-Math.pow((t-x)/.193,2));
      const schlag=Math.max(knall(21.105),knall(35.86),knall(37.56),knall(45.03),knall(47.91),knall(52.53));
      uni.t.value=t;uni.effekt.value=effekt;uni.blitz.value=schlag*effekt;
      uni.farbe.value.setHex(sturm?0x55caff:0xff8949);
      f.color.setHex(0x243b53);f.near=nahbild?3:23;f.far=nahbild?60:161;
      s.color.setHex(sturm?0xc1ebff:0x9ad8ff);s.intensity=1.25+schlag*effekt*.54;
      h.color.setHex(0xb7d5ff);h.groundColor.setHex(fels?0xa64c22:0x624758);h.intensity=nahbild?.61:.42;
      if(innen){h.groundColor.setHex(0x443d52);s.color.setHex(0x91ceff)}
      if(sturm){h.groundColor.setHex(0x392469);s.color.setHex(0x82caff)}
      if(fels){h.color.setHex(0x7dbaff);s.color.setHex(0xa2c7ff)}
      const z=cam.position.distanceTo(fokus), m=Math.min(1,z/4);
      rechts.set(1,0,0).applyQuaternion(cam.quaternion);
      p.position.lerpVectors(fokus,cam.position,.42).addScaledVector(rechts,(sturm?1:-1)*(.41+1.67*m));
      p.position.y+=fels?-.92:nahbild?.24:.84;
      p.color.setHex(sturm?0x6deaff:fels?0xff8029:innen?0xffb188:t>54?0xffc28e:0xffac65);
      const puls=innen?.84+.16*Math.sin(6*t)*effekt:1;
      p.intensity=(nahbild?1.07:fels?1.32:2.13)*(1+1.23*m)*puls*(1+schlag*effekt*.58);
      if(fels){
        // Am Stahlträger bleibt ein kühles Gegenlicht. Nur beim Kontakt flammt Glut auf.
        h.intensity=.74;h.groundColor.setHex(0x5c3a39);
        p.color.setHex(0xff9b54);p.position.y-=.37;
        s.intensity=1.42+.18*schlag*effekt;
      }
      if(!nahbild && !fels){
        // Beim Vorbeifahren wechseln Masten und beleuchtete Fenster ab.
        const strich=Math.pow(.5+.5*Math.cos(t*7.7),6);
        p.intensity*=.91+.24*strich*effekt;
        h.groundColor.setHex(sturm?0x34336b:0x5e3946);
        if(!sturm)s.color.setHex(0x90b9ff);
      }
      if (nahbild){
        s.intensity=.84;
        h.intensity=.82;h.groundColor.setHex(0x4e4656);
        p.intensity=(innen?.66:.43)*(1+.68*m)*puls;
        p.position.y+=.13;p.color.setHex(innen?0xffcea5:0xffcf9f);
        if(t>=56.53){s.color.setHex(0xffd0a6);h.color.setHex(0xcddeff);p.intensity*=1.24}
        if(innen){p.position.y-=.23;s.color.setHex(0x7dbcf7);p.intensity*=1.18}
        if(innen){
          // Ein warmes Signal streift das Gesicht, danach Licht vom blauen Pult.
          const signal=Math.exp(-Math.pow((t-5.77)/.27,2))*effekt;
          const kalt=Math.exp(-Math.pow((t-6.49)/.29,2))*effekt;
          p.position.addScaledVector(rechts,.52*signal-.16*kalt);
          p.color.setRGB(1-.42*kalt,.73-.32*signal+.11*kalt,.55-.36*signal+.45*kalt);
          p.intensity*=1+.48*signal+.19*kalt;
        }
        if(A.Z?.ab===6.78 || A.Z?.ab===28.55){p.intensity=.29;s.intensity=.68;h.intensity=.62;}
      }
    }
    function nach(){
      if(!an)return;
      for(const x of aus)x.visible=true;aus.length=0;
      oben.intensity=si;unten.intensity=hi;punkt.intensity=pi;punkt.position.copy(pos);
      oben.color.copy(alt[0]);unten.color.copy(alt[1]);unten.groundColor.copy(alt[2]);punkt.color.copy(alt[3]);
      nebel.color.copy(alt[4]);nebel.near=nah;nebel.far=fern;an=false;
    }
    return {fokus,vor,nach};
  };
})();
