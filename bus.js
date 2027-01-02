/* ======================= Haltestellen =======================
   An den breiten Strassen stehen Wartehaeuschen. Leute kommen dazu und
   warten, der Bus haelt am Bordstein, die Tuer geht auf, erst steigen
   Fahrgaeste aus, dann steigt einer nach dem anderen ein, die Tuer faellt
   zu, der Bus faehrt weiter. Er faehrt mit den normalen Verkehrsregeln; wer
   dahinter kommt, wartet.

   window.CITY_BUS(THREE, o) -> { fuehrt, takt, halte, zaehler } (haengt an leute.js) */
(function () {
  'use strict';
  window.CITY_BUS = function (T, o) {
    const L = o.leben, WG = window.CITY_WAGEN; if (!L || !WG || !WG.tuer) return null; const S = { zaehler: { haelt: 0, ein: 0, aus: 0, abbruch: 0 }, halte: [], an: null, linie: [] };
    let keim = 0x46a1be07, cd = 4; const zf = () => { keim ^= keim << 13; keim ^= keim >>> 17; keim ^= keim << 5; return (keim >>> 0) / 4294967296; }, klemm = (x, a, b) => x < a ? a : x > b ? b : x, gl = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    const NAMEN = ['Rathausplatz', 'Alter Markt', 'Uferpromenade', 'Glasturm', 'Nordbahnhof', 'Theater', 'Stadtpark', 'Hafenblick', 'Musikhalle', 'Museum', 'Werkstraße', 'Brunnenplatz'], quer = (a) => a === 'x' ? 'z' : 'x';

    /* ================= Orte suchen: mitten im Block, freier Bordstein ================= */
    function moeglich(achse, linie, dir, s) {
      const M = o.spuren(quer(achse), linie, dir); if (!M.length) return null; const lane = M.reduce((a, b) => Math.abs(b - linie) > Math.abs(a - linie) ? b : a), v = lane - linie; if (Math.abs(v) < 3.9) return null; const z = Math.sign(v), w = (a, b) => achse === 'x' ? { x: a, z: b } : { x: b, z: a };
      for (const l of o.linien(achse)) if (Math.abs(l - s) < 19) return null; const m = w(s, linie); if (o.gesperrt(m.x, m.z)) return null;
      for (let a = -5.4; a <= .9; a += .9) for (const q of [6.72, 7.35]) { const p = w(s + dir * a, linie + z * q); if (!o.platz(p.x, p.z, .30)) return null; }
      for (const a of [-5, 0]) { const p = w(s + dir * a, linie + z * 5.1); if (o.parkt(p.x, p.z, 5.4)) return null; }
      return { achse, linie, dir, lane, s, z, w: (a, q) => w(s + dir * a, linie + z * q), ruf: achse === 'x' ? Math.atan2(-dir, 0) : dir > 0 ? Math.PI : 0, bordRy: Math.atan2(...(achse === 'x' ? [0, -z] : [-z, 0])) };
    }
    /* Einmal beim Start: gut verteilt ueber die Stadt */
    (function () {
      for (const achse of ['x', 'z']) { const G = o.grenzen(achse); for (const linie of o.linien(quer(achse))) for (const dir of [1, -1]) { let zuletzt = -1e9; for (let s = G[0] + 24; s < G[1] - 24; s += 3.5) { if (s - zuletzt < 118) continue; const p = moeglich(achse, linie, dir, s); if (!p) continue; const m = p.w(0, 7); if (S.halte.some((h) => { const q = h.w(0, 7); return Math.hypot(q.x - m.x, q.z - m.z) < 44; })) continue; p.name = NAMEN[S.halte.length % NAMEN.length]; p.nr = 'M' + (3 + Math.abs(Math.round(linie / 60)) % 9); S.halte.push(p); zuletzt = s; if (S.halte.length >= 34) return; } } }
    })();

    /* ================= Das Haeuschen: Rueckwand zur Strasse, Dach zum Gehweg ================= */
    const DUNKEL = new T.MeshStandardMaterial({ color: 0x262b31, roughness: .45, metalness: .55 }), GLAS = new T.MeshStandardMaterial({ color: 0xa9c4cf, roughness: .08, metalness: .1, transparent: true, opacity: .28, side: T.DoubleSide, depthWrite: false }), HOLZ = new T.MeshStandardMaterial({ color: 0x8a6846, roughness: .8 });
    const wuerfel = (l) => { const pos = [], nor = [], idx = []; for (const [sx, sy, sz, x, y, z] of l) { const g = new T.BoxGeometry(sx, sy, sz); g.translate(x, y, z); const a = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(a + i); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g; };
    /* lokal: +x zum Gehweg, z entlang der Strasse in Fahrtrichtung, Ursprung am Bordstein */
    const gRahmen = wuerfel([[.07, 2.45, .07, 0, 1.225, 1.55], [.07, 2.45, .07, 0, 1.225, -1.55], [.05, .06, 3.1, 0, 2.38, 0], [.05, .05, 3.1, 0, .34, 0], [1.42, .07, 3.5, .60, 2.50, 0], [.05, .11, 3.5, 1.31, 2.49, 0], [.05, .40, .05, .30, .20, 1.0], [.05, .40, .05, .30, .20, -.45], [.06, 2.9, .06, .10, 1.45, 2.75]]), gGlas = wuerfel([[.02, 1.96, 1.98, 0, 1.36, .50], [.72, 1.5, .02, .40, 1.32, -1.55]]), gBank = wuerfel([[.36, .05, 1.9, .30, .43, .28], [.04, .30, 1.9, .08, .72, .28]]), gTafel = new T.PlaneGeometry(.92, 1.62), gSchild = new T.PlaneGeometry(.52, .66);
    function bild(b, h, f) { const c = document.createElement('canvas'); c.width = b; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.anisotropy = 4; return new T.MeshBasicMaterial({ map: t }); }
    const PLAKAT = [['NACHTMARKT', 'jeden Freitag', '#1b1f4b', '#ffb84d'], ['MEER & WIND', 'Fähren ab Pier 4', '#0f5a78', '#e9f6f2'], ['BROT VON HIER', 'frisch ab sechs', '#7a3b1d', '#ffe6bf'], ['STADTLAUF', 'melde dich an', '#c8362b', '#fff3df']];
    if (typeof document !== 'undefined') {
      const plakate = PLAKAT.map(([a, b, f1, f2]) => bild(256, 450, (g) => { g.fillStyle = f1; g.fillRect(0, 0, 256, 450); g.fillStyle = f2; g.globalAlpha = .18; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(40 + i * 34, 320 - (i % 3) * 46, 60 + i * 9, 0, 7); g.fill(); } g.globalAlpha = 1; g.font = '900 34px Arial'; g.textAlign = 'center'; a.split(' ').forEach((w, i) => g.fillText(w, 128, 96 + i * 42)); g.font = '500 20px Arial'; g.fillText(b, 128, 416); }));
      const tafel = new Map(); for (const h of S.halte) {
        const G = new T.Group(), M = h.w(-3.4, 6.62); G.name = 'Haltestelle'; G.position.set(M.x, o.boden(M.x, M.z), M.z); const zx = h.achse === 'x' ? 0 : h.z, zz = h.achse === 'x' ? h.z : 0; G.rotation.y = Math.atan2(-zz, zx);           // lokales +x zeigt vom Bordstein weg
        const vor = Math.sign(Math.cos(G.rotation.y) * (h.achse === 'x' ? 0 : h.dir) + Math.sin(G.rotation.y) * (h.achse === 'x' ? h.dir : 0)) || 1; const K = new T.Group(); K.scale.z = vor; G.add(K); const n = (g, m, s) => { const q = new T.Mesh(g, m); q.castShadow = !!s; q.receiveShadow = true; K.add(q); return q; }; if (vor < 0) { /* gespiegelt: die Flaechen bleiben trotzdem richtig herum */ }
        n(gRahmen, DUNKEL, true); n(gGlas, GLAS); n(gBank, HOLZ, true); const P = new T.Mesh(gTafel, plakate[S.halte.indexOf(h) % 4]); P.position.set(.02, 1.36, -1.0 * vor); P.rotation.y = Math.PI / 2; G.add(P); const P2 = new T.Mesh(gTafel, plakate[(S.halte.indexOf(h) + 1) % 4]); P2.position.set(-.02, 1.36, -1.0 * vor); P2.rotation.y = -Math.PI / 2; G.add(P2);
        let mt = tafel.get(h.name + h.nr); if (!mt) tafel.set(h.name + h.nr, mt = bild(208, 264, (g) => { g.fillStyle = '#f4f6f7'; g.fillRect(0, 0, 208, 264); g.fillStyle = '#1561a8'; g.fillRect(0, 0, 208, 150); g.fillStyle = '#fff'; g.font = '900 84px Arial'; g.textAlign = 'center'; g.fillText(h.nr, 104, 106); g.fillStyle = '#17202a'; g.font = '700 25px Arial'; g.fillText(h.name, 104, 192, 196); g.font = '400 19px Arial'; g.fillText('Bus alle 8 Min', 104, 230); }));
        for (const r of [0, Math.PI]) { const q = new T.Mesh(gSchild, mt); q.position.set(.10, 2.52, (2.75) * vor + (r ? -.035 : .035)); q.rotation.y = r; G.add(q); } o.szene.add(G); h.g = G;
        /* Wand und Bank halten auf, das Dach nicht */
        const a = h.w(-5, 6.58), b = h.w(-1.85, 6.98); if (o.kollider) o.kollider({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), h: 2.4, y0: 0, klein: true, haltestelle: true });
      }
    }

    /* ================= Der Bus ================= */
    const taugt = (c) => c.typ && c.typ.art === 'bus' && !c.aus && !c.held && !c.leer && !c.kaputt && !c.flucht && !c.notfall && !c.jagdZiel && !c.eventId && !c.bogen && !c.um && !c.taxiHalt && !c.fest && c.mesh && c.mesh.visible;
    function kommt(p) { let b = null, bd = 110; for (const c of o.cars) { if (!taugt(c) || c.axis !== p.achse || c.dir !== p.dir || Math.abs(c.lane - p.lane) > .4) continue; const d = (p.s - c.s) * c.dir; if (d < 20 + (c.tempoJetzt || 0) * 1.6 || d > bd) continue; let dazw = false; for (const l of o.linien(p.achse)) if ((l - c.s) * c.dir > -2 && (p.s - l) * c.dir > 0 && c.will) dazw = true; if (dazw) continue; bd = d; b = c; } return b; }
    function halt(c, p) { const t = WG.tuer(T, c.mesh, 'bus', -1); if (!t || t.weg || t.s !== -1) return false; o.vergiss(c.mesh); const vor = t.griff[2] + .12; c.taxiHalt = { s: p.s - c.dir * vor, vor }; return true; }
    const steht = (c) => (c.tempoJetzt || 0) < .12 && Math.abs((c.taxiHalt.s - c.s) * c.dir) < .7, am = (m, seit, vor) => { const r = m.rotation.y, s = Math.sin(r), c = Math.cos(r); return { x: m.position.x - c * seit + s * vor, z: m.position.z + s * seit + c * vor }; };

    /* ================= Fahrgaeste ================= */
    const G = (c, x, z, v) => { c.wG = c.wG || {}; c.wG.dirX = x; c.wG.dirZ = z; c.wG.speed = v; return true; }, dreh = (c, z, dt, k) => { c.facing += Math.atan2(Math.sin(z - c.facing), Math.cos(z - c.facing)) * (1 - Math.exp(-dt * (k || 8))); };
    const geh = (c, q, v, h) => { const dx = q.x - c.pos.x, dz = q.z - c.pos.z, d = Math.hypot(dx, dz); if (d < (h || .25)) { G(c, 0, 0, 0); return true; } G(c, dx / d, dz / d, Math.min(v, .5 + d * 2.4)); return false; };
    const PLATZ = [[-.4, 7.62], [-1.5, 7.72], [-2.7, 7.52], [-3.9, 7.70], [.6, 7.85]];
    const platzVon = (h, i) => h.w(PLATZ[i][0], PLATZ[i][1]);
    function dazu(A) {                                              // noch jemand stellt sich an
      const i = PLATZ.findIndex((_, k) => !A.wartet.some((w) => w.i === k)); if (i < 0) return false; const z = platzVon(A.h, i); if (!o.platz(z.x, z.z, .26)) return false; let b = null, bd = 30; for (const c of o.leute) { if (!L.frei(c) || c.begleiter || c.hund || c.jogger || c.bahnsteig !== undefined || c.fanWar && zf() < .5) continue; const d = Math.hypot(c.pos.x - z.x, c.pos.z - z.z); if (d < bd && Math.abs(c.pos.y - o.boden(z.x, z.z)) < .6 && o.wegFrei(c.pos.x, c.pos.z, z.x, z.z, true) && !o.ueberFahrbahn(c.pos.x, c.pos.z, z.x, z.z)) { bd = d; b = c; } }
      if (!b) return false; const w = L.beginne(b, 'bus', { h: A.h, i, z, tutT: 2 + zf() * 6 }); A.wartet.push({ c: b, w, i }); return true;
    }
    /* Kommt der Held erst um die Ecke, warten dort schon Leute */
    function schonDa(A) {
      const i = PLATZ.findIndex((_, k) => !A.wartet.some((w) => w.i === k)); if (i < 0) return; const z = platzVon(A.h, i), P = o.held(); if (!o.platz(z.x, z.z, .26)) return; let b = null, bd = 70; for (const c of o.leute) { if (!L.frei(c) || c.begleiter || c.hund || c.jogger || c.bahnsteig !== undefined) continue; const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); if (d > bd && !o.sichtbar(c.pos.x, c.pos.z, 230)) { bd = d; b = c; } } if (!b) return;
      o.setze(b, z.x, z.z); b.facing = A.h.ruf; const w = L.beginne(b, 'bus', { h: A.h, i, z, tutT: 1 + zf() * 5, phase: 1, pT: 0 }); A.wartet.push({ c: b, w, i });
    }
    function schluss(A, abbruch) { const c = A.bus; if (c) { c.taxiHalt = null; WG.oeffnen(c.mesh, false, 6); S.nachher = { c, t: 2 }; } if (abbruch) S.zaehler.abbruch++; for (const q of A.wartet.concat(A.raus || [])) { if (q.c.vorhaben !== q.w) continue; if (q.c.ausser) { q.c.ausser = false; q.c.visual.root.visible = true; const p = platzVon(A.h, 1); o.setze(q.c, p.x, p.z); } if (!q.drin) { L.ende(q.c, 40); } } A.h.cd = 40 + zf() * 40; S.an = null; }
    S.fuehrt = function (c, w, dt, zeig, weiter) {
      if (w.art === 'bus') {
        if (w.phase === 0) { if (w.t > 26) { L.ende(c, 20); return false; } if (geh(c, w.z, c.speed || 1.4, .30)) weiter(1); return true; }
        if (w.phase === 1) { G(c, 0, 0, 0); if (Math.hypot(w.z.x - c.pos.x, w.z.z - c.pos.z) > .8) { geh(c, w.z, 1.2, .3); return true; } dreh(c, w.h.ruf + (w.i % 2 ? .5 : -.35) * w.h.dir + .3 * Math.sin(w.t * .35 + w.i), dt, 3); if ((w.tutT -= dt) <= 0) { w.tut = w.tut ? null : ['uhr', 'telefon', null, 'foto'][Math.floor(zf() * 4)]; w.tutT = w.tut === 'uhr' ? 2.2 : 4 + zf() * 8; } if (w.tut === 'uhr') zeig('uhr'); else if (w.tut === 'telefon') { zeig('telefon'); w.handy = true; } else w.handy = false; return true; }
        w.handy = false; const A = S.an, m = A && A.bus && A.bus.mesh; if (!m) { L.ende(c, 20); return false; } const D = am(m, 1.86, A.bus.taxiHalt ? A.bus.taxiHalt.vor : 3.5);
        if (w.phase === 2) { if (geh(c, D, 1.6, .20) || w.pT > 5) { if (w.pT > 5 && Math.hypot(D.x - c.pos.x, D.z - c.pos.z) > 1.1) { L.ende(c, 20); return false; } weiter(3); w.von = { x: c.pos.x, z: c.pos.z }; } return true; }
        if (w.phase === 3) { const u = gl(0, .95, w.pT), I = am(m, .55, A.bus.taxiHalt ? A.bus.taxiHalt.vor : 3.5); G(c, 0, 0, 0); dreh(c, m.rotation.y + Math.PI / 2, dt, 12); c.pos.x = w.von.x + (I.x - w.von.x) * u; c.pos.z = w.von.z + (I.z - w.von.z) * u; c.hebt = .42 * gl(.25, .75, w.pT); c.pos.y = o.boden(c.pos.x, c.pos.z) + c.hebt; zeig('steigt'); if (w.pT > .92) { c.ausser = true; c.visual.root.visible = false; S.zaehler.ein++; const q = A.wartet.find((x) => x.c === c); if (q) q.drin = true; w.pT = 0; weiter(4); const p = platzVon(A.h, 1); c.pos.x = p.x; c.pos.z = p.z; c.pos.y = o.boden(p.x, p.z); } return true; }
        if (w.pT > 16 && o.woanders(c)) { c.ausser = false; c.visual.root.visible = true; L.ende(c, 40); return false; } return true;
      }
      if (w.art === 'busaus') {
        const A = S.an, m = w.bus.mesh, t = w.pT, H = platzVon(w.h, 2 + w.k % 2); G(c, 0, 0, 0); if (w.phase === 0) { if (!A || A.bus !== w.bus) { c.ausser = false; c.visual.root.visible = true; L.ende(c, 20); return false; } return true; }
        if (w.phase === 1) { const u = gl(0, .9, t), a = am(m, .6, w.bus.taxiHalt ? w.bus.taxiHalt.vor : 3.5), b = am(m, 1.95, w.bus.taxiHalt ? w.bus.taxiHalt.vor : 3.5); if (c.ausser) { c.ausser = false; c.visual.root.visible = true; c.facing = m.rotation.y - Math.PI / 2; w.g = 1; } c.pos.x = a.x + (b.x - a.x) * u; c.pos.z = a.z + (b.z - a.z) * u; c.pos.y = o.boden(c.pos.x, c.pos.z) + .42 * (1 - gl(.2, .7, t)); if (t < .8) zeig('steigt'); if (t > .95) { S.zaehler.aus++; weiter(2); } return true; }
        if (geh(c, { x: H.x + (H.x - m.position.x) * .15, z: H.z + (H.z - m.position.z) * .15 }, 1.5, .4) || t > 3.2) { L.ende(c, 30); if (L.weiter) L.weiter(c); return false; } return true;
      }
      return undefined;
    };
    L.HALT.steigt = { b: 0, fest: true, h: [.06, 0, .90, .16, 0, 0], s: [.10, 0, 0], k: [0, 0], kopf: [.04, 0], hl: [.12, .26, .92], hr: [.38, -.24, 1.22], fl: [.24, .10, .30, 0], fr: [-.14, -.10, .12, .35], hand: { r: ['halten', [1, .1, .05], [0, .5, -1]], l: ['locker'] } };

    /* ================= Ablauf ================= */
    S.takt = function (dt) {
      if (S.nachher && (S.nachher.t -= dt) <= 0) { o.vergiss(S.nachher.c.mesh); S.nachher = null; } for (const h of S.halte) if (h.cd > 0) h.cd -= dt; const P = o.held(), A = S.an;
      if (!A) {
        if ((cd -= dt) > 0) return; cd = 1.5; if (o.pause() || P.y < -3 || P.y > 60) return; let b = null, bd = 78; for (const h of S.halte) { if (h.cd > 0) continue; const m = h.w(0, 7), d = Math.hypot(m.x - P.x, m.z - P.z); if (d < bd) { bd = d; b = h; } } if (!b) return; S.an = { h: b, t: 0, wartet: [], raus: [], z: 'sammelt', soll: 2 + Math.floor(zf() * 3), dazuT: 0, busT: 6 + zf() * 12 }; const m = b.w(0, 7); if (!o.sichtbar(m.x, m.z, 200)) for (let k = S.an.soll; k > 0; k--) schonDa(S.an); return;
      }
      A.t += dt; A.wartet = A.wartet.filter((q) => q.drin || q.c.vorhaben === q.w && q.c.state === 'walk'); const m = A.h.w(0, 7), weit = Math.hypot(m.x - P.x, m.z - P.z); if (weit > 135 || o.pause() && A.z === 'sammelt') return schluss(A, true); const c = A.bus; if (c && (c.aus || c.held || c.flucht || c.kaputt || !c.taxiHalt)) { A.bus = null; return schluss(A, true); }
      if (A.z === 'sammelt') { if ((A.dazuT -= dt) <= 0) { A.dazuT = 2.4 + zf() * 3; if (A.wartet.length < A.soll) dazu(A); } if (A.t > A.busT && A.wartet.some((q) => q.w.phase === 1)) { A.sT = (A.sT || 0) - dt; if (A.sT <= 0) { A.sT = .4; const b = kommt(A.h) || A.t > A.busT + 6 && !A.geholt && (A.geholt = o.bringe(taugt, A.h)); if (b && b.mesh && halt(b, A.h)) { A.bus = b; A.z = 'faehrt'; A.t = 0; } } } if (A.t > 95) schluss(A, true); return; }
      if (A.z === 'faehrt') { if (steht(c)) { A.z = 'offen'; A.t = 0; S.zaehler.haelt++; WG.oeffnen(c.mesh, true, 2.6); zisch(c); const n = Math.floor(zf() * 3.4); for (let k = 0; k < n; k++) { let b = null, bd = 100; for (const q of o.leute) { if (!L.frei(q) || q.begleiter || q.hund || q.bahnsteig !== undefined) continue; const d = Math.hypot(q.pos.x - P.x, q.pos.z - P.z); if (d > bd && !o.sichtbar(q.pos.x, q.pos.z, 230)) { bd = d; b = q; } } if (!b) break; const I = platzVon(A.h, 1); o.setze(b, I.x, I.z); b.ausser = true; b.visual.root.visible = false; const w = L.beginne(b, 'busaus', { h: A.h, bus: c, auto: c, k }); A.raus.push({ c: b, w }); } } else if (A.t > 60) schluss(A, true); return; }
      if (A.z === 'offen') {
        /* Erst aussteigen lassen, dann einer nach dem anderen hinein */
        const raus = A.raus.filter((q) => q.c.vorhaben === q.w && q.w.phase < 2), einer = A.wartet.some((q) => !q.drin && q.w.phase >= 2 && q.w.phase < 4); if (A.t > .9 && raus.length) { const q = raus.find((x) => x.w.phase === 1) || raus[0]; if (q.w.phase === 0) { q.w.phase = 1; q.w.pT = 0; } } else if (A.t > 1.1 && !einer) { const q = A.wartet.filter((x) => !x.drin && x.w.phase === 1).sort((a, b) => a.i - b.i)[0]; if (q) { q.w.phase = 2; q.w.pT = 0; q.w.auto = c; } else { A.z = 'zu'; A.t = 0; } } if (A.t > 24) { A.z = 'zu'; A.t = 0; } return;
      }
      if (A.z === 'zu') { if (!A.zu && A.t > .5) { A.zu = true; WG.oeffnen(c.mesh, false, 2.6); zisch(c); } if (A.t > 1.7) { schluss(A); } }
    };
    function zisch(c) { const m = c.mesh.position, l = o.lage(m.x, m.z, 46); if (l.v > .02 && o.SFX.ton) o.SFX.ton('luftbremse', { v: .42 * l.v, pan: l.pan, aussen: true, rate: 1.25 }); }
    S.stand = () => ({ orte: S.halte.length, an: S.an && [S.an.z, S.an.wartet.length, +S.an.t.toFixed(1)], zaehler: S.zaehler });
    return S;
  };
})();
