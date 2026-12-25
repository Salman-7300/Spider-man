/* ======================= BOLLWERK: so kaempft die schwere Ruestung =======================
   Langsam, aber jeder Treffer raeumt auf. Eigene Bilder fuer drei schwere
   Schlaege (Hammer, Schwinger, Doppelfaust in den Boden), F ist ein
   Rammstoss mit Schub, Q eine Streukanone aus beiden Faeusten. Treffer
   steckt er weg, ohne umzufallen.

   window.CITY_BOLLWERK(THREE, K, o, h) -> { folge, kick, ramme, streu, trifft, vorher, takt, nimmt }
   h: Werkzeuge aus kobalt.js (Funken, Druckwelle, Flaechenschaden ...) */
(function () {
  'use strict';
  window.CITY_BOLLWERK = function (T, K, o, h) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, zu = () => Math.random() * 2 - 1, gl = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, p = o.player, G = o.enemies, S = o.SFX;
    const B = { rammeCd: 0, streuCd: 0, r: null, q: null, zaehler: { ramme: 0, streu: 0, boden: 0, gesteckt: 0 } };

    /* ---- Bilder ---- [vorn, links, hoch], t laeuft 0..1 durch den Schlag */
    const ST = { b: 0, h: [0, 0, .87, .10, 0, 0], s: [.10, 0, 0], kopf: [-.05, 0], k: [0, 0], hl: [.28, .30, 1.14], hr: [.28, -.30, 1.14], fl: [.20, .24, .10, 0], fr: [-.24, -.25, .10, .05] }, Q = (w) => Object.assign({}, ST, w);
    const BILD = {
      hammer: [[0, ST], [.32, Q({ h: [-.06, 0, .93, -.12, -.45, 0], s: [-.14, -.38, 0], kopf: [.10, .55], hl: [.36, .26, 1.26], hr: [-.20, -.34, 1.88], fl: [.24, .22, .10, 0] })], [.56, Q({ h: [.18, 0, .77, .36, .28, 0], s: [.32, .28, 0], kopf: [-.30, -.30], hl: [-.06, .44, 1.00], hr: [.98, -.04, 1.02], fl: [.44, .22, .10, 0], fr: [-.38, -.25, .13, .55] }), 'in'], [.76, Q({ h: [.17, 0, .77, .34, .30, 0], s: [.30, .28, 0], kopf: [-.28, -.30], hl: [-.02, .44, 1.02], hr: [.86, .06, .80], fl: [.44, .22, .10, 0], fr: [-.38, -.25, .13, .55] })], [1, ST]],
      schwinger: [[0, ST], [.32, Q({ h: [-.05, 0, .86, .06, .78, 0], s: [.06, .52, 0], kopf: [0, -.95], hl: [-.32, .52, 1.22], hr: [.32, -.26, 1.28] })], [.56, Q({ h: [.15, 0, .80, .15, -.42, 0], s: [.14, -.40, 0], kopf: [-.05, .50], hl: [.92, .02, 1.34], hr: [-.12, -.46, 1.04], fl: [.40, .22, .10, 0], fr: [-.36, -.25, .13, .5] }), 'in'], [.74, Q({ h: [.13, 0, .80, .14, -.88, 0], s: [.12, -.62, 0], kopf: [-.05, .95], hl: [.52, -.62, 1.20], hr: [-.18, -.46, 1.04], fl: [.40, .22, .10, 0], fr: [-.36, -.25, .13, .5] }), 'aus'], [1, ST]],
      doppel: [[0, ST], [.34, Q({ h: [-.08, 0, .97, -.18, 0, 0], s: [-.26, 0, 0], kopf: [.10, 0], hl: [-.14, .13, 1.96], hr: [-.14, -.13, 1.96], fl: [.16, .22, .10, 0], fr: [-.20, -.24, .10, .3] })], [.52, Q({ h: [-.10, 0, .99, -.22, 0, 0], s: [-.30, 0, 0], kopf: [.12, 0], hl: [-.20, .12, 1.98], hr: [-.20, -.12, 1.98], fl: [.16, .22, .10, 0], fr: [-.20, -.24, .10, .4] })], [.68, Q({ h: [.16, 0, .64, .58, 0, 0], s: [.48, 0, 0], kopf: [-.45, 0], hl: [.74, .10, .20], hr: [.74, -.10, .20], fl: [.40, .28, .10, 0], fr: [-.36, -.29, .13, .6] }), 'in'], [.86, Q({ h: [.15, 0, .66, .54, 0, 0], s: [.44, 0, 0], kopf: [-.42, 0], hl: [.72, .11, .24], hr: [.72, -.11, .24], fl: [.40, .28, .10, 0], fr: [-.36, -.29, .13, .6] })], [1, ST]],
      stampf: [[0, ST], [.34, Q({ h: [-.08, -.03, .94, -.16, -.10, 0], s: [-.10, 0, 0], hl: [.10, .56, 1.30], hr: [.10, -.56, 1.30], fl: [-.02, .20, .10, 0], fr: [.30, -.18, .62, .1] })], [.58, Q({ h: [.10, 0, .74, .28, 0, 0], s: [.20, 0, 0], kopf: [-.25, 0], hl: [.22, .52, .92], hr: [.22, -.52, .92], fl: [-.24, .24, .11, .3], fr: [.38, -.20, .10, 0] }), 'in'], [.80, Q({ h: [.09, 0, .75, .26, 0, 0], s: [.18, 0, 0], kopf: [-.22, 0], hl: [.22, .52, .94], hr: [.22, -.52, .94], fl: [-.24, .24, .11, .3], fr: [.38, -.20, .10, 0] })], [1, ST]]
    };
    const RAMME = Q({ h: [.10, 0, .78, .50, -.60, 0], s: [.20, -.30, 0], kopf: [-.42, .55], hl: [.36, .12, 1.10], hr: [-.36, -.36, .88], fl: [.42, .16, .20, 0], fr: [-.56, -.16, .26, .95] }), HOLT = Q({ h: [-.14, 0, .74, .12, -.45, 0], s: [.14, -.25, 0], kopf: [0, .4], hl: [.30, .22, 1.10], hr: [-.20, -.40, 1.00], fl: [.26, .20, .10, 0], fr: [-.40, -.22, .11, .4] });
    const ZIELT = Q({ h: [-.05, 0, .82, .10, 0, 0], s: [.05, 0, 0], kopf: [-.05, 0], hl: [.58, .15, 1.32], hr: [.58, -.15, 1.32], fl: [.30, .25, .10, 0], fr: [-.36, -.26, .11, .2] }), RUECK = Q({ h: [-.20, 0, .84, -.08, 0, 0], s: [-.12, 0, 0], kopf: [.05, 0], hl: [.34, .24, 1.50], hr: [.34, -.24, 1.50], fl: [.28, .25, .10, 0], fr: [-.42, -.27, .11, .25] });
    const kurve = { in: (u) => u ** 2.4, aus: (u) => 1 - (1 - u) ** 3 }, weich = (u) => u * u * (3 - 2 * u), FELD = ['h', 's', 'kopf', 'hl', 'hr', 'fl', 'fr'], misch = (a, b, k) => { const P = { b: 0, k: [0, 0] }; for (const n of FELD) P[n] = a[n].map((x, j) => x + ((b[n][j] || 0) - x) * k); return P; };
    const bei = (L, t) => { let i = 0; while (i < L.length - 2 && t >= L[i + 1][0]) i++; const a = L[i], b = L[i + 1]; return misch(a[1], b[1], (kurve[b[2]] || weich)(klemm((t - a[0]) / (b[0] - a[0]), 0, 1))); };

    B.folge = [{ art: 'punch', ziel: .50, arm: 'R', duese: 'right', druck: 1.5, bild: 'hammer' }, { art: 'punch2', ziel: .50, arm: 'L', duese: 'left', druck: 1.6, bild: 'schwinger' }, { art: 'punch3', ziel: .72, arm: 'R', duese: 'right', druck: 2.4, boden: true, bild: 'doppel', finisher: true }];
    B.kick = () => ({ art: 'kick', ziel: .58, arm: 'R', druck: 1.6, bild: 'stampf', finisher: true, boden: true });

    const klang = {
      schub() { S.noise(.55, .30, 0, { tp: 1500 }); S.tone(66, .55, 'sawtooth', .20, 2.0); }, krach() { S.noise(.35, .34, 0, { tp: 820 }); S.noise(.07, .28, 2100); S.tone(46, .6, 'sine', .40, .5); S.tone(122, .18, 'square', .10, .5); },
      streu() { S.noise(.22, .42, 0, { tp: 2600 }); S.noise(.06, .30, 2600); S.tone(72, .4, 'sawtooth', .22, .4); S.tone(38, .5, 'sine', .34, .6); }, laden() { S.tone(190, .12, 'sawtooth', .05, 2.2); }, prallt() { S.noise(.05, .16, 2700); S.tone(420 + Math.random() * 240, .10, 'triangle', .06, .7); S.tone(88, .12, 'sine', .12, .7); }, leer() { S.tone(150, .08, 'square', .05, .8); }
    };

    /* ---- F: Rammstoss ---- */
    B.ramme = function () {
      if (B.r) return true; if (B.rammeCd > 0 || !p.onGround || p.dead) return false; const d = o.eingabe(), e = h.besteZiele(1, 13, .55)[0]; let x = Math.sin(p.facing), z = Math.cos(p.facing); if (e) { x = e.pos.x - p.pos.x; z = e.pos.z - p.pos.z; } else if (d) { x = d.x; z = d.z; } const l = Math.hypot(x, z) || 1; B.r = { t: 0, x: x / l, z: z / l, hat: new Set(), ab: false }; B.rammeCd = 2.8; B.zaehler.ramme++; p.attack = null; p.attackCd = Math.max(p.attackCd || 0, .75); p.facing = Math.atan2(x, z); klang.laden(); return true;
    };
    const RV = .16, RD = .46;                                        // Anlauf, Dauer des Schubs
    /* vor der normalen Bewegung: der Schub bestimmt das Tempo */
    B.vorher = function () { const r = B.r; if (!r) return; if (r.t < RV) { p.vel.x *= .3; p.vel.z *= .3; } else { const k = 1 - gl(RV + RD * .75, RV + RD, r.t) * .85; p.vel.x = r.x * 25 * k; p.vel.z = r.z * 25 * k; } p.iFrames = Math.max(p.iFrames || 0, .12); p.facing = Math.atan2(r.x, r.z); p.attackCd = Math.max(p.attackCd || 0, .1); };
    function rammeTakt(dt) {
      const r = B.r; if (!r) return; if (p.dead || !K.schwer || K.flug) { B.r = null; return; } const alt = r.t; r.t += dt;
      if (alt < RV && r.t >= RV) { klang.schub(); o.ruck(.14); o.staub(V(p.pos.x, p.pos.y, p.pos.z), 2); }
      if (r.t >= RV && r.t < RV + RD) {
        for (let i = 0; i < 3; i++) h.funke(V(p.pos.x - r.x * .35 + zu() * .2, p.pos.y + 1.15 + zu() * .25, p.pos.z - r.z * .35 + zu() * .2), V(-r.x * 12 + zu() * 2, zu() * 1.5, -r.z * 12 + zu() * 2), .12, .30, [1, .58, .18]); h.funke(V(p.pos.x, p.pos.y + .05, p.pos.z), V(-r.x * 3 + zu(), .8, -r.z * 3 + zu()), .32, .7, [.55, .52, .48], true);
        for (const e of G.slice()) { if (!h.lebt(e) || r.hat.has(e)) continue; const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, v = dx * r.x + dz * r.z, q = Math.abs(dx * r.z - dz * r.x), g = (e.typ && e.typ.groesse) || 1; if (v < -.6 || v > 1.5 * g || q > .95 * g || Math.abs(e.pos.y - p.pos.y) > 1.6) continue; r.hat.add(e); const m = V(e.pos.x, e.pos.y + 1.1, e.pos.z); o.brichAb(e); o.schaden(e, e.boss ? 62 : 46, 'kick'); h.stosse(e, r.x + (q ? (dx * r.z - dz * r.x) * r.z * .5 : 0), r.z - (dx * r.z - dz * r.x) * r.x * .5, 14, 5.4); h.blitz(m, .55, .6); h.treffLicht(m.clone(), 1.3); klang.krach(); o.ruck(.26); o.halt(.07); K.zaehler.treffer++; if (e.boss) { r.t = RV + RD; h.welle(V(e.pos.x, p.pos.y, e.pos.z), 4, .5); } }
        if (o.wagenTreffer && !r.wagen && o.wagenTreffer(V(p.pos.x + r.x, p.pos.y + .7, p.pos.z + r.z), 1.0, 1)) { r.wagen = true; klang.krach(); o.ruck(.3); r.t = RV + RD; }
        if (r.t > RV + .10 && Math.hypot(p.pos.x - (r.ax === undefined ? 1e9 : r.ax), p.pos.z - (r.az || 0)) < dt * 5) { r.t = RV + RD; klang.krach(); o.ruck(.3); h.blitz(V(p.pos.x + r.x * .7, p.pos.y + 1.2, p.pos.z + r.z * .7), .6, .6); o.staub(V(p.pos.x + r.x * .5, p.pos.y, p.pos.z + r.z * .5), 2.2); } r.ax = p.pos.x; r.az = p.pos.z;      // Wand
      }
      if (r.t > RV + RD + .26) B.r = null;
    }

    /* ---- Q: Streukanone ---- */
    B.streu = function () {
      if (B.r) return true; if (B.streuCd > 0) { klang.leer(); return true; } if (B.q) return true; const e = h.besteZiele(1, 16, .60)[0]; const kam = o.kam(); const y = e ? Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) : Math.atan2(-Math.sin(kam.gier), -Math.cos(kam.gier)); B.q = { t: 0, y, ab: false, e }; B.streuCd = 1.35; p.attack = null; p.attackCd = Math.max(p.attackCd || 0, .5); klang.laden(); return true;
    };
    function streuTakt(dt) {
      const q = B.q; if (!q) return; if (p.dead || !K.schwer) { B.q = null; return; } q.t += dt; if (!K.flug || q.t < .3) p.facing += Math.atan2(Math.sin(q.y - p.facing), Math.cos(q.y - p.facing)) * (1 - Math.exp(-dt * 22)); if (p.onGround && !K.flug) { p.vel.x *= Math.exp(-dt * 12); p.vel.z *= Math.exp(-dt * 12); }
      if (!q.ab && q.t > .15) {
        q.ab = true; B.zaehler.streu++; const f = V(Math.sin(q.y), 0, Math.cos(q.y)), l = V(f.z, 0, -f.x), a = V(p.pos.x, p.pos.y + 1.30, p.pos.z).addScaledVector(f, .62), hoehe = q.e && h.lebt(q.e) ? klemm((q.e.pos.y + 1.1 - a.y) / Math.max(2, q.e.pos.distanceTo(p.pos)), -.9, .7) : K.flug ? -.35 : 0;
        for (const s of [1, -1]) { const m = a.clone().addScaledVector(l, s * .16); h.blitz(m, .30, .8); for (let i = 0; i < 9; i++) h.funke(m.clone(), V(f.x * (9 + Math.random() * 12) + zu() * 5, zu() * 3 + hoehe * 14 + 1, f.z * (9 + Math.random() * 12) + zu() * 5), .06 + Math.random() * .05, .35, [1, .66, .24]); h.funke(m.clone(), V(f.x * 3, 1, f.z * 3), .5, .8, [.62, .58, .54], true); }
        for (let i = 0; i < 10; i++) { const w = q.y + ((i % 5) - 2) * .15 + zu() * .05, z = a.clone().addScaledVector(l, i < 5 ? .16 : -.16), b = z.clone().add(V(Math.sin(w) * 11, hoehe * 11 + zu() * .8, Math.cos(w) * 11)), g = Math.min(1, o.trifft(z, b)), ende = z.clone().lerp(b, g); h.schuss(z, ende, .045); if (g < 1) { h.funke(ende.clone(), V(zu() * 3, 2 + zu(), zu() * 3), .05, .4, [1, .7, .3]); } }
        klang.streu(); o.ruck(.24); p.vel.x -= f.x * (K.flug ? 9 : 3.2); p.vel.z -= f.z * (K.flug ? 9 : 3.2); if (p.onGround) o.staub(V(p.pos.x + f.x, p.pos.y, p.pos.z + f.z), 1.6); if (o.wagenTreffer) { o.wagenTreffer(a.clone().addScaledVector(f, 2.4), 1.6, .8); o.wagenTreffer(a.clone().addScaledVector(f, 6), 2.0, .5); }
        let n = 0; for (const e of G.slice()) { if (!h.lebt(e)) continue; const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz), v = (dx * f.x + dz * f.z) / (d || 1); if (d > 12 || d > 1.4 && v < .80 || Math.abs(e.pos.y - p.pos.y - hoehe * d) > 2.6 || !o.frei(p.pos.x, p.pos.y + 1.3, p.pos.z, e.pos.x, e.pos.y + 1.1, e.pos.z)) continue; const s = klemm(1.12 - d / 13, .22, 1); o.brichAb(e); o.schaden(e, 44 * s, 'kick'); h.stosse(e, dx / (d || 1), dz / (d || 1), 7 + 12 * s, 2 + 3.6 * s); h.treffLicht(V(e.pos.x, e.pos.y + 1.1, e.pos.z), 1); n++; } K.zaehler.treffer += n; if (n) o.halt(.05);
      }
      if (q.t > .55) B.q = null;
    }

    /* ---- Treffer eines Schlags ---- */
    /* Hammer und Schwinger lassen das Ziel taumelnd stehen, damit der naechste
       Schlag sitzt. Erst die Doppelfaust schleudert alle weg. */
    const TON = new T.Vector3(); function taumelt(e, x, z, v) { const f = 1 - ((e.typ && e.typ.standfest) || 0) * .35; if (e.boss) { e.vel.x += x * v * .3; e.vel.z += z * v * .3; return; } e.vel.set(x * v * f, 0, z * v * f); if (!e.dead) e.staggerT = Math.max(e.staggerT || 0, 1.15); }
    B.trifft = function (e, s, x, z) {
      if (s.boden) return; const m = V(e.pos.x - x * .22, e.pos.y + 1.2 * ((e.typ && e.typ.groesse) || 1), e.pos.z - z * .22), breit = s.bild === 'schwinger', f = p.facing, fx = Math.sin(f), fz = Math.cos(f);
      h.blitz(m, .42, .5); h.treffLicht(m.clone(), 1.1); for (let i = 0; i < 16; i++) h.funke(m.clone(), TON.set(x * 9 + zu() * 5, zu() * 3 + 2, z * 9 + zu() * 5).clone(), .03 + Math.random() * .04, .4, [1, .68, .26]); if (h.lebt(e)) o.schaden(e, breit ? 16 : 14, 'punch'); taumelt(e, x, z, breit ? 4 : 3);
      if (breit) for (const q of G.slice()) { if (q === e || !h.lebt(q)) continue; const a = q.pos.x - p.pos.x, b = q.pos.z - p.pos.z, d = Math.hypot(a, b) || 1; if (d > 3.1 || (a * fx + b * fz) / d < -.1 || Math.abs(q.pos.y - p.pos.y) > 1.8) continue; o.brichAb(q); o.schaden(q, 24, 'punch'); taumelt(q, a / d, b / d, 5); h.treffLicht(V(q.pos.x, q.pos.y + 1.1, q.pos.z), .9); K.zaehler.treffer++; }
      klang.krach(); o.ruck(breit ? .24 : .20); o.halt(.075);
    };
    /* Doppelfaust und Stampfer treffen den Boden - auch ohne Gegner davor. */
    function einschlag(s) {
      B.zaehler.boden++; const f = p.facing, voll = s.bild === 'doppel', ort = V(p.pos.x + Math.sin(f) * (voll ? .85 : .45), 0, p.pos.z + Math.cos(f) * (voll ? .85 : .45)); ort.y = o.boden(ort.x, ort.z, p.pos.y + .5);
      h.flaeche(V(ort.x, ort.y + .6, ort.z), voll ? 5.4 : 4.0, voll ? 40 : 24, voll ? 12 : 8, voll ? 5.5 : 4); h.welle(ort, voll ? 6.6 : 5, .55); h.blitz(V(ort.x, ort.y + .1, ort.z), voll ? .8 : .5, .5); for (let i = 0; i < 18; i++) h.funke(V(ort.x, ort.y + .1, ort.z), V(zu() * 6, 2 + Math.random() * 5, zu() * 6), .04 + Math.random() * .04, .6, [1, .62, .22]);
      if (!(o.bruch && o.bruch(ort, voll ? 1.0 : .7))) o.staub(ort, 2.4); klang.krach(); o.ruck(voll ? .42 : .26); o.halt(voll ? .09 : .05);
    }
    /* ---- Panzerung ---- Kleine Treffer prallen ab, er bleibt stehen. */
    B.nimmt = function (dmg, von) {
      B.zaehler.gesteckt++; const m = V(p.pos.x, p.pos.y + 1.2, p.pos.z); if (von) { const x = von.x - p.pos.x, z = von.z - p.pos.z, l = Math.hypot(x, z) || 1; m.x += x / l * .32; m.z += z / l * .32; } for (let i = 0; i < 9; i++) h.funke(m.clone(), V(zu() * 4, 1 + Math.random() * 3, zu() * 4), .03, .3, [1, .8, .45]); klang.prallt(); o.ruck(.05); return dmg * .78; // zusammen mit K.staerken etwa die Haelfte
    };

    /* ---- Je Bild ---- */
    let ein = 0, bildP = null, tonA = null;
    B.takt = function (dt, v) {
      if (B.rammeCd > 0) B.rammeCd -= dt; if (B.streuCd > 0) B.streuCd -= dt; if (!K.schwer || !o.ist()) { B.r = B.q = null; ein = 0; return; } rammeTakt(dt); streuTakt(dt); if (!v || !v.marionette || !o.lege) return; let P = null;
      if (B.r) { const t = B.r.t; P = t < RV ? misch(ST, HOLT, gl(0, RV * .8, t)) : t < RV + RD ? misch(HOLT, RAMME, gl(RV, RV + .07, t)) : misch(RAMME, ST, gl(RV + RD, RV + RD + .24, t)); }
      else if (B.q && !K.flug) { const t = B.q.t; P = t < .15 ? misch(ST, ZIELT, gl(0, .11, t)) : t < .24 ? misch(ZIELT, RUECK, gl(.15, .20, t)) : misch(RUECK, ZIELT, gl(.24, .46, t)); }
      else { const a = p.attack, s = a && a.stil; if (s && s.bild && a.amBoden !== false && !a.duell && p.onGround && !K.flug && !(a.tritt && a.tritt.vorlauf > 0)) { P = bei(BILD[s.bild], a.t); if (s.boden && !a.eingeschlagen && a.t >= (s.bild === 'doppel' ? .67 : .57)) { a.eingeschlagen = true; einschlag(s); } if (tonA !== a) { tonA = a; S.noise(.20, .10, 500); } } }
      if (P) { bildP = P; ein = Math.min(1, ein + dt / .07); } else ein = p.onGround && !K.flug && !(p.attack && p.attack.tritt) ? Math.max(0, ein - dt / .16) : 0; if (ein > 0 && bildP) o.lege(v, bildP, ein);
    };
    return B;
  };
})();
