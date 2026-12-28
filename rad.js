/* ======================= Raeder und E-Scooter =======================
   Auf der Fahrbahn, rechts neben den Autos: Passanten auf Fahrraedern und
   E-Scootern. Sie treten in die Pedale, halten an der Ampel, weichen
   geparkten Wagen aus und legen sich in die Fahrt. Wird einer angegriffen
   oder angefahren, faellt das Rad um und bleibt eine Weile liegen.
   Es sind dieselben Leute wie auf dem Gehweg; wer weit weg und ausser Sicht
   ist, steigt aufs Rad, wer aus dem Bild faehrt, wieder ab.

   window.CITY_RAD(THREE, o) -> { fuehrt, pose, takt, zaehler, liste } (haengt an leute.js) */
(function () {
  'use strict';
  window.CITY_RAD = function (T, o) {
    const L = o.leben; if (!L) return null; const S = { zaehler: { los: 0, ab: 0, sturz: 0, rot: 0, ausweichen: 0 }, liste: [], liegt: [], soll: 0 };
    let keim = 0x2c9d17f3; const zf = () => { keim ^= keim << 13; keim ^= keim >>> 17; keim ^= keim << 5; return (keim >>> 0) / 4294967296; };
    const klemm = (x, a, b) => x < a ? a : x > b ? b : x, V = (x, y, z) => new T.Vector3(x, y, z), GRENZE = 118;

    /* ================= Modelle: ein Netz mit Eckenfarben, dazu Raeder und Kurbel ================= */
    const FARBEN = [0x1d5fa8, 0xb3262e, 0x24282e, 0x2f8a63, 0xd6892a], stoff = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .28 }), formen = new Map();
    function sammler() {
      const pos = [], nor = [], far = [], idx = [], c = new T.Color(), M = new T.Matrix4(), q = new T.Quaternion(), n0 = new T.Matrix3(), v = V(0, 0, 0);
      const nimm = (g, m, f) => { c.setHex(f).convertSRGBToLinear && c.setHex(f); const a = pos.length / 3; n0.getNormalMatrix(m); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(n0).normalize(); nor.push(v.x, v.y, v.z); far.push(c.r, c.g, c.b); } const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) idx.push(a + ix.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(a + i); };
      return {
        rohr(a, b, r, f, r2) { const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(); q.setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / l)); nimm(new T.CylinderGeometry(r2 || r, r, l, 7, 1), M.compose(A.clone().lerp(B, .5), q, V(1, 1, 1)).clone(), f); },
        form(g, p, r, s, f) { q.setFromEuler(new T.Euler(...(r || [0, 0, 0]))); nimm(g, M.compose(V(...p), q, V(...(s || [1, 1, 1]))).clone(), f); },
        fertig() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(far, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g; } };
    }
    /* Vorn ist +z. Masse eines Stadtrads: Radstand 1,06 m, Raeder 0,34 m */
    const HINTEN = -.46, VORN = .60, RAD = .34, KURBEL = [0, .285, -.03], SATTEL = .94, GUMMI = 0x15171a, ALU = 0xa9afb6, SCHWARZ = 0x1b1e22;
    function radForm() { let g = formen.get('rad'); if (g) return g; const s = sammler(); s.form(new T.TorusGeometry(RAD - .018, .019, 7, 26), [0, 0, 0], [0, Math.PI / 2, 0], null, GUMMI); s.form(new T.TorusGeometry(RAD - .042, .010, 5, 26), [0, 0, 0], [0, Math.PI / 2, 0], null, ALU); s.rohr([-.045, 0, 0], [.045, 0, 0], .022, ALU); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, r = RAD - .045; s.rohr([(i % 2 ? .022 : -.022), 0, 0], [0, Math.sin(a) * r, Math.cos(a) * r], .0016, 0xc6cbd1); } formen.set('rad', g = s.fertig()); return g; }
    function rahmenForm(f) {
      const k = 'r' + f; let g = formen.get(k); if (g) return g; const s = sammler(), B = [KURBEL[0], KURBEL[1], KURBEL[2]], St = [0, .80, -.20], Ko = [0, .86, .40], Ku = [0, .68, .47];
      s.rohr(B, St, .017, f); s.rohr(B, Ku, .021, f); s.rohr([0, .76, -.185], Ko, .017, f); s.rohr(Ku, Ko, .022, f); for (const x of [-.05, .05]) { s.rohr([x * .5, B[1], B[2]], [x, RAD, HINTEN], .010, f); s.rohr([x * .4, .77, -.19], [x, RAD, HINTEN], .008, f); s.rohr([x * .8, .64, .485], [x, RAD, VORN], .012, f); }
      s.rohr([0, .64, .485], Ko, .018, f); s.rohr(St, [0, SATTEL - .03, -.235], .013, ALU); s.form(new T.SphereGeometry(.5, 10, 7), [0, SATTEL - .012, -.27], null, [.15, .065, .20], SCHWARZ); s.form(new T.SphereGeometry(.5, 8, 6), [0, SATTEL - .008, -.14], null, [.055, .05, .20], SCHWARZ);
      s.rohr(Ko, [0, 1.00, .375], .014, ALU); s.rohr([0, 1.00, .375], [0, 1.01, .43], .013, ALU); for (const x of [-1, 1]) { s.rohr([0, 1.01, .43], [x * .20, 1.045, .42], .011, ALU); s.rohr([x * .20, 1.045, .42], [x * .31, 1.04, .32], .011, ALU); s.rohr([x * .235, 1.043, .39], [x * .315, 1.04, .315], .017, SCHWARZ); }
      s.form(new T.TorusGeometry(RAD + .035, .022, 4, 14, 2.3), [0, RAD, HINTEN], [0, Math.PI / 2, 0], [1, 1, .5], SCHWARZ); s.form(new T.TorusGeometry(RAD + .035, .022, 4, 12, 1.7), [0, RAD, VORN], [0, Math.PI / 2, 0], [1, 1, .5], SCHWARZ);
      s.form(new T.BoxGeometry(.055, .055, .05), [0, .91, .47], null, null, 0xf4f0dc); s.form(new T.BoxGeometry(.05, .035, .03), [0, .70, HINTEN - .16], null, null, 0xc22424); s.form(new T.BoxGeometry(.012, .055, .44), [.052, B[1] + .01, (B[2] + HINTEN) / 2], null, null, SCHWARZ);
      for (const x of [-.08, .08]) s.rohr([x, .735, HINTEN - .16], [x, .735, -.18], .006, ALU); s.form(new T.BoxGeometry(.15, .008, .30), [0, .737, HINTEN + .10], null, null, SCHWARZ); if (f === FARBEN[1] || f === FARBEN[4]) { s.form(new T.BoxGeometry(.30, .17, .22), [0, .93, .60], null, null, 0x8a6a44); s.form(new T.BoxGeometry(.26, .02, .18), [0, 1.012, .60], null, null, 0x3a2c1c); }
      formen.set(k, g = s.fertig()); return g;
    }
    function kurbelForm() { let g = formen.get('kurbel'); if (g) return g; const s = sammler(); s.form(new T.TorusGeometry(.085, .008, 4, 18), [.045, 0, 0], [0, Math.PI / 2, 0], null, ALU); for (const i of [1, -1]) { s.rohr([i * .055, 0, 0], [i * .075, i * .17, 0], .010, ALU); s.form(new T.BoxGeometry(.09, .022, .075), [i * .125, i * .17, 0], null, null, SCHWARZ); } s.rohr([-.06, 0, 0], [.06, 0, 0], .014, ALU); formen.set('kurbel', g = s.fertig()); return g; }
    function rollerForm(f) {
      const k = 's' + f; let g = formen.get(k); if (g) return g; const s = sammler(); s.form(new T.BoxGeometry(.17, .055, .56), [0, .155, -.06], null, null, SCHWARZ); s.form(new T.BoxGeometry(.145, .008, .50), [0, .186, -.06], null, null, 0x33383f); s.form(new T.BoxGeometry(.175, .025, .50), [0, .150, -.06], null, null, f);
      s.rohr([0, .16, .22], [0, .27, .40], .030, SCHWARZ); s.rohr([0, .20, .44], [0, 1.08, .345], .024, f); s.rohr([-.23, 1.09, .335], [.23, 1.09, .335], .013, SCHWARZ); for (const x of [-1, 1]) s.rohr([x * .15, 1.09, .335], [x * .245, 1.09, .33], .019, GUMMI); s.form(new T.BoxGeometry(.07, .04, .03), [0, 1.03, .385], null, null, 0xf4f0dc); s.form(new T.BoxGeometry(.06, .02, .02), [0, .22, -.42], null, null, 0xc22424); for (const x of [-.045, .045]) s.rohr([x, .115, .47], [x, .24, .44], .011, SCHWARZ); formen.set(k, g = s.fertig()); return g;
    }
    function rolleForm() { let g = formen.get('rolle'); if (g) return g; const s = sammler(); s.form(new T.CylinderGeometry(.115, .115, .045, 18), [0, 0, 0], [0, 0, Math.PI / 2], null, GUMMI); s.form(new T.CylinderGeometry(.06, .06, .05, 12), [0, 0, 0], [0, 0, Math.PI / 2], null, ALU); formen.set('rolle', g = s.fertig()); return g; }
    const frei_ = [];
    function gefaehrt(art) {
      const i = frei_.findIndex((q) => q.art === art); if (i >= 0) { const q = frei_.splice(i, 1)[0]; q.g.visible = true; q.g.rotation.set(0, 0, 0); return q; }
      const g = new T.Group(), f = art === 'rad' ? FARBEN[Math.floor(zf() * FARBEN.length)] : [0x2fb7a3, 0xe8e9ea, 0x7ac043][Math.floor(zf() * 3)], neig = new T.Group(); g.add(neig); const m = (form, y, z) => { const q = new T.Mesh(form, stoff); q.position.set(0, y || 0, z || 0); q.castShadow = true; neig.add(q); return q; }; const Q = { art, g, neig };
      if (art === 'rad') { m(rahmenForm(f)); Q.hinten = m(radForm(), RAD, HINTEN); Q.vorn = m(radForm(), RAD, VORN); Q.kurbel = m(kurbelForm(), KURBEL[1], KURBEL[2]); Q.r = RAD; } else { m(rollerForm(f)); Q.hinten = m(rolleForm(), .115, -.40); Q.vorn = m(rolleForm(), .115, .46); Q.r = .115; }
      g.name = art === 'rad' ? 'Fahrrad' : 'E-Scooter'; o.szene.add(g); return Q;
    }

    /* ================= Haltung ================= */
    const HAND = { l: ['halten', [1, .1, .05], [0, .5, -1]], r: ['halten', [1, .1, .05], [0, -.5, -1]] };
    const SITZ = { b: 0, fest: true, h: [-.20, 0, .965, .42, 0, 0], s: [.16, 0, 0], k: [-.26, 0], kopf: [-.34, 0], hl: [.345, .275, 1.075], hr: [.345, -.275, 1.075], fl: [0, .12, .4, 0], fr: [0, -.12, .4, 0], hand: HAND };
    const STEHT = { b: 0, fest: true, h: [-.02, 0, 1.085, .05, .16, 0], s: [.05, -.10, 0], k: [-.03, -.05], kopf: [-.04, -.03], hl: [.335, .19, 1.13], hr: [.335, -.19, 1.13], fl: [.12, .055, .285, .10], fr: [-.17, -.050, .285, .28], hand: HAND };
    /* Ein Fuss am Boden, wenn er an der Ampel steht */
    S.pose = function (c, w, Q) {
      if (w.art !== 'rad') return Q; const R = w.R; if (R.art === 'roller') { const u = 1 - klemm(R.v / 1.2, 0, 1); if (u < .02) return STEHT; Q = Object.assign({}, STEHT); Q.fl = [STEHT.fl[0] - .02 * u, STEHT.fl[1] + .16 * u, STEHT.fl[2] - .185 * u, .10 * (1 - u)]; Q.h = [-.02, .05 * u, 1.085 - .06 * u, .05, .16, 0]; return Q; }
      Q = Object.assign({}, SITZ); const a = R.tritt, r = .17, fuss = (x, i) => [KURBEL[2] + Math.cos(x) * r - .045, i * .125, KURBEL[1] + Math.sin(x) * r + .105, .14 + .16 * Math.sin(x + 1)]; Q.fl = fuss(a, 1); Q.fr = fuss(a + Math.PI, -1);
      const u = 1 - klemm(R.v / 1.1, 0, 1); if (u > .02) { Q.fl = Q.fl.map((v, i) => v + ([.02, .30, .10, 0][i] - v) * u); Q.h = [-.20 + .10 * u, .06 * u, .965 - .03 * u, .42 - .16 * u, 0, .06 * u]; } else { const s = Math.sin(a) * .012; Q.h = [-.20, s, .965, .42, 0, s * 1.6]; } return Q;
    };

    /* ================= Fahren ================= */
    const quer = (a) => a === 'x' ? 'z' : 'x', punkt = (R, s, q) => R.achse === 'x' ? [s, q] : [q, s], richtung = (R) => R.achse === 'x' ? (R.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (R.dir > 0 ? 0 : Math.PI);
    /* Wo faehrt man auf dieser Strasse? Rechts neben der aeusseren Spur, an geparkten Wagen vorbei */
    function linieFuer(achse, linie, dir) { const M = o.spuren(quer(achse), linie, dir); if (!M.length) return null; const lane = M.reduce((a, b) => Math.abs(b - linie) > Math.abs(a - linie) ? b : a), z = Math.sign(lane - linie); return { lane, z, q: linie + z * 5.5 }; }
    function auswahl() {
      const p=o.held();
      // Wähle eine Zufahrt am aktuellen Block. Nah nur außerhalb des Bilds.
      const optionen=[];
      for(const achse of ['x','z']){
        const pq=p[quer(achse)], ps=p[achse], G=o.grenzen(achse);
        for(const linie of o.linien(quer(achse))){
          if(Math.abs(linie-pq)>48) continue;
          for(const dir of [-1,1]){
            const li=linieFuer(achse,linie,dir);
            if(!li || S.liste.filter(r=>r.linie===linie&&r.achse===achse&&r.dir===dir&&Math.abs(r.s-ps)<40).length>=2)continue;
            const aufSpur=S.liste.filter(r=>r.linie===linie&&r.achse===achse&&r.dir===dir).length;
            for(let d=15+zf()*4;d<76;d+=5){
              const s=ps-dir*d;
              if(s<G[0]+14||s>G[1]-14||o.linien(achse).some(l=>Math.abs(l-s)<13))continue;
              const [x,z]=punkt({achse},s,li.q);
              if(!o.hinterKamera?.(x,z) && o.sichtbar(x,z,135))continue;
              if(o.gesperrt(x,z)||!o.asphalt(x,z)||o.parkt(x,z,4)||
                S.liste.some(r=>Math.hypot(r.x-x,r.zz-z)<10)||
                o.cars.some(c=>!c.aus&&c.mesh&&Math.abs(c.mesh.position.x-x)<2&&Math.abs(c.mesh.position.z-z)<3.8))continue;
              const kosten=d+1.6*Math.abs(linie-pq)+aufSpur*58+(o.ampel(achse)==='gruen'?0:7)+zf()*4;
              optionen.push({achse,linie,dir,s,x,z_:z,...li,kosten});break;
            }
          }
        }
      }
      return optionen.sort((a,b)=>a.kosten-b.kosten)[0];
    }
    function neu() {
      const q = auswahl(); if (!q) return false; const p = o.held(); let b = null, bd = 74; for (const c of o.leute) { if (!L.frei(c) || c.begleiter || c.hund || c.jogger || c.bahnsteig !== undefined || (c.visual.traegt || []).some((t) => t.visible) || c.schirm && c.schirm.visible) continue; const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); if (d > bd && !o.sichtbar(c.pos.x, c.pos.z, 230)) { bd = d; b = c; } } if (!b) return false;
      const art = !S.liste.some(r=>r.art==='rad') ? 'rad' :
        !S.liste.some(r=>r.art==='roller') ? 'roller' : (S.zaehler.los%2 ? 'roller' : 'rad'), F = gefaehrt(art), R = { c: b, F, art, achse: q.achse, linie: q.linie, dir: q.dir, s: q.s, q: q.q, lane: q.lane, z: q.z, zielQ: q.q, v: 3, soll: art === 'rad' ? 4.6 + zf() * 1.6 : 5.2 + zf() * .9, tritt: zf() * 6, x: 0, steht: 0, neig: 0 };
      o.setze(b, ...punkt(R, R.s, R.q)); R.w = L.beginne(b, 'rad', { R }); R.w.pose = 'rad'; R.w.alt = 'rad'; R.w.an = true; R.w.g = 1; b.facing = richtung(R); S.liste.push(R); S.zaehler.los++; stelle(R, 0); return true;
    }
    function weg(R, wie) {
      const i = S.liste.indexOf(R); if (i >= 0) S.liste.splice(i, 1); const F = R.F; if (wie === 'sturz') { S.zaehler.sturz++; F.g.position.y = .02; if (S.liegt.length > 2) S.liegt[0].t = Math.min(S.liegt[0].t, 0); S.liegt.push({ F, t: 16, k: 0, z: zf() < .5 ? 1 : -1 }); if (o.klang) o.klang(F.g.position); } else { S.zaehler.ab++; F.g.visible = false; frei_.push(F); if (R.c.vorhaben === R.w) { L.ende(R.c, 30); o.woanders(R.c); } } R.weg = true;
    }
    L.HALT.rad = SITZ;
    S.fuehrt = function (c, w) { if (w.art !== 'rad') return undefined; w.pose = 'rad'; w.an = true; c.wG = c.wG || {}; c.wG.dirX = c.wG.dirZ = 0; c.wG.speed = 0; return true; };

    function hindernis(R) {                                        // freier Weg voraus in m
      let d = 99, spur = null; const nimm = (x) => { if (x < d) d = x; };
      for (const l of o.linien(R.achse)) { const a = (l - R.s) * R.dir; if (a > 7.5 && a < 40) { const h = a - 10.4; if (h > -1.2 && h < 26 && o.ampel(R.achse) !== 'gruen' && !(o.ampel(R.achse) === 'gelb' && h < R.v * .7)) { nimm(Math.max(0, h)); R.rot = true; } } }
      const P = o.held(), vorn = (x, z) => R.achse === 'x' ? [(x - R.s) * R.dir, z - R.q] : [(z - R.s) * R.dir, x - R.q];
      function pruefeAuto(c) { if (c.aus || !c.mesh) return; const m = c.mesh.position; if (Math.abs(m.x - R.x) > 22 || Math.abs(m.z - R.zz) > 22) return; const [a, b] = vorn(m.x, m.z), hl = (c.typ ? c.typ.laenge : 4.4) / 2, laengs = c.axis === R.achse && !c.bogen, w = c.wrack ? hl * Math.abs(Math.sin(c.mesh.rotation.y - richtung(R))) + .92 + .36 : (laengs ? 1.0 : hl) + .36; if (a > 0 && Math.abs(b) < w) nimm(a - (laengs ? hl : 1) - .95); }
      if (o.radAutos) {
        for (const c of o.radAutos(R.x,R.zz)) pruefeAuto(c);
        const eigene=o.eigenAutos?.();
        if (eigene) for (const c of eigene) pruefeAuto(c);
      } else for (const c of o.cars) pruefeAuto(c);
      for (const c of o.leuteNah(R.x, R.zz)) { if (c === R.c || c.state === 'hurt') continue; const [a, b] = vorn(c.pos.x, c.pos.z); if (a > .2 && a < 12 && Math.abs(b) < .75 && Math.abs(c.pos.y) < 1) nimm(a - 1.3 - (c.vorhaben && c.vorhaben.art === 'rad' ? .7 : 0)); }
      { const [a, b] = vorn(P.x, P.z); if (P.y < 1.8 && a > 0 && a < 12 && Math.abs(b) < .9) { nimm(a - 1.4); R.vorHeld = true; } }
      return d;
    }
    function stelle(R, dt) {
      const [x, z] = punkt(R, R.s, R.q), vq = dt > 0 ? (R.q - (R.qAlt === undefined ? R.q : R.qAlt)) / dt : 0; R.qAlt = R.q; R.x = x; R.zz = z; const lenk = R.v > .5 ? Math.atan2(vq * (R.achse === 'x' ? -R.dir : R.dir), R.v) : 0, ry = richtung(R) + klemm(lenk, -.5, .5); R.neig += (klemm(lenk * .55, -.22, .22) - R.neig) * Math.min(1, dt * 5);
      const F = R.F; F.g.position.set(x, 0, z); F.g.rotation.y = ry; F.neig.rotation.z = -R.neig * .8; const w = R.v * dt / F.r; F.hinten.rotation.x += w; F.vorn.rotation.x += w; if (F.kurbel) { if (R.tritt_ !== false) R.tritt += R.v * dt * 1.32; F.kurbel.rotation.x = Math.PI / 2 - R.tritt; }
      const c = R.c; c.pos.x = x; c.pos.z = z; c.pos.y = 0; c.vel && c.vel.set(0, 0, 0); c.facing = ry; if (c.visual.root) { c.visual.root.position.set(x, 0, z); c.visual.root.rotation.y = ry; }
    }
    let uhr = .2;
    S.takt = function (dt) {
      const p = o.held(), stop = o.pause(); if ((uhr -= dt) <= 0) { uhr = S.liste.length<2 ? .4 : .85; const t = o.tag(), hell = t > .26 && t < .86; S.soll = stop ? 0 : Math.max(4,Math.round((hell ? 8 : 6) * (o.regen() > .35 ? .65 : 1))); if (S.liste.length < S.soll && p.y > -2 && p.y < 90) neu(); }
      for (let i = S.liste.length - 1; i >= 0; i--) {
        const R = S.liste[i], c = R.c; if (c.vorhaben !== R.w || c.state !== 'walk') { weg(R, 'sturz'); continue; }
        const dp = Math.hypot(R.x - p.x, R.zz - p.z); if (dp > (p.y < 8 ? 68 : GRENZE) && !o.sichtbar(R.x, R.zz, 170) || dp > 210) { weg(R); continue; }
        if (dp > 70 && (R.n = (R.n || 0) + 1) % 2) { R.rest = (R.rest || 0) + dt; continue; } const d = dt + (R.rest || 0); R.rest = 0;
        /* Geparkter Wagen voraus? Rechtzeitig nach links, danach wieder an den Rand. */
        if ((R.pT = (R.pT || 0) - d) <= 0) { R.pT = .35; const [hx, hz] = punkt(R, R.s + R.dir * 6.5, R.linie + R.z * 5.1), [nx, nz] = punkt(R, R.s, R.linie + R.z * 5.1), un = !!o.unfallNah && (o.unfallNah(hx, hz) || o.unfallNah(nx, nz)), eng = !un && (o.parkt(hx, hz, 4.4) || o.parkt(nx, nz, 3.6)); R.unfall = un; const soll = R.linie + R.z * (un ? 6.15 : eng ? 3.35 : 5.5);      /* an einer Unfallstelle ganz rechts vorbei */ if (Math.abs(soll - R.zielQ) > .1) { const frei = !eng || !o.cars.some((k) => { if (k.aus || k.axis !== R.achse || k.dir !== R.dir || Math.abs(k.lane + (k.quer || 0) - soll) > 1.7) return false; const l = (k.s - R.s) * R.dir; return l > -9 - (k.tempoJetzt || 0) * .6 && l < 6; }); if (frei) { R.zielQ = soll; R.wart = false; if (eng) S.zaehler.ausweichen++; } else R.wart = true; } else R.wart = false; }
        R.rot = false; let frei = hindernis(R); if (R.wart) { const [hx, hz] = punkt(R, R.s + R.dir * 4.4, R.q); if (o.parkt(hx, hz, 2.9)) frei = Math.min(frei, .2); }
        const G = o.grenzen(R.achse), ende = R.unfall && R.steht > 5 ? 0 : R.dir > 0 ? G[1] - 9 - R.s : R.s - G[0] - 9; if (ende < 1 || o.gesperrt(...punkt(R, R.s + R.dir * 5, R.q))) { if (!o.sichtbar(R.x, R.zz, 170) || R.steht > 4) { if (o.sichtbar(R.x, R.zz, 60)) { R.dir = -R.dir; const N = linieFuer(R.achse, R.linie, R.dir); if (N) { R.lane = N.lane; R.z = N.z; R.zielQ = N.q; } R.steht = 0; } else { weg(R); continue; } } frei = 0; }
        // Slow in rain and approach a player in the bike lane at walking pace.
        const regen=klemm(o.regen()||0,0,1);
        let limit=R.soll*(1-.18*regen);
        if(dp<22 && Math.abs(p.y)<1.9 && R.vorHeld)limit=Math.min(limit,2.4);
        const ziel = Math.min(limit, Math.sqrt(Math.max(0, frei-.22*regen) * (3.6-.7*regen))); R.tritt_ = ziel > R.v - .4 && R.v > .1; R.v += klemm(ziel - R.v, -4.2 * d, 1.5 * d); if (R.v < .06 && ziel < .1) { R.v = 0; if (!R.steht && R.rot) S.zaehler.rot++; R.steht += d; if (R.vorHeld && R.steht > 1.6 && !(R.klingel > 0)) { R.klingel = 5; if (o.klingel) o.klingel(R.F.g.position); } } else R.steht = 0; R.vorHeld = false; if (R.klingel > 0) R.klingel -= d;
        R.s += R.dir * R.v * d; const zq = R.zielQ - R.q; R.q += klemm(zq * 1.6, -1.1, 1.1) * d * klemm(R.v / 2, 0, 1); stelle(R, d);
        if (R.steht > 12 && !o.sichtbar(R.x, R.zz, 170)) weg(R);
      }
      for (let i = S.liegt.length - 1; i >= 0; i--) { const q = S.liegt[i]; q.t -= dt; q.k = Math.min(1, q.k + dt * 2.6); const u = q.k * q.k; q.F.neig.rotation.z = q.z * 1.42 * u; q.F.neig.position.y = .10 * u; if (q.t <= 0 && (!o.sichtbar(q.F.g.position.x, q.F.g.position.z, 90) || q.t < -10 && Math.hypot(q.F.g.position.x - p.x, q.F.g.position.z - p.z) > 16)) { q.F.g.visible = false; q.F.neig.rotation.z = 0; q.F.neig.position.y = 0; frei_.push(q.F); S.liegt.splice(i, 1); } }
    };
    // Spieler und Passanten teilen Geometrie, Pedalweg und Handposition.
    // Es gibt höchstens drei sichtbare Stationen, keine ständig neuen Meshes.
    const pool=[], rast=[], schritt=new T.Vector3(), kurs=new T.Vector3();
    let heute=0;
    S.fahrt=null;
    const dist=(q,x,z)=>Math.hypot(q.x-x,q.z-z);
    function bord(x,z){
      const y=o.grund(x,z);
      return y>.11&&y<.49&&o.frei(x,z,.63)&&!o.parkt(x,z,1.35);
    }
    function platz(x,z) {
      // Parallel zum Bordstein, genug Raum zum Einlenken.
      for (const [a,b] of [[10,6],[9,9],[-10,7],[8,-10],[-8,-10],[11,-6],[-11,-6],[13,7.5],[13,-7.5],[-13,8],[17,8],[16,-9]]) {
        const px=x+a,pz=z+b;
        if(!bord(px,pz)||!bord(px+1.6,pz)||!bord(px,pz-1)||!bord(px+1.6,pz+1))continue;
        return {x:px,z:pz,y:o.grund(px,pz),ab:b>0?0:Math.PI};
      }
      return null;
    }
    S.stationen=function(dt) {
      if(!o.grund || (heute-=dt)>0)return;
      heute=.65;
      const p=o.held(), film=o.film();
      for(const r of pool)if(r!==S.fahrt&&r.ort&&(film||dist(p,r.ort.x,r.ort.z)>105)){r.F.g.visible=false;r.ort=null}
      if(film||p.y < -1||p.y>65)return;
      for(const x of o.linien('x'))for(const z of o.linien('z')){
        if(dist(p,x,z)>84 || rast.some(q=>q.a===x&&q.b===z))continue;
        const q=platz(x,z);if(q)rast.push({...q,a:x,b:z});
      }
      const nah=rast.filter(q=>dist(p,q.x,q.z)<68).sort((a,b)=>dist(p,a.x,a.z)-dist(p,b.x,b.z));
      for(const q of nah.slice(0,3)) for(const art of ['rad','roller']){
        if(pool.some(r=>r.art===art&&(r.ort===q||r===S.fahrt&&r.heim===q)))continue;
        let r=pool.find(r=>r.art===art&&!r.ort&&r!==S.fahrt);
        if(!r){
          if(pool.filter(r=>r.art===art).length>=4)continue;
          pool.push(r={art,F:gefaehrt(art),tritt:0,v:0,neig:0});
        }
        r.heim=r.ort=q;const f=r.F;
        f.g.position.set(q.x+(art==='rad'?0:1.6),q.y,q.z);
        f.g.rotation.y=q.ab; f.neig.rotation.z=.05; f.g.visible=true;
      }
    };
    S.miete=function(){
      const p=o.spieler;
      if(S.fahrt)return {text:'',tun:S.absteigen};
      if(!p||p.dead||p.attack||p.state!=='ground'||!p.onGround||p.platform||p.kabine||p.zug||p.haeltGegner||o.film()||o.pausiert())return null;
      let nah=null,ab=2.15;
      for(const r of pool)if(r.ort&&r.F.g.visible){
        const d=p.pos.distanceTo(r.F.g.position);
        if(d<ab&&o.frei((p.pos.x+r.F.g.position.x)/2,(p.pos.z+r.F.g.position.z)/2,.29)){nah=r;ab=d}
      }
      if(!nah)return null;
      return {text:nah.art==='rad'?'Fahrrad fahren':'E-Scooter fahren',tun:()=>{
        const f=nah.F; S.fahrt=nah;nah.ort=null;nah.v=nah.neig=0;
        p.pos.copy(f.g.position);p.facing=f.g.rotation.y;p.vel.set(0,0,0);p.attackBuffer=null;
        p.rollT=p.anlaufT=p.perchMix=p.hockeT=0;
        o.melde((nah.art==='rad'?'Fahrrad':'E-Scooter')+' · WASD fahren · C absteigen');
      }};
    };
    S.absteigen=function(still=false){
      const r=S.fahrt;if(!r)return;
      const p=o.spieler,v=r.F.g.position;S.fahrt=null;r.v=0;r.F.neig.rotation.z=.055;
      r.ort={x:v.x,y:v.y,z:v.z};
      if(still){if(p.pos.distanceTo(v)>3)r.F.g.visible=false;return}
      for(const d of [.79,-.79,1.12,-1.12]){
        const x=v.x+Math.cos(p.facing)*d,z=v.z-Math.sin(p.facing)*d;
        if(!o.frei(x,z,.32)||Math.abs(o.grund(x,z)-v.y)>.33)continue;
        p.pos.set(x,o.grund(x,z),z);break;
      }
      p.vel.set(0,0,0);p.anim='idle';
    };
    S.fahre=function(dt,v) {
      const r=S.fahrt;if(!r)return false;
      const p=o.spieler,f=r.F;
      if(p.dead||p.state!=='ground'||p.pos.distanceTo(f.g.position)>1.4||p.attack||o.film()||o.pausiert()){S.absteigen(true);return false}
      const {gas,bremse,schnell,links}=o.eingabe(), rad=r.art==='rad', max=rad?(schnell?12:7.3):(schnell?8.7:5.7);
      const ziel=bremse?0:max*gas;
      r.v+=klemm(ziel-r.v,-dt*(bremse?11:gas?5:1.8),dt*(rad?3.9:4.7));
      const lenk=links*(2.45-.85*klemm(r.v/12,0,1));
      p.facing+=lenk*dt;r.neig+=(-links*klemm(r.v/30,0,.26)-r.neig)*(1-Math.exp(-7*dt));
      kurs.set(Math.sin(p.facing),0,Math.cos(p.facing));
      const weg=r.v*dt, schritte=Math.max(1,Math.ceil(weg/.17));
      for(let j=0;j<schritte && weg>.00001;j++){
        schritt.copy(p.pos).addScaledVector(kurs,weg/schritte);
        const x=schritt.x,z=schritt.z,y=o.grund(x,z);
        if(Math.abs(y-p.pos.y)>.31||!o.frei(x+kurs.x*.53,z+kurs.z*.53,.32)||!o.frei(x,z,.31)||o.blockiert(x,z)){
          r.v=0;break;
        }
        p.pos.set(x,y,z);
        f.vorn.rotation.x+=weg/schritte/f.r; f.hinten.rotation.x=f.vorn.rotation.x;
        if(rad&&gas)r.tritt+=weg/schritte*1.32;
      }
      if(f.kurbel)f.kurbel.rotation.x=Math.PI/2-r.tritt;
      f.g.position.copy(p.pos);f.g.rotation.y=p.facing;f.neig.rotation.z=r.neig;
      p.vel.copy(kurs).multiplyScalar(r.v);p.anim='idle';p.onGround=true;
      const pose=S.pose(null,{art:'rad',R:r});
      v.marionette(pose,p.pos,p.facing,1);v.root.rotation.z=r.neig;v.root.updateMatrixWorld(true);
      o.folge(p.facing,dt,r.v);
      return true;
    };
    S.leih=()=>pool.map(r=>({art:r.art,ort:r.F.g.position.clone(),da:r.F.g.visible,fahrt:r===S.fahrt}));
    S.stand = () => ({ faehrt: S.liste.length, liegt: S.liegt.length, soll: S.soll, zaehler: S.zaehler });
    return S;
  };
})();
