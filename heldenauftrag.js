/* ===================== Eigene Auftraege je Held =====================
   Jeder Held bekommt Aufgaben, die nur er kann:
     SALTO   Ballonalarm (Katze im Ballonkorb einfangen), Schwebende Last (Fassadenteil mit vier Netzen sichern)
     KOBALT  Abfangkurs (gestohlene Drohnen in der Luft stellen), Heisse Fracht (abstuerzende Kapsel fangen)
     ORKAN   Stromausfall (Umspannkaesten mit Blitzen wecken), Regenmacher (Dachbraende loeschen)
     SEHNE   Lautlos (Lager ohne Alarm ausschalten), Der lange Schuss (Zuender von den Fassaden schiessen)
   Belegt den vorhandenen Auftragsplatz (MISSION.art = 'eigen').
   window.CITY_HELDENAUFTRAG(THREE, o) -> { fuer, start, schritt, ziel, kandidat, ende, jetzt, ziele, titel } */
(function () {
  'use strict';
  window.CITY_HELDENAUFTRAG = function (T, o) {
    const P = o.player, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, gl = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, H = Math.hypot, zf = o.zufall, zw = (a, b) => a + (b - a) * zf(), roh = (m) => { m.defines = Object.assign(m.defines || {}, { GLANZ_ROH: '' }); return m; };
    let A = null; const S = { ziele: [], zaehler: { start: 0, gut: 0, schlecht: 0 } }, sag = (t, d) => o.sag(A.held, t, d);
    const abst = (q) => H(P.pos.x - q.x, P.pos.y - q.y, P.pos.z - q.z), flach = (q) => H(P.pos.x - q.x, P.pos.z - q.z);

    /* ---- Bauteile ---- */
    const farbe = (f, extra) => o.optik(() => roh(new T.MeshLambertMaterial(Object.assign({ color: f }, extra)))), licht = (f) => o.optik(() => new T.MeshBasicMaterial({ color: f, toneMapped: false }));
    function teil(g, geo, m, x, y, z, rx, ry, rz) { const q = new T.Mesh(geo, m); q.position.set(x || 0, y || 0, z || 0); q.rotation.set(rx || 0, ry || 0, rz || 0); q.castShadow = true; g.add(q); return q; }
    const kiste = (g, m, b, h, t, x, y, z, ry) => teil(g, new T.BoxGeometry(b, h, t), m, x, y, z, 0, ry), rohr = (g, m, r, l, x, y, z, rx, rz) => teil(g, new T.CylinderGeometry(r, r, l, 14), m, x, y, z, rx, 0, rz);
    const gruppe = (name) => { const g = new T.Group(); g.name = 'Heldenauftrag · ' + name; o.szene.add(g); A.g.push(g); return g; };
    function weg(g) { o.szene.remove(g); g.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
    /* Leuchtender Ring als Marke */
    const marke = (f, r) => { const g = gruppe('Marke'), m = o.optik(() => new T.MeshBasicMaterial({ color: f, transparent: true, opacity: .85, side: T.DoubleSide, depthWrite: false, toneMapped: false })); const a = new T.Mesh(new T.RingGeometry(r * .80, r, 40), m), b = new T.Mesh(new T.RingGeometry(r * .30, r * .38, 30), m); a.renderOrder = b.renderOrder = 8; g.add(a, b); return g; };
    const seil = () => { const m = o.seil(); A.seile.push(m); return m; };

    /* ---- Strassen: Mitte eines Strassenstuecks in der Naehe ---- */
    function strasse(von, bis, laenge) {
      let best = null, bw = 1e9; for (let n = 0; n < 160; n++) { const a = zf() < .5 ? 'x' : 'z', l = o.linien(a), q = l[Math.floor(zf() * l.length)], s = (a === 'x' ? P.pos.x : P.pos.z) + zw(-bis, bis), x = a === 'x' ? s : q, z = a === 'x' ? q : s, d = H(x - P.pos.x, z - P.pos.z); if (d < von || d > bis || !o.fahrbahn(x, z) || o.kreuzNah(x, z) < 12) continue; if (laenge) { let k = true; for (const u of [-laenge, -laenge / 2, laenge / 2, laenge]) if (!o.fahrbahn(a === 'x' ? x + u : x, a === 'x' ? z : z + u)) k = false; if (!k) continue; } if (d < bw) { bw = d; best = { a, x, z, l: q }; } }
      return best;
    }
    const laengs = (O, s, q) => O.a === 'x' ? V(O.x + s, 0, O.z + (q || 0)) : V(O.x + (q || 0), 0, O.z + s);
    /* Hauswand quer zur Strasse: trifft nach links oder rechts */
    function wand(O, s, seite, y) { const a = laengs(O, s, 0).setY(y), b = laengs(O, s, seite * 26).setY(y), f = o.trifft(a, b); if (!(f < 1)) return null; const p = a.clone().lerp(b, f), n = a.clone().sub(b).normalize(); return { p: p.addScaledVector(n, .06), n, d: f * 26 }; }

    const D = {};
    /* ================= SALTO: Ballonalarm ================= */
    D.ballon = {
      held: 'haupt', titel: 'Ballonalarm', kurz: 'Ein Ballonkorb hat sich losgerissen, mit einer Katze drin. Schwing dich hinterher.', zeit: 130, punkte: 260,
      baue() {
        const O = strasse(25, 130, 60) || strasse(20, 260, 0); if (!O) return false; A.O = O; const rand = laengs(O, 0, 7.4), c = o.zivi(rand.x, rand.z); if (!c) return false; A.civ = c; const p = o.gehweg(rand.x, rand.z) || rand; o.stelle(c, p.x, p.z); A.kind = V(p.x, o.boden(p.x, p.z, 2), p.z); c.ruhePose = 'zeigen'; c.poseT = 200;
        const g = A.korb = gruppe('Ballonkorb'), F = [0xe2443f, 0x3f8fe2, 0xf2b530, 0x57b45c, 0xe07ac0, 0xf07c2c, 0x8a5fd0]; A.ballons = F.map((f, i) => { const m = o.optik(() => new T.MeshPhongMaterial({ color: f, shininess: 90, specular: 0x777777 })), b = teil(g, new T.SphereGeometry(.46, 20, 16), m, Math.cos(i * .9) * (i ? .62 : 0), 2.9 + (i % 3) * .42, Math.sin(i * .9) * (i ? .62 : 0)); b.scale.y = 1.18; const fad = new T.Mesh(new T.CylinderGeometry(.006, .006, 1, 4), farbe(0xe8e6de)); fad.position.set(b.position.x / 2, (b.position.y + .4) / 2, b.position.z / 2); fad.scale.y = b.position.y - .9; fad.lookAt(b.position.x, 99, b.position.z); fad.rotation.set(Math.atan2(b.position.z, b.position.y), 0, -Math.atan2(b.position.x, b.position.y)); g.add(fad); return b; });
        const w = farbe(0xa87843), w2 = farbe(0x7d5528); teil(g, new T.CylinderGeometry(.46, .36, .44, 20, 1, true), Object.assign(w.clone(), { side: T.DoubleSide, defines: { GLANZ_ROH: '' } }), 0, .22, 0); teil(g, new T.CylinderGeometry(.35, .35, .04, 18), w2, 0, .03, 0); teil(g, new T.TorusGeometry(.46, .035, 8, 26), w2, 0, .44, 0, Math.PI / 2); teil(g, new T.TorusGeometry(.42, .02, 6, 26), w2, 0, .24, 0, Math.PI / 2); const k = o.ding('katze'); if (k) { k.position.set(0, .24, 0); k.rotation.y = .5; k.scale.multiplyScalar(1.25); g.add(k); A.katze = k; }
        A.pos = V(p.x, 5, p.z); A.v = V(); A.s = 0; A.dir = zf() < .5 ? 1 : -1; A.phase = 'jagd'; A.hoch = 20 + zf() * 8; sag('Eine Katze. In einem Ballonkorb. Klar, warum auch nicht.'); A.text = '🎈 Fang den Ballonkorb'; return true;
      },
      schritt(dt) {
        A.t += dt; const g = A.korb, O = A.O;
        if (A.phase === 'jagd') {
          /* treibt die Strasse entlang, steigt langsam, an der naechsten Kreuzung mal nach links, mal nach rechts */
          A.s += dt; const ziel = 6.2 + 1.6 * Math.sin(A.s * .6), h = Math.min(A.hoch + A.s * .10, 4 + A.s * 3.2); if (O.a === 'x') { A.v.x += (A.dir * ziel - A.v.x) * dt * .8; A.v.z += ((O.l - A.pos.z) * .5 + Math.sin(A.s * .9) * 1.2 - A.v.z) * dt; } else { A.v.z += (A.dir * ziel - A.v.z) * dt * .8; A.v.x += ((O.l - A.pos.x) * .5 + Math.sin(A.s * .9) * 1.2 - A.v.x) * dt; }
          A.pos.x += A.v.x * dt; A.pos.z += A.v.z * dt; A.pos.y += (h - A.pos.y) * dt * .5; const vor = laengs(O, 0, 0); vor[O.a] = A.pos[O.a] + A.dir * 14; if (!o.fahrbahn(vor.x, vor.z) && A.s > 4) { A.dir = -A.dir; }
          if (!A.ruf && abst(A.pos) < 30) { A.ruf = true; sag('Halt durch, Mimi, ich komme!'); }
        } else if (A.phase === 'hat') {
          const h = o.hand(V(), 'L'), z = V(h.x, h.y + .25, h.z), f = Math.exp(-dt * 14); A.pos.lerpVectors(z, A.pos, f); if (!P.onGround && P.vel.y < -4.5 && !P.zip && P.state !== 'swing') P.vel.y = Math.max(P.vel.y, -4.5); /* die Ballons tragen mit */
          if (flach(A.kind) < 4.2 && P.onGround && Math.abs(P.pos.y - A.kind.y) < 2) { sag('Einmal Katze, einmal Ballon, beides ganz geblieben.'); A.civ.ruhePose = 'jubel'; A.civ.poseT = 4; o.ruft(A.civ, 'Du bist ein Schatz! Komm, Mimi.'); return 'gut'; }
          A.text = '🎈 Bring die Katze zurück · ' + Math.round(flach(A.kind)) + ' m';
        }
        g.position.copy(A.pos); g.rotation.set(klemm(A.v.z * .03, -.2, .2) + Math.sin(A.t * 1.6) * .04, A.t * .25, klemm(-A.v.x * .03, -.2, .2)); return null;
      },
      kandidat() { return A.phase === 'jagd' && H(P.pos.x - A.pos.x, P.pos.z - A.pos.z) < 5.5 && Math.abs(P.pos.y + 1 - A.pos.y) < 6 ? { text: 'Korb greifen', tun() { A.phase = 'hat'; A.v.set(0, 0, 0); o.netz(A.pos.clone().setY(A.pos.y + .3)); o.punkte(50, A.pos); sag('Hab dich! Nicht kratzen. Bitte nicht kratzen.'); return true; } } : null; },
      ziel: () => A.phase === 'jagd' ? A.pos : A.kind, verloren: 'Oh nein. Nein, nein, nein!',
    };

    /* ================= SALTO: Schwebende Last ================= */
    D.last = {
      held: 'haupt', titel: 'Schwebende Last', kurz: 'Ein Fassadenteil hängt nur noch an einem Seil über der Straße. Mach es mit vier Netzen fest.', zeit: 95, punkte: 300,
      baue() {
        let O = null, W = null, w0 = null; for (let n = 0; n < 220 && !W; n++) { O = strasse(20, n < 90 ? 170 : 330, 8); if (!O) return false; const h = 13 + zf() * 7; w0 = null; for (const q of [-1, 1]) { const w = wand(O, 0, q, h); if (!w || w.d < 6 || w.d > 22) continue; const y = o.dach(w.p.x - w.n.x * 2.6, w.p.z - w.n.z * 2.6, 200); let eben = y > h + 4 && y < h + 26; for (const [a, b] of [[1.6, 0], [4.4, 0], [2.6, 1.4], [2.6, -1.4]]) if (Math.abs(o.dach(w.p.x - w.n.x * a + w.n.z * b, w.p.z - w.n.z * a - w.n.x * b, 200) - y) > .5) eben = false; if (eben) { w.y = y; w0 = w; break; } } if (!w0) continue; const l = [[-5, -1], [5, -1], [-5, 1], [5, 1]].map(([s, q]) => wand(O, s, q, h + (zf() - .5) * 4)); if (l.every((w) => w && w.d > 6 && w.d < 22)) { W = l; A.h = h; } } if (!W) return false; A.O = O; A.mitte = laengs(O, 0, 0).setY(A.h); A.winkel = O.a === 'x' ? 0 : Math.PI / 2;
        /* Kran auf dem Dach: Mast, Ausleger, Seil */
        const dy = w0.y, k = gruppe('Dachkran'), gelb = farbe(0xe2a51e), st = farbe(0x3a3f46), fuss = V(w0.p.x - w0.n.x * 2.6, dy, w0.p.z - w0.n.z * 2.6); A.kran = k; k.position.copy(fuss); k.rotation.y = Math.atan2(w0.n.x, w0.n.z); kiste(k, st, 2.2, .5, 2.2, 0, .25, 0); for (const [x, z] of [[-.45, -.45], [.45, -.45], [-.45, .45], [.45, .45]]) kiste(k, gelb, .12, 6, .12, x, 3.4, z); for (let i = 0; i < 6; i++) { kiste(k, gelb, 1.02, .08, .08, 0, .9 + i, .45); kiste(k, gelb, .08, .08, 1.02, .45, .9 + i, 0); kiste(k, gelb, 1.02, .08, .08, 0, .9 + i, -.45); } kiste(k, st, 1.4, 1.3, 1.4, 0, 6.9, -.2); const L = H(A.mitte.x - fuss.x, A.mitte.z - fuss.z); for (const x of [-.35, .35]) for (const y of [7.0, 7.8]) kiste(k, gelb, .10, .10, L + 1.2, x, y, L / 2); for (let i = 0; i < L; i += 1.1) { kiste(k, gelb, .72, .06, .06, 0, 7.0, i); kiste(k, gelb, .06, .82, .06, .35, 7.4, i); kiste(k, gelb, .06, .82, .06, -.35, 7.4, i); } kiste(k, st, 1.6, 1.0, 1.2, 0, 7.2, -2.2); A.spitze = V(A.mitte.x, dy + 7, A.mitte.z);
        /* Die Last: Rahmen aus Stahl mit Glasfeldern */
        const g = A.last = gruppe('Last'), rahmen = farbe(0x8e979f), glas = o.optik(() => new T.MeshPhongMaterial({ color: 0x5d8299, shininess: 120, transparent: true, opacity: .72 })); for (const x of [-3.1, -1.03, 1.03, 3.1]) kiste(g, rahmen, .16, 2.7, .22, x, 0, 0); for (const y of [-1.35, 0, 1.35]) kiste(g, rahmen, 6.36, .16, .22, 0, y, 0); for (let i = 0; i < 6; i++) kiste(g, glas, 1.9, 1.2, .05, -2.06 + (i % 3) * 2.06, i < 3 ? -.68 : .68, 0); for (const x of [-2.2, 2.2]) { const s = rohr(g, st, .025, 2.6, x / 2, 2.35, 0, 0, Math.atan2(x, 2)); s.rotation.z = Math.atan2(x, 2.0); }
        A.ecken = [V(-3.1, 1.2, 0), V(3.1, 1.2, 0), V(-3.1, -1.2, 0), V(3.1, -1.2, 0)]; A.haken = W.map((w, i) => { const m = marke(0xff4a3a, 1.05); m.position.copy(w.p); m.lookAt(w.p.clone().add(w.n)); return { p: w.p, n: w.n, m, fest: false, seil: null, i }; }); A.seil = gruppe('Kranseil'); A.seilM = teil(A.seil, new T.CylinderGeometry(.045, .045, 1, 6), st); A.pend = 1; A.fall = 0; A.vy = 0; A.vorn = 0; A.phase = 'hin'; A.text = '🏗️ Zur schwebenden Last'; return true;
      },
      schritt(dt) {
        A.t += dt; const n = A.haken.filter((h) => h.fest).length, wackel = [1, .7, .45, .25, .05][n]; if (A.phase === 'hin') { if (flach(A.mitte) < 34) { A.phase = 'bau'; sag('Das hängt da oben aber ziemlich schief.'); } else A.text = '🏗️ Zur schwebenden Last · ' + Math.round(flach(A.mitte)) + ' m'; }
        A.pend += (wackel - A.pend) * dt * 1.5; if (A.fall > 0) { A.vy += (-A.dy * 60 - A.vy * 3.2) * dt; A.dy += A.vy * dt; } else A.dy = 0; const q = A.last, w = A.t * 1.15; q.position.set(A.mitte.x + Math.sin(w) * .9 * A.pend, A.mitte.y + (A.dy || 0) - .5, A.mitte.z + Math.sin(w * .83 + 1) * .7 * A.pend); q.rotation.set(Math.sin(w * .9) * .07 * A.pend, A.winkel + Math.sin(w * .5) * .16 * A.pend, .16 * A.pend + Math.sin(w * 1.1) * .06 * A.pend); q.updateMatrixWorld(true);
        const oben = A.spitze, unten = q.localToWorld(V(0, 3.4, 0)); A.seil.visible = A.fall <= 0; if (A.seil.visible) { A.seilM.position.copy(oben).lerp(unten, .5); A.seilM.scale.y = oben.distanceTo(unten); A.seilM.quaternion.setFromUnitVectors(V(0, 1, 0), unten.clone().sub(oben).normalize()); }
        for (const h of A.haken) { if (h.fest) { h.m.visible = false; o.lege(h.seil, q.localToWorld(A.ecken[h.i].clone()), h.p, .10, 1.5); } else { const s = 1 + .10 * Math.sin(A.t * 5); h.m.visible = true; h.m.scale.setScalar(s); } }
        if (A.phase === 'bau') A.text = '🕸️ Netze an die roten Marken (C) · ' + n + '/4';
        if (n === 4 && A.phase === 'bau') { A.phase = 'reisst'; A.warte = 1.1; }
        if (A.phase === 'reisst' && (A.warte -= dt) < 0) { A.phase = 'fertig'; A.fall = 1; A.vy = -4.2; A.warte = 2.6; o.knall(unten, 'seil'); o.ruck(.25); sag('Und fest! Da wackelt nichts mehr.', .5); }
        if (A.phase === 'fertig' && (A.warte -= dt) < 0) { o.jubel(A.mitte); return 'gut'; } return null;
      },
      kandidat() { if (A.phase === 'fertig' || A.phase === 'reisst') return null; let b = null, bd = 4.6; for (const h of A.haken) if (!h.fest) { const d = H(P.pos.x - h.p.x, P.pos.y + 1 - h.p.y, P.pos.z - h.p.z); if (d < bd) { bd = d; b = h; } } return b ? { text: 'Netz spannen', tun() { b.fest = true; b.seil = seil(); const n = A.haken.filter((h) => h.fest).length; o.netz(A.last.localToWorld(A.ecken[b.i].clone())); o.punkte(40, b.p); if (n < 4) sag(['', 'Eins sitzt. Noch drei.', 'Zwei. Halbzeit.', 'Drei. Bloß nicht niesen.'][n]); return true; } } : null; },
      ziel() { if (A.phase === 'hin') return A.mitte; let b = A.mitte, bd = 1e9; for (const h of A.haken) if (!h.fest) { const d = abst(h.p); if (d < bd) { bd = d; b = h.p; } } return b; },
      schluss(gut) { if (gut) { A.bleibt = 14; for (const h of A.haken) h.m.visible = false; } else { o.knall(V(A.mitte.x, .5, A.mitte.z), 'last'); o.staub(V(A.mitte.x, 0, A.mitte.z), 4); o.ruck(.5); } }, verloren: 'Oh nein. Nein, nein, nein!',
    };

    /* ================= KOBALT: Abfangkurs ================= */
    const bolzenPool = [];
    function bolzen(a, b) { let q = bolzenPool.find((k) => k.t <= 0); if (!q) { q = { m: new T.Mesh(new T.CylinderGeometry(.045, .045, 1, 6), o.optik(() => new T.MeshBasicMaterial({ color: 0xff5a44, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }))), t: 0 }; q.m.frustumCulled = false; o.szene.add(q.m); bolzenPool.push(q); } q.t = q.d = Math.min(.35, a.distanceTo(b) / 90); q.a = a; q.b = b; }
    function bolzenBild(dt) { for (const q of bolzenPool) { if (q.t <= 0) { q.m.visible = false; continue; } q.t -= dt; const u = 1 - Math.max(0, q.t) / q.d, l = q.a.distanceTo(q.b), n = Math.min(3.2, l); q.m.visible = true; q.m.position.copy(q.a).lerp(q.b, klemm(u, n / 2 / l, 1 - n / 2 / l)); q.m.scale.set(1, n, 1); q.m.quaternion.setFromUnitVectors(V(0, 1, 0), q.b.clone().sub(q.a).normalize()); } }
    function drohneBauen() {
      const g = gruppe('Drohne'), s = farbe(0x23272d), r = licht(0xff3a2a), m = farbe(0x6b737c); teil(g, new T.SphereGeometry(.42, 16, 12), s).scale.set(1.25, .55, 1.5); kiste(g, m, .5, .14, .8, 0, -.26, 0); teil(g, new T.SphereGeometry(.13, 12, 8), r, 0, .02, .60); const rot = []; for (const [x, z] of [[-.95, -.8], [.95, -.8], [-.95, .8], [.95, .8]]) { const a = kiste(g, m, .07, .07, 1.25, x / 2, .05, z / 2); a.rotation.y = Math.atan2(x, z); teil(g, new T.TorusGeometry(.40, .035, 6, 22), s, x, .12, z, Math.PI / 2); const p = new T.Mesh(new T.CylinderGeometry(.38, .38, .012, 20), o.optik(() => new T.MeshBasicMaterial({ color: 0x9aa4ad, transparent: true, opacity: .26, depthWrite: false }))); p.position.set(x, .13, z); g.add(p); rot.push(p); } g.scale.setScalar(1.25); return g;
    }
    D.abfang = {
      held: 'kobalt', titel: 'Abfangkurs', kurz: 'Vier gestohlene Drohnen fliegen Schmuggelware durch die Stadt. Hol sie vom Himmel.', zeit: 140, punkte: 300,
      baue() {
        A.mitte = V(klemm(P.pos.x, -90, 150), 0, klemm(P.pos.z, -110, 110)); A.dr = []; const L = o.linien('x'), M = o.linien('z'), nah = (l, v) => l.slice().sort((a, b) => Math.abs(a - v) - Math.abs(b - v)); const x = nah(M, A.mitte.x).slice(0, 2).sort((a, b) => a - b), z = nah(L, A.mitte.z).slice(0, 2).sort((a, b) => a - b); A.bahn = [V(x[0], 0, z[0]), V(x[1], 0, z[0]), V(x[1], 0, z[1]), V(x[0], 0, z[1])]; A.lang = 2 * (x[1] - x[0] + z[1] - z[0]); if (!(A.lang > 60)) return false;
        for (let i = 0; i < 4; i++) { const g = drohneBauen(), d = { g, s: i * 13, h: 30 + i * 3, q: (i % 2 ? 1 : -1) * 2.4, leb: 1, t: zf() * 9, cd: 2 + i, v: V(), Z: null }; d.Z = { mesh: g, flucht: true, aus: false, typ: { laenge: 2, art: 'drohne' }, tempoJetzt: 12, drohne: d }; S.ziele.push(d.Z); A.dr.push(d); } A.phase = 'jagd'; sag('Vier Drohnen, alle gestohlen. Und zwar von mir.'); A.text = '🛸 Drohnen abschießen'; return true;
      },
      punkt(s, aus) { const B = A.bahn; s = ((s % A.lang) + A.lang) % A.lang; for (let i = 0; i < 4; i++) { const a = B[i], b = B[(i + 1) % 4], l = a.distanceTo(b); if (s <= l) { const ab = Math.min(s, l - s); aus.lerpVectors(a, b, s / l); aus.ecke = ab; aus.dx = (b.x - a.x) / l; aus.dz = (b.z - a.z) / l; return aus; } s -= l; } return aus.copy(B[0]); },
      schritt(dt) {
        A.t += dt; let n = 0; for (const d of A.dr) {
          if (d.leb > 0) {
            n++; d.t += dt; const nah = d.g.position.distanceTo(P.pos), eile = nah < 22 ? 16 : 11.5; d.tempo = (d.tempo || 11) + (eile - (d.tempo || 11)) * dt; d.s += d.tempo * dt; const p = D.abfang.punkt(d.s, V()), alt = d.g.position.clone(), h = d.h + Math.sin(d.t * .7) * 5 + (nah < 14 ? Math.sin(d.t * 3) * 2.2 : 0), q = d.q + Math.sin(d.t * 1.1) * 1.6; const z = V(p.x + p.dz * q, h, p.z - p.dx * q); if (alt.lengthSq() < 1) alt.copy(z); d.g.position.lerpVectors(alt, z, Math.min(1, dt * 3.5)); d.v.subVectors(d.g.position, alt).divideScalar(Math.max(.001, dt)); const gier = Math.atan2(d.v.x, d.v.z); d.g.rotation.set(.22, d.g.rotation.y + Math.atan2(Math.sin(gier - d.g.rotation.y), Math.cos(gier - d.g.rotation.y)) * Math.min(1, dt * 5), Math.sin(d.t * 2) * .12, 'YXZ');
            if (d.Z.rammT !== d.war) { d.war = d.Z.rammT; if (d.war !== undefined) { d.leb = 0; d.Z.aus = true; d.Z.flucht = false; d.fall = 2.2; d.dreh = zw(-6, 6); o.knall(d.g.position, 'drohne'); o.funken(d.g.position.clone(), 1.6, 0xffb060); o.punkte(60, d.g.position); const r = A.dr.filter((k) => k.leb > 0).length; if (r === 3) sag('Eine weniger.'); else if (r === 1) sag('Die habe ich selbst gebaut. Das tut jetzt weh.'); } }
            if ((d.cd -= dt) <= 0 && nah < 42) { d.cd = 2.6 + zf() * 1.6; if (o.frei(d.g.position, P.pos)) { const m = V(P.pos.x, P.pos.y + 1.1, P.pos.z), daneben = zf() < .45; if (daneben) m.add(V(zw(-2, 2), zw(-1, 2), zw(-2, 2))); bolzen(d.g.position.clone(), m); o.schuss(d.g.position, m, 0xff4030); if (!daneben) o.schaden(4, d.g.position); } }
          } else if (d.fall > 0) { d.fall -= dt; d.v.y -= 14 * dt; d.g.position.addScaledVector(d.v, dt); d.g.rotation.x += d.dreh * dt; d.g.rotation.z += 3 * dt; const b = o.dach(d.g.position.x, d.g.position.z, d.g.position.y + 1); if ((d.rauch = (d.rauch || 0) - dt) < 0) { d.rauch = .07; o.staub(d.g.position, .5, true); } if (d.g.position.y < b + .3 || d.fall <= 0) { d.fall = 0; d.g.visible = false; o.funken(d.g.position.clone(), 1.2, 0xffa050); o.staub(V(d.g.position.x, b, d.g.position.z), 1.4); } } }
        A.text = '🛸 Drohnen abschießen · noch ' + n; if (!n) { if (!A.fertig) { A.fertig = 1.4; sag('Luftraum sauber.', .3); } if ((A.fertig -= dt) < 0) return 'gut'; } return null;
      },
      kandidat: () => null, ziel() { let b = null, bd = 1e9; for (const d of A.dr) if (d.leb > 0) { const q = abst(d.g.position); if (q < bd) { bd = q; b = d.g.position; } } return b; }, verloren: 'Das war nicht der Plan.',
    };

    /* ================= KOBALT: Heisse Fracht ================= */
    D.kapsel = {
      held: 'kobalt', titel: 'Heiße Fracht', kurz: 'Eine Raumkapsel stürzt ohne Fallschirm auf die Stadt. Fang sie ab und setz sie im Zielkreis auf.', zeit: 100, punkte: 340,
      baue() {
        const f = o.freiflaeche(P.pos.x, P.pos.z, 9); if (!f) return false; A.platz = V(f.x, o.boden(f.x, f.z, 3), f.z); const g = A.kapsel = gruppe('Kapsel'), w = farbe(0xd9dcdf), d = farbe(0x2b2f35), h = farbe(0x8a4a22); teil(g, new T.CylinderGeometry(.75, 1.75, 2.3, 26), w, 0, 1.65, 0); teil(g, new T.CylinderGeometry(1.75, 1.55, .45, 26), h, 0, .28, 0); teil(g, new T.SphereGeometry(1.55, 24, 8, 0, 6.2832, Math.PI * .66, Math.PI * .34), d, 0, .82, 0); teil(g, new T.CylinderGeometry(.55, .72, .42, 20), d, 0, 2.98, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; const q = teil(g, new T.CylinderGeometry(.22, .22, .10, 14), o.optik(() => new T.MeshPhongMaterial({ color: 0x20303c, shininess: 140 })), Math.sin(a) * 1.22, 1.95, Math.cos(a) * 1.22); q.lookAt(g.position.x + Math.sin(a) * 9, 5.5, g.position.z + Math.cos(a) * 9); q.rotateX(Math.PI / 2); } const st = licht(0xff7a2a); for (let i = 0; i < 3; i++) kiste(g, licht(0xe0463a), .5, .10, .02, Math.sin(i * 2.09) * 1.3, 1.2, Math.cos(i * 2.09) * 1.3, i * 2.09);
        A.glut = new T.Sprite(o.optik(() => new T.SpriteMaterial({ map: o.schein(), color: 0xff8a3a, transparent: true, opacity: .8, depthWrite: false, blending: T.AdditiveBlending }))); A.glut.scale.set(7, 10, 1); A.glut.position.set(0, -.5, 0); g.add(A.glut);
        A.kreis = marke(0x4fe08a, 6.5); A.kreis.children.forEach((q) => { q.material.opacity = .42; }); A.kreis.rotation.x = -Math.PI / 2; A.kreis.position.copy(A.platz).setY(A.platz.y + .07); const w0 = zf() * 6.28; A.pos = V(A.platz.x + Math.sin(w0) * 46, 285, A.platz.z + Math.cos(w0) * 46); A.v = V(0, -11, 0); A.phase = 'fall'; g.position.copy(A.pos); sag('Die Kapsel ist zu schnell. Ich fange sie ab.'); A.text = '☄️ Zur Kapsel fliegen'; return true;
      },
      schritt(dt) {
        A.t += dt; const g = A.kapsel, unten = o.dach(A.pos.x, A.pos.z, A.pos.y + 1);
        if (A.phase === 'fall') { A.pos.addScaledVector(A.v, dt); A.text = '☄️ Zur Kapsel fliegen · ' + Math.round(abst(A.pos)) + ' m · Höhe ' + Math.round(A.pos.y); if (A.pos.y < unten + 1) return 'schlecht'; g.rotation.set(Math.sin(A.t * 1.7) * .3, A.t * .7, Math.cos(A.t * 1.3) * .3); }
        else if (A.phase === 'hat') {
          /* KOBALT stemmt von unten: Leertaste bremst, Richtungstasten steuern */
          const e = o.eingabe(), brems = o.springt(), y = A.pos.y - A.platz.y, soll = brems ? -3.2 : -15; A.v.y += klemm(soll - A.v.y, -7 * dt, 8.5 * dt); A.v.x += (e.x * 13 - A.v.x) * dt * 1.4; A.v.z += (e.z * 13 - A.v.z) * dt * 1.4; const n = A.pos.clone().addScaledVector(A.v, dt), dach = o.dach(n.x, n.z, A.pos.y + 1); if (dach > n.y - 1.9 && H(n.x - A.platz.x, n.z - A.platz.z) > 7) { if (dach < A.pos.y - 2.2) { /* Dach unter uns */ return A.v.y < -8 ? 'schlecht' : (n.y = dach + 2, A.v.y = 0, A.pos.copy(n), null); } A.v.x *= -.4; A.v.z *= -.4; } else A.pos.copy(n);
          P.pos.set(A.pos.x, A.pos.y - 2.25, A.pos.z); P.vel.set(0, 0, 0); P.facing = H(A.v.x, A.v.z) > .8 ? Math.atan2(A.v.x, A.v.z) : P.facing; g.rotation.x += (-g.rotation.x) * dt * 3; g.rotation.z += (-g.rotation.z) * dt * 3; A.glut.material.opacity = Math.max(0, A.glut.material.opacity - dt * .5); const v = Math.max(0, Math.round(-A.v.y * 3.6)), im = H(A.pos.x - A.platz.x, A.pos.z - A.platz.z);
          A.text = '☄️ Leertaste: Gegenschub · ' + v + ' km/h · ' + Math.round(y) + ' m hoch · ' + (im < 6.5 ? 'über dem Kreis' : Math.round(im) + ' m daneben'); if (!A.lang2 && y < 32) { A.lang2 = true; sag('Langsam. Ganz langsam.'); }
          if (P.pos.y < o.dach(A.pos.x, A.pos.z, A.pos.y) + .1) { const hart = -A.v.y > 7.5; A.phase = 'da'; A.warte = 1.8; A.pos.y = A.platz.y; P.pos.set(A.pos.x + 2.9, A.platz.y, A.pos.z); o.staub(A.platz, 3); o.ruck(hart ? .7 : .25); o.knall(A.pos, hart ? 'last' : 'dumpf'); if (hart || im > 11) return 'schlecht'; sag('Gelandet. Und nicht einmal die Farbe ist ab.', .4); }
        } else if ((A.warte -= dt) < 0) return 'gut';
        g.position.copy(A.pos); if (A.phase !== 'da' && (A.rt = (A.rt || 0) - dt) < 0) { A.rt = .05; o.staub(V(A.pos.x + zw(-.6, .6), A.pos.y + 3, A.pos.z + zw(-.6, .6)), .8, true); } A.kreis.scale.setScalar(1 + .04 * Math.sin(A.t * 4)); return null;
      },
      kandidat() { return A.phase === 'fall' && H(P.pos.x - A.pos.x, P.pos.z - A.pos.z) < 7 && Math.abs(P.pos.y + 1.5 - A.pos.y) < 9 ? { text: 'Kapsel packen', tun() { A.phase = 'hat'; A.v.set(0, A.v.y, 0); o.ruck(.4); o.knall(A.pos, 'dumpf'); sag('Ich habe sie. Voller Gegenschub!'); return true; } } : null; },
      ziel: () => A.phase === 'fall' ? A.pos : A.platz, nach(hv) { if (A.phase !== 'hat' || !hv.greif) return; for (const s of ['left', 'right']) hv.greif(s, V(A.pos.x + Math.cos(P.facing) * (s === 'left' ? .42 : -.42), A.pos.y - .28, A.pos.z - Math.sin(P.facing) * (s === 'left' ? .42 : -.42)), 1); }, schluss(gut) { if (gut) A.bleibt = 20; else { o.funken(A.pos.clone(), 3, 0xffa040); o.staub(A.pos, 4); } }, verloren: 'Das war nicht der Plan.',
    };

    /* ================= ORKAN: Stromausfall ================= */
    D.strom = {
      held: 'orkan', titel: 'Stromausfall', kurz: 'Plünderer haben vier Umspannkästen lahmgelegt. Weck sie mit einem Blitz wieder auf.', zeit: 170, punkte: 300,
      baue() {
        A.k = []; for (let n = 0; n < 260 && A.k.length < 4; n++) { const w = zf() * 6.28, r = 18 + zf() * 95, q = o.gehweg(P.pos.x + Math.sin(w) * r, P.pos.z + Math.cos(w) * r); if (!q || A.k.some((k) => H(k.p.x - q.x, k.p.z - q.z) < 26) || !o.platzFrei(q.x, q.z, 1.3)) continue; A.k.push({ p: V(q.x, o.boden(q.x, q.z, 2), q.z) }); } if (A.k.length < 4) return false;
        A.k.forEach((k, i) => { const g = k.g = gruppe('Umspannkasten'), gr = farbe(0x56655c), d = farbe(0x2a3036), w = farbe(0xd9d6c8); g.position.copy(k.p); g.rotation.y = Math.floor(zf() * 4) * Math.PI / 2; kiste(g, d, 1.75, .16, 1.0, 0, .08, 0); kiste(g, gr, 1.6, 1.55, .85, 0, .94, 0); kiste(g, d, 1.7, .08, .95, 0, 1.75, 0); for (const x of [-.40, .40]) { kiste(g, farbe(0x4b5950), .74, 1.36, .03, x, .92, .44); kiste(g, d, .04, .2, .04, x * .2 + (x > 0 ? .03 : -.03), .95, .47); for (let l = 0; l < 5; l++) kiste(g, d, .5, .02, .02, x, .42 + l * .07, .458); } for (const x of [-.5, 0, .5]) for (let l = 0; l < 4; l++) teil(g, new T.CylinderGeometry(.10 - l * .008, .12 - l * .008, .05, 14), w, x, 1.83 + l * .075, 0); const sch = kiste(g, farbe(0xf0c21c), .26, .26, .01, .40, 1.35, .462); sch.rotation.z = Math.PI / 4; k.lampe = teil(g, new T.SphereGeometry(.10, 14, 10), licht(0xff2a1a), 0, 2.2, 0); k.schein = new T.Sprite(o.optik(() => new T.SpriteMaterial({ map: o.schein(), color: 0xff2a1a, transparent: true, opacity: .7, depthWrite: false, blending: T.AdditiveBlending }))); k.schein.scale.setScalar(1.4); k.schein.position.copy(k.lampe.position); g.add(k.schein);
          k.koll = { x0: k.p.x - .85, x1: k.p.x + .85, z0: k.p.z - .85, z1: k.p.z + .85, h: k.p.y + 1.75, klein: true }; o.kollRein(k.koll); k.Z = { mesh: { position: V(k.p.x, k.p.y + .3, k.p.z), visible: true }, flucht: true, aus: false, typ: { laenge: 1.6, art: 'kasten' } }; S.ziele.push(k.Z); if (i < 3) k.gang = o.gang(k.p.x, k.p.z, 2, i ? ['schlaeger', 'flink'] : ['brecher', 'flink']); });
        A.phase = 'weck'; sag('Dunkelheit? In meiner Stadt?'); return true;
      },
      weck(k) { if (k.an) return; k.an = true; k.Z.aus = true; k.Z.flucht = false; k.lampe.material = licht(0x5dff8a); k.schein.material.color.setHex(0x5dff8a); k.schein.scale.setScalar(2.2); const h = V(k.p.x, k.p.y + 2.2, k.p.z); o.blitz(V(h.x + 3, h.y + 40, h.z - 2), h, .34, .5); o.funken(h, 1.8, 0xbfe0ff); o.knall(h, 'strom'); o.ruck(.2); o.punkte(60, h); const n = A.k.filter((q) => !q.an).length; if (A.letzter) o.blitz(A.letzter, h, .10, .9); A.letzter = h.clone(); if (n === 3) sag('Wach auf, kleine Lampe!', .5); else if (n === 2) sag('Noch zwei Kästen.', .5); else if (!n) sag('So. Jetzt findet jeder nach Hause.', .7); },
      schritt(dt) { A.t += dt; let n = 0; for (const k of A.k) { if (!k.an) { n++; if (k.Z.rammT !== undefined) D.strom.weck(k); k.schein.material.opacity = .25 + .55 * (Math.sin(A.t * 6 + k.p.x) > 0 ? 1 : 0); } else k.schein.material.opacity = .55 + .1 * Math.sin(A.t * 30); } A.text = '⚡ Umspannkästen mit Blitz wecken · ' + (4 - n) + '/4'; if (!n) { A.fertig = (A.fertig === undefined ? 1.8 : A.fertig) - dt; if (A.fertig < 0) return 'gut'; } return null; },
      kandidat() { for (const k of A.k) if (!k.an && H(P.pos.x - k.p.x, P.pos.z - k.p.z) < 3.4 && Math.abs(P.pos.y - k.p.y) < 2.4) return { text: 'Blitz in den Kasten', tun() { P.facing = Math.atan2(k.p.x - P.pos.x, k.p.z - P.pos.z); o.schlag(); o.spaeter(.28, () => D.strom.weck(k)); return true; } }; return null; },
      ziel() { let b = null, bd = 1e9; for (const k of A.k) if (!k.an) { const d = abst(k.p); if (d < bd) { bd = d; b = k.p; } } return b || A.k[3].p; }, schluss() { A.bleibt = 25; }, verloren: 'Ich war zu langsam. Das vergesse ich nicht.',
    };

    /* ================= ORKAN: Regenmacher ================= */
    D.regen = {
      held: 'orkan', titel: 'Regenmacher', kurz: 'Auf drei Dächern brennt es, der Wind trägt die Funken weiter. Bring den Regen.', zeit: 120, punkte: 320,
      baue() {
        A.d = []; for (let n = 0; n < 500 && A.d.length < 3; n++) { const w = zf() * 6.28, r = 25 + zf() * 130, x = P.pos.x + Math.sin(w) * r, z = P.pos.z + Math.cos(w) * r, y = o.dach(x, z, 200); if (y < 14 || y > 90 || A.d.some((q) => H(q.p.x - x, q.p.z - z) < 32)) continue; let eben = true; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (Math.abs(o.dach(x + a, z + b, 200) - y) > .3) eben = false; if (!eben) continue; A.d.push({ p: V(x, y, z), aus: false, t: 0 }); } if (A.d.length < 3) return false;
        for (const q of A.d) { q.F = o.feuer(q.p, 1.0); const g = q.g = gruppe('Dachbrand'), h = farbe(0x5b4630), k = farbe(0x17130f); for (let i = 0; i < 5; i++) kiste(g, i % 2 ? h : k, .9 + (i % 3) * .3, .16, .5, Math.sin(i * 2.4) * .5, .10 + i * .05, Math.cos(i * 2.4) * .5, i * 1.1); kiste(g, k, 1.2, .5, .9, .3, .25, -.2, .4); g.position.copy(q.p); } A.phase = 'los'; sag('Drei Dächer brennen. Ich bringe den Regen.'); return true;
      },
      schritt(dt) { A.t += dt; let n = 0; for (const q of A.d) { if (q.regen > 0) { q.regen -= dt; o.regen(q.p, dt); q.F.brand = Math.max(0, q.F.brand - dt * .5); q.F.nass = true; if (q.regen <= 0) { q.aus = true; q.F.brand = 0; q.F.aus = true; o.punkte(70, q.p); const r = A.d.filter((k) => !k.aus).length; if (r === 2) sag('Weiter. Der Wind trägt die Funken.'); else if (!r) sag('Aus. Und die Blumen freuen sich auch.'); } } if (!q.aus) n++; } A.text = '🌧️ Dachbrände löschen (C) · ' + (3 - n) + '/3'; if (!n) { A.fertig = (A.fertig === undefined ? 1.8 : A.fertig) - dt; if (A.fertig < 0) return 'gut'; } return null; },
      kandidat() { for (const q of A.d) if (!q.aus && !(q.regen > 0) && H(P.pos.x - q.p.x, P.pos.z - q.p.z) < 11 && P.pos.y > q.p.y - 3 && P.pos.y < q.p.y + 16) return { text: 'Regen rufen', tun() { q.regen = 2.4; P.facing = Math.atan2(q.p.x - P.pos.x, q.p.z - P.pos.z); o.donner(q.p); if (!A.trink) { A.trink = true; sag('Trink, Feuer. Trink.', .3); } return true; } }; return null; },
      ziel() { let b = null, bd = 1e9; for (const q of A.d) if (!q.aus) { const d = abst(q.p); if (d < bd) { bd = d; b = q.p; } } return b || A.d[2].p; }, nach(hv, dt) { const an = A.d.some((q) => q.regen > 0); A.arm = klemm((A.arm || 0) + (an ? 5 : -5) * dt, 0, 1); if (A.arm < .02 || !hv.greif || !hv.knochen.leftarm) return; const s = hv.knochen.leftarm.getWorldPosition(V()); hv.greif('left', V(s.x + Math.sin(P.facing) * .15, s.y + .66, s.z + Math.cos(P.facing) * .15), gl(0, 1, A.arm)); },
      schluss() { for (const q of A.d) q.F.weg = true; }, verloren: 'Ich war zu langsam. Das vergesse ich nicht.',
    };

    /* ================= SEHNE: Lautlos ================= */
    D.lautlos = {
      held: 'sehne', titel: 'Lautlos', kurz: 'Sechs Wachen sichern ein Lager. Schalte eine nach der anderen aus, ohne dass Alarm geschlagen wird.', zeit: 280, punkte: 300,
      baue() { const L = o.lager(), q = o.lagerOrt(); if (!L || !q) return false; const C = L.baue({ ort: q, rollen: ['schlaeger', 'flink', 'schlaeger', 'waechter', 'flink', 'schlaeger'] }); if (!C) return false; A.C = C; A.ort = V(q.x, q.y || 0, q.z); A.phase = 'hin'; A.text = '🏹 Zum Lager, aber leise'; return true; },
      schritt(dt) {
        A.t += dt; const C = A.C, leb = C.wachen.filter((e) => o.lebt(e)).length, weg = 6 - leb; if (A.phase === 'hin') { A.text = '🏹 Zum Lager, aber leise · ' + Math.round(flach(A.ort)) + ' m'; if (flach(A.ort) < 42) { A.phase = 'jagd'; sag('Sechs Wachen. Keine darf einen Laut machen.'); } }
        if (weg !== (A.weg || 0)) { A.weg = weg; if (!C.alarm) { if (weg === 1) sag('Einer.', .2); else if (weg === 3) sag('Weiter. Leise.', .2); } } if (C.alarm && !A.laut) { A.laut = true; sag('Sie haben mich gesehen. Also gut, dann eben laut.', .3); }
        if (A.phase === 'jagd') A.text = (C.alarm ? '🚨 Alarm! Alle ausschalten · ' : '🏹 Unbemerkt ausschalten · ') + weg + '/6'; if (!leb && (!C.gang || !C.gang.enemies.some((e) => o.lebt(e)))) { A.fertig = (A.fertig === undefined ? 1.2 : A.fertig) - dt; if (A.fertig < 0) { if (!A.laut) { sag('Niemand hat etwas gehört.'); A.bonus = 200; } return 'gut'; } } return null;
      },
      kandidat: () => null, ziel: () => A.ort, schluss() { A.lager = true; }, verloren: 'Zu spät. Verdammt.',
    };

    /* ================= SEHNE: Der lange Schuss ================= */
    D.zuender = {
      held: 'sehne', titel: 'Der lange Schuss', kurz: 'Drei Zünder kleben an den Fassaden. Triff jeden mit einem Pfeil, bevor die Zeit abläuft.', zeit: 95, punkte: 320,
      baue() {
        let O = null, W = null; for (let n = 0; n < 60 && !W; n++) { O = strasse(15, 170, 26); if (!O) return false; const l = [[-24 + zf() * 6, zf() < .5 ? 1 : -1, 13 + zf() * 6], [zf() * 6 - 3, zf() < .5 ? 1 : -1, 20 + zf() * 8], [18 + zf() * 6, zf() < .5 ? 1 : -1, 15 + zf() * 8]].map(([s, q, h]) => wand(O, s, q, h)); if (l.every((w) => w && w.d > 5)) W = l; } if (!W) return false; A.O = O; A.mitte = laengs(O, 0, 0);
        A.z = W.map((w) => { const g = gruppe('Zuender'), d = farbe(0x22262b), r = farbe(0xb3261e); kiste(g, d, .62, .46, .20, 0, 0, .10); for (const x of [-.18, 0, .18]) rohr(g, r, .06, .40, x, -.02, .24, 0, 0); kiste(g, farbe(0x8b939b), .22, .13, .03, 0, .12, .34); for (const x of [-.24, .24]) kiste(g, d, .03, .34, .03, x, .32, .10); const l = teil(g, new T.SphereGeometry(.055, 12, 8), licht(0xff2a1a), 0, .30, .16), s = new T.Sprite(o.optik(() => new T.SpriteMaterial({ map: o.schein(), color: 0xff2a1a, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending }))); s.scale.setScalar(2.6); s.position.set(0, .25, .3); g.add(s); g.scale.setScalar(1.7); g.position.copy(w.p); g.lookAt(w.p.clone().add(w.n)); const Z = { mesh: { position: V(w.p.x + w.n.x * .3, w.p.y - .85, w.p.z + w.n.z * .3), visible: true }, flucht: true, aus: false, typ: { laenge: 1, art: 'zuender' } }; S.ziele.push(Z); return { g, l, s, Z, p: w.p, n: w.n }; });
        A.phase = 'schuss'; sag('Drei Zünder. Wenig Zeit. Ruhig bleiben.'); return true;
      },
      schritt(dt) {
        A.t += dt; const rest = Math.max(0, o.restzeit()), takt = klemm(rest / 90, .18, 1); A.piep = (A.piep || 0) - dt; const an = A.piep < .12; if (A.piep <= 0) { A.piep = takt; let b = null, bd = 60; for (const z of A.z) if (!z.aus) { const d = abst(z.p); if (d < bd) { bd = d; b = z; } } if (b) o.knall(b.p, 'piep'); }
        let n = 0; for (const z of A.z) { if (z.aus) continue; if (z.Z.rammT !== undefined || z.Z.kraftLadung > .2) { z.aus = true; z.Z.aus = true; z.Z.flucht = false; z.s.visible = false; z.l.visible = false; o.funken(z.p.clone().addScaledVector(z.n, .4), 1.2, 0xffd9a0); o.knall(z.p, 'drohne'); o.punkte(80, z.p); const r = A.z.filter((k) => !k.aus).length; sag(['Stille. Endlich.', 'Zweiter. Ich höre den letzten noch ticken.', 'Erster.'][r], .2); continue; } n++; z.s.material.opacity = an ? 1 : .22; }
        A.text = '🏹 Zünder treffen · ' + (3 - n) + '/3'; if (!n) { A.fertig = (A.fertig === undefined ? 1.6 : A.fertig) - dt; if (A.fertig < 0) return 'gut'; } return null;
      },
      kandidat: () => null, ziel() { let b = null, bd = 1e9; for (const z of A.z) if (!z.aus) { const d = abst(z.p); if (d < bd) { bd = d; b = z.p; } } return b || A.mitte; }, schluss(gut) { if (!gut) for (const z of A.z) if (!z.aus) { o.knall(z.p, 'last'); o.funken(z.p.clone().addScaledVector(z.n, 1), 3, 0xffa040); o.staub(z.p, 3); } }, verloren: 'Zu spät. Verdammt.',
    };

    /* ================= Rahmen ================= */
    const alt = [];
    function aufraeumen(B, sofort) { for (const g of B.g) weg(g); for (const m of B.seile) o.seilWeg(m); for (const k of B.k || []) if (k.koll) o.kollRaus(k.koll); if (B.lager && sofort !== 'lager') { const L = o.lager(); if (L && L.an === B.C) L.weg(); } }
    S.fuer = (held) => Object.keys(D).filter((id) => D[id].held === held); S.titel = (id) => D[id] && D[id].titel; S.kurz = (id) => D[id] && D[id].kurz; S.alle = () => Object.keys(D).map((id) => ({ id, held: D[id].held, titel: D[id].titel, kurz: D[id].kurz })); S.dazu = (id, d) => { D[id] = d; };
    S.start = function (id) { const d = D[id]; if (!d || A) return null; A = { id, held: d.held, zeit: d.zeit, t: 0, g: [], seile: [], text: d.titel, phase: '' }; let ok = false; try { ok = d.baue(); } catch (e) { S.fehler = String(e && e.stack || e); } if (!ok) { const B = A; A = null; S.ziele.length = 0; aufraeumen(B); return null; } S.zaehler.start++; return A; };
    S.schritt = function (dt) { if (!A) return null; const r = D[A.id].schritt(dt); return r; };
    S.kandidat = () => A && D[A.id].kandidat ? D[A.id].kandidat() : null; S.ziel = () => A ? D[A.id].ziel() : null; S.jetzt = () => A; S.def = () => A && D[A.id];
    S.nach = (hv, dt) => { if (A && D[A.id].nach && hv && hv.knochen) D[A.id].nach(hv, dt); };
    /* gut: true/false. Was noch stehen darf (gesicherte Last, Kapsel), bleibt, bis niemand hinsieht. */
    S.ende = function (gut) { if (!A) return; const B = A, d = D[B.id]; if (!gut) sag(d.verloren); if (d.schluss) d.schluss(gut); S.zaehler[gut ? 'gut' : 'schlecht']++; A = null; S.ziele.length = 0; if (B.civ) o.ziviFrei(B.civ); if (B.bleibt || B.lager) alt.push(B); else aufraeumen(B); };
    S.nachher = function (dt) { if (bolzenPool.length) bolzenBild(dt); for (let i = alt.length - 1; i >= 0; i--) { const B = alt[i], q = B.mitte || B.platz || B.ort || (B.k && B.k[0].p); B.bleibt = (B.bleibt || 12) - dt; if (B.id === 'last' && B.haken) for (const h of B.haken) if (h.seil && h.fest) o.lege(h.seil, B.last.localToWorld(B.ecken[h.i].clone()), h.p, .10, 1.5); if (B.bleibt < 0 && (!q || H(P.pos.x - q.x, P.pos.z - q.z) > 90 || !o.sichtbar(q.x, q.z))) { aufraeumen(B); alt.splice(i, 1); } } };
    return S;
  };
})();
