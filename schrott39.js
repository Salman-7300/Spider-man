/* ======================= Autos gehen kaputt 3.9 =======================
   wagen.js drückt Beulen ins Blech. Hier kommt dazu, was bei einem echten
   Unfall passiert:
     Knautschzone   Vorder- oder Hinterwagen schiebt sich als Ganzes zusammen,
                    die Haube wölbt sich hoch
     Teile          Stoßstange, Motorhaube, Tür und Räder brechen ab und
                    bleiben als eigene Stücke liegen. Dahinter sieht man
                    Querträger, Kühler und Motorraum
     Rad ab         die Ecke sackt durch, die Bremsscheibe schleift Funken,
                    das Rad rollt davon
     Explosion      Haube, Tür, Räder und Scheiben fliegen, das Blech verkohlt
     Unterboden     Auspuff, Achsen, Tank: zu sehen, wenn der Wagen kippt
   Schwere Arbeit am Netz läuft einzeln, höchstens ein Stück je Bild.

   window.CITY_SCHROTT39(THREE, o) -> { schlag, explodiert, kippt, takt, ... }
   o: WG (wagen.js), szene, boden(x,z,y), SFX, funken, vergiss(mesh), zeit(), held(), rauch(), spar(), halb(c), klang(art, v, ort) */
