/* ======================= Helden auf Zuruf =======================
   In der freien Stadt kommt ein freigeschalteter Held auf Tastendruck dazu
   (U). Ablauf, Bewegung und Sprechzeile stehen in helfer.js; hier steht, was
   SALTO, KOBALT und BASALT als Mitstreiter anders machen als ORKAN und SEHNE,
   dazu die Auswahl am unteren Bildrand.

   SALTO springt am Netz von Gegner zu Gegner, wickelt ein, schlaegt schnell.
   KOBALT schwebt ueber dem Kampf und schiesst.
   BASALT springt mitten hinein und laesst den Boden beben.

   window.CITY_GEFAEHRTE(T, o, H) -> { BILD, TEXT, kraft }  (H: Werkzeug aus helfer.js)
   window.CITY_RUFRAD(o) -> { taste, takt, stand } */
(function () {
  'use strict';
  window.CITY_GEFAEHRTE = function (T, o, H) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => v < a ? a : v > b ? b : v, zu = () => Math.random() * 2 - 1, p = o.player, S = o.SFX, { trifft, hand, mitte, lebt } = H;
    const FARBE = { haupt: ['Salto', 0x9ff4ec, 0x1c8f88], kobalt: ['Kobalt', 0xffd9a0, 0xff8a1e], basalt: ['Basalt', 0xffb07a, 0xc2461a] }, KRAFT_ = {};
    /* Jeder bekommt sein eigenes Licht und dieselben Griffe wie die Kraefte der spielbaren Helden */
    const kraft = (id) => { if (KRAFT_[id]) return KRAFT_[id]; const f = FARBE[id]; if (!f) return null; const A = window.CITY_KRAFT(T, o.kraftWerkzeug, { name: 'Gefaehrte_' + f[0], hell: f[1], tief: f[2], teilchen: 150 }); return KRAFT_[id] = { A, eigen: true, takt: (dt, da) => A.takt(dt, da) }; };

    /* ---- Ein Satz durch die Luft, am Ende passiert etwas ---- */
    function satz(F, nach, d, hoch, danach, dreh) { F.bahn = { von: F.pos.clone(), nach: nach.clone(), t: 0, d, hoch, danach, dreh: dreh || 0 }; F.vel.set(0, 0, 0); }
    /* Neben einem Ziel, von wo er gerade kommt */
    function neben(F, e, ab) { const dx = F.pos.x - e.pos.x, dz = F.pos.z - e.pos.z, l = Math.hypot(dx, dz) || 1, x = e.pos.x + dx / l * ab, z = e.pos.z + dz / l * ab; return V(x, o.boden(x, z, e.pos.y + 1), z); }
    const folge = (F, l) => { F.folge = l.map(([t, f]) => ({ t, f })); };
    const blickAuf = (F, e) => { F.ry = Math.atan2(e.pos.x - F.pos.x, e.pos.z - F.pos.z); };
    const stoss = (F, e, art, d, dmg, kraft_) => { if (!lebt(e)) return; blickAuf(F, e); F.v.attackOneShot && F.v.attackOneShot(0, art, d); };

    /* ---- Lichtstrahlen fuer KOBALT ---- */
    const strahlen = []; function strahl(a, b, dick) {
      let q = strahlen.find((s) => s.t <= 0); if (!q) { if (strahlen.length > 7) q = strahlen[0]; else { const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 7, 1, true), new T.MeshBasicMaterial({ color: 0xffb45c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 7; kraft('kobalt').A.g.add(m); strahlen.push(q = { m, t: 0 }); } }
      const d = b.clone().sub(a), l = d.length() || .01; q.m.position.copy(a).addScaledVector(d, .5); q.m.quaternion.setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / l)); q.m.scale.set(dick, l, dick); q.dick = dick; q.t = .13; q.m.visible = true;
    }
    const raketen = [];
    function rakete(von, e) { raketen.push({ p: von.clone(), e, z: mitte(e), v: V(zu() * 5, 7 + Math.random() * 3, zu() * 5), t: 0 }); }
    function kobaltTakt(dt) {
      const A = kraft('kobalt').A; for (const q of strahlen) if (q.t > 0) { q.t -= dt; const u = Math.max(0, q.t / .13); q.m.material.opacity = u; q.m.scale.x = q.m.scale.z = q.dick * (.4 + .6 * u); if (q.t <= 0) q.m.visible = false; }
      for (let i = raketen.length - 1; i >= 0; i--) { const r = raketen[i]; r.t += dt; if (lebt(r.e)) r.z = mitte(r.e); const d = r.z.clone().sub(r.p), l = d.length() || .01; r.v.lerp(d.multiplyScalar(26 / l), Math.min(1, dt * (2 + r.t * 9))); r.p.addScaledVector(r.v, dt); A.funke(r.p, V(zu() * .5, zu() * .5, zu() * .5), .10, .35, [.7, .62, .55], true, 0); A.funke(r.p, V(), .09, .10, [1, .75, .35]);
        if (l < 1 || r.t > 2.2) { raketen.splice(i, 1); A.kugel(r.p, 2.1, .9); A.spritzer(r.p, 16, 7, .05); if (S.ton) S.ton('knall', { v: .34, rate: 1.25 }); A.flaeche(V(r.p.x, r.p.y, r.p.z), 2.6, 16, 8, 5); o.ruck(.08); } }
    }

    const SCHWEBT = { h: [0, 0, 1.02, .05, 0, 0], s: [.04, 0, 0], k: [-.04, 0], kopf: [-.04, 0], hl: [.14, .40, .98], hr: [.14, -.40, .98], fl: [-.12, .13, .10, .55], fr: [-.26, -.12, .22, .75] }, P = {};
    const BILD = {
      /* ================= SALTO ================= */
      haupt: { abstand: 3.4, tempo: 6.2,
        auftritt(F, m) { const h = V(m.x + zu() * 5, m.y + 17, m.z + zu() * 5); o.faden(V(m.x, m.y + 1.8, m.z), h); F.K.A.welle(F.pos, 3.4, .5); S.thwip && S.thwip(); },
        sprung(F, von, nach) { o.faden(hand(F), V(nach.x, nach.y + 9, nach.z)); S.thwip && S.thwip(); }, streut(F, von, nach) { o.faden(von, nach); }, weg(F, m) { o.faden(V(m.x, m.y + 1, m.z), V(m.x + zu() * 8, m.y + 22, m.z + zu() * 8)); S.thwip && S.thwip(); }, hilft(F, m) { F.K.A.spritzer(m, 10, 6); }, finale(F, m, b) { F.K.A.kugel(m, 2.4, .8); F.K.A.welle(b, 6, .6); },
        angriff(F, e) {
          const a = Math.random(), A = F.K.A;
          if (a < .42) {                                              // am Netz heran, Tritt im Flug
            o.faden(hand(F), mitte(e)); S.thwip && S.thwip(); blickAuf(F, e); F.v.attackOneShot && F.v.attackOneShot(0, 'kick', .55); satz(F, neben(F, e, 1.15), .30, 1.1, () => { if (lebt(e)) { trifft(e, e.boss ? 20 : 28, 10); A.kugel(mitte(e), .9, .6); S.kick && S.kick(); o.ruck(.10); } }); return .9; }
          if (a < .74) {                                              // drei schnelle Schlaege
            satz(F, neben(F, e, 1.05), .22, .35, () => { folge(F, [[0, () => stoss(F, e, 'punch', .30)], [.12, () => { trifft(e, 11, 1); S.punch && S.punch(); }], [.28, () => stoss(F, e, 'punch2', .30)], [.40, () => { trifft(e, 11, 1); S.punch && S.punch(); }], [.56, () => stoss(F, e, 'uppercut', .5)], [.74, () => { trifft(e, 18, 9); if (lebt(e)) A.kugel(mitte(e), 1, .6); S.wucht ? S.wucht(.7) : S.kick && S.kick(); o.ruck(.12); }]]); }); return 1.5; }
          blickAuf(F, e); F.v.attackOneShot && F.v.attackOneShot(0, 'wurf', .45);      // einwickeln
          folge(F, [[.16, () => { if (lebt(e)) { o.faden(hand(F), mitte(e)); S.web && S.web(); o.netz(e); } }], [.38, () => { if (lebt(e)) { o.faden(hand(F, 'L'), mitte(e)); o.netz(e); } }]]); return .9;
        } },
      /* ================= KOBALT ================= */
      kobalt: { abstand: 6.4, tempo: 7, flieg: 3.4,
        auftritt(F, m) { for (let i = 0; i < 26; i++) F.K.A.funke(V(m.x + zu() * .4, m.y + 6 + i * .35, m.z + zu() * .4), V(zu(), 2, zu()), .16, .5 + i * .02, [.8, .7, .6], true, 0); F.K.A.welle(V(F.pos.x, o.boden(F.pos.x, F.pos.z, F.pos.y + 1), F.pos.z), 4, .5); if (S.ton) S.ton('wuschgross', { v: .4, rate: .7 }); },
        sprung() {}, streut(F, von, nach) { strahl(von, nach, .05); }, weg(F, m) { for (let i = 0; i < 30; i++) F.K.A.funke(V(m.x, m.y + i * .6, m.z), V(zu() * 1.5, -3, zu() * 1.5), .18, .6, [1, .72, .4], i % 2 === 0, 0); if (S.ton) S.ton('wuschgross', { v: .4, rate: .8 }); }, hilft(F, m) { strahl(hand(F), m, .10); F.K.A.kugel(m, 1.4, .8); }, finale(F, m, b) { F.K.A.kugel(m, 3.4, .9); F.K.A.welle(b, 8, .7); strahl(hand(F), m, .2); },
        angriff(F, e) {
          const a = Math.random(), A = F.K.A, schuss = (s, dmg) => { if (!lebt(e)) return; const h = hand(F, s), m = mitte(e); blickAuf(F, e); F.arm = { ort: m, s, t: .3 }; strahl(h, m, .055); A.kugel(m, .55, .7); A.spritzer(m, 5, 5, .035); trifft(e, dmg * .7, 3); if (S.ton) S.ton('knall', { v: .16, rate: 2.2 }); else S.tone && S.tone(880, .09, 'square', .05, .5); };
          if (a < .56) { folge(F, [[.10, () => schuss('R', 11)], [.27, () => schuss('L', 11)], [.44, () => schuss('R', 13)]]); return 1.0; }
          if (a < .84) { folge(F, [[.12, () => { if (lebt(e)) { rakete(V(F.pos.x, F.pos.y + 1.5, F.pos.z), e); S.swoosh && S.swoosh(); } }], [.26, () => { const n = A.nah(e.pos, 9, new Set([e])) || e; if (lebt(n)) rakete(V(F.pos.x, F.pos.y + 1.5, F.pos.z), n); }]]); return 1.2; }
          const oben = F.pos.clone(); satz(F, neben(F, e, 1.1).add(V(0, .1, 0)), .30, .2, () => { if (lebt(e)) { F.v.attackOneShot && F.v.attackOneShot(0, 'punch3', .4); trifft(e, e.boss ? 26 : 32, 13); A.kugel(mitte(e), 1.5, .9); o.ruck(.18); S.wucht ? S.wucht(.8) : S.kick && S.kick(); } folge(F, [[.34, () => satz(F, oben, .5, .8)]]); }); return 1.6;
        },
        pose(F, dt) {
          const y = F.ry, l = Math.hypot(F.vel.x, F.vel.z), vor = klemm((F.vel.x * Math.sin(y) + F.vel.z * Math.cos(y)) / 9, -.6, 1); Object.assign(P, SCHWEBT); P.h = [0, 0, 1.02 + Math.sin(o.zeit() * 2.3) * .03, .05 + vor * .5, 0, 0]; P.k = P.kopf = [-.04 - vor * .4, 0];
          if (F.arm && F.arm.t > 0) { F.arm.t -= dt; const q = F.arm.ort, dx = q.x - F.pos.x, dy = q.y - F.pos.y - 1.42, dz = q.z - F.pos.z, L = Math.hypot(dx, dy, dz) || 1, i = F.arm.s === 'L' ? 1 : -1; P[i > 0 ? 'hl' : 'hr'] = [(dx * Math.sin(y) + dz * Math.cos(y)) / L * .6, i * .19 + (dx * Math.cos(y) - dz * Math.sin(y)) / L * .6, 1.42 + dy / L * .6]; }
          F.v.marionette(P, F.pos, y, 1); const kn = F.v.knochen; for (const f of ['leftfoot', 'rightfoot']) if (kn[f] && Math.random() < .8) { const q = kn[f].getWorldPosition(V()); F.K.A.funke(q, V(zu() * .5, -4.5 - l * .1, zu() * .5), .10, .16, [1, .66, .28], false, 0); }
        }, takt: kobaltTakt },
      /* ================= BASALT ================= */
      basalt: { abstand: 3.6, tempo: 4.6,
        auftritt(F, m) { const b = F.pos; F.K.A.welle(b, 8, .7); o.bruch(b, 1.3); o.staub(b, 3.4); o.ruck(.5); A_steine(F, 22, 7); if (S.ton) S.ton('knall', { v: .5, rate: .55 }); },
        sprung(F, von, nach) { o.staub(V(von.x, von.y - 1, von.z), 2); }, streut(F, von, nach) { F.K.A.spritzer(nach, 6, 6); }, weg(F, m) { o.staub(F.pos, 3); o.bruch(F.pos, .8); o.ruck(.25); A_steine(F, 12, 5); if (S.ton) S.ton('knall', { v: .3, rate: .6 }); }, hilft(F, m) { F.K.A.kugel(m, 1.8, .9); o.ruck(.25); }, finale(F, m, b) { F.K.A.kugel(m, 4, .9); F.K.A.welle(b, 10, .8); o.bruch(b, 1.5); A_steine(F, 26, 9); },
        angriff(F, e) {
          const a = Math.random(), A = F.K.A;
          if (a < .42) { satz(F, neben(F, e, 1.3), .55, 2.8, () => { const b = F.pos.clone(); A.welle(b, 5.5, .6); o.bruch(b, 1); o.staub(b, 2.6); o.ruck(.34); A_steine(F, 16, 6); if (S.ton) S.ton('knall', { v: .42, rate: .62 }); for (const q of o.enemies.slice()) if (lebt(q) && q.pos.distanceTo(b) < 4.6) trifft(q, q.boss ? 20 : 30, 9); }); return 1.6; }
          if (a < .76) { satz(F, neben(F, e, 1.15), .24, .1, () => { stoss(F, e, 'uppercut', .6); folge(F, [[.24, () => { if (lebt(e)) { trifft(e, e.boss ? 28 : 40, 16); A.kugel(mitte(e), 1.4, .8); o.ruck(.24); S.wucht ? S.wucht(1) : S.kick && S.kick(); } }]]); }); return 1.3; }
          blickAuf(F, e); F.v.attackOneShot && F.v.attackOneShot(0, 'wurf', .7); folge(F, [[.30, () => { if (lebt(e)) brocken(F, e); }]]); return 1.4;
        }, takt: brockenTakt }
    };
    function A_steine(F, n, k) { for (let i = 0; i < n; i++) F.K.A.funke(V(F.pos.x + zu() * .9, F.pos.y + .2, F.pos.z + zu() * .9), V(zu() * k * .6, 2 + Math.random() * k, zu() * k * .6), .10 + Math.random() * .12, .5 + Math.random() * .5, [.34, .30, .27], true, 11); }
    /* Ein Brocken aus dem Asphalt */
    const steine = []; let steinForm = null, steinStoff = null;
    function brocken(F, e) { if (!steinForm) { steinForm = new T.DodecahedronGeometry(.42, 0); const q = steinForm.attributes.position; for (let i = 0; i < q.count; i++) { const s = .8 + .35 * Math.abs(Math.sin(q.getX(i) * 9.1 + q.getY(i) * 7.3 + q.getZ(i) * 5.7)); q.setXYZ(i, q.getX(i) * s, q.getY(i) * s, q.getZ(i) * s); } steinForm.computeVertexNormals(); steinStoff = o.optik(() => new T.MeshStandardMaterial({ color: 0x55514d, roughness: .95 })); } const m = new T.Mesh(steinForm, steinStoff); m.castShadow = true; o.szene.add(m); steine.push({ m, e, p: hand(F), z: mitte(e), t: 0, F }); S.swoosh && S.swoosh(); }
    function brockenTakt(dt) { for (let i = steine.length - 1; i >= 0; i--) { const s = steine[i]; s.t += dt; if (lebt(s.e)) s.z = mitte(s.e); const d = s.z.clone().sub(s.p), l = d.length() || .01; s.p.addScaledVector(d, Math.min(1, 24 * dt / l)); s.m.position.copy(s.p); s.m.rotation.x += dt * 9; s.m.rotation.z += dt * 6; if (l < .7 || s.t > 2) { o.szene.remove(s.m); steine.splice(i, 1); const A = kraft('basalt').A; A.kugel(s.p, 1.2, .6); for (let k = 0; k < 12; k++) A.funke(s.p, V(zu() * 5, Math.random() * 5, zu() * 5), .11, .6, [.36, .32, .29], true, 11); if (lebt(s.e)) trifft(s.e, s.e.boss ? 22 : 32, 11); o.ruck(.16); if (S.ton) S.ton('knall', { v: .26, rate: .9 }); } } }

    /* ---- Was sie sagen. Name und Farbe kommen aus helden.js ---- */
    const TEXT = {
      haupt: { kommt: ['„Habt ihr ohne mich angefangen?“', '„Platz da, ich komme!“'], ruhig: ['„Hier ist ja gar nichts los. Schön!“'], fertig: ['„Gutes Team. Wirklich gutes Team.“'], geht: ['„Ich muss los. Mein Abendessen wird kalt!“'] },
      kobalt: { kommt: ['„Unterstützung trifft ein.“', '„Ich übernehme die Luft.“'], ruhig: ['„Keine Ziele. Ich begleite dich ein Stück.“'], fertig: ['„Sauber erledigt.“'], geht: ['„Ich fliege zurück. Der Akku ist fast leer.“'] },
      orkan: { kommt: ['„Du rufst, der Sturm kommt.“', '„Wer wagt es?“'], ruhig: ['„Kein Kampf? Dann gehen wir eben spazieren.“'], fertig: ['„Das war kaum ein Windhauch.“'], geht: ['„Ruf mich, wenn es wieder donnern soll.“'] },
      sehne: { kommt: ['„Ich war schon die ganze Zeit hier.“', '„Sag mir, wen zuerst.“'], ruhig: ['„Ruhig heute. Genau so mag ich es.“'], fertig: ['„Sechs Pfeile, sechs Treffer.“'], geht: ['„Ich bin wieder oben auf den Dächern.“'] },
      basalt: { kommt: ['„Wer hat hier Streit bestellt?“', '„Geht zur Seite. Jetzt komme ich.“'], ruhig: ['„Kein Ärger? Dann setze ich mich kurz.“'], fertig: ['„Die stehen so schnell nicht wieder auf.“'], geht: ['„Ich geh dann. Hoffentlich hält die Treppe.“'] }
    };
    return { BILD, TEXT, kraft, satz, takt(dt, aktiv) { for (const id in KRAFT_) { const da = id === aktiv, K = KRAFT_[id]; if (BILD[id].takt) BILD[id].takt(dt); K.A.takt(dt, da); } } };
  };

  /* ======================= Die Auswahl ========================
     U: letzten Helden rufen. Noch einmal U, solange die Leiste steht:
     naechster Held. Ist einer schon da, schickt U ihn wieder weg. */
  window.CITY_RUFRAD = function (o) {
    const R = { offen: 0, wahl: null, pause: {}, stand: () => ({ offen: R.offen > 0, wahl: R.wahl, pause: Object.assign({}, R.pause) }) }; let el = null, t0 = 0;
    const bereit = () => o.liste().filter((h) => !(R.pause[h.id] > 0));
    function zeichne() {
      if (typeof document === 'undefined') return; if (!el) { const s = document.createElement('style'); s.textContent = '#rufrad{position:fixed;left:50%;bottom:92px;transform:translate(-50%,8px);display:flex;gap:8px;opacity:0;transition:opacity .16s,transform .16s;pointer-events:none;z-index:31;zoom:var(--hudm,1)}#rufrad.an{opacity:1;transform:translate(-50%,0)}#rufrad div{min-width:104px;padding:8px 14px 9px;border-radius:9px;background:rgba(5,9,16,.80);border:2px solid #ffffff18;color:#aeb9c6;text-align:center;font:700 14px/1.2 system-ui,sans-serif;letter-spacing:.06em}#rufrad div small{display:block;margin-top:3px;font-weight:500;font-size:11px;letter-spacing:0;color:#8492a1}#rufrad div.w{border-color:var(--f);color:#fff;box-shadow:0 0 18px -4px var(--f)}#rufrad div.w small{color:#d7e0ea}#rufrad div.z{opacity:.5}'; document.head.appendChild(s); el = document.createElement('div'); el.id = 'rufrad'; (document.getElementById('hud') || document.body).appendChild(el); }
      el.innerHTML = o.liste().map((h) => { const p = R.pause[h.id] || 0; return '<div class="' + (h.id === R.wahl ? 'w' : '') + (p > 0 ? ' z' : '') + '" style="--f:' + h.farbe + '">' + String(h.name).replace(/[<&]/g, '') + '<small>' + (p > 0 ? 'wieder in ' + Math.ceil(p) + ' s' : h.id === R.wahl ? 'kommt gleich' : 'bereit') + '</small></div>'; }).join(''); el.className = R.offen > 0 ? 'an' : '';
    }
    R.taste = function () {
      if (o.da()) { o.wegschicken(); return; } const l = o.liste(); if (!l.length) { o.melde('Noch kann dir niemand helfen'); return; } const nein = o.nein(); if (nein) { o.melde(nein); return; } const b = bereit(); if (!b.length) { const n = l.reduce((a, h) => (R.pause[h.id] || 0) < (R.pause[a.id] || 0) ? h : a); o.melde(n.name + ' kann in ' + Math.ceil(R.pause[n.id]) + ' s wieder kommen'); R.wahl = null; R.offen = 1.4; R.nur = true; zeichne(); return; }
      R.nur = false; if (R.offen > 0 && R.wahl) { const i = b.findIndex((h) => h.id === R.wahl); R.wahl = b[(i + 1) % b.length].id; } else R.wahl = (b.find((h) => h.id === R.letzter) || b[0]).id; R.offen = b.length > 1 ? .95 : .25; zeichne();
    };
    R.takt = function (dt) {
      for (const k in R.pause) if (R.pause[k] > 0) R.pause[k] -= dt; if (R.offen <= 0) return; R.offen -= dt; if (R.offen <= 0) { if (el) el.className = ''; if (!R.nur && R.wahl && !o.nein() && !o.da()) { R.letzter = R.wahl; if (o.rufe(R.wahl)) R.pause[R.wahl] = 0; } } else if ((t0 -= dt) <= 0) { t0 = .25; zeichne(); }
    };
    R.gegangen = (id) => { R.pause[id] = o.dauer || 75; };
    return R;
  };
})();
