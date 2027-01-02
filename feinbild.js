/* ======================= Feinbild =======================
   Kantenglaettung und Schaerfe in eigener Hand. Die eingebaute vierfache
   Glaettung (MSAA) kostete auf einer Laptop-Grafik 11 von 30 ms je Bild;
   der Regler hat deshalb die Aufloesung auf 65 Prozent gesenkt, und alles
   war verwaschen. Hier wird die Szene ohne MSAA in ein eigenes Bild
   gezeichnet, Kanten werden danach in EINEM Durchgang gesucht und
   geglaettet, ein zweiter schaerft und vergroessert (falls die Szene doch
   einmal kleiner gerechnet wird, bleibt der Bildschirm in voller Aufloesung).
   window.CITY_FEINBILD(THREE, renderer) -> { zeichne, faktor, proben, ... }
   ?feinbild=alt schaltet auf den alten Weg. */
(function () {
  'use strict';
  const SEITE = typeof window !== 'undefined' && window.location ? window.location.search : '';
  window.CITY_FEINBILD_AN = !/[?&]feinbild=alt/.test(SEITE);
  window.CITY_FEINBILD = function (T, R, still) {
    /* three.js zieht fuer jedes neue Teil Zufallszahlen; die gehoeren der
       Stadt. still(fn) stellt den Zufall danach wieder her. */
    still = still || ((f) => f()); return still(() => bauen(T, R, still));
  };
  function bauen(T, R, still) {
    if (!window.CITY_FEINBILD_AN || !R.capabilities.isWebGL2) return null;
    const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
    const mat = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    /* Kanten: Helligkeit ringsum, Richtung der Kante, dann an ihr entlang
       beide Enden suchen. Je naeher am Ende, desto staerker wird ueber die
       Kante gemischt (Verfahren FXAA 3.11). Glatte Flaechen steigen nach
       fuenf Proben aus. */
    const kanten = mat({ bild: { value: null }, texel: { value: new T.Vector2() } }, `
      /* Feste Stufe 0: in Schleifen mit Abbruch verweigert Direct3D sonst den Shader */
      #define PROBE(u) texture2DLodEXT(bild,u,0.)
      varying vec2 vUv; uniform sampler2D bild; uniform vec2 texel;
      float hell(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
      float H(vec2 u){ return hell(PROBE(u).rgb); }
      void main(){
        vec3 m=PROBE(vUv).rgb; float lm=hell(m), ln=H(vUv+vec2(0.,texel.y)), ls=H(vUv-vec2(0.,texel.y)), le=H(vUv+vec2(texel.x,0.)), lw=H(vUv-vec2(texel.x,0.));
        float gr=max(lm,max(max(ln,ls),max(le,lw))), kl=min(lm,min(min(ln,ls),min(le,lw))), sp=gr-kl;
        if(sp<max(.030,gr*.115)){ gl_FragColor=vec4(m,1.); return; }
        float lnw=H(vUv+vec2(-texel.x,texel.y)), lne=H(vUv+texel), lsw=H(vUv-texel), lse=H(vUv+vec2(texel.x,-texel.y));
        float ns=ln+ls, ew=le+lw, waag=abs(lnw+lsw-2.*lw)+2.*abs(ns-2.*lm)+abs(lne+lse-2.*le), senk=abs(lnw+lne-2.*ln)+2.*abs(ew-2.*lm)+abs(lsw+lse-2.*ls);
        bool quer=waag>=senk; float a=quer?ls:lw, b=quer?ln:le, ga=abs(a-lm), gb=abs(b-lm), schritt=quer?texel.y:texel.x, mitte;
        if(ga>=gb){ schritt=-schritt; mitte=.5*(a+lm); } else mitte=.5*(b+lm); float g=.25*max(ga,gb);
        vec2 u=vUv; if(quer)u.y+=schritt*.5; else u.x+=schritt*.5; vec2 d=quer?vec2(texel.x,0.):vec2(0.,texel.y), u1=u-d, u2=u+d;
        float e1=H(u1)-mitte, e2=H(u2)-mitte; bool f1=abs(e1)>=g, f2=abs(e2)>=g;
        for(int i=0;i<8;i++){ if(f1&&f2)break; float w=i<4?1.5:i<6?2.5:5.; if(!f1){ u1-=d*w; e1=H(u1)-mitte; f1=abs(e1)>=g; } if(!f2){ u2+=d*w; e2=H(u2)-mitte; f2=abs(e2)>=g; } }
        float d1=quer?vUv.x-u1.x:vUv.y-u1.y, d2=quer?u2.x-vUv.x:u2.y-vUv.y, dm=min(d1,d2); bool unter=lm<mitte, gut=((d1<d2?e1:e2)<0.)!=unter; float v=gut?.5-dm/(d1+d2):0.;
        float weich=(2.*(ns+ew)+lnw+lne+lsw+lse)/12.; float q=smoothstep(0.,1.,clamp(abs(weich-lm)/sp,0.,1.)); v=max(v,q*q*.55);
        vec2 z=vUv; if(quer)z.y+=v*schritt; else z.x+=v*schritt; gl_FragColor=vec4(PROBE(z).rgb,1.);
      }`);
    /* Schaerfen je nach Spielraum: wo es schon hell und dunkel nebeneinander
       gibt, bleibt es, wie es ist (Verfahren CAS). Kleinere Bilder werden
       dabei mit einer Kurve statt linear vergroessert. */
    const scharf = mat({ bild: { value: null }, texel: { value: new T.Vector2() }, masse: { value: new T.Vector2() }, gross: { value: 0 }, kraft: { value: .5 } }, `
      varying vec2 vUv; uniform sampler2D bild; uniform vec2 texel, masse; uniform float gross, kraft;
      vec3 kurve(vec2 uv){
        vec2 p=uv*masse, c=floor(p-.5)+.5, f=p-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, o=w2/w;
        vec2 a=(c-1.)*texel, b=(c+2.)*texel, m=(c+o)*texel;
        vec3 s=texture2D(bild,vec2(m.x,a.y)).rgb*w.x*w0.y+texture2D(bild,vec2(a.x,m.y)).rgb*w0.x*w.y+texture2D(bild,m).rgb*w.x*w.y+texture2D(bild,vec2(b.x,m.y)).rgb*w3.x*w.y+texture2D(bild,vec2(m.x,b.y)).rgb*w.x*w3.y;
        return s/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y);
      }
      void main(){
        vec3 n=texture2D(bild,vUv+vec2(0.,texel.y)).rgb, s=texture2D(bild,vUv-vec2(0.,texel.y)).rgb, o=texture2D(bild,vUv+vec2(texel.x,0.)).rgb, w=texture2D(bild,vUv-vec2(texel.x,0.)).rgb, m=texture2D(bild,vUv).rgb;
        vec3 kl=min(m,min(min(n,s),min(o,w))), gr=max(m,max(max(n,s),max(o,w)));
        if(gross>.5)m=clamp(kurve(vUv),kl,gr);
        vec3 spiel=sqrt(clamp(min(kl,1.-gr)/max(gr,.002),0.,1.)); float k=-min(spiel.g,min(spiel.r,spiel.b)*1.6+.05)*kraft*.2;
        vec3 x=clamp((m+(n+s+o+w)*k)/(1.+4.*k),0.,1.);
        x+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
        gl_FragColor=vec4(x,1.);
      }`);
    const buehne = new T.Scene(), kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), flaeche = new T.Mesh(new T.PlaneGeometry(2, 2), kanten); flaeche.frustumCulled = false; buehne.add(flaeche); buehne.autoUpdate = false;
    const G = new T.Vector2(), voll = R.getDrawingBufferSize.bind(R); let ziel = null, zwei = null, wZ = 0, hZ = 0, pZ = 0, kaputt = false;
    /* ---- Rechenzeit der Grafikkarte ----
       Jedes vierte Bild wird gestoppt. Ohne diese Zahl weiss der Regler nicht,
       wer bremst, und macht das Bild unscharf, obwohl es nichts bringt. */
    let uhr = null, lauf = null, nr = 0; const offen = [];
    const uhrAn = () => { if (uhr === null) { try { uhr = R.getContext().getExtension('EXT_disjoint_timer_query_webgl2') || 0; } catch (e) { uhr = 0; } } if (!uhr || ++nr % 4 || offen.length > 5) return; const g = R.getContext(); lauf = g.createQuery(); g.beginQuery(uhr.TIME_ELAPSED_EXT, lauf); };
    const uhrAus = () => {
      if (!uhr) return; const g = R.getContext(); if (lauf) { g.endQuery(uhr.TIME_ELAPSED_EXT); offen.push([lauf, nr]); lauf = null; }
      while (offen.length) { const q = offen[0][0]; if (!g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) { if (nr - offen[0][1] > 240) { offen.shift(); g.deleteQuery(q); continue; } break; } offen.shift(); const ms = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; g.deleteQuery(q); if (!g.getParameter(uhr.GPU_DISJOINT_EXT) && ms > 0 && ms < 400) { F.gpuZeit = F.gpuZeit ? F.gpuZeit * .8 + ms * .2 : ms; F.messungen++; } }
    };
    /* Einmal am Anfang: kommt eine Farbe heil durch beide Durchgaenge? Lehnt ein
       Treiber einen Shader ab, zeichnet das Spiel ohne Feinbild weiter,
       statt schwarz zu bleiben. */
    let geprueft = false;
    function pruefe() {
      if (typeof R.readRenderTargetPixels !== 'function') return; const n = 8, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = 200; d[i * 4 + 1] = 90; d[i * 4 + 2] = i % n < 4 ? 40 : 160; d[i * 4 + 3] = 255; }
      const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; const r = new T.WebGLRenderTarget(n, n, { depthBuffer: false }), auto = R.info.autoReset, sch = R.shadowMap.autoUpdate, nu = R.shadowMap.needsUpdate, px = new Uint8Array(4); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
      try { for (const m of [kanten, scharf]) { m.uniforms.bild.value = t; m.uniforms.texel.value.set(1 / n, 1 / n); if (m.uniforms.masse) m.uniforms.masse.value.set(n, n); flaeche.material = m; R.setRenderTarget(r); R.render(buehne, kam); R.readRenderTargetPixels(r, 1, 1, 1, 1, px); if (Math.abs(px[0] - 200) > 14 || Math.abs(px[1] - 90) > 14 || Math.abs(px[2] - 40) > 14) kaputt = true; } } catch (e) { kaputt = true; }
      R.setRenderTarget(null); R.info.autoReset = auto; R.shadowMap.autoUpdate = sch; R.shadowMap.needsUpdate = nu; t.dispose(); r.dispose(); if (kaputt) console.warn('Feinbild aus: Shader liefert falsche Farben');
    }
    const F = {
      gpuZeit: 0, messungen: 0, uhrAn, uhrAus, faktor: 1, proben: 0, kraft: .36, an: true,
      /* Alles, was in Bildpunkten rechnet, bekommt die Groesse der Szene. */
      groesse(v) { voll(v); return F.an && !kaputt ? v.set(Math.max(2, Math.floor(v.x * F.faktor)), Math.max(2, Math.floor(v.y * F.faktor))) : v; },
      moeglich: () => F.an && !kaputt, kaputt: () => kaputt, mat: { kanten, scharf }, breit: () => { voll(G); return G.x; },      // fuer bild312.js
      zeichne(szene, kamera) {
        if (!geprueft) { geprueft = true; still(pruefe); if (kaputt) { R.render(szene, kamera); return; } }
        voll(G); const bx = G.x, by = G.y; F.groesse(G);
        if (!ziel || wZ !== G.x || hZ !== G.y || pZ !== F.proben) {
          still(() => { wZ = G.x; hZ = G.y; pZ = F.proben; F.frei(); const art = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type: T.UnsignedByteType, stencilBuffer: false, generateMipmaps: false };
          ziel = pZ > 1 && T.WebGLMultisampleRenderTarget ? new T.WebGLMultisampleRenderTarget(wZ, hZ, art) : new T.WebGLRenderTarget(wZ, hZ, art); if (pZ > 1) ziel.samples = pZ;
          ziel.depthTexture = new T.DepthTexture(wZ, hZ, T.UnsignedIntType); zwei = new T.WebGLRenderTarget(wZ, hZ, Object.assign({ depthBuffer: false }, art)); });
        }
        try { R.setRenderTarget(ziel); R.render(szene, kamera); } catch (e) { R.setRenderTarget(null); throw e; }
        const I = R.info.render, calls = I.calls, tri = I.triangles, punkte = I.points, linien = I.lines, auto = R.info.autoReset, sch = R.shadowMap.autoUpdate, nu = R.shadowMap.needsUpdate; R.info.autoReset = false; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
        if (pZ < 4) { flaeche.material = kanten; kanten.uniforms.bild.value = ziel.texture; kanten.uniforms.texel.value.set(1 / wZ, 1 / hZ); R.setRenderTarget(zwei); R.render(buehne, kam); }
        const u = scharf.uniforms; flaeche.material = scharf; u.bild.value = pZ < 4 ? zwei.texture : ziel.texture; u.texel.value.set(1 / wZ, 1 / hZ); u.masse.value.set(wZ, hZ); u.gross.value = wZ < bx ? 1 : 0; u.kraft.value = F.kraft + (wZ < bx ? .25 : 0); R.setRenderTarget(null); R.render(buehne, kam);
        R.info.autoReset = auto; R.shadowMap.autoUpdate = sch; R.shadowMap.needsUpdate = nu; I.calls = calls; I.triangles = tri; I.points = punkte; I.lines = linien;
      },
      frei() { if (ziel) { ziel.depthTexture.dispose(); ziel.dispose(); zwei.dispose(); ziel = zwei = null; } },
      neu() { geprueft = false; ziel = zwei = null; wZ = 0; offen.length = 0; lauf = null; uhr = null; },
      stand: () => ({ w: wZ, h: hZ, proben: pZ, faktor: +F.faktor.toFixed(2) }),
    };
    R.getDrawingBufferSize = (v) => F.groesse(v); R.feinbild = F;
    return F;
  }
})();
