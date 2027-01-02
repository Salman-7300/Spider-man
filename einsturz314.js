/* ======================= Jede Bauart fällt anders 3.14 =======================
   Bis 3.13 sackte jedes Haus gleich in sich zusammen (bruch39.js). Jetzt:

   ziegel  Die Fassade löst sich und klappt in Platten auf die Straße. Man sieht kurz in die Zimmer, dann
           schlägt Decke auf Decke, die Seitenwände fallen hinterher. Übrig bleiben Ziegel und Holzbalken.
   beton   Steht der Rest schief, kippt das Haus als Block, bricht dabei ein- oder zweimal durch und schlägt der
           Länge nach auf. Ist ein Nachbar im Weg, lehnt es sich an ihn an und rutscht an ihm herunter.
   glas    Erst platzen die Scheiben in einer Welle, dann fällt der obere Teil Geschoss für Geschoss durch den
           unteren. Übrig bleibt ein verbogenes Stahlgerippe in einem Feld aus Scherben.

   Reine Rechnung mit THREE. Schnittstelle wie CITY_BRUCH39.sturz: { gruppe, kisten, hoehe, ende, fall(t, still), ablauf }, dazu nach(t) für die Räumung der Fahrbahn.
   Prüfungen: tools/test-einsturz314.cjs */
