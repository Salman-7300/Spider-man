/* ======================= BERGFORM =======================
   Taste B: BASALT laesst den Stein ganz heraus. Er schlaegt beide Faeuste in
   die Strasse, Risse laufen los, und der Fels waechst an ihm hoch, bis nur
   noch ein Berg dasteht: groesser, schwerer, mit offenem Kern in der Brust.
   Etwa 25 Sekunden lang wiegt jeder Schlag mehr, aus jedem Treffer schiesst
   eine Saeule, und Treffer steckt er weg. Danach broeckelt alles ab.

   Die Glut dafuer sammelt er im Kampf. Eigene Figur (held-basaltberg.glb),
   sie waechst per Shader von unten nach oben um ihn herum.

   window.CITY_BERGFORM(THREE, K, o, A) -> { ruf, takt, weg, an, glut } */
(function () {
  'use strict';
  /* ---- Der Fels waechst: Bruchkante laeuft am Koerper hoch und glueht ---- */
  function stoff(m, uW, uG) {
    const alt = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = function (sh, r) {
      if (alt) alt.call(this, sh, r); sh.uniforms.bergW = uW; sh.uniforms.bergG = uG;
      sh.vertexShader = 'varying vec3 vBergP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBergP=position;');
      sh.fragmentShader = 'uniform float bergW,bergG;varying vec3 vBergP;\n' + sh.fragmentShader.replace('void main() {', `void main() {
        vec3 bZ=floor(vBergP*vec3(15.,15.,9.)); float bR=fract(sin(dot(bZ,vec3(12.99,78.23,37.72)))*43758.55), bH=-vBergP.z/2.65+abs(vBergP.x)*.10+bR*.16, bK=bergW*1.40-bH; if(bK<0.) discard;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n diffuseColor.rgb*=1.-.94*clamp(totalEmissiveRadiance.r*1.6,0.,1.); { vec3 q=vBergP*vec3(1.,1.,.8); float a=sin(q.x*47.+sin(q.z*31.)*2.1+sin(q.y*39.)*1.4)*sin(q.z*41.+sin(q.x*29.)*2.3), c=smoothstep(.62,.0,abs(a)); totalEmissiveRadiance*=bergG*(.10+1.05*c*c); totalEmissiveRadiance.g*=.55+.75*c; } if(bergW<.999) totalEmissiveRadiance+=vec3(1.,.34,.05)*(1.9*exp(-bK*22.)+.22*exp(-bK*5.));');
    }; m.customProgramCacheKey = () => key + '|berg1'; m.needsUpdate = true;
  }
  window.CITY_BERGFORM = function (T, K, o, A) {
    const p = o.player, V = A.V, klemm = A.klemm, zu = A.zu, FE = K.fels, S = o.SFX, PI = Math.PI, gl = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const R = { an: false, glut: .4, rest: 0, dauer: 25, cd: 0, zuletzt: -999, zaehler: { an: 0, aus: 0, treffer: 0 } }, GROSS = 1.17, uW = { value: 0 }, uG = { value: 1 }; let haut = null, anzug = null, szene = null, wartet = false, faellt = -1, schrittWeg = 0, schrittAlt = null, seite = 1;

    const wachsStoff = (m) => stoff(m, uW, uG);
    R.bereite = function () { if (haut) return Promise.resolve(true); return o.bergHaut().then((h) => { if (!h || !h.berg || !h.berg.length) return false; if (!haut) { haut = h.berg; anzug = h.anzug || []; for (const m of haut) wachsStoff(m.material); } return true; }); };
    const zeig = (b, a) => { if (haut) for (const m of haut) m.visible = b; if (anzug) for (const m of anzug) m.visible = a; };
    const groesse = (g) => { A.mass = g; const v = o.visual(); if (v && v.root) v.root.scale.setScalar(g); };

    /* ---- Klang ---- */
    const klang = {
      ruf() { S.tone(58, 1.1, 'sine', .26, 1.5); S.noise(.9, .12, 0, { tp: 360 }); }, faeuste() { if (S.ton) S.ton('knall', { v: .95, rate: .5 }); S.tone(36, 1.2, 'sine', .46, .5); S.noise(.7, .40, 0, { tp: 620 }); }, waechst() { S.noise(1.7, .26, 0, { tp: 900 }); S.tone(44, 1.7, 'sawtooth', .10, 2.4); S.tone(30, 1.8, 'sine', .30, 1.6); },
      dock(k) { S.noise(.06, .26 * k, 0, { tp: 1400 }); S.tone(96 + Math.random() * 40, .14, 'square', .07 * k, .5); }, maske() { S.noise(.14, .34, 0, { tp: 1800 }); S.tone(62, .7, 'sine', .36, .5); S.tone(210, .5, 'triangle', .10, .6); },
      bruellt() { S.tone(74, 1.5, 'sawtooth', .20, .62); S.tone(112, 1.4, 'sawtooth', .12, .58); S.tone(41, 1.6, 'sine', .40, .7); S.noise(1.3, .30, 0, { tp: 760 }); }, aus() { S.noise(1.1, .28, 0, { tp: 1100 }); S.tone(66, .9, 'sine', .22, .5); if (S.ton) S.ton('knall', { v: .4, rate: .6 }); }, schritt() { S.tone(46, .20, 'sine', .20, .5); S.noise(.09, .10, 0, { tp: 480 }); }
    };

    /* ---- Haltungen ---- [vorn, links, hoch] */
    const ST = { b: 0, h: [0, 0, .92, .04, 0, 0], s: [.04, 0, 0], k: [0, 0], kopf: [.04, 0], hl: [.06, .32, .86], hr: [.06, -.32, .86], fl: [.06, .18, .10, 0], fr: [-.08, -.19, .10, 0] }, H = (q) => Object.assign({}, ST, q);
    const W = {
      steht: ST, blickt: H({ h: [0, 0, .90, .08, 0, 0], s: [.10, 0, 0], kopf: [.42, 0], hl: [.36, .16, 1.16], hr: [.36, -.16, 1.16], fl: [.10, .22, .10, 0], fr: [-.14, -.23, .10, 0] }),
      holt: H({ h: [-.08, 0, .98, -.20, 0, 0], s: [-.28, 0, 0], kopf: [-.10, 0], hl: [-.14, .26, 1.96], hr: [-.14, -.26, 1.96], fl: [.14, .26, .10, 0], fr: [-.22, -.27, .10, .3] }),
      rein: H({ h: [.14, 0, .48, .70, 0, 0], s: [.52, 0, 0], kopf: [-.10, 0], hl: [.62, .24, .05], hr: [.62, -.24, .05], fl: [.32, .34, .10, 0], fr: [-.42, -.34, .13, .85] }), ringt: H({ h: [.12, 0, .52, .62, 0, .03], s: [.44, 0, .03], kopf: [-.45, .10], hl: [.60, .25, .06], hr: [.60, -.25, .06], fl: [.32, .34, .10, 0], fr: [-.42, -.34, .13, .85] }),
      hebt: H({ h: [.02, 0, .78, .26, 0, 0], s: [.26, 0, 0], kopf: [.18, 0], hl: [.34, .46, .72], hr: [.34, -.46, .72], fl: [.24, .32, .10, 0], fr: [-.28, -.33, .10, .2] }), ballt: H({ h: [0, 0, .90, -.04, 0, 0], s: [-.08, 0, 0], kopf: [.28, 0], hl: [.24, .54, 1.02], hr: [.24, -.54, 1.02], fl: [.18, .30, .10, 0], fr: [-.22, -.31, .10, .05] }),
      bruellt: H({ h: [.05, 0, .88, -.14, 0, 0], s: [-.26, 0, 0], kopf: [-.48, 0], hl: [-.06, .86, 1.26], hr: [-.06, -.86, 1.26], fl: [.22, .34, .10, 0], fr: [-.24, -.35, .10, .05] }), drohend: H({ h: [.03, 0, .84, .20, .10, 0], s: [.20, -.05, 0], kopf: [-.20, 0], hl: [.36, .46, .92], hr: [.28, -.50, .90], fl: [.28, .28, .10, 0], fr: [-.26, -.30, .10, .1] })
    };
    const LISTE = [[0, 'steht'], [.35, 'blickt'], [.80, 'blickt'], [1.12, 'holt'], [1.28, 'holt'], [1.42, 'rein', 1], [1.95, 'rein'], [2.15, 'ringt'], [2.40, 'rein'], [2.65, 'ringt'], [3.30, 'hebt'], [3.85, 'ballt'], [4.10, 'ballt'], [4.42, 'bruellt'], [5.05, 'bruellt'], [5.50, 'drohend'], [6, 'drohend']], F = ['h', 's', 'kopf', 'hl', 'hr', 'fl', 'fr'];
    function haltung(t) { let i = 0; while (i < LISTE.length - 2 && t >= LISTE[i + 1][0]) i++; const a = LISTE[i], b = LISTE[i + 1], u = klemm((t - a[0]) / (b[0] - a[0]), 0, 1), k = b[2] ? u ** 2.6 : u * u * (3 - 2 * u), P = { b: 0, k: [0, 0] }; for (const n of F) P[n] = W[a[1]][n].map((x, j) => x + (W[b[1]][n][j] - x) * k); return P; }
    const KAM = [[0, 1.10, [2.05, .75, 1.30], [1.70, .55, 1.38], [0, 0, 1.25], [0, 0, 1.30], 42, 37], [1.10, 2.02, [2.9, -1.7, .32], [2.6, -1.5, .40], [.2, 0, .95], [.35, 0, .55], 54, 50], [2.02, 2.72, [2.5, 1.75, .55], [2.2, 1.5, .70], [.25, 0, .55], [.15, 0, .80], 44, 41], [2.72, 3.55, [-1.9, 1.25, 1.05], [-1.7, 1.5, 1.35], [0, 0, 1.0], [0, 0, 1.35], 46, 44], [3.55, 4.25, [1.10, .25, 1.92], [.95, .16, 1.95], [0, 0, 1.86], [0, 0, 1.90], 36, 32], [4.25, 6, [3.5, -.95, .36], [4.3, -1.1, .50], [0, 0, 1.25], [0, 0, 1.40], 50, 46]];
    const DAUER = 5.7;

    function film(schnell) {
      const O = p.pos.clone(), F0 = o.film(); let y = p.facing, frei = -1; for (const d of [0, .6, -.6, 1.2, -1.2, 2, -2, PI]) { const f = V(Math.sin(p.facing + d), 0, Math.cos(p.facing + d)), w = o.trifft(V(O.x, O.y + 1.2, O.z), V(O.x + f.x * 4.6, O.y + .8, O.z + f.z * 4.6)); if (w > frei + .04) { frei = w; y = p.facing + d; } if (frei > .98) break; }
      const f = V(Math.sin(y), 0, Math.cos(y)), l = V(Math.cos(y), 0, -Math.sin(y)), yv = p.facing, B = { t: 0 }, kp = V(), kz = V(), M = new T.Matrix4(), q2 = new T.Quaternion(), hoch = V(0, 1, 0), welt = (q) => V(O.x + f.x * q[0] + l.x * q[1], O.y + q[2], O.z + f.z * q[0] + l.z * q[1]), einmal = (k, t, tun) => { if (!B[k] && B.t >= t) { B[k] = true; tun(); } }; szene = B; const kn = (n) => { const v = o.visual(), b = v.knochen[n]; return b ? b.getWorldPosition(V()) : V(O.x, O.y + 1, O.z); };
      const KN = ['lefthand', 'righthand', 'leftforearm', 'rightforearm', 'leftleg', 'rightleg', 'leftarm', 'rightarm', 'spine1', 'spine2', 'hips', 'leftfoot', 'rightfoot'];
      const stroem = (n, d, gr) => FE.sammle(O, (i) => kn(KN[(i * 5 + n) % KN.length]).add(V(Math.sin(i * 2.4) * .12, 0, Math.cos(i * 2.4) * .12)), n, d, { gr, weit: 2.9, streu: d * .5, fertig: () => { if (Math.random() < .35) klang.dock(.5); } });
      const Z = {
        dauer: DAUER, ab: schnell ? 1.12 : 0, rate: schnell ? 1.75 : 1, tempo: [[1.30, .5], [1.44, 1], [4.02, .4], [4.16, 1]], text: schnell ? [] : [[.25, .85, 'BASALT', '#ffb07a', '„Ihr wolltet Stein. Hier.“']], titel: [[4.45, 1.05, 'BERGFORM', 'nichts wirft ihn um', '#ff7a3a']], weich: true,
        schritt(dt, F1) { B.t = F1.t; p.pos.copy(O); p.vel.set(0, 0, 0); p.iFrames = Math.max(p.iFrames || 0, .3); p.facing = yv + Math.atan2(Math.sin(y - yv), Math.cos(y - yv)) * gl(0, .35, F1.t - Z.ab); uW.value = .02 + .30 * gl(1.45, 2.35, B.t) + .40 * gl(2.35, 3.35, B.t) + .28 * gl(3.35, 4.05, B.t); groesse(1 + (GROSS - 1) * gl(2.9, 4.3, B.t)); },
        pose(v) { const Q = haltung(B.t), z = B.t > 1.5 && B.t < 3.4 ? .010 * Math.sin(B.t * 63) : B.t > 4.35 && B.t < 5.1 ? .008 * Math.sin(B.t * 50) : 0; Q.h[1] += z; Q.h[2] += z * .5; Q.natur = true; v.marionette(Q, p.pos, p.facing, A.mass || 1); if (v.handForm) { v.handForm('L', 'faust', null, null, 1); v.handForm('R', 'faust', null, null, 1); } },
        takt(dt) {
          if (B.vorbei) return; einmal('a', .30, () => { klang.ruf(); FE.risse(O.x, O.y, O.z, 2.2, .1, 2.2); });
          einmal('b', 1.42, () => { klang.faeuste(); o.ruck(.55); const h = welt([.62, 0, 0]); o.bruch(h, 1.1); for (const [g_, w] of [[4, 0], [8, .06], [13, .14]]) FE.risse(O.x, O.y, O.z, g_, w, 4.2); A.welle(O, 13, .9, 0xc2461a); for (let i = 0; i < 3; i++) o.staub(V(O.x + zu(), O.y, O.z + zu()), 2.2); FE.brocken(h, 14, 7, .16); zeig(true, true); });
          einmal('c', 1.55, () => { klang.waechst(); for (let i = 0; i < 9; i++) { const w = i / 9 * 6.28 + .3, r = 2.6 + (i % 3) * .5; K.saeule(O.x + Math.cos(w) * r, o.boden(O.x + Math.cos(w) * r, O.z + Math.sin(w) * r, O.y + .8), O.z + Math.sin(w) * r, .7 + (i * 7 % 5) * .28, { r: .55 + (i % 3) * .15, warte: i * .05, dauer: 3.1, kx: Math.cos(w) * .3, kz: Math.sin(w) * .3 }); } });
          if (B.t > 1.6 && B.t < 3.25 && (B.s = (B.s || 0) - dt) <= 0) { B.s = .09; stroem(4, .46, .15); } if (B.t > 1.6 && B.t < 3.5) o.ruck(.05);
          einmal('d', 3.98, () => { klang.maske(); o.ruck(.22); if (F0.blitz) F0.blitz('weiss kurz'); A.kugel(kn('head'), 1.1, .5); FE.brocken(kn('head'), 6, 3, .07); });
          einmal('e', 4.40, () => { klang.bruellt(); o.ruck(.6); o.bruch(O.clone(), 1.2); K.ring(O, 2.4, 9, 1.5, 0, 1.5); K.ring(O, 4.6, 13, 1.1, .08, 1.4); A.welle(O, 17, 1, 0xff7a3a); A.kugel(kn('spine2'), 3.2, .5); for (let i = 0; i < 5; i++) o.staub(V(O.x + zu() * 2, O.y, O.z + zu() * 2), 2.8); FE.brocken(V(O.x, O.y + .3, O.z), 20, 9, .17); if (o.schreck) o.schreck(O, 24); A.flaeche(V(O.x, O.y + .7, O.z), 7, 40, 13, 7); });
        },
        kamera(cam, begrenze, dt, F1) {
          let k = KAM[0]; for (const q of KAM) if (B.t >= q[0]) k = q; const u = klemm((B.t - k[0]) / (k[1] - k[0]), 0, 1), w = u * (2 - u) * .6 + u * .4; if (B.K !== k) { B.K = k; B.sp = 1; const pr = (s) => Math.min(1, begrenze(V(O.x, O.y + 1.2, O.z), welt([k[2][0], k[2][1] * s, k[2][2]]))), r1 = pr(1); if (r1 < .85 && pr(-1) > r1 + .1) B.sp = -1; if (F0.lichtWahl) F0.lichtWahl(F1, { az: .8, hoch: .55, kraft: 1.15, fuell: 1.2 }, kp, V(O.x, O.y + 1.3, O.z)); }
          const m = (a, c) => [a[0] + (c[0] - a[0]) * w, (a[1] + (c[1] - a[1]) * w) * B.sp, a[2] + (c[2] - a[2]) * w]; kp.copy(welt(m(k[2], k[3]))); kz.copy(welt(m(k[4], k[5]))); begrenze(V(O.x, O.y + 1.25, O.z), kp); const by = o.boden(kp.x, kp.z, kp.y + .5) + .16; if (kp.y < by) kp.y = by; const s = o.wackeln ? o.wackeln() : 0; if (s > 0) { kp.x += zu() * s * .16; kp.y += zu() * s * .16; kp.z += zu() * s * .16; }
          cam.position.copy(kp); M.lookAt(kp, kz, hoch); q2.setFromRotationMatrix(M); cam.quaternion.copy(q2); cam.fov = k[6] + (k[7] - k[6]) * w; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const L = o.linse && o.linse(); if (L) { L.an = 1; L.fokus = Math.max(.5, kp.distanceTo(V(O.x, O.y + 1.2, O.z))); L.staerke = .9; L.rand = .12; L.blende = .010; }
        },
        ende() { B.vorbei = true; szene = null; p.pos.copy(O); p.facing = y; los(); }
      }; return Z;
    }
    function los() { R.an = true; R.rest = R.dauer; R.glut = 0; R.zaehler.an++; uW.value = 1; zeig(true, false); groesse(GROSS); faellt = -1; schrittAlt = null; if (o.fertig) o.fertig(true); }

    /* ---- Der Berg zerfaellt ---- */
    R.weg = function (sofort) {
      if (!R.an && faellt < 0) return; R.an = false; if (sofort) { faellt = -1; uW.value = 0; if (haut) for (const m of haut) m.visible = false; groesse(1); if (anzug && o.ist()) for (const m of anzug) m.visible = true; if (o.fertig) o.fertig(false); return; }
      faellt = 0; R.zaehler.aus++; klang.aus(); o.ruck(.16); zeig(true, true); o.staub(p.pos, 2.4); A.welle(p.pos, 5, .5, 0xa8521c); if (o.fertig) o.fertig(false);
    };
    R.ruf = function () {
      if (szene || wartet) return true; if (R.an) { if (R.dauer - R.rest > 1.2) { R.glut = Math.max(0, R.rest / R.dauer - .15); R.weg(); } return true; }
      const nein = o.bergNein(); if (nein) { o.popup(nein); return true; } if (R.glut < .999) { o.popup('Noch zu wenig Glut: ' + Math.floor(R.glut * 100) + ' %. Kämpfen heizt ihn auf.'); K.klang.leer(); return true; }
      wartet = true; R.bereite().then((ok) => { wartet = false; if (!ok) { o.popup('Die Bergform konnte nicht geladen werden.'); return; } if (o.bergNein() || !o.ist()) return; const t = A.zeit, schnell = o.gefahr() || t - R.zuletzt < 70; R.zuletzt = t; K.ende(false); uW.value = .02; o.film().fremd(film(schnell)); }).catch((e) => { wartet = false; console.warn('Bergform:', e && e.message || e); }); return true;
    };
    R.szene = () => szene; R.heiz = (k) => { if (!R.an && !szene) { const alt = R.glut; R.glut = Math.min(1, R.glut + k); if (alt < 1 && R.glut >= 1 && o.ist()) { K.klang.voll(); o.popup('Bergform bereit (B)'); } } };
    /* Ein Treffer im Berg: der Boden schlaegt mit zu */
    R.trifft = function (e, m, k) { if (!R.an) return; R.zaehler.treffer++; const y = o.boden(e.pos.x, e.pos.z, e.pos.y + 1); if (e.pos.y - y < 1.6) { K.saeule(e.pos.x + zu() * .3, y, e.pos.z + zu() * .3, 1.1 + 1.1 * k, { r: .75, dauer: 1 }); A.flaeche(V(e.pos.x, y + .7, e.pos.z), 2.6, 9 + 9 * k, 7, 6); } o.ruck(.10 + .10 * k); };
    R.takt = function (dt, v) {
      if (o.ist()) R.heiz(dt * .0035);
      if (faellt >= 0) { faellt += dt; const u = klemm(faellt / 1.15, 0, 1); uW.value = 1 - u; groesse(1 + (GROSS - 1) * (1 - gl(0, .5, u))); if (v && v.knochen && Math.random() < dt * 42) { const L = Object.values(v.knochen).filter(Boolean), b = L[Math.random() * L.length | 0].getWorldPosition(V()); FE.stueck(b, V(zu() * 2, 1 + Math.random() * 1.5, zu() * 2), .10 + Math.random() * .13, 1.3, { y0: o.boden(p.pos.x, p.pos.z, p.pos.y + .5) }); } if (u >= 1) { faellt = -1; if (haut) for (const m of haut) m.visible = false; groesse(1); } return; }
      if (!R.an) return; if (!o.ist() || p.dead) { R.weg(true); return; } const F0 = o.film(), fremd = F0 && F0.an; groesse(fremd ? 1 : GROSS); if (haut && !haut[0].visible) zeig(true, false); if (!fremd) R.rest -= dt; uG.value = .85 + .35 * Math.sin(A.zeit * 3.1) + (R.rest < 4 ? .5 * Math.sin(A.zeit * 14) : 0); if (R.rest <= 0) { R.weg(); return; }
      if (p.onGround && p.state === 'ground') { if (schrittAlt) { schrittWeg += Math.hypot(p.pos.x - schrittAlt.x, p.pos.z - schrittAlt.z); if (schrittWeg > 1.35) { schrittWeg = 0; seite = -seite; const x = p.pos.x + Math.cos(p.facing) * .22 * seite, z = p.pos.z - Math.sin(p.facing) * .22 * seite; klang.schritt(); o.ruck(.05); FE.risse(x, p.pos.y, z, 1.3, 0, .8); FE.brocken(V(x, p.pos.y + .05, z), 2, 2, .06); } } schrittAlt = { x: p.pos.x, z: p.pos.z }; } else schrittAlt = null;
      if (Math.random() < dt * 14 && v && v.knochen && v.knochen.spine2) { const b = v.knochen.spine2.getWorldPosition(V()); A.funke(b.add(V(zu() * .4, .3, zu() * .4)), V(zu() * .4, 1.2 + Math.random(), zu() * .4), .04, .9, null, false, -1); }
    };
    return R;
  };
  /* Fuer Szenen mit dem Helfer: eine zweite Haut, die an ihm hochwaechst. setz(0..1) */
  window.CITY_BERGFORM.figur = function (berg, anzug) { const uW = { value: 0 }, uG = { value: 1 }; for (const m of berg) stoff(m.material, uW, uG); let an = -1; return { setz(w) { uW.value = w; const z = w <= .01 ? 0 : w >= .999 ? 2 : 1; if (z === an) return; an = z; for (const m of berg) m.visible = z > 0; for (const m of anzug) m.visible = z < 2; } }; };
})();
