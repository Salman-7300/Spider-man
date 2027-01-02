/* ======================= KOBALT =======================
   Der Ruestungsheld: fliegt statt zu schwingen.

     Leertaste in der Luft / rechte Maustaste   Triebwerke an
       im Flug: WASD in Blickrichtung, Leertaste steigen, C sinken,
       Shift Turbo, Strg Rolle zur Seite, V Triebwerke aus
     Q halten   Energiestrahl (wird heiss)      Linksklick im Flug: Impuls
     E          Raketen auf bis zu vier Ziele
     T          Schild
     G          Stosswelle, hoch in der Luft: Einschlag nach unten

   Schlaege und Tritte am Boden sind die gewohnten. Aufruf siehe game.js,
   dort leiten heldAktion() und kraftSchritt() hierher.                   */
(function () {
  'use strict';
  const W = { reise: 25, turbo: 47, steig: 13, sink: 15, hoch: 235, strahl: { dps: 62, weit: 62, hitze: .40, kuehl: .34 }, impuls: { dmg: 13, takt: .20 },
    raketen: { zahl: 4, cd: 8.5, dmg: 15, radius: 2.7, weit: 60 }, hagel: { zahl: 12, dmg: 21, radius: 3.0, weit: 48, takt: .10 }, brenn: { dauer: 1.15, tick: 6, sog: 2.6, dmg: 74, radius: 5.4, weit: 46 }, schild: { dauer: 6, cd: 14 }, stoss: { dmg: 15, weit: 5.5, cd: 2.6 }, einschlag: { dmg: 46, weit: 7.5 }, ramme: 32 };

  window.CITY_KOBALT = function (T, o) {
    const p = o.player, G = o.enemies, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => Math.max(a, Math.min(b, v));
    const K = { flug: false, u: 0, roll: 0, strahl: { an: false, t: 0, hitze: 0, zu: false }, impulsCd: 0, seite: 1, raketen: [], raketenCd: 0, schild: 0, schildCd: 0, schildHieb: 0, absorbiert: 0, stossCd: 0, sturz: null, dash: null, zeit: 0, schub: 0,
      zaehler: { start: 0, landung: 0, strahl: 0, impuls: 0, raketen: 0, treffer: 0, schild: 0, stoss: 0, einschlag: 0, ramme: 0 } };
    const tmp = V(), tmp2 = V(), tmp3 = V(), hoch = V(0, 1, 0), lebt = (e) => e && !e.dead && !e.gehalten && !e.unsichtbar && e.pos;
    const an = () => o.ist() && !p.dead;

    /* ======================= Zeichnen ======================= */
    const g = new T.Group(); g.name = 'Kobalt'; g.visible = false; o.szene.add(g);
    const uZ = { value: 0 };
    const feuer = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { z: uZ },
      vertexShader: 'varying float h;varying vec3 q;void main(){h=uv.y;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float z;varying float h;varying vec3 q;void main(){float f=.75+.25*sin(z*61.+h*23.)*sin(z*37.+q.x*90.);float k=pow(1.-h,1.5)*f;vec3 c=mix(vec3(1.,.36,.05),vec3(1.,.93,.75),pow(1.-h,3.));gl_FragColor=vec4(c*k*1.5,1.);}' });
    const kegel = new T.ConeGeometry(1, 1, 14, 5, true); kegel.translate(0, .5, 0);
    const duesen = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(kegel, feuer); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; g.add(m); duesen.push(m); }
    /* Strahl: heller Kern im weichen Mantel */
    const strahlMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { z: uZ, a: { value: 1 }, l: { value: 10 } },
      vertexShader: 'varying vec2 u;varying vec3 n,v,x;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);x=normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.));v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      /* Auch laengs gesehen hell: Blickwinkel zur Achse herausrechnen */
      fragmentShader: 'uniform float z,a,l;varying vec2 u;varying vec3 n,v,x;void main(){vec3 q=normalize(v);float r=clamp(abs(dot(normalize(n),q))/max(.06,length(cross(normalize(x),q))),0.,1.);float w=.8+.2*sin(u.y*l*5.-z*70.)+.12*sin(u.x*25.+z*40.);vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.95,.82),pow(r,2.2));gl_FragColor=vec4(c*pow(r,1.4)*w*a*1.35,1.);}' });
    const zyl = new T.CylinderGeometry(1, 1, 1, 14, 1, true); zyl.translate(0, .5, 0);
    const zylM = zyl.clone(); const strahl = new T.Mesh(zyl, strahlMat); strahl.frustumCulled = false; strahl.renderOrder = 7; strahl.visible = false; g.add(strahl);
    /* Mantel um den Strahl: breites Gluehen, durch das Ringe zum Ziel laufen */
    const mantelMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { z: uZ, a: { value: 1 }, l: { value: 10 } }, vertexShader: strahlMat.vertexShader,
      fragmentShader: 'uniform float z,a,l;varying vec2 u;varying vec3 n,v,x;void main(){vec3 q=normalize(v);float r=clamp(abs(dot(normalize(n),q))/max(.06,length(cross(normalize(x),q))),0.,1.);float d=u.y*l;float ring=exp(-pow((fract(d*.42-z*5.2)-.5)*7.,2.));float dreh=.5+.5*sin(u.x*12.566+d*2.6-z*26.);float s=pow(r,2.6)*(.16+.75*ring+.24*dreh);gl_FragColor=vec4(mix(vec3(1.,.30,.05),vec3(1.,.74,.36),ring)*s*a,1.);}' });
    const mantel = new T.Mesh(zylM, mantelMat), strahl2 = new T.Mesh(zyl, strahlMat), mantel2 = new T.Mesh(zylM, mantelMat); for (const m of [mantel, strahl2, mantel2]) { m.frustumCulled = false; m.renderOrder = 7; m.visible = false; g.add(m); }
    /* Sterne: Muendungsfeuer an den Haenden, Glut am Einschlag. Immer zur Kamera gedreht. */
    const sternMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { z: uZ, a: { value: 1 }, k: { value: 6 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float z,a,k;varying vec2 u;void main(){float r=length(u);if(r>1.)discard;float w=atan(u.y,u.x);float s=pow(.5+.5*cos(w*k+z*9.),7.)+pow(.5+.5*cos(w*(k-1.)-z*14.),9.);float b=exp(-r*r*16.)*1.7+exp(-r*4.2)*(.30+s*.85)*(1.-r);vec3 c=mix(vec3(1.,.34,.06),vec3(1.,.95,.82),smoothstep(.35,1.3,b));gl_FragColor=vec4(c*b*a,1.);}' });
    const sterne = [0, 1, 2].map((i) => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), sternMat()); m.material.uniforms.k.value = [6, 6, 9][i]; m.visible = false; m.frustumCulled = false; m.renderOrder = 8; g.add(m); return m; });
    /* Lichtschein und Brandspur auf dem Boden (keine echte Lampe, die wuerde alle Farben neu berechnen) */
    const scheinMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 u;void main(){float r=length(u);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.48,.16)*pow(1.-r,2.2)*a,1.);}' });
    const schein = new T.Mesh(new T.PlaneGeometry(2, 2), scheinMat); schein.rotation.x = -Math.PI / 2; schein.visible = false; schein.renderOrder = 5; g.add(schein);
    const NB = 48, brandG = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -3,
      vertexShader: 'attribute float alt;varying vec2 u;varying float t;void main(){u=uv*2.-1.;t=alt;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u;varying float t;void main(){float r=length(u);if(r>1.||t>=1.)discard;float k=smoothstep(1.,.25,r);float glut=k*k*pow(max(0.,1.-t*3.2),2.);gl_FragColor=vec4(vec3(1.,.42,.09)*glut*1.5,k*.62*(1.-smoothstep(.55,1.,t)));}' }), NB); const brandAlt = new Float32Array(NB).fill(1); brandG.geometry.setAttribute('alt', new T.InstancedBufferAttribute(brandAlt, 1).setUsage(T.DynamicDrawUsage)); brandG.frustumCulled = false; brandG.renderOrder = 4; brandG.visible = false; g.add(brandG);
    let bn = 0; const bM = new T.Matrix4(), bL = V(1e9, 0, 0); function brand(ort, gr) { if (bL.distanceTo(ort) < .22) return; bL.copy(ort); const i = bn++ % NB, s = gr * (.8 + Math.random() * .5); bM.makeScale(s, 1, s); bM.setPosition(ort.x, ort.y + .02, ort.z); brandG.setMatrixAt(i, bM); brandG.instanceMatrix.needsUpdate = true; brandAlt[i] = 0; }
    function brandTakt(dt) { let l = false; for (let i = 0; i < NB; i++) if (brandAlt[i] < 1) { brandAlt[i] = Math.min(1, brandAlt[i] + dt / 5); l = true; } brandG.visible = l; if (l) brandG.geometry.attributes.alt.needsUpdate = true; return l; }
    /* Zielklammern auf den Gegnern, die eine Rakete verfolgt */
    const klammerMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { z: uZ }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float z;varying vec2 u;void main(){vec2 a=abs(u);float m=max(a.x,a.y),r=min(a.x,a.y);float e=step(.80,m)*step(m,.93)*step(.46,r);float p=exp(-dot(u,u)*160.);if(e+p<.05)discard;gl_FragColor=vec4(1.,.62,.20,(e+p)*(.65+.35*sin(z*22.)));}' });
    const klammern = []; for (let i = 0; i < 8; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), klammerMat); m.visible = false; m.frustumCulled = false; m.renderOrder = 28; g.add(m); klammern.push(m); }
    /* Schild aus Sechsecken */
    const schildMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { z: uZ, a: { value: 0 }, hieb: { value: 0 } },
      vertexShader: 'varying vec3 q,n,v;void main(){q=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: `uniform float z,a,hieb;varying vec3 q,n,v;
        float hex(vec2 p){p*=vec2(1.,.57735);vec2 r=vec2(1.,1.)*.5;vec2 s=vec2(1.,.57735);p.y/=.57735;vec2 h=vec2(1.,1.732);vec2 A=mod(p,h)-h*.5,B=mod(p-h*.5,h)-h*.5;vec2 c=dot(A,A)<dot(B,B)?A:B;c=abs(c);return .5-max(dot(c,normalize(vec2(1.,1.732))),c.x);}
        void main(){vec3 d=normalize(q);float rand=pow(1.-abs(dot(normalize(n),normalize(v))),2.3);vec2 k=vec2(atan(d.x,d.z)*3.6,d.y*4.4);float e=smoothstep(.055,.0,hex(k));float w=.5+.5*sin(d.y*9.-z*5.);
          vec3 c=vec3(1.,.62,.18);gl_FragColor=vec4(c*(rand*.72+e*(.15+.20*w+1.4*hieb)+.03+hieb*.25)*a,1.);}` });
    const schild = new T.Mesh(new T.SphereGeometry(1.22, 36, 24), schildMat); schild.visible = false; schild.renderOrder = 8; g.add(schild);
    /* Wellen: flacher Ring am Boden und Kugelschale */
    const wellen = []; for (let i = 0; i < 4; i++) {
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, f: { value: new T.Color(1, .55, .15) } },
        vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform float t;uniform vec3 f;varying vec2 u;void main(){float r=length(u);float a=exp(-pow(abs((r-t*.92)*(9.+6.*t)),2.))*(1.-t);a+=.35*(1.-t)*(1.-t)*smoothstep(t,0.,r);if(r>1.)discard;gl_FragColor=vec4(f*a*1.6,1.);}' });
      const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.rotation.x = -Math.PI / 2; q.visible = false; q.renderOrder = 6; g.add(q); wellen.push({ q, m, t: 9, dauer: .5 }); }
    function welle(ort, weit, dauer, farbe) { const w = wellen.find((q) => q.t >= q.dauer) || wellen[0]; w.t = 0; w.dauer = dauer || .5; w.q.position.set(ort.x, ort.y + .06, ort.z); w.q.scale.setScalar(weit); w.m.uniforms.f.value.setHex(farbe || 0xff9a35); w.q.visible = true; }
    const blitze = []; for (let i = 0; i < 5; i++) { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, s: { value: 1 } }, vertexShader: 'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float t,s;varying vec3 n,v;void main(){float r=abs(dot(normalize(n),normalize(v)));vec3 c=mix(vec3(1.,.25,.03),vec3(1.,.92,.7),pow(r,1.5)*(1.-t));gl_FragColor=vec4(c*pow(r,1.2+3.*t)*(1.-t)*(1.-t)*1.9*s,1.);}' }); const q = new T.Mesh(new T.SphereGeometry(1, 18, 12), m); q.visible = false; q.renderOrder = 7; g.add(q); blitze.push({ q, m, t: 9, r: 2 }); }
    function blitz(ort, r, hell) { const b = blitze.find((q) => q.t >= 1) || blitze[0]; b.t = 0; b.m.uniforms.s.value = hell || .8; b.r = r; b.q.position.copy(ort); b.q.scale.setScalar(r * .35); b.m.uniforms.t.value = 0; b.q.visible = true; }
    /* Teilchen: Funken (hell) und Rauch (dunkel) in einem Punktnetz */
    const N = 420, tp = new Float32Array(N * 3), tf = new Float32Array(N * 4), ts = new Float32Array(N), teil = []; let tn = 0;
    for (let i = 0; i < N; i++) teil.push({ t: 1, d: 1, v: V(), s: 0, f: [1, 1, 1], rauch: false });
    const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(tp, 3).setUsage(T.DynamicDrawUsage)); tg.setAttribute('farbe', new T.BufferAttribute(tf, 4).setUsage(T.DynamicDrawUsage)); tg.setAttribute('gross', new T.BufferAttribute(ts, 1).setUsage(T.DynamicDrawUsage));
    const punkte = new T.Points(tg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 farbe;attribute float gross;varying vec4 f;void main(){f=farbe;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(gross*620./max(.4,-m.z),0.,120.);}',
      fragmentShader: 'varying vec4 f;void main(){float r=length(gl_PointCoord*2.-1.);float a=smoothstep(1.,0.,r);gl_FragColor=vec4(f.rgb*a*a,f.a*a);}' })); punkte.frustumCulled = false; punkte.renderOrder = 7; g.add(punkte);
    function funke(ort, v, s, d, f, rauch) { const i = tn++ % N, q = teil[i]; q.t = 0; q.d = d; q.v.copy(v); q.s = s; q.f = f; q.rauch = !!rauch; tp[i * 3] = ort.x; tp[i * 3 + 1] = ort.y; tp[i * 3 + 2] = ort.z; }
    const zu = () => Math.random() * 2 - 1;
    function teilchenTakt(dt) {
      let lebend = false; const hellR = .35 * (o.hell ? o.hell() : 1);
      for (let i = 0; i < N; i++) { const q = teil[i]; if (q.t >= 1) { ts[i] = 0; tf[i * 4] = tf[i * 4 + 1] = tf[i * 4 + 2] = tf[i * 4 + 3] = 0; continue; } lebend = true; q.t = Math.min(1, q.t + dt / q.d); const a = 1 - q.t;
        tp[i * 3] += q.v.x * dt; tp[i * 3 + 1] += q.v.y * dt; tp[i * 3 + 2] += q.v.z * dt; if (q.rauch) { q.v.multiplyScalar(1 - 2 * dt); ts[i] = q.s * (.5 + 1.6 * q.t); tf[i * 4] = q.f[0] * a * hellR; tf[i * 4 + 1] = q.f[1] * a * hellR; tf[i * 4 + 2] = q.f[2] * a * hellR; tf[i * 4 + 3] = a * a * .42; }
        else { q.v.y -= 9 * dt; ts[i] = q.s * a; tf[i * 4] = q.f[0] * a; tf[i * 4 + 1] = q.f[1] * a; tf[i * 4 + 2] = q.f[2] * a; tf[i * 4 + 3] = 0; } }
      punkte.visible = lebend; if (lebend) { tg.attributes.position.needsUpdate = tg.attributes.farbe.needsUpdate = tg.attributes.gross.needsUpdate = true; }
      return lebend;
    }
    /* Raketen: kleiner Koerper mit Flamme */
    const rk = new T.CylinderGeometry(.035, .045, .34, 8); rk.rotateX(Math.PI / 2); const rn = new T.ConeGeometry(.036, .11, 8); rn.rotateX(Math.PI / 2); rn.translate(0, 0, .22);
    const rm = new T.MeshStandardMaterial({ color: 0xd9dde2, roughness: .5, metalness: .1 }), rm2 = new T.MeshStandardMaterial({ color: 0x1c4fa8, roughness: .5, metalness: .1 }), hinten = kegel.clone(); hinten.rotateX(-Math.PI / 2); hinten.scale(.043, .043, .45); hinten.translate(0, 0, -.16);
    const vorrat = []; for (let i = 0; i < 16; i++) { const q = new T.Group(); q.add(new T.Mesh(rk, rm), new T.Mesh(rn, rm2), new T.Mesh(hinten, feuer)); q.visible = false; g.add(q); vorrat.push(q); }

    /* ======================= Klang ======================= */
    const S = o.SFX, klang = {
      start() { S.noise(.5, .22, 0, { tp: 900 }); S.tone(70, .5, 'sawtooth', .10, 3.2); S.noise(.25, .10, 2400); },
      aus() { S.tone(220, .35, 'sawtooth', .06, .3); S.noise(.2, .08, 0, { tp: 700 }); },
      kratz() { S.noise(.20, .16, 1500); S.tone(150 + Math.random() * 60, .14, 'sawtooth', .035, .6); },
      landung(h) { if (S.ton && S.ton('koerper', { v: .35 + .4 * h, rate: .8 })) { S.ton('blech', { v: .10 + .2 * h, rate: .7 }); if (h > .6) S.ton('wucht', { v: .6 * h }); return; } S.tone(72, .32, 'sine', .26 + .2 * h, .45); S.noise(.22, .16 + .1 * h, 0, { tp: 520 }); S.noise(.1, .10, 2600); },
      impuls() { S.tone(880, .13, 'square', .05, .35); S.tone(320, .16, 'sawtooth', .07, .4); S.noise(.07, .07, 3000); },
      strahlAn() { S.tone(180, .3, 'sawtooth', .08, 3.5); S.noise(.18, .08, 1800); },
      rakete(i) { S.noise(.45, .13, 1100, { bei: i * .09 }); S.tone(260, .3, 'sawtooth', .05, 2.2, { bei: i * .09 }); },
      knall() { if (S.ton && S.ton('knall', { v: .72 })) return; S.tone(64, .5, 'sine', .34, .5); S.noise(.5, .30, 0, { tp: 900 }); S.noise(.16, .14, 2200); },
      schild() { S.tone(300, .4, 'sine', .11, 2.4); S.tone(452, .5, 'triangle', .07, 1.7); }, hieb() { S.tone(620, .16, 'triangle', .12, .6); S.noise(.06, .07, 3500); }, schildAus() { S.tone(620, .3, 'sine', .08, .4); },
      stoss() { S.tone(110, .4, 'sawtooth', .16, .35); S.noise(.3, .2, 0, { tp: 1300 }); }, leer() { S.tone(140, .09, 'square', .04, .8); } };
    /* Dauerton der Triebwerke: Rauschen durch einen Tiefpass */
    let brumm = null;
    function brummen(kraft, strahlAn) {
      const c = S.kontext && S.kontext(); if (!c || !S.ausgang) return;
      if (!brumm) { if (kraft < .02) return; const l = c.sampleRate, b = c.createBuffer(1, l * 2, l), d = b.getChannelData(0); let x = 0; for (let i = 0; i < d.length; i++) { x = x * .985 + (Math.random() * 2 - 1) * .18; d[i] = x; } const q = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(), y = c.createOscillator(), yv = c.createGain(); q.buffer = b; q.loop = true; f.type = 'lowpass'; f.frequency.value = 400; v.gain.value = 0; y.type = 'sawtooth'; y.frequency.value = 118; yv.gain.value = 0; q.connect(f); f.connect(v); y.connect(yv); const z = S.ausgang(); v.connect(z); yv.connect(z); q.start(); y.start(); brumm = { f, v, y, yv }; }
      const t = c.currentTime, l = S.pegel(); brumm.v.gain.setTargetAtTime(kraft * .34 * l, t, .07); brumm.f.frequency.setTargetAtTime(260 + 1500 * kraft * kraft, t, .1); brumm.yv.gain.setTargetAtTime(strahlAn ? .055 * l : 0, t, .03); brumm.y.frequency.setTargetAtTime(150 + 70 * K.strahl.hitze, t, .1);
    }

    /* ======================= Treffen ======================= */
    function stosse(e, x, z, kraft, steig) { if (o.wucht && o.wucht(e, x, z, kraft, steig)) return; const f = 1 - ((e.typ && e.typ.standfest) || 0) * .35; if (e.boss) { e.vel.x += x * kraft * .18; e.vel.z += z * kraft * .18; return; } e.vel.set(x * kraft * f, steig, z * kraft * f); if (!e.dead) { e.geworfen = Math.max(e.geworfen || 0, K.schwer && steig > 2 ? 1.2 : .9); e.staggerT = Math.max(e.staggerT || 0, 1.25); } }
    function flaeche(ort, weit, dmg, kraft, steig) {
      let n = 0; for (const e of G.slice()) { if (!lebt(e)) continue; const dx = e.pos.x - ort.x, dz = e.pos.z - ort.z, dy = e.pos.y + .9 - ort.y, d = Math.hypot(dx, dz), D = Math.hypot(dx, dy * .8, dz); if (D > weit) continue; const s = 1 - .55 * D / weit, l = d || 1; if (e.nieder) e.iFrames = 0; o.brichAb(e); o.schaden(e, dmg * s, 'kick'); if (!(o.schlag310 && o.schlag310.welle(e, dx / l, dz / l, kraft * (.4 + .6 * s), steig * (.6 + .4 * s), D))) stosse(e, dx / l, dz / l, kraft * s, steig * (.6 + .4 * s)); n++; }
      K.zaehler.treffer += n; return n;
    }
    /* Blick der Kamera als Strahl; das beste Ziel nahe an der Mitte */
    const blick = V(), von = V();
    function blickHolen() { o.kamera.getWorldDirection(blick); von.copy(o.kamera.position); }
    function besteZiele(zahl, weit, min) {
      blickHolen(); const l = [];
      for (const e of G) { if (!lebt(e) || e.anWand) continue; tmp.set(e.pos.x - von.x, e.pos.y + 1 - von.y, e.pos.z - von.z); const d = tmp.length(); if (e.pos.distanceTo(p.pos) > weit) continue; const c = tmp.dot(blick) / (d || 1); if (c < min) continue; l.push([c - d * .0012, e]); }
      return l.sort((a, b) => b[0] - a[0]).slice(0, zahl).map((q) => q[1]);
    }
    function zielPunkt(weit, min) {
      const e = besteZiele(1, weit, min)[0]; if (e && o.frei(p.pos.x, p.pos.y + 1.3, p.pos.z, e.pos.x, e.pos.y + 1.1, e.pos.z)) return { e, ort: V(e.pos.x, e.pos.y + 1.12 * ((e.typ && e.typ.groesse) || 1), e.pos.z) };
      const w = o.wagenZiel && o.wagenZiel(weit, min - .02); if (w) return { e: null, wagen: w.c, ort: w.ort };
      blickHolen(); const vorn = klemm(tmp.set(p.pos.x - von.x, p.pos.y + 1.2 - von.y, p.pos.z - von.z).dot(blick) + .4, 0, 9); von.addScaledVector(blick, vorn); const ende = von.clone().addScaledVector(blick, weit + 6), f = o.trifft(von, ende); return { e: null, ort: von.clone().lerp(ende, Math.min(1, f)) };
    }

    /* ---- Impuls: kurzer Schuss aus der Hand ---- */
    const impulse = []; for (let i = 0; i < 12; i++) { const m = new T.Mesh(zyl, strahlMat); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; g.add(m); impulse.push({ m, t: 9 }); }
    function impuls() {
      if (K.impulsCd > 0) return true; K.impulsCd = W.impuls.takt; K.seite = -K.seite; const hand = K.seite > 0 ? 'L' : 'R', z = zielPunkt(46, .955); o.hand(tmp, hand); zeige(z.ort, hand);
      const q = impulse.find((i) => i.t >= 1) || impulse[0]; q.t = 0; q.r = .10; q.a = tmp.clone(); q.b = z.ort.clone(); klang.impuls(); K.zaehler.impuls++; treffLicht(z.ort, 1); blitz(z.ort, .85, .7); q.stern = .11; if(!z.e&&!z.wagen)o.materialTreffer?.(z.ort,2); if (o.wagenTreffer) o.wagenTreffer(z.ort, .9, .26);
      if (z.e) { o.schaden(z.e, W.impuls.dmg, 'punch'); z.e.staggerT = Math.max(z.e.staggerT || 0, .35); tmp2.copy(z.ort).sub(tmp).setY(0).normalize(); if (!z.e.boss) { z.e.vel.x += tmp2.x * 3.2; z.e.vel.z += tmp2.z * 3.2; } K.zaehler.treffer++; }
      return true;
    }
    function treffLicht(ort, s) { o.funken(ort, s, 0xffb35a); for (let i = 0; i < 5; i++) funke(ort, tmp3.set(zu() * 5, 1 + Math.random() * 4, zu() * 5), .035 + Math.random() * .03, .25 + Math.random() * .25, [1, .62, .22]); }
    /* Arm auf ein Ziel richten - am Boden und im Schwebeflug */
    function zeige(ort, hand) { K.arm = { ort: ort.clone(), hand, t: .22 }; }

    /* ---- Strahl ---- */
    const treffEnde = V(); let strahlTakt = 0;
    function strahlTaktung(dt) {
      const Z = K.strahl, will = Z.will && an() && !Z.zu && !(p.hitT > .1);
      if (will && !Z.an) { Z.an = true; Z.t = 0; klang.strahlAn(); K.zaehler.strahl++; }
      if (!will && Z.an) Z.an = false;
      if (Z.an) {
        Z.t += dt; Z.hitze = Math.min(1, Z.hitze + dt * W.strahl.hitze); if (Z.hitze >= 1) { Z.zu = true; Z.an = false; klang.aus(); o.popup('Strahl überhitzt'); }
        const z = zielPunkt(W.strahl.weit, .972), folge = Z.t < .05 ? 1 : 1 - Math.exp(-dt * 16); if (folge === 1) treffEnde.copy(z.ort); else treffEnde.lerp(z.ort, folge);
        Z.e = z.e; zeige(treffEnde, 'R'); K.arm.t = .22; if (!K.flug && p.onGround) p.facing = Math.atan2(treffEnde.x - p.pos.x, treffEnde.z - p.pos.z);
        strahlTakt -= dt; if (strahlTakt <= 0) { strahlTakt = .10; treffLicht(treffEnde, .55); if(!z.e&&!z.wagen)o.materialTreffer?.(z.ort,1); if (o.wagenTreffer) o.wagenTreffer(treffEnde, 1.1, .15,'laser'); const by = o.boden(treffEnde.x, treffEnde.z, treffEnde.y + .4); if (!z.e && Math.abs(treffEnde.y - by) < .3) { brand(V(treffEnde.x, by, treffEnde.z), .75); if (Math.random() < .5) funke(treffEnde, tmp3.set(zu() * .5, 1.4, zu() * .5), .28, .9, [.40, .37, .35], true); }
          for (const e of G.slice()) { if (!lebt(e) || Math.hypot(e.pos.x - treffEnde.x, e.pos.z - treffEnde.z) > 1.0 || Math.abs(e.pos.y + 1 - treffEnde.y) > 1.3) continue; o.schaden(e, W.strahl.dps * .10, 'punch'); K.zaehler.treffer++; o.brichAb(e); e.staggerT = Math.max(e.staggerT || 0, .30); if (!e.boss) { const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1; e.vel.x += dx / l * 1.6; e.vel.z += dz / l * 1.6; if (e.dead) stosse(e, dx / l, dz / l, 11, 4.5); } } }
        o.ruck(.018);
      } else { Z.hitze = Math.max(0, Z.hitze - dt * W.strahl.kuehl); if (Z.zu && Z.hitze < .25) Z.zu = false; }
    }

    /* ---- Raketen ---- */
    // Die Schächte folgen den Schultergelenken auch beim Fliegen. Der Deckel
    // dreht zuerst auf, die Rakete wird angehoben, dann zündet der Motor.
    const pods=[], lack=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.43});
    // Starre Bauteile pro Seite zusammenfassen. Nur der Deckel bewegt sich.
    function gehause(decke,s) {
      const pos=[],rgb=[];
      function teil(form,x,y,z,f){
        const g=form.index?form.toNonIndexed():form;
        const a=g.attributes.position,c=new T.Color(f).convertSRGBToLinear();
        for(let i=0;i<a.count;i++){pos.push(x+a.getX(i),y+a.getY(i),z+a.getZ(i));rgb.push(c.r,c.g,c.b)}
        if(g!==form)g.dispose();form.dispose();
      }
      function panzer(w,h,t,r,y,f){
        const a=w/2,b=t/2,profil=new T.Shape();
        profil.moveTo(-a+r,-b);profil.lineTo(a-r,-b);profil.lineTo(a,-b+r);profil.lineTo(a,b-r);
        profil.lineTo(a-r,b);profil.lineTo(-a+r,b);profil.lineTo(-a,b-r);profil.lineTo(-a,-b+r);profil.closePath();
        const q=new T.ExtrudeGeometry(profil,{depth:h,bevelSegments:1,bevelSize:.004,bevelThickness:.004});
        q.rotateX(-Math.PI/2);teil(q,0,y,0,f);
      }
      if(decke){
        panzer(.18,.016,.218,.033,0,0x3569be);
        panzer(.089,.006,.187,.021,.022,0xd3e0ef);
        panzer(.056,.009,.169,.018,.028,0x173568);
        for(let i=-1;i<=1;i++)teil(new T.BoxGeometry(.033,.006,.012),0,.041,i*.03,0x62e6ff);
      }else{
        panzer(.151,.073,.19,.029,-.10,0x283952);
        panzer(.172,.095,.212,.025,-.054,0x19479b);
        panzer(.18,.008,.216,.031,.040,0xc0cddb);
        panzer(.153,.006,.186,.025,.054,0x101a2d);
        teil(new T.CylinderGeometry(.062,.065,.012,12),0,.064,0,0x98b9d1);
        teil(new T.CylinderGeometry(.054,.054,.013,12),0,.066,0,0x080e21);
        for(let i=-1;i<=1;i++)teil(new T.BoxGeometry(.009,.051,.016),s*.09,0,i*.032,0x83a9e0);
        for(let i=-1;i<=1;i+=2)teil(new T.BoxGeometry(.094,.014,.006),0,.018,i*.112,0x6ce7ff);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
      return new T.Mesh(geo,lack);
    }
    // Die Hülse fährt erst nach der Entriegelung durch die geöffnete Klappe.
    const huelse=new T.CylinderGeometry(.051,.052,.095,12,1,true);
    const huelsenMat=new T.MeshStandardMaterial({color:0x60889c,metalness:.63,roughness:.32,side:T.DoubleSide});
    let schachtZeit=0, hub=0;
    for(const s of [-1,1]){
      const root=gehause(false,s),klappe=new T.Group(),deckel=gehause(true,s);
      root.add(klappe);g.add(root);klappe.add(deckel);
      klappe.position.set(.096*s,.076,0);deckel.position.x=-.096*s;
      const lauf=new T.Mesh(huelse,huelsenMat);lauf.visible=false;root.add(lauf);
      root.visible=false;pods.push({root,klappe,s,lauf,kick:0});
    }

    const schulterAchse=V(),lot=V(),bug=V(),punkt=V(),basis=new T.Matrix4(),austritt=V();
    function schacht(dt,v){
      schachtZeit-=dt;
      hub=klemm(hub+dt*(schachtZeit>0?5.45:-3.8),0,1);
      const glatt=hub*hub*(3-2*hub);
      const an=o.ist() && !p.dead && !!v?.knochen;
      // Die Haltung aus den beiden Oberarmköpfen und dem Brustkorb ableiten.
      // Die Arme dürfen ausholen, ohne die Schulterplatten zu verdrehen.
      const k=v?.knochen;
      const rig=an && k.leftarm && k.rightarm && k.neck && k.spine2;
      if(rig){
        k.leftarm.getWorldPosition(schulterAchse).sub(k.rightarm.getWorldPosition(punkt)).normalize();
        k.neck.getWorldPosition(lot).sub(k.spine2.getWorldPosition(punkt)).normalize();
        bug.crossVectors(schulterAchse,lot).normalize();lot.crossVectors(bug,schulterAchse).normalize();
        basis.makeBasis(schulterAchse,lot,bug);
      }
      for(const fach of pods){
        const {root,s,klappe,lauf}=fach;
        fach.kick=Math.max(0,fach.kick-dt*6.2);
        root.visible=an && (hub>0 || !K.flug && p.state==='ground');
        if(!root.visible)continue;
        const b=v.knochen[s>0?'leftarm':'rightarm'];
        if(!b){root.visible=false;continue}
        b.getWorldPosition(root.position);
        const mass=K.schwer?1.26:1;
        if(rig){
          root.position.addScaledVector(schulterAchse,s*.032*mass)
            .addScaledVector(lot,(.071+.02*glatt)*mass)
            .addScaledVector(bug,-.035*mass);
          root.quaternion.setFromRotationMatrix(basis);
          root.rotateZ(-s*.205*(1-glatt));root.rotateX(-.07);
        }else{root.position.y+=.078*mass;root.rotation.set(0,p.facing,0)}
        root.scale.set((.735+.045*glatt)*mass,(.51+.13*glatt)*mass,.82*mass);
        const entriegelt=klemm((hub-.12)/.88,0,1), offen=entriegelt*entriegelt*(3-2*entriegelt);
        klappe.position.y=.076+.026*klemm(hub/.18,0,1);
        klappe.rotation.z=-s*offen*2.01;
        const u193=klemm((offen-.47)/.53,0,1),aus=u193*u193*(3-2*u193);
        lauf.visible=aus>.02;
        lauf.position.y=.02+.094*aus-.034*fach.kick*aus;
        root.rotateX(.115*fach.kick*fach.kick);
        root.position.addScaledVector(lot,-.018*fach.kick*fach.kick);
      }
      K.schacht=hub;
    }
    function raketen() {
      if (K.raketenCd > 0) { klang.leer(); return true; }
      const markiert = (o.marken ? o.marken() : []).filter((e) => lebt(e) && !e.anWand && e.pos.distanceTo(p.pos) < W.raketen.weit * 1.5).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos)).slice(0, W.raketen.zahl), ziele = markiert.concat(besteZiele(W.raketen.zahl, W.raketen.weit, .55).filter((e) => markiert.indexOf(e) < 0)).slice(0, W.raketen.zahl), wg = o.wagenZiel && o.wagenZiel(W.raketen.weit + 20, .72); if (wg) ziele.unshift(wagenZiel(wg.c)); if (!ziele.length) { /* niemand da: Sie fliegen dorthin, wohin er schaut */ const z = zielPunkt(W.raketen.weit, .999); if (z.ort && z.ort.distanceTo(p.pos) > 5 && z.ort.distanceTo(p.pos) < W.raketen.weit - 2) ziele.push({ fest: true, dead: false, pos: V(z.ort.x, z.ort.y - 1, z.ort.z) }); } if (!ziele.length) { o.popup('Kein Ziel für die Raketen'); klang.leer(); K.raketenCd = .5; return true; }
      K.raketenCd = W.raketen.cd; K.zaehler.raketen++; for (let i = 0; i < W.raketen.zahl; i++) abschuss(ziele[i % ziele.length], i, -i * .09, W.raketen.dmg, W.raketen.radius);
      return true;
    }
    /* Ein Fluchtwagen als Ziel: sieht fuer die Rakete aus wie ein Gegner */
    const wagenZiel = (c) => ({ wagen: c, pos: c.mesh.position, get dead() { return !c.flucht || c.aus; } });
    function abschuss(e, i, t, dmg, radius, direkt=false) {
      const q = vorrat.find((r) => !r.visible); if (!q) return; const y = p.facing, lx = Math.cos(y), lz = -Math.sin(y), s = i % 2 ? -1 : 1, innen = o.innen && o.innen(); q.visible = true; q.position.set(p.pos.x + lx * s * .24, p.pos.y + (K.schwer ? 1.68 : 1.45), p.pos.z + lz * s * .24);
      if(!direkt){
        t-=.32;schachtZeit=Math.max(schachtZeit,.28-t);
        for(const m of q.children)m.visible=false;
      }
      K.raketen.push({ q, e, t, dmg, radius, schacht:!direkt, v: innen ? V(lx * s * 3 + Math.sin(y) * 9, 1.2, lz * s * 3 + Math.cos(y) * 9) : V(lx * s * (2.5 + i % 5) - Math.sin(y) * 2, 10 + i % 5 * 1.3, lz * s * (2.5 + i % 5) - Math.cos(y) * 2), s, ph: i * 1.7 }); if(direkt)klang.rakete(0);
    }
    function raketenTakt(dt) {
      for (let i = K.raketen.length - 1; i >= 0; i--) {
        const r = K.raketen[i]; r.t += dt;
        if (r.schacht) {
          const fach=pods[r.s>0?1:0],pod=fach.root;
          if (!pod.visible) {
            for(const m of r.q.children)m.visible=true;
            r.q.visible=false;K.raketen.splice(i,1);continue;
          }
          r.q.position.copy(pod.position);
          const u=klemm(1+r.t/.16,0,1);
          austritt.set(0,1,0).applyQuaternion(pod.quaternion);
          const heben=u*u*(3-2*u);
          r.q.position.addScaledVector(austritt,Math.max(.065,fach.lauf.position.y+.035)*pod.scale.y+.173*heben);
          r.q.quaternion.copy(pod.quaternion);r.q.rotateX(-Math.PI/2);
          r.q.scale.set(1,1,Math.max(.001,heben));
          r.q.children[0].visible=r.q.children[1].visible=u>0;
          if (r.t<0)continue;
          r.q.children[2].visible=true; r.schacht=false; fach.kick=1; klang.rakete(0);
          blitz(r.q.position,.16,.34);
        }
        if (!lebt(r.e)) { let b = null, d = 22; for (const e of G) if (lebt(e)) { const a = e.pos.distanceTo(r.q.position); if (a < d) { d = a; b = e; } } r.e = b; }
        const tempo = (13 + Math.min(27, r.t * 40)) * (r.schnell || 1), alt = tmp3.copy(r.q.position);
        if (r.e && r.t > .16) { tmp.set(r.e.pos.x - alt.x, r.e.pos.y + 1 - alt.y, r.e.pos.z - alt.z); const d = tmp.length(); tmp.multiplyScalar(1 / (d || 1)); tmp.x += Math.sin(r.t * 9 + r.ph) * .10; tmp.y += Math.cos(r.t * 8 + r.ph) * .08; tmp2.copy(r.v).normalize().lerp(tmp, Math.min(1, dt * (5 + r.t * 14))).normalize(); r.v.copy(tmp2).multiplyScalar(tempo); if (d < 1.3) { knall(i); continue; } }
        else r.v.multiplyScalar(1 + dt * 1.2);
        r.q.position.addScaledVector(r.v, dt); r.q.lookAt(tmp2.copy(r.q.position).add(r.v)); funke(alt, tmp2.set(zu() * .4, .3, zu() * .4), .24, .85, [.80, .76, .72], true); if (Math.random() < .6) funke(alt, tmp2.set(zu(), zu(), zu()), .05, .28, [1, .55, .18]);
        if (r.t > .12 && (o.trifft(alt, r.q.position) < 1 || r.q.position.y < o.boden(r.q.position.x, r.q.position.z, r.q.position.y + .5) + .05) || r.t > 4) knall(i);
      }
    }
    function knall(i) {
      const r = K.raketen[i], ort = r.q.position.clone(); r.q.visible = false; K.raketen.splice(i, 1); explosion(ort, r.radius, r.dmg);
    }
    function explosion(ort, weit, dmg) {
      blitz(ort, weit * .62); const y = o.boden(ort.x, ort.z, ort.y + .6); if (ort.y - y < 2.5) { welle(V(ort.x, y, ort.z), weit * 1.1, .42); o.staub(V(ort.x, y, ort.z), 1.3); }
      for (let i = 0; i < 18; i++) funke(ort, tmp2.set(zu() * 9, 2 + Math.random() * 8, zu() * 9), .05 + Math.random() * .06, .4 + Math.random() * .5, [1, .55 + Math.random() * .3, .18]);
      for (let i = 0; i < 7; i++) funke(ort, tmp2.set(zu() * 2.4, 1 + Math.random() * 2, zu() * 2.4), .55, .9 + Math.random() * .5, [.42, .38, .35], true);
      flaeche(ort, weit, dmg, 9.5, 5.6); if (o.wagenTreffer) o.wagenTreffer(ort, weit * .6, .55, 'rakete'); if (ort.y - y < .8) for (let i = 0; i < 3; i++) { bL.x = 1e9; brand(V(ort.x + zu() * .5, y, ort.z + zu() * .5), 1.3 + weit * .25); } klang.knall(); const d = ort.distanceTo(o.kamera.position); o.ruck(klemm(.42 - d * .012, 0, .3));
    }

    /* ---- Stosswelle und Einschlag ---- */
    function stoss(gross) {
      if (K.stossCd > 0 && !gross) { klang.leer(); return true; }
      if (K.flug && !gross && p.pos.y - o.boden(p.pos.x, p.pos.z, p.pos.y) > 5) { K.sturz = { t: 0 }; K.stossCd = W.stoss.cd; klang.start(); return true; }
      K.stossCd = W.stoss.cd; K.zaehler.stoss++; const ort = V(p.pos.x, p.pos.y, p.pos.z), w = W.stoss.weit * (gross ? 1.5 : 1); welle(ort, w * 1.15, .5); blitz(tmp.set(p.pos.x, p.pos.y + 1, p.pos.z), 2.3, .34); ort.y += .9; const n = flaeche(ort, w, W.stoss.dmg * (gross ? 1.8 : 1), 13, 5.2); if (o.wagenTreffer) o.wagenTreffer(ort, w * .75, gross ? 1.1 : .8, 'stoss', true); klang.stoss(); o.ruck(.16); if (n) o.halt(.05); p.iFrames = Math.max(p.iFrames || 0, .3); K.streck = .3; return true;
    }

    /* ---- Taste 2: Brennpunkt ----
       Beide Haende richten einen Strahl auf denselben Punkt. Dort waechst
       eine Glutkugel, zieht Gegner heran und platzt am Ende. */
    function brennStart() {
      const nah = besteZiele(1, W.brenn.weit, .55)[0], z = nah && o.frei(p.pos.x, p.pos.y + 1.3, p.pos.z, nah.pos.x, nah.pos.y + 1.1, nah.pos.z) ? { e: nah, ort: V(nah.pos.x, nah.pos.y + 1.1, nah.pos.z) } : zielPunkt(W.brenn.weit, .90); K.brenn = { t: 0, e: z.e, wagen: z.wagen, ort: z.ort.clone(), takt: 0, ein: 0 }; p.attack = null; p.iFrames = Math.max(p.iFrames || 0, W.brenn.dauer + .4); if (!K.flug) { p.vel.x *= .2; p.vel.z *= .2; p.facing = Math.atan2(z.ort.x - p.pos.x, z.ort.z - p.pos.z); } K.zaehler.brenn = (K.zaehler.brenn || 0) + 1; klang.strahlAn(); S.tone(90, W.brenn.dauer, 'sawtooth', .10, 4.5);
    }
    function brennTakt(dt) {
      const B = K.brenn; if (!B) return; if (p.dead || !o.ist()) { K.brenn = null; return; } B.t += dt; B.ein = Math.min(1, B.ein + dt / .14); const f = klemm(B.t / W.brenn.dauer, 0, 1);
      if (B.wagen && B.wagen.mesh) B.ort.set(B.wagen.mesh.position.x, B.wagen.mesh.position.y + .9, B.wagen.mesh.position.z); else if (B.e && lebt(B.e)) B.ort.lerp(tmp.set(B.e.pos.x, B.e.pos.y + 1.1, B.e.pos.z), 1 - Math.exp(-dt * 12));
      p.facing = Math.atan2(B.ort.x - p.pos.x, B.ort.z - p.pos.z); if (!K.flug && p.onGround) { p.vel.x = p.vel.z = 0; }
      if ((B.takt -= dt) <= 0) { B.takt = .1; treffLicht(B.ort, .8); o.materialTreffer?.(B.ort,2); if (o.wagenTreffer) o.wagenTreffer(B.ort, 1.4, .3);
        for (const e of G.slice()) { if (!lebt(e)) continue; const dx = B.ort.x - e.pos.x, dz = B.ort.z - e.pos.z, d = Math.hypot(dx, dz); if (d > 6 || Math.abs(e.pos.y + 1 - B.ort.y) > 3) continue; o.brichAb(e); e.staggerT = Math.max(e.staggerT || 0, .5); if (!e.boss && d > .7) { e.vel.x = dx / d * W.brenn.sog; e.vel.z = dz / d * W.brenn.sog; } if (d < 1.7) o.schaden(e, W.brenn.tick, 'punch'); } }
      o.ruck(.03 + .06 * f);
      if (f >= 1) { const ort = B.ort.clone(); K.brenn = null; K.brennAus = .16; explosion(ort, W.brenn.radius, W.brenn.dmg); blitz(ort, 4.4, 1); if (o.wagenTreffer) { o.wagenTreffer(ort, 3, 1, 'kern'); } o.ruck(.4); o.halt(.09); }
    }
    /* ---- Taste 3: Raketenhagel: viele kleine Raketen auf alle ringsum ---- */
    function hagelZiele() { const l = G.filter((e) => lebt(e) && !e.anWand && e.pos.distanceTo(p.pos) < W.hagel.weit && o.frei(p.pos.x, p.pos.y + 2.2, p.pos.z, e.pos.x, e.pos.y + 1.2, e.pos.z)).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos)).slice(0, 8), w = o.wagenZiel && o.wagenZiel(W.hagel.weit + 20, .4); if (w) l.unshift(wagenZiel(w.c)); return l; }
    function hagelStart() { const l = hagelZiele(); K.zaehler.hagel = (K.zaehler.hagel || 0) + 1; p.iFrames = Math.max(p.iFrames || 0, .8); for (let i = 0; i < W.hagel.zahl; i++) abschuss(l[i % l.length], i, -i * W.hagel.takt, W.hagel.dmg, W.hagel.radius); klang.start(); o.ruck(.2); }
    /* ---- Taste 1: Reparatur ---- */
    function reparatur() { o.heilen(); K.schildCd = Math.min(K.schildCd, 1.5); K.strahl.hitze = 0; K.strahl.zu = false; K.rep = 1; klang.schild(); }
    K.fokus = [{ name: 'Reparatur', kosten: 1, nein: () => o.voll(), tun: reparatur }, { name: 'Brennpunkt', kosten: 1, nein: () => K.brenn ? 'Läuft schon' : null, tun: brennStart }, { name: 'Raketenhagel', kurz: 'Hagel', kosten: 2, nein: () => hagelZiele().length ? null : 'Kein Gegner in Reichweite', tun: hagelStart }];
    K.worte = [[/Stoppe es mit drei Treffern – Rammen zählt/, 'Drei Treffer mit Strahl (Q), Raketen (E) oder Turbo hinein'], [/ein Netz \(Q\) hält ihn fest/, 'dein Strahl (Q) stoppt ihn'], [/Netz oder Schlag/, 'Strahl oder Schlag'], [/Netz \(Q\)/g, 'Strahl (Q)'], [/^🕸️ /, '✋ '], [/an die Wand netzen/, 'mit Raketen (E) umwerfen']];

    /* ---- Schild ---- */
    function schildAn() { if (K.schild > 0) { K.schild = Math.min(K.schild, .25); return true; } if (K.schildCd > 0) { klang.leer(); o.popup('Schild lädt noch ' + Math.ceil(K.schildCd) + ' s'); return true; } K.schild = W.schild.dauer; K.schildCd = W.schild.cd; K.absorbiert = 0; K.zaehler.schild++; klang.schild(); return true; }
    /* In einer Filmszene stoert die Schildkugel: sie faellt ohne Stosswelle weg */
    K.filmBeginnt = function () { K.schild = 0; K.absorbiert = 0; K.schildHieb = 0; schild.visible = false; };
    K.schutz = function (dmg) { if (!an() || K.schild <= 0) return false; K.absorbiert += dmg; K.schildHieb = 1; klang.hieb(); return true; };

    /* ======================= Fliegen ======================= */
    function start(schub) {
      if (K.flug || !an() || o.gesperrt()) return false; K.flug = true; K.bremsflug=0;K.bogen195=0;p.flug = true; p.state = 'air'; p.onGround = false; p.gleiten = false; p.attack = null; p.luftDreh = null; p.luftSalto = 0; p.zip = null; p.sprungPuffer = 0; p.rollT = 0; p.sturz = null; p.jumps = 2; K.ein = 0; K.sturz = null; K.dash = null; K.schub = 1;
      p.vel.y = Math.max(p.vel.y, schub || 6.5); K.zaehler.start++; klang.start(); const y = o.boden(p.pos.x, p.pos.z, p.pos.y); if (p.pos.y - y < 3) { welle(V(p.pos.x, y, p.pos.z), 1.7, .4, 0xb07a42); o.staub(V(p.pos.x, y, p.pos.z), .9); } return true;
    }
    function ende(landen) { if (!K.flug) return; K.flug = false; p.flug = false; K.sturz = null; K.dash = null; K.auslauf = K.haltung ? .22 : 0; if (!landen) { klang.aus(); p.state = 'air'; } }
    K.start = start; K.ende = ende;
    /* Gegner im Flug packen, an die Wand druecken, fallen lassen (packen311.js) */
    const PK = window.CITY_PACKEN311 && o.griff311 ? window.CITY_PACKEN311(T, K, o, { lebt, ziele: besteZiele, ziel: zielPunkt, funke, blitz, welle, klang }) : null; K.packt = PK;
    const ZIEL = V(), alt = V();
    K.schritt = function (dt) {
      if (!K.flug) return false; if (!an() || o.gesperrt()) { ende(false); return false; }
      const T_ = o.tasten, d = o.eingabe(), kam = o.kam(), hebt = T_.Space || o.schwungKnopf(), senkt = T_.KeyC || T_.KeyX, turbo = o.turbo(), fx = -Math.sin(kam.gier), fz = -Math.cos(kam.gier);
      let vor = 0, seit = 0; if (d) { vor = d.x * fx + d.z * fz; seit = d.x * -fz + d.z * fx; }
      const n = klemm(kam.neig - .17, -1.2, 1.2), nick = Math.abs(n) < .09 ? 0 : n - Math.sign(n) * .09, tempo = turbo && d ? W.turbo : W.reise;
      ZIEL.set(0, 0, 0); if (d) { ZIEL.set(d.x, 0, d.z).multiplyScalar(tempo * (1 - Math.abs(vor) * (1 - Math.cos(nick)))); ZIEL.y = -Math.sin(nick) * tempo * vor; }
      if (hebt) ZIEL.y += W.steig * (turbo ? 1.5 : 1); if (senkt) ZIEL.y -= W.sink * (turbo ? 1.5 : 1); if (p.pos.y > W.hoch - 6) ZIEL.y = Math.min(ZIEL.y, W.hoch - p.pos.y);
      K.strahl.an && !turbo && ZIEL.multiplyScalar(.55);
      // Abbremsen beginnt am Brustpanzer. Erst danach klappen die Stiefel nach vorn.
      const speed195=Math.hypot(p.vel.x,p.vel.z);
      const stopp=klemm((speed195-Math.hypot(ZIEL.x,ZIEL.z))/19,0,1);
      K.bremsflug+= (stopp-K.bremsflug)*(1-Math.exp(-dt*11));
      K.bogen195+=(K.roll-K.bogen195)*(1-Math.exp(-dt*5.5));
      const traege = d ? (turbo ? 2.3 : 3.1) : 2.7, last = PK && PK.an && PK.an.ph !== 'hin' ? PK.an.e : null; if (last) ZIEL.multiplyScalar(last.boss || last.typ && last.typ.koloss ? .58 : .9); const fuehrt = PK ? PK.lenke(dt, hebt, senkt, d, turbo) : null, anWand = !!(PK && PK.an && PK.an.ph === 'wand'); if (!fuehrt) p.vel.lerp(ZIEL, 1 - Math.exp(-dt * traege));
      if (K.dash) { K.dash.t -= dt; p.vel.x += K.dash.x * 95 * dt; p.vel.z += K.dash.z * 95 * dt; if (K.dash.t <= 0) K.dash = null; }
      if (K.sturz) { K.sturz.t += dt; p.vel.set(p.vel.x * .9, Math.max(-52, p.vel.y - 170 * dt), p.vel.z * .9); p.iFrames = Math.max(p.iFrames || 0, .2); if (K.sturz.t > 5) K.sturz = null; }
      /* bewegen, in Schritten von hoechstens 35 cm */
      const weg = p.vel.length() * dt, teile = Math.max(1, Math.ceil(weg / .35)), h = dt / teile; let gelandet = false; const wucht = -p.vel.y, schnell = Math.hypot(p.vel.x, p.vel.z);
      for (let i = 0; i < teile && !gelandet; i++) {
        alt.copy(p.pos); p.pos.addScaledVector(p.vel, h); p.onGround = false; o.koerper(p, alt.y); const y = o.boden(p.pos.x, p.pos.z, alt.y + .4);
        if (p.pos.y <= y + .02) { p.pos.y = y; p.onGround = true; } if (p.onGround && !(hebt && p.vel.y >= 0)) gelandet = true;
      }
      o.grenzen();
      if (p.wall) p.wall = null;
      if (gelandet) return landung(wucht, schnell, dt);
      /* Gegner rammen */
      if (weg / dt > 18 && o.wagenTreffer && o.wagenTreffer(tmp.set(p.pos.x, p.pos.y + .6, p.pos.z), .9, 1) && !((K.wagenT || 0) > K.zeit)) { K.wagenT = K.zeit + 1; treffLicht(tmp.clone(), 1.4); blitz(tmp, 1.4, .7); klang.landung(.7); o.halt(.07); o.ruck(.26); p.vel.multiplyScalar(.45); }
      if (weg / dt > 21) for (const e of G.slice()) { if (!lebt(e) || e.ein310 || Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) > 1.5 || Math.abs(e.pos.y + .3 - p.pos.y) > 1.7 || (e.rammT || 0) > K.zeit) continue; e.rammT = K.zeit + 1.2; o.brichAb(e); o.schaden(e, W.ramme, 'kick'); const l = Math.hypot(p.vel.x, p.vel.z) || 1; stosse(e, p.vel.x / l, p.vel.z / l, 15, 6); treffLicht(tmp.set(e.pos.x, e.pos.y + 1, e.pos.z).clone(), 1.3); klang.landung(.5); o.halt(.06); o.ruck(.2); K.zaehler.ramme++; }
      /* Haltung: schweben oder liegend fliegen */
      const hv = Math.hypot(p.vel.x, p.vel.z), ganz = Math.hypot(hv, p.vel.y > 0 || p.vel.y < -24 ? p.vel.y : 0), liegt = klemm((ganz - 8) / 13, 0, 1) * (o.traegt && o.traegt() ? .30 : anWand ? 0 : K.strahl.an || K.arm && !turbo ? .25 : 1); K.u += (liegt - K.u) * (1 - Math.exp(-dt * 5));
      const zielB = K.strahl.an || K.arm && hv < 14 ? Math.atan2((K.arm ? K.arm.ort.x : treffEnde.x) - p.pos.x, (K.arm ? K.arm.ort.z : treffEnde.z) - p.pos.z) : hv > 3 ? Math.atan2(p.vel.x, p.vel.z) : Math.atan2(fx, fz), dreh = anWand || fuehrt ? 0 : Math.atan2(Math.sin(zielB - p.facing), Math.cos(zielB - p.facing));
      p.facing += dreh * (1 - Math.exp(-dt * (hv > 3 ? 7 : 4.5))); K.roll += (klemm(-dreh * 1.5, -.9, .9) * K.u + (K.dash ? 0 : 0) - K.roll) * (1 - Math.exp(-dt * 6));
      K.steig = Math.atan2(p.vel.y > -24 && hv < 6 ? Math.max(p.vel.y, 0) : p.vel.y, Math.max(2, hv)); K.schub += ((d || hebt ? (turbo ? 1 : .72) : .42) - K.schub) * (1 - Math.exp(-dt * 7)); K.ein = Math.min(1, (K.ein || 0) + dt / .20);
      p.state = 'air'; p.anim = 'idle'; p.wallInfo = null; for (const t of ['attackCd', 'iFrames', 'hurtCd', 'regenCd', 'hitT', 'landT', 'comboTimer']) if (p[t] > 0) p[t] -= dt;
      return true;
    };
    function landung(wucht, schnell, dt) {
      const y = V(p.pos.x, p.pos.y, p.pos.z), hart = klemm((wucht - 7) / 30, 0, 1), sturz = !!K.sturz; if (PK && PK.an) PK.boden(sturz); ende(true); p.state = 'ground'; p.onGround = true; p.jumps = 0; p.vel.y = 0; K.zaehler.landung++;
      if (sturz) { K.zaehler.einschlag++; welle(y, W.einschlag.weit * 1.2, .7); blitz(tmp.set(y.x, y.y + .4, y.z), 3); o.staub(y, 2.4); o.bruch(y, 1.1); const z = y.clone(); z.y += .6; flaeche(z, W.einschlag.weit, W.einschlag.dmg, 13, 6.6); if (o.wagenTreffer) o.wagenTreffer(z, W.einschlag.weit * .75, 1, 'wucht', true); klang.knall(); klang.landung(1); o.ruck(.42); o.halt(.08); p.iFrames = Math.max(p.iFrames || 0, .5); p.vel.set(0, 0, 0); }
      else { klang.landung(hart); if (hart > .15) { o.staub(y, .8 + hart); o.ruck(.06 + .2 * hart); welle(y, 1.1 + 1.3 * hart, .32, 0x9a6a3a); } p.vel.multiplyScalar(schnell > 12 ? .45 : .8); }
      if (sturz || hart > .3) o.landeBild(); return false;
    }

    /* ======================= Haltung ======================= */
    const mische = (a, b, u) => a.map((v, i) => v + ((b[i] || 0) - v) * u), P = { b: 0 };
    function haltung(v) {
      const s = Math.sin(K.zeit * 1.9), c = Math.cos(K.zeit * 1.3), u = K.u * K.u * (3 - 2 * K.u), kipp = klemm(Math.hypot(p.vel.x, p.vel.z) / 20, 0, 1) * .32 * (1 - u);
      const S = { h: [0, 0, .95 + .035 * s, .06 + kipp, 0, K.roll * .5], s: [.05, 0, 0], k: [.02, 0], hl: [.10, .46, .92 + .02 * c], hr: [.08, -.46, .92 - .02 * c], fl: [-.02, .13, .10 + .03 * s, .95], fr: [-.24, -.14, .26 - .03 * s, 1.15] };
      const neig = K.sturz ? 1.55 + 1.35 : 1.50 - klemm(K.steig || 0, -1.35, 1.35), F = { h: [0, 0, .95 + .02 * s, neig, 0, K.roll], s: [-.10, 0, 0], k: [K.sturz ? -.3 : -1.0, 0], hl: [-.13, .33, .80], hr: [-.13, -.33, .80], fl: [-.05, .085, .03, 1.30], fr: [-.11, -.085, .06, 1.35] };
      for (const q in S) P[q] = mische(S[q], F[q], u); P.b = u; P.kopf = P.k;
      // Schubvektor ausgleichen. Der kurveninnere Stiefel zieht an, die
      // äußere Hand stabilisiert. Zielen und Tragen haben danach Vorrang.
      if(!K.sturz){
        const bank=klemm(K.roll,-.84,.84), sink=klemm(-p.vel.y/13,0,1)*(1-u);
        P.s[2]-=.19*bank;P.kopf[1]-=.23*bank;
        const halt=K.bremsflug||0, rest=bank-(K.bogen195||0);
        P.h[3]-=.12*sink+.48*halt;
        P.s[0]+=.17*halt; P.s[1]-=.23*rest;
        P.kopf[0]+=.21*halt;P.kopf[1]-=.22*rest;
        for(const i of [-1,1]){
          const a=i>0?P.hl:P.hr, f=i>0?P.fl:P.fr;
          a[1]+=i*(.18*sink+.25*Math.max(0,i*bank));a[2]-=.25*bank*i;
          a[0]+=.27*halt; a[1]+=i*.18*halt; a[2]+=.14*rest*i;
          f[0]+=.38*halt+.22*i*rest;f[2]+=.21*halt;
          f[0]+=i*.14*bank;f[2]+=.17*Math.max(0,-i*bank)+.09*sink;
        }
      }
      if (K.arm) { const y = p.facing, dx = K.arm.ort.x - p.pos.x, dy = K.arm.ort.y - p.pos.y - 1.42, dz = K.arm.ort.z - p.pos.z, l = Math.hypot(dx, dy, dz) || 1, vx = (dx * Math.sin(y) + dz * Math.cos(y)) / l, lx = (dx * Math.cos(y) - dz * Math.sin(y)) / l, i = K.arm.hand === 'L' ? 1 : -1, w = klemm(K.arm.t / .10, 0, 1) * (1 - u), z = [vx * .60, i * .19 + lx * .60, 1.40 + dy / l * .60]; const n = i > 0 ? 'hl' : 'hr'; P[n] = mische(P[n], z, w); P.s = mische(P.s, [0, i * -.35, 0], w); }
      if (o.traegt && o.traegt()) { P.hl = mische(P.hl, [.40, .10, 1.28], .95); P.hr = mische(P.hr, [.38, -.12, 1.02], .95); }
      if (K.brenn || K.brennAus > 0) beideHaende(P, K.brenn ? K.brenn.ort : treffEnde, (K.brenn ? K.brenn.ein : K.brennAus / .16) * (1 - u * .4));
      if (K.kern) { const w = klemm(K.kern.t / .22, 0, 1) * klemm((KERN.ende + .25 - K.kern.t) / .22, 0, 1); P.hl = mische(P.hl, [-.20, .55, 1.02], w); P.hr = mische(P.hr, [-.20, -.55, 1.02], w); P.h = mische(P.h, [0, 0, .95, -.05, 0, 0], w * (1 - u)); }
      if (K.streck > 0) { const w = Math.sin(Math.min(1, K.streck / .3) * Math.PI); P.hl = mische(P.hl, [.05, .75, 1.35], w * (1 - u)); P.hr = mische(P.hr, [.05, -.75, 1.35], w * (1 - u)); }
      if (PK && PK.an) PK.haltung(P, mische);
      v.marionette(P, p.pos, p.facing, 1);
    }
    function beideHaende(P, ort, w) { const y = p.facing, dx = ort.x - p.pos.x, dy = ort.y - p.pos.y - 1.40, dz = ort.z - p.pos.z, l = Math.hypot(dx, dy, dz) || 1, vx = (dx * Math.sin(y) + dz * Math.cos(y)) / l, lx = (dx * Math.cos(y) - dz * Math.sin(y)) / l; for (const i of [1, -1]) P[i > 0 ? 'hl' : 'hr'] = mische(P[i > 0 ? 'hl' : 'hr'], [vx * .56, i * .15 + lx * .56, 1.38 + dy / l * .56], w); }
    const PB = { b: 0 };
    /* Am Boden: breiter Stand gegen den Rueckstoss */
    function standHaltung(v, dt) {
      const w = K.brenn ? K.brenn.ein : 0; if (K.flug || !K.brenn && !(K.brennAus > 0) || !v || !v.marionette || !v.knochen) return; const s = Math.sin(K.zeit * 41) * .006;
      Object.assign(PB, { h: [-.10, 0, .84 + s, .16, 0, 0], s: [.06, 0, 0], k: [-.10, 0], kopf: [-.10, 0], hl: [.2, .2, 1.3], hr: [.2, -.2, 1.3], fl: [.24, .17, 0, 0], fr: [-.38, -.20, 0, .25] }); beideHaende(PB, K.brenn ? K.brenn.ort : treffEnde, 1);
      const g_ = K.brenn ? w : K.brennAus / .16, B = Object.values(v.knochen); lager.clear(); for (const b of B) if (b && b.quaternion) lager.set(b, b.quaternion.clone()); const hp = v.knochen.hips && v.knochen.hips.position.clone(); v.marionette(PB, p.pos, p.facing, 1); const e = g_ * g_ * (3 - 2 * g_); if (e < 1) { for (const [b, q] of lager) b.quaternion.copy(Q.copy(q).slerp(b.quaternion, e)); if (hp) v.knochen.hips.position.lerpVectors(hp, v.knochen.hips.position, e); v.root.updateMatrixWorld(true); }
    }
    const lager = new Map(), Q = new T.Quaternion();
    const knie = window.CITY_KNIEND ? window.CITY_KNIEND(T, p) : null;
    /* Nach der normalen Figurenberechnung: Haltung setzen, weich hinein und hinaus. */
    K.pose = function (v, dt) {
      if (!v || !v.knochen || !v.marionette) return; const B = Object.values(v.knochen);
      if (K.flug) {
        const weich = (K.ein || 0) < 1; if (weich) { lager.clear(); for (const b of B) if (b && b.quaternion) lager.set(b, b.quaternion.clone()); lager.h = v.knochen.hips && v.knochen.hips.position.clone(); }
        haltung(v); K.haltung = true;
        if (weich) { const w = K.ein * K.ein * (3 - 2 * K.ein); for (const [b, q] of lager) b.quaternion.copy(Q.copy(q).slerp(b.quaternion, w)); if (lager.h) v.knochen.hips.position.lerpVectors(lager.h, v.knochen.hips.position, w); v.root.updateMatrixWorld(true); }
        return;
      }
      K.haltung = false;
    };

    /* ======================= Je Bild ======================= */
    const fl = [['leftfoot', 'leftleg', .055, .55], ['rightfoot', 'rightleg', .055, .55], null, null, ['lefthand', 'leftforearm', .035, .30], ['righthand', 'rightforearm', .035, .30]], a1 = V(), a2 = V(), a3 = V(), achse = V();
    function duesenTakt(v) {
      const kn = v && v.knochen, z = K.zeit; if (!kn || !kn.leftfoot) return; const laeuft = K.flug || K.nachT > 0, s = K.flug ? K.schub : K.nachT / .3 * .5;
      if (kn.spine2 && kn.hips && kn.leftarm && kn.rightarm) { kn.spine2.getWorldPosition(a1); kn.hips.getWorldPosition(a2); achse.copy(a2).sub(a1).normalize(); kn.leftarm.getWorldPosition(a2); kn.rightarm.getWorldPosition(a3); a2.sub(a3).normalize(); a3.crossVectors(a2, achse).normalize(); }
      for (let i = 0; i < 6; i++) {
        const m = duesen[i], f = fl[i]; let zeig = laeuft, breit = .06, lang = .5, ort = tmp, ri = tmp2;
        if (i === 2 || i === 3) { ort.copy(a1).addScaledVector(achse, .10).addScaledVector(a2, i === 2 ? .084 : -.084).addScaledVector(a3, .125); ri.copy(achse).addScaledVector(a3, .22).normalize(); breit = .052; lang = .85; }
        else { const b = kn[f[0]], e = kn[f[1]]; if (!b || !e) { m.visible = false; continue; } b.getWorldPosition(ort); e.getWorldPosition(ri); ri.subVectors(ort, ri).normalize(); if (i < 2) ort.addScaledVector(ri, .075); else { ort.addScaledVector(ri, .07); zeig = zeig && K.u < .5; } breit = f[2]; lang = f[3]; }
        const l = lang * (.35 + 1.5 * s * s) * (.86 + .14 * Math.sin(z * 71 + i * 2.1)) * (i > 3 ? 1 - K.u * 2 : 1); m.visible = zeig && l > .03; if (!m.visible) continue; m.position.copy(ort); m.quaternion.setFromUnitVectors(hoch, ri); m.scale.set(breit, l, breit);
        if (K.flug && s > .8 && i < 4 && Math.random() < .35) funke(ort, ri.multiplyScalar(6).add(tmp3.set(zu(), zu(), zu())), .035, .3, [1, .55, .2]);
      }
    }
    K.takt = function (dt, v) {
      K.zeit += dt; uZ.value = K.zeit % 50; const da = o.ist();
      for (const n of ['impulsCd', 'raketenCd', 'schildCd', 'stossCd']) if (K[n] > 0) K[n] = Math.max(0, K[n] - dt); if (K.streck > 0) K.streck -= dt;
      if (K.strahl.tipp > 0) K.strahl.tipp -= dt; K.strahl.will = da && !(K.schwer && BW) && !(PK && PK.an) && (o.strahlTaste() || K.strahl.tipp > 0); if (da) strahlTaktung(dt); else { K.strahl.an = false; if (K.flug) ende(false); K.schild = 0; }
      if (K.flug && p.dead) ende(false); if (PK) PK.takt(dt);
      K.nachT = K.flug ? .3 : Math.max(0, (K.nachT || 0) - dt);
      schacht(dt,v); raketenTakt(dt); brennTakt(dt); if (K.brennAus > 0) K.brennAus -= dt; if (K.rep > 0) { K.rep -= dt / .9; if (da && Math.random() < .8) { const w = K.zeit * 9 + Math.random() * 6.28; funke(tmp.set(p.pos.x + Math.cos(w) * .5, p.pos.y + .1 + (1 - K.rep) * 1.8, p.pos.z + Math.sin(w) * .5), tmp2.set(0, 1.2, 0), .05, .4, [.45, 1, .62]); } }
      if (K.arm) { K.arm.t -= dt; if (!K.flug) { p.schussZiel.copy(K.arm.ort); p.schussHand = K.arm.hand; p.schussT = K.arm.t > 0 ? klemm(K.arm.t + .02, .02, .225) : 0; } if (K.arm.t <= 0) K.arm = null; }
      if (K.schild > 0) { K.schild -= dt; if (K.schild <= 0) { klang.schildAus(); if (K.absorbiert > 0) { const s = K.stossCd; K.stossCd = 0; stoss(K.absorbiert > 40); K.stossCd = s; } } }
      K.schildHieb = Math.max(0, K.schildHieb - dt * 4); K.zielt = da && (K.strahl.an || !!K.arm || !!K.brenn || !!K.kern);
      const teile = teilchenTakt(dt), glut = brandTakt(dt); g.visible = da || teile || glut || K.raketen.length > 0; brummen(K.flug ? .30 + .7 * K.schub * klemm(p.vel.length() / 40, .25, 1) : 0, K.strahl.an); if (!g.visible) return;
      if (da) { duesenTakt(v); K.stilTakt(dt, v); } else for (const m of duesen) m.visible = false;
      if (BW) BW.takt(dt, v);
      if (da) { if (knie) K.kniet = knie(v, dt, K.arm, { an: !K.flug, haelt: K.strahl.an, stuetzt: true, zittern: K.strahl.an ? Math.sin(K.zeit * 53) * .005 : 0 }); standHaltung(v, dt); if (K.kern && !K.flug && o.lege) o.lege(v, KERNHALT, klemm(K.kern.t / .22, 0, 1) * klemm((KERN.ende + .25 - K.kern.t) / .22, 0, 1)); } kernTakt(dt, v);
      if (K.fremdT > 0) { K.fremdT -= dt; treffEnde.copy(K.fremdOrt); if ((K.fremdF = (K.fremdF || 0) - dt) <= 0) { K.fremdF = .05; treffLicht(treffEnde, .5); } } const B = K.brenn, zwei = !!B, zeigt = K.strahl.an || zwei || K.fremdT > 0, ziel = zwei ? B.ort : treffEnde, puls = 1 + .16 * Math.sin(K.zeit * 47) + .08 * Math.sin(K.zeit * 83), auf = zwei ? klemm(B.t / .12, 0, 1) : K.fremdT > 0 ? 1 : klemm(K.strahl.t / .10, 0, 1);
      strahl.visible = mantel.visible = zeigt; strahl2.visible = mantel2.visible = zwei; if (zeigt) {
        const dick = (!zwei ? .062 : .05 + .05 * B.t) * puls * (.3 + .7 * auf); o.hand(tmp, 'R'); lege(strahl, tmp, ziel, dick); lege(mantel, tmp, ziel, dick * 3.3); strahlMat.uniforms.l.value = mantelMat.uniforms.l.value = tmp.distanceTo(ziel); stern(0, tmp, .34 * puls * (2 - auf), 1);
        if (zwei) { o.hand(tmp, 'L'); lege(strahl2, tmp, ziel, dick); lege(mantel2, tmp, ziel, dick * 3.3); stern(1, tmp, .34 * puls, 1); treffEnde.copy(ziel); } else sterne[1].visible = false;
        stern(2, ziel, (zwei ? .8 + 2.2 * (B.t / W.brenn.dauer) : .62) * puls, 1); const y = o.boden(ziel.x, ziel.z, ziel.y + .5), h = ziel.y - y; schein.visible = h < 5; if (schein.visible) { schein.position.set(ziel.x, y + .05, ziel.z); schein.scale.setScalar(zwei ? 5 : 3.1); scheinMat.uniforms.a.value = (zwei ? 1 : .7) * (1 - h / 5) * puls; }
        if (Math.random() < .7) { const u = Math.random(); funke(tmp2.copy(tmp).lerp(ziel, u), tmp3.set(zu() * 1.2, zu() * 1.2, zu() * 1.2), .032, .22, [1, .66, .25]); }
      } else { for (const m of sterne) m.visible = false; schein.visible = false; const s = impulse.find((i) => i.stern > 0); if (s) { s.stern -= dt; o.hand(tmp, K.seite > 0 ? 'L' : 'R'); stern(0, tmp, .42, s.stern / .11); } }
      { let n = 0; const schon = new Set(); for (const r of K.raketen) { if (!r.e || schon.has(r.e) || n >= klammern.length || !lebt(r.e)) continue; schon.add(r.e); const m = klammern[n++]; m.visible = true; m.position.set(r.e.pos.x, r.e.pos.y + 1.05, r.e.pos.z); m.quaternion.copy(o.kamera.quaternion); m.scale.setScalar(Math.max(1.25, m.position.distanceTo(o.kamera.position) * .055)); } for (; n < klammern.length; n++) klammern[n].visible = false; }
      for (const q of impulse) { if (q.t >= 1) { q.m.visible = false; continue; } q.t += dt / .13; const l = q.a.distanceTo(q.b), s = klemm(q.t * 1.25, 0, 1), e = klemm(q.t * 1.25 - .45, 0, 1); q.m.visible = q.t < 1; if (l > .1) lege(q.m, tmp.copy(q.a).lerp(q.b, e), tmp2.copy(q.a).lerp(q.b, s), (q.r || .10) * (1.2 - q.t)); }
      for (const w of wellen) { if (w.t >= w.dauer) { w.q.visible = false; continue; } w.t += dt; w.m.uniforms.t.value = Math.min(1, w.t / w.dauer); }
      for (const b of blitze) { if (b.t >= 1) { b.q.visible = false; continue; } b.t = Math.min(1, b.t + dt / .32); b.m.uniforms.t.value = b.t; b.q.scale.setScalar(b.r * (.35 + .65 * Math.sqrt(b.t))); }
      schild.visible = K.schild > 0; if (schild.visible) { schild.position.set(p.pos.x, p.pos.y + .95, p.pos.z); schildMat.uniforms.a.value = Math.min(1, K.schild * 3, (W.schild.dauer - K.schild) * 6) * (K.schild < 1.2 ? .65 + .35 * Math.sin(K.zeit * 18) : 1); schildMat.uniforms.hieb.value = K.schildHieb; }
    };
    function stern(i, ort, s, a) { const m = sterne[i]; m.visible = a > 0; m.position.copy(ort); m.quaternion.copy(o.kamera.quaternion); m.scale.setScalar(s); m.material.uniforms.a.value = a; }
    function lege(m, a, b, r) { tmp3.copy(b).sub(a); const l = tmp3.length() || .01; m.position.copy(a); m.quaternion.setFromUnitVectors(hoch, tmp3.multiplyScalar(1 / l)); m.scale.set(r, l, r); }

    /* ======================= Ausbau (koennen.js) ======================= */
    const W0 = JSON.parse(JSON.stringify(W));
    let letzterHat = null;
    K.schwer = false;
    K.staerken = function (hat) {
      letzterHat = hat;
      const l = hat('linse'), s = hat('schild'), b = 1 + .08 * hat('brenner'), f = 1 + .08 * hat('faust'), fern = 1 + .08 * hat('sensoren'), w_ = hat('wucht'), w1 = 1 + .15 * w_, w2 = 1 + .10 * w_;
      W.strahl.dps = W0.strahl.dps * (1 + .10 * l); W.strahl.hitze = W0.strahl.hitze * (1 - .05 * l); W.strahl.kuehl = W0.strahl.kuehl * (1 + .18 * hat('kuehlung')); W.strahl.weit = W0.strahl.weit * fern; W.raketen.weit = W0.raketen.weit * fern; W.raketen.zahl = hat('werfer') ? 6 : W0.raketen.zahl; W.raketen.cd = W0.raketen.cd - .8 * hat('ladung');
      W.schild.dauer = W0.schild.dauer + 1.3 * s; W.schild.cd = W0.schild.cd - 1.3 * s; W.reise = W0.reise * b; W.turbo = W0.turbo * b; W.impuls.dmg = W0.impuls.dmg * f;
      /* BOLLWERK: langsamer in der Luft, dafuer Kanonen statt Zielraketen,
         ein Bodenschlag, der Platz schafft, und ein staerkerer Strahl. */
      const S_ = K.schwer; W.raketen.dmg = W0.raketen.dmg * (S_ ? 2.0 : 1); W.raketen.radius = W0.raketen.radius * (S_ ? 1.45 : 1); if (S_) { W.raketen.zahl = hat('werfer') ? 4 : 3; W.raketen.cd *= .86; W.strahl.dps *= 1.2; W.strahl.hitze *= 1.2; W.reise *= .74; W.turbo *= .72; W.impuls.dmg *= 1.35; }
      W.steig = W0.steig * (S_ ? .78 : 1); W.stoss.dmg = W0.stoss.dmg * (S_ ? 1.8 : 1) * w1; W.stoss.weit = W0.stoss.weit * (S_ ? 1.4 : 1) * w2; W.stoss.cd = W0.stoss.cd * (S_ ? 1.25 : 1); W.einschlag.dmg = W0.einschlag.dmg * (S_ ? 1.5 : 1) * w1; W.einschlag.weit = W0.einschlag.weit * (S_ ? 1.35 : 1) * w2; W.ramme = W0.ramme * (S_ ? 1.5 : 1);
    };
    K.setzeRuestung = function (schwer) { K.schwer = !!schwer; K.stil = K.schwer ? STIL_SCHWER : STIL_LEICHT; K.schritt_ = 0; if (letzterHat) K.staerken(letzterHat); };
    K.modul = function (id) {
      if (K.brenn || K.kern) return false;
      if (id === 'emp') {
        const ort = V(p.pos.x, p.pos.y, p.pos.z); let n = 0; for (const e of G.slice()) { if (!lebt(e) || e.pos.distanceTo(p.pos) > 13) continue; n++; o.brichAb(e); e.staggerT = Math.max(e.staggerT || 0, e.boss ? 1.3 : 3); e.guard = 0; e.vel.x *= .2; e.vel.z *= .2; const m = V(e.pos.x, e.pos.y + 1.1, e.pos.z); for (let i = 0; i < 9; i++) funke(m, tmp2.set(zu() * 4, Math.random() * 4, zu() * 4), .04, .5, [.45, .82, 1]); }
        welle(ort, 14, .75, 0x2f6d9c); welle(ort, 8, .5, 0x4f8fb8); blitz(V(ort.x, ort.y + 1, ort.z), 2.6, .5); if (o.wagenTreffer) o.wagenTreffer(ort, 13, 1, 'emp'); S.tone(1400, .5, 'sawtooth', .10, .06); S.tone(90, .6, 'sine', .26, .4); S.noise(.3, .12, 2200); o.ruck(.16); K.streck = .3; K.zaehler.emp = (K.zaehler.emp || 0) + 1; if (n) o.popup(n + (n > 1 ? ' Gegner lahmgelegt' : ' Gegner lahmgelegt')); return true;
      }
      if (id === 'kernstrahl') { const z = zielPunkt(60, .90); K.kern = { t: 0, takt: 0, ziel: z.ort.clone(), ab: false }; p.attack = null; p.iFrames = Math.max(p.iFrames || 0, 2.1); klang.schild(); S.tone(70, .6, 'sawtooth', .12, 4); K.zaehler.kern = (K.zaehler.kern || 0) + 1; return true; }
      return false;
    };
    /* ---- Taste 6: Kernstrahl aus der Brust ---- */
    const kernRohr = new T.Mesh(zyl, strahlMat.clone()), kernMantel = new T.Mesh(zylM, mantelMat.clone()), kernStern = new T.Mesh(new T.PlaneGeometry(2, 2), sternMat()), kernO = V(), kernR = V();
    kernRohr.material.uniforms = { z: uZ, a: { value: 1 }, l: { value: 10 } }; kernMantel.material.uniforms = { z: uZ, a: { value: 1 }, l: { value: 10 } }; kernStern.material.uniforms.k.value = 8; for (const m of [kernRohr, kernMantel, kernStern]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 8; g.add(m); }
    const KERN = { lade: .48, ende: 1.75 }, KERNHALT = { b: 0, h: [-.07, 0, .86, -.04, 0, 0], s: [-.20, 0, 0], k: [0, 0], kopf: [.04, 0], hl: [-.20, .55, 1.02], hr: [-.20, -.55, 1.02], fl: [.26, .17, .10, 0], fr: [-.34, -.19, .11, .25] };
    function kernTakt(dt, v) {
      const B = K.kern; if (!B) { kernRohr.visible = kernMantel.visible = kernStern.visible = false; return; } if (p.dead || !o.ist()) { K.kern = null; return; } B.t += dt; const kn = v && v.knochen; if (kn && kn.spine2) kn.spine2.getWorldPosition(kernO); else kernO.set(p.pos.x, p.pos.y + 1.3, p.pos.z);
      const z = zielPunkt(60, .93); B.ziel.lerp(z.ort, 1 - Math.exp(-dt * 7)); kernR.copy(B.ziel).sub(kernO); const l0 = kernR.length() || 1; kernR.multiplyScalar(1 / l0); if (!K.flug) { p.facing = Math.atan2(kernR.x, kernR.z); if (p.onGround) p.vel.x = p.vel.z = 0; } kernO.addScaledVector(kernR, .20); const lad = klemm(B.t / KERN.lade, 0, 1), an_ = B.t >= KERN.lade && B.t < KERN.ende, puls = 1 + .10 * Math.sin(K.zeit * 53);
      kernStern.visible = true; kernStern.position.copy(kernO); kernStern.quaternion.copy(o.kamera.quaternion); kernStern.scale.setScalar((an_ ? .95 : .15 + .6 * lad) * puls); kernStern.material.uniforms.a.value = an_ ? 1.1 : lad;
      if (!an_ && B.t < KERN.lade && Math.random() < .8) { const w = tmp2.set(zu(), zu(), zu()).normalize().multiplyScalar(.7 + Math.random() * .5); funke(tmp.copy(kernO).add(w), w.multiplyScalar(-2.4), .04, .3, [1, .75, .35]); }
      kernRohr.visible = kernMantel.visible = an_; if (an_) {
        if (!B.ab) { B.ab = true; klang.knall(); o.ruck(.3); o.halt(.05); } const e_ = V().copy(kernO).addScaledVector(kernR, 64), f = o.trifft(kernO, e_), lang = 64 * Math.min(1, f), u = klemm((B.t - KERN.lade) / .12, 0, 1) * klemm((KERN.ende - B.t) / .18, 0, 1); e_.copy(kernO).addScaledVector(kernR, lang); lege(kernRohr, kernO, e_, .24 * u * puls); lege(kernMantel, kernO, e_, .72 * u * puls); kernRohr.material.uniforms.l.value = kernMantel.material.uniforms.l.value = lang; o.ruck(.06);
        if ((B.takt -= dt) <= 0) { B.takt = .08; treffLicht(e_, 1); o.materialTreffer?.(e_,2); if (o.wagenTreffer) o.wagenTreffer(e_, 1.8, .4); if (o.boden(e_.x, e_.z, e_.y + .4) > e_.y - .4) brand(V(e_.x, o.boden(e_.x, e_.z, e_.y + .4), e_.z), 1.5);
          for (const e of G.slice()) { if (!lebt(e)) continue; tmp.set(e.pos.x, e.pos.y + 1.05, e.pos.z); const s = klemm(tmp2.copy(tmp).sub(kernO).dot(kernR), 0, lang); if (tmp2.copy(kernO).addScaledVector(kernR, s).distanceTo(tmp) > 1.35) continue; o.brichAb(e); o.schaden(e, 13, 'kick'); K.zaehler.treffer++; if (!e.boss) stosse(e, kernR.x, kernR.z, 7, 1.6); else e.staggerT = Math.max(e.staggerT || 0, .3); treffLicht(tmp.clone(), .7); } }
      }
      if (B.t > KERN.ende + .25) K.kern = null;
    }
    /* ---- Was man ausbaut, sieht man an der Ruestung ---- */
    let anbauten = null;
    K.umbau = function (v, hat) {
      if (!v || !v.knochen) return; if (!hat) { if (anbauten) for (const k in anbauten) for (const m of anbauten[k]) m.visible = false; return; } if (!anbauten) anbauten = bauAn(v); if (!anbauten) return;
      const an_ = { werfer: hat('werfer'), linse: Math.ceil(hat('linse') / 2), brenner: hat('brenner'), kernstrahl: hat('kernstrahl'), panzer: Math.ceil(hat('panzer') / 2), drohne: hat('drohne'), schild: Math.ceil(hat('schild') / 2) }; for (const k in anbauten) anbauten[k].forEach((m) => { m.visible = an_[k] >= (m.userData.ab || 1); });
    };
    function bauAn(v) {
      let haut = null; v.root.traverse((q) => { if (q.isSkinnedMesh && q.name === 'Heldenhaut' && q.visible && !haut) haut = q; }); if (!haut) return null; const inv = new Map(); haut.skeleton.bones.forEach((b, i) => inv.set(b, haut.skeleton.boneInverses[i])); const kn = v.knochen, bp = (n) => { const i = inv.get(kn[n]); return i ? V().setFromMatrixPosition(new T.Matrix4().copy(i).invert()) : null; };
      const a = bp('leftarm'), b = bp('rightarm'), h = bp('hips'), kopf = bp('head'); if (!a || !b || !h || !kopf) return null; const hoch_ = V().subVectors(kopf, h), H = hoch_.length() / .62; hoch_.normalize(); const links = V().subVectors(a, b); links.addScaledVector(hoch_, -links.dot(hoch_)).normalize(); const vorn = V().crossVectors(links, hoch_).normalize(), R = new T.Matrix4().makeBasis(links, hoch_, vorn), aus = {};
      const blau = new T.MeshStandardMaterial({ color: 0x1c4fa8, roughness: .45, metalness: .1 }), weiss = new T.MeshStandardMaterial({ color: 0xdde3ea, roughness: .5, metalness: .1 }), dunkel = new T.MeshStandardMaterial({ color: 0x151a22, roughness: .7, metalness: .1 }), glut = new T.MeshBasicMaterial({ color: 0xffa63d, toneMapped: false });
      const setz = (art, knochen, von, ver, bau, ab, dreh) => { const gr = new T.Group(); bau((geo, m, x, y, z, f) => { const q = new T.Mesh(geo, m); q.position.set(x || 0, y || 0, z || 0); if (f) f(q); q.castShadow = true; gr.add(q); return q; }); const p0 = bp(von).addScaledVector(links, ver[0] * H).addScaledVector(hoch_, ver[1] * H).addScaledVector(vorn, ver[2] * H), M_ = new T.Matrix4().copy(R); if (dreh) M_.multiply(new T.Matrix4().makeRotationFromEuler(dreh)); M_.scale(V(H, H, H)); M_.setPosition(p0); M_.premultiply(inv.get(kn[knochen])); M_.decompose(gr.position, gr.quaternion, gr.scale); gr.userData.ab = ab || 1; gr.visible = false; kn[knochen].add(gr); (aus[art] || (aus[art] = [])).push(gr); };
      const kasten = (x, y, z) => { const s = new T.Shape(), r = Math.min(x, y) * .22, w = x / 2, u = y / 2; s.moveTo(-w + r, -u); s.lineTo(w - r, -u); s.lineTo(w, -u + r); s.lineTo(w, u - r); s.lineTo(w - r, u); s.lineTo(-w + r, u); s.lineTo(-w, u - r); s.lineTo(-w, -u + r); s.closePath(); const q = new T.ExtrudeGeometry(s, { depth: z, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }); q.translate(0, 0, -z / 2); return q; };
      for (const s of [1, -1]) {
        const arm = s > 0 ? 'leftarm' : 'rightarm', unter = s > 0 ? 'leftforearm' : 'rightforearm', hand = s > 0 ? 'lefthand' : 'righthand';
        setz('werfer', 'spine2', arm, [s * -.005, .115, -.055], (t) => { t(kasten(.115, .085, .19), blau); t(kasten(.095, .068, .012), dunkel, 0, 0, .100); for (const x of [-.028, 0, .028]) t(new T.CylinderGeometry(.0125, .0125, .02, 10), weiss, x, 0, .108, (q) => { q.rotation.x = Math.PI / 2; }); t(kasten(.03, .05, .05), weiss, s * -.045, -.055, -.02); });
        const e = bp(unter), h2 = bp(hand), d = V().subVectors(h2, e), L = V(d.dot(links), d.dot(hoch_), d.dot(vorn)).normalize(), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), L), eu = new T.Euler().setFromQuaternion(q);
        setz('linse', unter, hand, [-L.x * .055, -L.y * .055, -L.z * .055], (t) => { t(new T.CylinderGeometry(.050, .056, .045, 14, 1, true), blau); t(new T.TorusGeometry(.052, .0075, 8, 20), glut, 0, .020, 0, (m) => { m.rotation.x = Math.PI / 2; }); }, 1, eu);
        setz('linse', unter, hand, [-L.x * .125, -L.y * .125, -L.z * .125], (t) => { t(new T.CylinderGeometry(.052, .058, .05, 14, 1, true), weiss); t(new T.TorusGeometry(.056, .006, 8, 20), glut, 0, 0, 0, (m) => { m.rotation.x = Math.PI / 2; }); }, 2, eu);
        setz('brenner', 'spine2', arm, [s * -.105, -.075, -.150], (t) => { t(new T.CylinderGeometry(.036, .050, .20, 14), blau, 0, 0, 0, (m) => { m.rotation.z = s * .22; }); t(new T.CylinderGeometry(.030, .040, .05, 14), dunkel, s * -.024, -.118, 0, (m) => { m.rotation.z = s * .22; }); t(kasten(.018, .17, .07), weiss, s * .052, .02, -.03, (m) => { m.rotation.z = s * .22; }); });
        setz('panzer', s > 0 ? 'leftupleg' : 'rightupleg', s > 0 ? 'leftleg' : 'rightleg', [s * .012, .165, .078], (t) => { t(kasten(.10, .19, .018), blau); t(kasten(.062, .12, .012), weiss, 0, .005, .015); }, 1);
        setz('panzer', arm, arm, [s * .060, .045, 0], (t) => { t(new T.SphereGeometry(.092, 16, 10, 0, Math.PI * 2, 0, Math.PI * .48), blau, 0, -.02, 0, (m) => { m.scale.set(1, .85, 1.05); m.rotation.z = s * -.45; }); t(kasten(.09, .014, .12), weiss, s * .018, .045, 0, (m) => { m.rotation.z = s * -.45; }); }, 2);
        setz('schild', unter, unter, [L.x * .11, L.y * .11, L.z * .11 - .062], (t) => { t(kasten(.062, .15, .018), weiss); t(kasten(.034, .09, .010), glut, 0, 0, -.014); }, 1, eu);
      }
      setz('kernstrahl', 'spine2', 'spine2', [0, .055, .148], (t) => { for (const s of [-1, 1]) { t(kasten(.115, .046, .026), blau, s * .050, .010, 0, (m) => { m.rotation.z = s * .42; }); t(kasten(.088, .020, .010), glut, s * .048, .010, .017, (m) => { m.rotation.z = s * .42; }); } t(kasten(.034, .034, .034), weiss, 0, -.010, .004, (m) => { m.rotation.z = Math.PI / 4; }); });
      setz('drohne', 'spine2', 'spine2', [0, .115, -.165], (t) => { t(new T.SphereGeometry(.058, 14, 10), blau, 0, 0, 0, (m) => m.scale.set(1.1, .9, .55)); t(new T.SphereGeometry(.015, 8, 6), glut, 0, .012, -.030); for (const s of [-1, 1]) t(new T.TorusGeometry(.030, .006, 6, 16), weiss, s * .070, 0, 0); });
      return aus;
    }

    /* ======================= Kampfstil =======================
       Kobalt schlaegt nicht nur, er feuert dabei: Aus jeder Faust kommt ein
       kurzer Laser, der durch den Gegner geht, Haken werden von einer Duese
       am Ellbogen getrieben, und der letzte Schlag ist ein Doppelstoss mit
       Mini-Raketen. Auf Abstand schiesst er aus beiden Haenden im Wechsel. */
    let salve = 0, salveT = 0, imStil = false;
    const freierLaser = () => impulse.find((i) => i.t >= 1) || impulse[0];
    function laser(hand, e, weiter, dmg) {
      o.hand(tmp, hand); const a = tmp.clone(), m = V(e.pos.x, e.pos.y + 1.15 * ((e.typ && e.typ.groesse) || 1), e.pos.z), d = V().copy(m).sub(a), b = V(); d.y *= .3; d.normalize(); b.copy(m).addScaledVector(d, weiter); const f = o.trifft(m, b), z = m.clone().lerp(b, Math.min(1, f)), q = freierLaser(); q.t = 0; q.a = a; q.b = z; q.stern = .12; q.r = .055; blitz(m, .52, .8); treffLicht(m, 1); klang.impuls();
      for (const g2 of G.slice()) { if (g2 === e || !lebt(g2)) continue; tmp2.set(g2.pos.x, g2.pos.y + 1.1, g2.pos.z); const s = klemm(tmp3.copy(tmp2).sub(m).dot(d), 0, weiter * Math.min(1, f)); if (tmp3.copy(m).addScaledVector(d, s).distanceTo(tmp2) > .85) continue; o.schaden(g2, dmg, 'punch'); g2.staggerT = Math.max(g2.staggerT || 0, .4); treffLicht(tmp2.clone(), .8); K.zaehler.treffer++; }
    }
    const STIL_LEICHT = K.stil = {
      folge: [
        { art: 'punch', ziel: .29, arm: 'R', laser: 'R' }, { art: 'punch2', ziel: .30, arm: 'L', laser: 'L' }, { art: 'hook2', ziel: .37, arm: 'R', duese: 'right' },
        { art: 'punch2', ziel: .30, arm: 'L', laser: 'L' }, { art: 'punch3', ziel: .40, arm: 'R', laser: 'R', doppel: true, finisher: true }],
      kick: (s) => ({ art: 'kick', ziel: .47, arm: 'R', duese: 'fuss', finisher: s >= 4 }),
      fern(type) {
        if (type !== 'punch' || !p.onGround || o.zu()) return false; if (p.attack) return false; for (const e of G) if (lebt(e) && Math.abs(e.pos.y - p.pos.y) < 1.5 && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 3.4 && (e.pos.x - p.pos.x) * Math.sin(p.facing) + (e.pos.z - p.pos.z) * Math.cos(p.facing) > -.6) return false;
        const e = besteZiele(5, 30, .82).filter((q) => o.frei(p.pos.x, p.pos.y + 1.3, p.pos.z, q.pos.x, q.pos.y + 1.1, q.pos.z))[0], wg = !e && o.wagenZiel && o.wagenZiel(34, .84); if (!e && !wg) return false; if (salveT > 0) return true;
        const ort = e ? V(e.pos.x, e.pos.y + 1.12, e.pos.z) : wg.ort, d = Math.atan2(ort.x - p.pos.x, ort.z - p.pos.z); p.facing = d; salve = (salve + 1) % 4; K.seite = -K.seite; const hand = K.seite > 0 ? 'L' : 'R', stark = salve === 0; salveT = stark ? .34 : .16; zeige(ort, hand); K.arm.t = stark ? .34 : .24;
        const schuss = (h) => { o.hand(tmp, h); const q = freierLaser(); q.t = 0; q.a = tmp.clone(); q.b = ort.clone(); q.stern = .11; q.r = stark ? .085 : .055; }; schuss(hand); if (stark) schuss(hand === 'L' ? 'R' : 'L'); klang.impuls(); K.zaehler.impuls++; treffLicht(ort, stark ? 1.5 : .8); blitz(ort, stark ? 1.1 : .55, .8); o.ruck(stark ? .08 : .03);
        if (e) { o.brichAb(e); imStil = true; o.schaden(e, stark ? 19 : 8, 'punch'); imStil = false; e.staggerT = Math.max(e.staggerT || 0, stark ? .8 : .35); const l = Math.hypot(ort.x - p.pos.x, ort.z - p.pos.z) || 1; stosse(e, (ort.x - p.pos.x) / l, (ort.z - p.pos.z) / l, stark ? 9 : 2.6, stark ? 3.2 : 0); K.zaehler.treffer++; if (stark) o.halt(.04); }
        if (o.wagenTreffer) o.wagenTreffer(ort, .9, stark ? .5 : .24); return true;
      }
    };
    /* ---- BOLLWERK: drei schwere Schlaege, jeder eine Druckwelle ----
       Auf Abstand feuern die Schulterkanonen abwechselnd Granaten. */
    const STIL_SCHWER = {
      get folge() { return BW ? BW.folge : STIL_LEICHT.folge; }, kick: (s) => BW ? BW.kick(s) : STIL_LEICHT.kick(s),
      fern(type) {
        if (type !== 'punch' || !p.onGround || o.zu()) return false; if (p.attack) return false; for (const e of G) if (lebt(e) && Math.abs(e.pos.y - p.pos.y) < 1.5 && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 3.6 && (e.pos.x - p.pos.x) * Math.sin(p.facing) + (e.pos.z - p.pos.z) * Math.cos(p.facing) > -.6) return false;
        const e = besteZiele(5, 44, .84).filter((q) => o.frei(p.pos.x, p.pos.y + 1.6, p.pos.z, q.pos.x, q.pos.y + 1.1, q.pos.z))[0], wg = !e && o.wagenZiel && o.wagenZiel(44, .84); if (!e && !wg) return false; if (salveT > 0) return true;
        salveT = .52; K.seite = -K.seite; const ziel = e || wagenZiel(wg.c), z = V(ziel.pos.x, ziel.pos.y + 1.0, ziel.pos.z); p.facing = Math.atan2(z.x - p.pos.x, z.z - p.pos.z); granate(ziel, z, K.seite); K.zaehler.impuls++; return true;
      }
    };
    function schulter(s, aus) { const y = p.facing; return aus.set(p.pos.x + Math.cos(y) * s * .21 + Math.sin(y) * .14, p.pos.y + 1.66, p.pos.z - Math.sin(y) * s * .21 + Math.cos(y) * .14); }
    function granate(e, z, s) {
      const vorher = K.raketen.length; abschuss(e, s > 0 ? 0 : 1, 0, 17, 2.5,true); if (K.raketen.length === vorher) return; const r = K.raketen[K.raketen.length - 1]; r.t = .42; schulter(s, r.q.position); r.v.copy(z).sub(r.q.position).normalize().multiplyScalar(34); r.schnell = 1.9;
      blitz(r.q.position, .5, .6); for (let i = 0; i < 6; i++) funke(r.q.position, tmp2.set(-r.v.x * .10 + zu() * 2, .6 + zu(), -r.v.z * .10 + zu() * 2), .22, .5, [.62, .58, .54], true); S.tone(92, .22, 'sawtooth', .16, .4); S.noise(.18, .16, 0, { tp: 1500 }); o.ruck(.09);
    }
    /* Druckwelle eines schweren Schlags */
    function wucht(e, w, x, z) {
      const ort = V(e.pos.x, e.pos.y + 1.1, e.pos.z), weit = 1.7 + w * .9; blitz(ort, .42 + w * .20, .55); welle(V(ort.x, p.pos.y, ort.z), weit * 1.25, .34 + w * .06); if (lebt(e)) o.schaden(e, 5 + 5 * w, 'punch');
      stosse(e, x, z, 6 + 5 * w, 1.6 + 1.5 * w); for (const q of G.slice()) if (q !== e && lebt(q) && q.pos.distanceTo(e.pos) < weit) { const a = q.pos.x - e.pos.x, b = q.pos.z - e.pos.z, l = Math.hypot(a, b) || 1; o.brichAb(q); o.schaden(q, 7 * w, 'punch'); stosse(q, a / l, b / l, 4 + 3 * w, 1.6 * w); K.zaehler.treffer++; }
      for (let i = 0; i < 8 + 6 * w; i++) funke(ort, tmp2.set(x * 6 + zu() * 5, 1 + Math.random() * 4, z * 6 + zu() * 5), .05 + Math.random() * .03, .4, [1, .6, .2]); klang.stoss(); o.ruck(.10 + .07 * w); o.halt(.03 + .015 * w);
      if (w >= 1.5) { const b = o.boden(ort.x, ort.z, p.pos.y + .5); brand(V(ort.x, b, ort.z), 1.6); if (!(o.bruch && o.bruch(V(ort.x, b, ort.z), .55 + .12 * w))) o.staub(V(ort.x, b, ort.z), 1.4); klang.knall(); }
    }
    /* Schwere Schritte */
    function trittTakt(dt) { if (!K.schwer || !o.ist() || !p.onGround || p.dead || K.flug) return; const v = Math.hypot(p.vel.x, p.vel.z); if (v < 2) { K.schritt_ = .8; return; } K.schritt_ = (K.schritt_ || 0) + v * dt; if (K.schritt_ > 1.35 + v * .11) { K.schritt_ = 0; S.tone(58, .13, 'sine', .16, .55); S.noise(.07, .05, 0, { tp: 620 }); if (v > 7) o.ruck(.022); } }
    K.trifft = function (e, art) {
      const a = p.attack, s = a && a.stil; if (!s || imStil || !o.ist() || K.flug || !lebt(e) && !e.dead) return; imStil = true;
      try {
        const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, l = Math.hypot(x, z) || 1;
        if (s.druck) { if (BW && s.bild) BW.trifft(e, s, x / l, z / l); else wucht(e, s.druck, x / l, z / l); return; }
        if (s.laser) { laser(s.laser, e, s.doppel ? 14 : 8, 8); if (lebt(e)) o.schaden(e, s.doppel ? 10 : 4, 'punch'); }
        if (s.doppel) { laser(s.laser === 'R' ? 'L' : 'R', e, 14, 8); blitz(V(e.pos.x, e.pos.y + 1.1, e.pos.z), 1.5, 1); welle(e.pos, 3.2, .4); klang.stoss(); stosse(e, x / l, z / l, 12, 4); const nah = G.filter((q) => lebt(q) && q !== e && q.pos.distanceTo(p.pos) < 16).slice(0, 3); if (lebt(e)) nah.push(e); for (let i = 0; i < Math.min(3, nah.length ? 3 : 0); i++) abschuss(nah[i % nah.length], i, -i * .09, 7, 1.7); o.ruck(.16); o.halt(.05); }
        if (s.duese) { const m = V(e.pos.x, e.pos.y + (s.duese === 'fuss' ? .95 : 1.3), e.pos.z); blitz(m, s.duese === 'fuss' ? 1.25 : .95, 1); for (let i = 0; i < 12; i++) funke(m, tmp2.set(x / l * 6 + zu() * 4, 1 + Math.random() * 4, z / l * 6 + zu() * 4), .05, .4, [1, .6, .2]); klang.stoss(); if (s.duese === 'fuss') stosse(e, x / l, z / l, 13, 3.6); for (const q of G.slice()) if (q !== e && lebt(q) && q.pos.distanceTo(e.pos) < 1.9) { o.schaden(q, 7, 'punch'); q.staggerT = Math.max(q.staggerT || 0, .5); } o.ruck(.10); }
        if (a.hebt) { for (let i = 0; i < 14; i++) funke(V(p.pos.x + zu() * .2, p.pos.y + .1, p.pos.z + zu() * .2), tmp2.set(zu() * 1.5, -2 - Math.random() * 3, zu() * 1.5), .12, .3, [1, .6, .2]); klang.start(); }
      } finally { imStil = false; }
    };
    /* Duesenflamme am Ellbogen oder Fuss, Glut in der Faust waehrend des Schlags */
    function stilTakt(dt, v) {
      trittTakt(dt); if (salveT > 0) salveT -= dt; const s = p.attack && p.attack.stil, kn = v && v.knochen; if (!s || !kn || K.flug || p.attack.t > .75) return;
      if (s.duese === 'fuss') { const f = kn.rightfoot, k = kn.rightleg; if (f && k) { f.getWorldPosition(tmp); k.getWorldPosition(tmp2); for (let i = 0; i < 2; i++) funke(tmp, tmp3.copy(tmp2).sub(tmp).multiplyScalar(3).add(V(zu(), zu(), zu())), .10, .22, [1, .55, .16]); } }
      else if (s.duese) { const el = kn[s.duese + 'forearm'], h = kn[s.duese + 'hand']; if (el && h) { el.getWorldPosition(tmp); h.getWorldPosition(tmp2); for (let i = 0; i < 3; i++) funke(tmp, tmp3.copy(tmp).sub(tmp2).multiplyScalar(14).add(V(zu(), zu(), zu())), .13, .20, [1, .55, .16]); } }
      else if (s.laser && !p.attack.hitDone) { o.hand(tmp, s.laser); funke(tmp, tmp2.set(zu() * .6, zu() * .6, zu() * .6), .10, .12, [1, .75, .35]); if (s.doppel) { o.hand(tmp, s.laser === 'R' ? 'L' : 'R'); funke(tmp, tmp2.set(zu() * .6, zu() * .6, zu() * .6), .10, .12, [1, .75, .35]); } }
    }
    K.stilTakt = stilTakt;
    K.fx = { funke, blitz, welle, brand, klang };
    const BW = window.CITY_BOLLWERK ? window.CITY_BOLLWERK(T, K, o, { lebt, funke, blitz, welle, brand, flaeche, stosse, besteZiele, treffLicht, schuss: (a, b, r) => { const q = freierLaser(); q.t = 0; q.a = a.clone(); q.b = b.clone(); q.r = r; q.stern = 0; } }) : null; K.bollwerk = BW;
    K.vorher = () => { if (BW && K.schwer && o.ist()) BW.vorher(); };
    /* Panzerung: true = erledigt, sonst der uebrige Schaden */
    K.panzert = (dmg, von) => BW && K.schwer && o.ist() ? BW.nimmt(dmg, von) : null;

    /* ======================= Tasten =======================
       true = erledigt, das Spiel macht nichts weiter. */
    K.werk310 = { brand };
    K.aktion = function (n, a) {
      if (!o.ist()) return false; if (p.dead) return false; if ((K.brenn || K.kern) && n !== 'hand') return true; if (PK) { const g = PK.aktion(n, a); if (g !== null) return g; }
      switch (n) {
        case 'sprung': if (K.flug) return true; if (!p.onGround && p.state === 'air' && !o.gesperrt()) return start(); return false;
        case 'schwung': if (!K.flug && !o.gesperrt() && (p.state === 'air' ? (o.schwungKnopf() || (p.vel.y < 3 && o.tasten.Space)) : p.onGround && o.schwungKnopf())) start(p.onGround ? 10 : 6); p.keinHaltCd = Math.max(p.keinHaltCd || 0, .3); return true;
        case 'netz': if (K.schwer && BW) return BW.streu(); K.strahl.tipp = .5; return true;                // Q haelt den Strahl, ein Tipp reicht fuer eine halbe Sekunde
        case 'zug': return raketen();
        case 'katapult': if (K.flug) ende(false); else if (p.onGround && start(27)) o.ruck(.18); return true;
        case 'griff': return stoss(false);
        case 'welle': return stoss(true);
        case 'symbiont': return schildAn();
        case 'angriff': if (K.schwer && BW && (BW.r || BW.q)) return true; if (K.schwer && BW && !K.flug && a === 'kick' && p.onGround && !p.attack) return BW.ramme(); return K.flug ? (a === 'kick' ? stoss(false) : impuls()) : false;
        case 'haken': return K.flug ? impuls() : false;
        case 'ausweichen': if (!K.flug) return false; { const d = o.eingabe(), y = p.facing; K.dash = d ? { x: d.x, z: d.z, t: .22 } : { x: Math.cos(y) * K.seite, z: -Math.sin(y) * K.seite, t: .22 }; p.iFrames = Math.max(p.iFrames || 0, .35); klang.impuls(); return true; }
        case 'hand': return K.flug;
        case 'gleiten': case 'klettern': return true;
      }
      return false;
    };
    /* Autotuer: ein duenner Strahl schneidet die Scharniere durch (auto.js). */
    K.tuerArt = 'strahl'; K.tuer = function (ort, t) { if (t < .14) return; if (!(K.fremdT > 0)) klang.strahlAn(); K.fremdT = .06; K.fremdOrt = (K.fremdOrt || V()).copy(ort); K.fremdOrt.y += .55 - .9 * klemm((t - .14) / .44, 0, 1); };
    K.gesperrtB = () => !!(K.brenn || K.kern);
    K.anzeige = () => { const g = PK && PK.anzeige(); return PK && PK.an && g ? g : werte().concat(g || []); };
    const werte = () => [K.schwer && BW ? { k: 'Q', n: 'Streukanone', v: 1 - Math.max(0, BW.streuCd) / 1.35, zu: BW.streuCd > 0 } : { k: 'Q', n: 'Strahl', v: 1 - K.strahl.hitze, zu: K.strahl.zu }, ...(K.schwer && BW ? [{ k: 'F', n: 'Rammstoß', v: 1 - Math.max(0, BW.rammeCd) / 2.8, zu: BW.rammeCd > 0 }] : []), { k: 'E', n: K.schwer ? 'Kanonen' : 'Raketen', v: 1 - K.raketenCd / W.raketen.cd, zu: K.raketenCd > 0 }, { k: 'G', n: K.flug ? 'Einschlag' : 'Stoß', v: 1 - K.stossCd / W.stoss.cd, zu: K.stossCd > 0 }, { k: 'T', n: K.schild > 0 ? 'Schild ' + Math.ceil(K.schild) : 'Schild', v: K.schild > 0 ? K.schild / W.schild.dauer : 1 - K.schildCd / W.schild.cd, zu: K.schildCd > 0 && K.schild <= 0, an: K.schild > 0 }, { k: 'B', n: K.schwer ? 'Ausziehen' : 'Bollwerk', v: 1, an: K.schwer }];
    /* Was der Kampfhinweis bei diesem Helden nennt */
    const HL = { deckung: ['Deckung brechen'], wand: null, netz: null, ramme: null, luftEnde: ['Luftabschluss', 'F', 'Y', 'Tritt'], salve: ['Düsenhaken', 'Klick', 'X', 'Schlag'], feger: ['Düsentritt'], abschluss: ['Düsentritt'], luft: ['Düsentritt'], finale: ['Brennpunkt'] }, HS = Object.assign({}, HL, { salve: ['Doppelfaust', 'Klick', 'X', 'Schlag'], feger: ['Rammstoß'], abschluss: ['Rammstoß'], luft: ['Rammstoß'], deckung: ['Deckung zertrümmern'] });
    Object.defineProperty(K, 'hinweise', { get: () => K.schwer ? HS : HL });
    /* Knoepfe und Hilfe je Ruestung */
    const KNOEPFE = { tSchwung: 'Fliegen', tNetz: 'Strahl', tZip: 'Raketen', tWurf: 'Stoß', tSymbiont: 'Schild', tKatapult: 'Start', tGleiten: 'Turbo', tHaken: 'Packen' }, KNOEPFE_S = Object.assign({}, KNOEPFE, { tNetz: 'Streuen', tZip: 'Kanonen' });
    Object.defineProperty(K, 'knoepfe', { get: () => K.schwer ? KNOEPFE_S : KNOEPFE });
    const HILFE = [['Leertaste in der Luft', 'Triebwerke an'], ['W A S D + Maus', 'fliegen, wohin du schaust'], ['Leertaste / C', 'steigen / sinken'], ['Shift', 'Turbo'], ['V', 'Raketenstart, im Flug Triebwerke aus'], ['Q halten', 'Energiestrahl'], ['E', 'Zielraketen, Markierte zuerst'], ['4 5 6', 'Drohne, Störimpuls, Kernstrahl (freischalten: K)'], ['T', 'Schild'], ['R im Flug', 'Gegner packen: gegen eine Wand fliegen, hoch und R loslassen, Klick werfen, G Einschlag'], ['G', 'Stoßwelle, im Flug Einschlag'], ['Linksklick', 'Schläge mit Mini-Laser, auf Abstand Schnellfeuer'], ['F', 'Düsentritt'], ['1', 'Reparatur (ein Fokus-Feld)'], ['2', 'Brennpunkt: beide Strahlen auf ein Ziel'], ['3', 'Raketenhagel (zwei Felder)']], HILFE_S = [['B', 'BOLLWERK ausziehen, die Teile fliegen zur Base'], ['Linksklick', 'Hammer, Schwinger, Doppelfaust in den Boden; auf Abstand Schulterkanone'], ['F', 'Rammstoß mit Schub, wirft alle um'], ['Q', 'Streukanone: räumt alles vor dir weg'], ['E', 'drei schwere Kanonenschüsse'], ['R im Flug', 'Gegner packen: gegen eine Wand fliegen, hoch und R loslassen, Klick werfen, G Einschlag'], ['G', 'Bodenschlag, im Flug Einschlag'], ['T', 'Schild'], ['Panzerung', 'halber Schaden, kein Umfallen'], ['Leertaste in der Luft', 'Triebwerke, aber träger als FALKE'], ['1', 'Reparatur (ein Fokus-Feld)'], ['2', 'Brennpunkt: beide Strahlen auf ein Ziel'], ['3', 'Raketenhagel (zwei Felder)']];
    HILFE.unshift(['B', 'schwere Rüstung BOLLWERK rufen']); Object.defineProperty(K, 'hilfe', { get: () => K.schwer ? HILFE_S : HILFE });
    K.W = W; return K;
  };
})();
