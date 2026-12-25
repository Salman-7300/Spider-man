/* ======================= Der Helfer im Bosskampf =======================
   Ein zweiter Held kommt dazu, kaempft mit und bleibt bis zum Sieg:
   Kapitel 1, ORKAN gegen den ENFORCER (Mission 7 in game.js).

   Ablauf: kommt mit einem Blitz an, haelt Abstand zum Boss, wirft den
   Speer, ruft Blitze und raeumt Handlanger weg. Ist der Boss fast am
   Ende, bietet er den gemeinsamen Schlag an (Taste C).                   */
(function () {
  'use strict';
  window.CITY_HELFER = function (T, o) {
    const p = o.player, G = o.enemies, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => Math.max(a, Math.min(b, v)), wahl = (l) => l[Math.floor(Math.random() * l.length)];
    const S = { an: null, zaehler: { kam: 0, angriffe: 0, schaden: 0, gemeinsam: 0, ging: 0 } }; const figuren = {}, tmp = V(), tmp2 = V();
    const lebt = (e) => e && !e.dead && e.pos && G.indexOf(e) >= 0, mitte = (e) => V(e.pos.x, e.pos.y + 1.15 * ((e.typ && e.typ.groesse) || 1), e.pos.z);

    /* ---- Sprechzeile unten: Name, Text, der Reihe nach ---- */
    let zeile = null, zeileT = 0; const reihe = [];
    S.sage = function (name, farbe, text, dauer, stumm) { reihe.push({ name, farbe, text, stumm, dauer: dauer || 1.6 + text.length * .055 }); };
    /* Spruch des gespielten Helden: nur, wenn gerade niemand sonst redet */
    S.zeige = function (name, farbe, text, dauer) { if (reihe.length || zeileT > 0) return false; S.sage(name, farbe, '„' + text + '“', dauer, true); zeileT = -1; return true; };
    function redeTakt(dt) {
      if (typeof document === 'undefined') return; if (zeileT > 0) { zeileT -= dt; if (zeileT <= 0 && zeile) zeile.style.opacity = 0; return; } if (zeileT > -.25) { zeileT -= dt; return; }
      const r = reihe.shift(); if (!r) return; if (!zeile) { zeile = document.createElement('div'); zeile.id = 'heldRede'; zeile.innerHTML = '<b></b><span></span>'; (document.getElementById('hud') || document.body).appendChild(zeile); }
      zeile.children[0].textContent = r.name; zeile.children[0].style.color = r.farbe; zeile.style.borderColor = r.farbe; zeile.children[1].textContent = r.text; zeile.style.opacity = 1; zeileT = r.dauer; if (!r.stumm && o.sprich) zeileT = Math.max(zeileT, o.sprich(r.name, r.text) + .5);
    }
    const TEXT = { orkan: { name: 'ORKAN', farbe: '#c9b5ff', kommt: ['„Der Große gehört nicht dir allein.“', '„Orkan. Reden können wir später.“'], halb: ['„Er wankt. Nicht nachlassen!“'], jetzt: ['„Jetzt. Zusammen!“'], sieg: ['„Nicht schlecht für jemanden, der an Fäden hängt.“', '„Dein Turm hat Platz für zwei. Ich komme vorbei.“'] },
      sehne: { name: 'SEHNE', farbe: '#b6ff5a', kommt: ['„Er blinzelt immer, bevor er verschwindet.“', '„Sehne. Ich halte dir den Rücken frei.“'], halb: ['„Noch zwei, drei gute Treffer!“'], jetzt: ['„Halt ihn still. Jetzt!“'], sieg: ['„Du bist laut. Aber du triffst.“', '„Ich nehme das Zimmer mit der besten Sicht.“'] } };
    /* Wie es aussieht, wenn der Helfer kommt, springt und zuschlaegt */
    const BILD = {
      orkan: {
        auftritt(F, m) { const K = F.K; K.vomHimmel(m, 0, null); K.blitz(V(m.x - 4, m.y + 44, m.z + 3), m, .36, .45, 5, .75); K.A.welle(F.pos, 7, .8); }, sprung(F, von, nach) { F.K.blitz(von, nach, .16, .3, 3, .9); }, streut(F, von, nach) { F.K.blitz(von, nach, .07, .22, 1); },
        hilft(F, m) { F.K.blitz(hand(F), m, .13, .26, 2); F.K.A.kugel(m, 1.6, .7); }, finale(F, m, b) { const K = F.K; K.vomHimmel(m, 0, null); K.blitz(V(m.x + 3, m.y + 40, m.z - 2), m, .42, .5, 5, .7); K.A.kugel(m, 4, .9); K.A.welle(b, 9, .8); }, weg(F, m) { F.K.vomHimmel(m, 0, null); F.K.blitz(V(m.x + 2, m.y + 50, m.z), m, .34, .45, 4, .75); } },
      sehne: {
        auftritt(F) { F.K.helferin.auftritt(F.pos.clone()); }, sprung(F, von, nach) { F.K.helferin.sprung(von, nach); }, streut(F, von, nach) { F.K.A.spritzer(nach, 6, 6, .035); },
        hilft(F, m) { F.zielE = F.boss; F.K.helferin.zielSchuss(F.boss, () => {}, false); F.K.A.kugel(m, 1.3, .6); }, finale(F, m, b) { F.K.helferin.finale(m, b); }, weg(F) { F.K.helferin.abgang(F.pos.clone()); } }
    };
    const bild = (F) => BILD[F.id] || BILD.orkan, waffeBauen = (K) => K.speerBauen ? K.speerBauen() : K.bogenBauen();
    const spricht = (l) => { const t = TEXT[S.an.id]; for (const z of l) S.sage(t.name, t.farbe, z); };

    /* ---- Herbeirufen ---- */
    S.rufe = function (id, boss) {
      if (S.an || !boss || boss.dead) return false; const K = o.kraft(id); if (!K) return false;
      const w = Math.random() * 6.28; let ort = null; for (let i = 0; i < 10 && !ort; i++) { const a = w + i * .63, x = boss.pos.x + Math.sin(a) * 5, z = boss.pos.z + Math.cos(a) * 5, y = o.boden(x, z, boss.pos.y + 1); if (Math.abs(y - boss.pos.y) < 1.2 && o.frei(boss.pos.x, boss.pos.y + 1, boss.pos.z, x, y + 1, z)) ort = V(x, y, z); } ort = ort || boss.pos.clone().add(V(0, 0, 4));
      const F = S.an = { id, K, boss, z: 'laedt', t: 0, pos: ort, vel: V(), radius: .42, onGround: true, ry: 0, naechster: 2.2, seite: Math.random() < .5 ? 1 : -1, seiteT: 3, v: null, halb: false, anim: 'idle', speerT: 0 };
      const da = (v) => { if (S.an !== F) return; F.v = v; if (!v) { S.an = null; return; } F.z = 'kommt'; F.t = 0; F.ein = false; v.root.visible = false; };
      if (figuren[id]) da(figuren[id]); else o.figur(id).then((v) => { figuren[id] = v; da(v); }).catch(() => { S.an = null; }); return true;
    };
    /* Fuer Filmszenen (film.js): Figur vorher holen, danach uebernehmen */
    S.lade = (id) => { if (!figuren[id]) o.figur(id).then((v) => { if (v) { figuren[id] = v; if (!S.an) v.root.visible = false; } }).catch(() => {}); };
    S.figur = (id) => figuren[id] || null;
    S.uebernimm = function (id, boss, ort, blick) { const K = o.kraft(id), v = figuren[id]; if (!K || !v) return false; if (S.an) S.geh(); S.an = { id, K, boss, z: 'kampf', t: 0, pos: ort.clone(), vel: V(), radius: .42, onGround: true, ry: blick || 0, naechster: 1.2, seite: 1, seiteT: 3, v, halb: true, anim: 'idle', speerT: 0, ein: true }; v.root.visible = true; S.zaehler.kam++; return true; };
    S.nachFinale = function (ort, blick) { const F = S.an; if (!F) return; if (ort) F.pos.copy(ort); F.ry = blick || F.ry; F.z = 'sieg'; F.t = 3.4; F.vel.set(0, 0, 0); F.wurf = null; F.spaeter = null; reihe.length = 0; };
    S.geh = function () { const F = S.an; if (F && F.z !== 'weg') { F.z = 'weg'; F.t = 0; } };

    /* ---- Schaden ueber die Kraft des Helfers, ohne den Spieler zu zaehlen ---- */
    function trifft(e, dmg, stoss) { if (!lebt(e)) return; o.brichAb(e); const K = S.an.K; K.A.schaden(e, e.boss ? Math.min(dmg, Math.max(0, e.hp - e.hpMax * .12)) : dmg, 'kick'); S.zaehler.schaden += dmg; if (!e.boss && stoss) { const d = tmp.set(e.pos.x - S.an.pos.x, 0, e.pos.z - S.an.pos.z).normalize(); K.A.stosse(e, d.x, d.z, stoss, 5); } else e.staggerT = Math.max(e.staggerT || 0, .7); }
    const hand = (F, s) => { const kn = F.v.knochen, h = kn && (s === 'L' ? kn.lefthand || kn.leftforearm : kn.righthand || kn.rightforearm); return h ? h.getWorldPosition(V()) : V(F.pos.x, F.pos.y + 1.3, F.pos.z); };
    /* Der Lichtpfeil holt SCHATTEN aus dem Boden oder aus der Dunkelheit */
    function licht(F) {
      const R = o.reich && o.reich(), b = F.boss; if (!R || R.an !== b || b.dead || (F.lichtCd || 0) > 0 || !(b.unsichtbar || R.finster > .2 || b.reich.z === 'steht' && Math.random() < .5)) return false; F.lichtCd = R.finster > .2 ? 12 : 9; F.ry = Math.atan2(b.pos.x - F.pos.x, b.pos.z - F.pos.z); F.zielE = null; F.zielF = V(b.pos.x, b.pos.y + .3, b.pos.z); if (!F.lichtN || Math.random() < .5) S.sage(TEXT.sehne.name, TEXT.sehne.farbe, F.lichtN ? '„Licht!“' : '„Ich mache dir Licht. Dann schlag zu!“'); F.lichtN = (F.lichtN || 0) + 1;
      F.K.helferin.schuetze.schuss({ d: .30, eile: 1.7, kant: .15, halt: .45, fn: (h) => { const f = V(b.pos.x, b.pos.y + .2, b.pos.z), l = h.distanceTo(f); F.K.helferin.pfeil(h, f, { art: 'normal', dmg: 0, tempo: 92, fall: 0, durch: 9, treffer: () => {} }); F.K.helferin.klang.schuss(.8); F.spaeter = { t: Math.min(.5, l / 92), f: () => { F.K.A.kugel(V(b.pos.x, b.pos.y + .8, b.pos.z), 4.2, 1.1); F.K.A.welle(b.pos, 13, .7); F.K.A.spritzer(V(b.pos.x, b.pos.y + .5, b.pos.z), 26, 10, .06); F.K.helferin.klang.schock(); if (R.enthuelle()) S.zaehler.licht = (S.zaehler.licht || 0) + 1; F.zielF = null; } }; } }); S.zaehler.angriffe++; return true;
    }
    function angriff(F) {
      if (F.id === 'sehne' && licht(F)) return;
      const nah = G.filter((e) => lebt(e) && !e.boss && !e.gehalten && e.pos.distanceTo(F.pos) < 15), e = nah.length && Math.random() < .45 ? wahl(nah) : F.boss; if (!lebt(e) || e.unsichtbar) return; S.zaehler.angriffe++; F.ry = Math.atan2(e.pos.x - F.pos.x, e.pos.z - F.pos.z); const a = Math.random();
      if (F.id === 'sehne') {                                          // schiesst, oft doppelt; wird es eng, springt sie weg
        const eng = G.some((q) => lebt(q) && q.pos.distanceTo(F.pos) < 2.6); if (eng || a < .16) { const w = Math.atan2(F.pos.x - e.pos.x, F.pos.z - e.pos.z) + (Math.random() - .5) * 1.6, x = e.pos.x + Math.sin(w) * 7.5, z = e.pos.z + Math.cos(w) * 7.5, y = o.boden(x, z, e.pos.y + 1); if (Math.abs(y - e.pos.y) < 1.2 && o.frei(e.pos.x, e.pos.y + 1, e.pos.z, x, y + 1, z)) { bild(F).sprung(F, V(F.pos.x, F.pos.y + 1, F.pos.z), V(x, y + 1, z)); F.pos.set(x, y, z); F.ry = Math.atan2(e.pos.x - x, e.pos.z - z); } }
        const stark = a > .66, los = (st, dann) => { if (!lebt(e) || S.an !== F) return; F.zielE = e; F.K.helferin.zielSchuss(e, () => { trifft(e, st ? (e.boss ? 34 : 60) : (e.boss ? 16 : 24), st ? 11 : 6); }, st); if (dann) F.spaeter = { t: .46, f: dann }; }; if (stark) los(true); else los(false, () => los(false, a < .36 ? () => los(false) : null)); return;
      }
      if (a < .45) { F.wurf = { e, t: 0, ab: false }; F.v.attackOneShot && F.v.attackOneShot(0, 'wurf', .7); }
      else if (a < .8) { F.v.attackOneShot && F.v.attackOneShot(0, 'uppercut', .8); F.spaeter = { t: .32, f: () => { if (lebt(e)) { F.K.vomHimmel(mitte(e), 0, null); trifft(e, e.boss ? 24 : 30, 6); } } }; }
      else { const d = tmp.set(F.pos.x - e.pos.x, 0, F.pos.z - e.pos.z).normalize(), x = e.pos.x + d.x * 1.35, z = e.pos.z + d.z * 1.35, von = V(F.pos.x, F.pos.y + 1, F.pos.z); F.K.blitz(von, V(x, e.pos.y + 1, z), .16, .28, 3, .9); F.pos.set(x, o.boden(x, z, e.pos.y + 1), z); F.K.A.kugel(V(x, F.pos.y + 1, z), 1.4, .6); F.v.attackOneShot && F.v.attackOneShot(0, 'kick', .55); F.spaeter = { t: .22, f: () => trifft(e, 22, 9) }; }
    }

    /* ---- Der gemeinsame Schlag ---- */
    S.kandidat = function () { const F = S.an; if (!F || F.z !== 'kampf' || !lebt(F.boss) || F.boss.hpMin || F.boss.hp > F.boss.hpMax * .25 || p.dead || !p.onGround || p.pos.distanceTo(F.boss.pos) > 8.5) return null; return { text: 'Gemeinsam zuschlagen!', tun: () => gemeinsam(F) }; };
    function gemeinsam(F) {
      const b = F.boss, d = tmp.set(p.pos.x - b.pos.x, 0, p.pos.z - b.pos.z); if (d.lengthSq() < .01) d.set(0, 0, 1); d.normalize(); F.z = 'zusammen'; F.t = 0; F.d = d.clone(); S.zaehler.gemeinsam++; o.brichAb(b); b.staggerT = 4; b.vel.set(0, 0, 0); p.iFrames = 4; p.attack = null; p.vel.set(0, 0, 0); p.facing = Math.atan2(-d.x, -d.z);
      const x = b.pos.x - d.x * 1.9, z = b.pos.z - d.z * 1.9; bild(F).sprung(F, V(F.pos.x, F.pos.y + 1, F.pos.z), V(x, b.pos.y + 1, z)); F.pos.set(x, o.boden(x, z, b.pos.y + 1), z); F.ry = Math.atan2(d.x, d.z); F.vonP = p.pos.clone(); F.zuP = V(b.pos.x + d.x * 1.35, p.pos.y, b.pos.z + d.z * 1.35); F.mitteX = b.pos.x; F.mitteZ = b.pos.z; F.bodenY = b.pos.y; ruhe(b.pos, 1.8); for (const e of G) if (lebt(e) && e !== b && !e.boss && !e.gehalten) { const w = e.pos.distanceTo(b.pos); if (w < 7) { const q = V(e.pos.x - b.pos.x, 0, e.pos.z - b.pos.z).normalize(); bild(F).streut(F, V(b.pos.x, b.pos.y + 1, b.pos.z), mitte(e)); F.K.A.stosse(e, q.x, q.z, 13 - w, 4.5); } } reihe.length = 0; zeileT = 0; spricht(TEXT[F.id].jetzt); o.zeitlupe(.5); F.stufe = 0; return true;
    }
    function zusammenTakt(F, dt) {
      const b = F.boss, K = F.K; F.t += dt; if (!lebt(b)) { if (b.dead) sieg(F); else S.geh(); return; } b.vel.set(0, 0, 0); b.staggerT = 2; const u = klemm(F.t / .28, 0, 1); p.pos.x = F.vonP.x + (F.zuP.x - F.vonP.x) * u; p.pos.z = F.vonP.z + (F.zuP.z - F.vonP.z) * u; p.vel.set(0, 0, 0); p.facing = Math.atan2(-F.d.x, -F.d.z);
      if (F.stufe === 0 && F.t > .22) { F.stufe = 1; o.heldSchlag('punch', .5); F.v.attackOneShot && F.v.attackOneShot(0, 'wurf', .8); } if (F.stufe === 1 && F.t > .42) { F.stufe = 2; o.schaden(b, Math.max(1, b.hp * .3), 'punch'); bild(F).hilft(F, mitte(b)); o.klang('schlag'); o.ruck(.2); o.halt(.07); o.heldSchlag('uppercut', .75); }
      if (F.stufe === 2 && F.t > .80) { F.stufe = 3; o.zeitlupe(.85); }
      if (F.stufe === 3 && F.t > .92) { F.stufe = 4; const m = mitte(b); bild(F).finale(F, m, V(b.pos.x, b.pos.y, b.pos.z)); o.staub(b.pos, 2.6); o.bruch(b.pos, 1.2); o.ruck(.5); o.halt(.12); for (const e of G.slice()) if (lebt(e) && e !== b && e.pos.distanceTo(b.pos) < 9) trifft(e, 40, 12); b.iFrames = 0; b.schutzlos = true; o.schaden(b, b.hp + 1, 'kick'); if (b.vel) b.vel.set(-F.d.x * 7, 6, -F.d.z * 7); p.iFrames = 1.6; F.nachT = 1.1; sieg(F); }
      else if (F.t > 4) { F.z = 'kampf'; F.naechster = 1.5; }
    }
    function sieg(F) { if (F.z === 'sieg' || F.z === 'weg') return; F.z = 'sieg'; F.t = 0; reihe.length = 0; spricht(TEXT[F.id].sieg); if (F.v.attackOneShot) F.spaeter = { t: 1.0, f: () => F.v.attackOneShot(0, 'jubel', 2.2) }; }

    /* ---- Je Bild ---- */
    S.takt = function (dt) {
      redeTakt(dt); const F = S.an; if (!F || F.z === 'laedt') return; if (F.lichtCd === undefined) F.lichtCd = 5; if (F.lichtCd > 0) F.lichtCd -= dt; if (o.film && o.film() && o.film().an) { if (F.speer) F.speer.visible = false; return; } const v = F.v, K = F.K; K.helfer = true; F.t += F.z === 'zusammen' ? 0 : dt;
      if (F.spaeter && (F.spaeter.t -= dt) <= 0) { const f = F.spaeter.f; F.spaeter = null; f(); }
      if (F.z === 'kommt') { if (!F.ein && F.t > .05) { F.ein = true; S.zaehler.kam++; const m = V(F.pos.x, F.pos.y + .4, F.pos.z); bild(F).auftritt(F, m); K.A.flaeche(V(m.x, m.y + .5, m.z), 5.5, 14, 11, 5.5); o.staub(F.pos, 2); o.ruck(.34); ruhe(F.boss.pos, 1.7); o.brichAb(F.boss); F.boss.staggerT = Math.max(F.boss.staggerT || 0, 1.5); p.iFrames = Math.max(p.iFrames || 0, 1.7); o.zeitlupe(.35); v.root.visible = true; v.attackOneShot && v.attackOneShot(0, 'sturzland', 1.0); F.ry = Math.atan2(F.boss.pos.x - F.pos.x, F.boss.pos.z - F.pos.z); spricht(TEXT[F.id].kommt); } if (F.t > 1.3) { F.z = 'kampf'; F.t = 0; } }
      else if (F.z === 'kampf') {
        const b = F.boss; if (!lebt(b)) { if (b.dead) sieg(F); else S.geh(); } else {
          if (!F.halb && b.hp < b.hpMax * .4) { F.halb = true; spricht(TEXT[F.id].halb); }
          const dx = F.pos.x - b.pos.x, dz = F.pos.z - b.pos.z, d = Math.hypot(dx, dz) || 1; if ((F.seiteT -= dt) <= 0) { F.seiteT = 2 + Math.random() * 3; F.seite = -F.seite; } const soll = F.id === 'sehne' ? 8.2 : 5.6, rad = klemm((soll - d) * .8, -1, 1), wx = dx / d * rad + -dz / d * .55 * F.seite, wz = dz / d * rad + dx / d * .55 * F.seite, tempo = d > 12 ? 8.5 : 4.2, ruhig = F.wurf || F.spaeter; F.vel.x += ((ruhig ? 0 : wx * tempo) - F.vel.x) * (1 - Math.exp(-dt * 6)); F.vel.z += ((ruhig ? 0 : wz * tempo) - F.vel.z) * (1 - Math.exp(-dt * 6)); const zb = Math.atan2(b.pos.x - F.pos.x, b.pos.z - F.pos.z); F.ry += Math.atan2(Math.sin(zb - F.ry), Math.cos(zb - F.ry)) * (1 - Math.exp(-dt * 8)); if ((F.naechster -= dt) <= 0 && !ruhig) { F.naechster = 2.3 + Math.random() * 1.5; angriff(F); } if (d > 26) { bild(F).sprung(F, V(F.pos.x, F.pos.y + 1, F.pos.z), V(b.pos.x + 4, b.pos.y + 1, b.pos.z)); F.pos.set(b.pos.x + 4, o.boden(b.pos.x + 4, b.pos.z, b.pos.y + 1), b.pos.z); } }
      }
      else if (F.z === 'zusammen') { F.vel.set(0, 0, 0); zusammenTakt(F, dt); }
      else if (F.z === 'sieg') { F.vel.multiplyScalar(Math.max(0, 1 - dt * 6)); const zb = Math.atan2(p.pos.x - F.pos.x, p.pos.z - F.pos.z); F.ry += Math.atan2(Math.sin(zb - F.ry), Math.cos(zb - F.ry)) * (1 - Math.exp(-dt * 4)); if (F.t > 7.5) S.geh(); }
      else if (F.z === 'weg') { if (!F.fort) { F.fort = true; const m = V(F.pos.x, F.pos.y + .8, F.pos.z); bild(F).weg(F, m); o.ruck(.15); S.zaehler.ging++; } v.root.visible = false; speerWeg(F); K.helfer = false; S.an = null; if (o.gegangen) o.gegangen(F.id); return; }
      /* Wurf: Speer fliegt hin und kommt zurueck */
      const W = F.wurf; if (W) { W.t += dt; if (!F.speer) { F.speer = K.speerBauen(); K.A.g.add(F.speer); } if (!W.ab && W.t > .26) { W.ab = true; W.p = hand(F); W.q = 0; } if (W.ab) { const zu = W.q < 1 ? (lebt(W.e) ? mitte(W.e) : W.z || W.p) : hand(F); W.z = W.q < 1 ? zu : W.z; const d = tmp2.copy(zu).sub(W.p), l = d.length(), s = Math.min(l, (W.q < 1 ? 46 : 60) * dt); if (l > .01) { d.multiplyScalar(1 / l); W.p.addScaledVector(d, s); F.speer.quaternion.setFromUnitVectors(tmp.set(0, 1, 0), d); } F.speer.position.copy(W.p); if (l < .9) { if (W.q < 1) { W.q = 1; if (lebt(W.e)) { trifft(W.e, W.e.boss ? 26 : 32, 10); K.A.kugel(W.p, 1.3, .7); K.A.spritzer(W.p, 10, 7); o.klang('treffer'); } } else F.wurf = null; } } }
      if (F.speer && !F.wurf) { const kn = v.knochen; if (kn && kn.spine2 && kn.hips) { const a = kn.spine2.getWorldPosition(V()), b = kn.hips.getWorldPosition(V()), u = V().copy(a).sub(b).normalize(), f = V(Math.sin(F.ry), 0, Math.cos(F.ry)), l = V(Math.cos(F.ry), 0, -Math.sin(F.ry)); F.speer.position.copy(a).addScaledVector(f, -.215); F.speer.quaternion.setFromUnitVectors(V(0, 1, 0), u.addScaledVector(l, -.62).normalize()); } } if (!F.speer && F.ein && !K.helferin) { F.speer = waffeBauen(K); K.A.g.add(F.speer); } if (F.speer) F.speer.visible = v.root.visible;
      /* bewegen */
      const y0 = F.pos.y; F.vel.y -= 24 * dt; F.pos.addScaledVector(F.vel, dt); F.onGround = false; o.koerper(F, y0); const y = o.boden(F.pos.x, F.pos.z, y0 + .5); if (F.pos.y <= y) { F.pos.y = y; F.vel.y = 0; F.onGround = true; }
      const h = Math.hypot(F.vel.x, F.vel.z); F.anim = h > 5 ? 'run' : h > .5 ? 'walk' : F.z === 'kampf' ? 'kampfstand' : 'idle'; v.root.position.copy(F.pos); v.root.rotation.set(0, F.ry, 0); if (F.ein) v.play(F.anim, { speed: h, speed01: klemm(h / 7, 0, 1), t: o.zeit(), phase: 1.3 }, dt);
      /* Die Schuetzin haelt und spannt ihren Bogen selbst (bogen.js) */
      if (K.helferin && F.ein && v.root.visible) { const e = lebt(F.zielE) ? F.zielE : F.boss, ziel = F.zielF || (lebt(e) && !e.unsichtbar ? mitte(e) : F.letztZ); if (ziel) F.letztZ = ziel.clone(); K.helferin.bild(dt, v, { yaw: F.ry, pos: F.pos, ziel, kampf: F.z === 'kampf' || F.z === 'zusammen', inHand: F.z !== 'weg', tempo: h, boden: F.onGround, bodenY: (x, z, y) => o.boden(x, z, y + .5) }); if (ziel && (F.K.helferin.schuetze.auftrag || F.K.helferin.schuetze.halt > .1)) F.ry += Math.atan2(Math.sin(Math.atan2(ziel.x - F.pos.x, ziel.z - F.pos.z) - F.ry), Math.cos(Math.atan2(ziel.x - F.pos.x, ziel.z - F.pos.z) - F.ry)) * (1 - Math.exp(-dt * 14)); }
    };
    function speerWeg(F) { if (F.speer) { F.speer.visible = false; if (F.speer.parent) F.speer.parent.remove(F.speer); F.speer = null; } }
    /* ---- Zwei kurze Einstellungen: Ankunft und gemeinsamer Schlag ----
       Gleitet hinein und wieder hinaus; die normale Kamera laeuft darunter weiter. */
    const kp = V(), kz = V(), M = new T.Matrix4(), q1 = new T.Quaternion(); let kamG = 0, kamS = 0, kamF = 46;
    function freieSeite(z, a, b, begrenze) { const x = a.clone(), y = b.clone(); return begrenze(z, x) >= begrenze(z, y) ? 1 : -1; }
    S.kamera = function (cam, begrenze, dt) {
      const F = S.an; let an = false;
      if (F && F.v && o.kraft2() > .2 && !p.dead) {
        if (F.z === 'kommt' && F.ein) {
          an = true; const u = klemm(F.t / 1.3, 0, 1); let dx = p.pos.x - F.pos.x, dz = p.pos.z - F.pos.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (!kamS) kamS = freieSeite(V(F.pos.x, F.pos.y + 1.3, F.pos.z), V(F.pos.x + dx * 4 - dz * 2, F.pos.y + 1.2, F.pos.z + dz * 4 + dx * 2), V(F.pos.x + dx * 4 + dz * 2, F.pos.y + 1.2, F.pos.z + dz * 4 - dx * 2), begrenze);
          const w = 5.4 - u * 1.5, s = 1.9 * kamS; kz.set(F.pos.x, F.pos.y + 1.45 - u * .15, F.pos.z); kp.set(F.pos.x + dx * w - dz * s, F.pos.y + .75 + u * .5, F.pos.z + dz * w + dx * s); kamF = 50 - u * 6;
        } else if (F.z === 'zusammen' || F.z === 'sieg' && F.nachT > 0) {
          an = true; const b = F.boss.pos, d = F.d, y = F.bodenY; kz.set(F.mitteX, y + 1.35, F.mitteZ); if (!kamS) kamS = freieSeite(kz, V(b.x - d.z * 5, y + 1.4, b.z + d.x * 5), V(b.x + d.z * 5, y + 1.4, b.z - d.x * 5), begrenze);
          const u = klemm(F.t / .9, 0, 1), aus = F.z === 'sieg' ? klemm((1.1 - F.nachT) / 1.1, 0, 1) : 0, w = 4.3 - u * .5 + aus * 1.9; kp.set(F.mitteX - d.z * w * kamS + d.x * .9, y + 1.25 + aus * .5, F.mitteZ + d.x * w * kamS + d.z * .9); kz.y += aus * .5; kamF = 50 + aus * 6;
        }
      }
      if (F && F.nachT > 0) F.nachT -= dt; kamG = klemm(kamG + (an ? dt / .22 : -dt / .38), 0, 1); if (kamG <= 0) { kamS = 0; return; }
      if (an) begrenze(kz.clone(), kp); const g = kamG * kamG * (3 - 2 * kamG); cam.position.lerp(kp, g); M.lookAt(kp, kz, V(0, 1, 0)); q1.setFromRotationMatrix(M); cam.quaternion.slerp(q1, g); cam.fov += (kamF - cam.fov) * g; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      if (g > .5) for (const e of G) { const w = e.visual && e.visual.root; if (!w || !w.visible || e === F?.boss) continue; const zx = kz.x - cam.position.x, zz = kz.z - cam.position.z, ax = e.pos.x - cam.position.x, az = e.pos.z - cam.position.z, u = klemm((ax * zx + az * zz) / (zx * zx + zz * zz || 1), 0, .8); if (Math.hypot(ax - zx * u, az - zz * u) < .9) { w.visible = false; o.versteckt.add(w); } }
    };
    const ruhe = (z, w) => { for (const e of G) if (lebt(e) && e !== S.an.boss && e.pos.distanceTo(z) < 16) { o.brichAb(e); e.staggerT = Math.max(e.staggerT || 0, w); } };
    S.beschaeftigt = () => !!(S.an && S.an.z === 'zusammen'); return S;
  };
})();
