/* ======================= Zubehoer nach Mass =======================
   Muetzen, Rucksaecke, Taschen, Roecke und Schals waren feste Formen: Huete
   sassen wie Helme auf dem Kopf, Rucksackriemen standen als Bretter in der
   Luft, der Rock war eine Roehre, aus der ein Bein herausschaute.
   Hier wird jeder Koerper einmal vermessen (Kopf, Augen, Umriss des Rumpfs
   in beliebigen Ebenen), und alles wird genau darauf gebaut. Der Rock
   haengt an Huefte UND Beinen und schwingt deshalb mit.
   window.CITY_ZUBEHOER(THREE) -> { hut, kopfhoerer, brille, rucksack, umhaenge, schal, krawatte, rock, knoten } */
(function () {
  'use strict';
  window.CITY_ZUBEHOER = function (T) {
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); mat.name = 'Zubehoer';
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, weich = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const masse = new Map(), geos = new Map(), hol = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };

    /* ---- Vermessen: alle Punkte in der Ruhehaltung, in Achsen der Figur ---- */
    function mass(v) {
      const key = v.modell || 'x'; if (masse.has(key)) return masse.get(key);
      const k = v.knochen; if (!k || !k.head || !k.hips) return null; v.root.updateMatrixWorld(true);
      const lok = (b) => v.root.worldToLocal(b.getWorldPosition(V())), p = V(), koerper = [], haar = [], augen = [], wimpern = [], M = { K: {}, stoff: [], knochen: [], gewicht: [], namen: [] };
      for (const n of ['head', 'neck', 'spine', 'spine1', 'spine2', 'hips', 'leftupleg', 'rightupleg', 'leftarm', 'rightarm']) if (k[n]) M.K[n] = lok(k[n]);
      v.root.traverse((m) => { if (!m.isSkinnedMesh || m.userData.figurFern || /Rock/i.test(m.name) || !m.geometry.attributes.position) return; m.skeleton.update(); const n = m.geometry.attributes.position.count, ziel = /lash/i.test(m.name) ? wimpern : /hair|haar/i.test(m.name) ? haar : /eyes/i.test(m.name) ? augen : koerper;
        for (let i = 0; i < n; i++) { p.fromBufferAttribute(m.geometry.attributes.position, i); m.boneTransform(i, p); m.localToWorld(p); v.root.worldToLocal(p); if (Math.abs(p.x) < .34) { ziel.push(p.x, p.y, p.z); if (ziel === koerper && Math.abs(p.x) < .30 && p.y > M.K.hips.y - .20 && p.y < M.K.head.y) { const A = m.geometry.attributes, g = [A.skinWeight.getX(i), A.skinWeight.getY(i), A.skinWeight.getZ(i), A.skinWeight.getW(i)], b = [A.skinIndex.getX(i), A.skinIndex.getY(i), A.skinIndex.getZ(i), A.skinIndex.getW(i)]; M.stoff.push(p.x, p.y, p.z); for (let q = 0; q < 4; q++) { const nm = m.skeleton.bones[b[q]].name; let j = M.namen.indexOf(nm); if (j < 0) j = M.namen.push(nm) - 1; M.knochen.push(j); M.gewicht.push(g[q]); } } } } });
      M.koerper = koerper; const H = M.K.head, box = (L, y0) => { const b = [9, -9, 9, -9, 9, -9]; for (let i = 0; i < L.length; i += 3) { if (L[i + 1] < y0) continue; for (let a = 0; a < 3; a++) { b[a * 2] = Math.min(b[a * 2], L[i + a]); b[a * 2 + 1] = Math.max(b[a * 2 + 1], L[i + a]); } } return b; };
      let kb = box(koerper, H.y + .075), hb = haar.length ? box(haar, H.y + .075) : null; if (kb[0] > 5) kb = hb || [-.08, .08, H.y, H.y + .2, H.z - .09, H.z + .1];
      const mix = (a, b, g) => b === null ? a : Math.abs(b) > Math.abs(a) ? a + klemm(b - a, -g, g) : a;
      M.rx = Math.max(-kb[0], kb[1]); M.oben = kb[3]; M.z0 = kb[4]; M.z1 = kb[5]; if (hb) { M.rx = mix(M.rx, Math.max(-hb[0], hb[1]), .018); M.oben = Math.max(M.oben, Math.min(hb[3], M.oben + .03)); M.z0 = Math.min(M.z0, Math.max(hb[4], M.z0 - .03)); M.z1 = Math.max(M.z1, Math.min(hb[5], M.z1 + .014)); }
      M.rx = klemm(M.rx, .066, .105); if (M.z1 - M.z0 > .235) M.z0 = M.z1 - .235; M.zm = (M.z0 + M.z1) / 2; M.rz = (M.z1 - M.z0) / 2; M.haarHinten = hb ? hb[4] : M.z0;
      /* ohne eigene Augen verraten die Wimpern, wo die Brille hingehoert */ if (!augen.length && wimpern.length) for (const q of wimpern) augen.push(q);
      const ab = augen.length ? box(augen, -9) : null; M.sicher = !!ab; M.auge = ab ? { x: (ab[1] - ab[0]) / 2 - .012, y: (ab[2] + ab[3]) / 2, z: ab[5] } : { x: .032, y: Math.max(H.y + .062, box(koerper, H.y + .075)[3] - .112), z: M.z1 - .025 }; M.auge.x = klemm(M.auge.x, .026, .038);
      masse.set(key, M); return M;
    }
    /* Umriss des Koerpers in einer Ebene: je Winkel der groesste Abstand von der Mitte. */
    let hochAb = 9;      // Punkte darueber zaehlen nicht (Kopf ueber den Schultern)
    function umriss(M, o, u, w, dick, von, bis, n, rmax) {
      const N = V().crossVectors(u, w).normalize(), L = M.koerper, r = new Float32Array(n).fill(-1), d = V(), sp = (bis - von) / (n - 1), voll = bis - von > 6.2;
      for (let i = 0; i < L.length; i += 3) { if (L[i + 1] > hochAb) continue; d.set(L[i] - o.x, L[i + 1] - o.y, L[i + 2] - o.z); if (Math.abs(d.dot(N)) > dick) continue; const a0 = d.dot(u), b0 = d.dot(w), q = Math.hypot(a0, b0); if (q > rmax) continue; let a = Math.atan2(b0, a0); while (a < von) a += Math.PI * 2; const j = Math.round((a - von) / sp); if (j >= 0 && j < n && q > r[j]) r[j] = q; }
      for (let g = 0; g < n; g++) if (r[g] < 0) { let l = g, h = g; while (l > 0 && r[l] < 0) l--; while (h < n - 1 && r[h] < 0) h++; r[g] = -2 - (r[l] >= 0 && r[h] >= 0 ? r[l] + (r[h] - r[l]) * (g - l) / Math.max(1, h - l) : r[l] >= 0 ? r[l] : r[h] >= 0 ? r[h] : .12); } for (let g = 0; g < n; g++) if (r[g] <= -2) r[g] = -2 - r[g];
      const e = (i) => voll ? r[(i % (n - 1) + n - 1) % (n - 1)] : r[klemm(i, 0, n - 1)], s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = Math.max(r[i] * .97, (e(i - 2) + e(i - 1) * 2 + r[i] * 2 + e(i + 1) * 2 + e(i + 2)) / 8); return s;
    }

    /* ---- Bauhelfer ---- */
    function bau() {
      const P = [], C = [], I = [], c = new T.Color(); const B = {
        ecke(x, y, z, f, k) { c.setHex(f).multiplyScalar(k === undefined ? .86 : .86 * k); P.push(x, y, z); C.push(c.r, c.g, c.b); return P.length / 3 - 1; },
        /* fn(u, t) -> [x, y, z, farbe, hell]; m Spalten, n Reihen */
        gitter(m, n, fn, um) { const s = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const q = fn(i / m, j / n); B.ecke(q[0], q[1], q[2], q[3], q[4]); } for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = s + j * (m + 1) + i, b = a + 1, d = a + m + 1, e = d + 1; if (um) I.push(a, d, b, b, d, e); else I.push(a, b, d, b, e, d); } return B; },
        /* Band entlang einer Linie: breite Richtung q, Dicke nach aussen */
        band(L, q, breit, dick, f) { const n = L.length; const s = P.length / 3; for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], t = V(b.x - a.x, b.y - a.y, b.z - a.z).normalize(), no = q ? V().crossVectors(t, q).normalize() : V().copy(L[i].a).addScaledVector(t, -L[i].a.dot(t)).normalize(); if (q && L[i].a && no.dot(L[i].a) < 0) no.negate(); const s2 = q || V().crossVectors(no, t).normalize(), br = breit * (L[i].breit || 1); for (const [e, h, k] of [[-1, 0, .8], [-1, 1, 1], [1, 1, 1], [1, 0, .8]]) B.ecke(L[i].x + s2.x * e * br / 2 + no.x * h * dick, L[i].y + s2.y * e * br / 2 + no.y * h * dick, L[i].z + s2.z * e * br / 2 + no.z * h * dick, f, k); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < 3; j++) { const a = s + i * 4 + j; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } return B; },
        /* runder Kasten */
        kissen(x, y, z, a, b, d, f, hart, zw) { const e = hart || .38, S = (v) => Math.sign(v) * Math.pow(Math.abs(v), e); return B.gitter(18, 10, (u, t) => { const w = u * Math.PI * 2, h = (t - .5) * Math.PI, ch = S(Math.cos(h)); return [x + a * ch * S(Math.cos(w)), y + b * S(Math.sin(h)), z + d * ch * S(Math.sin(w)), zw && t > .47 && t < .56 ? zw : f, .86 + .2 * t]; }); },
        ende() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; } }; return B;
    }
    /* Am Knochen befestigen; gebaut ist in Achsen der Figur. */
    const _m = new T.Matrix4();
    function an(v, knochen, geo, name) { const k = v.knochen && v.knochen[knochen]; if (!k) return null; v.root.updateMatrixWorld(true); _m.copy(k.matrixWorld).invert().multiply(v.root.matrixWorld); const o = new T.Mesh(geo, mat); o.name = name; _m.decompose(o.position, o.quaternion, o.scale); k.add(o); return o; }

    /* Linie so weit anheben, dass unter der ganzen Bandbreite kein Stoff mehr
       heraussteht; danach glaetten, sonst folgt der Riemen jeder Falte. */
    function heben(M, L, breit, ab) {
      const Q = M.stoff, n = L.length, hub = new Float32Array(n), q = breit * .62 + .004;
      for (let i = 0; i < n; i++) { const p = L[i], a = p.a; let m = -.02; for (let j = 0; j < Q.length; j += 3) { const x = Q[j] - p.x, y = Q[j + 1] - p.y, z = Q[j + 2] - p.z; if (x > .09 || x < -.09 || y > .09 || y < -.09 || z > .09 || z < -.09) continue; const h = x * a.x + y * a.y + z * a.z; if (h <= m || h > .07) continue; if (x * x + y * y + z * z - h * h < q * q) m = h; } hub[i] = m > -.02 ? m + ab : 0; }
      const w = (i) => hub[klemm(i, 0, n - 1)], g = new Float32Array(n), f = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = Math.max(w(i - 1), w(i), w(i + 1)); for (let i = 0; i < n; i++) f[i] = Math.max(w(i), (g[klemm(i - 1, 0, n - 1)] + g[i] * 2 + g[klemm(i + 1, 0, n - 1)]) / 4);
      for (let i = 0; i < n; i++) L[i].addScaledVector(L[i].a, f[i]); return L;
    }
    /* Auf den Stoff naehen: jede Ecke uebernimmt die Gewichte der Kleidung
       direkt darunter. Riemen bleiben so auf dem Pullover liegen, egal wie
       er sich bewegt; starr am Brustkorb verschwanden sie in den Falten. */
    let naehtMat = null; function naehen(v, M, geo, name, art) {
      if (!geo.attributes.skinIndex) { const haut = hol(['naht', v.modell, art].join(), () => {
        const P = geo.attributes.position, n = P.count, S = new Uint16Array(n * 4), W = new Float32Array(n * 4), Q = M.stoff, m = Q.length / 3;
        for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), best = [], bd = []; for (let j = 0; j < m; j++) { const a = Q[j * 3] - x, b = Q[j * 3 + 1] - y, c = Q[j * 3 + 2] - z, d = a * a + b * b + c * c; if (bd.length < 6 || d < bd[bd.length - 1]) { let k = bd.length; while (k > 0 && bd[k - 1] > d) k--; bd.splice(k, 0, d); best.splice(k, 0, j); if (bd.length > 6) { bd.pop(); best.pop(); } } }
          const G = new Map(); best.forEach((j, k) => { const g = 1 / (bd[k] + 1e-5); for (let q = 0; q < 4; q++) { const w = M.gewicht[j * 4 + q]; if (w > 0) G.set(M.knochen[j * 4 + q], (G.get(M.knochen[j * 4 + q]) || 0) + w * g); } }); const L = [...G].sort((a, b) => b[1] - a[1]).slice(0, 4), su = L.reduce((a, b) => a + b[1], 0) || 1; L.forEach(([b, w], k) => { S[i * 4 + k] = b; W[i * 4 + k] = w / su; }); }
        return [new T.Uint16BufferAttribute(S, 4), new T.Float32BufferAttribute(W, 4)]; }); geo.setAttribute('skinIndex', haut[0]); geo.setAttribute('skinWeight', haut[1]); }
      v.root.updateMatrixWorld(true); const da = new Map(); v.root.traverse((b) => { if (b.isBone && !da.has(b.name)) da.set(b.name, b); }); const B = M.namen.map((q) => da.get(q) || v.knochen.spine2), inv = B.map((b) => new T.Matrix4().copy(b.matrixWorld).invert().multiply(v.root.matrixWorld));
      if (!naehtMat) { naehtMat = mat.clone(); naehtMat.skinning = true; naehtMat.name = 'Rock'; } const o = new T.SkinnedMesh(geo, naehtMat); o.name = name; o.frustumCulled = false; v.root.add(o); o.bind(new T.Skeleton(B, inv), new T.Matrix4()); return o;
    }

    /* ======================= Kopf ======================= */
    function hut(v, art, f, f2) {
      const M = mass(v); if (!M) return null; const geo = hol(['hut', v.modell, art, f, f2].join(), () => {
        const B = bau(), rx = M.rx + .007, rz = M.rz + .007, zm = M.zm, top = M.oben, rand = Math.min(top - .070, M.auge.y + (art === 'beanie' ? .050 : .036)), TAU = Math.PI * 2;
        /* Krone: u rundherum (0 = vorn), t vom Rand nach oben */
        const krone = (h, form, zug, farbe, hinten) => B.gitter(30, 11, (u, t) => { const w = u * TAU, s = t * Math.PI / 2, r = Math.pow(Math.cos(s), form), q = farbe(u, t), d = q[2] || 0, tief = hinten * (1 - t) * (.5 - .5 * Math.cos(w)); return [(rx + d) * r * Math.sin(w), rand - tief + h * Math.sin(s), zm + (rz + d) * r * Math.cos(w) + zug * t * t, q[0], q[1]]; });
        const kreis = (r0, r1, y0, y1, farbe, wellig) => B.gitter(36, 3, (u, t) => { const w = u * TAU, a = r0 + (r1 - r0) * t; return [(rx + a) * Math.sin(w), y0 + (y1 - y0) * t * t + (wellig ? Math.sin(w * 3 + 1) * .006 * t : 0) + (wellig === 2 ? Math.abs(Math.sin(w)) * .016 * t : 0), zm + (rz + a * (wellig === 2 ? .9 : 1)) * Math.cos(w), farbe, 1 - .12 * (1 - t)]; });
        if (art === 'cap') {
          krone(top - rand + .010, .72, -.004, (u) => { const n = Math.abs(Math.cos(u * TAU * 3)); return [f, n > .985 ? .72 : 1]; }, .012); B.kissen(0, top + .012, zm - .004, .007, .004, .007, f2 || f, .9);
          const sch = (e, h) => B.gitter(16, 5, (u, t) => { const w = (u - .5) * 1.98, x = Math.sin(w) * (rx + .002), z = zm + Math.cos(w) * (rz + .002), l = .078 * Math.pow(Math.cos((u - .5) * 2.9), .45); return [x * (1 + .05 * t), rand + .004 + h - t * .012 - .030 * Math.pow((u - .5) * 2, 2) * (.35 + .65 * t), z + l * t, f2 || f, e ? 1 : .7]; }, !e); sch(1, .003); sch(0, -.002);
        } else if (art === 'beanie') {
          krone(top - rand + .004, .86, -.012, (u, t) => { const rippe = Math.cos(u * TAU * 34); return t < .20 ? [f, .84 + rippe * .13, .010 + rippe * .0015] : [f, .97 + rippe * .10 + .05 * Math.cos(t * 60), .002 + rippe * .001]; }, .030);
        } else if (art === 'sonne' || art === 'hut') {
          const strohig = art === 'sonne', h = top - rand + (strohig ? .012 : .026); krone(h, strohig ? .62 : .42, 0, (u, t) => [t < .24 ? f2 : f, 1 + (strohig ? .07 * Math.cos(t * 70) : 0), t < .24 ? .003 : strohig ? .002 : -.004 * t], .004); kreis(-.004, strohig ? .082 : .048, rand + .004, rand - (strohig ? .014 : -.004), f, strohig ? 1 : 2);
        } else {                                                       // Bauhelm
          krone(top - rand + .030, .60, 0, (u, t) => [f, 1, .012 + .006 * Math.exp(-Math.pow(Math.sin(u * TAU) * 7, 2)) * weich(0, .3, t)], .006); kreis(.008, .024, rand + .004, rand - .004, f, 0); B.gitter(12, 2, (u, t) => { const w = (u - .5) * 1.7; return [Math.sin(w) * (rx + .012), rand + .002 - .010 * t, zm + Math.cos(w) * (rz + .014) + .036 * t * Math.cos(w * .9), f, .95]; });
        }
        return B.ende(); }); return an(v, 'head', geo, art === 'cap' ? 'Street_cap' : art === 'beanie' ? 'Street_knit' : 'Passant · ' + { sonne: 'Sonnenhut', hut: 'Hut', helm: 'Helm' }[art]);
    }
    function kopfhoerer(v, f) {
      const M = mass(v); if (!M) return null; const geo = hol(['kh', v.modell, f].join(), () => { const B = bau(), x = M.rx + .003, y = M.auge.y - .004, z = M.zm - .006, L = [], oben = M.oben + .012;
        for (const s of [-1, 1]) { B.kissen(s * (x + .004), y, z, .013, .036, .030, 0x23262e, .8); B.kissen(s * (x + .019), y, z, .009, .029, .024, f, .7); }
        for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16, q = V(Math.cos(a) * (x + .010), y + .02 + Math.pow(Math.sin(a), .8) * (oben - y - .02), z); q.a = V(Math.cos(a), Math.sin(a), 0); L.push(q); } B.band(L, V(0, 0, 1), .026, .009, 0x2b2e37); return B.ende(); }); return an(v, 'head', geo, 'Street_audio');
    }
    function brille(v, sonne) {
      const M = mass(v); if (!M) return null; const geo = hol(['br', v.modell, sonne].join(), () => { const B = bau(), A = M.auge, z = A.z + .017, bx = Math.min(M.rx, .073), f = sonne ? 0x14161b : 0x2a2420;
        for (const s of [-1, 1]) { if (sonne) B.gitter(14, 3, (u, t) => { const w = u * 6.283; return [s * A.x + Math.cos(w) * .024 * t, A.y - .002 + Math.sin(w) * .019 * t, z - Math.pow(Math.cos(w) * t * s > 0 ? Math.cos(w) * t : 0, 2) * .010, t > .9 ? 0x2b2f38 : f, t > .9 ? 1.2 : 1]; }); else B.gitter(18, 4, (u, t) => { const w = u * 6.283, q = t * 6.283, r = .0215 + .0022 * Math.cos(q); return [s * A.x + Math.cos(w) * r, A.y + Math.sin(w) * r * .84, z + .0022 * Math.sin(q), f, 1]; });
          B.band([V(s * (A.x + .022), A.y + .006, z - .004), V(s * (bx - .003), A.y + .008, z - .030), V(s * (bx + .003), A.y + .006, M.zm - .002)], V(0, 1, 0), .006, .003, f); }
        B.band([V(-A.x + .021, A.y + .004, z), V(0, A.y + .007, z + .003), V(A.x - .021, A.y + .004, z)], V(0, 1, 0), .004, .003, f); return B.ende(); }); return an(v, 'head', geo, 'Passant · Brille');
    }
    /* Dutt oder Pferdeschwanz, am Hinterkopf angesetzt */
    function knoten(v, art, f) {
      const M = mass(v); if (!M) return null; const geo = hol(['kn', v.modell, art, f].join(), () => { const B = bau(), z = Math.max(M.haarHinten, M.z0 - .02) + .012, y = art === 'dutt' ? M.oben - .012 : M.auge.y + .055;
        if (art === 'dutt') B.gitter(18, 10, (u, t) => { const w = u * 6.283, h = (t - .5) * Math.PI, r = .040 * (1 + .05 * Math.cos(w * 5 + h * 4)); return [Math.cos(h) * Math.cos(w) * r, y + Math.sin(h) * r * .95 + .012, M.z0 + .030 + Math.cos(h) * Math.sin(w) * r, f, .9 + .16 * Math.cos(w * 9 + h * 7)]; });
        else B.gitter(14, 12, (u, t) => { const w = u * 6.283, r = (.013 + .021 * Math.sin(Math.min(1, t * 1.25) * 2.6)) * (t > .94 ? .3 : 1), zz = z - .022 - .040 * Math.sin(t * 2.0) + .020 * t * t; return [Math.cos(w) * r * 1.15, y - t * .215 + .012 * Math.sin(t * 3), zz + Math.sin(w) * r, t < .10 ? 0x1c1c22 : f, .88 + .2 * Math.cos(w * 6 + t * 5)]; });
        return B.ende(); }); return an(v, 'head', geo, 'Passant · ' + (art === 'dutt' ? 'Dutt' : 'Zopf'));
    }

    /* ======================= Rumpf ======================= */
    const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
    /* Linie auf dem Koerper in der Ebene (u, w) durch o */
    function linie(M, o, u, w, dick, von, bis, n, ab, rmax) { const r = umriss(M, o, u, w, dick, von, bis, n, rmax || .30), L = []; for (let i = 0; i < n; i++) { const a = von + (bis - von) * i / (n - 1), q = r[i] + ab, p = V().copy(o).addScaledVector(u, Math.cos(a) * q).addScaledVector(w, Math.sin(a) * q); p.a = V().addScaledVector(u, Math.cos(a)).addScaledVector(w, Math.sin(a)); L.push(p); } return L; }
    function rucksack(v, f, f2) {
      const M = mass(v); if (!M || !M.K.spine2) return null; const geo = hol(['rs', v.modell, f, f2].join(), () => { const B = bau(), S = M.K.spine2, oben = M.K.neck.y - .015, y = oben - .215, hinten = linie(M, V(0, y, S.z), Z, X, .05, Math.PI - .5, Math.PI + .5, 7, 0)[3].z, d = .068, z = hinten - d - .004;
        B.kissen(0, y, z, .138, .205, d, f, .34); B.kissen(0, y - .075, z - d * .82, .106, .092, .034, f2, .36, 0x20232a); B.kissen(0, y + .135, z - .004, .118, .060, d * .96, f2, .5); B.band([V(-.03, y + .20, z + .02), V(-.022, y + .228, z + .02), V(.022, y + .228, z + .02), V(.03, y + .20, z + .02)], Z, .016, .006, 0x20232a);
        return B.ende(); }), gurte = hol(['rg', v.modell, f2].join(), () => { const B = bau(), S = M.K.spine2, y = M.K.neck.y - .230;
        hochAb = M.K.neck.y + .006; for (const s of [-1, 1]) {
          /* Gurt in einem Stueck: vom Ruecken ueber die Schulter auf die Brust und
             von dort auf der Haut unter dem Arm zurueck zum Rucksack. */
          const L0 = hol(['gurtlinie', v.modell, s].join(), () => { const x = s * .088, L = linie(M, V(x, y + .06, S.z), Z, Y, .022, -.42, Math.PI - .25, 20, .004, .24), e = L[0], yu = y - .150, w0 = Math.atan2(Math.abs(e.x), e.z - S.z), weg = [], N = 13;
          for (let i = 1; i <= N; i++) { const t = i / N, h = e.y - .012 + (yu - e.y) * Math.pow(t, .85), w = w0 + (2.62 - w0) * Math.pow(t, 1.15), r = umriss(M, V(0, h, S.z), Z, X, .030, 0, Math.PI * 2, 49, .215), g = (s > 0 ? w : Math.PI * 2 - w) / (Math.PI * 2) * 48, k = Math.floor(g), q = r[k] + (r[Math.min(48, k + 1)] - r[k]) * (g - k) + .006, p = V(Math.sin(w) * s * q, h, S.z + Math.cos(w) * q); p.a = V(Math.sin(w) * s, 0, Math.cos(w)); p.breit = 1 - .40 * weich(0, .35, t); weg.push(p); }
          const B1 = weg.reverse().concat(L); return heben(M, B1, .036, .002); }); B.band(L0, null, .040, .009, f2); } hochAb = 9;
        return B.ende(); }); naehen(v, M, gurte, 'Passant · Gurte', 'gurte'); return an(v, 'spine2', geo, 'CityAccessory');
    }
    function umhaenge(v, f, s) {
      const M = mass(v); if (!M || !M.K.spine1) return null; s = s || 1; const riemen = hol(['ur', v.modell, f, s].join(), () => { const B = bau(), H = M.K.hips, N = M.K.neck, a = V(s * .10, N.y - .02, N.z), b = V(-s * .155, H.y + .03, H.z), u = V().subVectors(b, a).normalize(), o = V().addVectors(a, b).multiplyScalar(.5); const L = hol(['riemenlinie', v.modell, s].join(), () => { hochAb = N.y + .010; const q = heben(M, linie(M, o, Z, u, .026, -Math.PI, Math.PI, 56, .002, .36), .034, .002); q[55].copy(q[0]); q.push(q[1]); return q; });      // Naht hinten, eine Teilung ueberlappt
        B.band(L, V().crossVectors(Z, u).normalize(), .034, .007, new T.Color(f).multiplyScalar(.7).getHex()); hochAb = 9; return B.ende(); });
      const geo = hol(['um', v.modell, f, s].join(), () => { const B = bau(), H = M.K.hips, seite = linie(M, V(0, H.y - .02, H.z), X, Z, .05, s > 0 ? Math.PI - .3 : -.3, s > 0 ? Math.PI + .3 : .3, 5, 0)[2].x;
        const x = seite - s * .050; B.kissen(x, H.y - .045, H.z + .01, .045, .095, .130, f, .34); B.kissen(x - s * .014, H.y - .012, H.z + .01, .040, .064, .134, new T.Color(f).multiplyScalar(.84).getHex(), .34); B.kissen(x - s * .052, H.y - .045, H.z + .01, .006, .014, .016, 0xc6a65a, .5); return B.ende(); }); naehen(v, M, riemen, 'Passant · Riemen', 'riemen' + s); return an(v, 'hips', geo, 'CityAccessory');
    }
    function schal(v, f) {
      const M = mass(v); if (!M || !M.K.neck) return null; const geo = hol(['sl', v.modell, f].join(), () => { const B = bau(), N = M.K.neck, y = N.y + .012, r = umriss(M, V(0, y + .02, N.z), Z, X, .022, 0, Math.PI * 2, 33, .088), f2 = new T.Color(f).multiplyScalar(.80).getHex();
        for (const [h, a, dick] of [[0, .012, .027], [.036, .002, .024]]) B.gitter(32, 9, (u, t) => { const w = u * 6.283, q = t * 6.283, i = Math.round(u * 32), R = r[i] + a, d = dick * (1 + .16 * Math.sin(w * 3 + h * 90) + .06 * Math.sin(w * 11)); return [Math.sin(w) * (R + Math.cos(q) * d), y + h + Math.sin(q) * d * .92 + .010 * Math.cos(w), N.z + Math.cos(w) * (R + Math.cos(q) * d), (Math.floor(q * 3) & 1) ? f : f2, .9 + .14 * Math.sin(w * 11)]; });
        const L = linie(M, V(.045, N.y - .15, N.z), Z, Y, .024, -.75, .95, 11, .012, .24).reverse(); B.band(L, X, .066, .013, f); for (let i = 0; i < 6; i++) { const e = L[L.length - 1]; B.band([V(e.x - .028 + i * .011, e.y, e.z + .006), V(e.x - .029 + i * .0115, e.y - .034, e.z + .010)], X, .005, .003, f2); }
        return B.ende(); }); return an(v, 'spine2', geo, 'Passant · Schal');
    }
    function krawatte(v, f) {
      const M = mass(v); if (!M || !M.K.spine2) return null; const geo = hol(['kw', v.modell, f].join(), () => { const B = bau(), N = M.K.neck, L = linie(M, V(0, N.y - .17, N.z), Z, Y, .024, -.95, .82, 14, .006, .24).reverse(); L.forEach((p, i) => { p.b = i / 13; }); const s = L.length; B.gitter(2, s - 1, (u, t) => { const p = L[Math.round(t * (s - 1))], w = t < .07 ? .017 : t > .93 ? .010 : .013 + .016 * t; return [p.x + (u - .5) * 2 * w, p.y, p.z + (u === .5 ? .004 : 0), f, t < .07 ? 1.15 : 1 - .10 * (Math.floor(t * 26) & 1)]; }); return B.ende(); }); return an(v, 'spine2', geo, 'Passant · Krawatte');
    }
    /* Rock: Bund auf dem Umriss der Huefte, unten weiter, haengt an Huefte und Beinen. */
    function rock(v, f, lang) {
      const M = mass(v), k = v.knochen; if (!M || !k.leftupleg || !k.rightupleg) return null; const art = lang > .42 ? 2 : lang > .36 ? 1 : 0, l = [.36, .44, .54][art];
      const geo = hol(['rk', v.modell, f, art].join(), () => { const B = bau(), H = M.K.hips, y0 = H.y + .075, n = 40, m = 12, ringe = []; for (let j = 0; j <= m; j++) { const y = y0 - l * j / m, r = umriss(M, V(0, Math.max(y, H.y - .10), H.z), Z, X, .028, 0, Math.PI * 2, n + 1, .27); ringe.push(r); } for (let j = 1; j <= m; j++) for (let i = 0; i <= n; i++) ringe[j][i] = Math.max(ringe[j][i], ringe[j - 1][i] * .995);
        const S = [], W = []; B.gitter(n, m, (u, t) => { const i = Math.round(u * n), j = Math.round(t * m), w = u * 6.283, falte = Math.cos(w * (art === 2 ? 11 : 9) + Math.sin(w * 2) * .6), r = ringe[j][i] + .010 + t * (art === 0 ? .022 : .050) + falte * .011 * t, x = Math.sin(w) * r, q = weich(.10, .75, t) * .80, s = weich(-.10, .10, x); S.push(0, 1, 2, 0); W.push(1 - q, q * s, q * (1 - s), 0); return [x, y0 - l * t, H.z + Math.cos(w) * r, t < .07 ? new T.Color(f).multiplyScalar(.7).getHex() : f, (.90 + .12 * falte * t) * (t > .96 ? .8 : 1)]; });
        const g = B.ende(); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(S, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(W, 4)); return g; });
      v.root.updateMatrixWorld(true); const m2 = hol('stoffrock', () => { const q = mat.clone(); q.skinning = true; q.name = 'Rock'; return q; }), o = new T.SkinnedMesh(geo, m2), B = [k.hips, k.leftupleg, k.rightupleg], inv = B.map((b) => new T.Matrix4().copy(b.matrixWorld).invert().multiply(v.root.matrixWorld)); o.name = 'Passant · Rock'; o.frustumCulled = false; o.castShadow = true; v.root.add(o); o.bind(new T.Skeleton(B, inv), new T.Matrix4()); (v.nurStehend || (v.nurStehend = [])).push(o);
      /* Was der Rock verdeckt, wird nicht gezeichnet: bei grossen Schritten
         stach sonst der Oberschenkel durch den Stoff. */
      const H = M.K.hips, oben = H.y + .01, unten = H.y + .075 - l + .055, p = V();
      v.root.traverse((m) => {
        if (!m.isSkinnedMesh || m === o || m.userData.figurFern || !/body$|pants|bottoms|^Ch12/i.test(m.name)) return; const g = m.geometry;
        m.geometry = hol(['unter', v.modell, m.name, g.uuid, art].join(), () => {
          const n = g.attributes.position.count, weg = new Uint8Array(n), I = g.index ? g.index.array : null, L = I ? I.length : n, neu = []; m.skeleton.update();
          for (let i = 0; i < n; i++) { p.fromBufferAttribute(g.attributes.position, i); m.boneTransform(i, p); m.localToWorld(p); v.root.worldToLocal(p); if (p.y < oben && p.y > unten && Math.abs(p.x) < .27) weg[i] = 1; }
          for (let t = 0; t < L; t += 3) { const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2; if (!(weg[a] && weg[b] && weg[c])) neu.push(a, b, c); }
          const h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(neu); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; Object.assign(h.userData, g.userData); return h; });
      });
      return o;
    }
    /* Bart: die Haut am Kinn selbst, drei Millimeter weiter aussen. */
    function bart(v, f, voll) {
      const M = mass(v); if (!M || !M.sicher) return null; const geo = hol(['bt', v.modell, f, voll].join(), () => { const E = M.auge.y, p = V(), P = [], I = [], C = [], c = new T.Color(f).multiplyScalar(.8);
        const drin = (q) => { const x = Math.abs(q.x), y = q.y - E; return q.z > M.zm - .004 && y > -.150 && y < -.047 + klemm(x - .034, 0, .05) * (voll ? 1.1 : .1) && !(x < .025 && y > -.081 && y < -.060) && (voll || x < .036); };
        v.root.updateMatrixWorld(true); v.root.traverse((m) => { if (!m.isSkinnedMesh || m.userData.figurFern || /lash|Rock|hair|haar|eyes|cloth|shirt|tops|pants|shoe|sneaker|heel|sock/i.test(m.name)) return; m.skeleton.update(); const A = m.geometry.attributes, n = A.position.count, X2 = m.geometry.index, L = new Array(n), nr = new Int32Array(n).fill(-1);
          for (let i = 0; i < n; i++) { p.fromBufferAttribute(A.position, i); m.boneTransform(i, p); m.localToWorld(p); v.root.worldToLocal(p); if (p.y > M.K.head.y - .10) L[i] = p.clone(); }
          const t = X2 ? X2.count : n; for (let i = 0; i < t; i += 3) { const q = [0, 1, 2].map((k) => X2 ? X2.getX(i + k) : i + k); if (!q.every((k) => L[k] && drin(L[k]))) continue; for (const k of q) { if (nr[k] < 0) { nr[k] = P.length / 3; const w = L[k], h = Math.hypot(w.x, w.z - M.zm) || 1; P.push(w.x + w.x / h * .0035, w.y - .001, w.z + (w.z - M.zm) / h * .0035); const s = .84 + .3 * Math.abs(Math.sin(w.x * 900 + w.y * 700)); C.push(c.r * s, c.g * s, c.b * s); } I.push(nr[k]); } } });
        if (!I.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }); return geo ? an(v, 'head', geo, 'Passant · Bart') : null;
    }
    return { mass, bart, hut, kopfhoerer, brille, knoten, rucksack, umhaenge, schal, krawatte, rock, mat };
  };
})();
