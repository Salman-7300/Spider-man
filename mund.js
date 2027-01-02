/* ======================= Mund =======================
   Passanten bewegen beim Sprechen den Mund, alle Figuren den Kopf.

   Die Gesichter haben echte Lippen mit einer Falte dahinter. Fuer jeden, der
   gerade redet, bekommt der Koerper eine eigene Kopie der Eckpunkte (alles
   andere wird geteilt); darin dreht sich der Unterkiefer um sein Gelenk.
   Nur wenige hundert Punkte aendern sich, und nur bei wenigen Leuten.

   window.CITY_MUND(T) -> { auf(visual, wert), nicke(visual, wert, zeit), takt() } */
(function () {
  'use strict';
  /* Hoehe der Lippenlinie in der Ruhehaltung */
  const LINIE = { civilian: 1.650, civilian2: 1.498, civilian3: 1.5425, civilian4: 1.4205, civilian5: 1.621, civilian6: 1.412, civilian7: 1.669, civilian8: 1.547, civilian9: 1.566, civilian10: 1.578, civilian11: 1.447, civilian12: 1.4775 };
  const BREIT = .027, WINKEL = .15, MEHR = 6, st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  window.CITY_MUND = function (T) {
    const M = { offen: 0, gebaut: 0 }, plan = new Map(), frei = new Map(), redet = new Map(); let bild = 0;
    const koerper = (v) => { if (v._mund !== undefined) return v._mund; let k = null; if (v.root && LINIE[v.modell]) v.root.traverse((m) => { if (!k && m.isSkinnedMesh && m.name === 'Body') k = m; }); return v._mund = k; };

    /* Welche Punkte gehoeren zum Unterkiefer, und wohin gehen sie bei ganz offenem Mund? */
    function planen(g, y0) {
      let p = plan.get(g); if (p) return p; const P = g.attributes.position.array, N = g.attributes.normal, n = P.length / 3, ny = (i) => N.getY(i); let zf = -9; for (let i = 0; i < n; i++) if (Math.abs(P[i * 3]) < .012 && Math.abs(P[i * 3 + 1] - y0) < .018) zf = Math.max(zf, P[i * 3 + 2]);
      let ze = zf - .012; for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]); if (x > .019 && x < .025 && Math.abs(P[i * 3 + 1] - y0) < .006) ze = Math.min(zf - .004, Math.max(ze, P[i * 3 + 2])); } const vorn = (x) => zf - (zf - ze) * (x / .022) * (x / .022);
      const hy = y0 + .028, hz = zf - .088, I = [], D = [], c = Math.cos(WINKEL), s = Math.sin(WINKEL);
      for (let i = 0; i < n; i++) {
        const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x > .062 || y > y0 + .016 || y < y0 - .085 || z < zf - .085) continue; const innen = z < vorn(x) - .0035 && x < BREIT * 1.15 && Math.abs(y - y0) < .0065, oben = innen ? ny(i) < 0 : y > y0; let w;
        if (oben) { const h = (1 - st(.004, .014, y - y0)) * (1 - st(BREIT * .5, BREIT, x)) * st(zf - .026, zf - .012, z); if (h < .02) continue; I.push(i); D.push(0, .0022 * h, .0006 * h); continue; }
        const t = y0 - y, weit = BREIT * .55 + .042 * st(0, .035, t), rand = BREIT * 1.02 + .038 * st(0, .035, t); w = (1 - st(weit, rand, x)) * (1 - st(.052, .080, t)) * st(zf - .085, zf - .045, z); if (w < .01) continue;
        const dy = y - hy, dz = z - hz; I.push(i); D.push(-Math.sign(P[i * 3]) * .0022 * w * (1 - st(.01, .03, t)), (dy * c - dz * s - dy) * w, (dy * s + dz * c - dz) * w);
      }
      let a = 1e9, b = 0; for (const i of I) { a = Math.min(a, i); b = Math.max(b, i); } p = { I, D, a, n: b - a + 1, P, y0, zf }; p.ze = ze; plan.set(g, p); return p;
    }
    /* Was man hinter den Lippen sieht: dunkler Rachen, davor die oberen Zaehne. Haengt am Kopfknochen. */
    const stoff = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), hoehle = new Map();
    function innenraum(m, p) {
      let g = hoehle.get(p); if (!g) {
        const X = [], F = [], N = [], I = [], bau = (hw, y, h, tief, f, rund) => { const a = X.length / 3, S_ = 8; for (let r = 0; r < 2; r++) for (let k = 0; k <= S_; k++) { const u = k / S_ * 2 - 1, x = u * hw; X.push(x, r ? y - h * (rund ? Math.sqrt(Math.max(0, 1 - u * u)) : 1 - .25 * u * u) : y, -tief - (p.zf - p.ze) * (x / .022) * (x / .022)); N.push(0, 0, 1); F.push(...f.map((q) => q * (rund ? 1 : 1 - .45 * u * u))); } for (let k = 0; k < S_; k++) { const b = a + k, c = b + S_ + 1; I.push(b, c, b + 1, b + 1, c, c + 1); } };
        bau(.0225, .0030, .0235, .0105, [.085, .022, .020], true); bau(.0165, .0026, .0066, .0088, [.80, .76, .68], false); g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(X, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(F, 3)); g.setIndex(I);
        const i = m.skeleton.bones.findIndex((b) => /head$/i.test(b.name)); if (i < 0) return null; g.userData.i = i; g.userData.M = new T.Matrix4().multiplyMatrices(m.skeleton.boneInverses[i], m.bindMatrix).multiply(new T.Matrix4().makeTranslation(0, p.y0, p.zf)); hoehle.set(p, g); }
      const q = new T.Mesh(g, stoff); q.name = 'Mundraum'; q.castShadow = false; q.matrixAutoUpdate = false; q.visible = false; m.skeleton.bones[g.userData.i].add(q); return q;
    }
    function kopie(g) { const l = frei.get(g); if (l && l.length) return l.pop(); const k = new T.BufferGeometry(); for (const n in g.attributes) k.setAttribute(n, n === 'position' ? g.attributes.position.clone() : g.attributes[n]); k.setIndex(g.index); for (const q of g.groups) k.addGroup(q.start, q.count, q.materialIndex); k.boundingSphere = g.boundingSphere && g.boundingSphere.clone(); k.boundingBox = g.boundingBox && g.boundingBox.clone(); k.attributes.position.setUsage(T.DynamicDrawUsage); M.gebaut++; return k; }
    function zu(m, R) { if (m.geometry === R.k) m.geometry = R.g; const l = frei.get(R.g) || []; l.push(R.k); frei.set(R.g, l); redet.delete(m); if (R.r && R.r.parent) R.r.parent.remove(R.r); }

    /* Jedes Bild rufen, solange jemand redet. wert 0..1 */
    M.auf = function (v, wert) {
      const m = v && koerper(v); if (!m || !m.geometry || !m.geometry.attributes.position) return false; let R = redet.get(m); if (R && m.geometry !== R.k) { zu(m, R); R = null; } if (!R) { if (redet.size >= MEHR) return false; const g = m.geometry; if (!g.attributes.normal || !(g.attributes.position.array instanceof Float32Array)) return false; const p = planen(g, LINIE[v.modell]); if (!p.I.length) return false; R = { g, k: kopie(g), p, w: 0, r: innenraum(m, p) }; redet.set(m, R); m.geometry = R.k; }
      R.bild = bild; const w = R.w += (Math.max(0, Math.min(1, wert)) - R.w) * (wert > R.w ? .55 : .34), A = R.k.attributes.position, a = A.array, { I, D, P } = R.p; for (let q = 0; q < I.length; q++) { const i = I[q] * 3, d = q * 3; a[i] = P[i] + D[d] * w; a[i + 1] = P[i + 1] + D[d + 1] * w; a[i + 2] = P[i + 2] + D[d + 2] * w; } A.updateRange.offset = R.p.a * 3; A.updateRange.count = R.p.n * 3; A.needsUpdate = true; if (R.r) { R.r.visible = w > .05; R.r.matrix.copy(R.r.geometry.userData.M).multiply(gr.makeScale(1, Math.min(1, w * 1.05), 1)); R.r.matrixWorldNeedsUpdate = true; } return true;
    };

    /* Kopf bewegt sich im Takt der Stimme. Die Haltung wird nicht in jedem Bild neu gesetzt:
       darum merken, was vorher war, sonst dreht sich der Kopf langsam weg. */
    const kopf = new WeakMap(), gr = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    M.nicke = function (v, wert, t) {
      const h = v && v.knochen && v.knochen.head; if (!h) return; let K = kopf.get(h); if (!K) kopf.set(h, K = { vor: new T.Quaternion(), nach: new T.Quaternion(), w: 0, an: false }); if (K.an && Math.abs(h.quaternion.dot(K.nach)) > .9999995) h.quaternion.copy(K.vor); K.w += (wert - K.w) * .22;
      K.vor.copy(h.quaternion); e.set(.085 * K.w * (.55 + .45 * Math.sin(t * 7.1)), .075 * K.w * Math.sin(t * 2.6), .055 * K.w * Math.sin(t * 1.9 + 1)); h.quaternion.multiply(q.setFromEuler(e)); K.nach.copy(h.quaternion); K.an = true;
    };
    M.takt = function () { for (const [m, R] of redet) if (R.bild !== bild) { zu(m, R); } bild++; M.offen = redet.size; };
    M.stand = () => ({ offen: redet.size, gebaut: M.gebaut, plaene: plan.size });
    return M;
  };
})();
