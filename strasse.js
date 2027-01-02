/* ======================= Leben auf der Strasse =======================
   Drei Dinge, die eine Strasse lebendig machen:
   - Leute mit Hund: der Hund laeuft an der Leine mit, bleibt sitzen, wenn
     sein Mensch steht, schnueffelt, bellt und laesst sich streicheln.
   - Strassenmusiker: Gitarre oder Eimertrommeln an der Hauswand, Zuhoerer im
     Halbkreis, Applaus nach jedem Stueck. Die Musik entsteht im Browser.
   - Taschendiebe: einer greift zu und rennt. Wer ihn stoppt, bringt die
     Tasche zurueck.

   Haengt an leute.js (LEUTE.strasse) und benutzt dessen Vorhaben. */
(function () {
  'use strict';
  window.CITY_STRASSE = function (T, o, L) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), P = o.player, zf = Math.random, klemm = (x, a, b) => x < a ? a : x > b ? b : x, gl = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const nah = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wahl = (l) => l[Math.floor(zf() * l.length)], dw = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const S = { hunde: [], musik: null, dieb: null, zaehler: { hund: 0, gestreichelt: 0, bellt: 0, musik: 0, zuhoerer: 0, muenze: 0, dieb: 0, gestoppt: 0, entkommen: 0 } };
    const Hm = L.HALT, STAND = L.STAND;
    Object.assign(Hm, {
      gitarre: Object.assign({}, STAND, { kopf: [.16, .10], s: [.05, 0, 0], hl: [.30, .43, 1.24], hr: [.27, -.04, 1.02] }),
      trommeln: Object.assign({}, STAND, { sitz: .495, h: [-.10, 0, .50, .10, 0, 0], s: [.14, 0, 0], kopf: [.14, 0], hl: [.33, .17, .66], hr: [.33, -.17, .66], fl: [.30, .31, .10, 0], fr: [.30, -.31, .10, 0] }),
      lauschen: Object.assign({}, STAND, { kopf: [.02, .06], hl: [.16, .07, 1.05], hr: [.17, -.06, 1.08] }),
      klatschen: Object.assign({}, STAND, { kopf: [-.02, 0], hl: [.36, .06, 1.22], hr: [.36, -.06, 1.22] }),
      verbeugen: Object.assign({}, STAND, { h: [-.06, 0, .92, .34, 0, 0], s: [.22, 0, 0], kopf: [.24, 0], hr: [.30, -.02, 1.02] }),
      leine: STAND
    });

    /* ================= Hunde ================= */
    const ART = [{ n: 'Hund_retriever', g: 1.0, name: 'Bruno' }, { n: 'Hund_schaefer', g: 1.07, name: 'Asta' }, { n: 'Hund_terrier', g: .64, name: 'Pepe' }];
    const NAMEN = ['Bruno', 'Asta', 'Pepe', 'Balu', 'Emma', 'Rocky', 'Luna', 'Karlo', 'Nala', 'Oskar'];
    let vorlage = null, laedt = false;
    function holen() {
      if (vorlage || laedt || !T.GLTFLoader) return; laedt = true;
      new T.GLTFLoader().load('assets/hunde.glb?v=1', (g) => { o.optik(() => { g.scene.traverse((m) => { if (!m.isSkinnedMesh) return; const q = m.material; q.metalness = Math.min(q.metalness, .25); q.envMapIntensity = 0; if (q.map) q.map.anisotropy = 4; m.frustumCulled = true; m.castShadow = true; }); vorlage = g.scene; }); }, undefined, () => { setTimeout(() => { laedt = false; }, 30000); });
    }
    const vorrat = [];
    function neuerHund() {
      const art = wahl([0, 0, 1, 2, 2]), i = vorrat.findIndex((d) => d.art === art); if (i >= 0) return vorrat.splice(i, 1)[0];
      return o.optik(() => {
        const s = T.SkeletonUtils.clone(vorlage), D = { art, g: ART[art].g, k: {}, root: new T.Group() }; const weg = []; s.traverse((q) => { if (q.isBone) { D.k[q.name] = q; q.userData.p0 = q.position.clone(); } if (q.isSkinnedMesh) { if (q.name === ART[art].n) D.haut = q; else weg.push(q); } }); for (const q of weg) q.parent.remove(q); D.haut.geometry.boundingSphere = new T.Sphere(V(0, .4, 0), .9); s.scale.setScalar(D.g); D.root.add(s); D.root.name = 'Hund'; return D;
      });
    }
    /* Ruhemasse in der Seitenansicht: [y, z] */
    const R = { koerper: [.47, -.22], brust: [.50, .10], hals: [.55, .25], kopf: [.71, .41], vl1: [.42, .195], vl2: [.262, .165], vp: [.030, .178], hl1: [.45, -.24], hl2: [.300, -.185], hl3: [.175, -.305], hp: [.030, -.272] };
    const ab = (a, b) => [b[0] - a[0], b[1] - a[1]], lang = (v) => Math.hypot(v[0], v[1]), win = (v) => Math.atan2(v[1], -v[0]), dreh = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }, plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
    const VO = { a: ab(R.vl1, R.vl2), b: ab(R.vl2, R.vp) }, HO = { a: ab(R.hl1, R.hl2), b: ab(R.hl2, R.hl3), c: ab(R.hp, R.hl3) };
    for (const q of [VO, HO]) { q.la = lang(q.a); q.lb = lang(q.b); q.wa = win(q.a); q.wb = win(q.b); }
    function bein(sch, ziel, q, knick) { const d0 = ab(sch, ziel), d = klemm(lang(d0), Math.abs(q.la - q.lb) + .01, q.la + q.lb - .002), a = Math.acos(klemm((q.la * q.la + d * d - q.lb * q.lb) / (2 * q.la * d), -1, 1)), w1 = win(d0) + knick * a, kn = plus(sch, [-Math.cos(w1) * q.la, Math.sin(w1) * q.la]), w2 = win(ab(kn, ziel)); return [-(dw(w1 - q.wa)), -(dw(w2 - q.wb))]; }
    /* q: dy, dz, p (Koerper), b (Brust dazu), hals, kopf, gier, sch (Schwanz hoch), sg (Schwanz seitlich), f: vier Pfoten [z, y, Mittelfuss] */
    function stelle(D, q) {
      const k = D.k, r = [R.koerper[0] + q.dy, R.koerper[1] + q.dz], br = plus(r, dreh(ab(R.koerper, R.brust), q.p)), pb = q.p + q.b;
      k.koerper.position.set(0, r[0], r[1]); k.koerper.rotation.set(q.p, 0, q.roll || 0); k.brust.rotation.set(q.b, (q.gier || 0) * .12, 0); k.hals.rotation.set(q.hals, (q.gier || 0) * .45, 0); k.kopf.rotation.set(q.kopf, (q.gier || 0) * .5, q.schief || 0); k.schwanz1.rotation.set(q.sch, q.sg, 0); k.schwanz2.rotation.set(q.sch * .3, q.sg * .8, 0);
      const vs = plus(br, dreh(ab(R.brust, R.vl1), pb)), hs = plus(r, dreh(ab(R.koerper, R.hl1), q.p));
      for (let i = 0; i < 2; i++) { const n = i ? 'vr' : 'vl', f = q.f[i], w = bein(vs, [R.vp[0] + f[1], R.vp[1] + f[0]], VO, -1); k[n + '1'].rotation.x = w[0] - pb; k[n + '2'].rotation.x = w[1] - w[0]; }
      for (let i = 0; i < 2; i++) { const n = i ? 'hr' : 'hl', f = q.f[2 + i], m = f[2] || 0, hock = plus([R.hp[0] + f[1], R.hp[1] + f[0]], dreh(HO.c, m)), w = bein(hs, hock, HO, 1); k[n + '1'].rotation.x = w[0] - q.p; k[n + '2'].rotation.x = w[1] - w[0]; k[n + '3'].rotation.x = m - w[1]; }
    }
    const mix = (a, b, u) => a + (b - a) * u;
    const STEHT = { dy: 0, dz: 0, p: 0, b: 0, hals: 0, kopf: 0, sch: -.1, f: [[0, 0], [0, 0], [0, 0, 0], [0, 0, 0]] };
    const SITZT = { dy: -.215, dz: -.02, p: -.70, b: .10, hals: .28, kopf: .30, sch: -.55, f: [[-.075, 0], [-.055, 0], [.115, .012, -1.18], [.095, .012, -1.18]] };
    const RIECHT = { dy: -.012, dz: 0, p: .05, b: .16, hals: .95, kopf: .25, sch: .1, f: [[.05, 0], [-.04, 0], [0, 0, 0], [-.05, 0, 0]] };
    function mische(A, B, u) { const q = {}; for (const k in A) q[k] = k === 'f' ? A.f.map((f, i) => f.map((v, j) => mix(v, B.f[i][j], u))) : mix(A[k], B[k], u); return q; }
    function hundZeichnen(D, dt) {
      const v = D.v, geht = gl(.12, .5, v), g = D.g, schritt = (.50 + .17 * v / g) * (1 - .2 * gl(4, 7, v)), a = schritt * .5; D.ph = (D.ph + v / g * dt / Math.max(.3, schritt) * .62) % 1;
      let q = mische(STEHT, SITZT, D.sitz); if (D.riecht > 0) q = mische(q, RIECHT, gl(0, 1, D.riecht) * (1 - geht) * (1 - D.sitz));
      if (geht > 0) for (let i = 0; i < 4; i++) { const trab = gl(1.6, 2.6, v), off = i === 0 ? 0 : i === 1 ? .5 : i === 2 ? mix(.75, .5, trab) : mix(.25, 0, trab), u = (D.ph + off) % 1, st = mix(.62, .5, trab); let z, y = 0, m = 0; if (u < st) z = a - u / st * 2 * a; else { const s = (u - st) / (1 - st); z = -a + 2 * a * (s * s * (3 - 2 * s)); y = Math.sin(s * Math.PI) * (.055 + .012 * v); m = Math.sin(s * Math.PI) * .55; } const f = q.f[i]; f[0] = mix(f[0], z * .62, geht); f[1] = mix(f[1], y, geht); if (i > 1) f[2] = mix(f[2], m + (u < st ? -.25 * (.5 - u / st) : 0), geht); }
      q.dy += geht * Math.abs(Math.sin(D.ph * Math.PI * 4)) * .012 * Math.min(2.5, v); q.roll = geht * Math.sin(D.ph * Math.PI * 2) * .03; q.kopf += geht * Math.sin(D.ph * Math.PI * 4) * .035;
      D.wedel += dt * (6 + 12 * D.froh); q.sg = Math.sin(D.wedel) * (.10 + .55 * D.froh); q.sch += -.25 * D.froh; q.gier = D.gier; q.schief = D.schief || 0;
      if (D.bellT > 0) { const s = Math.sin(klemm(1 - D.bellT / .22, 0, 1) * Math.PI); q.kopf -= .30 * s; q.hals -= .16 * s; q.dy += .012 * s; }
      q.kopf += Math.sin(o.zeit() * 1.7 + D.ph0) * .03 * (1 - geht); stelle(D, q);
    }
    function klangHund(D) { const d = D.pos.distanceTo(P.pos), l = .55 / (1 + d / 7) * (D.art === 2 ? .8 : 1), f = D.art === 2 ? 620 : D.art === 1 ? 260 : 320, S_ = o.SFX; if (l < .03 || !S_) return; S_.tone(f, .11, 'sawtooth', l * .5, .52); S_.tone(f * 1.52, .07, 'square', l * .16, .5); S_.noise(.07, l * .35, 900); }
    /* Leinen: kurze Glieder, die durchhaengen */
    const GL = 7, leinen = o.optik(() => { const m = new T.InstancedMesh(new T.CylinderGeometry(.0065, .0065, 1, 5, 1), new T.MeshLambertMaterial({ color: 0x4a2f22 }), GL * 5); m.frustumCulled = false; m.count = 0; m.castShadow = false; m.name = 'Hundeleinen'; o.szene.add(m); return m; }), _m = new T.Matrix4(), _q = new T.Quaternion(), _a = V(), _b = V(), _c = V(), _d = V(), OBEN = V(0, 1, 0);
    function leine(n, von, bis) {
      const d = von.distanceTo(bis), tief = klemm(1.35 - d, .02, .8) * .26; _a.copy(von); for (let i = 1; i <= GL; i++) { const u = i / GL; _b.copy(von).lerp(bis, u); _b.y -= Math.sin(u * Math.PI) * tief; _c.copy(_b).sub(_a); const l = _c.length() || .01; _q.setFromUnitVectors(OBEN, _c.multiplyScalar(1 / l)); _d.copy(_a).add(_b).multiplyScalar(.5); _m.compose(_d, _q, _w1.set(1, l, 1)); leinen.setMatrixAt(n++, _m); _a.copy(_b); } return n;
    }
    const _w1 = V(), _hand = V(), _hals = V();
    function hundDazu(c) {
      const D = neuerHund(); D.c = c; c.hund = D; D.pos = V(c.pos.x, c.pos.y, c.pos.z); D.seite = zf() < .5 ? 1 : -1; D.f = c.facing; D.v = 0; D.ph = zf(); D.ph0 = zf() * 9; D.sitz = 0; D.riecht = 0; D.riechCd = 4 + zf() * 10; D.froh = .2; D.wedel = 0; D.gier = 0; D.bellT = 0; D.bellN = 0; D.bellCd = 6 + zf() * 14; D.stehT = 0; D.name = wahl(NAMEN); D.lieb = 0; D.vx = D.vz = 0;
      const s = Math.sin(c.facing), k = Math.cos(c.facing); D.pos.x += k * .6 * D.seite; D.pos.z -= s * .6 * D.seite; o.szene.add(D.root); if (window.CITY_GLANZ && window.CITY_GLANZ.figur) window.CITY_GLANZ.figur(D.root); S.hunde.push(D); S.zaehler.hund++; return D;
    }
    function hundWeg(D) { if (D.c && D.c.hund === D) D.c.hund = null; D.c = null; o.szene.remove(D.root); const i = S.hunde.indexOf(D); if (i >= 0) S.hunde.splice(i, 1); vorrat.push(D); }
    S.hundDazu = (c) => vorlage && !c.hund ? hundDazu(c) : null; S.bereit = () => !!vorlage;
    let suchT = 1;
    function hundeTakt(dt) {
      if ((suchT -= dt) <= 0) {
        suchT = 1.6; if (!vorlage) holen(); else if (S.hunde.length < (o.sparsam() ? 2 : 4)) { const l = o.leute.filter((c) => !c.hund && L.frei(c) && !c.ding && !c.schirmTyp && !c.jogger && c.wesen !== 'eilig' && nah(c.pos, P.pos) > 24 && nah(c.pos, P.pos) < 78 && Math.abs(c.pos.y - P.pos.y) < 60 && !(nah(c.pos, P.pos) < 55 && o.imBild(c.pos.x, c.pos.z))); if (l.length) hundDazu(wahl(l)); }
      }
      let n = 0; const stufe = o.rufStufe();
      for (let i = S.hunde.length - 1; i >= 0; i--) {
        const D = S.hunde[i], c = D.c, d = nah(D.pos, P.pos); if (!c || o.leute.indexOf(c) < 0 || d > 120 || c.state === 'hurt' && d > 40 || c.imWagen || nah(c.pos, D.pos) > 14) { hundWeg(D); continue; }
        const cv = c.wG && c.vorhaben ? Math.hypot(c.wG.dirX, c.wG.dirZ) * c.wG.speed : c.letzteV || 0; D.sm = D.sm || V().copy(c.pos); const mvx = (c.pos.x - D.sm.x) / Math.max(dt, .001), mvz = (c.pos.z - D.sm.z) / Math.max(dt, .001); D.sm.copy(c.pos); D.vx += (klemm(mvx, -8, 8) - D.vx) * Math.min(1, dt * 7); D.vz += (klemm(mvz, -8, 8) - D.vz) * Math.min(1, dt * 7); const tempo = Math.hypot(D.vx, D.vz); void cv;
        const s = Math.sin(c.facing), k = Math.cos(c.facing), vor = tempo > .4 ? .45 : .30, zx = c.pos.x + s * vor + k * .62 * D.seite, zz = c.pos.z + k * vor - s * .62 * D.seite; let wx = D.vx + (zx - D.pos.x) * 2.4, wz = D.vz + (zz - D.pos.z) * 2.4, wv = Math.hypot(wx, wz); const ab_ = Math.hypot(zx - D.pos.x, zz - D.pos.z), ruht = tempo < .35 && ab_ < (D.v < .1 ? .55 : .16) || D.lieb > 0; if (ruht) wv = 0; else if (wv > 7) { wx *= 7 / wv; wz *= 7 / wv; wv = 7; }
        D.v += (wv - D.v) * Math.min(1, dt * 8); if (wv > .05) { const l = Math.min(1, D.v / wv); D.pos.x += wx * l * dt; D.pos.z += wz * l * dt; if (wv > .25) { const z = Math.atan2(wx, wz); D.f += dw(z - D.f) * (1 - Math.exp(-dt * 7)); } }
        const y = o.boden(D.pos.x, D.pos.z, D.pos.y + .6); D.pos.y += (klemm(y, D.pos.y - .6, D.pos.y + .6) - D.pos.y) * Math.min(1, dt * 14);
        if (d > 64) { D.root.visible = false; continue; } D.root.visible = true; D.haut.castShadow = d < 26;
        /* Verhalten im Stehen */
        D.stehT = D.v < .15 ? D.stehT + dt : 0; const froh = d < 6 && stufe >= 2 && Math.abs(P.pos.y - D.pos.y) < 2 ? 1 : .18; D.froh += (froh - D.froh) * Math.min(1, dt * 2.5); D.sitz += ((D.stehT > 1.6 && !(D.riecht > 0) || D.lieb > 0 ? 1 : 0) - D.sitz) * Math.min(1, dt * (D.v > .2 ? 9 : 3.4));
        if ((D.riechCd -= dt) <= 0 && D.stehT > .5 && D.sitz < .2) { D.riechCd = 7 + zf() * 12; D.riechT = 1.8 + zf() * 1.6; } D.riechT = Math.max(0, (D.riechT || 0) - dt); D.riecht += ((D.riechT > 0 ? 1 : 0) - D.riecht) * Math.min(1, dt * 5);
        const schaut = d < 9 && Math.abs(P.pos.y - D.pos.y) < 5; D.gier += (klemm(schaut ? dw(Math.atan2(P.pos.x - D.pos.x, P.pos.z - D.pos.z) - D.f) : Math.sin(o.zeit() * .5 + D.ph0) * .6, -1.5, 1.5) * (1 - D.riecht) - D.gier) * Math.min(1, dt * 4); D.schief = (D.schief || 0) + ((d < 4 && D.sitz > .8 ? Math.sin(o.zeit() * .7 + D.ph0) * .28 : 0) - (D.schief || 0)) * Math.min(1, dt * 3);
        /* Bellen: bei Aerger in der Naehe oder wenn der Held unbeliebt ist */
        if (D.bellT > 0) D.bellT -= dt; else if (D.bellN > 0) { D.bellN--; D.bellT = .30; klangHund(D); } if ((D.bellCd -= dt) <= 0) { D.bellCd = 5 + zf() * 9; const aerger = S.dieb && S.dieb.phase === 'weg' && nah(S.dieb.e.pos, D.pos) < 16 || o.gegnerNah(D.pos, 13) || stufe < 2 && d < 9 || d < 8 && zf() < .22; if (aerger) { D.bellN = 2 + Math.floor(zf() * 3); S.zaehler.bellt++; } }
        if (D.lieb > 0) D.lieb -= dt;
        D.root.position.copy(D.pos); D.root.rotation.set(0, D.f, 0); hundZeichnen(D, dt);
        if (d < 40 && n < GL * 5) { const h = c.visual && c.visual.knochen && c.visual.knochen.righthand; if (h && !c.ausser) { h.getWorldPosition(_hand); D.root.updateMatrixWorld(true); D.k.hals.getWorldPosition(_hals); _hals.y += .125 * D.g; _hals.x += Math.sin(D.f) * .03 * D.g; _hals.z += Math.cos(D.f) * .03 * D.g; if (_hand.distanceTo(_hals) < 3.2) n = leine(n, _hand, _hals); } }
      }
      leinen.count = n; leinen.visible = n > 0; if (n) leinen.instanceMatrix.needsUpdate = true;
    }

    /* ================= Strassenmusik ================= */
    const klang = {};
    function saite(d, fs, t0, f, laut, dauer, daempf) { const N = Math.round(fs / f), b = new Float32Array(N); let l = 0; for (let i = 0; i < N; i++) { l += ((zf() * 2 - 1) - l) * .55; b[i] = l; } const a = Math.floor(t0 * fs), n = Math.min(d.length - a, Math.floor(dauer * fs)); let k = 0; for (let i = 0; i < n; i++) { const m = k + 1 === N ? 0 : k + 1, v = b[k]; b[k] = (b[k] + b[m]) * .5 * daempf; k = m; d[a + i] += v * laut * Math.min(1, (n - i) / 400); } }
    const T_ = (n) => 440 * Math.pow(2, (n - 69) / 12);
    /* Echte Aufnahmen, geholt sobald der erste Musiker in der Naehe ist */
    const AUFNAHME = { gitarre: ['gitarre1', 'gitarre2'], trommeln: ['eimer'] }, echt = {}, dran = {};
    function aufnahme(art) {
      const c = o.SFX && o.SFX.kontext && o.SFX.kontext(); if (!c || !AUFNAHME[art] || typeof fetch !== 'function') return null; if (!echt[art]) { echt[art] = []; for (const n of AUFNAHME[art]) fetch('assets/ton/' + n + '.ogg?v=1').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => c.decodeAudioData(b)).then((b) => { echt[art].push({ b, dauer: Math.min(b.duration, 62) }); }).catch(() => {}); }
      return echt[art].length ? echt[art][(dran[art] = (dran[art] || 0) + 1) % echt[art].length] : null;
    }
    function stueck(art) {
      if (klang[art]) return klang[art]; const c = o.SFX && o.SFX.kontext && o.SFX.kontext(); if (!c) return null; const fs = 22050;
      if (art === 'gitarre') {
        const bpm = 100, e = 30 / bpm, folge = [[43, 55, 59, 62, 67], [38, 57, 62, 66, 69], [40, 55, 59, 64, 67], [36, 55, 60, 64, 67], [43, 55, 59, 62, 67], [38, 57, 62, 66, 69], [36, 55, 60, 64, 67], [38, 57, 60, 66, 69]], zupf = [0, 2, 3, 1, 4, 2, 3, 2], melodie = [[32, 71], [34, 74], [35, 72], [37, 71], [40, 69], [43, 66], [44, 69], [46, 71], [48, 72], [50, 71], [51, 69], [53, 67], [56, 66], [58, 69], [60, 67]], dauer = 64 * e + 1.6, b = c.createBuffer(1, Math.ceil(dauer * fs), fs), d = b.getChannelData(0);
        for (let i = 0; i < 64; i++) { const A = folge[Math.floor(i / 8)], n = zupf[i % 8]; saite(d, fs, i * e + (zf() - .5) * .012, T_(A[n]), (n === 0 ? .34 : .20) * (i % 8 === 0 ? 1.15 : 1), n === 0 ? 1.7 : 1.1, .9962); if (i % 8 === 4) saite(d, fs, i * e, T_(A[0] + (i % 16 < 8 ? 7 : 0)), .24, 1.1, .996); } for (const [i, n] of melodie) saite(d, fs, i * e + .006, T_(n + 0), .30, 1.3, .9972);
        for (let i = 0; i < 5; i++) saite(d, fs, 64 * e + i * .028, T_([43, 50, 55, 59, 67][i]), .26, 1.5, .997); klang.gitarre = { b, dauer };
      } else {
        const bpm = 112, e = 30 / bpm / 2, n = 128, dauer = n * e + .4, b = c.createBuffer(1, Math.ceil(dauer * fs), fs), d = b.getChannelData(0), schlag = (t0, f, ton, laut, lang_, rausch) => { const a = Math.floor(t0 * fs), m = Math.min(d.length - a, Math.floor(lang_ * fs)); let ph = 0; for (let i = 0; i < m; i++) { const t = i / fs, h = Math.exp(-t * ton); ph += 6.283 * f * (1 + 1.3 * Math.exp(-t * 60)) / fs; d[a + i] += laut * h * (Math.sin(ph) * (1 - rausch) + (zf() * 2 - 1) * rausch); } };
        const M = ['x..xh.x.o.h.x.h.', 'x.hxh.x.o.hhx.ho', 'x..xh.x.o.h.xxh.', 'xoh.xoh.xoh.oooo'], F = [0, 1, 0, 2, 0, 1, 2, 3]; for (let i = 0; i < n; i++) { const z = M[F[Math.floor(i / 16) % 8]][i % 16], t0 = i * e + (i % 2 ? .012 : 0); if (z === 'x') schlag(t0, 92, 15, .62, .30, .12); else if (z === 'o') schlag(t0, 205, 22, .46, .20, .42); else if (z === 'h') schlag(t0, 420, 60, .22, .07, .7); } klang.trommeln = { b, dauer, e, M, F };
      } return klang[art];
    }
    const DING = {
      gitarre() {
        const g = new T.Group(), holz = new T.MeshStandardMaterial({ color: 0xc27a38, roughness: .38, metalness: 0 }), dunkel = new T.MeshStandardMaterial({ color: 0x3a2015, roughness: .5 }), chrom = new T.MeshStandardMaterial({ color: 0xb9bdc4, roughness: .3, metalness: .2 }), s = new T.Shape(); s.moveTo(-.02, -.21); s.bezierCurveTo(.20, -.23, .215, -.02, .125, .035); s.bezierCurveTo(.085, .065, .16, .10, .150, .165); s.bezierCurveTo(.13, .245, -.13, .245, -.150, .165); s.bezierCurveTo(-.16, .10, -.085, .065, -.125, .035); s.bezierCurveTo(-.215, -.02, -.20, -.23, -.02, -.21);
        const k = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .075, bevelEnabled: true, bevelSize: .007, bevelThickness: .007, bevelSegments: 2, curveSegments: 20 }), [holz, dunkel]); k.position.z = -.04; g.add(k); const m = (geo, q, x, y, z) => { const n = new T.Mesh(geo, q); n.position.set(x, y, z); g.add(n); return n; }; m(new T.CircleGeometry(.045, 24), new T.MeshBasicMaterial({ color: 0x140b07 }), 0, .075, .0435); m(new T.RingGeometry(.046, .056, 24), dunkel, 0, .075, .0436); m(new T.BoxGeometry(.13, .018, .012), dunkel, 0, -.095, .046); m(new T.BoxGeometry(.048, .50, .022), dunkel, 0, .42, .040); m(new T.BoxGeometry(.064, .13, .018), holz, 0, .725, .032); for (let i = 0; i < 6; i++) { m(new T.BoxGeometry(.0012, .83, .0012), chrom, -.0175 + i * .007, .30, .0545); m(new T.CylinderGeometry(.006, .006, .022, 6), chrom, i < 3 ? -.04 : .04, .69 + (i % 3) * .036, .032).rotation.z = Math.PI / 2; } for (let i = 0; i < 9; i++) m(new T.BoxGeometry(.047, .002, .003), chrom, 0, .20 + i * .048 - i * i * .0008, .0525); g.traverse((q) => { q.castShadow = true; }); return g;
      },
      koffer() {
        const g = new T.Group(), aussen = new T.MeshStandardMaterial({ color: 0x1b1a1d, roughness: .75, side: T.DoubleSide }), samt = new T.MeshStandardMaterial({ color: 0x7c1f2c, roughness: .95 }), gold = new T.MeshStandardMaterial({ color: 0xd9a93a, roughness: .35, metalness: .3 }), silber = new T.MeshStandardMaterial({ color: 0xc4c8cc, roughness: .35, metalness: .3 }), schein = new T.MeshLambertMaterial({ color: 0x9bbf8c }), m = (geo, q, x, y, z, rx, ry) => { const n = new T.Mesh(geo, q); n.position.set(x, y, z); n.rotation.set(rx || 0, ry || 0, 0); g.add(n); return n; };
        m(new T.BoxGeometry(1.08, .11, .42), aussen, 0, .055, 0); m(new T.BoxGeometry(1.0, .012, .35), samt, 0, .112, 0); m(new T.BoxGeometry(1.08, .42, .035), aussen, 0, .30, -.235, -.28); m(new T.BoxGeometry(1.0, .35, .01), samt, 0, .30, -.214, -.28); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .03 + i * .013; m(new T.CylinderGeometry(.013, .013, .004, 10), i % 3 ? gold : silber, Math.cos(a) * r * 1.25, .120 + (i % 4) * .002, Math.sin(a) * r * .5); } for (let i = 0; i < 4; i++) m(new T.BoxGeometry(.13, .003, .06), schein, -.28 + i * .17, .121, .06 - (i % 2) * .11, 0, i * 1.1); g.traverse((q) => { q.castShadow = true; }); return g;
      },
      trommeln() {
        const g = new T.Group(), weiss = new T.MeshStandardMaterial({ color: 0xdfe2e0, roughness: .55 }), blau = new T.MeshStandardMaterial({ color: 0x2b5fa8, roughness: .55 }), chrom = new T.MeshStandardMaterial({ color: 0xaab0b7, roughness: .35, metalness: .25 }), holz = new T.MeshStandardMaterial({ color: 0x9b7146, roughness: .85 }), m = (geo, q, x, y, z, rx) => { const n = new T.Mesh(geo, q); n.position.set(x, y, z); if (rx) n.rotation.x = rx; n.castShadow = true; g.add(n); return n; };
        m(new T.BoxGeometry(.42, .34, .36), holz, 0, .17, -.10); for (const i of [0, 1, 2]) m(new T.BoxGeometry(.43, .012, .37), holz, 0, .09 + i * .10, -.10); [[-.22, .52, weiss, 0], [.20, .55, blau, 0], [0, .80, weiss, 0]].forEach(([x, z, q]) => { m(new T.CylinderGeometry(.125, .150, .36, 22, 1), q, x, .18, z); const b = m(new T.TorusGeometry(.150, .007, 6, 24), chrom, x, .05, z); b.rotation.x = Math.PI / 2; const r = m(new T.TorusGeometry(.129, .006, 6, 24), q, x, .355, z); r.rotation.x = Math.PI / 2; }); m(new T.CylinderGeometry(.17, .10, .06, 20), chrom, .50, .30, .52); m(new T.CylinderGeometry(.012, .012, .30, 6), chrom, .50, .15, .52); return g;
      },
      stock() { const g = new T.Group(), m = new T.Mesh(new T.CylinderGeometry(.006, .009, .36, 7), new T.MeshStandardMaterial({ color: 0xd7b98a, roughness: .7 })); m.position.set(0, 0, .12); m.rotation.x = Math.PI / 2; g.add(m); return g; }
    }, bestand = {};
    /* Trommeln und Koffer bestehen aus gut vierzig Teilen, jedes ein eigener Zeichenaufruf.
       Zusammengelegt sind es zwei: Matt und Metall, die Farbe steht in den Ecken. */
    function zusammen(g) {
      const topf = [[], []]; g.updateMatrixWorld(true); const inv = new T.Matrix4().copy(g.matrixWorld).invert();
      g.traverse((m) => { const q = m.material; if (m.isMesh && q && !Array.isArray(q) && q.isMeshStandardMaterial && !q.map && !q.transparent && m.geometry.attributes.normal && !m.children.length) topf[q.metalness > .1 ? 1 : 0].push(m); });
      topf.forEach((l, k) => {
        if (l.length < 3) return; let n = 0, i = 0; for (const m of l) { n += m.geometry.attributes.position.count; i += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
        const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), F2 = new Float32Array(n * 3), I2 = new Uint16Array(i), M4 = new T.Matrix4(), N3 = new T.Matrix3(), v = new T.Vector3(); let e = 0, z = 0;
        for (const m of l) { const a = m.geometry.attributes, c = m.material.color, x = m.geometry.index; M4.multiplyMatrices(inv, m.matrixWorld); N3.getNormalMatrix(M4); for (let j = 0; j < a.position.count; j++) { v.fromBufferAttribute(a.position, j).applyMatrix4(M4).toArray(P2, (e + j) * 3); v.fromBufferAttribute(a.normal, j).applyMatrix3(N3).normalize().toArray(N2, (e + j) * 3); c.toArray(F2, (e + j) * 3); } const w = x ? x.count : a.position.count; for (let j = 0; j < w; j++) I2[z++] = e + (x ? x.getX(j) : j); e += a.position.count; }
        const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(P2, 3)); h.setAttribute('normal', new T.BufferAttribute(N2, 3)); h.setAttribute('color', new T.BufferAttribute(F2, 3)); h.setIndex(new T.BufferAttribute(I2, 1));
        const q = new T.MeshStandardMaterial({ vertexColors: true, roughness: k ? .35 : .65, metalness: k ? .28 : 0, side: l.some((m) => m.material.side === T.DoubleSide) ? T.DoubleSide : T.FrontSide }), m = new T.Mesh(h, q); m.castShadow = l.some((x) => x.castShadow); m.receiveShadow = l.some((x) => x.receiveShadow); for (const x of l) x.parent.remove(x); g.add(m);
      });
      return g;
    }
    const dingB = (n) => bestand[n] || (bestand[n] = o.optik(() => n === 'stock' ? DING[n]() : zusammen(DING[n]())));
    let musikCd = 2;
    function musikStart(platz, c, wunsch) {
      const art = wunsch || (zf() < .6 ? 'gitarre' : 'trommeln'), M = S.musik = { c, art, x: platz.x, y: platz.y, z: platz.z, blick: platz.blick, t: 0, phase: 'spielt', gr: new T.Group(), hoerer: 0, muenzCd: 0, quelle: null, laut: 0, heilt: false }; S.zaehler.musik++;
      if (c.vorhaben) L.ende(c, 0); L.nimmHand(c); if (c.handy) c.handy.visible = false; M.weggelegt = (c.visual.nurStehend || []).concat(c.visual.traegt || []).filter((b, i, a) => a.indexOf(b) === i && /Tuete|Aktentasche|Schirm/.test(b.name) && b.visible); for (const b of M.weggelegt) b.visible = false; c.pos.set(platz.x, platz.y, platz.z); c.facing = platz.blick; L.beginne(c, 'musik', { phase: 1 }); c.musiker = true;
      const g = M.gr; g.position.set(platz.x, platz.y, platz.z); g.rotation.y = platz.blick; if (art === 'gitarre') { const i = dingB('gitarre'); i.position.set(.03, 1.03, .235); i.rotation.set(-.10, .12, -1.18); g.add(i); M.instr = i; } else g.add(dingB('trommeln')); const k = dingB('koffer'); k.position.set(art === 'gitarre' ? .15 : -.75, 0, art === 'gitarre' ? 1.10 : .85); k.rotation.y = art === 'gitarre' ? .12 : .5; g.add(k); o.szene.add(g); if (art === 'trommeln' && c.visual.inDieHand) { M.st = [dingB('stock'), dingB('stock').clone()]; c.visual.inDieHand('R', M.st[0], V(0, .08, .02)); c.visual.inDieHand('L', M.st[1], V(0, .08, .02)); }
      return M;
    }
    function musikWeg() { const M = S.musik; if (!M) return; ton(M, false); o.szene.remove(M.gr); while (M.gr.children.length) M.gr.remove(M.gr.children[0]); if (M.st) for (const s of M.st) if (s.parent) s.parent.remove(s); const c = M.c; c.musiker = false; for (const b of M.weggelegt) b.visible = true; if (c.vorhaben && c.vorhaben.art === 'musik') L.ende(c, 30); S.musik = null; musikCd = 6; for (const q of o.leute) if (q.vorhaben && q.vorhaben.art === 'lauschen') L.ende(q, 25); }
    S.musikWeg = musikWeg; S.musikStart = musikStart;
    function ton(M, an) {
      if (!an) { if (M.quelle) { try { M.quelle.stop(M.gain.context.currentTime + .08); M.gain.gain.setTargetAtTime(0, M.gain.context.currentTime, .02); } catch (e) { /* schon aus */ } M.quelle = null; } return; } const X = o.SFX, c = X && X.kontext && X.kontext(), a = c && X.ausgang(); if (!c || !a) return; const st = aufnahme(M.art) || stueck(M.art); if (!st) return; M.stueck = st; const q = c.createBufferSource(); q.buffer = st.b; const g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; g.gain.value = 0; q.connect(g); if (p) { g.connect(p); p.connect(a); } else g.connect(a); q.start(); M.quelle = q; M.gain = g; M.pan = p; M.start = c.currentTime;
    }
    function musikTakt(dt) {
      const M = S.musik;
      if (!M) { if ((musikCd -= dt) > 0) return; musikCd = 3; if (P.dead || o.regen() > .3) return; const pl = o.musikPlaetze().filter((q) => { const d = nah(q, P.pos); return d > 26 && d < 95 && Math.abs(q.y - P.pos.y) < 90 && !(d < 60 && o.imBild(q.x, q.z)); }); if (!pl.length) return; const l = o.leute.filter((c) => L.frei(c) && !c.hund && !c.ding && !c.schirmTyp && nah(c.pos, P.pos) > 22 && !(nah(c.pos, P.pos) < 60 && o.imBild(c.pos.x, c.pos.z))); if (!l.length) return; pl.sort((a, b) => nah(a, P.pos) - nah(b, P.pos)); musikStart(pl[Math.floor(zf() * Math.min(3, pl.length))], wahl(l)); return; }
      const c = M.c, d = nah(M, P.pos); if (d > 130 || c.state !== 'walk' || o.leute.indexOf(c) < 0 || !c.vorhaben || c.vorhaben.art !== 'musik' || o.regen() > .4) { musikWeg(); return; }
      M.t += dt; M.muenzCd -= dt; const st = M.stueck || klang[M.art], dauer = st ? st.dauer : 20; if (M.phase === 'spielt') { if (!M.quelle && d < 60 && !M.stumm) { ton(M, true); if (!M.quelle) M.stumm = 4; } if (M.stumm) { M.stumm -= dt; if (M.stumm <= 0) M.stumm = 0; } if (M.t > dauer) { M.phase = 'pause'; M.t = 0; ton(M, false); if (d < 24 && M.hoerer > 0) o.klang('klatsch'); } } else if (M.t > 4.6) { M.phase = 'spielt'; M.t = 0; }
      if (M.quelle) { const x = o.SFX.kontext(), r = Math.hypot(d, (P.pos.y - M.y) * .8), l = r > 58 ? 0 : (1 / (1 + (r / 7) * (r / 7))) * gl(58, 34, r) * .85 * (o.SFX.pegel ? o.SFX.pegel() : 1); M.gain.gain.setTargetAtTime(l, x.currentTime, .10); if (M.pan) { const k = o.kameraRechts(); M.pan.pan.setTargetAtTime(klemm(((M.x - P.pos.x) * k.x + (M.z - P.pos.z) * k.z) / 14, -.75, .75), x.currentTime, .1); } if (d > 75) ton(M, false); }
      /* Zuhoerer */
      if ((M.sucht = (M.sucht || 0) - dt) <= 0) { M.sucht = .9; const l = o.leute.filter((q) => q.vorhaben && q.vorhaben.art === 'lauschen'); M.hoerer = l.length; if (l.length < 6 && d < 85) { const q = o.leute.filter((q) => L.frei(q) && q !== c && !q.lauschteBis && q.wesen !== 'eilig' && q.wesen !== 'scheu' && nah(q.pos, M) < 17 && Math.abs(q.pos.y - M.y) < 1.5 && !(q.willCd > 90)); if (q.length && zf() < .75) { const z = wahl(q), frei = [0, 1, 2, 3, 4, 5].filter((i) => !l.some((w) => w.vorhaben.platz === i)), pl = wahl(frei), a = M.blick + [-.85, -.5, -.17, .17, .5, .85][pl], r = 2.7 + (pl % 2) * .7, x = M.x + Math.sin(a) * r, zz = M.z + Math.cos(a) * r; if (o.wegFrei(z.pos.x, z.pos.z, x, zz)) { z.lauschteBis = o.zeit() + 120; L.beginne(z, 'lauschen', { x, z: zz, platz: pl, dauer: 16 + zf() * 26, tut: wahl(['lauschen', 'lauschen', 'foto', null]) }); S.zaehler.zuhoerer++; } } } }
      /* Wer als Held zuhoert, kommt zu Kraeften. */
      if (d < 6.5 && M.phase === 'spielt' && Math.abs(P.pos.y - M.y) < 1.5 && Math.hypot(P.vel.x, P.vel.z) < 1 && !P.dead && P.hp < o.hpMax() && !o.gegnerNah(P.pos, 18)) { P.hp = Math.min(o.hpMax(), P.hp + 5 * dt); if (!M.heilt) { M.heilt = true; o.popupScreen('🎵 Die Musik tut gut'); } }
    }

    /* ================= Taschendieb ================= */
    let diebCd = 50; const tasche = () => dingT || (dingT = o.optik(() => { const g = new T.Group(), l = new T.MeshStandardMaterial({ color: 0x8c2f39, roughness: .5 }), m = new T.MeshStandardMaterial({ color: 0xd1a94a, roughness: .35, metalness: .3 }), a = new T.Mesh(new T.BoxGeometry(.27, .19, .10), l); a.position.y = -.20; g.add(a); const k = new T.Mesh(new T.BoxGeometry(.275, .075, .108), l); k.position.y = -.135; g.add(k); const s = new T.Mesh(new T.BoxGeometry(.035, .03, .014), m); s.position.set(0, -.165, .056); g.add(s); const b = new T.Mesh(new T.TorusGeometry(.085, .007, 6, 18, Math.PI), l); b.position.y = -.10; g.add(b); g.traverse((q) => { q.castShadow = true; }); return g; })); let dingT = null;
    function diebStart(c) {
      let ort = null; for (let i = 0; i < 26 && !ort; i++) { const a = zf() * 6.283, r = 11 + zf() * 9, x = c.pos.x + Math.sin(a) * r, z = c.pos.z + Math.cos(a) * r; if (Math.hypot(x - P.pos.x, z - P.pos.z) < 13 || !o.platz(x, z, .6) || i < 18 && o.imBild(x, z) || !o.wegFrei(x, z, c.pos.x, c.pos.z, true)) continue; ort = { x, z }; } if (!ort) return false;
      const g = o.gang(ort.x, ort.z, 1, ['flink']), e = g && g.enemies[0]; if (!e) return false; e.dieb = true; e.strassenDieb = true; e.state = 'patrol'; e.target = null; S.dieb = { e, c, t: 0, phase: 'hin', takt: 0 }; S.zaehler.dieb++; return true;
    }
    S.diebStart = diebStart;
    function diebEnde(gut, text) { const D = S.dieb; if (!D) return; S.dieb = null; diebCd = 120 + zf() * 90; const e = D.e, c = D.c; if (dingT && dingT.parent) dingT.parent.remove(dingT); if (c.vorhaben && c.vorhaben.art === 'bestohlen') { if (gut) { c.vorhaben.dank = 3.2; } else L.ende(c, 20); } e.strassenDieb = false; if (!gut && !e.dead) { o.gegnerWeg(e); } else e.dieb = false; if (text) o.popupScreen(text); }
    S.diebEnde = diebEnde;
    function diebTakt(dt) {
      const D = S.dieb; if (!D) { if ((diebCd -= dt) > 0) return; diebCd = 9; if (P.dead || o.beschaeftigt() || !o.gefallenAn() || !o.ruhig() || P.pos.y > 45) return; const l = o.leute.filter((c) => L.frei(c) && !c.hund && nah(c.pos, P.pos) > 13 && nah(c.pos, P.pos) < 34 && Math.abs(c.pos.y - P.pos.y) < 30 && o.imBild(c.pos.x, c.pos.z)); if (l.length) diebStart(wahl(l)); return; }
      const e = D.e, c = D.c; D.t += dt; const da = o.gegner.indexOf(e) >= 0;
      if (D.phase === 'hin') {
        if (!da || e.dead || c.state !== 'walk' || D.t > 15 || o.beschaeftigt()) { diebEnde(da && e.dead, da && e.dead ? 'Dieb gestoppt, bevor er zugreifen konnte' : null); return; } if ((D.takt -= dt) <= 0) { D.takt = .2; e.fluchtWeg = [{ x: c.pos.x, z: c.pos.z, r: .5 }]; }
        if (nah(e.pos, c.pos) < 1.35 && Math.abs(e.pos.y - c.pos.y) < 1.4) { D.phase = 'weg'; D.t = 0; e.fluchtWeg = null; if (c.vorhaben) L.ende(c, 0); L.beginne(c, 'bestohlen', {}); const m = tasche(); if (e.visual.inDieHand) e.visual.inDieHand('L', m, V(0, .05, .02)); o.popup('„Haltet den Dieb!“', c.pos, '#ffd0a8'); o.popupScreen('👜 Taschendieb! Stopp ihn und hol die Tasche zurück'); o.klang('greifen'); } return;
      }
      const gefasst = !da || e.dead || e.webT > 0 || e.anWand || e.eingewickelt || e.gehalten, d = da ? e.pos.distanceTo(P.pos) : 0;
      if (gefasst) { S.zaehler.gestoppt++; const ort = da ? e.pos : P.pos; o.punkte(180, 'Dieb gestoppt', ort); o.setzeRuf(4, 'Ruf +4', ort); diebEnde(true, 'Tasche zurückgebracht'); return; } if (d > 100 || D.t > 60) { S.zaehler.entkommen++; diebEnde(false, 'Der Dieb ist entkommen'); return; }
      if (!e.dieb) e.dieb = true;
    }

    /* ================= Anschluss an leute.js ================= */
    const G = (c) => { c.wG = c.wG || {}; c.wG.dirX = 0; c.wG.dirZ = 0; c.wG.speed = 0; return true; };
    S.fuehrt = function (c, w, dt, zeig, weiter) {
      switch (w.art) {
        case 'musik': { const M = S.musik; if (!M || M.c !== c) { L.ende(c, 20); return false; } G(c); c.pos.x = M.x; c.pos.z = M.z; L.dreh(c, M.blick, dt); w.handy = false; zeig(M.phase === 'spielt' ? M.art : M.art === 'gitarre' && M.t > .5 && M.t < 2.6 ? 'verbeugen' : M.art === 'gitarre' ? 'gitarre' : 'trommeln'); return true; }
        case 'lauschen': { const M = S.musik; if (!M) { L.ende(c, 25); return false; } if (w.phase === 0) { if (L.gehZu(c, w.x, w.z, Math.min(1.7, c.speed || 1.5), .3)) weiter(1); return true; } G(c); L.dreh(c, Math.atan2(M.x - c.pos.x, M.z - c.pos.z), dt); if (M.phase === 'pause' && M.t > .15) zeig('klatschen'); else if (w.tut) { zeig(w.tut); w.handy = w.tut === 'foto'; } if (w.pT > w.dauer && M.phase === 'spielt') { L.ende(c, 60); return false; } return true; }
        case 'bestohlen': { G(c); const D = S.dieb; if (w.dank !== undefined) { w.dank -= dt; L.dreh(c, Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z), dt); zeig('winken'); if (!w.rief) { w.rief = true; o.popup(wahl(['„Du hast sie! Danke!“', '„Meine Tasche! Danke, Held!“', '„Da ist alles noch drin. Danke!“']), c.pos, '#c9f5d9'); } if (w.dank <= 0) { L.ende(c, 60); return false; } return true; } if (!D || D.c !== c) { L.ende(c, 20); return false; } L.dreh(c, Math.atan2(D.e.pos.x - c.pos.x, D.e.pos.z - c.pos.z), dt, 10); zeig(w.t < .9 ? 'entsetzt' : 'zeigen'); return true; }
        case 'hundwartet': { G(c); if (!c.hund || !(c.hund.lieb > 0)) { L.ende(c, 14); return false; } L.dreh(c, Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z), dt, 5); return true; }
      } return undefined;
    };
    /* Bewegte Haltungen */
    S.pose = function (c, w, Q) {
      const M = S.musik, t = o.zeit();
      if (w.alt === 'gitarre' && M) { const z = M.quelle ? (M.gain.context.currentTime - M.start) : t, s = Math.sin(z * Math.PI * 100 / 30), b = Math.floor(z / 2.4) % 4; return Object.assign({}, Q, { hr: [Q.hr[0], Q.hr[1] + s * .012, Q.hr[2] + s * .035], hl: [Q.hl[0], Q.hl[1] - b * .028, Q.hl[2] - b * .010], kopf: [Q.kopf[0] + Math.sin(z * 5.2) * .05, Q.kopf[1]], s: [Q.s[0], Q.s[1], Math.sin(z * 2.6) * .035] }); }
      if (w.alt === 'trommeln' && M) { const st = klang.trommeln, z = M.phase !== 'spielt' ? null : M.quelle ? (M.gain.context.currentTime - M.start) : t % 17; let l = 1, r = 1; if (z !== null && st) { const i = Math.floor(z / st.e), u = z / st.e - i, T2 = (j) => st.M[st.F[Math.floor(j / 16) % 8]][j % 16]; const hoch = (j) => { const a = T2(j), b = T2(j + 1), h1 = a === '.' ? 1 : gl(0, .55, u), h2 = b === '.' ? 1 : 1 - gl(.55, 1, u); return Math.min(h1, h2); }; if (i % 2) l = hoch(i); else r = hoch(i); } else if (z !== null) { l = .5 + .5 * Math.sin(t * 12); r = .5 - .5 * Math.sin(t * 12); } if (z === null) l = r = .35; M.hub = [r, l]; return Object.assign({}, Q, { hl: [Q.hl[0] + .03, Q.hl[1], Q.hl[2] - .13 + .17 * l], hr: [Q.hr[0] + .03, Q.hr[1], Q.hr[2] - .13 + .17 * r], kopf: [Q.kopf[0] + Math.sin(t * 5.8) * .07, Math.sin(t * 1.1) * .2] }); }
      if (w.alt === 'klatschen') { const s = Math.abs(Math.sin(t * 9 + c.phase)); return Object.assign({}, Q, { hl: [Q.hl[0], .035 + .10 * s, Q.hl[2]], hr: [Q.hr[0], -.035 - .10 * s, Q.hr[2]] }); }
      if (w.alt === 'lauschen') { const s = Math.sin(t * 2.6 + c.phase); return Object.assign({}, Q, { kopf: [Q.kopf[0] + Math.sin(t * 5.2 + c.phase) * .04, Q.kopf[1] + s * .05], s: [Q.s[0], Q.s[1], s * .03] }); }
      return Q;
    };
    /* Die Hand haelt die Leine nach vorn */
    const _lh = V(); S.nach = function (c, dRaum) { const D = c.hund; if (!D || dRaum > 26 || !c.visual || !c.visual.greif || c.ausser || c.vorhaben && c.vorhaben.an) return; const dx = D.pos.x - c.pos.x, dz = D.pos.z - c.pos.z, l = Math.hypot(dx, dz) || 1, s = Math.sin(c.facing), k = Math.cos(c.facing); _lh.set(c.pos.x + s * .16 - k * .20 + dx / l * .14, c.pos.y + .98, c.pos.z + k * .16 + s * .20 + dz / l * .14); c.visual.greif('right', _lh, .85); };
    /* Die Stoecke zeigen auf die Eimer: unten schlaegt die Spitze auf den Rand, beim Ausholen kippt sie hoch */
    /* Der Ort in der Faust kommt von inDieHand, hier wird nur die Richtung gesetzt. Mit einem Versatz nach oben schwebten die Stoecke ueber den Haenden. */
    S.instrument = function (c) { const M = S.musik; if (!M || M.c !== c || !M.st || !c.visual.haltAusgerichtet) return; const h = M.hub || [.35, .35]; for (const i of [0, 1]) c.visual.haltAusgerichtet(M.st[i], c.facing + (i ? -1 : 1) * .05, .50 - .72 * h[i]); };
    S.takt = function (dt) { hundeTakt(dt); musikTakt(dt); diebTakt(dt); const Z = L.szene(); if (Z && Z.strasse && !Z.gut && Z.t > Z.mitte) { Z.gut = true; Z.strasse(); } };
    /* Taste C: streicheln, Muenze geben */
    function eigene(art, ziel, mitte, dauer, tun) { const dx = ziel.x - P.pos.x, dz = ziel.z - P.pos.z, d = Math.hypot(dx, dz) || 1, soll = art === 'streicheln' ? .62 : 1.0, zu = V(ziel.x - dx / d * soll, P.pos.y, ziel.z - dz / d * soll); P.vel.set(0, 0, 0); L.starteSzene({ c: null, art, t: 0, d: dauer, blickP: Math.atan2(dx, dz), von: P.pos.clone(), zu: d > soll && o.wegFrei(P.pos.x, P.pos.z, zu.x, zu.z, true) ? zu : P.pos.clone(), mitte, strasse: tun }); o.klang('an'); }
    S.kandidat = function () {
      for (const D of S.hunde) if (!(D.liebBis > o.zeit()) && nah(D.pos, P.pos) < 1.75 && Math.abs(D.pos.y - P.pos.y) < 1 && D.v < 1.8 && D.c.state === 'walk' && o.rufStufe() >= 1) return { text: D.name + ' streicheln', tun: () => { D.lieb = 3.0; D.liebBis = o.zeit() + 70; if (D.c.vorhaben) L.ende(D.c, 0); L.beginne(D.c, 'hundwartet', {}); eigene('streicheln', D.pos, 1.2, 2.8, () => { S.zaehler.gestreichelt++; D.froh = 1.4; o.setzeRuf(1, 'Ruf +1', D.pos); o.punkte(20, '', D.pos); o.popup('❤', { x: D.pos.x, y: D.pos.y - .7, z: D.pos.z }, '#ff8fa3'); o.popup(wahl(['„Er mag dich!“', '„Das macht ' + D.name + ' sonst nie.“', '„' + D.name + ', sag Danke!“']), D.c.pos, '#e8f3ff'); }); } };
      const M = S.musik; if (M && M.muenzCd <= 0 && nah(M, P.pos) < 2.9 && Math.abs(M.y - P.pos.y) < 1) return { text: 'Dem Musiker etwas geben', tun: () => { M.muenzCd = 75; const a = M.blick; eigene('muenze', { x: M.x + Math.sin(a) * .55, z: M.z + Math.cos(a) * .55 }, .8, 1.7, () => { S.zaehler.muenze++; o.setzeRuf(2, 'Ruf +2', M.c.pos); o.punkte(30, '', M.c.pos); o.popup(wahl(['„Für dich spiel ich noch eins!“', '„Danke! Das nächste Stück ist deins.“', '„Ein Held mit Taktgefühl!“']), M.c.pos, '#c9f5d9'); if (o.SFX) { o.SFX.tone(2100, .06, 'triangle', .07, 1); o.SFX.tone(2700, .09, 'triangle', .05, 1, { bei: .06 }); } }); } };
      return null;
    };
    const _z = V(); S.ziel = function () { const D = S.dieb; return D && D.phase === 'weg' ? { p: _z.set(D.e.pos.x, D.e.pos.y + 1.9, D.e.pos.z), name: 'Taschendieb', farbe: '#ff7a55' } : null; };
    S.punkte = function (a) { const D = S.dieb; if (D && D.phase === 'weg') a.push([D.e.pos.x, D.e.pos.z, Math.floor(o.zeit() * 4) % 2 ? '#ff5a3c' : '#ffb08a', 5]); if (S.musik) a.push([S.musik.x, S.musik.z, '#c79bff', 3]); };
    return S;
  };
})();
