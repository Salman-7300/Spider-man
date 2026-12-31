/* ======================= Verkehr: fahren statt springen =======================
   Die Verkehrsregeln (Spur, Ampel, Vorfahrt) stehen weiter in game.js.
   Hier wird daraus eine Fahrt: Wer abbiegt, plant das 24 m vorher, blinkt,
   bremst auf Kurventempo, laesst den Gegenverkehr durch und faehrt einen
   echten Bogen. Dazu Federung, eingeschlagene Vorderraeder, und wer hinter
   einem abgestellten Wagen festsitzt, faehrt aussen herum.
   window.CITY_VERKEHR(THREE, o) -> { plan, tempo, fahren, stellen, takt, ... } */
(function () {
  'use strict';
  window.CITY_VERKEHR = function (T, o) {
    const klemm = (x, a, b) => x < a ? a : x > b ? b : x, glatt = (t) => { t = klemm(t, 0, 1); return t * t * (3 - 2 * t); };
    const laenge = (c) => c.typ ? c.typ.laenge : 4.4;
    const vek = (axis, dir) => axis === 'x' ? [dir, 0] : [0, dir];
    const ort = (axis, s, lane) => axis === 'x' ? [s, lane] : [lane, s];
    const zahl = { bogen: 0, verworfen: 0, ausweichen: 0 };
    let boegen = [];

    /* ---- Vor der Kreuzung entscheiden ----
       Entschieden wird mit derselben Funktion wie immer, nur an einem
       Stellvertreter: Object.create(car) liest alles vom Wagen, schreibt
       aber nur in sich selbst. */
    function plan(car) {
      if (car.bogen || car.held) return;
      const d = o.abstand(car); if (!(d < 200)) { car.plan = null; return; }
      const linie = Math.round((car.s + car.dir * d) * 10) / 10, id = car.axis + car.dir + linie, frueh = car.notfall ? 15 : car.flucht ? 20 : 42;
      if (car.planId !== id) {
        if (d > frueh) return;
        car.planId = id; car.plan = car.will = null; car.wartBogen = 0;
        const p = Object.create(car); p.s = linie; if (!o.lenke(p, linie)) return;
        const v0 = vek(car.axis, car.dir), v1 = vek(p.axis, p.dir), rechts = v1[0] * -v0[1] + v1[1] * v0[0] > 0;
        car.will = { axis: p.axis, lane: p.lane, dir: p.dir, linie, rechts, v0, v1, muss: !o.weiter(car, linie) };
        /* Rechts ab von der rechten Spur, links ab von der linken. */
        const spur = o.einordnen(car, rechts); if (Math.abs(spur - car.lane) > 1 && !car.flucht && !car.notfall) wechseln(car, spur);
      }
      const W = car.will; if (W && W.muss && car.um && d < 20) { car.um = Math.abs(car.quer || 0) < .3 ? null : { q: 0, bis: car.s, spur: null }; if (!car.um) car.quer = 0; }
      if (!W || car.plan || car.um && !(W.muss && d < 14) || d > (car.flucht || car.notfall ? 20 : 25)) return;
      if (!car.flucht && !car.notfall && Math.abs(o.einordnen(car, W.rechts) - car.lane) > 1 && !W.muss) { car.will = null; zahl.verworfen++; return; }
      const lang = laenge(car) > 6.5, C = car.axis === 'x' ? [W.lane, car.lane] : [car.lane, W.lane], sC = car.axis === 'x' ? C[0] : C[1], vor = (sC - car.s) * car.dir;
      const r = Math.max(2.4, Math.min(W.rechts ? (lang ? 7.2 : 5.2) : (lang ? 9.4 : 7.6), vor - .3));
      car.plan = Object.assign({ r, C, sA: sC - car.dir * r }, W); car.will = null;
    }
    const nebenan = (car, lane, dir, vorn, hinten) => o.cars.some((c) => { if (c === car || c.aus || c.axis !== car.axis || Math.abs(c.lane + (c.um ? c.um.q : 0) - lane) > 1.2 && Math.abs(c.lane - lane) > 1.2) return false; const l = (c.s - car.s) * car.dir, h = laenge(c) / 2, dv = (c.tempoJetzt || 0) * c.dir * car.dir - (car.tempoJetzt || 0); return l > -hinten - h - Math.max(0, dv) * 2 && l < vorn + h + Math.max(0, -dv) * 2; });
    function wechseln(car, lane) {
      if (car.um || nebenan(car, lane, car.dir, laenge(car) / 2 + 6, laenge(car) / 2 + 8)) return false;
      car.um = { q: lane - car.lane, bis: car.s + car.dir * 1e4, spur: lane }; zahl.spurwechsel = (zahl.spurwechsel || 0) + 1; return true;
    }
    const kurvenTempo = (car) => Math.sqrt((car.flucht ? 17 : car.notfall ? 7.5 : laenge(car) > 6.5 ? 2.4 : 3.4) * car.plan.r);

    /* Ist die Ausfahrt frei, und kommt beim Linksabbiegen niemand entgegen? */
    function frei(car) {
      const P = car.plan, bx = P.C[0] + P.v1[0] * P.r, bz = P.C[1] + P.v1[1] * P.r, L = laenge(car);
      for (const c of o.cars) {
        if (c === car || c.aus || c.klemmVon === car) continue; const m = c.mesh.position;                         // wer auf mich wartet, haelt mich nicht auf
        /* Quer ueber die Nachbarspur abbiegen: erst, wenn neben mir niemand ist. */
        if (o.genau && c.axis === car.axis && c.dir === car.dir && !c.bogen) { const q = (m.x - car.mesh.position.x) * P.v1[0] + (m.z - car.mesh.position.z) * P.v1[1], l = (c.s - car.s) * car.dir; if (q > 1 && q < 9 && l > -(L + laenge(c)) / 2 - (car.wartBogen > 6 ? 0 : 5) && l < 13) { car.grund = 'frei1:' + c.nr; return false; } }
        if (Math.abs(m.x - bx) > 45 || Math.abs(m.z - bz) > 45) continue;
        const dB = Math.hypot(m.x - bx, m.z - bz); if (dB < (L + laenge(c)) / 2 + 1.2 && !(c.axis === P.axis && c.dir === P.dir && (c.tempoJetzt || 0) > 4)) { car.grund = 'frei2:' + c.nr; return false; }
        if (c.bogen && c.bogen.linie === P.linie && Math.hypot(m.x - P.C[0], m.z - P.C[1]) < 14) { car.grund = 'frei3:' + c.nr; return false; }
        if (!P.rechts && !c.held && c.axis === car.axis && c.dir === -car.dir) { const e = (P.linie - c.s) * c.dir; if (e > -5 && e < 9 + (c.tempoJetzt || 0) * 2.3 && (c.tempoJetzt || 0) > .8 && Math.abs(c.lane - car.lane) < 13) { car.grund = 'frei4:' + c.nr; return false; } }
      }
      return true;
    }
    /* Steht etwas in Fahrtrichtung? Fuer Wagen im Bogen und alle dahinter. */
    function kegel(car, x, z, fx, fz, gegen) {
      let nah = 99;
      for (const c of gegen) {
        if (c === car || c.aus) continue; const m = c.mesh.position, dx = m.x - x, dz = m.z - z, l = dx * fx + dz * fz; if (l < 0 || l > 17) continue;
        const dreh = Math.abs(Math.sin(c.mesh.rotation.y) * fx + Math.cos(c.mesh.rotation.y) * fz), hl = laenge(c) / 2, vorn = hl * dreh + 1 * (1 - dreh), seit = 1 * dreh + hl * (1 - dreh);
        if (Math.abs(dx * fz - dz * fx) > seit + 1.05) continue; nah = Math.min(nah, l - vorn - laenge(car) / 2);
      }
      return nah;
    }
    /* Ist noch jemand quer oder im Bogen auf der Kreuzung vor uns? Dann erst
       raeumen lassen, auch bei Gruen. */
    function belegt(car) {
      const d = o.abstand(car), halt = d - (11.3 + laenge(car) / 2); if (halt < -.4 || halt > 9) return -1;
      const k = car.s + car.dir * d, q = o.mitte(car), kx = car.axis === 'x' ? k : q, kz = car.axis === 'x' ? q : k;
      for (const c of o.cars) { if (c === car || c.aus || c.held || c.klemmVon === car || c.axis === car.axis && !c.bogen) continue; const m = c.mesh.position; const w = 5 + laenge(c) / 2; if (Math.abs(m.x - kx) < w && Math.abs(m.z - kz) < w) return halt; }
      return -1;
    }
    /* Kommt man drueben auch wieder herunter? Steht hinter der Kreuzung schon
       einer, bleibt man vor der Haltelinie - sonst steht man quer im Weg. */
    function drueben(car) {
      const d = o.abstand(car), L = laenge(car), halt = d - (11.3 + L / 2); if (halt < -.4 || halt > 11 || car.plan && !(car.plan.sA > 1e8)) return -1;
      for (const c of o.cars) { if (c === car || c.aus || c.axis !== car.axis || c.dir !== car.dir || c.bogen || Math.abs(c.lane - car.lane) > 1.2 || (c.tempoJetzt || 0) > 2.6) continue; const l = (c.s - car.s) * car.dir - laenge(c) / 2; if (l > d - 6 && l < d + 9.5 + L + 1.2) return halt; }
      return -1;
    }
    /* Alle Tempovorgaben aus dem Abbiegen. */
    function tempo(car, ziel, dt) {
      car.grund = '';
      if (car.bogen) {
        const m = car.mesh.position, y = car.mesh.rotation.y; ziel = Math.min(ziel, Math.sqrt((car.flucht ? 17 : car.notfall ? 7.5 : 3.4) * car.bogen.r));
        if (!car.flucht && !o.genau) { const n = kegel(car, m.x, m.z, Math.sin(y), Math.cos(y), o.cars); if (n < 1.4 && (car.bogenWart = (car.bogenWart || 0) + dt) < 3.2) return 0; if (n < 1.4) return Math.min(ziel, 1.6); }
        return ziel;
      }
      if (!car.flucht && !o.genau && boegen.length) { const m = car.mesh.position, v = vek(car.axis, car.dir), n = kegel(car, m.x, m.z, v[0], v[1], boegen); if (n < 7) ziel = Math.min(ziel, Math.max(0, (n - 1.6) * 1.1)); }
      if (!car.flucht) { const h = belegt(car); if (h >= 0) car.grund = 'belegt'; if (h >= 0 && (car.raeumT = (car.raeumT || 0) + ((car.tempoJetzt || 0) < .3 ? dt : 0)) < 7) ziel = Math.min(ziel, Math.sqrt(7 * h)); else if (h < 0) car.raeumT = 0; const w = drueben(car); if (w >= 0) { car.grund = 'drueben'; ziel = Math.min(ziel, Math.sqrt(7 * Math.max(0, w))); } }
      const P = car.plan; if (!P) return ziel;
      const d = (P.sA - car.s) * car.dir, vk = kurvenTempo(car); ziel = Math.min(ziel, Math.sqrt(vk * vk + 2 * (car.flucht ? 11 : 2.8) * Math.max(0, d)));
      if (!car.flucht && d < 4 + (car.tempoJetzt || 0) * .8 && !frei(car)) {
        ziel = Math.min(ziel, Math.sqrt(6 * Math.max(0, d - .3))); if ((car.tempoJetzt || 0) < .4) car.wartBogen += dt;
        if (car.wartBogen > 5 && !P.muss) { const w = o.weiter(car, P.linie); if (w) { car.plan = null; zahl.verworfen++; } else P.muss = true; }
        P.halt = car.wartBogen < 11;
      } else P.halt = false;
      return ziel;
    }

    /* ---- Der Bogen ---- */
    function fahren(car, v, dt) {
      const P = car.plan;
      if (!car.bogen) {
        if (!P) return false;
        const s = car.s + car.dir * v * dt; if ((s - P.sA) * car.dir < 0) return false;
        if (P.halt && v < 1.2) { car.s = P.sA; return true; }
        const k = .5523 * P.r, A = [P.C[0] - P.v0[0] * P.r, P.C[1] - P.v0[1] * P.r], B = [P.C[0] + P.v1[0] * P.r, P.C[1] + P.v1[1] * P.r], q = car.quer || 0;
        car.bogen = { p: [A, [A[0] + P.v0[0] * k, A[1] + P.v0[1] * k], [B[0] - P.v1[0] * k, B[1] - P.v1[1] * k], B], L: 1.5708 * P.r, u: Math.max(0, (s - P.sA) * car.dir), r: P.r, plan: P, linie: P.linie, neu: false, q };
        car.plan = null; car.bogenWart = 0; zahl.bogen++; boegen.push(car);
      } else car.bogen.u += v * dt;
      const b = car.bogen, t = Math.min(1, b.u / b.L);
      if (b.wende) {
        const W = b.wende, c = Math.cos(Math.PI * t), e = Math.sin(Math.PI * t), sl = W.s + W.dir * e * b.r, ql = W.mitte + (W.lane - W.mitte) * c, ds = W.dir * c, dq = -Math.sign(W.lane - W.mitte) * e;
        [b.x, b.z] = ort(car.axis, sl, ql); b.ry = car.axis === 'x' ? Math.atan2(ds, dq) : Math.atan2(dq, ds); car.s = sl;
        if (t >= 1) { car.s = W.s; car.bogen = null; boegen = boegen.filter((c2) => c2 !== car); }
        return true;
      }
      const m = 1 - t, p = b.p, w = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t], w1 = [3 * m * m, 6 * m * t, 3 * t * t];
      b.x = w[0] * p[0][0] + w[1] * p[1][0] + w[2] * p[2][0] + w[3] * p[3][0]; b.z = w[0] * p[0][1] + w[1] * p[1][1] + w[2] * p[2][1] + w[3] * p[3][1];
      const dx = w1[0] * (p[1][0] - p[0][0]) + w1[1] * (p[2][0] - p[1][0]) + w1[2] * (p[3][0] - p[2][0]), dz = w1[0] * (p[1][1] - p[0][1]) + w1[1] * (p[2][1] - p[1][1]) + w1[2] * (p[3][1] - p[2][1]);
      b.ry = Math.atan2(dx, dz);
      /* In der Mitte wechselt der Wagen auch fuer die Regeln die Strasse. */
      if (!b.neu && t >= .5) { b.neu = true; car.axis = b.plan.axis; car.lane = b.plan.lane; car.dir = b.plan.dir; car.kreuzung = null; car.planId = null; o.grenzen(car); }
      car.s = car.axis === 'x' ? b.x : b.z;
      if (t >= 1) { car.s = (car.axis === 'x' ? b.p[3][0] : b.p[3][1]) + car.dir * (b.u - b.L); car.bogen = null; car.quer = 0; boegen = boegen.filter((c) => c !== car); }
      return true;
    }

    /* Am Ende der Bruecke: Kehrtwende auf die Gegenspur. car.dir und
       car.lane sind schon die neuen. */
    function wenden(car, alteLane, alteDir) {
      const r = Math.abs(car.lane - alteLane) / 2; car.plan = car.will = null; car.planId = null; car.bogenWart = 0;
      car.bogen = { wende: { s: car.s, dir: alteDir, lane: alteLane, mitte: (car.lane + alteLane) / 2 }, L: Math.PI * r, u: 0, r, x: 0, z: 0, ry: 0, plan: { rechts: false } }; boegen.push(car); fahren(car, 0, 0);
    }

    /* ---- Um ein Hindernis herum ----
       Nur wenn es steht und die andere Spur frei ist. */
    function umfahren(car, abst, hl) {
      if (car.um || car.bogen || car.plan && (car.plan.sA - car.s) * car.dir < abst + 14 || o.abstand(car) < abst + 13) return false;
      const spur = o.nachbar(car); let q, bis = car.s + car.dir * (abst + hl + laenge(car) / 2 + 3);
      if (spur !== null) { if (nebenan(car, spur, car.dir, abst + 10, 12)) return false; q = spur - car.lane; }
      else { const g = o.gegenspur(car); if (g === null || nebenan(car, g, -car.dir, abst + hl * 2 + 34, 3)) return false; q = (g - car.lane) * .82; }
      car.um = { q, bis, spur }; zahl.ausweichen++; return true;
    }

    /* ---- Lage im Bild: Bogen, Versatz, Federung, Vorderraeder ---- */
    function stellen(car, zx, zh, zz, zy, v, dt) {
      const M = car.mesh, F = car.fed || (car.fed = { n: 0, nv: 0, r: 0, rv: 0, v, ry: zy, st: 0 }); if (M.rotation.order !== 'YXZ') M.rotation.order = 'YXZ';
      let x = zx, z = zz, ry = zy; const b = car.bogen;
      if (car.um) { const U = car.um, da = (U.bis - car.s) * car.dir <= 0, z2 = da ? 0 : U.q, neu = (car.quer || 0) + klemm(z2 - (car.quer || 0), -1, 1) * Math.min(1, dt * (.35 + Math.abs(v) * .16));
        /* Ist daneben jemand, bleibt er, wo er ist; wird nichts frei, geht es zurueck auf die alte Spur. */
        if (!o.seitlich || Math.abs(neu - (car.quer || 0)) < 1e-4 || o.seitlich(car, neu)) { car.quer = neu; U.zu = 0; } else if ((U.zu = (U.zu || 0) + dt) > 1.1 && !da) { U.bis = car.s; U.spur = null; U.q = 0; zahl.abgebrochen = (zahl.abgebrochen || 0) + 1; } if (da && Math.abs(car.quer) < .05) { car.quer = 0; car.um = null; } if (U.spur !== null && Math.abs(car.quer - U.q) < .06) { car.lane += U.q; car.quer = 0; F.q = 0; car.um = null; if (car.axis === 'x') z = car.lane; else x = car.lane; } }
      if (b) { x = b.x; z = b.z; ry = b.ry; }
      else if (car.quer) { const alt = F.q || 0; if (car.axis === 'x') z += car.quer; else x += car.quer; const dq = (car.quer - alt) / Math.max(dt, .001), vv = Math.max(v, .8); ry += klemm(Math.atan2(dq, vv), -.45, .45) * (car.axis === 'x' ? -car.dir : car.dir); }
      F.q = car.quer || 0;
      const p = M.position;
      /* Vom Helden angeschoben: rollt mit, bremst sich fest und kehrt spaeter sanft auf seine Spur zurueck. */
      if (car.schub) {
        if (car.schub.k36) { car.s = car.axis === 'x' ? p.x : p.z; car.tempoJetzt = 0; F.v = 0; F.ry = M.rotation.y; return; }      // echter Koerper nach einem Unfall, siehe fahrwerk36.js
        const S = car.schub, X = car.axis === 'x', d1 = Math.exp(-dt * 2.1), d2 = Math.exp(-dt * 3.4); S.t -= dt; p.x += S.x * dt; p.z += S.z * dt; S.x *= X ? d1 : d2; S.z *= X ? d2 : d1; S.d *= Math.exp(-dt * 3.5);
        const ab = (X ? p.z : p.x) - car.lane; if (Math.abs(ab) > 3.3) { if (X) { p.z = car.lane + Math.sign(ab) * 3.3; S.z = 0; } else { p.x = car.lane + Math.sign(ab) * 3.3; S.x = 0; } }
        const v2 = Math.hypot(S.x, S.z); if (v2 > .6) for (const q of o.cars) { if (q === car || q.held || q.aus || q.flucht || q.eventId || q.schub) continue; const u = q.mesh.position, ux = u.x - p.x, uz = u.z - p.z; if (ux * ux + uz * uz > 20 || ux * S.x + uz * S.z < 0) continue; loesen(q); q.schub = { x: S.x * .7, z: S.z * .7, d: 0, t: .8 }; S.x *= .5; S.z *= .5; }
        car.s = X ? p.x : p.z; car.tempoJetzt = 0; F.v = 0; F.ry = M.rotation.y + S.d * dt; M.rotation.set(0, F.ry, 0); if (S.t <= 0 && v2 < .4) { car.schub = null; car.kurve = 3; car.sanft = 3; } return;
      }
      if (car.sanft > 0) car.sanft -= dt;
      if (car.kurve > 0) { const k = Math.min(1, dt * (car.sanft > 0 ? 1.3 : 4.5)); p.x += (x - p.x) * k; p.y += (zh - p.y) * k; p.z += (z - p.z) * k; let d = ry - M.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); ry = M.rotation.y + d * k; }
      else p.set(x, zh, z);
      const a = klemm((v - F.v) / Math.max(dt, .002), -12, 8); F.v = v; let g = Math.atan2(Math.sin(ry - F.ry), Math.cos(ry - F.ry)) / Math.max(dt, .002); F.ry = ry; if (Math.abs(g) > 3) g = 0;
      const h = Math.min(dt, .05), nz = klemm(-a * .0034, -.012, .022), rz = klemm(g * v * .0062, -.026, .026);
      F.nv += ((nz - F.n) * 85 - F.nv * 8) * h; F.n = klemm(F.n + F.nv * h, -.03, .03); F.rv += ((rz - F.r) * 70 - F.rv * 9) * h; F.r = klemm(F.r + F.rv * h, -.035, .035);
      M.rotation.set(F.n, ry, F.r);
      const R = M.userData.cityMotion, st = v > .3 ? klemm(Math.atan(laenge(car) * .6 * g / Math.max(v, 1.5)), -.55, .55) : F.st; F.st += (st - F.st) * Math.min(1, dt * 9);
      if (R && R.wheels) for (const q of R.wheels) if (q.front && q.steer) q.steer.rotation.y = F.st;
    }

    /* ---- Blinker: ein Netz fuer alle ---- */
    const MAX = 96, blink = new T.InstancedMesh(new T.BoxGeometry(.13, .045, .05), new T.MeshBasicMaterial({ color: 0xffa21c, toneMapped: false }), MAX), hilf = new T.Matrix4(), l = new T.Matrix4();
    blink.name = 'Verkehr · Blinker'; blink.frustumCulled = false; blink.instanceMatrix.setUsage(T.DynamicDrawUsage); blink.count = 0; o.szene.add(blink);
    let zeit = 0;
    function takt(dt, spieler) {
      zeit += dt; let n = 0;
      if ((zeit * 1.45) % 1 < .54) for (const c of o.cars) {
        const P = c.plan || c.will || c.bogen && c.bogen.plan, s = c.blinkt || (P ? (P.rechts ? -1 : 1) : c.um ? Math.sign(c.um.q) * (c.axis === "x" ? -c.dir : c.dir) : 0); if (!s || c.aus || c.flucht || n > MAX - 3) continue;
        const m = c.mesh; if (Math.abs(m.position.x - spieler.x) > 95 || Math.abs(m.position.z - spieler.z) > 95) continue;
        const H = m.userData.collisionHull, hb = H ? H.halfWidth : c.typ.breite / 2, hl = H ? H.halfLength : c.typ.laenge / 2, y = c.typ.art === 'bus' || c.typ.art === 'lkw' ? .95 : .70;
        m.updateMatrix(); for (const q of s === 2 ? [1, -1] : [s]) for (const e of [1, -1]) { if (n >= MAX) break; l.makeTranslation(q * (hb - .25), y, e * (hl - .06)); hilf.multiplyMatrices(m.matrix, l); blink.setMatrixAt(n++, hilf); }
      }
      blink.count = n; blink.visible = n > 0; if (n) blink.instanceMatrix.needsUpdate = true;
      if (boegen.length) boegen = boegen.filter((c) => c.bogen && !c.held && !c.aus);
    }
    function loesen(car) { car.bogen = car.plan = car.will = car.um = null; car.planId = null; car.quer = 0; car.fed = null; boegen = boegen.filter((c) => c !== car); }
    return { plan, tempo, fahren, wenden, stellen, takt, umfahren, loesen, zahl, blink, wer: () => boegen };
  };
})();