(function (root) {
  'use strict';
  const B39 = root.CITY_BRUCH39 || (typeof require === 'function' ? require('./bruch39.js') : null);
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x, glatt = (x) => { x = klemm(x, 0, 1); return x * x * (3 - 2 * x); }, hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
  const DT = 1 / 120;

  function art(h) { const n = B39.bauart(h).name; return n === 'glas' ? 'glas' : /ziegel/.test(n) && h.h <= 34 ? 'ziegel' : 'beton'; }

  /** Fallrichtung auf eine Hausachse gelegt. Ein Haus kippt über eine Kante, nicht über eine Ecke. platz(x, z) liefert den freien Weg. */
  function achseWahl(lehne, platz) {
    const x = Math.abs(lehne.x), z = Math.abs(lehne.z), sx = Math.sign(lehne.x) || 1, sz = Math.sign(lehne.z) || 1; if (!platz) return x >= z ? { x: sx, z: 0 } : { x: 0, z: sz };
    const wx = x * (4 + Math.min(40, platz(sx, 0))), wz = z * (4 + Math.min(40, platz(0, sz))); return wx >= wz ? { x: sx, z: 0 } : { x: 0, z: sz };
  }

  /** Umkippen eines Stabs der Länge H um seine Fußkante. Liefert den Winkel über der Zeit bis zum Anschlag. */
  function kippen(H, max, w0 = .05, tempo = 1) {
    const l = []; let a = .015, w = w0; const k = 1.5 * 9.81 / Math.max(4, H) * tempo; for (let n = 0; n < 1800 && a < max; n++) { l.push(a); w += k * Math.sin(a) * DT; a += w * DT; } l.push(max);
    return { ende: (l.length - 1) * DT, winkel: (t) => { if (t <= 0) return 0; const q = t / DT, n = Math.floor(q); return n >= l.length - 1 ? max : (l[n] + (l[n + 1] - l[n]) * (q - n)) * Math.min(1, t / .25); } };
  }

  /* ---------- Schnittplan ---------- */
  /** Womit das Haus für den Einsturz zerlegt wird. b: äußere Kiste des Hauses samt Dachaufbauten, c: seine Kollision, L: Fallachse */
  function plan(h, b, c, L, { count, hoch, spar }) {
    const k = art(h), l = [];
    if (k !== 'ziegel') { for (let j = 0; j < count; j++) { const lo = hoch * j / count, hi = j === count - 1 ? b.y1 : hoch * (j + 1) / count; l.push({ box: { ...b, y0: lo - .001, y1: hi + .001 }, x: h.x, z: h.z, lo, hi }); } return l; }
    const a = L.x ? 'x' : 'z', t = L.x ? 'z' : 'x', n = L[a], V = n > 0 ? '1' : '0', R = n > 0 ? '0' : '1', dick = klemm((c[a + '1'] - c[a + '0']) * .14, .8, 1.3), dq = klemm((c[t + '1'] - c[t + '0']) * .12, .7, 1.1), dach = Math.max(c.h - .5, 3), halb = dach * .5;
    const teil = (rolle, v, u, box) => l.push({ rolle, v, u, box, x: (Math.max(box.x0, c.x0) + Math.min(box.x1, c.x1)) / 2, z: (Math.max(box.z0, c.z0) + Math.min(box.z1, c.z1)) / 2, lo: box.y0, hi: box.y1 });
    const wand = (rolle, box, teile) => { for (let v = 0; v < (spar ? 1 : 2); v++) for (let u = 0; u < teile; u++) { const q = { ...box, y0: v ? halb : -.001, y1: spar || v ? dach : halb }; if (teile > 1) { const m = (c[t + '0'] + c[t + '1']) / 2 + (hash(h.x, h.z) - .5) * 1.5; q[t + (u ? '0' : '1')] = m; } teil(rolle, v, u, q); } };
    const innenV = c[a + V] - n * dick, innenR = c[a + R] + n * dick;
    wand('front', { ...b, [a + R]: innenV }, spar ? 1 : 2); wand('hinten', { ...b, [a + V]: innenR }, 1);
    for (const s of ['0', '1']) wand(s === '0' ? 'seite0' : 'seite1', { ...b, [a + V]: innenV, [a + R]: innenR, [t + (s === '0' ? '1' : '0')]: c[t + s] + (s === '0' ? dq : -dq) }, 1);
    teil('dach', 1, 0, { ...b, y0: dach, y1: b.y1 }); return l;
  }

  /** Wo stehen die Wände eines Geschosses wirklich? Gesimse und Balkone ragen vor, Türme springen zurück.
      Gewogen wird die Fläche aller senkrechten Dreiecke je Seite. Maße relativ zum Geschoss: { x0, x1, z0, z1, y1 } oder null. */
  function waende(T, segment) {
    const F = [new Map(), new Map(), new Map(), new Map()], A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3(), E = new T.Vector3(); let y1 = -1e9; segment.updateMatrixWorld(true); const ort = segment.position;
    segment.traverse((m) => { const g = m.isMesh && m.geometry; if (!g || !g.attributes.position) return; const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, schritt = 3 * Math.max(1, Math.floor(n / 9000)); for (let k = 0; k + 2 < n; k += schritt) {
      const q = (j) => I ? I.getX(k + j) : k + j; A.fromBufferAttribute(P, q(0)).applyMatrix4(m.matrixWorld); B.fromBufferAttribute(P, q(1)).applyMatrix4(m.matrixWorld); C.fromBufferAttribute(P, q(2)).applyMatrix4(m.matrixWorld); y1 = Math.max(y1, A.y, B.y, C.y); N.subVectors(B, A).cross(E.subVectors(C, A)); const f = N.length(); if (f < 1e-6) continue;
      for (const [a, u] of [['x', 0], ['z', 2]]) if (Math.abs(N[a]) / f > .8) { const w = (A[a] + B[a] + C[a]) / 3 - ort[a], M = F[u + (w > 0 ? 1 : 0)], key = Math.round(w * 5); M.set(key, (M.get(key) || 0) + f); } } });
    const seite = (M, r) => { if (!M.size) return null; const mx = Math.max(...M.values()); let b = null; for (const [k, f] of M) if (f > mx * .3 && (b === null || k * r > b * r)) b = k; return b / 5; }, [x0, x1, z0, z1] = [seite(F[0], -1), seite(F[1], 1), seite(F[2], -1), seite(F[3], 1)]; return [x0, x1, z0, z1].some((v) => v === null) ? null : { x0, x1, z0, z1, y1: y1 - ort.y };
  }

  /** Geschossdecke nach dem echten Grundriss: waagerechter Schnitt durch die Fassade, zeilenweise gefüllt (auch L-förmige Häuser).
      Liefert eine Geometrie auf Höhe 0 oder null, wenn der Schnitt zu lückenhaft ist. */
  function grundriss(T, segment, W) {
    if (!W) return null; for (const u of [.4, 1.2, 2.2, 3.4]) { const g = schnittflaeche(T, segment, W, W.y1 - u); if (g) { g.userData.hoch = W.y1 - u; return g; } } return null;
  }
  function schnittflaeche(T, segment, W, h) {
    const ort = segment.position, L = [], V = [new T.Vector3(), new T.Vector3(), new T.Vector3()]; segment.updateMatrixWorld(true);
    segment.traverse((m) => { const g = m.isMesh && m.geometry; if (!g || !g.attributes.position) return; const P = g.attributes.position, I = g.index, n = I ? I.count : P.count; for (let k = 0; k + 2 < n; k += 3) { for (let j = 0; j < 3; j++) { V[j].fromBufferAttribute(P, I ? I.getX(k + j) : k + j).applyMatrix4(m.matrixWorld); V[j].x -= ort.x; V[j].y -= ort.y + h; V[j].z -= ort.z; } if (V[0].y > 0 === V[1].y > 0 && V[1].y > 0 === V[2].y > 0) continue; const q = []; for (let j = 0; j < 3; j++) { const a = V[j], b = V[(j + 1) % 3]; if (a.y > 0 !== b.y > 0) { const u = a.y / (a.y - b.y); q.push(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u); } } if (q.length === 4) L.push(q); } });
    const tief = W.z1 - W.z0, n = Math.max(3, Math.round(tief / .8)), dz = tief / n, R = []; let da = 0; for (let k = 0; k < n; k++) { const z = W.z0 + (k + .5) * dz; let a = 1e9, b = -1e9; for (const [x0, z0, x1, z1] of L) { if (z0 > z === z1 > z) continue; const x = x0 + (x1 - x0) * (z - z0) / (z1 - z0); a = Math.min(a, x); b = Math.max(b, x); } if (b - a > 1.2) { da++; R.push([z, Math.max(a, W.x0) + .22, Math.min(b, W.x1) - .22]); } else R.push(null); }
    if (da < n * .6) return null; const P = [], N = []; for (const q of R) { if (!q) continue; const g = new T.BoxGeometry(q[2] - q[1], .3, dz + .01).toNonIndexed(), p = g.attributes.position, m = g.attributes.normal; for (let k = 0; k < p.count; k++) { P.push(p.getX(k) + (q[1] + q[2]) / 2, p.getY(k), klemm(p.getZ(k) + q[0], W.z0 + .2, W.z1 - .2)); N.push(m.getX(k), m.getY(k), m.getZ(k)); } g.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
  }
  /** Ein Geschoss ausmessen. Geschieht beim Zerlegen, ein Geschoss je Bild. */
  function vermesse(T, e) { e.wand = waende(T, e.segment); e.grund = grundriss(T, e.segment, e.wand); return e; }

  /* ---------- Gemeinsames ---------- */
  const STEIN = {}, kastenGeo = (T) => STEIN.k || (STEIN.k = new T.BoxGeometry(1, 1, 1)), brockenGeo = (T) => STEIN.b || (STEIN.b = new T.DodecahedronGeometry(.5, 0));
  /** Viele Kästen in einem Netz. setze(i, x, y, z, sx, sy, sz, Quaternion|null, Farbe) */
  function schar(T, geo, mat, n, name) {
    const m = new T.InstancedMesh(geo, mat, n), M = new T.Matrix4(), p = new T.Vector3(), s = new T.Vector3(), E = new T.Quaternion(), F = new T.Color(); m.name = name; m.frustumCulled = false; m.receiveShadow = true;
    m.setze = (i, x, y, z, a, b, c, q, f) => { p.set(x, y, z); s.set(a, b, c); M.compose(p, q || E, s); m.setMatrixAt(i, M); if (f !== undefined) m.setColorAt(i, F.set(f)); m.instanceMatrix.needsUpdate = true; if (m.instanceColor && f !== undefined) m.instanceColor.needsUpdate = true; }; return m;
  }
  /** Zeitpunkte, an denen etwas geschieht. Läuft vorwärts, auch wenn Bilder fehlen. */
  function ablaufplan() { const l = []; let n = 0; return { um: (t, f) => { l.push({ t, f }); }, fertig: () => l.sort((a, b) => a.t - b.t), bis: (t, still) => { while (n < l.length && l[n].t <= t) { if (!still) l[n].f(); n++; } } }; }
  const deckel = (T, h, y, mat, e) => { const W = e.wand, w = W || { x0: -h.w / 2, x1: h.w / 2, z0: -h.d / 2, z1: h.d / 2 }, d = new T.Mesh(e.grund || new T.BoxGeometry(Math.max(.8, w.x1 - w.x0 - .5), .3, Math.max(.8, w.z1 - w.z0 - .5)), mat); d.position.y = W ? Math.min(y, e.grund ? Math.max(y < 0 ? y : -1e9, Math.min(y, e.grund.userData.hoch)) : W.y1 - .25) : y; if (!e.grund) { d.position.x = (w.x0 + w.x1) / 2; d.position.z = (w.z0 + w.z1) / 2; } d.name = 'Decke'; d.receiveShadow = true; return d; };
  /** Dachplatte, Gesimse und Aufbauten eines Hauses (Kästen mit Farbe) als ein Netz, damit sie mitfallen statt zu verschwinden */
  function aufbauten(T, teile, mitte) {
    if (!teile.length) return null; const P = [], N = [], C = [], F = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), v = new T.Vector3(), g0 = new T.BoxGeometry(1, 1, 1).toNonIndexed(), a = g0.attributes.position, b = g0.attributes.normal;
    for (const t of teile) { M.compose(p.set(t.x - mitte.x, t.y - mitte.y, t.z - mitte.z), Q.setFromEuler(E.set(t.rx || 0, t.ry || 0, t.rz || 0)), s.set(t.w, t.h, t.d)); F.set(t.farbe === undefined ? 0x8d9299 : t.farbe); for (let k = 0; k < a.count; k++) { v.fromBufferAttribute(a, k).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(b, k).applyQuaternion(Q); N.push(v.x, v.y, v.z); C.push(F.r, F.g, F.b); } }
    g0.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = new T.Mesh(g, aufbauten.stoff || (aufbauten.stoff = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92 }))); m.name = 'Dachaufbau'; m.receiveShadow = true; return m;
  }
  const wegDamit = (e) => { if (e.weg) return; e.weg = true; const g = e.segment; g.visible = false; if (g.parent) g.parent.remove(g); g.traverse((m) => { if (m.geometry && !m.userData.geteilt && m.geometry !== STEIN.k && m.geometry !== STEIN.b) m.geometry.dispose(); }); };
  const umfang = (h, w, z) => { const c = Math.cos(w), s = Math.sin(w), e = Math.min(h.w * .5 / Math.max(.01, Math.abs(c)), h.d * .5 / Math.max(.01, Math.abs(s))) + (z || .2); return { x: h.x + c * e, z: h.z + s * e, nx: c, nz: s }; };
  /* Vorboten: es knirscht, Putz rieselt, erste Brocken fallen */
  function vorboten(P, vor, h, i, H, B, opt) { const R = opt.rauch; for (let t = .05, k = 0; t < vor; t += .11, k++) P.um(t, () => { const q = umfang(h, hash(k, i + 1) * 6.283), y = 1 + hash(k * 3, i) * H * .7; R && R.rieseln({ x: q.x, y, z: q.z }, 2, { ziegel: B.ziegel }); if (R && k % 2) R.brocken({ x: q.x, y, z: q.z }, { x: q.nx * 2, y: 0, z: q.nz * 2 }, { n: 2, groesse: .22, farben: B.farben, dauer: 20 }); opt.klang && opt.klang('knirsch', .3 + .5 * t / vor); opt.wackel && opt.wackel(.05 * t / vor); }); }

  /* ================= Backstein ================= */
  function mauern(T, etagen, opt) {
    const { h, i, spar, rauch: R } = opt, B = B39.bauart(h), c = h.koll || { x0: h.x - h.w / 2, x1: h.x + h.w / 2, z0: h.z - h.d / 2, z1: h.z + h.d / 2, h: h.h }, L = opt.achse, a = L.x ? 'x' : 'z', t_ = L.x ? 'z' : 'x', H = c.h, kraft = klemm(H / 40, .3, .8), hl = (c[a + '1'] - c[a + '0']) / 2, hq = (c[t_ + '1'] - c[t_ + '0']) / 2, mitte = { x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2 };
    const S = reste(T, h, i, opt), g = S.gruppe, P = ablaufplan(), vor = klemm(.5 + H * .014, .6, 1.1) * (opt.stoss ? .5 : 1), achse = new T.Vector3(L.z, 0, -L.x), quer = new T.Vector3(L.x, 0, L.z), Q = new T.Quaternion(), O = new T.Vector3();
    const punkt = (u, v, q) => { const p = { x: mitte.x, y: v, z: mitte.z }; p[a] += L[a] * u; p[t_] += q || 0; return p; };
    /* Geschosse mit Zimmerwänden und ein paar Möbeln */
    const n = Math.max(2, Math.round(H / 3.4)), gh = H / n, JE = 9, innen = schar(T, kastenGeo(T), new T.MeshStandardMaterial({ roughness: .9 }), n * JE, 'Zimmer'), WAND = [0xc9b99a, 0x9fb0bb, 0xe0c98f, 0xb7a0a0, 0xa9b894, 0xd7cdb8], MOEBEL = [0x8a4b34, 0x34566e, 0x7c6a4c, 0xa33f36, 0x3f5b45]; g.add(innen); innen.castShadow = !spar;
    const fx = L.x ? hl * 2 - .7 : hq * 2 - .7, fz = L.x ? hq * 2 - .7 : hl * 2 - .7, yDecke = new Float32Array(n + 1), start = vor + .55, fallhoehe = (t) => { const s = Math.max(0, t - start); return .5 * 8.2 * s * s; };
    function zimmer(t) {
      const D = fallhoehe(t); yDecke[n] = H - D; for (let s = n - 1; s >= 0; s--) yDecke[s] = Math.max(.12 + s * .30 + S.hoehe * .25, Math.min(s * gh + .1, yDecke[s + 1] - .34));
      for (let s = 0; s < n; s++) {
        const y = yDecke[s], platz = Math.max(.1, Math.min(gh, yDecke[s + 1] - y)), gesackt = s * gh + .1 - y, k = klemm(gesackt / gh, 0, 1) * (.20 + .22 * hash(s, i)) * (1 - klemm((gesackt - gh * s * .8) / 3, 0, 1) * .5); Q.setFromAxisAngle(achse, k); const kippU = (u, v) => { O.set(L.x * u, v, L.z * u).applyQuaternion(Q); return O; };
        innen.setze(s * JE, mitte.x, y, mitte.z, fx, .22, fz, Q, s ? 0x8d6a48 : 0x857b6c); const wf = WAND[(s * 2 + i) % WAND.length], w2 = WAND[(s * 3 + i + 1) % WAND.length], hw = platz - .2, offen = hw > .5;
        const wand = (j, u, q, su, sq, f, hh, yy) => { const o = kippU(u, (yy || 0) + (hh || hw) / 2 + .1), p = { x: mitte.x + o.x, y: y + o.y, z: mitte.z + o.z }; p[t_] += q; innen.setze(s * JE + j, p.x, p.y, p.z, offen ? (L.x ? su : sq) : 0, offen ? (hh || hw) : 0, offen ? (L.x ? sq : su) : 0, Q, f); };
        wand(1, -hl * .15, 0, .14, hq * 2 - .8, wf); wand(2, hl * .42, hq * (hash(s, i + 4) - .5) * .7, hl * 1.1, .14, w2); wand(3, -hl * .75, 0, .1, hq * 2 - .8, w2);
        for (let m = 0; m < 5; m++) { const z = (q) => hash(s * 7 + m, i + q), mh = Math.min(hw, .45 + 1.1 * z(3)); wand(4 + m, hl * (.10 + .62 * z(1)), hq * 1.5 * (z(2) - .5), .4 + .9 * z(5), .5 + 1.1 * z(6), MOEBEL[(s + m + i) % MOEBEL.length], mh); }
      }
      innen.visible = D < H * 1.35;
    }
    /* Wandplatten: die Front klappt nach außen, Seiten und Rückwand fallen auf den Haufen */
    const frei = opt.platz === undefined ? 40 : opt.platz, hoch = H * .98, max = hoch > frei + .5 ? Math.asin(klemm(frei / hoch, .12, 1)) : 1.52, front = kippen(H, max, .5, 1.7), innenK = kippen(H, 1.25, .6, 2.1), teile = [];
    for (const e of etagen) {
      const q = e.teil || {}, s = { e, p: q, v: q.v || 0 }; e.segment.userData.start = e.segment.position.clone(); s.lo = e.y - e.h / 2;
      if (q.rolle === 'front') { s.t = vor + (q.u ? .16 : 0) * (hash(i, 8) > .5 ? 1 : -1) + .1; s.K = front; s.achse = achse; s.px = punkt(hl, 0); }
      else if (q.rolle === 'hinten') { s.t = vor + 1.45; s.K = innenK; s.achse = achse; s.px = punkt(-hl, 0); }
      else if (q.rolle === 'seite0' || q.rolle === 'seite1') { const r = q.rolle === 'seite0' ? 1 : -1; s.t = vor + .95 + (r > 0 ? .22 : 0); s.K = innenK; s.achse = L.x ? new T.Vector3(r, 0, 0) : new T.Vector3(0, 0, -r); s.px = punkt(0, 0, -r * hq); }
      else s.dach = true;
      teile.push(s);
    }
    const halb = Math.max(...teile.filter((s) => !s.dach && s.v === 0).map((s) => s.e.h), 1), Q2 = new T.Quaternion(), A = new T.Vector3();
    function platten(t) {
      for (const s of teile) {
        const gs = s.e.segment, o = gs.userData.start; if (s.e.weg) continue;
        if (s.dach) { const D = fallhoehe(t), y = Math.max(0, H - D); if (y < S.hoehe * .8 + .6) { wegDamit(s.e); continue; } Q.setFromAxisAngle(achse, klemm(D / H, 0, 1) * .34); gs.position.set(o.x + L.x * D * .10, o.y - D, o.z + L.z * D * .10); gs.quaternion.copy(Q); continue; }
        const w0 = s.K.winkel(t - s.t), w1 = s.v ? s.K.winkel(t - s.t + .15) : w0, schluss = s.K === front ? max : 1.25; if (w1 >= schluss - .002) { wegDamit(s.e); continue; }
        Q.setFromAxisAngle(s.achse, w0); A.set(s.px.x, 0, s.px.z); if (s.v) { O.set(0, halb, 0).applyQuaternion(Q); A.add(O); Q.setFromAxisAngle(s.achse, w1); } O.set(o.x - s.px.x, o.y - (s.v ? halb : 0), o.z - s.px.z).applyQuaternion(Q); gs.position.copy(A).add(O); gs.position.y = Math.max(gs.position.y, .12); gs.quaternion.copy(Q);
      }
    }
    /* Ereignisse */
    vorboten(P, vor, h, i, H, B, opt); const aufschlag = vor + front.ende + .1;
    P.um(vor, () => { opt.klang && opt.klang('bruch', .9); if (R) for (let k = -2; k <= 2; k++) R.staub(punkt(hl + .2, 1 + H * .3 * (k & 1), hq * .4 * k), { n: 2, groesse: 1, dauer: 1.8, dichte: .5, v: { x: L.x * 3, y: 0, z: L.z * 3 }, ziegel: B.ziegel }); });
    for (let k = 0; k < (spar ? 5 : 12); k++) { const tk = vor + .15 + k * .13; P.um(tk, () => { const w = front.winkel(tk - vor), y = H * (.3 + .6 * hash(k, i)); R && R.brocken(punkt(hl + Math.sin(w) * y, Math.cos(w) * y, hq * 1.6 * (hash(k, i + 2) - .5)), { x: L.x * 3, y: 0, z: L.z * 3 }, { n: 4, groesse: .26, farben: B.farben, ziegel: B.ziegel, dauer: 30 }); opt.klang && opt.klang('poltern', .45); opt.wackel && opt.wackel(.08); }); }
    P.um(aufschlag - .02, () => { /* Die Fassade liegt auf der Straße */
      opt.klang && opt.klang('bruch', 1.3); opt.klang && opt.klang('poltern', 1); opt.wackel && opt.wackel(.34); const lang = Math.min(hoch, frei);
      for (let k = 0; k < (spar ? 4 : 9); k++) { const u = hl + lang * (k + .6) / (spar ? 4 : 9), q = hq * 1.5 * (hash(k, i + 6) - .5), p = punkt(u, .5, q); if (R) { R.brocken(p, { x: L.x * 4, y: 3, z: L.z * 4 }, { n: spar ? 5 : 9, groesse: .34, farben: B.farben, ziegel: B.ziegel, by: 1, dauer: 40 }); for (const s of [-1, 1]) { const v = { x: L.x * 3, y: .6, z: L.z * 3 }; v[t_] += s * 7; R.staub(punkt(u, .6, s * hq), { n: 2, groesse: 1.7, dauer: 4.5, dichte: .62, v, hoch: 1.1, ziegel: B.ziegel }); } } opt.schlag && opt.schlag(p, Math.max(2, hq), .8); if (k % 2) opt.treffer && opt.treffer(new T.Vector3(p.x, .4, p.z)); }
      if (frei < hoch - .5 && opt.nachbar) opt.nachbar(Math.cos(max) * hoch * .8); S.strasse(1);
    });
    P.um(start + .1, () => { opt.klang && opt.klang('sturz', kraft); R && R.welle({ x: h.x, y: 0, z: h.z }, { kraft: kraft * .8, hx: h.w * .5, hz: h.d * .5, dauer: 2.6, ziegel: B.ziegel }); });
    for (let s = n - 1; s >= 0; s--) { const ts = start + Math.sqrt(2 * (H - s * gh) / 8.2); P.um(ts, () => { opt.klang && opt.klang('poltern', .8); opt.wackel && opt.wackel(.16); if (R) for (let k = 0; k < (spar ? 2 : 5); k++) { const q = umfang(h, hash(s * 5 + k, i) * 6.283); R.staub({ x: q.x, y: s * gh * .5 + 1, z: q.z }, { n: 2, groesse: 1.5, dauer: s ? 2 : 4, dichte: .6, v: { x: q.nx * 6, y: -2.2, z: q.nz * 6 }, hoch: .2, ziegel: B.ziegel }); R.brocken({ x: q.x, y: s * gh + 1, z: q.z }, { x: q.nx * 4, y: -2, z: q.nz * 4 }, { n: 3, groesse: .4, farben: B.farben, ziegel: B.ziegel, dauer: 40 }); } if (R && s % 2) R.papier({ x: h.x, y: s * gh + 2, z: h.z }, 4, { streu: 3, tempo: 5 }); }); }
    const ende = Math.max(vor + 1.45 + innenK.ende, aufschlag, start + Math.sqrt(2 * H / 8.2)) + .25;
    P.um(ende - .2, () => schluss(h, i, H, B, S, R, opt, kraft)); P.fertig();
    const fall = (t, still) => { P.bis(t, still); zimmer(t); platten(t); S.wachse(glatt((t - start - .5) / (ende - start - .6))); if (t >= ende) { for (const e of etagen) wegDamit(e); innen.visible = false; S.wachse(1); S.strasse(1); } };
    return { gruppe: g, kisten: S.kisten, hoehe: S.hoehe, ende, nach: S.nachlauf ? S.takt : null, fall, ablauf: { vor, ende, weg: fallhoehe, ziel: H } };
  }
  function schluss(h, i, H, B, S, R, opt, kraft) { opt.klang && opt.klang('ende', kraft); R && R.saeule({ x: h.x, y: S.hoehe * .5, z: h.z }, { breit: Math.min(5, h.w * .22), dauer: 26 + H * .5, kraft: .5 + .6 * kraft, russ: .16, ziegel: B.ziegel * .5 }); opt.nachher && opt.nachher(S); }

  /* ================= Beton: kippt als Block ================= */
  function block(T, etagen, opt) {
    const { h, i, spar, rauch: R } = opt, B = B39.bauart(h), L = opt.achse, a = L.x ? 'x' : 'z', t_ = L.x ? 'z' : 'x', hl = (L.x ? h.w : h.d) / 2, hq = (L.x ? h.d : h.w) / 2, H = Math.max(...etagen.map((e) => e.y + e.h / 2)), kraft = klemm(H / 42, .4, 1.3), S = reste(T, h, i, opt), P = ablaufplan(), vor = klemm(.5 + H * .012, .7, 1.4) * (opt.stoss ? .45 : 1);
    const frei = opt.platz === undefined ? 60 : opt.platz, oben = H + hl * .5, lehnt = oben > frei + 1, max = lehnt ? Math.asin(klemm(frei / oben, .10, 1)) : 1.55, K = kippen(H, max, .11 + .05 * hash(i, 9), klemm(H / 15, 1.5, 2.7)), mat = new T.MeshStandardMaterial({ color: new T.Color(B.farben[1]).lerp(new T.Color(0x77736d), .6), roughness: 1 });
    /* Bruchstellen: der obere Teil hängt beim Kippen zurück, dort reißt es vorn auf */
    const br = H > 30 ? [0, .36 + .08 * hash(i, 3), .68 + .08 * hash(i, 4)] : [0, .46 + .1 * hash(i, 3)], lag = (k) => k * (.10 + H * .0035), stueck = (y) => { let k = 0; for (let j = 1; j < br.length; j++) if (y > br[j] * H) k = j; return k; }, E = etagen.map((e, j) => { if (e.wand === undefined) vermesse(T, e); e.segment.add(deckel(T, h, e.h / 2 - .22, mat, e)); return { e, j, k: stueck(e.y), z: hash(j, i + 11) }; }), unten = br.map((_, k) => { const l = E.filter((q) => q.k === k); return l.length ? Math.min(...l.map((q) => q.e.y - q.e.h / 2)) : H; });
    for (const q of E) if (q.k && Math.abs(q.e.y - q.e.h / 2 - unten[q.k]) < .01) { const d = deckel(T, h, 0, mat, q.e); d.position.y = -q.e.h / 2 + .2; q.e.segment.add(d); }
    const achse = new T.Vector3(L.z, 0, -L.x), Q = new T.Quaternion(), Q2 = new T.Quaternion(), hoch = new T.Vector3(0, 1, 0), tK = vor + K.ende, tA = br.map((_, k) => tK + lag(k)), rutsch = 9.2, tief = H * Math.cos(max) + 2, ende = lehnt ? tA[br.length - 1] + Math.sqrt(2 * tief / rutsch) + .35 : tA[br.length - 1] + 1.15;
    const dreh = (u, v, w) => [u * Math.cos(w) + v * Math.sin(w), -u * Math.sin(w) + v * Math.cos(w)];
    function lage(t) {
      const w = br.map((_, k) => K.winkel(t - vor - lag(k))), sack = Math.min(E[0].e.h * .8, hl * .5) * glatt(w[0] / .55), F = [[hl, -sack]], rut = lehnt ? .5 * rutsch * Math.max(0, t - tA[br.length - 1]) ** 2 : 0, berg = S.hoehe * .6 * glatt((t - vor) / 2);
      for (let k = 1; k < br.length; k++) { /* Scharnier an der hinteren Kante */ const [u, v] = dreh(k === 1 ? -2 * hl : 0, unten[k] - (k > 1 ? unten[k - 1] : 0), w[k - 1]); F.push([F[k - 1][0] + u, F[k - 1][1] + v]); }
      for (const q of E) {
        const { e, k } = q, s = e.segment; if (e.weg) continue; const [u, v] = dreh(k ? hl : -hl, e.y - unten[k], w[k]), auf = lehnt ? 0 : klemm((t - tA[k]) / .5, 0, 1), f = 1 - .74 * glatt(auf); let U = F[k][0] + u, V = F[k][1] + v - rut;
        if (auf) { V = hl * f * .94 + .05; U += auf * (q.z - .4) * 1.1; } if (lehnt) U -= rut * .05 * (1 - .5 * k); if (lehnt && V + Math.cos(w[k]) * e.h / 2 + Math.sin(w[k]) * hl * .4 < berg || !lehnt && t > tA[k] + .85 + .25 * q.z) { wegDamit(e); continue; }
        const d = (auf || rut) ? klemm((t - tA[k]) * 2, 0, 1) : 0; Q.setFromAxisAngle(achse, w[k] + d * (q.z - .5) * (lehnt ? .3 : .16)); if (d) Q.multiply(Q2.setFromAxisAngle(hoch, d * (hash(q.j, i + 12) - .5) * .34)); const beb = t < vor ? .014 * t / vor : 0;
        s.position.set(h.x + L.x * U + beb * Math.sin(t * 61 + q.j), V, h.z + L.z * U + beb * Math.cos(t * 53 + q.j)); s.quaternion.copy(Q); s.scale.set(1, 1, 1); if (auf) s.scale[a] = f;
      }
    }
    const punkt = (u, v, q) => { const p = { x: h.x + L.x * u, y: v, z: h.z + L.z * u }; p[t_] += q || 0; return p; };
    vorboten(P, vor, h, i, H, B, opt);
    P.um(vor + .02, () => { opt.klang && opt.klang('bruch', 1.2); opt.wackel && opt.wackel(.2); if (R) for (let k = -3; k <= 3; k++) { const s = Math.sign(k), v = { x: L.x * 6, y: .6, z: L.z * 6 }; v[t_] += s * 3; R.staub(punkt(hl + 1.1, .9, hq * .36 * k), { n: spar ? 2 : 5, groesse: 2.1, dauer: 4.6, dichte: .7, v, hoch: 1.3, ziegel: B.ziegel }); } });
    for (let k = 1; k < br.length; k++) { const tb = vor + K.ende * (.52 + .14 * k); P.um(tb, () => { /* Es reißt durch */ const w = K.winkel(tb - vor), y = unten[k], p = punkt(hl + Math.sin(w) * y, Math.max(1, Math.cos(w) * y), 0); opt.klang && opt.klang('bruch', 1); opt.wackel && opt.wackel(.16); if (R) { R.staub(p, { n: 7, groesse: 1.8, dauer: 3, dichte: .6, v: { x: L.x * 3, y: 0, z: L.z * 3 }, ziegel: B.ziegel }); R.brocken(p, { x: L.x * 4, y: 0, z: L.z * 4 }, { n: 10, groesse: .6, farben: B.farben, platten: .4, dauer: 40 }); } }); }
    for (let t = vor + .2; t < tK; t += .1) P.um(t, () => { const w = K.winkel(t - vor), y = H * hash(t * 31, i); opt.wackel && opt.wackel(.08 + .1 * w); if (R) { for (const s of [-1, 1]) { const v = { x: L.x * 5, y: .8, z: L.z * 5 }; v[t_] += s * 5; R.staub(punkt(hl + 1.2 * hash(t * 7, s), .8, s * hq * (.5 + .7 * hash(t * 11, i))), { n: spar ? 1 : 2, groesse: 1.9 + w, dauer: 4.2, dichte: .68, v, hoch: 1.3, ziegel: B.ziegel }); } R.brocken(punkt(hl + Math.sin(w) * y, Math.max(.6, Math.cos(w) * y), hq * 1.8 * (hash(t * 17, i) - .5)), { x: L.x * 2, y: 0, z: L.z * 2 }, { n: 2, groesse: .5, farben: B.farben, platten: .3, dauer: 40 }); } if (Math.round(t * 50) % 3 === 0) opt.klang && opt.klang('poltern', .5); });
    tA.forEach((ta, k) => P.um(ta, () => {
      opt.klang && opt.klang(k === br.length - 1 ? 'sturz' : 'bruch', kraft); opt.wackel && opt.wackel(.22 + .3 * kraft); const von = unten[k], bis = k + 1 < br.length ? unten[k + 1] : H;
      if (lehnt) { if (k === br.length - 1) { const y = Math.cos(max) * H * .92, p = punkt(hl + frei, y, 0); if (R) { R.staub(p, { n: 12, groesse: 2.4, dauer: 4.5, dichte: .66, v: { x: -L.x * 3, y: -1, z: -L.z * 3 }, ziegel: B.ziegel }); R.brocken(p, { x: -L.x * 3, y: 1, z: -L.z * 3 }, { n: 16, groesse: .8, farben: B.farben, platten: .4, dauer: 40 }); } opt.nachbar && opt.nachbar(y); } return; }
      for (let y = von + 1.5, n = 0; y < bis; y += spar ? 6 : 3.2, n++) { const u = hl + y; if (R) for (const s of [-1, 1]) { const v = { x: L.x * 2, y: 1.2, z: L.z * 2 }; v[t_] += s * (8 + 5 * hash(n, i)); R.staub(punkt(u, .8, s * (hq + .8)), { n: spar ? 2 : 4, groesse: 2.7, dauer: 6, dichte: .74, v, hoch: 1.8, ziegel: B.ziegel }); } R && R.brocken(punkt(u, 1.4, hq * 1.6 * (hash(n, i + 7) - .5)), { x: L.x * 2, y: 4, z: L.z * 2 }, { n: spar ? 3 : 6, groesse: .75, farben: B.farben, platten: .45, by: 1, dauer: 40 }); const p = punkt(u, .5, 0); opt.schlag && opt.schlag(p, hq + 1, 1); opt.treffer && n % 2 === 0 && opt.treffer(new T.Vector3(p.x, .4, p.z)); }
      if (k === br.length - 1 && R) R.welle({ x: h.x + L.x * (hl + H * .6), y: 0, z: h.z + L.z * (hl + H * .6) }, { kraft: kraft * .9, hx: L.x ? H * .4 : hq, hz: L.x ? hq : H * .4, dauer: 1.8 + kraft, ziegel: B.ziegel });
    }));
    if (lehnt) P.um(tA[br.length - 1] + .3, () => R && R.welle({ x: h.x + L.x * hl, y: 0, z: h.z + L.z * hl }, { kraft: kraft * .9, hx: L.x ? hl + 3 : hq, hz: L.x ? hq : hl + 3, dauer: ende - tA[br.length - 1] + 1.4, ziegel: B.ziegel }));
    P.um(vor + .3, () => { opt.klang && opt.klang('sturz', kraft * .6); }); if (lehnt) for (let t = tA[br.length - 1] + .2; t < ende; t += .18) P.um(t, () => { const q = hash(t * 41, i) * 6.283, p = umfang(h, q); opt.klang && opt.klang('poltern', kraft); opt.wackel && opt.wackel(.3); if (R) { R.staub({ x: p.x, y: 1.4, z: p.z }, { n: 3, groesse: 2.3, dauer: 5, dichte: .66, v: { x: p.nx * 8, y: 1.4, z: p.nz * 8 }, hoch: 1.6, ziegel: B.ziegel }); R.brocken({ x: p.x, y: 2, z: p.z }, { x: p.nx * 6, y: 1, z: p.nz * 6 }, { n: 4, groesse: .8, farben: B.farben, platten: .4, dauer: 40 }); } });
    P.um(ende - .15, () => schluss(h, i, H, B, S, R, opt, kraft)); P.fertig();
    const fall = (t, still) => { P.bis(t, still); lage(t); S.wachse(glatt((t - vor - .3) / (ende - vor - .5))); S.strasse(lehnt ? 0 : glatt((t - tA[0] - .15) / .7)); if (t >= ende) { for (const e of etagen) wegDamit(e); S.wachse(1); S.strasse(lehnt ? 0 : 1); } };
    return { gruppe: S.gruppe, kisten: S.kisten, hoehe: S.hoehe, ende, nach: S.nachlauf ? S.takt : null, lehnt, winkel: max, fall, ablauf: { vor, ende, weg: (t) => Math.max(0, t - vor) * 2, ziel: H } };
  }

  /* Was hinter der Glashaut steckt: Decke, Stützen, Kern und Möbel eines Geschosses als ein Netz mit Farben */
  function rohbau(T, W, hoch, i) {
    const P = [], N = [], C = [], F = new T.Color(), w = W.x1 - W.x0 - .5, d = W.z1 - W.z0 - .5, mx = (W.x0 + W.x1) / 2, mz = (W.z0 + W.z1) / 2, K = (x, y, z, a, b, c, f) => { const g = new T.BoxGeometry(a, b, c).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; F.set(f); for (let k = 0; k < p.count; k++) { P.push(p.getX(k) + x + mx, p.getY(k) + y, p.getZ(k) + z + mz); N.push(n.getX(k), n.getY(k), n.getZ(k)); C.push(F.r, F.g, F.b); } g.dispose(); };
    K(0, -hoch / 2 + .14, 0, w + .5, .28, d + .5, 0xb7b2a8); K(0, 0, 0, w * .34, hoch, d * .34, 0x77736b); const m = Math.max(2, Math.round(w / 3.2)), n = Math.max(2, Math.round(d / 3.2));
    for (let u = 0; u <= m; u++) for (let v = 0; v <= n; v++) if (!u || !v || u === m || v === n) { K(-w / 2 + w * u / m, 0, -d / 2 + d * v / n, .24, hoch, .24, 0x4a3f39); }
    for (const s of [-1, 1]) { K(0, hoch / 2 - .2, s * d / 2, w, .3, .16, 0x564a42); K(s * w / 2, hoch / 2 - .2, 0, .16, .3, d, 0x564a42); }
    for (let k = 0; k < 9; k++) { const a = hash(k, i) * 6.283, x = Math.cos(a) * w * .38, z = Math.sin(a) * d * .38, t = k % 3; K(x, -hoch / 2 + .28 + (t ? .38 : .8), z, t ? 1.5 : .9, t ? .76 : 1.6, .75, [0xc9a26a, 0xe4e2dc, 0x34566e, 0x8a4b34][k % 4]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }

  /* ================= Glasturm ================= */
  function glasturm(T, etagen, opt) {
    const { h, i, spar, rauch: R } = opt, B = B39.bauart(h), H = Math.max(...etagen.map((e) => e.y + e.h / 2)), kraft = klemm(H / 46, .5, 1.35), S = reste(T, h, i, opt), A = B39.ablauf(H, S.hoehe, opt.stoss), vor = A.vor + .75, P = ablaufplan(), L = opt.lehne || { x: 0, z: 0 }, ll = Math.hypot(L.x, L.z) || 1, lx = L.x / ll, lz = L.z / ll, achse = new T.Vector3(lz, 0, -lx), Q = new T.Quaternion(), O = new T.Vector3(), mat = new T.MeshStandardMaterial({ color: 0x8d8880, roughness: 1 }), kipp = klemm(opt.kipp === undefined ? .1 : opt.kipp, 0, .2);
    const E = [...etagen].sort((a, b) => a.y - b.y); E.forEach((e) => { e.unten = e.y - e.h / 2; e.oben = e.y + e.h / 2; if (e.wand === undefined) vermesse(T, e); e.segment.add(deckel(T, h, Math.min(e.oben, h.aufstockung ? H : h.koll ? h.koll.h : h.h) - e.y - .25, mat, e)); });
    const rohStoff = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), dachH = h.aufstockung ? H : h.koll ? h.koll.h : h.h; E.forEach((e, k) => { if (e.unten > dachH - 1) return; e.haut = e.segment.children.filter((m) => m.name !== 'Decke' && m.name !== 'Dachaufbau'); e.roh = new T.Mesh(rohbau(T, e.wand || { x0: -h.w / 2, x1: h.w / 2, z0: -h.d / 2, z1: h.d / 2 }, Math.min(e.h, dachH - e.unten), i + k), rohStoff); e.roh.position.y = Math.min(0, (dachH - e.oben) / 2); e.roh.visible = false; e.roh.receiveShadow = e.roh.castShadow = !spar; e.segment.add(e.roh); });
    const f = klemm(Math.round(E.length * (.30 + .12 * hash(i, 2))), 1, Math.max(1, E.length - 2)), yF = E[f].unten, weg = (t) => A.weg(t - .75), ende = A.ende + .75 + .05;
    /* Scherben: fliegen in einer Welle vom Bruchgeschoss aus nach außen und bleiben glitzernd liegen */
    const N = spar ? 220 : 980, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-.5, -.4, 0, .5, -.5, 0, .28, .5, 0, -.5, -.4, 0, .28, .5, 0, -.42, .32, 0], 3)); geo.computeVertexNormals(); const glas = new T.MeshStandardMaterial({ color: 0xd6eef6, emissive: 0x6d8f9c, emissiveIntensity: .35, metalness: .2, roughness: .06, transparent: true, opacity: .84, side: T.DoubleSide, depthWrite: false }), sch = schar(T, geo, glas, N, 'Scherben'), X = [], EU = new T.Euler(); S.gruppe.add(sch); S.scherben = sch;
    for (let k = 0; k < N; k++) { const z = (n) => hash(k * 1.7 + n * 13.1, i), y = 2 + z(1) * (H - 3), q = umfang(h, z(2) * 6.283, .1), v = 2 + 6 * z(3), t0 = vor * .35 + Math.abs(y - yF) / H * (vor * .75) + z(4) * .12, vy = 1.2 * z(5), g = 9.81, tf = (vy + Math.sqrt(vy * vy + 2 * g * (y - .04))) / g; X.push({ t0, tf, y, x: q.x, z: q.z, vx: q.nx * v + z(6) - .5, vz: q.nz * v + z(7) - .5, vy, s: .22 + .95 * z(8) ** 2.2, r: [z(9) * 6, z(10) * 6, 4 + 9 * z(11), 3 + 7 * z(12)], da: false }); sch.setze(k, 0, -50, 0, 0, 0, 0); }
    function scherben(t) { for (let k = 0; k < N; k++) { const q = X[k], s = t - q.t0; if (s < 0 || q.da) continue; const u = Math.min(s, q.tf), luft = Math.min(1, 1.25 / (1 + u * .25)), lag = s >= q.tf; q.da = lag; EU.set(lag ? -Math.PI / 2 + .1 * Math.sin(k) : q.r[0] + u * q.r[2], lag ? 0 : q.r[1] + u * q.r[3], lag ? q.r[0] : 0); Q.setFromEuler(EU); sch.setze(k, q.x + q.vx * u * luft, lag ? .035 + .02 * (k % 3) : Math.max(.05, q.y + q.vy * u - 4.905 * u * u), q.z + q.vz * u * luft, q.s, q.s * 1.3, q.s, Q); } }
    vorboten(P, vor * .5, h, i, H, B, opt);
    for (let k = 0; k < (spar ? 5 : 11); k++) { const u = (k + .5) / (spar ? 5 : 11), t = vor * (.35 + .75 * u); P.um(t, () => { opt.klang && opt.klang('klirr', .9); opt.wackel && opt.wackel(.1); if (R) for (const s of [-1, 1]) { const y = yF + s * u * H; if (y > 1 && y < H) for (let m = 0; m < (spar ? 1 : 3); m++) { const q = umfang(h, hash(k * 9 + m, i + s) * 6.283, .3); R.staub({ x: q.x, y, z: q.z }, { n: 1, groesse: .7, dauer: 1.2, dichte: .4, v: { x: q.nx * 5, y: 0, z: q.nz * 5 } }); } } }); }
    /* Die Glashaut platzt ab, dahinter steht der Rohbau */
    for (const e of E) if (e.roh) { const t = vor * .35 + Math.abs(e.y - yF) / H * (vor * .75) + .07; P.um(t, () => { opt.klirr && opt.klirr(); if (R) for (let m = 0; m < (spar ? 3 : 7); m++) { const q = umfang(h, (m + .5) / (spar ? 3 : 7) * 6.283, .3); R.staub({ x: q.x, y: e.y, z: q.z }, { n: 1, groesse: 1.1, dauer: 1.1, dichte: .5, v: { x: q.nx * 6, y: -1, z: q.nz * 6 }, hoch: .1 }); } }); e.offen = t; }
    /* Wann erreicht der fallende Block welches Geschoss? */
    const wann = (D) => { let t = vor; while (weg(t) < D && t < ende) t += 1 / 60; return t; };
    for (let k = f - 1; k >= 0; k--) { const e = E[k], t = wann(yF - e.oben); P.um(t, () => { opt.klang && opt.klang('bruch', 1); opt.klang && opt.klang('poltern', kraft); opt.wackel && opt.wackel(.2 + .2 * kraft); if (R) for (let m = 0; m < (spar ? 5 : 12); m++) { const q = umfang(h, (m + hash(k, m)) / (spar ? 5 : 12) * 6.283, .2); R.staub({ x: q.x, y: e.oben, z: q.z }, { n: 2, groesse: 1.5, dauer: 3.6, dichte: .62, v: { x: q.nx * 11, y: .2, z: q.nz * 11 }, hoch: .5 }); if (m % 2) R.brocken({ x: q.x, y: e.oben, z: q.z }, { x: q.nx * 8, y: 1, z: q.nz * 8 }, { n: 2, groesse: .9, farben: B.farben, platten: .9, dauer: 40 }); } }); }
    const tBoden = wann(yF); P.um(vor, () => { opt.klang && opt.klang('sturz', kraft); }); P.um(tBoden, () => { R && R.welle({ x: h.x, y: 0, z: h.z }, { kraft, hx: h.w * .5 + 1, hz: h.d * .5 + 1, dauer: ende - tBoden + 1.2 }); opt.schlag && opt.schlag({ x: h.x, y: .5, z: h.z }, Math.max(h.w, h.d) * .5 + 3, .7); });
    for (let t = tBoden + .1, k = 0; t < ende; t += spar ? .2 : .09, k++) P.um(t, () => { const q = umfang(h, hash(k, i + 5) * 6.283, .3); opt.wackel && opt.wackel(.1 + .25 * kraft); if (k % 3 === 0) opt.klang && opt.klang('poltern', kraft); if (R) { R.staub({ x: q.x, y: S.hoehe * .6 + 1.5, z: q.z }, { n: 3, groesse: 2.2, dauer: 5, dichte: .64, v: { x: q.nx * 8, y: 1.4, z: q.nz * 8 }, hoch: 1.6 }); R.brocken({ x: q.x, y: 2, z: q.z }, { x: q.nx * 7, y: 1.5, z: q.nz * 7 }, { n: 3, groesse: .8, farben: B.farben, platten: .6, dauer: 40 }); if (k % 4 === 0) R.papier({ x: q.x, y: 6, z: q.z }, 6, { streu: 4, tempo: 8 }); } if (k % 5 === 0 && opt.treffer) opt.treffer(new T.Vector3(q.x + q.nx * 2, .4, q.z + q.nz * 2)); });
    P.um(ende - .1, () => schluss(h, i, H, B, S, R, opt, kraft)); P.fertig();
    function fall(t, still) {
      P.bis(t, still); scherben(t); for (const e of E) if (e.roh && !e.roh.visible && t >= e.offen && !e.weg) { e.roh.visible = true; for (const m of e.haut) m.visible = false; } const D = weg(t), u = klemm(D / A.ziel, 0, 1), berg = S.hoehe * .7 * glatt((D - yF) / Math.max(1, A.ziel - yF) * 1.2), beb = t < vor ? .016 * t / vor : .04 * (1 - u), F = yF - D, stapel = Math.max(0, Math.min(yF, D)) * .10; S.wachse(glatt((D - yF * .8) / Math.max(1, A.ziel - yF * .8))); const w = kipp * glatt(t < vor ? .12 * t / vor : .12 + .88 * u);
      for (let k = 0; k < E.length; k++) {
        const e = E[k], g = e.segment; if (e.weg) continue; let lo, hi, ww = 0;
        if (k < f) { lo = e.unten; hi = Math.min(e.oben, Math.max(0, F + stapel)); if (hi <= Math.max(lo + .12, berg * .5)) { wegDamit(e); continue; } }
        else { hi = e.oben - D + stapel * .5; lo = Math.max(e.unten - D + stapel * .5, F < 0 ? berg : 0); if (hi <= berg + .2) { wegDamit(e); continue; } ww = w; }
        const ks = klemm((hi - lo) / e.h, .02, 1), y = (lo + hi) / 2, dp = Math.max(0, F, berg), hebel = Math.max(0, y - dp); Q.setFromAxisAngle(achse, ww); O.set(0, hebel, 0).applyQuaternion(Q); const zz = beb * (ks < 1 ? 4 : 1);
        g.position.set(h.x + (ww ? O.x : 0) + zz * Math.sin(t * 61 + k * 2.1), ww ? dp + O.y - (hebel ? 0 : dp - y) : y, h.z + (ww ? O.z : 0) + zz * Math.cos(t * 53 + k * 1.7)); g.quaternion.copy(Q); if (ks < 1) { g.rotateY((1 - ks) * .10 * Math.sin(k * 5 + i)); g.scale.set(1 + (1 - ks) * .12, ks, 1 + (1 - ks) * .12); } else g.scale.set(1, 1, 1);
      }
      S.zeige(D > yF * .55); if (t >= ende) { for (const e of etagen) wegDamit(e); S.wachse(1); S.zeige(true); }
    }
    return { gruppe: S.gruppe, kisten: S.kisten, hoehe: S.hoehe, ende, nach: S.nachlauf ? S.takt : null, fall, ablauf: { vor, ende, weg, ziel: A.ziel }, bruchgeschoss: f };
  }

  /* ================= Was liegen bleibt ================= */
  /** Schutt nach Bauart. Ohne Sturz (nach dem Laden) direkt mit wachse(1) und strasse(0) verwenden. */
  function reste(T, h, i, opt) {
    const k = art(h), B = B39.bauart(h), spar = opt.spar, L = opt.achse || { x: 0, z: 0 }, S0 = B39.haufen(T, h, i, { ...opt, richtung: k === 'glas' ? opt.richtung : { x: L.x * .8, z: L.z * .8 } }), g = new T.Group(), Q = new T.Quaternion(), EU = new T.Euler(), q3 = (x, y, z) => Q.setFromEuler(EU.set(x, y, z)), hp = S0.hoehe; g.name = 'Schuttberg'; g.add(S0.gruppe);
    const extra = new T.Group(); extra.visible = false; g.add(extra); const z = (a, b = 0) => hash(a, i + b), a = L.x ? 'x' : 'z', t_ = L.x ? 'z' : 'x', hl = (L.x ? h.w : h.d) / 2, hq = (L.x ? h.d : h.w) / 2; let strasse = null, nachlauf = 0, weg = [];
    if (k === 'glas') {
      /* Stahlgerippe: Stützen, oben weggeknickt, mit Trägerstummeln und Deckenresten */
      const SP = [], m = Math.max(2, Math.round(h.w / 3)), n = Math.max(2, Math.round(h.d / 3)); for (let u = 0; u <= m; u++) for (let v = 0; v <= n; v++) if (u === 0 || v === 0 || u === m || v === n || (u + v) % 3 === 0) SP.push([h.x - h.w * .46 + h.w * .92 * u / m, h.z - h.d * .46 + h.d * .92 * v / n, u, v]);
      const hs = klemm(h.h * .17, 5, 11), st = schar(T, kastenGeo(T), new T.MeshStandardMaterial({ color: 0x5b4a40, metalness: .55, roughness: .55 }), SP.length * 4, 'Stahlgerippe'), dk = schar(T, kastenGeo(T), new T.MeshStandardMaterial({ roughness: 1 }), SP.length, 'Deckenreste'), lx = L.x || 0, lz = L.z || 0; st.castShadow = dk.castShadow = !spar;
      SP.forEach(([x, zz, u, v], j) => { const H1 = hs * (.35 + .65 * z(j, 1)), ax = (z(j, 2) - .5) * .30 + lz * .12, az = (z(j, 3) - .5) * .30 - lx * .12, kx = ax + (z(j, 4) - .5) * 1.5, kz = az + (z(j, 5) - .5) * 1.5, l2 = 1.2 + 2.6 * z(j, 6), O = new T.Vector3(0, H1, 0).applyEuler(EU.set(ax, 0, az)); st.setze(j * 4, x + O.x / 2, O.y / 2, zz + O.z / 2, .26, H1, .26, q3(ax, 0, az)); const P2 = new T.Vector3(0, l2, 0).applyEuler(EU.set(kx, 0, kz)); st.setze(j * 4 + 1, x + O.x + P2.x / 2, O.y + P2.y / 2, zz + O.z + P2.z / 2, .22, l2, .22, q3(kx, 0, kz));
        const yb = hp * .5 + (H1 - hp * .5) * (.4 + .5 * z(j, 7)), lang = 1.2 + 2.2 * z(j, 8), r = z(j, 9) > .5; st.setze(j * 4 + 2, x + (r ? lang / 2 : 0), yb, zz + (r ? 0 : lang / 2), r ? lang : .18, .26, r ? .18 : lang, q3(r ? 0 : .5 * (z(j, 10) - .5), 0, r ? .5 * (z(j, 10) - .5) : 0)); st.setze(j * 4 + 3, x + .6 * (z(j, 11) - .5), hp * .4 + z(j, 12), zz + .6 * (z(j, 13) - .5), .07, 2.2 + 2 * z(j, 14), .07, q3(1.2 * (z(j, 15) - .5), 0, 1.2 * (z(j, 16) - .5)));
        const gr = 1.1 + 1.5 * z(j, 17); dk.setze(j, x + (z(j, 18) - .5) * 2, hp * .45 + z(j, 19) * 1.6, zz + (z(j, 20) - .5) * 2, gr, .2, gr * .8, q3(.9 * (z(j, 21) - .5), z(j, 22) * 6, .9 * (z(j, 23) - .5)), B.farben[j % B.farben.length]); });
      extra.add(st, dk);
      /* Nach dem Laden liegen die Scherben schon */
      if (opt.alt) { const N = spar ? 90 : 260, geo = new T.PlaneGeometry(1, 1), sch = schar(T, geo, new T.MeshStandardMaterial({ color: 0xcfe9f2, metalness: .25, roughness: .06, transparent: true, opacity: .74, side: T.DoubleSide, depthWrite: false }), N, 'Scherben'); for (let j = 0; j < N; j++) { const q = umfang(h, z(j, 30) * 6.283, .8 + 7 * z(j, 31)), s = .16 + .4 * z(j, 32); sch.setze(j, q.x, .04 + .02 * (j % 3), q.z, s, s * 1.3, 1, q3(-Math.PI / 2 + .1 * Math.sin(j), 0, j)); } g.add(sch); }
    } else if (!opt.alt) {
      /* Was auf die Straße gefallen ist. Auf der Fahrbahn wird nach einer Weile geräumt, auf dem Gehweg bleibt es liegen. */
      const H = h.h, frei = opt.platz === undefined ? 40 : opt.platz, lang = Math.min(H, frei - .8), beton = k === 'beton', lehnt = beton && H + hl * .5 > frei + 1, N = lang < 3 || lehnt ? 0 : spar ? 60 : beton ? 190 : 240; nachlauf = N ? 21 : 0;
      if (N) {
        strasse = new T.Group(); strasse.name = 'Straßenschutt'; strasse.visible = false; g.add(strasse); const m1 = schar(T, brockenGeo(T), new T.MeshStandardMaterial({ roughness: 1 }), N, 'Brocken'), m2 = schar(T, kastenGeo(T), m1.material, Math.round(N * (beton ? .5 : .35)), beton ? 'Platten' : 'Ziegel und Bretter'); m1.castShadow = m2.castShadow = !spar; strasse.add(m1, m2);
        const ort = (j, s) => { const u = hl + .6 + lang * Math.pow(z(j, s), .85), q = hq * 2.1 * (z(j, s + 1) - .5) * (1 + .25 * z(j, s + 2)), p = { x: h.x + L.x * u, z: h.z + L.z * u }; p[t_] += q; return p; };
        weg = [[m1, []], [m2, []]]; for (let j = 0; j < N; j++) { const p = ort(j, 40), gr = (beton ? .25 + .75 * z(j, 43) ** 2 : .14 + .28 * z(j, 43) ** 2), e = [p.x, gr * .22, p.z, gr * 1.3, gr * .66, gr, [z(j, 44) * 6, j, z(j, 45) * 3], B.farben[j % B.farben.length]]; weg[0][1].push(e); }
        for (let j = 0; j < m2.count; j++) { const p = ort(j, 50), gr = beton ? .7 + 1.5 * z(j, 53) : .5 + .9 * z(j, 53), e = [p.x, beton ? .10 + .16 * z(j, 54) : .05 + .04 * (j % 3), p.z, gr * (beton ? 1.4 : j % 3 ? .4 : 2.4), beton ? .18 : j % 3 ? .2 : .07, gr * (beton ? 1 : j % 3 ? .2 : .2), [(z(j, 55) - .5) * (beton ? .4 : .2), j * 2.4, (z(j, 56) - .5) * (beton ? .4 : .2)], beton || j % 3 ? B.farben[(j * 3) % B.farben.length] : 0x6b4a2e]; weg[1][1].push(e); }
        for (const [m, l] of weg) l.forEach((e, j) => { m.setze(j, e[0], e[1], e[2], e[3], e[4], e[5], q3(...e[6]), e[7]); e.fahrbahn = !!(opt.fahrbahn && opt.fahrbahn(e[0], e[2])); });
      }
    }
    let geraeumt = false;
    return { gruppe: g, hoehe: hp, kisten: S0.kisten, nachlauf, get geraeumt() { return geraeumt; },
      wachse: (u) => { S0.wachse(Math.max(.001, u)); if (k === 'glas' && u >= 1) extra.visible = true; }, zeige: (an) => { extra.visible = !!an; },
      strasse: (u) => { if (strasse) { strasse.visible = u > .02; strasse.position.y = -.5 * (1 - klemm(u, 0, 1)); } },
      /** Nach dem Sturz: t Sekunden seit dem Ende. Die Fahrbahn wird frei. */
      takt: (t) => { if (!strasse || geraeumt) return false; if (t > .2 && !strasse.userData.gemeldet) { strasse.userData.gemeldet = true; for (const [, l] of weg) for (const e of l) if (e.fahrbahn && e[4] > .2 && opt.sperre) opt.sperre(e[0], e[2], 1.2, nachlauf - 3); } const u = klemm((t - (nachlauf - 3.5)) / 3, 0, 1); if (u <= 0) return true; for (const [m, l] of weg) l.forEach((e, j) => { if (e.fahrbahn) m.setze(j, e[0], e[1] - u * .9, e[2], u >= 1 ? 0 : e[3], e[4], u >= 1 ? 0 : e[5], q3(...e[6])); }); if (u >= 1) geraeumt = true; return !geraeumt; } };
  }

  /** Einsturz nach Bauart. opt wie in CITY_BRUCH39.sturz, dazu achse {x, z}, platz (freier Weg), fahrbahn(x, z), schlag(ort, r, k), nachbar(y), sperre(x, z, r, s) */
  function sturz(T, etagen, opt) { const k = art(opt.h); return k === 'ziegel' && etagen.some((e) => e.teil) ? mauern(T, etagen, opt) : k === 'glas' ? glasturm(T, etagen, opt) : block(T, etagen, opt); }
  const X = { art, achseWahl, kippen, plan, waende, grundriss, vermesse, aufbauten, sturz, reste }; root.CITY_EINSTURZ314 = X; if (typeof module !== 'undefined' && module.exports) module.exports = X;
})(typeof window === 'undefined' ? globalThis : window);
