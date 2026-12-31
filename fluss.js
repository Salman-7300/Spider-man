/* ======================= Fluss: Bewegungen ohne Spruenge =======================
   Eine Figur bekommt ihre Haltung aus vielen Quellen (Bewegungsdatei,
   Schrittwerk, Schlaege, Treffer). Wechselt die Quelle, springt sie sonst von
   einem Bild aufs naechste.

   - Haltung   Springt ein Gelenk, bleibt die Figur zunaechst, wo sie war, und
               der Unterschied laeuft in Sekundenbruchteilen aus. Die neue
               Bewegung laeuft derweil schon mit, nichts wird langsamer.
   - Masse     Niemand steht aus vollem Lauf still. Anlauf und Bremsweg je Typ.
   - Blick     Der Koerper dreht mit Schwung statt mit einem Ruck.
   window.CITY_FLUSS(THREE) -> { vorher, nachher, merke, masse, blick, feder, platz, MASSE } */
(function () {
  'use strict';
  window.CITY_FLUSS = function (T) {
    const klemm = (x, a, b) => x < a ? a : x > b ? b : x, weich = (u) => u * u * (3 - 2 * u), S = { zaehler: { spruenge: 0 } }, I = new T.Quaternion(), q = new T.Quaternion(), w = new T.Vector3();
    const FINGER = /thumb|index|middle|ring|pinky|_end|toebase/i;
    /* ---- Haltung ---- */
    function gedaechtnis(v) {
      if (v.fluss) return v.fluss; const L = [], K = v.knochen; for (const n in K) if (K[n] && K[n].isBone && !FINGER.test(n) && !L.some((g) => g.b === K[n])) L.push({ b: K[n], roh: new T.Quaternion(), zeig: new T.Quaternion(), ab: new T.Quaternion(), schritt: 0, t: 0, d: 0, bein: /leg|foot/.test(n) });
      return v.fluss = { L, huefte: K.hips || null, hr: new T.Vector3(), hz: new T.Vector3(), ha: new T.Vector3(), ht: 0, hd: 0, hs: 0, da: false, lag: false, pm: new T.Matrix4(), wo: new T.Vector3(), wy: 0 };
    }
    /* Am Anfang des Bildes: die Glaettung wieder abnehmen, darunter liegt die echte Haltung */
    S.vorher = function (v) { const F = v && v.fluss; if (!F) return; if (F.stell) { F.stell = false; v.root.position.x = F.rx; v.root.position.z = F.rz; v.root.rotation.y = F.ry; } if (!F.lag) return; for (const g of F.L) if (g.t > 0) g.b.quaternion.copy(g.roh); if (F.ht > 0 && F.huefte) F.huefte.position.copy(F.hr); F.lag = false; };
    S.vergiss = function (v) { const F = v && v.fluss; if (!F) return; S.vorher(v); F.da = false; for (const g of F.L) { g.t = 0; g.schritt = 0; } F.ht = 0; };
    const fang = (g, Q, d) => { g.ab.copy(Q).invert().multiply(g.zeig); if (g.ab.w < 0) g.ab.set(-g.ab.x, -g.ab.y, -g.ab.z, -g.ab.w); g.t = g.d = Math.max(.05, d); };
    /* Wird die ganze Figur umgesetzt (Aufstehen nach einem Sturz), steht das Becken in der Welt weiter am selben Fleck. */
    const D = new T.Matrix4(), dq = new T.Quaternion(), gleich = new T.Vector3();
    function merk(F, v) { F.wo.copy(v.root.position); F.wy = v.root.rotation.y; if (F.huefte) { v.root.updateMatrixWorld(true); F.pm.copy(F.huefte.parent.matrixWorld); } }
    function umgesetzt(F, v) {
      const h = F.huefte; if (!h || F.wo.distanceToSquared(v.root.position) < .09 && Math.abs(Math.sin((F.wy - v.root.rotation.y) / 2)) < .17) return; v.root.updateMatrixWorld(true); D.copy(h.parent.matrixWorld).invert().multiply(F.pm); D.decompose(w, dq, gleich);
      F.hr.applyMatrix4(D); F.hz.applyMatrix4(D); const g = F.L.find((x) => x.b === h); if (g) { g.roh.premultiply(dq); g.zeig.premultiply(dq); } for (const x of F.L) if (x.b === h) x.schritt = 0;
    }
    /* Nur mitlesen (Klettern, Schwingen, feste Szenen): so ist der erste Schritt danach kein blinder Fleck. */
    S.merke = function (v, dt) {
      if (!v || !v.knochen || !(dt > 1e-5)) return; const F = gedaechtnis(v), je = dt * 60; F.lag = false; F.ht = 0; F.da = true;
      for (const g of F.L) { const Q = g.b.quaternion; g.schritt = Q.angleTo(g.roh) / je; g.roh.copy(Q); g.zeig.copy(Q); g.t = 0; }
      if (F.huefte) { F.hr.copy(F.huefte.position); F.hz.copy(F.hr); F.hs = 0; }
    };
    /* Am Ende: Spruenge finden und auslaufen lassen. dauer = wie lange er dafuer braucht.
       held: Seine Schlaege sind schneller. Eingegriffen wird erst bei Spruengen, die kein Arm schafft,
       und seine Figur wird nie versetzt, denn er legt im Schwung selbst einen halben Meter je Bild zurueck. */
    S.nachher = function (v, dt, dauer, held) {
      if (!v || !v.knochen || !(dt > 1e-5)) return 0; const F = gedaechtnis(v), ab = held ? .34 : .13, mal = held ? 1.7 : 2.1, plus = held ? .12 : .07, grenze = held ? .55 : .60; let n = 0;
      if (!F.da || dt > .12) { for (const g of F.L) { g.roh.copy(g.b.quaternion); g.zeig.copy(g.roh); g.t = 0; g.schritt = 0; } if (F.huefte) { F.hr.copy(F.huefte.position); F.hz.copy(F.hr); } F.ht = 0; F.da = true; F.lag = false; merk(F, v); return 0; }
      const je = dt * 60; F.lag = false; if (!held) { umgesetzt(F, v); merk(F, v); }
      for (const g of F.L) {
        const Q = g.b.quaternion, s = Q.angleTo(g.roh) / je;
        if (s > ab && (s > g.schritt * mal + plus || s > .85)) { fang(g, Q, dauer); n++; }
        g.schritt = s; g.roh.copy(Q); if (g.t > 0) g.t -= dt; if (g.t > 0) Q.multiply(q.copy(I).slerp(g.ab, weich(g.t / g.d)));
        /* Kein Gelenk dreht schneller als 36 rad/s, auch nicht im Auslaufen */
        if (Q.angleTo(g.zeig) > grenze * je) { fang(g, g.roh, dauer * .8); g.t -= dt; Q.copy(g.roh).multiply(q.copy(I).slerp(g.ab, weich(klemm(g.t / g.d, 0, 1)))); n++; }
        if (g.t > 0) F.lag = true; g.zeig.copy(Q);
      }
      if (F.huefte) {
        const P = F.huefte.position, s = w.subVectors(P, F.hr).length() * (F.mass || (F.mass = F.huefte.parent.getWorldScale(new T.Vector3()).x)) / je;
        if (s > (held ? .055 : .035) && s > F.hs * 2.1 + .02) { F.ha.subVectors(F.hz, P); F.ht = F.hd = dauer; n++; } F.hs = s; F.hr.copy(P); if (F.ht > 0) { F.ht -= dt; if (F.ht > 0) { P.addScaledVector(F.ha, weich(F.ht / F.hd)); F.lag = true; } } F.hz.copy(P);
      }
      if (n) S.zaehler.spruenge++; if (F.lag && v.root) v.root.updateMatrixWorld(true); return n;
    };
    /* ---- Masse ---- [Anlauf, Bremsen] in m/s je Sekunde */
    const MASSE = S.MASSE = { schlaeger: [20, 27], brecher: [12, 19], flink: [31, 36], waechter: [15, 23], duellant: [25, 32], stuermer: [17, 22], werfer: [19, 26] };
    /* e.vel ist, was er will. Danach steht darin, was sein Koerper hergibt. ziel: worauf er zulaeuft, da rutscht er nicht hinein */
    S.bild = 0; const dran = (M) => { const d = S.bild - M.bild; M.bild = S.bild; return d <= 1; };
    S.masse = function (e, dt, ziel, frei) {
      const M = e.schwung || (e.schwung = { x: 0, z: 0, bild: S.bild }), V = e.vel; if (!dran(M)) M.x = M.z = 0; if (frei) { M.x = V.x; M.z = V.z; return; }
      const [auf, ab] = MASSE[e.typ && e.typ.art] || MASSE.schlaeger, dx = V.x - M.x, dz = V.z - M.z, l = Math.hypot(dx, dz), v = Math.hypot(M.x, M.z), will = Math.hypot(V.x, V.z); let a = will < v - .05 || V.x * M.x + V.z * M.z < 0 ? ab : auf;
      if (ziel && v > .3) { const x = ziel.x - e.pos.x, z = ziel.z - e.pos.z, d = Math.hypot(x, z) || 1, hin = (M.x * x + M.z * z) / d; if (hin > .3 && will < hin) a = Math.max(a, hin * hin / (2 * Math.max(.06, d - .86))); }
      // Kurz vor dem Stand erst das Gewicht abfangen. Bei kleinen Wechseln
      // zwischen zwei Ringpositionen soll der Fuß nicht hin und her zucken.
      if(will<.04 && v<.2){V.x=V.z=M.x=M.z=0;return;}
      if(v>.7 && will>.25 && (V.x*M.x+V.z*M.z)<-.36*v*will && !e.attack){
        const brems=Math.max(0,1-ab*1.3*dt/v);
        V.x=M.x*=brems;V.z=M.z*=brems;return;
      }
      const u = l > 1e-5 ? Math.min(1, a * dt / l) : 1; V.x = M.x += dx * u; V.z = M.z += dz * u;
    };
    /* Gedaempfte Feder fuer einen einzelnen Winkel: M = { y, v, bild } */
    S.feder = function (M, ziel, dt, o) { if (!dran(M) || dt > .12) { M.v = 0; if (dt > .12) M.y = ziel; } const h = Math.exp(-o * dt), c = M.y - ziel, k = (M.v + o * c) * dt; M.v = (M.v - o * k) * h; return M.y = ziel + (c + k) * h; };
    /* Wird jemand verschoben (Gedraenge, Hindernis), gleitet das Bild nach, statt zu springen */
    S.platz = function (e, v, dt, eng) {
      const O = e.platz || (e.platz = { x: 0, z: 0, px: e.pos.x, pz: e.pos.z, bild: S.bild }), r = v.root.position; if (!dran(O) || dt > .12) { O.x = O.z = 0; O.px = e.pos.x; O.pz = e.pos.z; O.ry = O.rz = v.root.rotation.y; O.rs = 0; O.yt = 0; return; }
      O.x -= e.pos.x - O.px - e.vel.x * dt; O.z -= e.pos.z - O.pz - e.vel.z * dt; O.px = e.pos.x; O.pz = e.pos.z; const l = Math.hypot(O.x, O.z); if (l > 1.4) { O.x = O.z = 0; return; } const h = Math.exp(-dt * (eng ? 24 : 12)) * (l > .20 ? .20 / l : 1); O.x *= h; O.z *= h;
      const F = v.fluss, y = v.root.rotation.y, je = dt * 60, dy = Math.atan2(Math.sin(y - (O.ry || 0)), Math.cos(y - (O.ry || 0))), s = Math.abs(dy) / je; if (O.ry !== undefined && s > .17 && s > (O.rs || 0) * 2.1 + .07) { O.yo = Math.atan2(Math.sin(O.rz - y), Math.cos(O.rz - y)); O.yt = .16; } O.rs = s; O.ry = y; let z = y; if (O.yt > 0 && (O.yt -= dt) > 0) z = y + O.yo * weich(O.yt / .16); O.rz = z;
      if (F && (l > .002 || z !== y)) { F.rx = r.x; F.rz = r.z; F.ry = y; F.stell = true; r.x += O.x; r.z += O.z; v.root.rotation.y = z; v.root.updateMatrixWorld(true); }
    };
    /* ---- Blick ---- gedaempfte Feder, schnell = Kreisfrequenz */
    S.blick = function (e, dt, schnell) {
      const B = e.wende || (e.wende = { y: e.facing, v: 0, bild: S.bild }); if (!dran(B) || dt > .12) { B.y = e.facing; B.v = 0; return B.y; } const d = Math.atan2(Math.sin(e.facing - B.y), Math.cos(e.facing - B.y));
      const o = schnell, h = Math.exp(-o * dt), c = -d, k = (B.v + o * c) * dt; B.v = klemm((B.v - o * k) * h, -19, 19); B.y = e.facing + (c + k) * h; return B.y;
    };
    return S;
  };
})();
