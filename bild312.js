/* ======================= Bildkette 3.12 =======================
   Bis 3.11 lief auf "Hoch" nur Glaettung und Schaerfe. Kontaktschatten und
   Leuchten gab es allein auf "Ultra", mit einem Zwischenbild, das fuer
   Laptops zu schwer war. Hier bekommt jede Stufe ab "Mittel" dieselbe Kette,
   sparsam gebaut:

     1. Szene mit vollem Helligkeitsumfang (ohne MSAA), dazu die Tiefe
     2. Kontaktschatten in halber Aufloesung: Ecken, Fugen, Raeder, Fuesse
     3. Leuchten ueber fuenf Stufen: Lampen, Schilder und Glanzlichter strahlen
     4. Auge: die Belichtung stellt sich auf Schatten, Sonne und Nacht ein
     5. Luft: Dunst zwischen den Haeusern, warm zur Sonne hin
     6. Farbkurve, Kanten glaetten, schaerfen

   window.CITY_BILD312(THREE, renderer, { still, feinbild })
     -> { moeglich, zeichne(szene, kamera, o), frei, neu, W }   (?bild=alt) */
(function () {
  'use strict';
  const SEITE = typeof window !== 'undefined' && window.location ? window.location.search : '';
  window.CITY_BILD312_AN = !/[?&](bild|feinbild|glanz)=alt/.test(SEITE);
  window.CITY_BILD312 = function (T, R, w) {
    const still = w.still || ((f) => f()), F = w.feinbild; if (!window.CITY_BILD312_AN || !R.capabilities.isWebGL2 || !F || !F.mat) return null;
    return still(() => baue(T, R, still, F));
  };
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x, misch = (a, b, u) => a + (b - a) * u;

  function baue(T, R, still, F) {
    /* Alle Stellwerte an einem Ort. Zweite Zahl: nachts */
    const W = {
      ao: [.92, .80], aoRadius: 1.7, leuchten: [.26, .62], schwelle: [.98, .70],
      auge: { ziel: [.45, .25], dunkel: [1.6, 1.16], hell: [.80, .90], tempo: 1.6 },
      film: { schwelle: .5, leuchten: .42, ziel: [.44, .22], dunkel: [1.6, 1], hell: [.80, .66] },   // je Tag und Nacht
      luft: [.0016, .0011], kontrast: [.16, .10], saettigung: [1.10, 1.08], vignette: .13,
    };
    const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
    const mat = (u, f, v) => new T.ShaderMaterial({ uniforms: u, vertexShader: v || VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    const v2 = () => ({ value: new T.Vector2() }), bildU = () => ({ value: null });

    /* ---- Kontaktschatten ---- */
    const AO = (n) => mat({ tiefe: bildU(), texel: v2(), inv: { value: new T.Matrix4() }, proj: { value: new T.Matrix4() }, radius: { value: 1 } }, `
      varying vec2 vUv; uniform highp sampler2D tiefe; uniform vec2 texel; uniform mat4 inv,proj; uniform float radius;
      vec3 ort(vec2 u){ u=(floor(u/texel+.25)+.5)*texel; vec4 p=inv*vec4(vec3(u,texture2DLodEXT(tiefe,u,0.).x)*2.-1.,1.); return p.xyz/p.w; }
      void main(){
        float z=texture2DLodEXT(tiefe,vUv,0.).x; if(z>=.99999){ gl_FragColor=vec4(1.); return; }
        vec3 p=ort(vUv); float d=-p.z; if(d>110.){ gl_FragColor=vec4(1.,min(d/200.,1.),0.,1.); return; }
        vec3 r=ort(vUv+vec2(texel.x,0.))-p,l=p-ort(vUv-vec2(texel.x,0.)),t=ort(vUv+vec2(0.,texel.y))-p,b=p-ort(vUv-vec2(0.,texel.y));
        vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
        float s=min(radius*proj[1][1]*.5/d,.22), summe=0.;
        /* Muster 4 x 4, das die Glaettung danach genau wegnimmt */
        vec2 g=mod(floor(gl_FragCoord.xy),4.); float w=(g.x+g.y*4.)*.3927+mod(g.x+g.y,2.)*1.5708, v0=fract((g.x*.5+g.y*.25)+.125);
        for(int i=0;i<${n};i++){
          float f=(float(i)+v0)/${n}.; f=mix(f*f,f,.35)+.015; float a=w+float(i)*2.39996;
          vec2 q=vec2(cos(a),sin(a))*s*f; q.x*=proj[0][0]/proj[1][1];
          vec3 v=ort(vUv+q)-p; float vv=dot(v,v), wv=sqrt(vv)+.015;
          summe+=max(0.,dot(v,n)-.010-.0022*d)/wv*(1.-smoothstep(radius*.35,radius*1.15,wv));
        }
        float ao=clamp(1.-summe*2.9/${n}.,0.,1.); ao*=sqrt(ao); ao=mix(1.,ao,smoothstep(110.,55.,d));
        gl_FragColor=vec4(ao,min(d/200.,1.),0.,1.);
      }`);
    const ao8 = AO(8), ao14 = AO(14);
    /* 16 Punkte, nur gleiche Tiefe: nimmt das Muster heraus, kein Hof um Figuren */
    const glatt = mat({ bild: bildU(), texel: v2() }, `
      varying vec2 vUv; uniform sampler2D bild; uniform vec2 texel;
      void main(){ vec2 m=texture2DLodEXT(bild,vUv,0.).rg; float s=0.,g=0.,k=900./(1.+m.g*200.*.35);
        for(int y=0;y<4;y++)for(int x=0;x<4;x++){ vec2 q=texture2DLodEXT(bild,vUv+(vec2(float(x),float(y))-1.5)*texel,0.).rg; float w=exp(-abs(q.g-m.g)*k*8.)+.0001; s+=q.r*w; g+=w; }
        gl_FragColor=vec4(s/g,m.g,0.,1.); }`);

    /* ---- Leuchten: helle Stellen, dann hinunter und wieder hinauf ---- */
    const hell = mat({ bild: bildU(), texel: v2(), schwelle: { value: .9 } }, `
      varying vec2 vUv; uniform sampler2D bild; uniform vec2 texel; uniform float schwelle;
      vec4 f(vec2 d){ vec3 c=min(texture2DLodEXT(bild,vUv+d*texel,0.).rgb,vec3(6.)); float l=max(c.r,max(c.g,c.b)), k=smoothstep(schwelle,schwelle+.45,l); return vec4(c*k,1.)/(1.+l*.6); }
      void main(){ vec4 s=f(vec2(-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.)); gl_FragColor=vec4(s.rgb/s.a,1.); }`);
    const runter = mat({ bild: bildU(), texel: v2() }, `
      varying vec2 vUv; uniform sampler2D bild; uniform vec2 texel;
      vec3 f(vec2 d){ return texture2DLodEXT(bild,vUv+d*texel,0.).rgb; }
      void main(){ gl_FragColor=vec4(f(vec2(0.))*.5+(f(vec2(-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.)))*.125,1.); }`);
    const hoch = mat({ bild: bildU(), grob: bildU(), texel: v2(), k: { value: .6 } }, `
      varying vec2 vUv; uniform sampler2D bild,grob; uniform vec2 texel; uniform float k;
      vec3 f(vec2 d){ return texture2DLodEXT(grob,vUv+d*texel,0.).rgb; }
      void main(){ vec3 g=(f(vec2(-1.,0.))+f(vec2(1.,0.))+f(vec2(0.,1.))+f(vec2(0.,-1.)))*.166+(f(vec2(-.5))+f(vec2(.5,-.5))+f(vec2(-.5,.5))+f(vec2(.5)))*.084; gl_FragColor=vec4(texture2DLodEXT(bild,vUv,0.).rgb+g*k,1.); }`);
    /* ---- Auge: mittlere Helligkeit, mehr Gewicht in der Mitte, traege ---- */
    const messe = mat({ bild: bildU(), alt: bildU(), k: { value: 1 } }, `
      varying vec2 vUv; uniform sampler2D bild,alt; uniform float k;
      void main(){ float s=0.,g=0.; for(int y=0;y<7;y++)for(int x=0;x<9;x++){ vec2 u=(vec2(float(x),float(y))+.5)/vec2(9.,7.), q=u-vec2(.5,.45); float w=exp(-dot(q,q)*5.); vec3 c=min(texture2DLodEXT(bild,u,0.).rgb,vec3(1.15)); s+=log(dot(c,vec3(.299,.587,.114))+.015)*w; g+=w; }
        float l=exp(s/g), a=texture2DLodEXT(alt,vec2(.5),0.).r; if(!(a>0.))a=l; gl_FragColor=vec4(mix(a,l,k),0.,0.,1.); }`);
    /* ---- Linse fuer Film und Foto ---- */
    const LINSE = 'uniform highp sampler2D tiefe; uniform vec2 nf; uniform vec3 linse; float weite(vec2 u){ float z=texture2DLodEXT(tiefe,u,0.).x; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); } float kreis(float d){ return clamp(linse.y*(abs(1.-linse.x/d)-linse.z),0.,1.); }';
    const matLinse = mat({ bild: bildU(), tiefe: bildU(), nf: v2(), linse: { value: new T.Vector3(5, 0, 0) }, form: v2() }, `
      varying vec2 vUv; uniform sampler2D bild; uniform vec2 form; ${LINSE}
      void main(){ float dm=weite(vUv), km=kreis(dm); vec3 s=min(texture2DLodEXT(bild,vUv,0.).rgb,vec3(4.)); float g=1., w=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
        for(int i=0;i<26;i++){ float r=sqrt((float(i)+.5)/26.), a=w+float(i)*2.39996; vec2 u=vUv+vec2(cos(a),sin(a))*r*form; float d=weite(u), k=kreis(d); if(d>dm)k=min(k,km*1.4); float f=smoothstep(r-.25,r+.05,k); s+=min(texture2DLodEXT(bild,u,0.).rgb,vec3(4.))*f; g+=f; }
        gl_FragColor=vec4(s/g,1.); }`);
    /* ---- Alles zusammen ---- */
    const ende = mat({ bild: bildU(), ao: bildU(), leuchte: bildU(), auge: bildU(), weich: bildU(), tiefe: bildU(), nf: v2(), linse: { value: new T.Vector3(5, 0, 0) }, aoK: { value: 0 }, aoT: v2(), leuchten: { value: 0 }, augeW: { value: new T.Vector4(.4, 1, 1, 1) },
      kx: { value: new T.Vector3() }, ky: { value: new T.Vector3() }, kz: { value: new T.Vector3() }, tang: v2(), kamH: { value: 0 }, sonneR: { value: new T.Vector3(0, 1, 0) }, sonneF: { value: new T.Color() }, luftF: { value: new T.Color() }, luft: { value: 0 }, kontrast: { value: 0 }, saett: { value: 1 }, vig: { value: 0 }, film: { value: 0 }, blur: { value: 0 }, nacht: { value: 0 } }, `
      varying vec2 vUv; varying float vBel; uniform sampler2D bild,ao,leuchte,weich; uniform vec2 aoT,tang; uniform float aoK,leuchten,kontrast,saett,vig,film,blur,luft,kamH,nacht; uniform vec3 kx,ky,kz,sonneR,sonneF,luftF; ${LINSE}
      void main(){
        vec3 c; if(blur>.004){ vec2 d=vUv-.5; float k=blur*.075*smoothstep(.05,.7,length(d)); c=vec3(0.); for(int i=0;i<10;i++)c+=texture2DLodEXT(bild,vUv-d*k*float(i)/9.,0.).rgb; c*=.1; } else c=texture2DLodEXT(bild,vUv,0.).rgb;
        float z=texture2DLodEXT(tiefe,vUv,0.).x, d=nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); float un=linse.y>0.?smoothstep(.04,.42,kreis(d)):0.; if(un>0.)c=mix(c,texture2DLodEXT(weich,vUv,0.).rgb,un);
        float l=dot(c,vec3(.299,.587,.114));
        if(aoK>0.&&z<.99999){
          /* vier Nachbarn aus dem halben Bild, der mit passender Tiefe zaehlt */
          vec2 p=vUv/aoT-.5, b=(floor(p)+.5)*aoT, f=fract(p); float dn=min(d/200.,1.); vec2 a0=texture2DLodEXT(ao,b,0.).rg,a1=texture2DLodEXT(ao,b+vec2(aoT.x,0.),0.).rg,a2=texture2DLodEXT(ao,b+vec2(0.,aoT.y),0.).rg,a3=texture2DLodEXT(ao,b+aoT,0.).rg;
          vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y)*(vec4(.0002)+exp(-abs(vec4(a0.g,a1.g,a2.g,a3.g)-dn)*(900./(1.+d*.2)))); float a=dot(w,vec4(a0.r,a1.r,a2.r,a3.r))/dot(w,vec4(1.));
          /* Licht kommt von hellen Flaechen zurueck: dunkles Material wird dunkler als helles */
          a=mix(1.,a,aoK*(1.-un)*(1.-smoothstep(.80,1.25,l))); vec3 m=clamp(c,0.,.85); c*=max(vec3(a),((a*(2.04*m-.33)+(-4.80*m+.64))*a+(2.76*m+.69))*a);
        }
        vec2 s=(vUv*2.-1.)*tang; vec3 blick=normalize(kx*s.x+ky*s.y-kz); float weit=d*length(vec3(s,1.)), sz=dot(blick,sonneR), pha=pow(max(sz,0.),5.);
        if(luft>0.){ float h=max(kamH+blick.y*min(weit,260.)*.5,0.), dk=z>=.99999?520.*exp(-max(blick.y,0.)*9.):max(weit-14.,0.); float u=1.-exp(-dk*luft*(.35+.65*exp(-h*.022))*(1.+1.6*pha)); c=mix(c,mix(luftF,sonneF,pha*.72),u*(1.-.35*un)); }
        c+=texture2DLodEXT(leuchte,vUv,0.).rgb*leuchten;
        c*=vBel;
        /* Schulter: ueber .74 laeuft es weich aus, der hellste Kanal zieht die Farbe Richtung Weiss */
        vec3 x=max(c,0.); float mx=max(x.r,max(x.g,x.b)); if(mx>.74){ float n=.74+.26*(1.-exp(-(mx-.74)/.34)); vec3 g=x*(n/mx); x=mix(g,vec3(n),.30*smoothstep(.95,2.4,mx)); }
        vec3 k=x*x*(3.-2.*x); x=mix(x,k,kontrast);
        float g=dot(x,vec3(.299,.587,.114)); x=mix(vec3(g),x,saett*mix(1.,.94,smoothstep(.55,.95,g)));
        /* Kuehle Schatten, warme Lichter */
        x+=mix(vec3(-.004,.004,.013),vec3(.012,.004,-.012),smoothstep(.10,.72,g))*(1.-.5*nacht);
        if(film>0.){ x=mix(x,x*x*(3.-2.*min(x,1.)),.16*film); x+=mix(vec3(-.014,.003,.020),vec3(.018,.004,-.018),smoothstep(.10,.75,g))*film; }
        vec2 q=vUv-.5; x*=1.-vig*smoothstep(.10,.62,dot(q,q)*1.3);
        gl_FragColor=vec4(clamp(x,0.,1.),1.);
      }`, `varying vec2 vUv; varying float vBel; uniform sampler2D auge; uniform vec4 augeW;
      void main(){ vUv=uv; float l=texture2D(auge,vec2(.5)).r; vBel=l>0.?augeW.w*clamp(pow(augeW.x/max(l,.01),.62),augeW.z,augeW.y):augeW.w; gl_Position=vec4(position.xy,0.,1.); }`);

    const buehne = new T.Scene(), kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), flaeche = new T.Mesh(new T.PlaneGeometry(2, 2), hell); flaeche.frustumCulled = false; buehne.add(flaeche); buehne.autoUpdate = false;
    const gang = (m, nach) => { flaeche.material = m; R.setRenderTarget(nach); R.render(buehne, kam); };

    let Z = null, kaputt = false, geprueft = false, uhrzeit = 0, augeNr = 0, augeNeu = true; const G = new T.Vector2(), VP = new T.Vector3();
    /* Halbe Gleitkommazahlen: 11-Bit-Farben waeren kleiner, geben im Himmel aber Streifen. */
    const rt = (w_, h_, art, tiefe) => { const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, stencilBuffer: false, depthBuffer: !!tiefe, generateMipmaps: false }; if (art !== 'bild') { o.format = T.RGBAFormat; o.type = T.HalfFloatType; } else { o.format = T.RGBAFormat; o.type = T.UnsignedByteType; } return o; };
    function ziel(w_, h_, art, proben, tiefe) {
      const o = rt(w_, h_, art, tiefe), t = proben > 1 && T.WebGLMultisampleRenderTarget ? new T.WebGLMultisampleRenderTarget(w_, h_, o) : new T.WebGLRenderTarget(w_, h_, o); if (proben > 1) t.samples = proben; return t;
    }
    function lege(w_, h_, p) {
      frei(); const halb = [Math.max(2, w_ >> 1), Math.max(2, h_ >> 1)]; Z = { w: w_, h: h_, p, szene: ziel(w_, h_, 'hdr', p, true), eins: ziel(w_, h_, 'bild'), zwei: ziel(w_, h_, 'bild'), ao: [ziel(halb[0], halb[1], 'bild'), ziel(halb[0], halb[1], 'bild')], mip: [], hoch: [], auge: [ziel(1, 1, 'halb'), ziel(1, 1, 'halb')], linse: null };
      Z.szene.depthTexture = new T.DepthTexture(w_, h_, T.UnsignedIntType); let a = w_ >> 2, b = h_ >> 2; for (let i = 0; i < 5; i++) { Z.mip.push(ziel(Math.max(2, a), Math.max(2, b), 'hdr')); if (i < 4) Z.hoch.push(ziel(Math.max(2, a), Math.max(2, b), 'hdr')); a >>= 1; b >>= 1; } augeNeu = true;
    }
    function frei() { if (!Z) return; Z.szene.depthTexture.dispose(); for (const t of [Z.szene, Z.eins, Z.zwei, ...Z.ao, ...Z.mip, ...Z.hoch, ...Z.auge, Z.linse]) if (t) t.dispose(); Z = null; }

    const K = {
      W, an: true, raum: 2, kaputt: () => kaputt, moeglich: () => K.an && !kaputt && F.moeglich(), film: null, blur: 0,
      /* o: { stufe, tag (0..1), sonne (Richtung), sonneF, luftF, dt, film, blur, augeFest, drin } */
      zeichne(szene, kamera, o) {
        R.getDrawingBufferSize(G); const proben = F.proben; if (!Z || Z.w !== G.x || Z.h !== G.y || Z.p !== proben) still(() => lege(G.x, G.y, proben));
        const nacht = 1 - klemm(o.tag === undefined ? 1 : o.tag, 0, 1), n = (p) => misch(p[0], p[1], nacht), aoStufe = o.stufe === 'ultra' ? 2 : o.stufe === 'hoch' ? K.raum : 0;
        try { R.setRenderTarget(Z.szene); R.render(szene, kamera); } catch (e) { R.setRenderTarget(null); throw e; }
        if (!geprueft) { geprueft = true; const gl = R.getContext(), pr = R.properties.get(Z.szene); gl.bindFramebuffer(gl.FRAMEBUFFER, pr.__webglFramebuffer); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { kaputt = true; console.warn('Bildkette aus: kein Bild mit vollem Umfang'); } R.setRenderTarget(null); if (kaputt) { frei(); return false; } }
        const I = R.info.render, calls = I.calls, tri = I.triangles, punkte = I.points, linien = I.lines, auto = R.info.autoReset, sch = R.shadowMap.autoUpdate, nu = R.shadowMap.needsUpdate; R.info.autoReset = false; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
        const T_ = Z.szene.depthTexture;
        if (aoStufe) {
          const m = o.stufe === 'ultra' ? ao14 : ao8, u = m.uniforms; u.tiefe.value = T_; u.texel.value.set(1 / Z.w, 1 / Z.h); u.inv.value.copy(kamera.projectionMatrixInverse); u.proj.value.copy(kamera.projectionMatrix); u.radius.value = W.aoRadius; gang(m, Z.ao[0]);
          glatt.uniforms.bild.value = Z.ao[0].texture; glatt.uniforms.texel.value.set(1 / Z.ao[0].width, 1 / Z.ao[0].height); gang(glatt, Z.ao[1]);
        }
        hell.uniforms.bild.value = Z.szene.texture; hell.uniforms.texel.value.set(1 / Z.w, 1 / Z.h); /* Filmszenen sind mit Scheinwerfern ausgeleuchtet: dort leuchtet nur, was wirklich Lampe ist. */
        const fa = o.film ? klemm(o.film.an || 0, 0, 1) : 0; hell.uniforms.schwelle.value = n(W.schwelle) + W.film.schwelle * fa; gang(hell, Z.mip[0]);
        for (let i = 1; i < 5; i++) { const q = Z.mip[i - 1]; runter.uniforms.bild.value = q.texture; runter.uniforms.texel.value.set(1 / q.width, 1 / q.height); gang(runter, Z.mip[i]); }
        let grob = Z.mip[4]; for (let i = 3; i >= 0; i--) { const u = hoch.uniforms; u.bild.value = Z.mip[i].texture; u.grob.value = grob.texture; u.texel.value.set(1.2 / grob.width, 1.2 / grob.height); u.k.value = .85; gang(hoch, Z.hoch[i]); grob = Z.hoch[i]; }
        /* Auge: nur jedes zweite Bild messen */
        uhrzeit += o.dt || .016; if (augeNeu || uhrzeit > .03) { const a = Z.auge[augeNr], b = Z.auge[1 - augeNr]; messe.uniforms.bild.value = Z.szene.texture; messe.uniforms.alt.value = a.texture; messe.uniforms.k.value = augeNeu || o.schnitt ? 1 : 1 - Math.exp(-uhrzeit * W.auge.tempo); gang(messe, b); augeNr = 1 - augeNr; uhrzeit = 0; augeNeu = false; }
        const e = ende.uniforms, film = o.film || null, linse = film && film.an > 0 && film.staerke > 0; e.nf.value.set(kamera.near, kamera.far); e.linse.value.set(film ? film.fokus : 5, linse ? film.staerke : 0, film ? film.rand : 0); e.film.value = film ? film.an : 0;
        if (linse) { if (!Z.linse) Z.linse = still(() => ziel(Math.max(2, Z.w >> 1), Math.max(2, Z.h >> 1), 'hdr')); const u = matLinse.uniforms; u.bild.value = Z.szene.texture; u.tiefe.value = T_; u.nf.value.copy(e.nf.value); u.linse.value.copy(e.linse.value); u.form.value.set(film.blende * Z.h / Z.w, film.blende); gang(matLinse, Z.linse); e.weich.value = Z.linse.texture; }
        e.bild.value = Z.szene.texture; e.tiefe.value = T_; e.ao.value = Z.ao[1].texture; e.aoT.value.set(1 / Z.ao[1].width, 1 / Z.ao[1].height); e.aoK.value = aoStufe ? n(W.ao) : 0; e.leuchte.value = grob.texture; e.leuchten.value = n(W.leuchten) * misch(1, W.film.leuchten, fa); e.auge.value = Z.auge[augeNr].texture;
        const A = W.auge; if (o.augeFest) e.augeW.value.set(1, 1, 1, o.augeFest); else e.augeW.value.set(misch(n(A.ziel), n(W.film.ziel), fa), misch(n(A.dunkel), n(W.film.dunkel), fa), misch(n(A.hell), n(W.film.hell), fa), 1);
        const M = kamera.matrixWorld.elements; e.kx.value.set(M[0], M[1], M[2]); e.ky.value.set(M[4], M[5], M[6]); e.kz.value.set(M[8], M[9], M[10]); e.tang.value.set(1 / kamera.projectionMatrix.elements[0], 1 / kamera.projectionMatrix.elements[5]); e.kamH.value = Math.max(0, M[13]);
        if (o.sonne) e.sonneR.value.copy(o.sonne).normalize(); if (o.sonneF) e.sonneF.value.copy(o.sonneF); if (o.luftF) e.luftF.value.copy(o.luftF); e.luft.value = o.luft === undefined ? n(W.luft) : o.luft;
        e.kontrast.value = n(W.kontrast); e.saett.value = n(W.saettigung); e.vig.value = W.vignette + .14 * e.film.value; e.blur.value = o.blur || 0; e.nacht.value = nacht; gang(ende, Z.eins);
        /* Kanten glaetten und schaerfen: dieselben Durchgaenge wie vorher (feinbild.js) */
        const k = F.mat.kanten.uniforms, s = F.mat.scharf.uniforms; let fertig = Z.eins; if (proben < 4) { k.bild.value = Z.eins.texture; k.texel.value.set(1 / Z.w, 1 / Z.h); gang(F.mat.kanten, Z.zwei); fertig = Z.zwei; }
        const bx = F.breit(), klein = Z.w < bx; s.bild.value = fertig.texture; s.texel.value.set(1 / Z.w, 1 / Z.h); s.masse.value.set(Z.w, Z.h); s.gross.value = klein ? 1 : 0; s.kraft.value = F.kraft + (klein ? .25 : 0); gang(F.mat.scharf, null);
        R.info.autoReset = auto; R.shadowMap.autoUpdate = sch; R.shadowMap.needsUpdate = nu; I.calls = calls; I.triangles = tri; I.points = punkte; I.lines = linien; return true;
      },
      /* Harter Bildwechsel (Filmschnitt, Ortswechsel): Auge sofort neu */
      schnitt() { augeNeu = true; }, frei, neu() { Z = null; geprueft = false; augeNeu = true; }, stand: () => Z ? { w: Z.w, h: Z.h, proben: Z.p, raum: K.raum } : null, ziele: () => Z,
    };
    window.CITY_BILD312.kette = K; return K;
  }
})();
