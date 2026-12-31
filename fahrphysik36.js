/* ======================= Fahrphysik 3.6 =======================
   Jeder Wagen, den der Held faehrt oder der gerade in einen Unfall geraet,
   ist hier ein echter Koerper mit Masse, Schwerpunkt und vier Raedern.
   Rapier rechnet Traegheit, Stoesse und Ueberschlag. Federung und Reifen
   rechnen wir selbst, denn die Stadt hat keinen Boden aus Dreiecken,
   sondern eine Funktion: boden(x, z, y).

   Je Rad: Feder und Daempfer tragen den Wagen. Der Reifen haelt hoechstens
   Haftung mal Radlast - fuer Gas, Bremse und Seitenfuehrung zusammen. Darum
   schiebt der Wagen in zu schnellen Kurven, bremst laenger bei Regen und
   kippt, wenn der Schwerpunkt hoch liegt.

   Der uebrige Verkehr bleibt auf seinen Spuren und steht hier nur als
   bewegtes Hindernis. Ohne Rapier faehrt alles mit dem alten Modell.
   CITY_FAHRPHYSIK36.welt(R, o) -> { auf, ab, schritt, hindernis, ... } */
(function (root) {
  'use strict';
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x, G = 9.81, TAKT = 1 / 120;

  /* masse kg, sp Schwerpunkthoehe m, zug m/s2 aus dem Stand, vmax m/s,
     mu Haftung trocken, lenk groesster Einschlag, heck Anteil Hinterachse am Antrieb,
     wank wie viel der Seitenkraft den Aufbau neigt (1 = alles), feder Federweg nach unten m */
  const KLASSEN = {
    pkw:     { masse: 1380,  sp: .50, zug: 6.6, vmax: 30, mu: 1.12, lenk: .60, heck: .30, wank: .55, feder: .105 },
    sport:   { masse: 1420,  sp: .42, zug: 10.2, vmax: 42, mu: 1.32, lenk: .58, heck: .72, wank: .40, feder: .075 },
    gelaende:{ masse: 1980,  sp: .72, zug: 5.8, vmax: 29, mu: 1.04,  lenk: .60, heck: .50, wank: .80, feder: .130 },
    taxi:    { masse: 1560,  sp: .53, zug: 6.2, vmax: 30, mu: 1.10, lenk: .62, heck: .40, wank: .60, feder: .110 },
    polizei: { masse: 1720,  sp: .52, zug: 8.4, vmax: 38, mu: 1.22, lenk: .62, heck: .60, wank: .50, feder: .100 },
    bus:     { masse: 11200, sp: 1.10, zug: 2.3, vmax: 21, mu: .80, lenk: .66, heck: 1,   wank: .82, feder: .090 },
    lkw:     { masse: 7600,  sp: 1.32, zug: 2.7, vmax: 23, mu: .82, lenk: .62, heck: 1,   wank: .88, feder: .100 },
    rtw:     { masse: 3500,  sp: 1.06, zug: 4.6, vmax: 28, mu: .92,  lenk: .62, heck: 1,   wank: .80, feder: .110 },
  };
  const GR = { RAD: 0, WAGEN: 0x0001, STADT: 0x0002, BODEN: 0x0004 };
  const gruppe = (ist, trifft) => (ist << 16) | trifft;
  const HART = .34;                       // Federbein: Abstand Aufnahme - Radnabe im Stand

  function welt(R, o) {
    const w3 = new R.World({ x: 0, y: -G, z: 0 }), alle = new Set(), waende = new Map(), gaeste = new Map();
    w3.timestep = TAKT; w3.numSolverIterations = 4;
    const S = { alle, waende, gaeste, zahl: { schritte: 0, stoesse: 0 }, hilfe: 1, grenze: 7 };
    let wandT = 0, H = TAKT;                      // H: Laenge des laufenden Teilschritts

    /* ---- Wagen auf die Physik setzen ----
       d: { art, hb, hl, dach, raeder: [{ x, z, r, vorn }], x, y, z, q: [x,y,z,w], vx, vy, vz, wy, von } */
    S.auf = function (d) {
      const K = Object.assign({}, KLASSEN[d.art] || KLASSEN.pkw, d.K), m = K.masse, B = d.hb * 2, L = d.hl * 2, H = d.dach;
      const q = d.q || [0, 0, 0, 1];
      const body = w3.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(d.x, d.y, d.z).setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] })
        .setLinvel(d.vx || 0, d.vy || 0, d.vz || 0).setAngvel({ x: 0, y: d.wy || 0, z: 0 }).setAngularDamping(.12).setCcdEnabled(true)
        .setAdditionalMassProperties(m, { x: 0, y: K.sp, z: 0 }, { x: m / 12 * (H * H + L * L) * .92, y: m / 12 * (B * B + L * L) * .95, z: m / 12 * (B * B + H * H) * 1.05 }, { x: 0, y: 0, z: 0, w: 1 }));
      const k = { body, K, d, hb: d.hb, hl: d.hl, dach: d.dach, von: d.von, kisten: [], raeder: [], lenk: 0, wunsch: 0, halten: 0, ruhe: 0, pauseR: 0, E: { gas: 0, brems: 0, lenk: 0, hand: false }, kontakt: 4, stoss: null, stossSumme: 0, luft: 0, haft: 1, boden: null, still: 0, quietsch: 0,
        I: m / 12 * (B * B + L * L) * .95, stand: 0 };
      const voll = d.art === 'bus' || d.art === 'lkw' || d.art === 'rtw';
      const kiste = (y0, y1, hb, hl, z) => { const r = .07; const c = w3.createCollider(R.ColliderDesc.roundCuboid(Math.max(.1, hb - r), Math.max(.05, (y1 - y0) / 2 - r), Math.max(.1, hl - r), r).setTranslation(0, (y0 + y1) / 2, z).setDensity(0).setFriction(.30).setRestitution(.08).setCollisionGroups(gruppe(GR.WAGEN, GR.WAGEN | GR.STADT | GR.BODEN)), body); c.wagen36 = k; k.kisten.push(c); };
      if (voll) kiste(.36, H - .04, d.hb - .07, d.hl - .06, 0);
      else { kiste(.27, Math.min(.98, H * .66), d.hb - .09, d.hl - .05, 0); kiste(.80, H - .04, (d.hb - .09) * .76, d.hl * .46, -d.hl * .10); }
      const n = d.raeder.length, nv = d.raeder.filter((r) => (r.vorn !== undefined ? r.vorn : r.z > 0)).length || 1, nh = Math.max(1, n - nv), steif = m * G / n / K.feder, daempf = 2 * .46 * Math.sqrt(steif * m / n);
      const zv = Math.max(...d.raeder.map((r) => r.z)), zh = Math.min(...d.raeder.map((r) => r.z)); k.stand = zv - zh; k.spurweite = Math.max(...d.raeder.map((r) => Math.abs(r.x)));
      for (const r of d.raeder) {
        /* Achslast nach Abstand zum Schwerpunkt, damit der Wagen waagerecht steht */
        const vorn = r.vorn !== undefined ? r.vorn : r.z > 0, last = m * G * klemm(vorn ? -zh / (zv - zh) : zv / (zv - zh), .2, .8) / (vorn ? nv : nh);
        k.raeder.push({ x: r.x, z: r.z, r: r.r, vorn, anteil: (vorn ? 1 - K.heck : K.heck) / (vorn ? nv : nh), last, steif: last / K.feder, daempf, h: null, feder: K.feder, kontakt: false, fz: last, rutsch: 0, px: 0, py: 0, pz: 0, schaden: 0, block: false });
      }
      alle.add(k); k.takt0 = S.zahl.schritte; lies(k); return k;
    };
    S.ab = function (k) { if (!k || !alle.delete(k)) return; bodenWeg(k); w3.removeRigidBody(k.body); };

    /* ---- Lage auslesen ---- */
    function lies(k) {
      const p = k.body.translation(), q = k.body.rotation(), v = k.body.linvel(), a = k.body.angvel(), { x, y, z, w } = q;
      k.p = p; k.q = q; k.v = v; k.a = a;
      k.L = [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)];
      k.U = [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)];
      k.F = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
      const l = Math.hypot(k.F[0], k.F[2]) || 1; k.fx = k.F[0] / l; k.fz = k.F[2] / l;
      k.vl = v.x * k.fx + v.z * k.fz; k.vq = v.x * k.fz - v.z * k.fx; k.gier = Math.atan2(k.fx, k.fz); return k;
    }
    S.lies = lies;

    /* ---- Lenkung ----
       Fuer die Tastatur gefiltert: Antippen versetzt nur wenig, Halten lenkt voll.
       Die Hilfe begrenzt den Einschlag auf das, was die Reifen halten. */
    function lenke(k, dt) {
      const K = k.K, E = k.E, av = Math.abs(k.vl), ein = klemm(E.lenk || 0, -1, 1), hilfe = k.hilfe === undefined ? S.hilfe : k.hilfe;
      /* Lkw und Transporter kippen, bevor sie rutschen. Die Hilfe lenkt darum nur so weit, wie der Schwerpunkt mitmacht. */
      const halt = Math.min(K.mu * k.haft, k.spurweite / (K.sp * K.wank) * (.60 + 1.2 * (1 - hilfe) ** 4));
      const max = Math.min(K.lenk, Math.atan(halt * G * (E.hand ? 1.7 : 1.62 - .54 * hilfe) * k.stand / Math.max(7, av * av)));
      const schnell = klemm(av / 26, 0, 1), gegen = ein * k.wunsch < 0; k.halten = !ein ? 0 : (gegen ? 0 : k.halten) + dt;
      const aufbau = E.ki || E.hand || Math.abs(ein) < .99 ? 1 : .46 + .54 * klemm(k.halten / (.14 + schnell * .12), 0, 1), ziel = ein * (.40 + .60 * Math.abs(ein)) * aufbau;
      const rate = E.hand ? 12 : !ein ? 18 : gegen ? 21 : 10 - 3.2 * schnell; k.wunsch += (ziel - k.wunsch) * -Math.expm1(-rate * dt);
      const schlupf = Math.atan2(k.vq, Math.max(3, av)), stuetz = k.vl < 4 ? 0 : klemm(schlupf * (.30 + .45 * hilfe), -.22, .22) * hilfe * (1 - .5 * Math.abs(ein));
      k.max = max; k.lenk = klemm(k.wunsch * max + stuetz, -Math.max(max, .20), Math.max(max, .20));
    }

    /* ---- Boden unter dem Blech ----
       Nur wenn der Wagen kippt, faellt oder aufsetzt: Platten in Bodenhoehe. */
    function bodenWeg(k) { if (!k.boden) return; for (const b of k.boden.b) w3.removeCollider(b, false); k.boden = null; }
    function bodenNeu(k) {
      const Z = k.hl > 3.4 ? 3 : 2.2, weit = Math.ceil((k.hl + .9) / Z), i = Math.round(k.p.x / Z), j = Math.round(k.p.z / Z); if (k.boden && k.boden.i === i && k.boden.j === j) return;
      const B = k.boden || (k.boden = { b: [] }); B.i = i; B.j = j; let n = 0;
      for (let a = -weit; a <= weit; a++) for (let b = -weit; b <= weit; b++) {
        const x = (i + a) * Z, z = (j + b) * Z, y = o.boden(x, z, k.p.y + .9); if (!Number.isFinite(y)) continue;
        let c = B.b[n]; if (!c) { c = B.b[n] = w3.createCollider(R.ColliderDesc.cuboid(Z / 2, .5, Z / 2).setFriction(.62).setRestitution(.05).setCollisionGroups(gruppe(GR.BODEN, GR.WAGEN))); c.boden36 = true; } n++;
        c.setTranslation({ x, y: y - .5, z });
      }
      while (B.b.length > n) w3.removeCollider(B.b.pop(), false);
    }

    /* ---- Waende der Stadt ---- */
    function waendeNeu() {
      const soll = new Set();
      for (const k of alle) {
        const v = Math.hypot(k.v.x, k.v.z), weit = k.hl + 2.5 + v * .30, x = k.p.x, z = k.p.z, y = k.p.y, ueber = k.U[1] > .8 && k.luft < .1 ? 1.3 : k.dach + .8; k.wand = [];
        for (const c of o.nahe(x, z)) {
          if (c.x0 > x + weit || c.x1 < x - weit || c.z0 > z + weit || c.z1 < z - weit) continue;
          if ((c.y0 || 0) > y + ueber || c.h < y + .42 || c.innen || c.metro || c.h <= (c.y0 || 0)) continue;
          /* Was erst ueber der Haube beginnt (Vordach, Schild), stoert nur einen gekippten Wagen */
          soll.add(c); k.wand.push(c);
        }
      }
      for (const [c, col] of waende) if (!soll.has(c) || col.h36 !== c.h || col.x36 !== c.x0 || col.z36 !== c.z0) { w3.removeCollider(col, false); waende.delete(c); }
      for (const c of soll) {
        if (waende.has(c)) continue; const y0 = c.y0 === undefined ? -2 : c.y0, col = w3.createCollider(R.ColliderDesc.cuboid(Math.max(.02, (c.x1 - c.x0) / 2), Math.max(.02, (c.h - y0) / 2), Math.max(.02, (c.z1 - c.z0) / 2)).setTranslation((c.x0 + c.x1) / 2, (c.h + y0) / 2, (c.z0 + c.z1) / 2).setFriction(.16).setRestitution(.10).setCollisionGroups(gruppe(GR.STADT, GR.WAGEN)));
        col.wand36 = c; col.h36 = c.h; col.x36 = c.x0; col.z36 = c.z0; waende.set(c, col);
      }
    }
    S.waendeNeu = waendeNeu;

    /* ---- Fremde Wagen: bewegte Hindernisse auf ihrer Spur ---- */
    S.hindernis = function (schluessel, d) {
      let g = gaeste.get(schluessel);
      if (!g) { const body = w3.createRigidBody(R.RigidBodyDesc.kinematicVelocityBased()), col = w3.createCollider(R.ColliderDesc.roundCuboid(d.hb - .14, (d.dach - .3) / 2 - .07, d.hl - .12, .07).setTranslation(0, .3 + (d.dach - .3) / 2, 0).setFriction(.3).setRestitution(.08).setCollisionGroups(gruppe(GR.WAGEN, GR.WAGEN)), body); g = { body, von: schluessel, masse: d.masse || 1400 }; col.gast36 = g; gaeste.set(schluessel, g); }
      g.d = d; g.da = S.bild; g.body.setTranslation({ x: d.x, y: d.y, z: d.z }, true); g.body.setRotation({ x: 0, y: Math.sin(d.gier / 2), z: 0, w: Math.cos(d.gier / 2) }, true); g.body.setLinvel({ x: d.vx || 0, y: 0, z: d.vz || 0 }, true); return g;
    };
    S.hindernisWeg = (s) => { const g = gaeste.get(s); if (g) { w3.removeRigidBody(g.body); gaeste.delete(s); } };
    S.bild = 0; S.neuesBild = () => { S.bild++; }; S.altesWeg = () => { for (const [s, g] of gaeste) if (g.da !== S.bild) S.hindernisWeg(s); };

    /* ---- Ein Teilschritt fuer einen Wagen ---- */
    function raeder(k, dt) {
      lies(k); const { K, E, p, v, a, L, U, F, body } = k, m = K.masse, n = k.raeder.length, hilfe = k.hilfe === undefined ? S.hilfe : k.hilfe, tot = !!k.tot;
      lenke(k, dt);
      const sx = p.x + U[0] * K.sp, sy = p.y + U[1] * K.sp, sz = p.z + U[2] * K.sp, auf = U[1] > .28, vl = k.vl, av = Math.abs(vl), gas = tot ? 0 : klemm(E.gas, 0, 1), brems = klemm(E.brems, 0, 1);
      /* Gas, Bremse und Rueckwaertsgang */
      let zug = 0, halt = 0; const kraft = k.kraft === undefined ? 1 : k.kraft, vmax = K.vmax * (.7 + .3 * kraft);
      if (gas > .02) { if (vl < -.5) halt = gas; else zug = K.zug * kraft * gas * Math.max(0, 1 - Math.pow(Math.max(0, vl) / vmax, 2)); }
      if (brems > .02) { if (vl > .25) { halt = Math.max(halt, brems); k.pauseR = k.von && k.von.ki ? 0 : .24; } else if (k.pauseR > 0 || E.hand || gas > .02) { k.pauseR = Math.max(0, k.pauseR - dt); halt = Math.max(halt, .5); } else if (!tot) zug = -K.zug * .62 * brems * Math.max(0, 1 - Math.pow(Math.max(0, -vl) / (K.vmax * .30), 2)); } else k.pauseR = 0;
      const rollen = (k.rollt ? 3.2 : .42) + av * .055; let unten = 0, quietsch = 0;
      const last = (px, py, pz) => { const rx = px - sx, ry = py - sy, rz = pz - sz; return [v.x + a.y * rz - a.z * ry, v.y + a.z * rx - a.x * rz, v.z + a.x * ry - a.y * rx]; };
      const nass = 1 - .26 * klemm(o.nass ? o.nass() : 0, 0, 1), imp = { x: 0, y: 0, z: 0 }, ort = { x: 0, y: 0, z: 0 };
      for (const r of k.raeder) {
        const ay = r.r + HART, hx = p.x + L[0] * r.x + U[0] * ay + F[0] * r.z, hy = p.y + L[1] * r.x + U[1] * ay + F[1] * r.z, hz = p.z + L[2] * r.x + U[2] * ay + F[2] * r.z;
        const b = o.boden(hx, hz, p.y + .7); r.h = r.h === null || b < r.h ? b : Math.min(b, r.h + (1.5 + av * .30) * dt);      // Bordstein: das Rad klettert, es springt nicht
        const rr = r.ab ? r.r * .40 : r.r, laenge = auf ? (hy - r.h) / U[1] - rr : 9,      /* Rad ab: die Ecke steht auf der Bremsscheibe */ druck = HART + r.feder - laenge - r.schaden * .05; r.kontakt = auf && druck > 0;
        if (!r.kontakt) { r.weg = r.feder; r.fz = 0; r.rutsch = 0; r.block = false; continue; } unten++;
        r.weg = klemm(laenge - HART, -.13, r.feder);                       // so weit haengt die Nabe unter der Ruhelage
        const cx = hx - U[0] * (laenge + rr), cz = hz - U[2] * (laenge + rr), vc = last(cx, r.h, cz), tief = Math.max(0, -.09 - (laenge - HART));
        /* Zugstufe hart, Druckstufe weich: ein Bordstein schluckt sich weg und wirft die Nase nicht hoch. */
        let fz = r.steif * druck - r.daempf * vc[1] * (vc[1] > 0 ? 2.4 : .6) + tief * r.steif * 3.5; fz = klemm(fz, 0, r.last * 6); r.fz = fz; r.px = cx; r.py = r.h; r.pz = cz;
        /* ---- Reifen ---- */
        const de = r.vorn ? k.lenk : 0, co = Math.cos(de), si = Math.sin(de), fx = k.fx * co + k.fz * si, fzz = k.fz * co - k.fx * si, vr = vc[0] * fx + vc[2] * fzz, vs = vc[0] * fzz - vc[2] * fx;
        const N = Math.min(fz, r.last * 2.4), mu = K.mu * nass * k.haft * (1 - .55 * r.schaden) * (1 - .07 * (N / r.last - 1)), hoch = mu * N, me = m / n, schraeg = Math.atan2(Math.abs(vs), Math.abs(vr) + .6);
        const spitze = schraeg < .16 ? 1 : 1 - .24 * klemm((schraeg - .16) / .5, 0, 1), anteil = r.anteil;
        let laengs = 0, quer = 0;
        if (E.hand && !r.vorn) {                                           // blockiert: Reibung nur noch gegen die Rutschrichtung
          const g = Math.hypot(vr, vs), gl = hoch * .74, soll = g * me / dt * .5, f = Math.min(gl, soll); if (g > .02) { laengs = -vr / g * f; quer = -vs / g * f * .80; } r.block = g > 1; r.rutsch = g;
        } else {
          r.block = false; quer = -vs * me / dt * .30; const qm = hoch * spitze; let sch = Math.abs(quer) > qm; quer = klemm(quer, -qm, qm);
          laengs = zug * m * anteil; const br = halt * mu * N * .97 + rollen * me * (halt || gas > .02 && zug > 0 ? 0 : 1) + (r.ab ? .55 * mu * N : 0); if (br > 0) laengs -= klemm(vr * me / dt * .5, -br, br);
          /* Mit Hilfe geht Seitenfuehrung vor (ABS, Antriebsregelung), ohne kann man das Heck mit Gas ausbrechen lassen */
          const vor = .55 + .40 * hilfe, lm = Math.sqrt(Math.max(0, hoch * hoch - quer * quer * vor)); if (Math.abs(laengs) > lm) { if (Math.abs(laengs) > lm * 1.25) sch = true; laengs = klemm(laengs, -Math.max(lm, hoch * .25), Math.max(lm, hoch * .25)); }
          const ges = Math.hypot(laengs, quer); if (ges > hoch) { laengs *= hoch / ges; quer *= hoch / ges; } r.rutsch = sch ? Math.hypot(vs, halt > .6 ? vr * .12 : 0) : 0;
        }
        quietsch = Math.max(quietsch, r.rutsch * klemm(N / r.last, 0, 1));
        imp.x = 0; imp.y = fz * dt; imp.z = 0; ort.x = cx; ort.y = r.h; ort.z = cz; body.applyImpulseAtPoint(imp, ort, true);
        /* Seitenkraft greift hoeher an, als sie muesste: weniger Neigung, ruhigeres Fahren. Bus und Lkw neigen sich fast voll. */
        imp.x = (fx * laengs + fzz * quer) * dt; imp.y = 0; imp.z = (fzz * laengs - fx * quer) * dt; ort.y = r.h + (sy - r.h) * (1 - K.wank) * klemm(.15 + hilfe, 0, 1); body.applyImpulseAtPoint(imp, ort, true);
      }
      k.kontakt = unten; k.quietsch = quietsch; k.luft = unten ? 0 : k.luft + dt;
      /* ---- Fahrhilfe um die Hochachse ---- */
      if (unten >= 2 && auf) {
        const ein = Math.abs(E.lenk || 0); let soll = av > .3 ? vl / k.stand * Math.tan(k.lenk) : 0; const gr = K.mu * k.haft * nass * G / Math.max(3, av) * (E.hand ? 1.5 : 1.05); soll = klemm(soll * (E.hand && av > 5 ? 1.55 : 1), -gr, gr);
        k.ruhe = ein < .05 && !E.hand ? k.ruhe + dt : 0;                   // ohne Lenken zieht er sanft gerade in die Strasse
        if (k.ruhe > .14 && vl > 4 && hilfe > .3) { const q = Math.PI / 2, ab = k.gier - Math.round(k.gier / q) * q; soll -= ab * (1.1 + klemm(av / 26, 0, 1)) * klemm((.21 - Math.abs(ab)) / .12, 0, 1) * klemm((k.ruhe - .14) / .22, 0, 1); }
        const st = (E.hand ? 2.2 : 5.5) * hilfe * klemm(av / 3, 0, 1); body.applyTorqueImpulse({ x: 0, y: k.I * klemm((soll - a.y) * st, -14, 14) * dt, z: 0 }, true);
      }
      /* Mit Hilfe: in der Luft gerade halten, kurz vor dem Umkippen abfangen */
      if (hilfe > .3 && U[1] > .35 && (!unten || U[1] < .93)) { const f = (unten ? 1.8 : 2.6) * hilfe * m; body.applyTorqueImpulse({ x: (U[2] * -f - a.x * m * .5) * dt, y: 0, z: (U[0] * f - a.z * m * .5) * dt }, true); }
      const lw = m * .00042 * v.x * Math.abs(v.x), lz = m * .00042 * v.z * Math.abs(v.z); body.applyImpulse({ x: -lw * dt, y: 0, z: -lz * dt }, true);
    }

    /* ---- Woran ist er gestossen? ---- */
    function stoesse(k, vor) {
      const v = k.body.linvel(); let dx = v.x - vor.x, dy = v.y - vor.y + G * H, dz = v.z - vor.z, w = Math.hypot(dx, dy, dz); const O = k.offen; if (w < .35 && !O) return;
      let ort = null, gegen = null;
      for (const c of k.kisten) w3.contactPairsWith(c, (c2) => { if (gegen && !gegen.boden36) return; w3.contactPair(c, c2, (mf) => { if (!mf.numSolverContacts()) return; const q = mf.solverContactPoint(0); if (q && Number.isFinite(q.x)) { ort = { x: q.x, y: q.y, z: q.z }; gegen = c2; } }); });
      /* Schnelle Wagen haelt Rapier eine Winzigkeit VOR der Wand an. Der Kontakt steht erst im naechsten Schritt da. */
      if (!gegen) { if (Math.hypot(dx, dz) > 1.2) k.offen = { dx, dy, dz, w, n: 3 }; else if (O && !--O.n) k.offen = null; return; }
      if (O) { k.offen = null; if (O.w > w) { dx = O.dx; dy = O.dy; dz = O.dz; w = O.w; } } S.zahl.stoesse++;
      const and = gegen.wagen36 || gegen.gast36, M = k.K.masse, N = gegen.wagen36 ? gegen.wagen36.K.masse : gegen.gast36 ? 1e9 : 1e9, wucht = w * (1 + M / N) / 1.08, art = gegen.boden36 ? 'boden' : and ? 'wagen' : 'wand';
      const A = k.stoss && k.stoss.t > 0 && k.stoss.gegen === gegen ? k.stoss : null;
      if (A) { A.wucht += wucht; A.t = .06; } else if (!k.stoss || wucht > k.stoss.wucht || k.stoss.t <= 0) k.stoss = { wucht, x: ort.x, y: ort.y, z: ort.z, nx: dx / w, ny: dy / w, nz: dz / w, art, gegen, wand: gegen.wand36 || null, wagen: gegen.wagen36 ? gegen.wagen36.von : gegen.gast36 ? gegen.gast36.von : null, t: .06, frisch: true };
    }

    /* ---- Wasser, Schaechte, Kaimauer: anstossen statt hineinfallen ----
       Gezaehlt werden zehn Punkte am Rand des Wagens. Es duerfen nie mehr davon
       ueber dem Loch haengen als vorher. Zurueck geht es immer. */
    function kante(k, ax, az) {
      if (!o.loch) return; const p = k.body.translation(); if (Math.hypot(p.x - ax, p.z - az) < 1e-4) return; lies(k); const yr = Math.min(p.y, o.boden(p.x, p.z, p.y + .7));
      if (k.U[1] < .5) { if (o.loch(p.x, p.z, yr)) zurueck(true, true, [p.x, p.z]); return; }
      const zaehle = (x, z) => { let n = 0, sx = 0, sz = 0; for (let j = 0; j < 10; j++) { const l = (Math.floor(j / 2) / 2 - 1) * k.hl * .96, q = (j % 2 ? 1 : -1) * k.hb * .9, u = x + k.fx * l + k.fz * q, t = z + k.fz * l - k.fx * q; if (o.loch(u, t, yr)) { n++; sx += u; sz += t; } } return n ? [n, sx / n, sz / n] : null; };
      const neu = zaehle(p.x, p.z); if (!neu) { k.imLoch = 0; return; } const vorher = zaehle(ax, az), n0 = vorher ? vorher[0] : 0; k.imLoch = neu[0];
      if (neu[0] <= n0) { if (n0) { const dx = p.x - neu[1], dz = p.z - neu[2], l = Math.hypot(dx, dz) || 1, v = k.body.linvel(); if (v.x * dx / l + v.z * dz / l < .8) k.body.setLinvel({ x: v.x + dx / l * .12, y: v.y, z: v.z + dz / l * .12 }, true); } return; }
      const nx = zaehle(p.x, az), nz = zaehle(ax, p.z); if ((nx ? nx[0] : 0) <= n0) zurueck(false, true, neu); else if ((nz ? nz[0] : 0) <= n0) zurueck(true, false, neu); else zurueck(true, true, neu);
      function zurueck(x, z, wo) { const v = k.body.linvel(), quer = Math.hypot(x ? v.x : 0, z ? v.z : 0), w = k.body.angvel(); k.body.setTranslation({ x: x ? ax : p.x, y: p.y, z: z ? az : p.z }, true); k.body.setLinvel({ x: x ? v.x * -.12 : v.x * .995, y: v.y, z: z ? v.z * -.12 : v.z * .995 }, true); if (quer < 1.5) k.body.setAngvel({ x: w.x, y: w.y * .6, z: w.z }, true);
        if (quer > 3 && (!k.stoss || k.stoss.t <= 0)) k.stoss = { wucht: quer * .6, x: wo[1] === undefined ? p.x : wo.length > 2 ? wo[1] : wo[0], y: p.y + .5, z: wo.length > 2 ? wo[2] : wo[1], nx: 0, ny: 0, nz: 0, art: 'kante', gegen: null, wand: null, wagen: null, t: .1, frisch: true }; }
    }
    /* Lehnt er gerade an einer Wand? Richtung von der Wand weg. */
    S.anWand = function (k) {
      let nx = 0, nz = 0, n = 0; for (const c of k.kisten) w3.contactPairsWith(c, (c2) => { if (c2.boden36) return; w3.contactPair(c, c2, (mf, dreh) => { if (!mf.numContacts()) return; const q = mf.normal(), v = dreh ? 1 : -1; nx += q.x * v; nz += q.z * v; n++; }); });
      const l = Math.hypot(nx, nz); return n && l > .1 ? [nx / l, nz / l] : null;
    };

    /* ---- Kurz vor der Beruehrung ----
       Verkehr und Parkende stehen hier als starre Kaesten. Erst wenn ein Wagen
       sie im naechsten Augenblick trifft, werden sie zu echten Koerpern. So
       stossen zwei Massen aufeinander und nicht ein Wagen gegen eine Mauer. */
    function luecke(k, x, z, gier, hb, hl) {
      const ax = Math.sin(gier), az = Math.cos(gier), dx = x - k.p.x, dz = z - k.p.z; let best = -1e9, nx = 0, nz = 0;
      for (const [ux, uz] of [[k.fx, k.fz], [k.fz, -k.fx], [ax, az], [az, -ax]]) {
        const d = dx * ux + dz * uz, g = Math.abs(d) - (k.hl * Math.abs(k.fx * ux + k.fz * uz) + k.hb * Math.abs(k.fz * ux - k.fx * uz)) - (hl * Math.abs(ax * ux + az * uz) + hb * Math.abs(az * ux - ax * uz));
        if (g > best) { best = g; const s = Math.sign(d) || 1; nx = ux * s; nz = uz * s; }
      }
      return [best, nx, nz];
    }
    function nahtod(k) {
      const v = k.body.linvel(); k.v = v; if (o.befreie) for (const [von, g] of gaeste) {
        if (g.starr) continue; const d = g.d, weit = k.hl + d.hl + 1; if (Math.abs(d.x - k.p.x) > weit || Math.abs(d.z - k.p.z) > weit || Math.abs(d.y - k.p.y) > 2.2) continue;
        const [l, nx, nz] = luecke(k, d.x, d.z, d.gier, d.hb, d.hl), zu = (v.x - (d.vx || 0)) * nx + (v.z - (d.vz || 0)) * nz; if (zu < .12 || l > zu * H * 2 + .06) continue;
        if (o.befreie(von)) S.hindernisWeg(von); else g.starr = true;
      }
      if (o.parkFrei && k.wand) for (const c of k.wand) {
        if (!c.parkAuto || c.fest36 || c.h < 0) continue; const [l, nx, nz] = luecke(k, (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, 0, (c.x1 - c.x0) / 2, (c.z1 - c.z0) / 2), zu = v.x * nx + v.z * nz; if (zu < .8 || l > zu * H * 2 + .06) continue;
        if (o.parkFrei(c)) { const col = waende.get(c); if (col) { w3.removeCollider(col, false); waende.delete(c); } } else c.fest36 = true;
      }
    }

    /* ---- Zeit laeuft ---- */
    S.schritt = function (dt) {
      /* Jedes Bild wird genau ausgerechnet, in Teilschritten von hoechstens 1/120 s. Mit festem Takt
         und Rest wuerde der Wagen bei 144 Bildern je Sekunde sichtbar zittern. */
      if (!alle.size || !(dt > 1e-5)) return 0; dt = Math.min(dt, .1); const anzahl = Math.max(1, Math.ceil(dt / TAKT - 1e-6)); H = dt / anzahl; w3.timestep = H; if ((wandT -= dt) <= 0) { wandT = .05; waendeNeu(); } let n = 0;
      for (const k of alle) if (k.stoss && k.stoss.t > 0) k.stoss.t -= dt;
      while (n < anzahl) {
        n++; S.zahl.schritte++; const vor = [];
        for (const k of alle) {
          const p = k.body.translation(); raeder(k, H); nahtod(k);
          if (k.U[1] < .955 || k.luft > .12 || k.v.y < -3.5 || k.kontakt < 2) { bodenNeu(k); k.bodenT = .6; } else if (k.boden) { if ((k.bodenT -= H) <= 0) bodenWeg(k); else bodenNeu(k); }
          vor.push([k, k.body.linvel(), p.x, p.z]);
        }
        for (const g of gaeste.values()) { g.d.x += (g.d.vx || 0) * H; g.d.z += (g.d.vz || 0) * H; }
        w3.step(); for (const [k, v, ax, az] of vor) { stoesse(k, v); kante(k, ax, az); }
      }
      for (const k of alle) { lies(k); if (!Number.isFinite(k.p.x + k.p.y + k.v.x + k.q.w)) { k.kaputt36 = true; } } return n;
    };
    S.setze = (k, x, y, z, gier) => { k.body.setTranslation({ x, y, z }, true); k.body.setRotation({ x: 0, y: Math.sin(gier / 2), z: 0, w: Math.cos(gier / 2) }, true); k.body.setLinvel({ x: 0, y: 0, z: 0 }, true); k.body.setAngvel({ x: 0, y: 0, z: 0 }, true); for (const r of k.raeder) r.h = null; k.gut = null; lies(k); };
    S.lage = (k, x, y, z, q) => { k.body.setTranslation({ x, y, z }, true); k.body.setRotation(q, true); k.body.setLinvel({ x: 0, y: 0, z: 0 }, true); k.body.setAngvel({ x: 0, y: 0, z: 0 }, true); lies(k); };
    S.drehe = (k, y) => { const a = k.body.angvel(); k.body.setAngvel({ x: a.x, y, z: a.z }, true); };
    S.stosse = (k, x, y, z, ort) => { const m = k.K.masse; if (ort) k.body.applyImpulseAtPoint({ x: x * m, y: y * m, z: z * m }, ort, true); else k.body.applyImpulse({ x: x * m, y: y * m, z: z * m }, true); };
    /* Schwung direkt setzen: Ein frischer Körper kennt seine Masse erst nach dem ersten Schritt, ein Kraftstoß ginge ins Leere. */
    S.wurf = (k, x, y, z, wx, wy, wz) => { const v = k.body.linvel(), a = k.body.angvel(); k.body.setLinvel({ x: v.x + x, y: Math.max(v.y, 0) + y, z: v.z + z }, true); k.body.setAngvel({ x: a.x + wx, y: a.y + wy, z: a.z + wz }, true); };
    S.tempo = (k, x, z) => { const v = k.body.linvel(); k.body.setLinvel({ x, y: v.y, z }, true); };
    S.ende = () => { for (const k of [...alle]) S.ab(k); w3.free(); };
    S.welt = w3; return S;
  }
  root.CITY_FAHRPHYSIK36 = { welt, KLASSEN, HART };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CITY_FAHRPHYSIK36;
})(typeof window === 'undefined' ? globalThis : window);
