/* ===================== Auftraege mit Auto und U-Bahn =====================
   Drei Auftraege, die den vorhandenen Auftragsplatz (MISSION) benutzen:
     zeuge  Eine Zeugin mit dem Auto abholen und in Sicherheit bringen,
            waehrend zwei Wagen der Gang hinterherjagen und rammen.
     rtw    Einen Rettungswagen durch die Stadt begleiten und die Sperren
            der Gangs raeumen, bevor sie ihn zerlegen.
     kuehl  Eine Blutkonserve per U-Bahn bringen: Schwingen und harte
            Landungen schaden ihr, die Bahn nicht.
   Alle Wagen fahren mit derselben Physik wie der des Helden (auto.js).
   window.CITY_AUFTRAG(THREE, o) -> { start, schritt, ziel, ende, text } */
(function () {
  'use strict';
  window.CITY_AUFTRAG = function (T, o) {
    const P = o.player, V = (x, y, z) => new T.Vector3(x, y, z), klemm = (x, a, b) => x < a ? a : x > b ? b : x, zf = o.zufall, H = Math.hypot;
    let A = null;                                                    // laufender Auftrag

    /* ---- Wege auf dem Strassenraster ----
       'x' = Strasse mit festem x (man faehrt entlang z), 'z' umgekehrt. */
    function weg(ax, az, bx, bz, innen) {
      const L = (a, v) => o.linie(v, a), spur = (a, l, d) => { const s = o.spuren(a, l, d); return s.length ? s.reduce((p, q) => (Math.abs(q - l) < Math.abs(p - l)) === !!innen ? q : p) : l; };
      const x0 = L('x', ax), z0 = L('z', az), x1 = L('x', bx), z1 = L('z', bz), aufX = Math.abs(ax - x0) < Math.abs(az - z0), zielX = Math.abs(bx - x1) < Math.abs(bz - z1);
      /* Reihenfolge der Strassen: Start, evtl. Zwischenstrasse, Ziel */
      const R = [aufX ? ['x', x0] : ['z', z0]]; if (aufX === zielX) { if (R[0][1] !== (zielX ? x1 : z1)) { R.push(aufX ? ['z', z1 === z0 && Math.abs(bz - az) > 25 ? z1 : L('z', (az + bz) / 2)] : ['x', L('x', (ax + bx) / 2)]); R.push([zielX ? 'x' : 'z', zielX ? x1 : z1]); } } else R.push([zielX ? 'x' : 'z', zielX ? x1 : z1]);
      const E = [[ax, az]]; for (let i = 1; i < R.length; i++) E.push(R[i][0] === 'z' ? [E[i - 1][0], R[i][1]] : [R[i][1], E[i - 1][1]]); E.push([bx, bz]);
      /* auf die rechte Spur legen: je Stueck die feste Koordinate */
      const f = R.map(([a, l], i) => spur(a, l, Math.sign(a === 'x' ? E[i + 1][1] - E[i][1] : E[i + 1][0] - E[i][0]) || 1)), pk = [];
      pk.push(R[0][0] === 'x' ? V(f[0], 0, az) : V(ax, 0, f[0])); for (let i = 1; i < R.length; i++) pk.push(R[i][0] === 'z' ? V(f[i - 1], 0, f[i]) : V(f[i], 0, f[i - 1])); const n = R.length - 1; pk.push(R[n][0] === 'x' ? V(f[n], 0, bz) : V(bx, 0, f[n]));
      const W = { p: pk.filter((q, i) => !i || q.distanceTo(pk[i - 1]) > 1), l: [0] }; for (let i = 1; i < W.p.length; i++) W.l.push(W.l[i - 1] + W.p[i].distanceTo(W.p[i - 1])); W.lang = W.l[W.l.length - 1]; return W;
    }
    function bei(W, s, aus) { s = klemm(s, 0, W.lang); let i = 1; while (i < W.p.length - 1 && W.l[i] < s) i++; const t = (s - W.l[i - 1]) / (W.l[i] - W.l[i - 1] || 1); aus.lerpVectors(W.p[i - 1], W.p[i], t); aus.i = i; return aus; }
    function frei(W) { const q = V(0, 0, 0); for (let s = 0; s <= W.lang; s += 6) { bei(W, s, q); if (!o.fahrbahn(q.x, q.z)) return false; } return true; }
    /* Einen Ort an der Strasse suchen, von bis Meter entfernt, dessen Weg frei ist. */
    function strecke(x, z, von, bis, innen) {
      for (let n = 0; n < 60; n++) {
        const w = zf() * Math.PI * 2, d = von + (bis - von) * zf(); let bx = x + Math.sin(w) * d, bz = z + Math.cos(w) * d; if (zf() < .5) bx = o.linie(bx, 'x'); else bz = o.linie(bz, 'z');
        if (!o.fahrbahn(bx, bz) || o.kreuzNah(bx, bz) < 13) continue; const W = weg(x, z, bx, bz, innen); if (W.lang > von * .8 && W.lang < bis * 1.7 && frei(W)) return W;
      }
      return null;
    }

    /* ---- Fahrer ----
       Lenkt auf einen Punkt voraus, bremst vor Kurven und Vordermaennern,
       weicht seitlich aus und setzt zurueck, wenn er festhaengt. */
    const _z = V(0, 0, 0), _k = V(0, 0, 0), E = { gas: 0, brems: 0, lenk: 0, hand: false };
    function steuern(c, zx, zz, v, dt, lok) {
      const w = c.held, m = c.mesh.position, K = c.fahrer; let ab = Math.atan2(zx - m.x, zz - m.z) - w.gier; ab = Math.atan2(Math.sin(ab), Math.cos(ab));
      K.fest = v > 2 && H(c.vx, c.vz) < .7 ? K.fest + dt : 0; if (K.fest > 1.3) { K.fest = 0; K.rueck = 1.1; K.seite = Math.sign(ab) || 1; K.wieder = (K.wieder || 0) + 1; } if (H(c.vx, c.vz) > 6) K.wieder = 0;
      if (K.rueck > 0) { K.rueck -= dt; E.gas = 0; E.brems = 1; E.lenk = -K.seite; E.hand = false; return E; }
      E.hand = Math.abs(ab) > 1.0 && w.v > 9; E.lenk = klemm(ab * (lok || 2.4), -1, 1); const soll = Math.abs(ab) > 1.2 ? Math.min(v, 7) : v, d = soll - w.v; E.gas = d > .3 ? klemm(d * .5, .25, 1) : 0; E.brems = d < -1.2 ? klemm(-d * .22, 0, 1) : 0; if (soll < .2 && w.v < .6) { E.gas = 0; E.brems = 0; E.hand = true; } return E;
    }
    /* Was steht voraus? Liefert Abstand und seitliche Lage des naechsten Wagens. */
    function voraus(c, weit, breit) {
      const m = c.mesh.position, fx = Math.sin(c.held.gier), fz = Math.cos(c.held.gier); let best = null, bd = weit;
      for (const a of o.cars) { if (a === c || a.aus || !a.mesh) continue; const q = a.mesh.position, dx = q.x - m.x, dz = q.z - m.z; if (Math.abs(dx) > weit + 4 || Math.abs(dz) > weit + 4) continue; const l = dx * fx + dz * fz - (a.typ.laenge + c.typ.laenge) / 2, s = dx * fz - dz * fx; if (l < -2 || l > bd || Math.abs(s) > breit) continue; bd = l; best = { a, l, s }; }
      return best;
    }
    function faehrtWeg(c, dt, v0) {
      const K = c.fahrer, W = K.weg, m = c.mesh.position; bei(W, K.s, _z); const sp = H(c.vx, c.vz);
      /* Fortschritt: solange der naechste Meter naeher liegt, weiter. */
      for (let n = 0; n < 30 && K.s < W.lang; n++) { const d0 = H(_z.x - m.x, _z.z - m.z); bei(W, K.s + 1, _k); if (H(_k.x - m.x, _k.z - m.z) < d0) { K.s++; _z.copy(_k); } else break; }
      const vor = 4.5 + sp * .45; bei(W, K.s + vor, _z); let v = v0; const i = _z.i, bisEcke = W.l[i] - K.s;
      let ecke = 1e9; for (let j = 1; j < W.p.length - 1; j++) if (W.l[j] > K.s - 3) { ecke = W.l[j] - K.s; break; } if (ecke < 40) v = Math.min(v, Math.sqrt(49 + 2 * 6.5 * Math.max(0, ecke - 5)));
      const e = voraus(c, 7 + sp * .9, 2.5); let q = 0;
      if (e && ecke > 9) { const zu = e.s > 0 ? -1 : 1; q = zu * Math.max(0, 2.75 - Math.abs(e.s)); v = Math.min(v, Math.max(c.gang ? 12 : 5, e.l * 1.1 + 2)); }
      K.q = (K.q || 0) + klemm(q - (K.q || 0), -4.5 * dt, 4.5 * dt); if (!q && Math.abs(K.q) < .05) K.q = 0;
      bei(W, K.s + vor + 1.5, _k); const rx = _k.x - _z.x, rz = _k.z - _z.z, r = H(rx, rz) || 1; return steuern(c, _z.x + rz / r * K.q, _z.z - rx / r * K.q, v, dt);
    }
    function wagen(mesh, typ, W, s) {
      const a = bei(W, s, V(0, 0, 0)), b = bei(W, s + 2, V(0, 0, 0)); if (s + 2 > W.lang) b.copy(a).add(V(0, 0, 1)); mesh.position.set(a.x, o.groundY(a.x, a.z, 2), a.z); o.szene.add(mesh);
      const c = { axis: 'z', lane: a.x, s: a.z, dir: 1, sMin: -1e4, sMax: 1e4, speed: 9, tempoJetzt: 0, hupCd: 0, typ, mesh, hitCd: 0, nr: 1e6, wegwerf: true, leer: false, fahrer: { weg: W, s, fest: 0, rueck: 0, q: 0 } };
      return o.fahren().nimm(c, Math.atan2(b.x - a.x, b.z - a.z));
    }
    /* Fertige Wagen bleiben stehen und gehoeren von da an zur Strasse. */
    function freigeben(c) { if (!c) return; c.ki = null; c.sirene = false; }

    /* ---- 1. Zeugin ---- */
    function zeugeStart() {
      const W = strecke(P.pos.x, P.pos.z, 45, 110); if (!W) return null; const q = W.p[W.p.length - 1], a = W.p[W.p.length - 2], dx = q.x - a.x, dz = q.z - a.z, l = H(dx, dz) || 1, steh = o.gehweg(q.x - dz / l * 5.2, q.z + dx / l * 5.2); if (!steh) return null;
      const c = o.zivi(steh.x, steh.z); if (!c) return null; const Z = strecke(q.x, q.z, 260, 420); if (!Z) return null;
      c.geisel = true; c.pos.set(steh.x, o.groundY(steh.x, steh.z, 2), steh.z);
      return { art: 'zeuge', zeit: 150, civ: c, ab: V(q.x, 0, q.z), bis: Z.p[Z.p.length - 1].clone(), phase: 'hin', jaeger: [], text: zeugeText(false) };
    }
    /* Wer fliegen kann, traegt die Zeugin; wer ein Auto nimmt, faehrt sie. */
    const flieger = () => !!(o.flieger && o.flieger());
    function zeugeText(auto) { return auto ? '🧍 Zeugin: Halte neben ihr an' : flieger() ? '🧍 Zeugin in Gefahr: Flieg zu ihr und nimm sie mit (C)' : '🧍 Zeugin in Gefahr: Hol sie mit einem Auto ab'; }
    /* Taste C neben der Zeugin */
    function kandidat() { if (!A || A.art !== 'zeuge' || A.phase !== 'hin' || !flieger() || !P.onGround || o.fahren().auto) return null; return H(P.pos.x - A.civ.pos.x, P.pos.z - A.civ.pos.z) < 3 && Math.abs(P.pos.y - A.civ.pos.y) < 2 ? { text: 'Zeugin mitnehmen', tun: tragen } : null; }
    function tragen() { const Z = A.civ; A.phase = 'flug'; Z.geisel = false; Z.getragen = true; A.angst = 0; A.zeit = o.zeit(Math.round(45 + H(A.bis.x - P.pos.x, A.bis.z - P.pos.z) / 7)); o.SFX.score(); o.popupScreen('Festhalten! Flieg ruhig, der Turbo macht ihr Angst.'); return true; }
    function zeugeFlug(dt) {
      const Z = A.civ, v = P.vel.length(), d = H(P.pos.x - A.bis.x, P.pos.z - A.bis.z); if (!flieger()) { absetzen(); A.phase = 'hin'; o.popupScreen('Ohne Flug brauchst du ein Auto für sie'); return; }
      o.tragen(Z); if (v > 30) A.angst += (v - 30) * 1.5 * dt; else A.angst = Math.max(0, A.angst - 5 * dt); if (P.onGround && A.vyAlt < -13) { A.angst += (-A.vyAlt - 9) * 1.5; } A.vyAlt = P.onGround ? 0 : P.vel.y; if (P.hp < (A.hp || P.hp) - .5) A.angst += 12; A.hp = P.hp;
      A.text = '🕊️ Bring die Zeugin in Sicherheit · ' + Math.round(d) + ' m · Angst ' + Math.min(100, Math.round(A.angst)) + ' %' + (v > 30 ? ' ⚠️ zu schnell!' : '');
      if (A.angst >= 100) { absetzen(); return o.fertig(false, '❌ Sie hält es nicht mehr aus und läuft weg'); }
      if (P.dead) { absetzen(); return o.fertig(false, '❌ Du konntest sie nicht beschützen'); }
      if (d < 11 && P.onGround && P.pos.y < A.bis.y + 2.5) { absetzen(); return o.fertig(true, '✅ Zeugin in Sicherheit!', 360 + Math.round(100 - A.angst)); }
    }
    function absetzen() { const Z = A.civ; if (!Z.getragen) return; Z.getragen = false; const g = o.gehweg(P.pos.x + Math.sin(P.facing) * 1.3, P.pos.z + Math.cos(P.facing) * 1.3) || { x: P.pos.x, z: P.pos.z }; o.absetzen(Z, g.x, g.z); }
    function zeuge(dt) {
      const F = o.fahren(), c = F.auto, Z = A.civ; if (A.phase === 'flug') return zeugeFlug(dt);
      if (A.phase === 'hin') {
        if (Z.state === 'hurt') return o.fertig(false, '❌ Die Zeugin wurde verletzt');
        const d = H(P.pos.x - Z.pos.x, P.pos.z - Z.pos.z); A.text = zeugeText(!!c);
        if (c && d < 7.5 && H(c.vx, c.vz) < 2.2 && !c.held.ein) { A.phase = 'fahrt'; A.wagen = c; Z.geisel = false; Z.mitfahrt = c; A.zeit = o.zeit(170); A.uhr = 0; o.SFX.autotuer(.12); o.popupScreen('Sie ist drin – die Gang ist hinter euch. Fahr!'); }
        return;
      }
      A.uhr += dt; const m = A.wagen.mesh.position, d = H(m.x - A.bis.x, m.z - A.bis.z); if (!A.jaeger.length && A.uhr > 1.2) for (let i = 0; i < 2; i++) jaeger(i);
      const los = A.jaeger.filter((j) => !j.kaputt).length; A.text = '🚗 Bring die Zeugin in Sicherheit · ' + Math.round(d) + ' m' + (A.jaeger.length ? ' · Verfolger: ' + los : '') + ' · Wagen ' + Math.max(0, Math.round(100 - A.wagen.held.schaden)) + ' %';
      if (A.wagen.kaputt) return o.fertig(false, '❌ Der Wagen ist Schrott – die Zeugin ist geflohen');
      if (c !== A.wagen) { A.raus = (A.raus || 0) + dt; A.text = '⚠️ Zurück zum Wagen! ' + Math.ceil(9 - A.raus) + ' s'; if (A.raus > 9) return o.fertig(false, '❌ Du hast die Zeugin allein gelassen'); } else A.raus = 0;
      if (d < 10 && H(A.wagen.vx, A.wagen.vz) < 5) return o.fertig(true, '✅ Zeugin in Sicherheit!', 380 + (A.jaeger.length - los) * 80);
      for (const j of A.jaeger) if (j.held.schaden > 62 && !j.kaputt) { j.kaputt = true; o.popupWorld('Verfolger ausgeschaltet!', j.mesh.position, '#ffd23c'); o.punkte(80, j.mesh.position); }
    }
    function jaeger(nr) {
      const m = A.wagen.mesh.position, W = strecke(m.x, m.z, 55, 95); if (!W) return; W.p.reverse(); W.l = [0]; for (let i = 1; i < W.p.length; i++) W.l.push(W.l[i - 1] + W.p[i].distanceTo(W.p[i - 1]));
      const c = wagen(o.wagenBauen(nr ? 0x1c1d22 : 0x2b0f12, nr ? 11 : 4), { art: 'pkw', laenge: 4.5, breite: 1.9, hoehe: 1.45 }, W, 1); c.ki = jagen; c.gang = true; c.nr2 = nr; A.jaeger.push(c); return c;
    }
    /* Verfolgen: weit weg auf den Strassen, in Sicht direkt auf den Wagen. */
    function jagen(c, dt) {
      const Z = A && A.wagen, K = c.fahrer, m = c.mesh.position; if (!Z) return steuern(c, m.x, m.z, 0, dt);
      const q = Z.mesh.position, d = H(q.x - m.x, q.z - m.z), vz = H(Z.vx, Z.vz); K.neu = (K.neu || 0) - dt; const frei2 = d < 34 && o.sicht(m, q);
      if ((d > 120 || (K.wieder || 0) > 2) && !o.imBild(m) && K.neu <= 0) { K.neu = 2; K.wieder = 0; const W = strecke(q.x, q.z, 50, 85); if (W) { const p = W.p[W.p.length - 1], b = W.p[W.p.length - 2]; if (!o.imBild(p)) { m.set(p.x, o.groundY(p.x, p.z, 2), p.z); c.held.gier = Math.atan2(b.x - p.x, b.z - p.z); c.vx = c.vz = c.held.dGier = 0; K.weg = null; } } }
      if (frei2) { K.weg = null; const seite = c.nr2 ? 1 : -1, t = klemm(d / 26, 0, .9), nah = d < 9; const fx = Math.sin(Z.held.gier), fz = Math.cos(Z.held.gier); return steuern(c, q.x + Z.vx * t + (nah ? 0 : fz * seite * 1.6), q.z + Z.vz * t - (nah ? 0 : fx * seite * 1.6), Math.max(10, vz + (d > 8 ? 7 : 3.5)), dt, 2.8); }
      if (!K.weg || K.neu <= 0) { K.neu = 1.2; const W = weg(m.x, m.z, q.x, q.z, true); if (W.lang > 4) { K.weg = W; K.s = 0; } } if (!K.weg) return steuern(c, q.x, q.z, 12, dt); return faehrtWeg(c, dt, 25);
    }

    /* ---- 2. Rettungswagen ---- */
    function rtwStart() {
      const an = strecke(P.pos.x, P.pos.z, 45, 90, true); if (!an) return null; const q = an.p[an.p.length - 1], W = strecke(q.x, q.z, 330, 520, true); if (!W) return null;
      const c = wagen(o.rtwMesh(), { art: 'rtw', laenge: 5.4, breite: 2.1, hoehe: 1.9 }, W, 1); c.ki = rtwFaehrt; c.sirene = true; const sp = [.34, .70].map((f) => { let s = W.lang * f; for (let k = 0; k < 30; k++) { const p = bei(W, s, V(0, 0, 0)); if (o.kreuzNah(p.x, p.z) > 16) break; s += 3; } return { s, da: false, weg: false }; });
      return { art: 'rtw', zeit: 230, wagen: c, weg: W, leben: 100, sperren: sp, phase: 'warten', blink: 0, ton: 0, bis: W.p[W.p.length - 1].clone(), text: '🚑 Rettungswagen braucht Geleitschutz: Flieg hin' };
    }
    function rtwFaehrt(c, dt) {
      const K = c.fahrer; let v = !A || A.phase !== 'fahrt' ? 0 : 15.5; if (A && A.sperren) for (const S of A.sperren) if (S.da && !S.weg && S.s > K.s - 2) { const r = S.s - 9 - K.s; v = Math.min(v, r < .5 ? 0 : Math.sqrt(2 * 5 * r)); break; }
      if (A && K.s > A.weg.lang - 9) v = 0; else if (A && A.phase === 'fahrt' && H(P.pos.x - c.mesh.position.x, P.pos.z - c.mesh.position.z) > 85) v = Math.min(v, 5);
      return faehrtWeg(c, dt, v);
    }
    /* Die Sperre selbst: rot-weisse Balken quer ueber die Spuren, Reifen, Warnlichter. Ist sie geraeumt, kippt alles um. */
    const sperren = [];
    function sperreBauen(S, p) {
      const q = bei(A.weg, S.s + 1.5, V(0, 0, 0)), g = new T.Group(), gier = Math.atan2(q.x - p.x, q.z - p.z), M = (f, e) => new T.MeshPhongMaterial({ color: f, shininess: 30, emissive: e || 0 }), rot = M(0xc92a22), weiss = M(0xf0ede6), dunkel = M(0x22252a), licht = new T.MeshBasicMaterial({ color: 0xffb02e }); g.name = 'Auftrag · Sperre'; g.position.set(p.x, o.groundY(p.x, p.z, 2), p.z); g.rotation.y = gier; S.lichter = []; S.teile = [];
      const kasten = (z, m, w, h, d, x, y, zz) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(x, y, zz || 0); k.castShadow = true; z.add(k); return k; };
      for (const x of [-5.1, -1.7, 1.7, 5.1]) { const b = new T.Group(); b.position.set(x, 0, .9 + Math.abs(x) * .06); b.rotation.y = x * .02; for (const y of [.55, .95]) for (let i = 0; i < 8; i++) kasten(b, i % 2 ? weiss : rot, .36, .20, .05, -1.26 + i * .36, y); for (const s of [-1.1, 1.1]) { const a = kasten(b, dunkel, .06, 1.12, .06, s, .54, .16), c = kasten(b, dunkel, .06, 1.12, .06, s, .54, -.16); a.rotation.x = -.28; c.rotation.x = .28; } const l = new T.Mesh(new T.SphereGeometry(.09, 10, 8), licht.clone()); l.position.set(1.05, 1.16, 0); b.add(l); S.lichter.push(l); g.add(b); S.teile.push(b); }
      for (const [x, z, n] of [[-3.4, 1.6, 3], [3.4, 1.7, 2], [.1, 2.2, 3]]) { const r = new T.Group(); r.position.set(x, 0, z); for (let i = 0; i < n; i++) { const t = new T.Mesh(new T.TorusGeometry(.27, .115, 8, 16), dunkel); t.rotation.x = Math.PI / 2; t.position.set((i % 2) * .05, .115 + i * .22, 0); t.castShadow = true; r.add(t); } g.add(r); S.teile.push(r); }
      o.szene.add(g); S.g = g; sperren.push(S);
    }
    function sperreTakt(S, dt) { S.uhr = (S.uhr || 0) + dt; for (let i = 0; i < (S.lichter || []).length; i++) S.lichter[i].visible = (S.uhr * 1.7 + i * .5) % 1 < .55; }
    /* Laeuft auch nach dem Auftrag weiter, bis alles weg ist */
    function sperrenRaeumen(dt) { for (let i = sperren.length - 1; i >= 0; i--) { const S = sperren[i]; if (!S.weg && A && A.sperren && A.sperren.includes(S)) continue; S.umT = (S.umT || 0) + dt; const u = Math.min(1, S.umT / .5), k = u * u; S.teile.forEach((b, n) => { b.rotation.x = (n % 2 ? 1 : -1) * 1.45 * k; b.position.x += (b.position.x < 0 ? -1 : 1) * dt * (u < 1 ? 3.2 : 0); }); for (const l of S.lichter) l.visible = false; if (S.umT > 14 || !A && S.umT > 2 && H(S.g.position.x - P.pos.x, S.g.position.z - P.pos.z) > 45 || S.umT > 40) { o.szene.remove(S.g); S.g.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); sperren.splice(i, 1); } } }
    function rtw(dt) {
      const c = A.wagen, m = c.mesh.position, K = c.fahrer, d = H(P.pos.x - m.x, P.pos.z - m.z);
      /* Blaulicht, Sirene, freie Bahn */
      A.blink += dt; const b = c.mesh.userData.blaulicht; if (b && b.children.length > 1) { const t = A.blink * 6 % 2 < 1; b.children[0].visible = t; b.children[1].visible = !t; } if ((A.ton -= dt) <= 0) { A.ton = .55; A.hoch = !A.hoch; const L = o.lage(m.x, m.z, 110); if (L.v > .01 && A.phase === 'fahrt') o.SFX.sirene(A.hoch ? 880 : 640, .06 * L.v, L.pan); }
      if (A.phase === 'warten') { if (d < 26) { A.phase = 'fahrt'; A.zeit = o.zeit(210); o.popupScreen('🚑 Los geht’s – halte die Straße frei!'); } return; }
      for (const a of o.cars) { if (a === c || a.aus || a.held || a.bogen || a.um || !a.mesh) continue; const q = a.mesh.position; if (Math.abs(q.x - m.x) > 32 || Math.abs(q.z - m.z) > 32) continue; o.platzMachen(a); }
      let kampf = null;
      for (const S of A.sperren) {
        if (S.weg) continue; const p = S.ort || (S.ort = bei(A.weg, S.s, V(0, 0, 0)).clone());
        if (!S.da) { if (S.s - K.s < 95) { S.da = true; sperreBauen(S, p); S.gang = o.gang(p.x, p.z, 3, S === A.sperren[0] ? ['schlaeger', 'waechter', 'flink'] : ['brecher', 'werfer', 'stuermer']); S.gang.enemies.forEach((e, i) => { const g = Math.atan2(bei(A.weg, S.s + 1, _k).x - p.x, _k.z - p.z), q = (i - 1) * 2.0; e.pos.set(p.x + Math.cos(g) * q, o.groundY(p.x, p.z, 2), p.z - Math.sin(g) * q); e.bewacht = { pos: e.pos.clone() }; e.facing = g + Math.PI; }); } break; }
        /* Wer abgehauen oder verschwunden ist, sperrt auch nichts mehr. Vorher zaehlte er weiter mit: der Wagen stand vor einer leeren Strasse. */
        const lebt = S.gang.enemies.filter((e) => !e.dead && !e.flieht && !e.anWand && o.enemies.indexOf(e) >= 0 && (e.webStufe || 0) < 3 && H(e.pos.x - p.x, e.pos.z - p.z) < 42); sperreTakt(S, dt); if (!lebt.length) { S.weg = true; o.SFX.crash && o.SFX.crash(.05, 0); o.popupWorld('Straße frei!', p, '#8be9ff'); o.punkte(60, p); continue; }
        kampf = S; for (const e of lebt) if (H(e.pos.x - p.x, e.pos.z - p.z) > 16 && !e.bewacht && H(e.pos.x - P.pos.x, e.pos.z - P.pos.z) > 20) e.bewacht = { pos: V(p.x, p.y, p.z) }; const nah = H(m.x - p.x, m.z - p.z) < 16; if (nah) { let n = 0; for (const e of lebt) if (H(e.pos.x - m.x, e.pos.z - m.z) < 17 && !(e.staggerT > 0) && H(e.pos.x - P.pos.x, e.pos.z - P.pos.z) > 3.4) n++; A.leben -= n * 1.7 * dt; if (n && (A.funk = (A.funk || 0) - dt) <= 0) { A.funk = .8; o.funken(V(m.x + (zf() - .5) * 2, m.y + 1.2, m.z + (zf() - .5) * 2), 1.0, 0xffd9a0); o.SFX.blech(.05 * o.lage(m.x, m.z, 60).v); } }
        if (d < 30) for (const e of lebt) { e.bewacht = null; if (!e.target) { e.state = 'chase'; e.target = 'player'; } } break;
      }
      const rest = Math.max(0, A.weg.lang - K.s); A.text = '🚑 ' + (kampf && kampf.da && H(m.x - kampf.ort.x, m.z - kampf.ort.z) < 45 ? 'Straßensperre! Räum sie weg' : 'Begleite den Rettungswagen · ' + Math.round(rest) + ' m') + ' · Zustand ' + Math.max(0, Math.ceil(A.leben)) + ' %';
      A.leben -= Math.max(0, c.held.schaden - (A.schaden || 0)) * .5; A.schaden = Math.max(A.schaden || 0, c.held.schaden); c.held.schaden = Math.min(c.held.schaden, 40); A.schaden = Math.min(A.schaden, 40);
      if (A.leben <= 0) return o.fertig(false, '❌ Der Rettungswagen liegt lahm'); if (rest < 11 && H(c.vx, c.vz) < 1.5) return o.fertig(true, '✅ Der Patient ist im Krankenhaus!', 320 + Math.round(A.leben));
    }

    /* ---- 3. Blutkonserve ---- */
    let koffer = null;
    function kofferBauen() {
      const g = new T.Group(), M = (f) => new T.MeshPhongMaterial({ color: f, shininess: 40 }), k = (w, h, d, x, y, z, m) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; g.add(q); }, w = M(0xf1f4f6), r = M(0xcf2b2b), s = M(0x2d3238);
      k(.40, .28, .24, 0, 0, 0, w); k(.42, .05, .26, 0, .115, 0, r); for (const z of [-.122, .122]) { const t = new T.Mesh(new T.SphereGeometry(.052, 14, 10), r); t.scale.z = .18; t.position.set(0, -.045, z); g.add(t); const q = new T.Mesh(new T.ConeGeometry(.045, .095, 14), r); q.scale.z = .2; q.position.set(0, .03, z); g.add(q); } k(.16, .03, .03, 0, .19, 0, s); k(.025, .06, .03, -.075, .16, 0, s); k(.025, .06, .03, .075, .16, 0, s); g.name = 'Auftrag · Kuehlkoffer'; return g;
    }
    function kuehlStart() {
      const S = o.stationen(); let a = null, bd = 1e9; for (const s of S) { const d = H(s.x - P.pos.x, s.z - P.pos.z) + zf() * 60; if (d < bd) { bd = d; a = s; } }
      const w = S.filter((s) => s !== a && (s.linie === a.linie ? Math.abs(s.x - a.x) > 60 : true) && H(s.x - a.x, s.z - a.z) > 90); if (!a || !w.length) return null; const g = w.filter((s) => s.linie === a.linie), L = g.length && zf() < .7 ? g : w, b = L[Math.floor(zf() * L.length)];
      if (!koffer) koffer = kofferBauen(); koffer.position.set(a.x, a.y + .15, a.z); koffer.rotation.set(0, .4, 0); o.szene.add(koffer); koffer.visible = true;
      return { art: 'kuehl', zeit: 260, von: a, nach: b, phase: 'hin', kuehl: 100, vy: 0, hp: P.hp, text: '🩸 Blutkonserve abholen: ' + a.name + ', Bahnsteig der Linie ' + a.linie };
    }
    function kuehl(dt) {
      if (A.phase === 'hin') { koffer.rotation.y += dt * .6; if (H(P.pos.x - A.von.x, P.pos.z - A.von.z) < 2.6 && Math.abs(P.pos.y - A.von.y) < 2) { A.phase = 'bringen'; A.zeit = o.zeit(Math.round(130 + H(A.nach.x - A.von.x, A.nach.z - A.von.z) * .3 + (A.nach.linie === A.von.linie ? 0 : 45))); A.hp = P.hp; o.SFX.score(); o.popupScreen('Kühlkoffer dabei. Nimm die U-Bahn: Schwingen und harte Landungen schaden ihm'); } return; }
      const sp = P.vel.length(), luft = !P.onGround && !o.inBahn(); let ab = 0; const ruhig = flieger() ? 29 : 14; /* wer fliegt, haelt den Koffer ruhiger als im Schwung */ if (luft && sp > ruhig) ab += (4 + (sp - ruhig) * .25) * dt; if (P.onGround && A.vy < -11) ab += (-A.vy - 9) * 1.6; if (P.hp < A.hp - .5) ab += 9; A.hp = P.hp; A.vy = P.onGround ? 0 : P.vel.y;
      if (ab > .01) { A.kuehl -= ab; if (ab > 3) o.popupWorld('Koffer −' + Math.round(ab) + ' %', P.pos, '#ff9d8a'); }
      const n = A.nach; A.text = '🩸 Zur Station ' + n.name + ' (Linie ' + n.linie + '), Bahnsteig · Koffer ' + Math.max(0, Math.ceil(A.kuehl)) + ' %' + (luft && sp > ruhig ? ' ⚠️ zu wild!' : '');
      if (A.kuehl <= 0) return o.fertig(false, '❌ Die Blutkonserve ist hin'); if (H(P.pos.x - n.x, P.pos.z - n.z) < 5 && Math.abs(P.pos.y - n.y) < 2) return o.fertig(true, '✅ Blutkonserve übergeben!', 260 + Math.round(A.kuehl * 1.4));
      o.aufRuecken(koffer);
    }

    /* ---- 4. Gang-Lager ----
       Erst ausspaehen (mit der Drohne oder vom Dach), dann leise oder laut
       raeumen und die Beute holen. Unentdeckt gibt es deutlich mehr. */
    function lagerStart() {
      const L = o.lager && o.lager(); if (!L || L.an) return null; const ort = o.lagerOrt(); if (!ort) return null; const n = 5 + Math.floor(zf() * 2), r = ['schlaeger', 'flink', 'waechter', 'schlaeger', 'werfer', 'brecher'].slice(0, n), C = L.baue({ ort, rollen: r, beute: 'Beute sichern' }); for (const e of C.wachen) e.storyGegner = true;
      return { art: 'lager', zeit: 320, ort: V(ort.x, ort.y, ort.z), wachen: C.wachen, phase: 'hin', text: '📡 Gang-Lager gemeldet: Geh auf Sichtweite heran' };
    }
    function lager() {
      const L = o.lager(), C = L.an; if (!C) return o.fertig(false, '❌ Das Lager ist weg'); const d = H(P.pos.x - A.ort.x, P.pos.z - A.ort.z), alle = C.wachen.length;
      if (A.phase === 'hin') { A.text = '📡 Gang-Lager: Geh auf Sichtweite heran · ' + Math.round(d) + ' m'; if (d < 68) { A.phase = 'spaehen'; o.popupScreen(o.drohne() ? 'Schick die Drohne los (4) und finde alle Wachen' : 'Sieh dir jede Wache an, am besten von oben'); } }
      else if (A.phase === 'spaehen') { const n = L.offenMarken(); A.text = '👁️ Wachen markieren: ' + (alle - n) + '/' + alle + (o.drohne() ? ' · Drohne (4)' : ' · ansehen genügt'); if (!n || C.alarm || C.lautlos) { A.phase = 'raeumen'; if (!n) { o.punkte(120, P.pos); o.popupScreen('Alle markiert. Jetzt leise oder laut'); } } }
      else if (A.phase === 'raeumen') { A.text = C.alarm ? '🚨 Alarm! Noch ' + L.lebend() + ' Gegner' : '🤫 Lager räumen, leise oder laut · noch ' + L.lebend() + ' · unentdeckt'; if (C.bereit) { A.phase = 'beute'; A.zeit = o.zeit(60); } }
      else { A.text = '💼 Beute sichern: C am Koffer'; if (C.offen) return o.fertig(true, C.entdeckt ? '✅ Lager geräumt!' : '✅ Lager geräumt, niemand hat dich gesehen!', C.entdeckt ? 380 : 720); }
      if (d > 190) return o.fertig(false, '❌ Zu weit weg: Die Gang ist weitergezogen');
    }
    function lagerZiel() { const L = o.lager(), C = L && L.an; if (!C) return null; if (A.phase === 'hin' || A.phase === 'beute') return A.ort; const e = L.naechste(A.phase === 'spaehen'); return e ? e.pos : A.ort; }

    const ARTEN = { zeuge: [zeugeStart, zeuge], rtw: [rtwStart, rtw], kuehl: [kuehlStart, kuehl], lager: [lagerStart, lager] };
    const aus = {
      arten: Object.keys(ARTEN), jetzt: () => A,
      start(art) { if (A) aus.ende(); A = ARTEN[art][0](); if (A) A.seit = 0; return A; },
      raeumen: sperrenRaeumen, sperren: () => sperren,
      schritt(dt) { if (!A) return; A.seit += dt; ARTEN[A.art][1](dt); return A; },
      ziel() {
        if (!A) return null; if (A.art === 'lager') return lagerZiel(); if (A.art === 'zeuge') return A.phase === 'hin' ? A.civ.pos : A.bis; if (A.art === 'kuehl') { const s = A.phase === 'hin' ? A.von : A.nach; return P.pos.y < -4 ? s : o.eingang(s); }
        for (const S of A.sperren) if (S.da && !S.weg && S.ort) return S.ort; return A.wagen.mesh.position;
      },
      /* Alles zurueck: Wagen bleiben stehen, bis man weit weg ist. */
      ende() {
        if (!A) return; if (A.civ && A.civ.getragen) absetzen(); const a = A; A = null; if (a.art === 'lager') { const L = o.lager(); for (const e of a.wachen) e.storyGegner = false; if (L) L.weg(); return; } if (a.civ) { a.civ.geisel = false; if (a.civ.mitfahrt) { const m = a.civ.mitfahrt; a.civ.mitfahrt = null; o.ziviRaus(a.civ, m.mesh.position, m.mesh.rotation.y); } } freigeben(a.art === 'rtw' ? a.wagen : null); for (const j of a.jaeger || []) freigeben(j);
        for (const S of a.sperren || []) if (S.gang) for (const e of S.gang.enemies) e.bewacht = null; if (koffer && a.art === 'kuehl') { koffer.visible = false; o.szene.remove(koffer); }
        const b = a.art === 'rtw' && a.wagen.mesh.userData.blaulicht; if (b) for (const k of b.children) k.visible = false;
      },
      kandidat, weg, strecke, bei, o
    };
    return aus;
  };
})();
