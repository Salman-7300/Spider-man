/* CITY SWING: Bildaufbereitung und Kampfgefuehl (Prototyp).
   Zwei unabhaengige Teile, beide ohne Spielzustand:
     bild   Szene -> Zwischenbild -> Kontaktschatten, Leuchten, Farbkurve
     kampf  Kamerastoss, Gruppenrahmen, Trefferblitz, Funken, Vibration
   game.js ruft sie an wenigen, mit REGIE markierten Stellen auf.
   Abschalten zum Vergleichen: ?regie=alt oder window.__WEBHERO_REGIE_ALT. */
(function () {
'use strict';
const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
const misch = (a, b, t) => a + (b - a) * t;

/* ================= Alle Stellwerte an einem Ort ================= */
const WERTE = {
  bild: {
    ao: 0.85, aoRadius: 0.75,          // Kontaktschatten: Staerke, Reichweite in Metern
    leuchten: 0.42, leuchtenNacht: 0.80, leuchtSchwelle: 0.86,
    kontrast: 0.26, kontrastNacht: 0.05, heller: 1.05, hellerNacht: 1.22, saettigung: 1.06, vignette: 0.18,
    spiegelLack: 0.42, spiegelGlas: 0.62, spiegelZier: 0.14,
  },
  schatten: { karte: 2048, karteUltra: 2048, karteMittel: 1024, halb: 58, halbMittel: 30, voraus: 26, vorausMittel: 15 },
  kampf: {
    naeher: 1.35, fov: 10.0, versatz: 0.80, tiefer: 0.30, neigung: 0.13,
    gierTempo: 1.25, gierSchulter: 0.40, gierTot: 0.55, ruhe: 0.55, freiBreit: 0.95, freiTempo: 2.3,
    federK: 240, federD: 19,
    //        Stoss(m) Wackeln Zoom(Grad) Blur  Blitz(s) Vibration(m)
    leicht:   { stoss: .130, trauma: .42, zoom: 1.0, blur: 0,   blitz: 0, vib: .022 },
    schwer:   { stoss: .200, trauma: .56, zoom: 2.0, blur: .18, blitz: 0, vib: .034 },
    finisher: { stoss: .300, trauma: .78, zoom: 4.2, blur: .55, blitz: 0, vib: .050 },
    konter:   { stoss: .280, trauma: .74, zoom: 4.8, blur: .60, blitz: 0, vib: .050 },
    block:    { stoss: .070, trauma: .34, zoom: 0.4, blur: 0,   blitz: 0,    vib: .012 },
    selbst:   { stoss: .180, trauma: .60, zoom: 0.0, blur: .12, blitz: 0,    vib: 0 },
  },
};

window.CITY_REGIE = function (T, o) {
  const { renderer, scene, camera } = o;

  /* ================================================================
     BILD
     ================================================================ */
  const gl2 = renderer.capabilities.isWebGL2;
  let ziel = null, klein = [], groesse = new T.Vector2(), breite = 0, hoehe = 0;
  const flaeche = new T.Mesh(new T.PlaneGeometry(2, 2));
  flaeche.frustumCulled = false;
  const buehne = new T.Scene(); buehne.add(flaeche);
  const kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (uniforms, fragmentShader) => new T.ShaderMaterial({
    uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false });

  /* Kontaktschatten aus der Tiefe allein. Halbe Aufloesung, zwoelf Proben,
     die Normale kommt aus den Nachbarpunkten. Weit weg (ab 90 m) aus. */
  const matAO = mat({ tiefe: { value: null }, texel: { value: new T.Vector2() }, inv: { value: new T.Matrix4() },
    proj: { value: new T.Matrix4() }, radius: { value: 1 } }, `
    varying vec2 vUv; uniform sampler2D tiefe; uniform vec2 texel; uniform mat4 inv,proj; uniform float radius;
    /* auf ganze Bildpunkte einrasten, sonst zeigen flache Boeden Streifen */
    vec3 ort(vec2 u){ u=(floor(u/texel+.25)+.5)*texel; vec4 p=inv*vec4(vec3(u,texture2D(tiefe,u).x)*2.-1.,1.); return p.xyz/p.w; }
    float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){
      float z=texture2D(tiefe,vUv).x;
      if(z>=.99999){ gl_FragColor=vec4(1.,1.,1.,1.); return; }
      vec3 p=ort(vUv);
      vec3 r=ort(vUv+vec2(texel.x,0.))-p,l=p-ort(vUv-vec2(texel.x,0.));
      vec3 t=ort(vUv+vec2(0.,texel.y))-p,b=p-ort(vUv-vec2(0.,texel.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float weit=smoothstep(90.,40.,-p.z), summe=0.;
      float s=radius*proj[1][1]*.5/-p.z; s=min(s,.16);
      float w=h(gl_FragCoord.xy)*6.2831;
      for(int i=0;i<12;i++){
        float f=(float(i)+.5)/12.; float a=w+float(i)*2.39996;
        vec2 d=vec2(cos(a),sin(a))*s*sqrt(f); d.x*=proj[0][0]/proj[1][1];
        vec3 v=ort(vUv+d)-p; float vv=dot(v,v);
        summe+=max(0.,dot(v,n)-.02-.0035*-p.z)/(vv+.02)*smoothstep(radius*radius,0.,vv)*sqrt(vv+.02);
      }
      float ao=clamp(1.-summe*weit*2.1/12.*1.6,0.,1.);
      gl_FragColor=vec4(ao,clamp(-p.z/120.,0.,1.),0.,1.);
    }`);
  /* Glaetten quer zur Tiefe: kein Hof um Figuren vor weitem Hintergrund */
  const matGlatt = mat({ bild: { value: null }, schritt: { value: new T.Vector2() } }, `
    varying vec2 vUv; uniform sampler2D bild; uniform vec2 schritt;
    void main(){ vec4 m=texture2D(bild,vUv); float s=m.r,g=1.;
      for(int i=-3;i<=3;i++){ if(i==0)continue; vec4 q=texture2D(bild,vUv+schritt*float(i));
        float w=exp(-abs(q.g-m.g)*260.); s+=q.r*w; g+=w; }
      gl_FragColor=vec4(s/g,m.g,0.,1.); }`);
  const matHell = mat({ bild: { value: null }, texel: { value: new T.Vector2() }, schwelle: { value: .8 } }, `
    varying vec2 vUv; uniform sampler2D bild; uniform vec2 texel; uniform float schwelle;
    vec3 f(vec2 d){ vec3 c=min(texture2D(bild,vUv+d*texel).rgb,vec3(3.)); float l=max(c.r,max(c.g,c.b));
      return c*smoothstep(schwelle,schwelle+.35,l)/(1.+l*.25); }
    void main(){ gl_FragColor=vec4((f(vec2(-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.)))*.25,1.); }`);
  const matWeich = mat({ bild: { value: null }, schritt: { value: new T.Vector2() } }, `
    varying vec2 vUv; uniform sampler2D bild; uniform vec2 schritt;
    void main(){ vec3 c=texture2D(bild,vUv).rgb*.227;
      c+=(texture2D(bild,vUv+schritt*1.3846).rgb+texture2D(bild,vUv-schritt*1.3846).rgb)*.3162;
      c+=(texture2D(bild,vUv+schritt*3.2308).rgb+texture2D(bild,vUv-schritt*3.2308).rgb)*.0703;
      gl_FragColor=vec4(c,1.); }`);
  /* Linse fuer Filmszenen: was nicht im Fokus steht, wird weich. Halbe
     Aufloesung, 26 Proben auf einer Spirale. Scharfes vorn wischt nicht in
     den weichen Hintergrund: jede Probe zaehlt nur so weit, wie sie selbst
     unscharf ist. */
  const TIEFE_GLSL = 'uniform sampler2D tiefe; uniform vec2 nf; uniform vec3 linse; float weite(vec2 u){ float z=texture2D(tiefe,u).x; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); } float kreis(float d){ return clamp(linse.y*(abs(1.-linse.x/d)-linse.z),0.,1.); }';
  const matLinse = mat({ bild: { value: null }, tiefe: { value: null }, nf: { value: new T.Vector2() }, linse: { value: new T.Vector3(5, 0, 0) }, form: { value: new T.Vector2() } }, `
    varying vec2 vUv; uniform sampler2D bild; uniform vec2 form; ${TIEFE_GLSL}
    void main(){
      float dm=weite(vUv), km=kreis(dm); vec3 s=min(texture2D(bild,vUv).rgb,vec3(4.)); float g=1.; float w=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
      for(int i=0;i<26;i++){ float r=sqrt((float(i)+.5)/26.), a=w+float(i)*2.39996; vec2 u=vUv+vec2(cos(a),sin(a))*r*form; float d=weite(u), k=kreis(d); if(d>dm)k=min(k,km*1.4); float f=smoothstep(r-.25,r+.05,k); s+=min(texture2D(bild,u).rgb,vec3(4.))*f; g+=f; }
      gl_FragColor=vec4(s/g,1.); }`);
  const film = { an: 0, fokus: 5, staerke: 0, rand: .12, blende: .012 };
  let linsenBild = null;
  const matEnde = mat({ weich: { value: null }, tiefe: { value: null }, nf: { value: new T.Vector2() }, linse: { value: new T.Vector3(5, 0, 0) }, film: { value: 0 }, bild: { value: null }, ao: { value: null }, hell1: { value: null }, hell2: { value: null },
    aoK: { value: 0 }, leuchten: { value: 0 }, kontrast: { value: 0 }, saett: { value: 1 }, vig: { value: 0 },
    heller: { value: 1 }, blur: { value: 0 }, mitte: { value: new T.Vector2(.5, .5) }, zeit: { value: 0 } }, `
    varying vec2 vUv; uniform sampler2D bild,ao,hell1,hell2,weich; uniform float film; ${TIEFE_GLSL}
    uniform float aoK,leuchten,kontrast,saett,vig,blur,zeit,heller; uniform vec2 mitte;
    void main(){
      vec3 c;
      if(blur>.004){ vec2 d=(vUv-mitte); float k=blur*.075*smoothstep(.05,.7,length(d)); c=vec3(0.);
        for(int i=0;i<10;i++)c+=texture2D(bild,vUv-d*k*float(i)/9.).rgb; c/=10.; }
      else c=texture2D(bild,vUv).rgb;
      float unscharf=linse.y>0.?smoothstep(.04,.42,kreis(weite(vUv))):0.; if(unscharf>0.)c=mix(c,texture2D(weich,vUv).rgb,unscharf);
      float l=dot(c,vec3(.299,.587,.114));
      float a=texture2D(ao,vUv).r;
      // Leuchtendes (Fenster, Reklame, Himmel) bekommt keinen Kontaktschatten.
      c*=mix(1.,a,aoK*(1.-unscharf)*(1.-smoothstep(.72,1.05,l)));
      c+=(texture2D(hell1,vUv).rgb*.6+texture2D(hell2,vUv).rgb*.9)*leuchten;
      c*=heller;
      // Kurve: Schatten satter, Lichter laufen weich aus statt abzureissen.
      vec3 x=max(c,0.); vec3 k=x*x*(3.-2.*min(x,1.));
      x=mix(x,mix(k,x,smoothstep(.75,1.4,x)),kontrast);
      // Weiche Schulter ueber den hellsten Kanal: Gelb bleibt Gelb.
      float sp=max(x.r,max(x.g,x.b)); if(sp>.86)x*=(.86+.14*(1.-exp(-(sp-.86)/.14)))/sp;
      float g=dot(x,vec3(.299,.587,.114));
      x=mix(vec3(g),x,saett);
      x+=mix(vec3(-.004,.002,.014),vec3(.014,.004,-.012),smoothstep(.12,.8,g));
      // Film: kuehle Schatten, warme Lichter, etwas mehr Zeichnung.
      if(film>0.){ x=mix(x,x*x*(3.-2.*min(x,1.)),.16*film); x+=mix(vec3(-.016,.004,.022),vec3(.020,.004,-.020),smoothstep(.10,.75,g))*film; }
      vec2 q=vUv-.5; x*=1.-vig*smoothstep(.12,.62,dot(q,q)*1.35);
      x+=(fract(sin(dot(gl_FragCoord.xy+zeit,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
      gl_FragColor=vec4(x,1.);
    }`);

  function rt(w, h) {
    return new T.WebGLRenderTarget(w, h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter,
      format: T.RGBAFormat, type: gl2 ? T.HalfFloatType : T.UnsignedByteType, depthBuffer: false, stencilBuffer: false });
  }
  function anpassen() {
    renderer.getDrawingBufferSize(groesse);
    if (ziel && groesse.x === breite && groesse.y === hoehe) return;
    breite = groesse.x; hoehe = groesse.y;
    if (ziel) { ziel.depthTexture.dispose(); ziel.dispose(); klein.forEach((k) => k.dispose()); }
    const Art = T.WebGLMultisampleRenderTarget;
    ziel = new Art(breite, hoehe, { minFilter: T.LinearFilter, magFilter: T.LinearFilter,
      format: T.RGBAFormat, type: T.HalfFloatType, stencilBuffer: false });
    ziel.samples = 4;
    ziel.depthTexture = new T.DepthTexture(breite, hoehe, T.UnsignedIntType); if (linsenBild) { linsenBild.dispose(); linsenBild = null; }
    const w = Math.max(2, breite >> 1), h = Math.max(2, hoehe >> 1);
    klein = [rt(w, h), rt(w, h), rt(w >> 1, h >> 1), rt(w >> 1, h >> 1), rt(w >> 3, h >> 3), rt(w >> 3, h >> 3)];
  }
  function gang(m, nach) { flaeche.material = m; renderer.setRenderTarget(nach); renderer.render(buehne, kam); }

  let blurStaerke = 0, bildFehler = !gl2 || !T.WebGLMultisampleRenderTarget;
  const bild = {
    moeglich: () => !bildFehler, film,
    /* stufe: 'hoch' mit Kontaktschatten, 'mittel' ohne */
    zeichne(stufe) {
      const W = WERTE.bild;
      anpassen(); spiegelTakt();
      const altInfo = renderer.info.autoReset, altSchatten = renderer.shadowMap.autoUpdate;
      renderer.setRenderTarget(ziel); renderer.render(scene, camera);
      const kosten = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      renderer.info.autoReset = false; renderer.shadowMap.autoUpdate = false;
      const mitAO = stufe === 'hoch';
      if (mitAO) {
        const u = matAO.uniforms;
        u.tiefe.value = ziel.depthTexture; u.texel.value.set(1 / breite, 1 / hoehe);
        u.inv.value.copy(camera.projectionMatrixInverse); u.proj.value.copy(camera.projectionMatrix);
        u.radius.value = W.aoRadius;
        gang(matAO, klein[0]);
        matGlatt.uniforms.bild.value = klein[0].texture; matGlatt.uniforms.schritt.value.set(2 / breite, 0);
        gang(matGlatt, klein[1]);
        matGlatt.uniforms.bild.value = klein[1].texture; matGlatt.uniforms.schritt.value.set(0, 2 / hoehe);
        gang(matGlatt, klein[0]);
      }
      matHell.uniforms.bild.value = ziel.texture; matHell.uniforms.texel.value.set(1.5 / breite, 1.5 / hoehe);
      matHell.uniforms.schwelle.value = W.leuchtSchwelle;
      gang(matHell, klein[2]);
      for (const [a, b] of [[2, 3], [4, 5]]) {
        const q = klein[a];
        matWeich.uniforms.bild.value = (a === 2 ? klein[2] : klein[2]).texture;
        matWeich.uniforms.schritt.value.set(1 / q.width, 0); gang(matWeich, klein[b]);
        matWeich.uniforms.bild.value = klein[b].texture;
        matWeich.uniforms.schritt.value.set(0, 1 / q.height); gang(matWeich, q);
      }
      const e = matEnde.uniforms, linse = film.an > 0 && film.staerke > 0;
      e.film.value = film.an; e.tiefe.value = ziel.depthTexture; e.nf.value.set(camera.near, camera.far); e.linse.value.set(film.fokus, linse ? film.staerke : 0, film.rand);
      if (linse) {
        if (!linsenBild) linsenBild = rt(Math.max(2, breite >> 1), Math.max(2, hoehe >> 1)); const u = matLinse.uniforms; u.bild.value = ziel.texture; u.tiefe.value = ziel.depthTexture; u.nf.value.copy(e.nf.value); u.linse.value.copy(e.linse.value); u.form.value.set(film.blende * hoehe / breite, film.blende); gang(matLinse, linsenBild); e.weich.value = linsenBild.texture;
      }
      e.bild.value = ziel.texture; e.ao.value = klein[0].texture; e.hell1.value = klein[2].texture; e.hell2.value = klein[4].texture;
      e.aoK.value = mitAO ? W.ao : 0; {
        const tag = o.licht ? klemm(o.licht(), 0, 1) : 1;
        e.leuchten.value = misch(W.leuchtenNacht, W.leuchten, tag); e.kontrast.value = misch(W.kontrastNacht, W.kontrast, tag);
        e.heller.value = misch(W.hellerNacht, W.heller, tag);
      }
      e.saett.value = W.saettigung; e.vig.value = W.vignette + .16 * film.an; e.blur.value = blurStaerke;
      e.zeit.value = (e.zeit.value + 1) % 97;
      gang(matEnde, null);
      renderer.info.autoReset = altInfo; renderer.shadowMap.autoUpdate = altSchatten;
      renderer.info.render.calls = kosten.calls; renderer.info.render.triangles = kosten.triangles;
    },
  };

  /* ---- Spiegelung von Himmel und Kulisse in Lack und Glas ----
     Eine kleine Wuerfelkarte, in der nur Himmel und Fernkulisse stehen
     (eigene Ebene). Neu gezeichnet alle paar Sekunden - die Tageszeit
     laeuft langsam. Kosten: 6 x 128 Bildpunkte Himmel. */
  const EBENE = 7;
  let wuerfel = null, wZiel = null, wZeit = 0, matZeit = 0;
  const gesehen = new WeakSet();
  function spiegeln(m, staerke) {
    if (gesehen.has(m)) return; gesehen.add(m);
    const alt = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.envMap = wZiel.texture; m.reflectivity = staerke; m.combine = T.MixOperation;
    m.onBeforeCompile = function (sh, r) {
      if (alt) alt.call(this, sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_fragment>', `
        #ifdef USE_ENVMAP
          vec3 blickR=normalize(vWorldPosition-cameraPosition);
          vec3 nW=inverseTransformDirection(normal,viewMatrix);
          vec3 rR=reflect(blickR,nW);
          float fr=.05+.95*pow(1.-clamp(dot(-blickR,nW),0.,1.),4.5);
          vec3 umg=textureCube(envMap,vec3(flipEnvMap*rR.x,rR.yz)).rgb;
          float kf=fr*reflectivity;
          outgoingLight=mix(outgoingLight,umg,kf);
          diffuseColor.a=mix(diffuseColor.a,1.,kf*.8);
        #endif`);
    };
    m.customProgramCacheKey = () => key + '|spiegel1';
    m.needsUpdate = true;
  }
  function spiegelTakt() {
    if (!wZiel) {
      wZiel = new T.WebGLCubeRenderTarget(128, { format: T.RGBFormat, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
      wuerfel = new T.CubeCamera(.1, 900, wZiel);
      wuerfel.children.forEach((k) => k.layers.set(EBENE));
    }
    const jetzt = performance.now();
    if (jetzt > matZeit) {
      matZeit = jetzt + 4000;
      scene.traverse((m) => {
        if (m.name === 'Himmel' || /^Skyline /.test(m.name)) m.layers.enable(EBENE);
        if (!m.isMesh) return;
        for (const q of Array.isArray(m.material) ? m.material : [m.material]) {
          if (q && q.isMeshPhongMaterial && q.userData.spiegel && !gesehen.has(q)) { spiegeln(q, q.userData.spiegel); continue; }
          if (!q || !q.isMeshPhongMaterial || gesehen.has(q) || q.map && !q.transparent) continue;
          const glanz = q.shininess || 0;
          if (q.transparent && glanz >= 45) spiegeln(q, WERTE.bild.spiegelGlas);
          else if (!q.transparent && glanz >= 70) spiegeln(q, WERTE.bild.spiegelLack);
          else if (!q.transparent && glanz >= 30 && q.vertexColors) spiegeln(q, WERTE.bild.spiegelZier);
          else gesehen.add(q);
        }
      });
    }
    if (jetzt > wZeit) {
      wZeit = jetzt + 6000;
      const altS = renderer.shadowMap.autoUpdate, altN = scene.background; renderer.shadowMap.autoUpdate = false;
      wuerfel.position.set(camera.position.x, 12, camera.position.z);
      wuerfel.update(renderer, scene);
      renderer.shadowMap.autoUpdate = altS; scene.background = altN;
    }
  }

  /* ---- Schaerfere Sonnenschatten ----
     Statt 180 m Kantenlaenge auf 1024 Punkten (17,6 cm je Punkt) 124 m auf
     2048 (6 cm, sonst 1024 mit 12 cm), nach vorn in die Blickrichtung geschoben. Der Ausschnitt
     rastet auf ganze Schattenpunkte ein, sonst flimmern die Kanten. */
  const sR = new T.Vector3(), sO = new T.Vector3(), sM = new T.Vector3();
  /* Auf "Mittel" reicht der Schatten nur 30 m weit, ist dafuer genauso
     scharf: Haeuser und Baeume werfen ihren ohnehin aus der Stadtkarte. */
  function sonne(sun, richtung, spieler, vorn, ultra, mittel) {
    const S = WERTE.schatten, k = sun.shadow.camera, karte = ultra ? S.karteUltra : mittel ? S.karteMittel : S.karte, halb = mittel ? S.halbMittel : S.halb;
    if (k.right !== halb || sun.shadow.mapSize.x !== karte) {
      k.left = k.bottom = -halb; k.right = k.top = halb; k.updateProjectionMatrix();
      sun.shadow.mapSize.set(karte, karte); sun.shadow.normalBias = .03;
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    sM.copy(spieler).addScaledVector(vorn, (mittel ? S.vorausMittel : S.voraus) * klemm(1 - (spieler.y - 20) / 60, 0, 1));
    sR.set(0, 1, 0).cross(richtung).normalize(); sO.copy(richtung).cross(sR);
    const p = 2 * halb / karte;
    const a = sM.dot(sR), b = sM.dot(sO);
    sM.addScaledVector(sR, Math.round(a / p) * p - a).addScaledVector(sO, Math.round(b / p) * p - b);
    sun.position.copy(sM).addScaledVector(richtung, 150); sun.target.position.copy(sM);
  }

  /* ================================================================
     KAMPF
     ================================================================ */
  const K = WERTE.kampf;
  const stoss = new T.Vector3(), tempo = new T.Vector3(), rechts = new T.Vector3(), vor = new T.Vector3(), h1 = new T.Vector3();
  let trauma = 0, zoom = 0, zoomV = 0, uhr = 0;
  const vib = [];                       // { root, t, dauer, kraft, qx, qz, alt }
  const blitze = [];                    // { netze:[[mesh, normal, hell]], t }
  const hellKopie = new WeakMap();

  /* Weiches Rauschen statt Zufall je Bild: Zufall zittert bei 144 Hz
     schneller als bei 60 und mittelt sich im Auge weg. */
  const zahl = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  function rauschen(t, reihe) {
    const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
    return misch(zahl(i + reihe * 57), zahl(i + 1 + reihe * 57), u);
  }

  /* ---- Aufschlagbild: eigene Zeichnung, Zackenstern und Druckring ---- */
  function leinwand(n, malen) { const c = document.createElement('canvas'); c.width = c.height = n; malen(c.getContext('2d'), n); return new T.CanvasTexture(c); }
  const sternTex = leinwand(256, (g, n) => {
    const m = n / 2; g.translate(m, m);
    const licht = g.createRadialGradient(0, 0, 0, 0, 0, m * .62);
    licht.addColorStop(0, 'rgba(255,255,255,1)'); licht.addColorStop(.22, 'rgba(255,255,255,.75)'); licht.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = licht; g.fillRect(-m, -m, n, n);
    for (let i = 0; i < 17; i++) {
      const w = i / 17 * 6.283 + zahl(i) * .16, l = m * (.5 + .46 * Math.abs(zahl(i + 31))), b = .035 + .035 * Math.abs(zahl(i + 77));
      const v = g.createLinearGradient(0, 0, Math.cos(w) * l, Math.sin(w) * l);
      v.addColorStop(0, 'rgba(255,255,255,.95)'); v.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = v; g.beginPath(); g.moveTo(Math.cos(w - 1.57) * 9, Math.sin(w - 1.57) * 9);
      g.lineTo(Math.cos(w - b * .3) * l, Math.sin(w - b * .3) * l); g.lineTo(Math.cos(w + 1.57) * 9, Math.sin(w + 1.57) * 9); g.fill();
    }
  });
  const ringTex = leinwand(256, (g, n) => {
    const m = n / 2, v = g.createRadialGradient(m, m, m * .62, m, m, m * .98);
    v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(.72, 'rgba(255,255,255,.55)'); v.addColorStop(.86, 'rgba(255,255,255,.95)'); v.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = v; g.fillRect(0, 0, n, n);
  });
  const scheibe = new T.PlaneGeometry(1, 1), bilder = [];
  for (let i = 0; i < 10; i++) {
    const m = new T.Mesh(scheibe, new T.MeshBasicMaterial({ map: i < 6 ? sternTex : ringTex, transparent: true,
      blending: T.AdditiveBlending, depthWrite: false, depthTest: i >= 6, fog: false }));
    m.visible = false; m.renderOrder = 12; m.name = 'Aufschlag'; scene.add(m);
    bilder.push({ m, t: 0, dauer: 1, ring: i >= 6, dreh: 0, gr: 1 });
  }
  /* Funken als Striche in einem Zeichenaufruf, gestreckt entlang der Flugbahn */
  const FN = 90, fP = new Float32Array(FN * 6), fF = new Float32Array(FN * 6);
  const funken = Array.from({ length: FN }, () => ({ t: 0, d: 1, p: new T.Vector3(), v: new T.Vector3(), r: 1, g: 1, b: 1 }));
  const fGeo = new T.BufferGeometry();
  fGeo.setAttribute('position', new T.BufferAttribute(fP, 3).setUsage(T.DynamicDrawUsage));
  fGeo.setAttribute('color', new T.BufferAttribute(fF, 3).setUsage(T.DynamicDrawUsage));
  const fNetz = new T.LineSegments(fGeo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  fNetz.frustumCulled = false; fNetz.visible = false; fNetz.name = 'Trefferfunken'; scene.add(fNetz);
  let fKopf = 0, saat = 1;
  const zf = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };   // nie Math.random: das ist der Stadtstrom

  function aufschlag(p, dx, dz, kraft, farbe) {
    const f = new T.Color(farbe === undefined ? 0xfff0d0 : farbe);
    const s = bilder.find((b) => !b.ring && b.t <= 0) || bilder[0];
    s.t = s.dauer = .10 + .07 * kraft; s.gr = .75 + 1.35 * kraft; s.dreh = zf() * 6.28;
    s.m.position.copy(p); s.m.material.color.copy(f); s.m.visible = true;
    if (kraft > .6) {
      const r = bilder.find((b) => b.ring && b.t <= 0) || bilder[6];
      r.t = r.dauer = .24; r.gr = 1.1 + 2.2 * kraft; r.dreh = 0; r.m.position.copy(p); r.m.material.color.copy(f); r.m.visible = true;
    }
    const n = Math.round(8 + 20 * kraft);
    for (let i = 0; i < n; i++) {
      const q = funken[fKopf]; fKopf = (fKopf + 1) % FN;
      q.t = q.d = .14 + zf() * .22; q.p.copy(p);
      const streu = .95, v = (5 + zf() * 11) * (.65 + .6 * kraft);
      q.v.set(dx + (zf() - .5) * 2 * streu, .25 + zf() * .9, dz + (zf() - .5) * 2 * streu).normalize().multiplyScalar(v);
      q.r = f.r; q.g = f.g * (.7 + .3 * zf()); q.b = f.b * (.45 + .55 * zf());
    }
    fNetz.visible = true;
  }
  function effektTakt(dt) {
    for (const b of bilder) {
      if (b.t <= 0) continue;
      b.t -= dt; if (b.t <= 0) { b.m.visible = false; continue; }
      const u = 1 - b.t / b.dauer, a = 1 - (1 - u) * (1 - u) * (1 - u);
      b.m.quaternion.copy(camera.quaternion); b.m.rotateZ(b.dreh);
      b.m.scale.setScalar(b.gr * (b.ring ? .25 + .75 * a : .55 + .45 * a));
      b.m.material.opacity = b.ring ? .55 * (1 - u) * (1 - u) : 1 - u * u;
    }
    if (!fNetz.visible) return;
    let lebt = false;
    for (let i = 0; i < FN; i++) {
      const q = funken[i], o6 = i * 6;
      if (q.t <= 0) { for (let k = 0; k < 6; k++) fP[o6 + k] = 0; continue; }
      q.t -= dt; lebt = true;
      q.v.y -= 20 * dt; q.v.multiplyScalar(Math.exp(-dt * 3.2)); q.p.addScaledVector(q.v, dt);
      const l = .022, h = klemm(q.t / q.d, 0, 1) * 1.6;
      fP[o6] = q.p.x; fP[o6 + 1] = q.p.y; fP[o6 + 2] = q.p.z;
      fP[o6 + 3] = q.p.x - q.v.x * l; fP[o6 + 4] = q.p.y - q.v.y * l; fP[o6 + 5] = q.p.z - q.v.z * l;
      fF[o6] = q.r * h; fF[o6 + 1] = q.g * h; fF[o6 + 2] = q.b * h; fF[o6 + 3] = fF[o6 + 4] = fF[o6 + 5] = 0;
    }
    fGeo.attributes.position.needsUpdate = fGeo.attributes.color.needsUpdate = true;
    if (!lebt) fNetz.visible = false;
  }

  /* ---- Trefferblitz: zwei, drei Bilder hell ----
     Je Grundmaterial EINE helle Kopie, die Figur leiht sie sich kurz. */
  function blitz(root, dauer) {
    if (!root || !dauer) return;
    for (const b of blitze) if (b.root === root) { b.t = Math.max(b.t, dauer); return; }
    const netze = [];
    root.traverse((m) => {
      if (!m.isSkinnedMesh || !m.visible || Array.isArray(m.material) || !m.material.emissive) return;
      let h = hellKopie.get(m.material);
      if (!h) {
        h = m.material.clone(); h.onBeforeCompile = m.material.onBeforeCompile; h.customProgramCacheKey = m.material.customProgramCacheKey;
        h.emissive = new T.Color(1, .93, .82); h.emissiveIntensity = .30; h.emissiveMap = null; hellKopie.set(m.material, h);
      }
      netze.push([m, m.material, h]); m.material = h;
    });
    if (netze.length) blitze.push({ root, netze, t: dauer });
  }

  /* art: Schluessel aus WERTE.kampf · p: Kontaktpunkt · dx,dz: Schlagrichtung
     e: Getroffener (visual.root) · rest: 1 = volle Effekte, .3 = reduziert */
  function treffer(art, p, dx, dz, e, rest, farbe) {
    const w = K[art] || K.leicht; if (!(rest > 0)) return;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    tempo.x += dx * w.stoss * 26 * rest; tempo.z += dz * w.stoss * 26 * rest; tempo.y -= w.stoss * 5 * rest;
    trauma = Math.min(1, Math.max(trauma * .6, 0) + w.trauma * rest);
    zoomV -= w.zoom * 30 * rest;
    blurStaerke = Math.max(blurStaerke, w.blur * (rest > .9 ? 1 : 0));
    const root = e && e.visual && e.visual.root;
    if (root && w.vib) vib.push({ root, t: .13 + w.vib, dauer: .13 + w.vib, kraft: w.vib * rest, qx: -dz, qz: dx, x: 0, z: 0 });
    if (rest > .9) blitz(root, w.blitz);
    if (p && art !== 'selbst') {
      const kraft = art === 'leicht' ? .34 : art === 'block' ? .25 : art === 'schwer' ? .62 : 1;
      aufschlag(p, dx, dz, kraft * (rest > .9 ? 1 : .6), farbe);
    }
  }

  /* Laeuft mit echter Zeit, nicht mit der angehaltenen Trefferzeit:
     gerade waehrend die Welt steht, muss das Bild arbeiten. */
  function takt(dt, begrenze) {
    dt = Math.min(dt, .05); uhr += dt;
    for (let i = vib.length - 1; i >= 0; i--) {
      const v = vib[i]; v.t -= dt;
      const u = klemm(v.t / v.dauer, 0, 1), a = Math.sin(uhr * 145) * v.kraft * u;
      if (v.t > 0) { v.root.position.x += v.qx * a; v.root.position.z += v.qz * a; } else vib.splice(i, 1);
    }
    for (let i = blitze.length - 1; i >= 0; i--) {
      const b = blitze[i]; b.t -= dt; if (b.t > 0) continue;
      for (const [m, normal, hell] of b.netze) if (m.material === hell) m.material = normal;
      blitze.splice(i, 1);
    }
    effektTakt(dt);
    blurStaerke = blurStaerke > .01 ? blurStaerke * Math.exp(-dt * 9) : 0;
    /* Feder in kleinen Schritten, damit 30 und 144 Hz gleich schwingen */
    const n = Math.max(1, Math.ceil(dt / .006)), s = dt / n;
    for (let i = 0; i < n; i++) {
      tempo.addScaledVector(stoss, -K.federK * s).multiplyScalar(Math.exp(-K.federD * s)); stoss.addScaledVector(tempo, s);
      zoomV += (-K.federK * zoom) * s; zoomV *= Math.exp(-K.federD * s); zoom += zoomV * s;
    }
    trauma = Math.max(0, trauma - dt * 1.9);
    const staerke = trauma * trauma, t = uhr * 23;
    if (stoss.lengthSq() < 1e-7 && staerke < 1e-4 && Math.abs(zoom) < .002) return;
    h1.copy(camera.position);
    rechts.set(1, 0, 0).applyQuaternion(camera.quaternion);
    camera.position.add(stoss).addScaledVector(rechts, rauschen(t, 1) * staerke * .10);
    camera.position.y += rauschen(t, 2) * staerke * .08;
    if (begrenze) begrenze(h1, camera.position);
    const quer = klemm(stoss.dot(rechts), -.3, .3);
    camera.rotateX(rauschen(t, 3) * staerke * .030 + stoss.y * .30);
    camera.rotateY(rauschen(t, 4) * staerke * .030 - quer * .22);
    camera.rotateZ(rauschen(t, 5) * staerke * .045 - quer * .24);
    if (Math.abs(zoom) > .002) { const alt = camera.fov; camera.fov = klemm(alt + zoom, 30, 100); camera.updateProjectionMatrix(); camera.fov = alt; }
    camera.updateMatrixWorld(true);
  }

  /* ---- Gruppenrahmen ----
     Wo stehen die Gegner, die gerade zaehlen? Die Kamera rueckt heran,
     schiebt den Blickpunkt zwischen Held und Gruppe und dreht sich, wenn
     die Maus ruht, langsam so, dass die Gruppe ueber die Schulter im Bild
     steht. Jede Mausbewegung hat sofort Vorrang. */
  const R = { w: 0, x: 0, z: 0, gier: 0, neig: 0, seite: 1, n: 0, weit: 0 };
  function rahmen(dt, a) {
    let sx = 0, sz = 0, sg = 0, n = 0, weit = 0, frei = 0;
    const kx = a.kam ? a.kam.x - a.p.x : 0, kz = a.kam ? a.kam.z - a.p.z : 0, kl = Math.hypot(kx, kz) || 1;
    if (a.an) for (const e of a.gegner) {
      if (e.dead || e.target !== 'player' || e.flieht || e.anWand) continue;
      const dx = e.pos.x - a.p.x, dz = e.pos.z - a.p.z, d = Math.hypot(dx, dz);
      if (d > 8.5 || Math.abs(e.pos.y - a.p.y) > 2.6) continue;
      const g = (e.warnT > 0 || e.attack ? 3.2 : e === a.ziel ? 2.45 : e.boss ? 2.8 : 1) * klemm(1.25 - d / 8.5, .1, 1);
      sx += dx * g; sz += dz * g; sg += g; n++; weit = Math.max(weit, d);
      /* Steht einer zwischen Kamera und Held? Dann weicht die Kamera zur freien Seite aus. */
      const laengs = (dx * kx + dz * kz) / kl, quer = (dx * kz - dz * kx) / kl;
      if (a.kam && laengs > .5 && laengs < kl + .3 && Math.abs(quer) < K.freiBreit) frei -= (quer >= 0 ? 1 : -1) * (1 - Math.abs(quer) / K.freiBreit + .25);
    }
    const an = n ? 1 : 0;
    R.n = n; R.w += (an - R.w) * (1 - Math.exp(-dt * (an ? 3.2 : 1.6)));
    let zx = 0, zz = 0; R.gier = R.neig = 0;
    if (n) {
      sx /= sg; sz /= sg; const l = Math.hypot(sx, sz) || 1, k = Math.min(1, l / 2.4) * K.versatz;
      zx = sx / l * k; zz = sz / l * k;
      if (a.ruhe > K.ruhe && l > .7) {
        const roh = Math.atan2(sx, sz) + Math.PI - a.gier, d = Math.atan2(Math.sin(roh), Math.cos(roh));
        if (Math.abs(d) > .12) R.seite = d > 0 ? 1 : -1;
        const rest = Math.abs(d) - K.gierSchulter;
        if (Math.abs(d) > K.gierTot) R.gier = R.seite * Math.min(rest * 1.6, K.gierTempo) * dt * klemm((a.ruhe - K.ruhe) * 1.5, 0, 1);
        R.neig = (K.neigung - a.neig) * Math.min(1, dt * .9);
      }
      if (frei && a.ruhe > .3) R.gier = klemm(frei, -1, 1) * K.freiTempo * dt;
    }
    const f = 1 - Math.exp(-dt * 4.7);
    const gruppe = klemm((n-1)/3,0,1);
    R.gruppe = (R.gruppe||0)+(gruppe-(R.gruppe||0))*f;
    /* Grosskampf: ab sechs Gegnern geht die Kamera weiter zurueck und hoeher, damit man die Menge sieht. */
    R.masse310 = (R.masse310||0)+(klemm((n-5)/8,0,1)-(R.masse310||0))*(1-Math.exp(-dt*1.6));
    // Bei manueller Steuerung sofort loslassen, sonst Ausweichbewegungen dämpfen.
    R.schwenk = a.ruhe<.24||!n ? 0 : (R.schwenk||0)+(R.gier/Math.max(.001,dt)-(R.schwenk||0))*(1-Math.exp(-dt*7));
    R.gier=R.schwenk*dt;
    R.x += (zx - R.x) * f; R.z += (zz - R.z) * f; R.weit += (weit - R.weit) * f;
    const w = R.w * a.bewegt;
    return { w, dx: R.x * a.bewegt, dz: R.z * a.bewegt, dy: (-K.tiefer+.29*R.gruppe+.55*R.masse310) * w, gier: R.gier * a.bewegt, neig: R.neig * a.bewegt,
      dist: (-K.naeher + .89*R.gruppe + 1.9*R.masse310 + .23 * Math.max(0, R.weit - 2.6)) * w, fov: (-K.fov+4.6*R.gruppe+3*R.masse310) * w };
  }
  /* Ersatz fuer den alten Leuchtring: Parade, Landung, Netzeinschlag */
  function funkeln(p, staerke, farbe) { aufschlag(p, 0, 0, klemm(staerke * .42, .22, .95), farbe); }
  return { bild, blur: () => blurStaerke, sonne, treffer, funkeln, takt, rahmen, WERTE, stand: () => ({ trauma, zoom, stoss: stoss.toArray(), blur: blurStaerke, w: R.w, n: R.n }) };
};
})();
