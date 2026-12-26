/* ======================= Dachpose: jeder Held wartet anders =======================
   Bisher hockten alle fuenf wie SALTO an der Kante. Jetzt passt die Haltung
   zu dem, was sie koennen und tragen:

     SALTO    hockt sprungbereit an der Kante (game.js, poseKauern)
     KOBALT   schwebt eine Handbreit ueber dem Dach, Faeuste in den Hueften
     ORKAN    steht aufrecht, den Speer aufgepflanzt, Funken laufen am Schaft
     SEHNE    kniet mit dem Bogen in der Hand und beobachtet
     BASALT   laesst sich einen Steinsitz wachsen und stuetzt das Kinn auf

   window.CITY_DACHPOSE(THREE, o) -> { pose, takt } */
(function () {
  'use strict';
  window.CITY_DACHPOSE = function (T, o) {
    const p = o.player, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), zu = () => Math.random() * 2 - 1, klemm = (x, a, b) => x < a ? a : x > b ? b : x, D = { sitz: null, zaehler: { kobalt: 0, orkan: 0, sehne: 0, basalt: 0 } }, P = { b: 0, k: [0, 0] }; let war = 0, letzt = null, z = 0, blick = 0, blickZiel = 0, blickT = 0; const q = new T.Quaternion(), U = V(0, 1, 0), lager = new Map(), Q0 = new T.Quaternion();
    /* Weich hineinblenden, wie in kraft.js */
    function lege(v, w, e) { const B = Object.values(v.knochen); let hp = null; if (e < 1) { lager.clear(); for (const b of B) if (b && b.quaternion) lager.set(b, b.quaternion.clone()); hp = v.knochen.hips && v.knochen.hips.position.clone(); } v.marionette(w, p.pos, p.facing, v.root.scale.x || 1); if (e < 1) { for (const [b, a] of lager) b.quaternion.copy(Q0.copy(a).slerp(b.quaternion, e)); if (hp) v.knochen.hips.position.lerpVectors(hp, v.knochen.hips.position, e); v.root.updateMatrixWorld(true); } }
    /* Ruhiges Umsehen: alle paar Sekunden ein neuer Blickpunkt */
    const schau = (dt) => { if ((blickT -= dt) <= 0) { blickT = 1.8 + Math.random() * 3; blickZiel = zu() * .55; } blick += (blickZiel - blick) * (1 - Math.exp(-dt * 2.4)); return blick; };
    const setz = (w) => { for (const n in w) P[n] = w[n]; return P; };
    const POSE = {
      kobalt(K, dt, m) { const s = Math.sin(z * 1.6), h = .20 * m; K.nachT = Math.max(K.nachT || 0, .26); return setz({ h: [0, 0, .955 + h + .035 * s * m, -.02, 0, .02 * Math.sin(z * .9)], s: [-.03, 0, 0], kopf: [.20, schau(dt)], hl: [-.03, .335, 1.02 + h + .035 * s * m], hr: [-.03, -.335, 1.02 + h + .035 * s * m], fl: [.03, .11, .13 + h + .03 * s * m, .85], fr: [-.16, -.12, .27 + h + .02 * s * m, 1.15] }); },
      orkan(K, dt, m) {
        const s = Math.sin(z * 1.5), f = V(Math.sin(p.facing), 0, Math.cos(p.facing)), l = V(Math.cos(p.facing), 0, -Math.sin(p.facing)), ort = V(p.pos.x, p.pos.y + 1.12, p.pos.z).addScaledVector(f, .20).addScaledVector(l, -.50); if (m > .25 && K.speer && K.speer.wo === 'hand') { K.dachSpeer = { pos: ort, q: q.setFromUnitVectors(U, V(f.x * .03 - l.x * .02, 1, f.z * .03 - l.z * .02).normalize()), t: .1 }; if (K.funkenAm && Math.random() < dt * 5) K.funkenAm(V(ort.x, p.pos.y + .3 + Math.random() * 1.8, ort.z)); }
        return setz({ h: [0, .02, .925, -.02, -.16, 0], s: [-.05 + .008 * s, .06, 0], kopf: [.08, .12 + schau(dt)], hl: [-.03, .34, 1.00], hr: [.20, -.46, 1.36 + .004 * s], fl: [.26, .15, .10, 0], fr: [-.12, -.15, .10, 0] });
      },
      sehne(K, dt) { const s = Math.sin(z * 1.8); K.dachHalt = .1; return setz({ h: [-.04, 0, .50, .10, .28, 0], s: [.08 + .012 * s, -.10, 0], kopf: [.10, -.16 + schau(dt)], hl: [.44, .26, .86 + .006 * s], hr: [.20, -.16, .66], fl: [.32, .16, .10, 0], fr: [-.42, -.14, .09, 1.25] }); },
      basalt(K, dt, m) {
        const s = Math.sin(z * 1.3); if (!D.sitz && m > .05 && K.fels) { const fx = Math.sin(p.facing), fz = Math.cos(p.facing), L = [[-.24, 0, .50, .92], [-.66, .02, 1.18, .74], [-.60, .46, .86, .60], [-.60, -.46, .98, .62], [-.20, .58, .40, .52], [-.20, -.58, .34, .50], [.12, .66, .16, .40]]; D.sitz = L.map(([v, q_, h, r], i) => { const x = p.pos.x + fx * v + fz * q_, w = p.pos.z + fz * v - fx * q_; return K.fels.pfeiler(x, p.pos.y, w, h, { r, dauer: 1e6, einzeln: true, warte: i * .05, leise: i > 2 }); }); D.ort = p.pos.clone(); if (K.klang) K.klang.stampf(.35); o.ruck(.06); }
        return setz({ h: [-.20, 0, .64, .30, 0, 0], s: [.30 + .012 * s, 0, 0], kopf: [-.10, schau(dt) * .8], hl: [.24, .25, .70], hr: [.23, -.10, 1.115 + .006 * s], fl: [.32, .27, .10, 0], fr: [.24, -.29, .10, 0] });
      }
    };
    D.aufstehen = () => { if (!D.sitz) return; for (const s of D.sitz) if (s) s.d = s.t + .05 + Math.random() * .2; D.sitz = null; };
    /* true: Haltung gesetzt. Auf Laternen, Ampeln und Autos hocken alle ausser KOBALT. */
    D.pose = function (v, m, dt, w) { const id = o.jetzt(), f = POSE[id], K = o.kraft(id); if (!f || !K || !v || !v.marionette || !v.knochen || w.mast && id !== 'kobalt' || w.wagen && id === 'basalt') return false; if (letzt !== id) { letzt = id; } if (!war) D.zaehler[id]++; war = 3; z += dt; const e = m * m * (3 - 2 * m); lege(v, f(K, dt, e), e); if (id === 'kobalt' || id === 'orkan') { if (v.handForm) { v.handForm('R', 'faust', null, null, e); if (id === 'kobalt') v.handForm('L', 'faust', null, null, e); } } return true; };
    D.takt = function () { if (war > 0) war--; if (!war && D.sitz || D.sitz && D.ort && D.ort.distanceToSquared(p.pos) > .2) D.aufstehen(); };
    return D;
  };
})();
