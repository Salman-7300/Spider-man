/* ======================= Gemeinsames Werkzeug der Helden =======================
   Zielen, treffen und Licht fuer Helden mit eigenen Kraeften (orkan.js und
   die folgenden). Jeder Held bekommt seinen eigenen Satz in seiner Farbe. */
(function () {
  'use strict';
  /* ---- Aus der Hocke zielen ----
     Wer auf einem Autodach oder an der Dachkante hockt, schiesst und wirft
     kniend: ein Knie am Boden, Oberkoerper aufrecht, der Arm gestreckt zum
     Ziel. Vorher ging der Schuss los, waehrend beide Haende am Boden lagen.
     arm: { ort, hand }; stuetzt: die andere Hand haelt den Unterarm. */
  window.CITY_KNIEND = function (T, p) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, KN = { b: 0 }, lager = new Map(), Q = new T.Quaternion(), ort = V(); let w = 0, L_ = false, da = false;
    return function (v, dt, arm, x) {
      const soll = x.an && p.onGround && !p.attack && (!!arm || x.haelt) && (p.perchMix > .03 || w > .01); w = klemm(w + (soll ? dt * 6.5 : -dt * 4.5), 0, 1); if (arm) { ort.copy(arm.ort); L_ = arm.hand === 'L'; da = true; }
      if (w <= 0 || !da || !x.an || !v || !v.marionette || !v.knochen || p.attack) return w; const e = w * w * (3 - 2 * w), y = p.facing, z_ = x.zittern || 0, i = L_ ? 1 : -1, sh = .98, dx = ort.x - p.pos.x, dy = ort.y - p.pos.y - sh, dz = ort.z - p.pos.z, l = Math.hypot(dx, dy, dz) || 1, vx = (dx * Math.sin(y) + dz * Math.cos(y)) / l, lx = (dx * Math.cos(y) - dz * Math.sin(y)) / l, vy = dy / l;
      Object.assign(KN, { h: [-.05, 0, .50 + z_, .06, i * .30, 0], s: [.05 - vy * .25, i * .12, 0], k: [-.04 - vy * .3, i * -.36], kopf: [-.04 - vy * .3, i * -.36], fl: L_ ? [-.45, .15, .06, 1.35] : [.31, .17, 0, .02], fr: L_ ? [.31, -.17, 0, .02] : [-.45, -.15, .06, 1.35] });
      KN[L_ ? 'hl' : 'hr'] = [vx * .62, i * .16 + lx * .62, sh + vy * .62 + z_]; KN[L_ ? 'hr' : 'hl'] = x.stuetzt ? [vx * .34 + .02, i * .06 + lx * .34, sh - .075 + vy * .34] : [.16, i * -.42, .72];
      lager.clear(); for (const b of Object.values(v.knochen)) if (b && b.quaternion) lager.set(b, b.quaternion.clone()); const hp = v.knochen.hips && v.knochen.hips.position.clone(); v.marionette(KN, p.pos, p.facing, 1);
      if (e < 1) { for (const [b, q] of lager) b.quaternion.copy(Q.copy(q).slerp(b.quaternion, e)); if (hp) v.knochen.hips.position.lerpVectors(hp, v.knochen.hips.position, e); } v.root.updateMatrixWorld(true); return w;
    };
  };
  window.CITY_KRAFT = function (T, o, F) {
    const p = o.player, G = o.enemies, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => Math.max(a, Math.min(b, v)), zu = () => Math.random() * 2 - 1;
    const g = new T.Group(); g.name = 'Kraft_' + F.name; g.visible = false; o.szene.add(g); const uZ = { value: 0 }, A = { g, uZ, V, klemm, zu, zeit: 0, arm: null };
    const tmp = V(), tmp2 = V(), tmp3 = V(), hell = new T.Color(F.hell), tief = new T.Color(F.tief), glsl = (c) => 'vec3(' + [c.r, c.g, c.b].map((v) => v.toFixed(3)).join(',') + ')';
    A.lebt = (e) => e && !e.dead && !e.gehalten && !e.unsichtbar && e.pos;

    /* ---- Ring am Boden, Lichtkugel, Teilchen ---- */
    const zusatz = { transparent: true, depthWrite: false, blending: T.AdditiveBlending }, wellen = [], kugeln = [];
    for (let i = 0; i < 6; i++) {
      const m = new T.ShaderMaterial(Object.assign({ side: T.DoubleSide, uniforms: { t: { value: 0 }, f: { value: new T.Color(F.hell) } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform float t;uniform vec3 f;varying vec2 u;void main(){float r=length(u);if(r>1.)discard;float a=exp(-pow(abs((r-t*.92)*(9.+6.*t)),2.))*(1.-t);a+=.14*(1.-t)*(1.-t)*smoothstep(t,0.,r);gl_FragColor=vec4(f*a*.85,1.);}' }, zusatz));
      const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.rotation.x = -Math.PI / 2; q.visible = false; q.renderOrder = 6; g.add(q); wellen.push({ q, m, t: 9, dauer: .5 });
      const k = new T.ShaderMaterial(Object.assign({ uniforms: { t: { value: 0 }, s: { value: 1 } }, vertexShader: 'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
        fragmentShader: `uniform float t,s;varying vec3 n,v;void main(){float r=abs(dot(normalize(n),normalize(v)));vec3 c=mix(${glsl(tief)},vec3(1.),pow(r,1.8)*(1.-t));gl_FragColor=vec4(c*pow(r,1.2+3.*t)*(1.-t)*(1.-t)*1.25*s,1.);}` }, zusatz)); const b = new T.Mesh(new T.SphereGeometry(1, 18, 12), k); b.visible = false; b.renderOrder = 7; g.add(b); kugeln.push({ q: b, m: k, t: 9, r: 1 });
    }
    A.welle = function (ort, weit, dauer, farbe) { const w = wellen.find((q) => q.t >= q.dauer) || wellen[0]; w.t = 0; w.dauer = dauer || .5; w.q.position.set(ort.x, ort.y + .06, ort.z); w.q.scale.setScalar(weit); w.m.uniforms.f.value.setHex(farbe || F.hell); w.q.visible = true; };
    A.kugel = function (ort, r, s) { const b = kugeln.find((q) => q.t >= 1) || kugeln[0]; b.t = 0; b.r = r; b.m.uniforms.s.value = s || .7; b.q.position.copy(ort); b.q.visible = true; };
    const N = F.teilchen || 220, tp = new Float32Array(N * 3), tf = new Float32Array(N * 4), ts = new Float32Array(N), teil = []; let tn = 0; for (let i = 0; i < N; i++) teil.push({ t: 1, d: 1, v: V(), s: 0, f: [1, 1, 1], rauch: false, fall: 9 });
    const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(tp, 3).setUsage(T.DynamicDrawUsage)); tg.setAttribute('farbe', new T.BufferAttribute(tf, 4).setUsage(T.DynamicDrawUsage)); tg.setAttribute('gross', new T.BufferAttribute(ts, 1).setUsage(T.DynamicDrawUsage));
    const punkte = new T.Points(tg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 farbe;attribute float gross;varying vec4 f;void main(){f=farbe;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(gross*620./max(.4,-m.z),0.,120.);}',
      fragmentShader: 'varying vec4 f;void main(){float r=length(gl_PointCoord*2.-1.);float a=smoothstep(1.,0.,r);gl_FragColor=vec4(f.rgb*a*a,f.a*a);}' })); punkte.frustumCulled = false; punkte.renderOrder = 7; g.add(punkte);
    const HF = [hell.r, hell.g, hell.b];
    A.funke = function (ort, v, s, d, f, rauch, fall) { const i = tn++ % N, q = teil[i]; q.t = 0; q.d = d; q.v.copy(v); q.s = s; q.f = f || HF; q.rauch = !!rauch; q.fall = fall === undefined ? 9 : fall; tp[i * 3] = ort.x; tp[i * 3 + 1] = ort.y; tp[i * 3 + 2] = ort.z; };
    A.spritzer = function (ort, n, kraft, gross) { for (let i = 0; i < n; i++) A.funke(ort, tmp3.set(zu() * kraft, Math.random() * kraft, zu() * kraft), gross || .045, .25 + Math.random() * .35); };
    function teilchen(dt) {
      let l = false; for (let i = 0; i < N; i++) { const q = teil[i]; if (q.t >= 1) { ts[i] = 0; tf[i * 4] = tf[i * 4 + 1] = tf[i * 4 + 2] = tf[i * 4 + 3] = 0; continue; } l = true; q.t = Math.min(1, q.t + dt / q.d); const a = 1 - q.t; tp[i * 3] += q.v.x * dt; tp[i * 3 + 1] += q.v.y * dt; tp[i * 3 + 2] += q.v.z * dt;
        if (q.rauch) { q.v.multiplyScalar(Math.max(0, 1 - 2 * dt)); ts[i] = q.s * (.5 + 1.6 * q.t); tf[i * 4] = q.f[0] * a * .35; tf[i * 4 + 1] = q.f[1] * a * .35; tf[i * 4 + 2] = q.f[2] * a * .35; tf[i * 4 + 3] = a * a * .42; } else { q.v.y -= q.fall * dt; ts[i] = q.s * a; tf[i * 4] = q.f[0] * a; tf[i * 4 + 1] = q.f[1] * a; tf[i * 4 + 2] = q.f[2] * a; tf[i * 4 + 3] = 0; } }
      punkte.visible = l; if (l) tg.attributes.position.needsUpdate = tg.attributes.farbe.needsUpdate = tg.attributes.gross.needsUpdate = true; return l;
    }

    /* ---- Treffen ---- */
    A.stosse = function (e, x, z, kraft, steig) { if (o.wucht && o.wucht(e, x, z, kraft, steig)) return; const f = 1 - ((e.typ && e.typ.standfest) || 0) * .35; if (e.boss) { e.vel.x += x * kraft * .18; e.vel.z += z * kraft * .18; return; } e.vel.set(x * kraft * f, steig, z * kraft * f); if (!e.dead) { e.geworfen = Math.max(e.geworfen || 0, .9); e.staggerT = Math.max(e.staggerT || 0, 1.25); } };
    A.flaeche = function (ort, weit, dmg, kraft, steig, jeder) {
      let n = 0; for (const e of G.slice()) { if (!A.lebt(e)) continue; const dx = e.pos.x - ort.x, dz = e.pos.z - ort.z, dy = e.pos.y + .9 - ort.y, d = Math.hypot(dx, dz), D = Math.hypot(dx, dy * .8, dz); if (D > weit) continue; const s = 1 - .55 * D / weit, l = d || 1; if (e.nieder) e.iFrames = 0; o.brichAb(e); A.schaden(e, dmg * s, 'kick'); if (kraft && !(o.schlag310 && o.schlag310.welle(e, dx / l, dz / l, kraft * (.4 + .6 * s), steig * (.6 + .4 * s), D))) A.stosse(e, dx / l, dz / l, kraft * s, steig * (.6 + .4 * s)); if (jeder) jeder(e); n++; } return n; };
    A.eigen = 0; A.schaden = function (e, d, art) { A.eigen++; try { o.schaden(e, d, art); } finally { A.eigen--; } };
    const blick = V(), von = V(); A.blick = blick;
    A.blickHolen = function () { o.kamera.getWorldDirection(blick); von.copy(o.kamera.position); return blick; };
    A.ziele = function (zahl, weit, min) { A.blickHolen(); const l = []; for (const e of G) { if (!A.lebt(e) || e.anWand) continue; tmp.set(e.pos.x - von.x, e.pos.y + 1 - von.y, e.pos.z - von.z); const d = tmp.length(); if (e.pos.distanceTo(p.pos) > weit) continue; const c = tmp.dot(blick) / (d || 1); if (c < min) continue; l.push([c - d * .0012, e]); } return l.sort((a, b) => b[0] - a[0]).slice(0, zahl).map((q) => q[1]); };
    A.nah = function (ort, weit, ohne) { let b = null, bd = weit; for (const e of G) { if (!A.lebt(e) || ohne && ohne.has(e)) continue; const d = e.pos.distanceTo(ort); if (d < bd) { bd = d; b = e; } } return b; };
    A.mitte = (e) => V(e.pos.x, e.pos.y + 1.1 * ((e.typ && e.typ.groesse) || 1), e.pos.z);
    A.ziel = function (weit, min) { const e = A.ziele(1, weit, min)[0]; if (e && o.frei(p.pos.x, p.pos.y + 1.3, p.pos.z, e.pos.x, e.pos.y + 1.1, e.pos.z)) return { e, ort: A.mitte(e) }; A.blickHolen(); /* erst ab dem Helden zaehlen, nicht was dahinter bei der Kamera steht */ const vorn = klemm(tmp.set(p.pos.x - von.x, p.pos.y + 1.2 - von.y, p.pos.z - von.z).dot(blick) + .4, 0, 9); von.addScaledVector(blick, vorn); const ende = von.clone().addScaledVector(blick, weit + 6), f = o.trifft(von, ende); return { e: null, ort: von.clone().lerp(ende, Math.min(1, f)) }; };
    A.zeige = function (ort, hand, t) { A.arm = { ort: ort.clone(), hand, t: t || .24 }; };

    /* ---- Fliegen in kleinen Schritten, mit Waenden und Boden ----
       Gibt 'boden' zurueck, sobald die Figur aufsetzt. */
    const alt = V();
    A.bewege = function (dt, steigt) {
      const weg = p.vel.length() * dt, n = Math.max(1, Math.ceil(weg / .35)), h = dt / n; let auf = false;
      for (let i = 0; i < n && !auf; i++) { alt.copy(p.pos); p.pos.addScaledVector(p.vel, h); p.onGround = false; const vy = p.vel.y; o.koerper(p, alt.y); const y = o.boden(p.pos.x, p.pos.z, alt.y + .4); if (p.pos.y <= y + .02) { p.pos.y = y; p.onGround = true; } if (p.onGround && !(steigt && vy >= 0)) auf = true; /* vy von vor dem Aufsetzen: koerper() nullt es, sonst hing der Held bis zu 1,9 s fest */ }
      o.grenzen(); if (p.wall) p.wall = null; return auf ? 'boden' : null;
    };
    A.uhren = function (dt) { for (const t of ['attackCd', 'iFrames', 'hurtCd', 'regenCd', 'hitT', 'landT', 'comboTimer']) if (p[t] > 0) p[t] -= dt; };

    /* ---- Haltung weich hineinblenden ---- */
    const lager = new Map(), Q = new T.Quaternion();
    A.haltung = function (v, P, ein, yaw, ort) {
      const B = Object.values(v.knochen), weich = ein < 1; let hp = null; if (weich) { lager.clear(); for (const b of B) if (b && b.quaternion) lager.set(b, b.quaternion.clone()); hp = v.knochen.hips && v.knochen.hips.position.clone(); }
      v.marionette(P, ort || p.pos, yaw === undefined ? p.facing : yaw, A.mass || 1);
      if (weich) { const w = ein * ein * (3 - 2 * ein); for (const [b, q] of lager) b.quaternion.copy(Q.copy(q).slerp(b.quaternion, w)); if (hp) v.knochen.hips.position.lerpVectors(hp, v.knochen.hips.position, w); v.root.updateMatrixWorld(true); }
    };
    A.mische = (a, b, u) => a.map((v, i) => v + ((b[i] || 0) - v) * u);

    /* ---- Je Bild ---- */
    A.takt = function (dt, da) {
      A.zeit += dt; uZ.value = A.zeit % 50;
      if (A.arm) { A.arm.t -= dt; if (da && !p.flug) { p.schussZiel.copy(A.arm.ort); p.schussHand = A.arm.hand; p.schussT = A.arm.t > 0 ? klemm(A.arm.t + .02, .02, .225) : 0; } if (A.arm.t <= 0) A.arm = null; }
      const l = teilchen(dt); let w2 = false;
      for (const w of wellen) { if (w.t >= w.dauer) { w.q.visible = false; continue; } w2 = true; w.t += dt; w.m.uniforms.t.value = Math.min(1, w.t / w.dauer); }
      for (const b of kugeln) { if (b.t >= 1) { b.q.visible = false; continue; } w2 = true; b.t = Math.min(1, b.t + dt / .30); b.m.uniforms.t.value = b.t; b.q.scale.setScalar(b.r * (.35 + .65 * Math.sqrt(b.t))); }
      g.visible = da || l || w2 || !!(A.wach && A.wach()); return g.visible;
    };
    return A;
  };
})();
