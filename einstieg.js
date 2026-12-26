/* ======================= Einsteigen mit ganzem Koerper =======================
   auto.js sagt, wo der Held steht und wie weit er ist, hier entsteht die
   Haltung dazu: greifen, ziehen, hineinducken, sitzen. Die Sitzhaltung ist
   schon gerechnet, wenn zeige() laeuft; am Ende wird in sie uebergeblendet.

   Arten: normal, reissen, netz, strahl (KOBALT), blitz (ORKAN), fenster, offen
   window.CITY_EINSTIEG(THREE, o) -> { zeige(v, c, w, dt, skala) } */
(function () {
  'use strict';
  window.CITY_EINSTIEG = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, gl = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const dreh = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u, misch = (a, b, u) => a.map((v, i) => v + ((b[i] === undefined ? v : b[i]) - v) * u);
    const A = {}, sitzQ = new Map(), Q = new T.Quaternion(), pS = V(), rS = new T.Quaternion(), hS = V(), tmp = V(), tmp2 = V();
    /* Weltpunkt in Koerpermassen: vor, links, hoch */
    const lok = (p, ort, yaw) => { const dx = p.x - ort.x, dz = p.z - ort.z, s = Math.sin(yaw), c = Math.cos(yaw); return [dx * s + dz * c, dx * c - dz * s, p.y - ort.y]; };
    const grund = () => ({ b: 0, h: [0, 0, .93, .04, 0, 0], s: [.04, 0, 0], k: [0, 0], kopf: [.05, 0], hl: [.12, .30, .88], hr: [.12, -.30, .88], fl: [.03, .12, .10, 0], fr: [-.05, -.12, .10, 0] });

    function haltung(E, w, c, tu, ort, yaw) {
      const t = E.t, P = grund(), hint = tu.s > 0 ? 'hr' : 'hl', vorn = tu.s > 0 ? 'hl' : 'hr', innen = tu.s > 0 ? 'fr' : 'fl', q = tu.s > 0 ? -1 : 1, gr = lok(E.griff, ort, yaw);
      const duck = (a, b) => { const e = gl(a, b, t); P.h = misch(P.h, [.10, q * .10, .66, .62, 0, q * -.10], e); P.s = misch(P.s, [.30, 0, 0], e); P.kopf = misch(P.kopf, [.35, 0], e); P[innen] = misch(P[innen], [.24, q * .46, .44, 0], gl(a - .06, a + .16, t)); P[vorn] = misch(P[vorn], [.42, -q * .10, 1.02], e); P[hint] = misch(P[hint], [.22, q * .34, .92], e); };
      if (E.art === 'normal') {
        const g = gl(.22, .40, t) * (1 - gl(.84, .96, t)), z = gl(.42, .66, t) * (1 - gl(.74, .94, t)); P[hint] = misch(P[hint], gr, g); P.h = misch(P.h, [-.12, 0, .90, -.08, q * .22, 0], z); P.s = misch(P.s, [-.05, q * .30, 0], z); P[innen] = misch(P[innen], [-.20, q * .15, .10, 0], z); P.kopf = misch(P.kopf, [.30, -q * .15], g); duck(.84, 1.10);
      } else if (E.art === 'reissen') {
        /* Fuss gegen den Schweller, mit beiden Haenden ziehen, die Tuer in den Haenden behalten und wegschleudern. */
        const g = gl(.16, .32, t) * (1 - gl(1.22, 1.30, t)), z = gl(.34, .74, t) * (1 - gl(.80, .92, t)), zit = t > .34 && t < .80 ? Math.sin(t * 92) * .012 : 0, wurf = gl(.82, 1.02, t) * (1 - gl(1.24, 1.42, t)), los = gl(1.06, 1.22, t) * (1 - gl(1.26, 1.44, t));
        P.h = misch(P.h, [-.30, 0, .80, -.52, 0, 0], z); P.h[0] += zit; P.s = misch(P.s, [-.18, 0, 0], z); P.kopf = misch(P.kopf, [.35, 0], z); P[innen] = misch(P[innen], [.44, q * .16, .46, -.25], gl(.22, .40, t) * (1 - gl(.80, .94, t))); P[vorn === 'hl' ? 'fl' : 'fr'] = misch(P[vorn === 'hl' ? 'fl' : 'fr'], [-.10, -q * .16, .10, 0], z);
        const h1 = [gr[0], gr[1] + .04, gr[2] + .02], h2 = [gr[0], gr[1] - q * .30, gr[2] + .10]; P[hint] = misch(P[hint], h1, g); P[vorn] = misch(P[vorn], h2, g);
        if (wurf > 0) { P.h = misch(P.h, [-.10, 0, .90, -.12, q * .70, 0], wurf); P.s = misch(P.s, [-.10, q * .5, 0], wurf); P.kopf = misch(P.kopf, [.05, q * .4], wurf); P.fl = misch(P.fl, [.16, .20, .10, 0], wurf); P.fr = misch(P.fr, [-.20, -.18, .11, .15], wurf); const s = 1 - 2 * los; P[hint] = misch(P[hint], [.20 * s, q * .62, 1.30 + .25 * los], wurf); P[vorn] = misch(P[vorn], [.34 * s, q * .22, 1.36 + .25 * los], wurf); }
        duck(1.40, 1.64);
      } else if (E.art === 'netz') {
        const g = gl(0, .12, t) * (1 - gl(.50, .60, t)), z = gl(.20, .44, t) * (1 - gl(.52, .66, t)); P.hl = misch(P.hl, [.52, .10, 1.36], g); P.hr = misch(P.hr, [.52, -.10, 1.30], g); P.h = misch(P.h, [-.20, 0, .80, -.38, .25, 0], z); P.s = misch(P.s, [-.12, .45, 0], z); P.hl = misch(P.hl, [.10, .38, 1.12], z); P.hr = misch(P.hr, [-.02, -.10, 1.05], z); P.fl = misch(P.fl, [.36, .17, .10, 0], g); P.fr = misch(P.fr, [-.32, -.17, .11, .1], g); fliegt(P, gl(.62, .78, t));
      } else if (E.art === 'strahl' || E.art === 'blitz') {
        const g = gl(0, .16, t) * (1 - gl(.60, .72, t)), z = lok(E.scharnier || E.griff, ort, yaw), l = Math.hypot(z[0], z[1], z[2] - 1.4) || 1; P.fl = misch(P.fl, [.26, .17, .10, 0], g); P.fr = misch(P.fr, [-.30, -.17, .11, .1], g); P.h = misch(P.h, [-.04, 0, .86, .06, -.35, 0], g); P.hr = misch(P.hr, [z[0] / l * .58, z[1] / l * .58 - .08, 1.40 + (z[2] - 1.4) / l * .58], g); P.hl = misch(P.hl, E.art === 'blitz' ? [-.10, .55, 1.55] : [.16, .30, 1.05], g); if (E.art === 'blitz') { const s = gl(.34, .44, t) * (1 - gl(.60, .72, t)); P.hl = misch(P.hl, [.56, .06, 1.42], s); } fliegt(P, gl(.70, .86, t));
      } else if (E.art === 'fenster') { P.fl = [.06, .11, .10, .2]; fliegt(P, gl(0, .16, t)); }
      else duck(.10, .34);
      return P;
    }
    /* Mit den Fuessen voran, Koerper nach hinten gelegt */
    function fliegt(P, u) { if (u <= 0) return; P.b = u; P.h = misch(P.h, [-.10, 0, .74, -.78, 0, 0], u); P.s = misch(P.s, [.42, 0, 0], u); P.kopf = misch(P.kopf, [.55, 0], u); P.fl = misch(P.fl, [.34, .10, .20, .4], u); P.fr = misch(P.fr, [.16, -.10, .30, .4], u); P.hl = misch(P.hl, [.40, .30, 1.30], u); P.hr = misch(P.hr, [.34, -.32, 1.22], u); }

    A.zeige = function (v, c, w, dt, skala) {
      const E = w.ein, r = v.root, tu = c.mesh.userData.tuer; if (!E || !E.ort || !v.knochen || !v.marionette) return false; const B = Object.values(v.knochen);
      /* Ziel: die fertige Sitzhaltung merken */
      sitzQ.clear(); for (const b of B) if (b && b.quaternion) sitzQ.set(b, b.quaternion.clone()); hS.copy(v.knochen.hips.position); pS.copy(r.position); rS.copy(r.quaternion);
      r.scale.setScalar(skala); const yaw = E.blick;
      if (E.gang && E.sitz <= 0) { v.play('run', { t: o.zeit(), speed: 6.4 }, dt); r.position.copy(E.ort); r.rotation.set(0, yaw, 0); r.updateMatrixWorld(true); return true; }
      v.marionette(haltung(E, w, c, tu, E.ort, yaw), E.ort, yaw, 1); if (v.faust && E.hand > .3) { v.faust('L', .8); v.faust('R', .8); }
      const e = E.sitz; if (e > 0) {
        /* Der Koerper folgt einem flachen Bogen unter dem Dach hindurch. */
        for (const [b, q] of sitzQ) b.quaternion.slerp(q, e); v.knochen.hips.position.lerp(hS, e); r.position.lerp(pS, e); r.quaternion.copy(Q.copy(r.quaternion).slerp(rS, e)); r.updateMatrixWorld(true);
      }
      /* Tuer von innen zuziehen */
      if (E.zu > 0 && tu && !tu.weg) { tu.g.localToWorld(tmp.set(tu.s * -.02, 1.02, tu.griff[2] - tu.zs + .28)); if (v.greif) v.greif(tu.s > 0 ? 'left' : 'right', tmp, E.zu); }
      if (E.faden > 0 && o.faden) o.faden(E.griff, E.faden); else if (o.faden) o.faden(null);
      return true;
    };
    return A;
  };
})();