(function (root) {
  'use strict';
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x;

  /** Teilt ein Netz an Halbräumen [n, d] (drin heißt n*p >= d). Liefert [drin, draußen] oder null. Schnell: unberührte Dreiecke werden nur kopiert. */
  function schnitt(T, geo, ebenen) {
    const G = geo.index ? geo.toNonIndexed() : geo, P = G.attributes.position.array, Q = G.attributes.normal && G.attributes.normal.array, C = G.attributes.color && G.attributes.color.array, U = G.attributes.uv && G.attributes.uv.array, n = P.length / 3, E = ebenen.length, rein = [], raus = [], h = new Float32Array(9); let traf = 0;
    const roh = (z, i) => { for (let j = i; j < i + 3; j++) z.push(P[j * 3], P[j * 3 + 1], P[j * 3 + 2], Q ? Q[j * 3] : 0, Q ? Q[j * 3 + 1] : 1, Q ? Q[j * 3 + 2] : 0, C ? C[j * 3] : 1, C ? C[j * 3 + 1] : 1, C ? C[j * 3 + 2] : 1, U ? U[j * 2] : 0, U ? U[j * 2 + 1] : 0); };
    const fach = (z, v) => { for (let i = 1; i < v.length - 1; i++) z.push(...v[0], ...v[i], ...v[i + 1]); };
    for (let i = 0; i < n; i += 3) {
      let fern = false, ganz = true; for (let e = 0; e < E && !fern; e++) { const [N, d] = ebenen[e]; let unter = 0; for (let j = 0; j < 3; j++) { const q = (i + j) * 3; h[j] = P[q] * N[0] + P[q + 1] * N[1] + P[q + 2] * N[2] - d; if (h[j] <= 1e-6) unter++; } if (unter === 3) fern = true; else if (unter) ganz = false; }
      if (fern) { roh(raus, i); continue; } traf++; if (ganz) { roh(rein, i); continue; }
      const t = []; roh(t, i); let v = [t.slice(0, 11), t.slice(11, 22), t.slice(22, 33)]; const weg = [];
      for (const [N, d] of ebenen) {
        const a = v.map((p) => p[0] * N[0] + p[1] * N[1] + p[2] * N[2] - d); if (a.every((x) => x >= -1e-6)) continue; if (a.every((x) => x <= 1e-6)) { weg.push(v); v = null; break; }
        const inn = [], aus = []; for (let j = 0; j < v.length; j++) { const k = (j + 1) % v.length; (a[j] >= 0 ? inn : aus).push(v[j]); if (a[j] >= 0 !== a[k] >= 0) { const u = a[j] / (a[j] - a[k]), m = v[j].map((x, q) => x + (v[k][q] - x) * u); inn.push(m); aus.push(m); } }
        if (aus.length > 2) weg.push(aus); v = inn; if (v.length < 3) { v = null; break; }
      }
      if (v) fach(rein, v); for (const w of weg) fach(raus, w);
    }
    if (!traf || !rein.length) return null;
    const bau = (l) => { const m = l.length / 11, g = new T.BufferGeometry(), p = new Float32Array(m * 3), q = new Float32Array(m * 3), c = new Float32Array(m * 3), u = new Float32Array(m * 2); for (let i = 0, k = 0; i < m; i++) { p[i * 3] = l[k++]; p[i * 3 + 1] = l[k++]; p[i * 3 + 2] = l[k++]; q[i * 3] = l[k++]; q[i * 3 + 1] = l[k++]; q[i * 3 + 2] = l[k++]; c[i * 3] = l[k++]; c[i * 3 + 1] = l[k++]; c[i * 3 + 2] = l[k++]; u[i * 2] = l[k++]; u[i * 2 + 1] = l[k++]; } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.computeBoundingSphere(); return g; };
    return [bau(rein), bau(raus)];
  }

  function schrott(T, o) {
    const WG = o.WG, V = (x, y, z) => new T.Vector3(x, y, z), arbeit = [], rollt = [], zaehler = { teile: 0, raeder: 0, tueren: 0, explosionen: 0, gestaucht: 0 }; let saat = 7331; const zf = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, zw = (a, b) => a + (b - a) * zf();
    const NICHT = /Passengers|FleetSign|Tuer|Splitter|Unterboden|Schrott/, blech = (k) => k.isMesh && !k.isInstancedMesh && !k.isSkinnedMesh && k.visible !== false && !NICHT.test(k.name) && k.geometry && k.geometry.attributes.position && k.position.lengthSq() + Math.abs(k.rotation.x) + Math.abs(k.rotation.y) + Math.abs(k.rotation.z) < 1e-6;
    /** Maße eines Wagens in seinen eigenen Koordinaten: z nach vorn, y nach oben. */
    function mass(m) { const H = m.userData.collisionHull || { halfWidth: 1, halfLength: 2.3, roof: 1.6 }, S = m.userData.cockpit, pkw = !!(S && S.belt) && S.art !== 'van'; return { hl: H.halfLength, hb: Math.min(H.halfWidth, 1.3), dach: H.roof, S, pkw, gurt: S && S.belt || H.roof * .55, fuss: pkw ? klemm(S.foot || (S.a + .58), .55, H.halfLength - .75) : 0 }; }
    const akte = (m) => m.userData.schrott39 || (m.userData.schrott39 = { v: 0, h: 0, l: 0, r: 0, stauchV: 0, stauchH: 0, teile: {} });

    /* ================= Knautschzone ================= */
    /** ende 1 vorn, -1 hinten. tiefe in Metern, px Stelle des Stoßes quer. */
    function stauche(m, ende, tiefe, px) {
      const A = akte(m), M = mass(m), name = ende > 0 ? 'stauchV' : 'stauchH', max = M.hl > 3.4 ? .34 : ende > 0 ? .62 : .5; tiefe = Math.min(tiefe, max - A[name]); if (tiefe < .015) return 0; A[name] += tiefe; zaehler.gestaucht++; const Z = M.hl > 3.4 ? .9 : 1.25, vorn = M.hl - Z;
      for (const k of m.children) {
        if (!blech(k)) continue; const a = k.geometry.attributes.position, P = a.array, O = k.userData.beult, F = k.name === 'Body' && k.geometry.attributes.color, C = F && F.array; let n = 0;
        for (let i = 0; i < P.length; i += 3) {
          const s = klemm((P[i + 2] * ende - vorn) / Z, 0, 1.1); if (s <= 0) continue; const x = P[i], y = P[i + 1], q = Math.sin(x * 11 + y * 15) * .5 + .5, seit = .66 + .34 * (1 - Math.min(1, Math.abs(x - px) / 1.6)), d = tiefe * Math.pow(s, 1.3) * seit * (.88 + .24 * q), falte = Math.sin(Math.min(1, s) * 9.4 + y * 2) * tiefe * .13;
          const dz = -ende * d, dy = y > .55 ? tiefe * .46 * Math.sin(Math.min(1, s) * Math.PI) * klemm((y - .5) * 2.2, 0, 1) + falte * .5 : -tiefe * .10 * s, dx = Math.abs(x) > .55 ? Math.sign(x) * (tiefe * .17 * Math.sin(Math.min(1, s) * Math.PI) + falte * .6) : 0;
          P[i] += dx; P[i + 1] += dy; P[i + 2] += dz; if (O) { O[i] += dx; O[i + 1] += dy; O[i + 2] += dz; } if (C && s > .35) { const w = klemm((s - .35) * tiefe * 2.4 * (.4 + q), 0, .8), z = q > .86 ? .30 : .03; for (let j = 0; j < 3; j++) C[i + j] += (z - C[i + j]) * w; } n++;
        }
        if (n) { a.needsUpdate = true; if (F) F.needsUpdate = true; k.geometry.computeBoundingSphere(); if (!k.userData.glatt) k.geometry.computeVertexNormals(); }
      }
      return tiefe;
    }

    /* ================= Teile ================= */
    const stoff = {}; const mat = (n, f) => stoff[n] || (stoff[n] = f());
    /** Kästen zu einem Netz: [x, y, z, b, h, t, farbe] */
    function kaesten(l) { const g = new T.BufferGeometry(), p = [], n = [], c = [], F = new T.Color(); for (const [x, y, z, b, h, t, f, rx = 0] of l) { const q = new T.BoxGeometry(b, h, t).toNonIndexed(); if (rx) q.rotateX(rx); q.translate(x, y, z); p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); F.set(f); for (let i = 0; i < 36; i++) c.push(F.r, F.g, F.b); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeBoundingSphere(); return g; }
    const metall = () => mat('metall', () => new T.MeshPhongMaterial({ vertexColors: true, shininess: 34, specular: 0x555555 })), geos = {}; const geo = (n, f) => geos[n] || (geos[n] = f());
    const traeger = () => geo('traeger', () => kaesten([[0, .47, .02, 1.46, .13, .07, 0xa2a8ac], [-.55, .47, -.11, .11, .11, .20, 0x81878b], [.55, .47, -.11, .11, .11, .20, 0x81878b], [0, .52, -.20, 1.52, .44, .05, 0x15171a], [0, .56, -.155, .82, .32, .05, 0x3a3f44], [0, .56, -.125, .82, .015, .01, 0x8b9196], [0, .63, -.125, .82, .015, .01, 0x8b9196], [0, .49, -.125, .82, .015, .01, 0x8b9196], [-.62, .66, -.16, .10, .10, .07, 0x9c3a2c], [.40, .37, -.10, .22, .03, .03, 0x24272a]]));
    const motorraum = () => geo('motor', () => kaesten([[0, -.36, 0, 1.44, .06, 1, 0x131518], [0, -.17, -.02, .74, .30, .62, 0x4b4f54], [0, .01, -.02, .58, .09, .54, 0x2c3034], [-.15, .06, -.02, .07, .03, .46, 0x9a2f28], [.15, .06, -.02, .07, .03, .46, 0x9a2f28], [.55, -.10, -.26, .25, .22, .20, 0x1d2022], [.55, .02, -.26, .22, .03, .17, 0xc9b23a], [-.56, -.08, .20, .20, .24, .22, 0xd9d8cc], [-.52, -.05, -.24, .16, .16, .26, 0x33383c], [0, -.10, .46, 1.30, .38, .05, 0x2a2e32], [.36, .02, .18, .06, .06, .50, 0x1a1c1e], [-.33, .03, .12, .05, .05, .58, 0x6b7075, .15], [-.72, -.18, 0, .03, .36, 1, 0x1a1d20], [.72, -.18, 0, .03, .36, 1, 0x1a1d20]]));
    /** Schneidet ein Teil aus allen Blechen, hängt es in die Szene und wirft es. Danach ist es weg. */
    function abtrennen(m, name, eb, mitte, wurf, extra) {
      const A = akte(m); if (A.teile[name]) return null; A.teile[name] = true; const g = new T.Group(); g.name = 'Schrott-' + name; let n = 0;
      for (const k of m.children.slice()) {
        if (!blech(k)) continue; k.updateMatrix(); const s = schnitt(T, k.geometry, eb); if (!s) continue; const beult = !!k.userData.beult; if (k.userData.eigen || beult) k.geometry.dispose(); k.geometry = s[1]; k.userData.eigen = true; if (beult) k.userData.beult = s[1].attributes.position.array.slice();
        if (k.name === 'BrakeLights' || k.name === 'LED') { s[0].dispose(); continue; } s[0].translate(-mitte[0], -mitte[1], -mitte[2]); const w = new T.Mesh(s[0], A.kohle && k.name === 'Body' ? kohle() : k.material); w.castShadow = true; g.add(w); n += s[0].attributes.position.count;
      }
      if (extra) { const e = new T.Mesh(extra.geo, metall()); e.name = 'Schrott innen'; e.position.set(...extra.ort); if (extra.groesse) e.scale.set(...extra.groesse); if (extra.dreh) e.rotation.y = extra.dreh; e.receiveShadow = true; m.add(e); }
      if (n < 9) return null; g.position.set(...mitte); m.add(g); m.updateMatrixWorld(true); o.szene.attach(g); zaehler.teile++; if (WG && WG.flug) WG.flug.push({ g, v: wurf.v, r: wurf.r, t: 0, liegt: 0, lage: wurf.lage, ruhe: 40, klang: (j) => o.klang && o.klang('blech', .11 / j, g.position) }); return g;
    }
    /** Schwung eines Teils in der Welt: Fahrt des Wagens und Stoß nach außen. */
    function wurf(c, lx, ly, lz, kraft, lage) { const k = c.k36, v = V(lx, 0, lz).applyQuaternion(c.mesh.quaternion).multiplyScalar(kraft * zw(.7, 1.2)); v.y += ly * zw(.8, 1.2); v.x += (k ? k.v.x : c.vx || 0) * .75 + zw(-.8, .8); v.z += (k ? k.v.z : c.vz || 0) * .75 + zw(-.8, .8); return { v, r: V(zw(-5, 5), zw(-4, 4), zw(-5, 5)), lage }; }
    const flach = (g) => [Math.round(g.rotation.x / Math.PI) * Math.PI, Math.round(g.rotation.z / Math.PI) * Math.PI];
    const teile = {
      stossV(c, w) { const m = c.mesh, M = mass(m), z = M.hl - akte(m).stauchV * .9; return abtrennen(m, 'stossV', [[[0, 0, 1], z - .30], [[0, -1, 0], -(M.hl > 3.4 ? .85 : .63)]], [0, .46, z - .12], wurf(c, zw(-.4, .4), 1.6 + w * .10, -.2, 2 + w * .15, flach), { geo: traeger(), ort: [0, M.hl > 3.4 ? .16 : 0, z - .30], groesse: [M.hb / 1.06, 1, 1] }); },
      stossH(c, w) { const m = c.mesh, M = mass(m), z = -M.hl + akte(m).stauchH * .9; return abtrennen(m, 'stossH', [[[0, 0, -1], -z - .26], [[0, -1, 0], -(M.hl > 3.4 ? .80 : .60)]], [0, .46, z + .11], wurf(c, zw(-.4, .4), 1.5 + w * .10, .2, 2 + w * .12, flach), { geo: traeger(), ort: [0, 0, z + .28], groesse: [M.hb / 1.06, 1, 1], dreh: Math.PI }); },
      haube(c, w, hoch) { const m = c.mesh, M = mass(m); if (!M.pkw) return null; const z1 = M.hl - akte(m).stauchV * .85 - .16, z0 = M.fuss + .04, l = z1 - z0; if (l < .3) return null; return abtrennen(m, 'haube', [[[0, 0, 1], z0], [[0, 0, -1], -z1], [[0, 1, 0], M.gurt - .30], [[1, 0, 0], -.73], [[-1, 0, 0], -.73]], [0, M.gurt - .12, (z0 + z1) / 2], wurf(c, zw(-.3, .3), hoch || 3 + w * .16, -.5, 1.5 + w * .10, flach), { geo: motorraum(), ort: [0, M.gurt - .27, (z0 + z1) / 2], groesse: [1, 1, l] }); },
      tuer(c, w, seite) { const m = c.mesh; if (!WG || akte(m).teile.tuer) return null; akte(m).teile.tuer = true; const t = m.userData.tuer || WG.tuer(T, m, c.typ && c.typ.art, seite); if (!t || t.weg) return null; const q = wurf(c, t.s, 1.8 + w * .1, -.2, 2.5 + w * .12); WG.reissen(T, m, q.v, q.r); const l = WG.flug[WG.flug.length - 1]; if (l) l.klang = (j) => o.klang && o.klang('blech', .10 / j, l.g.position); zaehler.tueren++; return t.g; },
    };
    /** Ein Rad bricht ab und rollt davon. i Nummer in cityMotion.wheels */
    function radAb(c, i, kraft) {
      const m = c.mesh, W = m.userData.cityMotion, q = W && W.wheels && W.wheels[i]; if (!q || q.ab39 || !q.roll || !q.steer) return null; q.ab39 = true; zaehler.raeder++; m.updateMatrixWorld(true); const g = new T.Group(); g.name = 'Schrott-Rad'; q.steer.getWorldPosition(g.position); g.rotation.order = 'YXZ'; const s = Math.sign(q.steer.position.x) || 1, gier = Math.atan2(c.k36 ? c.k36.fx : Math.sin(m.rotation.y), c.k36 ? c.k36.fz : Math.cos(m.rotation.y));
      o.szene.add(g); const r = q.roll; r.parent.remove(r); q.roll = new T.Object3D(); r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); g.add(r); g.rotation.y = gier + s * zw(.05, .5);
      /* Zurück bleiben Bremsscheibe und Achsstummel */
      const e = new T.Mesh(geo('nabe', () => { const a = kaesten([[0, 0, 0, .16, .10, .10, 0x3b3f43], [.02, .10, .05, .07, .14, .09, 0xa8362c]]), b = new T.CylinderGeometry(.145, .145, .025, 16).toNonIndexed(); b.rotateZ(Math.PI / 2); const p = [...a.attributes.position.array, ...b.attributes.position.array], n = [...a.attributes.normal.array, ...b.attributes.normal.array], f = [...a.attributes.color.array]; for (let j = 0; j < b.attributes.position.count; j++) f.push(.62, .63, .64); const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(p, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); h.setAttribute('color', new T.Float32BufferAttribute(f, 3)); return h; }), metall()); e.name = 'Schrott Nabe'; e.position.x = -s * .06; q.steer.add(e);
      const fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y), k = c.k36, tempo = (k ? k.v.x * fx + k.v.z * fz : 0) * .9 + zw(1.5, 3) + kraft * .22; rollt.push({ g, r, rad: W.radius || .34, v: V(fx * tempo + (s * fz) * kraft * .10, 1.5 + kraft * .11, fz * tempo - (s * fx) * kraft * .10), t: 0, kipp: 0, s }); if (k) for (const b of k.raeder) if (b.q === q) b.ab = true; (c.radAb39 ||= []).push(i); o.meldung && o.meldung(c, 'Rad verloren!'); o.klang && o.klang('rad', .16, g.position); return g;
    }
    /** Nächstes Rad an einer Stelle (Wagenkoordinaten) */
    function radNah(m, x, z, weit = 1.3) { const W = m.userData.cityMotion; let b = -1, bd = weit; (W && W.wheels || []).forEach((q, i) => { if (!q.steer || q.ab39 || !q.roll) return; const d = Math.hypot(q.steer.position.x - x, q.steer.position.z - z); if (d < bd) { bd = d; b = i; } }); return b; }

    /* ================= Ausgebrannt ================= */
    const kohle = () => mat('kohle', () => new T.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: 1, metalness: .1 }));
    function verkohlen(m) {
      const A = akte(m); if (A.kohle) return; A.kohle = true; for (const k of m.children) {
        if (!k.isMesh || k.isInstancedMesh) continue; if (/Windows|Glass|LED|BrakeLights|DaytimeLED|Passengers|FleetSign|Aufdruck/.test(k.name)) { k.visible = false; continue; } if (!k.geometry || !k.geometry.attributes.position || k.name === 'Schrott innen') continue;
        const g = k.geometry = k.userData.eigen || k.userData.beult ? k.geometry : k.geometry.clone(); k.userData.eigen = true; const P = g.attributes.position, f = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = Math.sin(x * 9 + z * 5) * Math.cos(y * 13 - z * 7), r = klemm(n * 1.4 - .35, 0, 1) * klemm(1.3 - y * .5, .2, 1), d = .035 + .035 * Math.abs(n); f[i * 3] = d + r * .19; f[i * 3 + 1] = d + r * .085; f[i * 3 + 2] = d + r * .045; } g.setAttribute('color', new T.BufferAttribute(f, 3)); k.material = kohle();
      }
    }

    /* ================= Unterboden ================= */
    const unter = () => geo('unter', () => kaesten([[0, .235, 0, 1.40, .03, 3.5, 0x1b1e21], [-.30, .20, -.35, .085, .085, 2.35, 0x8a8378], [-.42, .185, -1.45, .30, .15, .52, 0x9a9287], [-.42, .19, -1.86, .075, .075, .40, 0xaaa398], [0, .205, .95, .60, .11, .68, 0x4a4e52], [0, .19, 1.0, .40, .07, .46, 0x6a6e72], [0, .20, -.2, .09, .09, 1.9, 0x565b60], [0, .20, -1.42, 1.35, .09, .12, 0x33373b], [0, .20, -1.42, .24, .20, .26, 0x4d5257], [0, .20, 1.40, 1.35, .08, .13, 0x33373b], [.38, .195, -.85, .62, .12, .62, 0x26292c], [.62, .22, .15, .05, .05, 2.2, 0x3a3e42], [-.62, .22, .15, .05, .05, 2.2, 0x3a3e42], [.50, .20, 1.15, .34, .03, .10, 0x5a5f64, .25], [-.50, .20, 1.15, .34, .03, .10, 0x5a5f64, .25], [0, .205, .45, .46, .02, .30, 0x7d8287]]));
    function unterboden(m, an) { let u = m.userData.unter39; if (!u) { if (!an) return; const M = mass(m); u = new T.Mesh(unter(), metall()); u.name = 'Unterboden'; u.scale.set(M.hb / 1.08, 1, M.hl / 2.3); if (M.hl > 3.4) u.position.y = .12; m.add(u); m.userData.unter39 = u; } u.visible = an; }

    /* ================= Ein Schlag auf den Wagen ================= */
    /** p Stelle in Wagenkoordinaten, wucht wie in auto.js (m/s Aufprall oder 6 + 13 * Kraft). */
    function schlag(c, p, wucht, art) {
      const m = c.mesh; if (!m || !(wucht > 5) || m.userData.keinSchrott) return; const A = akte(m), M = mass(m), l = p.z / M.hl, q = p.x / M.hb, stirn = Math.abs(l) > .82, ende = l > 0 ? 1 : -1; o.vergiss && o.vergiss(m);
      if (stirn) { if (ende > 0) A.v += wucht; else A.h += wucht; } else if (q > 0) A.r += wucht; else A.l += wucht;
      const tun = (f) => { if (arbeit.length < 40) arbeit.push({ m, f }); };
      if (stirn && wucht > 6.5) tun(() => stauche(m, ende, (wucht - 5) * .022, p.x));
      if (stirn && ende > 0) { if (A.v > 12 && !A.teile.stossV) tun(() => teile.stossV(c, wucht)); if ((A.v > 25 || wucht > 17) && !A.teile.haube) tun(() => { if (teile.haube(c, wucht) && o.rauch && o.rauch()) { const w = m.localToWorld(V(0, M.gurt, M.hl - .7)); o.rauch().staub(w, { n: 5, groesse: .5, dauer: 2.6, dichte: .4, hoch: 1.3, auftrieb: .5 }); } }); }
      if (stirn && ende < 0 && A.h > 13 && !A.teile.stossH) tun(() => teile.stossH(c, wucht));
      if (!stirn && Math.max(A.l, A.r) > 17 && !A.teile.tuer && Math.abs(p.z) < 1.2 && c !== o.held()) tun(() => teile.tuer(c, wucht, q > 0 ? 1 : -1));
      /* Räder brechen erst bei wirklich harten Stößen ab */
      if (c.k36 && wucht > 15) { const i = radNah(m, p.x, p.z * .72, 1.25); if (i >= 0 && (A['rad' + i] = (A['rad' + i] || 0) + wucht) > 31 && (c.radAb39 || []).length < 2) tun(() => radAb(c, i, wucht)); }
    }
    /** Der Wagen fliegt in die Luft. */
    function explodiert(c) {
      const m = c.mesh; if (!m || akte(m).knall) return; akte(m).knall = true; zaehler.explosionen++; o.vergiss && o.vergiss(m); const W = 18, tun = (f) => arbeit.push({ m, f }); if (WG && WG.vorbereiten) for (let i = 0; i < 4; i++) tun(() => WG.vorbereiten(T, m));
      tun(() => { const M = mass(m), p = m.localToWorld(V(0, M.dach * .7, 0)); WG && WG.glas(T, p, V(0, 6, 0), 44); teile.haube(c, W, zw(9, 13)); }); tun(() => verkohlen(m)); tun(() => teile.stossV(c, W)); tun(() => teile.tuer(c, W, zf() < .5 ? 1 : -1)); tun(() => teile.stossH(c, W)); if (c.k36) { const a = Math.floor(zf() * 4), n = m.userData.cityMotion && m.userData.cityMotion.wheels ? m.userData.cityMotion.wheels.length : 0; if (n >= 4) { tun(() => radAb(c, a, 26)); tun(() => radAb(c, (a + 2 + (zf() < .5 ? 1 : 0)) % 4, 20)); } }
      tun(() => { const M = mass(m), r = o.rauch && o.rauch(); if (r) r.brocken({ x: m.position.x, y: m.position.y + 1, z: m.position.z }, { x: 0, y: 7, z: 0 }, { n: 16, groesse: .30, farben: [0x1c1d1f, 0x3a3c3f, 0x55585b, 0x2a2320], platten: .7, bx: M.hb, bz: M.hl * .6, dauer: 40 }); });
    }
    /** Alles zurück: der Wagen bekommt ohnehin ein neues Netz. */
    function vergiss(c) { c.radAb39 = null; for (let i = arbeit.length - 1; i >= 0; i--) if (arbeit[i].m === c.mesh) arbeit.splice(i, 1); }

    function takt(dt, nurRollen) {
      /* Zuerst das Blech fein teilen, dann je Bild ein Stück */
      if (arbeit.length && !nurRollen) { const a = arbeit[0]; if (!(WG && WG.vorbereiten && a.m.children.length && !akte(a.m).kohle && WG.vorbereiten(T, a.m))) { arbeit.shift(); if (a.m.parent) a.f(); } }
      for (let i = rollt.length - 1; i >= 0; i--) {
        const R = rollt[i], g = R.g; R.t += dt; const h = o.boden(g.position.x, g.position.z, g.position.y + .5), tempo = Math.hypot(R.v.x, R.v.z); R.v.y -= 17 * dt; const nx = g.position.x + R.v.x * dt, nz = g.position.z + R.v.z * dt; if (o.wand && tempo > .8 && o.wand(nx + R.v.x / tempo * R.rad, nz + R.v.z / tempo * R.rad, g.position.y)) { R.v.x *= -.35; R.v.z *= -.35; g.rotation.y += zw(-1, 1); o.klang && o.klang('rad', .08, g.position); } else { g.position.x = nx; g.position.z = nz; } g.position.y += R.v.y * dt;
        const hoehe = R.rad * Math.cos(R.kipp) + .10 * Math.sin(R.kipp); if (g.position.y < h + hoehe) { g.position.y = h + hoehe; if (R.v.y < -2.2) { R.v.y *= -.42; o.klang && o.klang('rad', klemm(-R.v.y * .03, .02, .10), g.position); } else R.v.y = 0; const b = Math.exp(-dt * (R.kipp > .3 ? 2.6 : .34)); R.v.x *= b; R.v.z *= b; }
        if (tempo < 2.2) { R.kw = (R.kw || 0) + dt * (1.2 + R.kipp * 5); R.kipp = Math.min(Math.PI / 2, R.kipp + R.kw * dt); if (R.kipp >= Math.PI / 2) R.kw = 0; } else g.rotation.y += Math.sin(R.t * 2.3) * dt * .35 * R.s; if (tempo > .3) { const a = Math.atan2(R.v.x, R.v.z), d = Math.atan2(Math.sin(a - g.rotation.y), Math.cos(a - g.rotation.y)); if (R.kipp < .2) g.rotation.y += d * Math.min(1, dt * 4); }
        g.rotation.z = R.kipp * R.s; R.r.rotation.x += tempo * dt / R.rad; if (R.t > 45) { if (g.parent) g.parent.remove(g); rollt.splice(i, 1); }
      }
    }
    /** Beim Laden: je Material ein unsichtbares Netz, damit die Grafikkarte die Programme schon kennt. */
    function bereit() { const g = new T.Group(); g.visible = false; g.name = 'Vorrat Schrott'; g.add(new T.Mesh(traeger(), metall()), new T.Mesh(motorraum(), kohle())); unter(); return g; }
    return { bereit, schlag, stauche, teile, radAb, radNah, explodiert, verkohlen, unterboden, vergiss, takt, zaehler, arbeit, rollt, akte };
  }
  schrott.schnitt = schnitt; root.CITY_SCHROTT39 = schrott; if (typeof module !== 'undefined' && module.exports) module.exports = schrott;
})(typeof window === 'undefined' ? globalThis : window);
