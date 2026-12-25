/* ===================== Gegner: jede Rolle ein eigener Mann =====================
   Fuenf der sieben Rollen benutzen dasselbe Grundmodell. Damit man sie auf
   einen Blick unterscheidet, bekommt jede
     - einen eigenen Koerperbau (die Ecken des Modells werden je Rolle von
       den Knochen weg oder zu ihnen hin geschoben, Schultern verbreitert),
     - eigenes Zeug: Rohr, Kraftarme, Schild, Granatengurt, Degen, Ramme,
     - eine eigene Haltung, auch im Gehen.
   window.CITY_GEGNER(THREE, { material })
     -> { kleide(v, art), haltung(v, art, lage, o), stand }              */
(function () {
  'use strict';
  /* Kasten mit runden Kanten: die Kante faengt Licht, das Teil wirkt gegossen statt ausgeschnitten */
  function fasenBox(T, w, h, d, r) {
      const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], R = Math.min(r || .022, w * .34, h * .34, d * .34), q = [0, 0, 0], k = [0, 0, 0];
      for (let i = 0; i < p.count; i++) { const e = [p.getX(i), p.getY(i), p.getZ(i)]; let l = 0; for (let j = 0; j < 3; j++) { const s = Math.sign(e[j]); k[j] = s * (H[j] - R); q[j] = Math.abs(e[j]) > .4 ? s : 0; } const nv = [n.getX(i), n.getY(i), n.getZ(i)], rand = q[0] * q[0] + q[1] * q[1] + q[2] * q[2]; l = Math.sqrt(rand); if (rand > 1) p.setXYZ(i, k[0] + q[0] / l * R, k[1] + q[1] / l * R, k[2] + q[2] / l * R); else p.setXYZ(i, k[0] + nv[0] * R, k[1] + nv[1] * R, k[2] + nv[2] * R); if (rand > 1) n.setXYZ(i, q[0] / l, q[1] / l, q[2] / l); }
      return g; }
  window.CITY_FASENBOX = fasenBox;
  window.CITY_GEGNER = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x, y, z), klemm = (x, a, b) => x < a ? a : x > b ? b : x;

    /* ---- Koerperbau: Dicke je Gegend, Schulterbreite, Beinlaenge, Kopf ---- */
    const BAU = {
      schlaeger: { arm: 1.14, unterarm: 1.10, hand: 1.08, brust: 1.05, bauch: 1.16, bein: 1.06, wade: 1.05, schulter: 1.04, kopf: 1 },
      brecher:   { arm: 1.62, unterarm: 1.60, hand: 1.42, brust: 1.30, bauch: 1.26, bein: 1.34, wade: 1.30, schulter: 1.26, kopf: .94, hals: 1.5 },
      flink:     { arm: .84, unterarm: .86, hand: .95, brust: .86, bauch: .80, bein: .88, wade: .86, schulter: .93, kopf: 1.02, lang: 1.05 },
      waechter:  { arm: 1.20, unterarm: 1.18, hand: 1.1, brust: 1.17, bauch: 1.20, bein: 1.18, wade: 1.20, schulter: 1.10, kopf: 1 },
      werfer:    { arm: .98, unterarm: 1, hand: 1.12, brust: 1.02, bauch: .96, bein: .94, wade: 1.0, schulter: 1.0, kopf: 1 },
      duellant:  { arm: .96, unterarm: .96, hand: 1, brust: 1, bauch: .97, bein: 1, wade: 1, schulter: 1, kopf: 1 },
      stuermer:  { arm: 1.30, unterarm: 1.26, hand: 1.15, brust: 1.10, bauch: 1.05, bein: 1.18, wade: 1.16, schulter: 1.13, kopf: 1 },
    };
    const GEGEND = [[/^(left|right)arm$/, 'arm', 'forearm'], [/^(left|right)forearm$/, 'unterarm', 'hand'], [/^(left|right)hand/, 'hand'], [/^(left|right)upleg$/, 'bein', 'leg'], [/^(left|right)leg$/, 'wade', 'foot'], [/^spine2$|shoulder$/, 'brust'], [/^spine1$/, 'mitte'], [/^spine$|^hips$/, 'bauch'], [/^neck$/, 'hals'], [/^head/, 'kopf']];
    const name = (b) => b.name.replace(/^mixamorig\d*:?/, '').replace(/[:_]/g, '').toLowerCase();
    const formen = new Map();
    function form(mesh, art, bind) {
      const B = BAU[art], g = mesh.geometry, sk = mesh.skeleton; if (!B || !sk || !g.attributes.skinIndex) return null;
      const key = (g.userData.urform || g).uuid + art; if (formen.has(key)) return formen.get(key);
      const quelle = g.userData.urform || g, P = quelle.attributes.position, SI = quelle.attributes.skinIndex, SW = quelle.attributes.skinWeight, n = P.count;
      const mitte = bind.get('spine1') || bind.get('spine2') || bind.get('spine') || bind.get('hips'); if (!mitte) return null;
      const f = sk.bones.map((b, i) => {
        const nm = name(b), t = GEGEND.find((q) => q[0].test(nm)); if (!t) return null;
        let k = t[1] === 'mitte' ? (B.brust + B.bauch) / 2 : B[t[1]]; if (k === undefined) k = t[1] === 'hals' ? (1 + B.brust) / 2 : 1;
        const seite = nm.startsWith('left') ? 'left' : 'right', zu = t[2] && bind.get(seite + t[2]);
        let a = bind.get(nm), b2 = zu || null;
        if (/^spine|^hips|shoulder$/.test(nm)) { a = V(mitte.x, mitte.y - 900, mitte.z); b2 = V(mitte.x, mitte.y + 900, mitte.z); }
        return { k: k - 1, a, d: b2 ? V().subVectors(b2, a) : null, l: b2 ? a.distanceToSquared(b2) : 0 };
      });
      const neu = new Float32Array(n * 3), p = V(), r = V(), s = V(), M = mesh.bindMatrix, Mi = new T.Matrix4().copy(M).invert(), idx = [SI.getX, SI.getY, SI.getZ, SI.getW], wt = [SW.getX, SW.getY, SW.getZ, SW.getW];
      for (let i = 0; i < n; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(M); s.set(0, 0, 0);
        for (let j = 0; j < 4; j++) { const w = wt[j].call(SW, i), q = w > 0 && f[idx[j].call(SI, i)]; if (!q || !q.k) continue; r.subVectors(p, q.a); if (q.d) r.addScaledVector(q.d, -klemm(r.dot(q.d) / q.l, 0, 1)); s.addScaledVector(r, q.k * w); }
        p.add(s).applyMatrix4(Mi).toArray(neu, i * 3);
      }
      const h = new T.BufferGeometry(); for (const k in quelle.attributes) h.setAttribute(k, quelle.attributes[k]); h.setAttribute('position', new T.BufferAttribute(neu, 3)); if (quelle.index) h.setIndex(quelle.index); for (const q of quelle.groups) h.addGroup(q.start, q.count, q.materialIndex);
      h.userData.urform = quelle; h.boundingSphere = quelle.boundingSphere; formen.set(key, h); return h;
    }

    /* ---- Zeug: kleine Netze mit Eckfarben ---- */
    const mat = o.material || Object.assign(new T.MeshPhongMaterial({ vertexColors: true, shininess: 46, specular: 0x3c434c, color: 0xc4c4c4, side: T.DoubleSide }), { defines: { GLANZ_METALL: '.150' } });
    const glas = new T.MeshPhongMaterial({ color: 0xa9d6e6, transparent: true, opacity: .30, shininess: 120, specular: 0xffffff, side: T.DoubleSide, depthWrite: false });
    const leucht = new T.MeshBasicMaterial({ vertexColors: true });
    function bau() {
      const P = [], N = [], C = [], c = new T.Color(), v = V(), n = V(), nm = new T.Matrix3(), up = V(0, 1, 0);
      const B = {
        geo(g, farbe, m) { const q = g.index ? g.toNonIndexed() : g; m = m || new T.Matrix4(); nm.getNormalMatrix(m); c.setHex(farbe).multiplyScalar(.82); const p = q.attributes.position, w = q.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); n.fromBufferAttribute(w, i).applyMatrix3(nm).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); } if (q !== g) q.dispose(); g.dispose(); return B; },
        kasten(w, h, d, x, y, z, f, rx, ry, rz) { return B.geo(fasenBox(T, w, h, d), f, new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z)); },
        rohr(a, b, r0, r1, f, s) { const A = V(...a), D = V(...b).sub(A), l = D.length(); return B.geo(new T.CylinderGeometry(r1, r0, l, s || 10, 1), f, new T.Matrix4().compose(A.addScaledVector(D, .5), new T.Quaternion().setFromUnitVectors(up, D.normalize()), V(1, 1, 1))); },
        kugel(x, y, z, rx, ry, rz, f, bis, rot) { const m = new T.Matrix4().makeScale(rx, ry, rz); if (rot) m.premultiply(new T.Matrix4().makeRotationFromEuler(rot)); return B.geo(new T.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, bis || Math.PI), f, m.setPosition(x, y, z)); },
        /* Stoffbahn mit Falten: w0 oben, w1 unten, l lang; biege(u, v) -> Zusatz [x, y, z] */
        tuch(w0, w1, l, x, y, z, f, f2, biege) { const g = new T.PlaneGeometry(1, 1, 10, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), t = .5 - p.getY(i), w = w0 + (w1 - w0) * t, q = biege ? biege(u, t) : [0, 0, 0]; p.setXYZ(i, x + u * w + q[0], y - l * t + q[1], z + .016 * Math.sin(u * 19) * (.3 + t) + q[2]); } g.computeVertexNormals(); const n0 = C.length; B.geo(g, f); if (f2 !== undefined) { c.setHex(f2).multiplyScalar(.82); for (let i = n0; i < C.length; i += 3) { const yy = P[i + 1]; if (yy < y - l + .05) { C[i] = c.r; C[i + 1] = c.g; C[i + 2] = c.b; } } } return B; },
        ende() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; }
      };
      return B;
    }
    const STAHL = 0x8d98a4, DUNKEL = 0x23272d, GURT = 0x15181c;
    /* Gebaut wird in Koerperachsen (Blick +z, links +x) rund um die
       Knochenlage k in der Ruhehaltung; Arme liegen dort waagerecht. */
    const ZEUG = {
      schlaeger: {
        /* Stahlrohr in der rechten Faust, Knieschoner, Kette am Guertel */
        righthand: (k) => { const x = k.x - .085, y = k.y - .012; return bau().rohr([x, y, k.z - .16], [x, y, k.z + .62], .017, .017, STAHL).rohr([x, y, k.z - .165], [x, y, k.z + .08], .021, .021, 0x7a2b20).rohr([x, y, k.z + .56], [x, y, k.z + .63], .027, .027, 0x6c757f).kasten(.05, .05, .02, x, y, k.z + .635, 0x59616a); },
        leftleg: (k) => bau().kugel(k.x, k.y + .01, k.z + .035, .072, .085, .05, 0xb5402c), rightleg: (k) => bau().kugel(k.x, k.y + .01, k.z + .035, .072, .085, .05, 0xb5402c),
      },
      brecher: {
        /* Kraftarme: Schulterschalen, Kolben, klobige Faeuste, Rueckenpack */
        leftarm: (k) => schulter(k, 1), rightarm: (k) => schulter(k, -1),
        leftforearm: (k) => faust(k, 1), rightforearm: (k) => faust(k, -1),
        spine1: (k) => { const b = bau(); b.kasten(.34, .36, .15, 0, k.y + .12, k.z - .24, DUNKEL).kasten(.26, .10, .04, 0, k.y + .22, k.z - .33, 0xd9892b).kasten(.26, .05, .04, 0, k.y + .06, k.z - .33, GURT); for (const s of [-1, 1]) b.rohr([s * .13, k.y + .10, k.z - .27], [s * .17, k.y + .52, k.z - .34], .038, .030, STAHL).rohr([s * .17, k.y + .50, k.z - .34], [s * .175, k.y + .545, k.z - .345], .036, .036, 0x17191c); return b.kasten(.40, .07, .30, 0, k.y + .33, k.z - .03, DUNKEL); },
      },
      flink: {
        /* Schal im Nacken, Wadenklingen, zwei Kurzstaebe am Ruecken */
        spine2: (k) => { const b = bau(); for (const s of [-1, 1]) b.rohr([s * .16, k.y + .24, k.z - .15], [-s * .10, k.y - .20, k.z - .17], .014, .014, 0x59e0ff).rohr([s * .175, k.y + .275, k.z - .148], [s * .125, k.y + .15, k.z - .155], .020, .020, DUNKEL); for (const s of [-1, 1]) b.tuch(.09, .12, .52 + .07 * s, s * .045, k.y + .19, k.z - .13, 0x1f86a6, 0x8be9ff, (u, t) => [s * .07 * t, .12 * t, -.30 * t - .03 * Math.sin(t * 7 + s)]); return b; },
        neck: (k) => bau().geo(new T.TorusGeometry(.085, .036, 7, 16), 0x2aa7c9, new T.Matrix4().makeRotationX(Math.PI / 2 - .22).setPosition(k.x, k.y + .005, k.z - .005)),
        leftleg: (k) => klinge(k), rightleg: (k) => klinge(k),
      },
      waechter: {
        /* Schild am linken Unterarm, Schulterpolster, Schienbeinschutz */
        leftarm: (k) => bau().kugel(k.x + .05, k.y + .045, k.z, .115, .085, .11, 0x33402a, 1.9).kugel(k.x + .055, k.y + .058, k.z, .085, .085, .085, 0x6fbf45, 1.1), rightarm: (k) => bau().kugel(k.x - .05, k.y + .045, k.z, .115, .085, .11, 0x33402a, 1.9).kugel(k.x - .055, k.y + .058, k.z, .085, .085, .085, 0x6fbf45, 1.1),
        leftleg: (k) => schiene(k, 0x33402a), rightleg: (k) => schiene(k, 0x33402a),
      },
      werfer: {
        /* Gurt mit Granaten quer ueber die Brust, Rohrkoecher am Ruecken, langer Mantel */
        spine1: (k) => { const b = bau(); for (let i = 0; i < 7; i++) { const t = i / 6, x = .17 - .34 * t, y = k.y + .24 - .34 * t, z = k.z + .165 + .035 * Math.sin(t * Math.PI); b.kasten(.075, .05, .02, x, y, z - .012, GURT, 0, 0, .78); if (i % 2 === 0 || i === 3) b.kugel(x, y, z + .028, .030, .036, .030, i === 3 ? 0xb06ce8 : 0x474a35).rohr([x, y + .03, z + .028], [x, y + .052, z + .028], .010, .010, STAHL, 6); }
          b.rohr([.13, k.y - .12, k.z - .20], [-.10, k.y + .42, k.z - .22], .075, .075, 0x2b2733, 12).rohr([-.095, k.y + .405, k.z - .22], [-.108, k.y + .435, k.z - .221], .083, .083, 0xa55fe0, 12); for (const q of [[0, .02], [.045, -.02], [-.045, -.02]]) b.kugel(-.112 + q[0], k.y + .455, k.z - .22 + q[1], .030, .034, .030, 0x474a35); return b; },
        hips: (k) => { const b = bau(); for (const s of [-1, 1]) b.tuch(1, 1, .62, 0, k.y + .07, 0, 0x272031, 0x7a4fa0, (u, t) => { const w = Math.PI * (1 + s * (.03 + .33 * (u + .5))), r = 1 + .28 * t + .05 * Math.sin(u * 14) * t; return [k.x - u + Math.sin(w) * .190 * r, 0, k.z + Math.cos(w) * .165 * r]; }); return b.rohr([k.x - .165, k.y + .055, k.z], [k.x + .165, k.y + .055, k.z], .02, .02, GURT); },
      },
      duellant: {
        /* Degen, kurzer Umhang ueber der linken Schulter */
        righthand: (k) => { const x = k.x - .07, y = k.y - .012; return bau().rohr([x, y, k.z - .06], [x, y, k.z + .09], .013, .013, GURT).kugel(x, y, k.z + .10, .050, .050, .022, 0xd9c27a).rohr([x, y, k.z + .11], [x, y, k.z + 1.02], .008, .003, 0xdfe7ee, 6).kugel(x, y, k.z - .07, .017, .017, .017, 0xd9c27a); },
        spine2: (k) => bau().tuch(.25, .42, .66, .11, k.y + .17, k.z - .125, 0x0b4b4f, 0xd9c27a, (u, t) => [.03 * Math.sin(t * 5), 0, -.05 - .10 * t + (u > .1 ? .16 * (u - .1) * (1 - t * .6) : 0)]).kasten(.19, .032, .20, .15, k.y + .18, k.z - .035, 0xd9c27a, .1, 0, -.25),
      },
      stuermer: {
        /* Ramme an der rechten Schulter, Polster an Unterarmen und Knien */
        rightarm: (k) => { const b = bau(); b.kugel(k.x - .07, k.y + .035, k.z + .02, .165, .15, .17, 0x3a1d18, 2.0).kugel(k.x - .08, k.y + .050, k.z + .025, .150, .150, .155, 0xd2472c, 1.25); for (let i = 0; i < 4; i++) { const w = -.6 + .4 * i; b.rohr([k.x - .10 - .10 * Math.cos(w), k.y + .12, k.z + .14 * Math.sin(w) + .02], [k.x - .13 - .15 * Math.cos(w), k.y + .205, k.z + .20 * Math.sin(w) + .02], .024, .004, STAHL, 7); } return b; },
        leftforearm: (k, z) => polster(k, z, 1), rightforearm: (k, z) => polster(k, z, -1),
        leftleg: (k) => bau().kugel(k.x, k.y + .01, k.z + .05, .078, .10, .055, 0xd2472c), rightleg: (k) => bau().kugel(k.x, k.y + .01, k.z + .05, .078, .10, .055, 0xd2472c),
      },
    };
    function schulter(k, s) { return bau().kugel(k.x + s * .055, k.y + .05, k.z, .185, .165, .185, 0x2b2722, 1.85).kugel(k.x + s * .062, k.y + .066, k.z, .165, .165, .165, 0xe0922c, 1.05).kasten(.05, .05, .22, k.x + s * .17, k.y + .02, k.z, STAHL).rohr([k.x + s * .10, k.y - .01, k.z - .11], [k.x + s * .30, k.y + .01, k.z - .10], .022, .022, STAHL); }
    function faust(k, s) { const b = bau(); b.kasten(.27, .175, .185, k.x + s * .17, k.y, k.z, 0x2b2722).kasten(.12, .20, .21, k.x + s * .245, k.y, k.z, 0xe0922c).kasten(.155, .195, .215, k.x + s * .37, k.y - .01, k.z + .01, DUNKEL); for (let i = 0; i < 4; i++) b.kasten(.06, .055, .04, k.x + s * .455, k.y - .01, k.z - .07 + i * .052, STAHL); return b.rohr([k.x + s * .02, k.y + .10, k.z], [k.x + s * .22, k.y + .11, k.z], .020, .020, STAHL); }
    function klinge(k) { const s = Math.sign(k.x) || 1; return bau().kasten(.02, .30, .05, k.x + s * .068, k.y - .17, k.z - .01, 0x1b3a45).kasten(.008, .26, .075, k.x + s * .082, k.y - .15, k.z - .035, 0x9defff, .12); }
    function schiene(k, f) { return bau().kasten(.11, .30, .035, k.x, k.y - .17, k.z + .050, f, -.06).kugel(k.x, k.y + .005, k.z + .045, .07, .075, .045, 0x6fbf45); }
    function polster(k, z, s) { return bau().kasten(.21, .12, .12, k.x + s * .14, k.y, k.z, 0x3a1d18).kasten(.17, .04, .14, k.x + s * .14, k.y + .055, k.z, 0xd2472c); }
    /* Der Schild ist durchsichtig und braucht zwei Netze. */
    function schildNetze() {
      const L = 1.02, B = .60, W = 8, rahmen = bau(), scheibe = bau();
      for (let i = 0; i < W; i++) { const a = (i + .5) / W - .5, w = a * 1.05, z = Math.sin(w) * B * .95, y = Math.cos(w) * B * .5 - B * .5; scheibe.kasten(L - .05, .008, B / W * 1.06, 0, y, z, 0xffffff, w); }
      for (const s of [-1, 1]) { rahmen.kasten(L, .022, .028, 0, Math.cos(.525) * B * .5 - B * .5, s * Math.sin(.525) * B * .95, DUNKEL); }
      for (const s of [-1, 1]) for (let i = 0; i < W; i++) { const w = ((i + .5) / W - .5) * 1.05; rahmen.kasten(.034, .022, B / W * 1.08, s * (L / 2 - .015), Math.cos(w) * B * .5 - B * .5, Math.sin(w) * B * .95, DUNKEL, w); }
      for (let i = 2; i < W - 2; i++) { const w = ((i + .5) / W - .5) * 1.05; rahmen.kasten(.15, .012, B / W * 1.05, -.05, Math.cos(w) * B * .5 - B * .5 + .008, Math.sin(w) * B * .95, 0x6fbf45, w).kasten(.02, .012, B / W * 1.05, .06, Math.cos(w) * B * .5 - B * .5 + .008, Math.sin(w) * B * .95, 0x6fbf45, w); }
      rahmen.kasten(.24, .035, .12, .02, -.045, 0, DUNKEL).kasten(.05, .07, .15, -.06, -.07, 0, GURT);
      return [rahmen.ende(), scheibe.ende()];
    }
    let schildG = null;
    const cache = new Map(), p0 = V(), m0 = new T.Matrix4(), stelle = V();
    function haenge(v, knochen, geo, stoff, vers) {
      const k = v.knochen[knochen]; m0.copy(k.matrixWorld).invert().multiply(v.root.matrixWorld); if (vers) m0.multiply(vers);
      const n = new T.Mesh(geo, stoff); m0.decompose(n.position, n.quaternion, n.scale); n.name = 'Gegner · ' + knochen; n.castShadow = stoff !== glas; n.frustumCulled = false; k.add(n); return n;
    }
    /* Nur in der Ruhehaltung aufrufen (frisch gebaute Figur) oder mit
       bereits gemerkter Ruhelage. */
    function kleide(v, art) {
      if (!v || !v.root || !v.knochen || v.procedural || v.rolleZeug === art || !ZEUG[art]) return false;
      for (const n of v.rolleNetze || []) n.parent && n.parent.remove(n); v.rolleNetze = [];
      const erst = v.rolleZeug === undefined; v.rolleZeug = art; const B = BAU[art];
      if (erst) { v.root.updateMatrixWorld(true); v.rolleRuhe = {}; for (const k in v.knochen) v.rolleRuhe[k] = { q: v.knochen[k].quaternion.clone(), p: v.knochen[k].position.clone() }; }
      else { v.rolleJetzt = {}; for (const k in v.rolleRuhe) { const b = v.knochen[k]; v.rolleJetzt[k] = b.quaternion.clone(); b.quaternion.copy(v.rolleRuhe[k].q); if (k !== 'hips') b.position.copy(v.rolleRuhe[k].p); } v.root.updateMatrixWorld(true); }
      const ort = (n) => v.root.worldToLocal(v.knochen[n].getWorldPosition(new T.Vector3()));
      for (const n in ZEUG[art]) {
        if (!v.knochen[n]) continue; const k = ort(n), key = art + n + v.modell; if (!cache.has(key)) cache.set(key, ZEUG[art][n](k).ende());
        v.rolleNetze.push(haenge(v, n, cache.get(key), mat));
      }
      if (art === 'waechter' && v.knochen.leftforearm) { if (!schildG) schildG = schildNetze(); const k = ort('leftforearm'), vers = new T.Matrix4().setPosition(k.x + .15, k.y + .125, k.z); v.schild = [haenge(v, 'leftforearm', schildG[0], mat, vers), haenge(v, 'leftforearm', schildG[1], glas, vers)]; v.rolleNetze.push(...v.schild); } else v.schild = null;
      /* Nicht jedes Teilnetz kennt alle Knochen: die Ruhelagen aus allen sammeln. */
      const bind = new Map(); v.root.traverse((n) => { if (n.isSkinnedMesh && n.skeleton) n.skeleton.bones.forEach((b, i) => { const k = name(b); if (!bind.has(k)) bind.set(k, V().setFromMatrixPosition(m0.copy(n.skeleton.boneInverses[i]).invert())); }); });
      v.root.traverse((n) => { if (n.isSkinnedMesh) { const g = form(n, art, bind); if (g) n.geometry = g; } });
      /* Schultern breiter, Beine laenger: am Knochenabstand selbst */
      if (erst) for (const s of ['left', 'right']) { const a = v.knochen[s + 'arm']; if (a) a.position.multiplyScalar(B.schulter); for (const n of ['leg', 'foot']) { const b = v.knochen[s + n]; if (b && B.lang) b.position.multiplyScalar(B.lang); } }
      if (v.rolleJetzt) { for (const k in v.rolleJetzt) v.knochen[k].quaternion.copy(v.rolleJetzt[k]); v.rolleJetzt = null; }
      return true;
    }

    /* ---- Waffen fuer eigene Koerper ----
       Lage in der Bindehaltung des Modells (x links, y hoch, z vorn, 2,5 hoch;
       in der Datei gedreht), umgerechnet auf den Handknochen. */
    const DATEI = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), WAFFE = { schlaeger: { knochen: 'righthand', ort: [-.815, 1.492, .234], bau: () => ZEUG.schlaeger.righthand({ x: .085, y: .012, z: 0 }) }, duellant: { knochen: 'righthand', ort: [-.812, 1.495, .230], bau: () => ZEUG.duellant.righthand({ x: .07, y: .012, z: 0 }) } };
    function bewaffne(v, art) {
      if (!v || !v.knochen || v.waffeFuer === art) return false; v.waffeFuer = v.rolleZeug = art; for (const n of v.rolleNetze || []) n.parent && n.parent.remove(n); v.rolleNetze = []; v.schild = null; v.root.updateMatrixWorld(true);
      const W = WAFFE[art]; let haut = null; v.root.traverse((n) => { if (n.isSkinnedMesh && !haut) haut = n; });
      if (W && haut && v.knochen[W.knochen]) { const b = v.knochen[W.knochen], i = haut.skeleton.bones.indexOf(b); if (i >= 0) { const key = art + ' eigen'; if (!cache.has(key)) cache.set(key, W.bau().ende()); const m = new T.Matrix4().copy(haut.skeleton.boneInverses[i]).multiply(DATEI).multiply(new T.Matrix4().makeTranslation(...W.ort)).multiply(new T.Matrix4().makeScale(1.39, 1.39, 1.39)), n = new T.Mesh(cache.get(key), mat); m.decompose(n.position, n.quaternion, n.scale); n.name = 'Gegner · ' + W.knochen; n.castShadow = true; n.frustumCulled = false; b.add(n); v.rolleNetze.push(n); } }
      if (art === 'waechter' && v.knochen.leftforearm) { if (!schildG) schildG = schildNetze(); const vers = new T.Matrix4(); v.schild = [haenge(v, 'leftforearm', schildG[0], mat, vers), haenge(v, 'leftforearm', schildG[1], glas, vers)]; v.rolleNetze.push(...v.schild); }
      return true;
    }

    /* ---- Haltung: kleine Drehungen in Koerperachsen obendrauf ----
       x = nach vorn neigen, y = nach links drehen, z = nach rechts kippen;
       s = Schrittschwung -1..1, g = Gehtempo 0..1, a = 0 im Kampf, 1 sonst */
    const qe = new T.Quaternion(), qd = new T.Quaternion(), qi = new T.Quaternion(), eu = new T.Euler();
    const HALTUNG = {
      schlaeger: (s, g, a, t) => ({ spine1: [.05, .10 * s * g, .06 * s * g], head: [-.04, .10 * Math.sin(t * .7) * a, .05], rightforearm: [-.55 * a, 0, 0], rightarm: [.10 * a, 0, -.10] }),
      brecher: (s, g, a, t) => ({ spine: [.13, .06 * s * g, .075 * s * g], spine2: [.10 + .02 * Math.sin(t * 1.5), 0, 0], head: [-.16, 0, 0], leftarm: [-.10, 0, .30 * (.4 + .6 * a)], rightarm: [-.10, 0, -.30 * (.4 + .6 * a)], leftforearm: [-.30 * a, 0, 0], rightforearm: [-.30 * a, 0, 0] }),
      flink: (s, g, a, t) => ({ spine: [.14 + .16 * g, 0, 0], spine2: [.10 + .03 * Math.sin(t * 6.5) * (1 - g), 0, 0], head: [-.22 - .12 * g, .16 * Math.sin(t * 1.9) * a, 0], leftarm: [.75 * g * a, 0, .12], rightarm: [.75 * g * a, 0, -.12] }),
      waechter: (s, g, a, t) => ({ spine1: [.06, -.30 * (.5 + .5 * a), 0], head: [0, .26 * (.5 + .5 * a), 0], leftarm: [-.55 * a, 0, .06], leftforearm: [-1.0 * a, 0, 0] }),
      werfer: (s, g, a, t) => ({ spine1: [-.05, .06 * s * g, 0], head: [.06, .22 * Math.sin(t * .9) * a, 0], rightforearm: [-1.15 * a, 0, 0], rightarm: [.12 * a, 0, -.12] }),
      duellant: (s, g, a, t) => ({ spine: [0, .30 * a, 0], spine2: [-.05, .24 * a, 0], head: [0, -.50 * a, 0], rightarm: [-.85 * a, 0, -.12], rightforearm: [-.35 * a, 0, 0], leftarm: [.45 * a, 0, .10], leftforearm: [-.30 * a, 0, 0] }),
      stuermer: (s, g, a, t) => ({ spine: [.10 + .24 * g, .07 * s * g, 0], spine2: [.08 + .14 * g, .16 * g, 0], head: [-.16 - .26 * g, -.14 * g, 0], leftforearm: [-.5 * a, 0, 0], rightforearm: [-.6 * a, 0, 0], rightarm: [-.18 * a, 0, -.16] }),
    };
    /* Der Schild haengt am Unterarm, steht aber immer aufrecht vor der
       Figur - egal, was der Arm darunter macht. */
    const aufrecht = new T.Quaternion().setFromEuler(new T.Euler(0, 0, 0)), sq = new T.Quaternion(), sw = new T.Vector3();
    { const m = new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)); aufrecht.setFromRotationMatrix(m); }
    function schild(v, deckung) {
      if (!v.schild) return; const k = v.knochen.leftforearm; sq.identity(); for (let e = k; e && e !== v.root; e = e.parent) sq.premultiply(e.quaternion); sq.invert();
      qd.setFromEuler(eu.set(.06 - .10 * deckung, .30 * (1 - deckung), 0)); sq.multiply(qd).multiply(aufrecht);
      /* Platte vor den Unterarm: 13 cm nach vorn, etwas zur Mitte */
      for (const n of v.schild) { n.quaternion.copy(sq); sw.set(0, 0, 1).applyQuaternion(qd); if (!n.userData.masz) { n.userData.masz = n.scale.x; n.userData.ort = n.position.clone(); }
        qi.copy(sq).multiply(qe.copy(aufrecht).invert()); sw.set(-.04 - .10 * deckung, -.05, v.eigenerKoerper ? .20 : .13).applyQuaternion(qi).multiplyScalar(n.userData.masz); n.position.copy(sw).addScaledVector(n.userData.arm || (n.userData.arm = v.knochen.lefthand ? v.knochen.lefthand.position.clone() : new T.Vector3()), v.eigenerKoerper ? 1.05 : .55); }
    }
    const REIHE = ['spine', 'spine1', 'spine2', 'head', 'leftarm', 'rightarm', 'leftforearm', 'rightforearm'];
    function haltung(v, art, lage, h) {
      const f = HALTUNG[art]; if (!f || !v.knochen || h.w <= .01) return;
      const D = f(h.schritt, h.tempo, h.ruhig, h.zeit);
      for (const n of REIHE) {
        const d = D[n], b = v.knochen[n]; if (!d || !b) continue;
        qe.identity(); for (let e = b.parent; e && e !== v.root; e = e.parent) qe.premultiply(e.quaternion);
        qd.setFromEuler(eu.set(d[0] * h.w, d[1] * h.w, d[2] * h.w, 'YXZ')); qi.copy(qe).invert(); lage.merke(b);
        b.quaternion.premultiply(qe).premultiply(qd).premultiply(qi);
      }
    }
    /* ---- Schlagspur ----
       Ein duennes Lichtband genau dort, wo Waffe oder Faust gerade waren.
       Vorher lag ein flacher weisser Ring um den Gegner und verdeckte im
       Nahkampf das halbe Bild. Drei Baender reichen fuer alle Gegner. */
    const BAENDER = [], STUETZ = 9, TEIL = 5, wa = new T.Vector3(), wb = new T.Vector3();
    function band() {
      const n = (STUETZ - 1) * TEIL + 1, g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 6), 3)); for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I);
      const o = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, toneMapped: false })); o.name = 'Gegner · Schlagspur'; o.frustumCulled = false; o.visible = false; o.renderOrder = 12; return { o, e: null, P: [], n };
    }
    function enden(v) {                                              // Anfang und Ende der Klinge, sonst Handgelenk und Knoechel
      const w = (v.rolleNetze || []).find((n) => /righthand/.test(n.name)), k = v.knochen;
      if (w) { const g = w.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, d = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], a = d[0] > d[1] && d[0] > d[2] ? 'x' : d[1] > d[2] ? 'y' : 'z'; b.getCenter(wa); wb.copy(wa); const lang = Math.abs(b.max[a]) > Math.abs(b.min[a]) ? b.max[a] : b.min[a]; wb[a] = lang; wa[a] = lang * .04; w.localToWorld(wa); w.localToWorld(wb); return true; }
      if (!k || !k.righthand || !k.rightforearm) return false; k.rightforearm.getWorldPosition(wa); k.righthand.getWorldPosition(wb); wb.addScaledVector(wa.subVectors(wb, wa), .30); wa.multiplyScalar(-1.0).add(wb); return true;
    }
    /* liste: Gegner mit e.spurK (Kraft 0..1) im laufenden Schlag; am Ende
       des Gegnertakts, wenn die Haltung dieses Bildes schon steht. */
    function spuren(szene, liste, dt) {
      for (const e of liste) { if (!(e.spurK > 0) || !e.visual || !e.visual.root.visible) continue; let B = BAENDER.find((b) => b.e === e) || BAENDER.find((b) => !b.e); if (!B) { if (BAENDER.length > 2) continue; BAENDER.push(B = band()); szene.add(B.o); } if (B.e !== e) { B.e = e; B.P.length = 0; } e.visual.root.updateMatrixWorld(true); if (enden(e.visual)) B.P.unshift({ a: wa.clone(), b: wb.clone(), t: 0, k: e.spurK, neu: true }); if (B.P.length > STUETZ) B.P.length = STUETZ; e.spurK = 0; }
      for (const B of BAENDER) {
        if (!B.e) continue; for (const q of B.P) if (q.neu) q.neu = false; else q.t += dt; while (B.P.length && B.P[B.P.length - 1].t > .20) B.P.pop(); const Q = B.P, m = Q.length; B.o.visible = m > 1; if (!m) { B.e = null; continue; } if (m < 2) continue;
        const pa = B.o.geometry.attributes.position.array, ca = B.o.geometry.attributes.color.array, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), h = (i) => Q[i < 0 ? 0 : i > m - 1 ? m - 1 : i];
        for (let i = 0; i < B.n; i++) { const f = Math.min(m - 1.0001, i / TEIL), j = Math.floor(f), t = f - j, q0 = h(j - 1), q1 = h(j), q2 = h(j + 1), q3 = h(j + 2), alt = q1.t + (q2.t - q1.t) * t, k = (q1.k + (q2.k - q1.k) * t) * Math.pow(Math.max(0, 1 - alt / .20), 1.6);
          /* Griff und Richtung getrennt mischen: sonst schneidet das Band bei
             schnellen Drehungen gerade durch den Kreis statt aussen herum. */
          for (const x of ['x', 'y', 'z']) { wa[x] = cr(q0.a[x], q1.a[x], q2.a[x], q3.a[x], t); wb[x] = cr(q0.b[x] - q0.a[x], q1.b[x] - q1.a[x], q2.b[x] - q2.a[x], q3.b[x] - q3.a[x], t); } wb.setLength(q1.b.distanceTo(q1.a));
          for (const s of [0, 1]) { const o = (i * 2 + s) * 3, f2 = s ? 1 : .62, l = k * (s ? .60 : .01); pa[o] = wa.x + wb.x * f2; pa[o + 1] = wa.y + wb.y * f2; pa[o + 2] = wa.z + wb.z * f2; ca[o] = l; ca[o + 1] = l * .90; ca[o + 2] = l * .78; } }
        B.o.geometry.attributes.position.needsUpdate = B.o.geometry.attributes.color.needsUpdate = true;
      }
    }
    return { kleide, bewaffne, haltung, schild, spuren, BAU, stand: () => ({ formen: formen.size, zeug: cache.size }) };
  };
})();
