/* ======================= BOLLWERK kommt geflogen =======================
   Taste B: Kobalt ruft die schwere Ruestung. Sie startet in der Base,
   fliegt in Einzelteilen zu ihm und schliesst sich Stueck fuer Stueck um
   ihn. Zieht er sie aus, springen die Teile ab und fliegen zurueck.

   Die Teile sind keine Attrappen: das fertige Modell wird einmal nach
   Knochen zerlegt (Brust, Ruecken, Unterarm vorn und hinten ...). Jedes
   Teil sitzt am Ende genau dort, wo es am ganzen Modell sitzt.

   window.CITY_RUESTUNG(THREE, o) -> { ruf, darf, an, bereite } */
(function () {
  'use strict';
  window.CITY_RUESTUNG = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, gl = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, zu = () => Math.random() * 2 - 1, misch = (a, b, u) => a.map((v, i) => v + ((b[i] === undefined ? v : b[i]) - v) * u);
    const p = o.player, hoch = V(0, 1, 0), PI = Math.PI, X = o.SFX, R = { zaehler: { an: 0, aus: 0, teile: 0 }, cd: 0, zuletzt: -999 };
    const G = new T.Group(); G.name = 'Ruestungsteile'; G.visible = false; let teile = null, laeuft = null;

    /* ================= Das Modell in Teile zerlegen ================= */
    /* [Teil, Anker]; in dieser Reihenfolge wird angelegt */
    const FOLGE = ['fussL', 'fussR', 'uschL', 'uschR', 'oschL', 'oschR', 'becken', 'ruecken', 'oarmL', 'oarmR', 'uarmL', 'uarmR', 'handL', 'handR', 'brust', 'helm'];
    const ANKER = { fuss: 'foot', usch: 'leg', osch: 'upleg', oarm: 'arm', uarm: 'forearm', hand: 'hand' };
    const zuTeil = (n) => { const s = /^left/.test(n) ? 'L' : /^right/.test(n) ? 'R' : ''; if (/foot|toe/.test(n)) return 'fuss' + s; if (/upleg/.test(n)) return 'osch' + s; if (/leg/.test(n)) return 'usch' + s; if (/hand/.test(n)) return 'hand' + s; if (/forearm/.test(n)) return 'uarm' + s; if (/arm/.test(n)) return 'oarm' + s; if (/head/.test(n)) return 'helm'; if (n === 'hips' || n === 'spine') return 'becken'; return 'brust'; };
    const anker = (t) => t === 'becken' ? 'hips' : t === 'brust' ? 'spine2' : t === 'helm' ? 'head' : (t.endsWith('L') ? 'left' : 'right') + ANKER[t.slice(0, 4)];
    const GETEILT = { becken: 1, brust: 1, helm: 1, oarmL: 1, oarmR: 1, uarmL: 1, uarmR: 1, oschL: 1, oschR: 1, uschL: 1, uschR: 1 };
    function zerlege(haeute, v) {
      const kn = v.knochen, name = new Map(); for (const n in kn) if (kn[n]) name.set(kn[n], n);
      const S0 = haeute[0].skeleton, inv = new Map(); S0.bones.forEach((b, i) => { if (!inv.has(b)) inv.set(b, S0.boneInverses[i]); }); const ort = (n) => { const i = inv.get(kn[n]); return i ? V().setFromMatrixPosition(new T.Matrix4().copy(i).invert()) : null; };
      const a = ort('leftarm'), b = ort('rightarm'), h = ort('hips'), k = ort('head'); if (!a || !b || !h || !k) return null; const auf = V().subVectors(k, h).normalize(), links = V().subVectors(a, b); links.addScaledVector(auf, -links.dot(auf)).normalize(); const vorn = V().crossVectors(links, auf).normalize();
      const eimer = new Map(), va = V(), vb = V(), vc = V(), m3 = new T.Matrix3();
      haeute.forEach((m, mi) => {
        const g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index, n = I ? I.count : P.count, B = m.skeleton.bones, nm = B.map((q) => { let x = q; while (x && !name.has(x)) x = x.parent; return x ? name.get(x) : 'spine2'; }), tz = nm.map(zuTeil);
        const lage = (i, z) => z.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix);
        for (let t = 0; t < n; t += 3) {
          const q = [0, 1, 2].map((e) => I ? I.getX(t + e) : t + e), W = {}; for (const i of q) for (let e = 0; e < 4; e++) { const w = SW.array[i * 4 + e]; if (w > 0) { const x = tz[SI.array[i * 4 + e]]; W[x] = (W[x] || 0) + w; } } let art = 'brust', bw = -1; for (const x in W) if (W[x] > bw) { bw = W[x]; art = x; }
          let seite = ''; if (GETEILT[art]) { lage(q[0], va); lage(q[1], vb); lage(q[2], vc); va.add(vb).add(vc).multiplyScalar(1 / 3); const A = ort(anker(art)); seite = va.sub(A).dot(vorn) >= (art === 'helm' ? .02 : 0) ? 'v' : 'h'; }
          const s = art + '|' + seite; if (!eimer.has(s)) eimer.set(s, haeute.map(() => [])); eimer.get(s)[mi].push(q[0], q[1], q[2]);
        }
      });
      const mats = haeute.map((m) => { const c = m.material.clone(); c.onBeforeCompile = m.material.onBeforeCompile; c.customProgramCacheKey = m.material.customProgramCacheKey; c.skinning = false; c.side = T.DoubleSide; c.name = m.material.name; return c; }), L = [];
      for (const [s, je] of eimer) {
        const [art, seite] = s.split('|'), ank = anker(art), Ai = inv.get(kn[ank]), attr = {}, idx = []; let ges = 0; const g = new T.BufferGeometry();
        je.forEach((l, mi) => {
          if (!l.length) return; const src = haeute[mi].geometry, M_ = new T.Matrix4().multiplyMatrices(Ai, haeute[mi].bindMatrix), karte = new Map(), start = idx.length; m3.getNormalMatrix(M_); for (const i of l) { let j = karte.get(i); if (j === undefined) { j = ges + karte.size; karte.set(i, j); } idx.push(j); }
          for (const n in src.attributes) { if (n === 'skinIndex' || n === 'skinWeight') continue; const A = src.attributes[n], z = attr[n] || (attr[n] = { w: A.itemSize, l: [], typ: A.array.constructor, norm: A.normalized }); while (z.l.length < ges * z.w) z.l.push(0); for (const i of karte.keys()) { if (n === 'position') { va.fromBufferAttribute(A, i).applyMatrix4(M_); z.l.push(va.x, va.y, va.z); } else if (n === 'normal') { va.fromBufferAttribute(A, i).applyMatrix3(m3).normalize(); z.l.push(va.x, va.y, va.z); } else for (let e = 0; e < z.w; e++) z.l.push(A.array[i * z.w + e]); } }
          g.addGroup(start, idx.length - start, mi); ges += karte.size;
        });
        for (const n in attr) { const z = attr[n]; while (z.l.length < ges * z.w) z.l.push(0); g.setAttribute(n, new T.BufferAttribute(n === 'position' || n === 'normal' ? new Float32Array(z.l) : new z.typ(z.l), z.w, z.norm)); } g.setIndex(idx); g.computeBoundingBox(); g.computeBoundingSphere();
        const m = new T.Mesh(g, mats); m.matrixAutoUpdate = false; m.frustumCulled = false; m.castShadow = true; m.visible = false; m.name = 'Ruestung ' + art + seite; G.add(m); const c = g.boundingBox.getCenter(V());
        /* Richtung, aus der es kommt: von vorn, von hinten oder von aussen */
        const r3 = m3.setFromMatrix4(Ai), raus = (seite === 'v' ? vorn.clone() : seite === 'h' ? vorn.clone().negate() : art.startsWith('fuss') ? auf.clone().negate().addScaledVector(vorn, .5) : links.clone().multiplyScalar(art.endsWith('L') ? 1 : -1)).applyMatrix3(r3).normalize();
        const rang = FOLGE.indexOf(art === 'brust' && seite === 'h' ? 'ruecken' : art); L.push({ m, art, seite, ank, c, raus, rang: rang + (seite === 'v' ? .5 : 0), P: V(), Q: new T.Quaternion(), dreh: V(zu(), zu(), zu()).normalize(), tempo: 2 + Math.random() * 3, zustand: '', gr: g.boundingSphere.radius });
      }
      L.sort((x, y) => x.rang - y.rang); L.forEach((x, i) => { x.i = i; }); return L;
    }

    /* Leuchtpunkt, damit man die Teile auch von weitem kommen sieht */
    let scheinMat = null; const scheine = [];
    function schein(i) { if (!scheinMat) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(255,246,225,1)'); v.addColorStop(.18, 'rgba(255,184,92,.85)'); v.addColorStop(.5, 'rgba(255,120,30,.22)'); v.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); scheinMat = new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }); } if (!scheine[i]) { scheine[i] = new T.Sprite(scheinMat); scheine[i].visible = false; scheine[i].renderOrder = 9; G.add(scheine[i]); } return scheine[i]; }

    R.bereite = function () { if (teile) return Promise.resolve(true); return o.haeute().then((h) => { if (teile) return true; if (!h || !h.length) return false; o.optik(() => { teile = zerlege(h, o.held()); if (teile) { teile.forEach((q, i) => schein(i)); if (!G.parent) o.szene.add(G); } }); return !!teile; }); };

    /* ================= Klang ================= */
    const klang = {
      ruf() { X.tone(880, .09, 'square', .05, 1); X.tone(1320, .12, 'square', .05, 1, { bei: .10 }); X.tone(660, .5, 'sine', .05, 1.02, { bei: .22 }); }, start() { X.noise(.9, .28, 0, { tp: 1300 }); X.tone(70, .9, 'sawtooth', .16, 2.6); X.tone(210, .8, 'sine', .08, 2.2); }, naht() { X.noise(1.0, .13, 700); X.tone(520, .9, 'sine', .06, .45); },
      dock(k) { X.noise(.05, .30 * k, 2300); X.tone(150 + Math.random() * 60, .16, 'square', .10 * k, .55); X.tone(1150 + Math.random() * 700, .11, 'triangle', .05 * k, .8, { bei: .012 }); X.tone(52, .22, 'sine', .24 * k, .6); }, servo() { X.tone(240 + Math.random() * 90, .20, 'sawtooth', .022, 1.7); }, helm() { X.noise(.10, .34, 1800); X.tone(98, .5, 'sine', .32, .5); X.tone(1760, .5, 'triangle', .05, .99, { bei: .06 }); },
      wach() { for (const [f, b] of [[110, 0], [165, .03], [220, .06], [330, .12]]) X.tone(f, 1.5, 'sawtooth', .045, 1, { bei: b }); X.tone(60, .8, 'sine', .22, 1.6); }, stampf() { X.tone(40, .9, 'sine', .40, .5); X.noise(.6, .34, 0, { tp: 620 }); X.noise(.12, .22, 2200); }, zisch() { X.noise(.7, .22, 3200); X.noise(.4, .12, 1500, { bei: .1 }); }, loest() { X.noise(.06, .18, 2600); X.tone(300 + Math.random() * 120, .12, 'square', .05, 1.6); }
    };

    /* ================= Haltungen ================= */
    const STAND = { b: 0, h: [0, 0, .93, .03, 0, 0], s: [.04, 0, 0], k: [0, 0], kopf: [.03, 0], hl: [.05, .30, .84], hr: [.05, -.30, .84], fl: [.05, .15, .10, 0], fr: [-.06, -.16, .10, 0] }, H = (q) => Object.assign({}, STAND, q);
    const W = {
      steht: STAND, ruft: H({ h: [0, 0, .92, .05, -.12, 0], kopf: [.24, .16], hl: [.30, .06, 1.24], hr: [.29, -.03, 1.27] }), hebt: H({ kopf: [-.12, 0], hl: [.10, .36, 1.02], hr: [.22, -.46, 1.50] }),
      wartet: H({ h: [0, 0, .90, -.04, 0, 0], kopf: [-.34, 0], hl: [.06, .50, 1.02], hr: [.06, -.50, 1.02], fl: [.10, .21, .10, 0], fr: [-.12, -.21, .10, 0] }), beine: H({ h: [0, 0, .885, .05, 0, 0], kopf: [.34, 0], hl: [.02, .60, 1.06], hr: [.02, -.60, 1.06], fl: [.07, .24, .10, 0], fr: [-.07, -.24, .10, 0] }),
      rumpf: H({ h: [-.02, 0, .895, -.05, 0, 0], s: [-.10, 0, 0], kopf: [.08, 0], hl: [-.08, .64, 1.14], hr: [-.08, -.64, 1.14], fl: [.10, .23, .10, 0], fr: [-.14, -.23, .10, 0] }), arme: H({ h: [0, 0, .895, .02, 0, 0], s: [.02, 0, 0], kopf: [.10, .20], hl: [.16, .66, 1.40], hr: [.16, -.66, 1.40], fl: [.10, .23, .10, 0], fr: [-.14, -.23, .10, 0] }),
      brust: H({ h: [-.03, 0, .90, -.10, 0, 0], s: [-.18, 0, 0], kopf: [-.10, 0], hl: [-.24, .50, 1.05], hr: [-.24, -.50, 1.05], fl: [.12, .22, .10, 0], fr: [-.16, -.22, .10, 0] }), helm: H({ h: [0, 0, .915, .02, 0, 0], kopf: [.10, 0], hl: [.04, .36, .92], hr: [.04, -.36, .92], fl: [.10, .20, .10, 0], fr: [-.12, -.20, .10, 0] }),
      holt: H({ h: [-.05, 0, .93, -.12, 0, 0], s: [-.16, 0, 0], kopf: [.05, 0], hl: [-.08, .42, 1.42], hr: [-.08, -.42, 1.42], fl: [.34, .19, .34, .1], fr: [-.16, -.21, .10, .1] }), stampft: H({ h: [.08, 0, .74, .26, 0, 0], s: [.16, 0, 0], kopf: [-.22, 0], hl: [.30, .40, .86], hr: [.30, -.40, .86], fl: [.36, .25, .10, 0], fr: [-.30, -.26, .11, .35] }),
      held: H({ h: [0, 0, .885, .02, .12, 0], s: [-.02, -.08, 0], kopf: [.02, -.06], hl: [.14, .40, .98], hr: [.10, -.42, .96], fl: [.17, .23, .10, 0], fr: [-.18, -.24, .10, 0] }), schuettelt: H({ h: [0, 0, .925, .02, 0, .02], s: [0, .10, .03], kopf: [.06, .14], hl: [.10, .30, 1.10], hr: [.02, -.29, .86] })
    };
    function haltung(L, t) { let i = 0; while (i < L.length - 1 && t >= L[i + 1][0]) i++; const a = L[i], b = L[Math.min(i + 1, L.length - 1)], u = a === b ? 0 : gl(a[0], b[0], t), A = W[a[1]], B = W[b[1]], Q = { b: 0 }; for (const k of ['h', 's', 'k', 'kopf', 'hl', 'hr', 'fl', 'fr']) Q[k] = misch(A[k], B[k], u); return Q; }

    /* ================= Drehbuch ================= */
    const DOCK = [[3.15, 'fuss', .00], [3.35, 'usch'], [3.62, 'osch'], [4.05, 'becken'], [4.42, 'ruecken'], [4.72, 'oarm'], [4.98, 'uarm'], [5.24, 'hand'], [5.55, 'brust'], [6.05, 'helm']];
    const zeitVon = (q) => { const g = q.art === 'brust' && q.seite === 'h' ? 'ruecken' : q.art.replace(/[LR]$/, ''), z = DOCK.find((d) => d[1] === g)[0]; return z + (q.seite === 'v' && g !== 'brust' ? .13 : 0) + (q.art.endsWith('R') ? .06 : 0) + (g === 'helm' && q.seite === 'v' ? .20 : 0); };
    const BUCH = {
      an: { dauer: 8.3, tempo: [[6.05, .55], [6.45, 1], [6.98, .35], [7.14, 1]], haltung: [[0, 'steht'], [.30, 'ruft'], [.95, 'ruft'], [1.25, 'hebt'], [2.2, 'hebt'], [2.7, 'wartet'], [3.1, 'beine'], [3.95, 'beine'], [4.25, 'rumpf'], [4.62, 'rumpf'], [4.85, 'arme'], [5.35, 'arme'], [5.55, 'brust'], [5.85, 'brust'], [6.05, 'helm'], [6.55, 'helm'], [6.82, 'holt'], [6.98, 'stampft'], [7.35, 'stampft'], [7.75, 'held'], [8.3, 'held']],
        text: [[.35, .95, 'KOBALT', '#ffc27a', '„BOLLWERK. Komm zu mir.“']], titel: [[7.15, 1.05, 'BOLLWERK', 'schwer gepanzert', '#ffa63d']],
        kamera: [[0, 1.05, [1.75, .75, 1.42], [1.35, .50, 1.46], [0, .04, 1.30], [0, .04, 1.34], 40, 36], [1.05, 2.35, 'base'], [2.35, 3.05, [-2.5, .95, .55], [-2.1, .75, .62], [5, 0, 5.2], [3, 0, 2.6], 62, 56], [3.05, 4.05, [1.85, -1.25, .34], [2.35, -.55, .46], [0, 0, .50], [0, 0, .98], 46, 48], [4.05, 4.72, [-1.7, 1.55, 1.30], [-1.2, 2.0, 1.36], [0, 0, 1.12], [0, 0, 1.18], 46, 44], [4.72, 5.52, [1.55, 1.75, 1.45], [2.05, .95, 1.42], [0, 0, 1.24], [0, 0, 1.22], 46, 46], [5.52, 6.02, [1.75, -.55, 1.20], [1.40, -.35, 1.30], [0, 0, 1.28], [0, 0, 1.34], 42, 38], [6.02, 6.80, [1.05, .30, 1.60], [.92, .16, 1.63], [0, 0, 1.60], [0, 0, 1.62], 36, 32], [6.80, 8.3, [3.1, -.95, .34], [2.75, -.60, .55], [0, 0, 1.02], [0, 0, 1.12], 46, 42]] },
      aus: { dauer: 6.5, tempo: [], haltung: [[0, 'held'], [.35, 'ruft'], [.80, 'ruft'], [1.05, 'arme'], [2.2, 'arme'], [2.55, 'rumpf'], [3.0, 'wartet'], [4.3, 'hebt'], [5.4, 'hebt'], [5.75, 'schuettelt'], [6.2, 'steht'], [6.5, 'steht']],
        text: [[.25, .95, 'KOBALT', '#ffc27a', '„Gute Arbeit. Ab nach Hause.“']], titel: [[5.55, .85, 'FALKE', 'leicht und schnell', '#ffa63d']],
        kamera: [[0, .85, [2.4, .8, 1.20], [2.0, .6, 1.34], [0, 0, 1.18], [0, 0, 1.24], 44, 40], [.85, 2.35, [1.9, -1.3, 1.10], [2.5, .3, 1.05], [0, 0, 1.12], [0, 0, 1.05], 48, 52], [2.35, 3.15, [2.9, 1.3, .70], [2.6, 1.9, .80], [0, 0, 1.25], [0, 0, 1.5], 52, 54], [3.15, 4.35, [-2.4, .9, .60], [-2.1, .7, .75], [2.2, 0, 2.2], [6, 0, 7.5], 58, 62], [4.35, 5.45, 'base'], [5.45, 6.5, [2.0, -.55, 1.30], [1.7, -.35, 1.38], [0, 0, 1.24], [0, 0, 1.28], 42, 38]] }
    };

    /* ================= Bahn der Teile ================= */
    const M = new T.Matrix4(), Mt = new T.Matrix4(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), s0 = V(), tp = V(), PD = V(), QD = new T.Quaternion();
    function dockLage(q) { const b = o.held().knochen[q.ank]; b.updateWorldMatrix(true, false); b.matrixWorld.decompose(tp, QD, s0); PD.copy(q.c).applyMatrix4(b.matrixWorld); return b; }
    const legt = (q, P, Q) => { M.compose(P, Q, s0); Mt.makeTranslation(-q.c.x, -q.c.y, -q.c.z); q.m.matrix.multiplyMatrices(M, Mt); q.m.matrixWorldNeedsUpdate = true; q.P.copy(P); };
    const kreis = (S, q, t) => { const n = teile.length, w = S.y + q.i / n * PI * 2 + t * 1.15, r = 1.55 + .28 * Math.sin(q.i * 2.4), y = klemm(PD.y - S.O.y, .25, 1.75) * .85 + .22 + .06 * Math.sin(t * 3 + q.i); return V(S.O.x + Math.sin(w) * r, S.O.y + y, S.O.z + Math.cos(w) * r); };
    const bez = (a, b, c, u) => V(a.x * (1 - u) * (1 - u) + 2 * b.x * u * (1 - u) + c.x * u * u, a.y * (1 - u) * (1 - u) + 2 * b.y * u * (1 - u) + c.y * u * u, a.z * (1 - u) * (1 - u) + 2 * b.z * u * (1 - u) + c.z * u * u);
    /* Base: aus der Halle ueber die Terrasse hinaus */
    const baseWeg = (S, q, u) => { const B = S.B, s = ((q.i * 7) % 11) / 11 - .5; return bez(V(B.x + s * 5, B.y + 1.0 + (q.i % 4) * .45, B.z + 1.0), V(B.x + s * 9, B.y + 1.5 + (q.i % 3) * .5, B.z + 15), V(B.x + s * 26 + S.f.x * 26, B.y + 9 + (q.i % 5) * 1.6, B.z + 30 + S.f.z * 12), u); };
    const himmel = (S, q) => { const s = ((q.i * 5) % 13) / 13 - .5; return V(S.O.x + S.f.x * 78 + S.l.x * s * 26, S.O.y + 34 + (q.i % 6) * 2.4, S.O.z + S.f.z * 78 + S.l.z * s * 26); };
    function dreht(q, t, Q) { return Q.setFromAxisAngle(q.dreh, t * q.tempo + q.i); }
    function flug(S, q, P, alt, dt, stark) { const K = o.kraft(); if (!K.fx || Math.random() > (stark ? .75 : .30)) return; tp.copy(alt).sub(P); K.fx.funke(P.clone(), tp.multiplyScalar(dt > 0 ? .25 / dt : 0).add(V(zu() * .4, zu() * .4, zu() * .4)), stark ? .11 : .05, stark ? .5 : .3, [1, .62, .22]); }
    const altP = V();
    function teilAn(S, q, t, dt) {
      const td = zeitVon(q), b = dockLage(q); altP.copy(q.P); if (t >= td) { if (q.zustand !== 'sitzt') { q.zustand = 'sitzt'; dockt(S, q); } q.m.matrix.copy(b.matrixWorld); q.m.matrixWorldNeedsUpdate = true; q.P.copy(PD); q.m.visible = true; schein(q.i).visible = false; return; }
      const sp = q.i * .022; let P, licht = 0; if (t < 1.05 + sp) { q.m.visible = false; schein(q.i).visible = false; return; } q.m.visible = true; dreht(q, t, q.Q);
      if (S.B && t < 2.35) { P = baseWeg(S, q, Math.pow(klemm((t - 1.05 - sp) / 1.25, 0, 1), 1.5)); licht = .7; legt(q, P, q.Q); flug(S, q, P, altP, dt, true); }
      else {
        const an = klemm((t - 2.35) / (.62 + sp * .8), 0, 1), ring = kreis(S, q, t), u = 1 - Math.pow(1 - an, 1.7), a = himmel(S, q); P = an < 1 ? bez(a, V(S.O.x + S.f.x * 16 + S.l.x * zuFest(q) * 9, S.O.y + 9, S.O.z + S.f.z * 16 + S.l.z * zuFest(q) * 9), ring, u) : ring; licht = an < 1 ? 1.6 * (1 - u) + .25 : 0;
        const vor = klemm((t - (td - .42)) / .31, 0, 1), rein = klemm((t - (td - .11)) / .11, 0, 1); if (vor > 0) { const raus = q.raus.clone().transformDirection(b.matrixWorld), nah = PD.clone().addScaledVector(raus, .36 * (1 - rein * rein)), e = vor * vor * (3 - 2 * vor); P.lerp(nah, e); q0.copy(q.Q).slerp(QD, e); legt(q, P, q0); if (!q.servo) { q.servo = true; klang.servo(); } } else legt(q, P, q.Q);
        if (an < 1) flug(S, q, P, altP, dt, true); else if (vor > 0) flug(S, q, P, altP, dt, false);
      }
      leuchte(q, P, licht);
    }
    const zuFest = (q) => ((q.i * 5) % 13) / 6 - 1;
    function leuchte(q, P, k) { const s = schein(q.i); s.visible = k > .02; if (!s.visible) return; const d = P.distanceTo(o.kamera().position); s.position.copy(P); s.scale.setScalar(k * klemm(.35 + d * .028, .4, 2.6) * klemm((d - .6) / 1.6, 0, 1)); }
    function teilAus(S, q, t, dt) {
      const n = teile.length, td = 1.0 + (n - 1 - q.i) * .052, b = dockLage(q); altP.copy(q.P); if (t < td) { q.m.visible = S.da; q.m.matrix.copy(b.matrixWorld); q.m.matrixWorldNeedsUpdate = true; q.P.copy(PD); schein(q.i).visible = false; return; }
      if (q.zustand !== 'los') { q.zustand = 'los'; klang.loest(); const K = o.kraft(); if (K.fx) for (let i = 0; i < 4; i++) K.fx.funke(PD.clone(), V(zu() * 2.5, zu() * 2, zu() * 2.5), .05, .35, [1, .75, .35]); if (o.trick && q.i % 2) o.trick.wolke(PD.clone(), 'dampf', .22, V(zu() * .8, .5, zu() * .8)); } q.m.visible = true;
      const raus = q.raus.clone().transformDirection(b.matrixWorld), u = klemm((t - td) / .55, 0, 1), ring = kreis(S, q, t + Math.max(0, t - 2.4) * 1.6), P = PD.clone().addScaledVector(raus, .45 * gl(0, .35, u)).lerp(ring, gl(.25, 1, u)); dreht(q, t, q.Q); q0.copy(QD).slerp(q.Q, gl(.2, 1, u)); const weg = Math.pow(klemm((t - 3.0 - q.i * .012) / 1.25, 0, 1), 2.0); let licht = 0;
      if (S.B && t > 4.35) { const r = klemm((t - 4.35 - q.i * .014) / .92, 0, 1); if (r >= 1) { q.m.visible = false; schein(q.i).visible = false; return; } P.copy(baseWeg(S, q, 1 - (1 - Math.pow(1 - r, 1.6)))); licht = .7 * (1 - r) + .1; flug(S, q, P, altP, dt, true); } else if (weg > 0) { P.copy(bez(ring, V(S.O.x + S.f.x * 5, S.O.y + 7, S.O.z + S.f.z * 5), himmel(S, q), weg)); licht = .3 + 1.4 * weg; flug(S, q, P, altP, dt, true); if (weg >= 1) { q.m.visible = false; licht = 0; } }
      legt(q, P, q0); leuchte(q, P, licht);
    }
    /* Ein Teil rastet ein */
    function dockt(S, q) {
      const K = o.kraft(), helm = q.art === 'helm' && q.seite === 'v', gross = q.art === 'brust' || q.art === 'becken' || helm; if (S.stumm) return; R.zaehler.teile++; S.stoss = 1; if (helm) klang.helm(); else klang.dock(gross ? 1 : .62); o.ruck(gross ? .13 : .06); if (K.fx) { K.fx.blitz(PD.clone(), (gross ? .24 : .13) * klemm((PD.distanceTo(o.kamera().position) - .4) / 1.4, .1, 1), .55); for (let i = 0; i < (gross ? 16 : 8); i++) K.fx.funke(PD.clone(), V(zu() * 3.4, zu() * 2.6 + .6, zu() * 3.4), .022 + Math.random() * .03, .35, [1, .72, .3]); } if (o.trick && q.seite !== 'v') o.trick.wolke(PD.clone(), 'dampf', .14, V(zu() * .6, .4, zu() * .6));
      if (helm) { o.film().blitz('weiss kurz'); klang.wach(); }
    }

    /* ================= Szene ================= */
    function szene(art, schnell) {
      const B = o.basis(), b = BUCH[art], O = p.pos.clone(), r = B ? Math.atan2(B.x - O.x, B.z - O.z) : p.facing; let y = r, frei = -1; for (const d of [0, .5, -.5, 1, -1, 1.7, -1.7, 2.5, -2.5, PI]) { const f = V(Math.sin(r + d), 0, Math.cos(r + d)), w = Math.min(o.sicht(O.x, O.y + 1.2, O.z, O.x + f.x * 3.4, O.y + 1.0, O.z + f.z * 3.4), o.sicht(O.x, O.y + 1.6, O.z, O.x + f.x * 14, O.y + 11, O.z + f.z * 14)); if (w > frei + .04) { frei = w; y = r + d; } if (frei > .98) break; }
      const S = { art, t: 0, O, y, f: V(Math.sin(y), 0, Math.cos(y)), l: V(Math.cos(y), 0, -Math.sin(y)), B: B && !schnell ? B : null, da: art === 'aus', yv: p.facing, stoss: 0, i: 0, b, schnell }, kp = V(), kz = V(), q2 = new T.Quaternion(); teile.forEach((q) => { q.zustand = ''; q.servo = false; q.m.visible = false; schein(q.i).visible = false; }); G.visible = true; laeuft = S;
      const welt = (q) => V(O.x + S.f.x * q[0] + S.l.x * q[1], O.y + q[2], O.z + S.f.z * q[0] + S.l.z * q[1]), einmal = (k, t, tun) => { if (!S[k] && S.t >= t) { S[k] = true; tun(); } };
      const Z = {
        dauer: schnell && art === 'aus' ? 4.3 : b.dauer, ab: schnell && art === 'an' ? 2.36 : 0, rate: schnell ? 1.5 : 1, tempo: b.tempo, text: schnell ? [] : b.text, titel: schnell && art === 'aus' ? [] : b.titel, weich: true,
        schritt(dt, F) { S.t = F.t; p.pos.copy(O); p.vel.set(0, 0, 0); const u = gl(0, .35, F.t - (Z.ab || 0)); p.facing = S.yv + Math.atan2(Math.sin(S.y - S.yv), Math.cos(S.y - S.yv)) * u; S.stoss = Math.max(0, S.stoss - dt * 7); },
        pose(v) { const Q = haltung(b.haltung, S.t), k = S.stoss * S.stoss; Q.h = [Q.h[0], Q.h[1], Q.h[2] - .022 * k, Q.h[3] + .035 * k, Q.h[4], Q.h[5]]; Q.kopf = [Q.kopf[0] + .05 * k, Q.kopf[1]]; Q.natur = true; v.marionette(Q, p.pos, p.facing, 1); if (S.t < 1 && v.handForm) { v.handForm('L', 'faust', null, null, 1); v.handForm('R', 'zeigen', null, null, 1); } },
        takt(dt, F) {
          if (S.vorbei) return; for (const q of teile) (art === 'an' ? teilAn : teilAus)(S, q, S.t, dt); const K = o.kraft();
          if (art === 'an') {
            einmal('e1', .42, () => { if (!schnell) klang.ruf(); }); einmal('e2', 1.06, () => { if (S.B) klang.start(); }); einmal('e3', 2.38, () => klang.naht());
            einmal('e4', 6.46, () => { S.gewechselt = true; o.trage('bollwerk').then(() => { S.verdeckt = true; }); }); if (S.verdeckt) for (const q of teile) q.m.visible = false;
            einmal('e5', 6.98, () => { klang.stampf(); o.ruck(.5); o.bruch(O.clone(), 1.05); for (let i = 0; i < 4; i++) o.staub(V(O.x + zu() * 1.2, O.y, O.z + zu() * 1.2), 2.2); if (K.fx) { K.fx.welle(O, 9, .8); K.fx.blitz(V(O.x, O.y + .15, O.z), .7, .4); } });
          } else {
            einmal('a1', .35, () => klang.ruf()); einmal('a2', .60, () => { S.gewechselt = true; o.trage('falke').then(() => { S.da = true; }); }); einmal('a3', .95, () => { klang.zisch(); if (o.trick) for (let i = 0; i < 9; i++) o.trick.wolke(V(O.x + zu() * .3, O.y + .5 + Math.random(), O.z + zu() * .3), 'dampf', .32, V(zu() * 1.6, .4, zu() * 1.6)); }); einmal('a4', 3.05, () => klang.start()); einmal('a5', 5.35, () => { if (S.B) klang.dock(.5); });
          }
        },
        kamera(cam, begrenze, dt, F) {
          let K = b.kamera[0]; for (const k of b.kamera) if (S.t >= k[0]) K = k; const u = klemm((S.t - K[0]) / (K[1] - K[0]), 0, 1), w = u * (2 - u) * .6 + u * .4; let fov = 50; if (K[2] === 'base' && !S.B) K = art === 'an' ? b.kamera[2] : b.kamera[3];
          if (K[2] === 'base') { const B = S.B, rein = art === 'an' ? w : 1 - w * .6; kp.set(B.x + 8.6 + 1.2 * rein, B.y + 2.6 + 1.2 * rein, B.z + 19 + 2.5 * rein); kz.set(B.x - .5 + (art === 'an' ? 2.2 * w : 0), B.y + 2.0 + (art === 'an' ? 2.4 * w * w : 0), B.z + 4 + (art === 'an' ? 5 * w * w : 0)); fov = 56; }
          else {
            if (S.K !== K) { S.K = K; S.sp = 1; const f = (s) => { const a = welt([K[2][0], K[2][1] * s, K[2][2]]), z = V(O.x, O.y + 1.2, O.z); return Math.min(1, begrenze(z, a)); }, r1 = f(1); if (r1 < .85 && f(-1) > r1 + .1) S.sp = -1; }
            const m = (a, c) => [a[0] + (c[0] - a[0]) * w, (a[1] + (c[1] - a[1]) * w) * S.sp, a[2] + (c[2] - a[2]) * w]; kp.copy(welt(m(K[2], K[3]))); kz.copy(welt(m(K[4], K[5]))); fov = K[6] + (K[7] - K[6]) * w; begrenze(V(O.x, O.y + 1.25, O.z), kp); const y = o.boden(kp.x, kp.z, kp.y + .5) + .14; if (kp.y < y) kp.y = y;
          }
          const z = (S.uhr = (S.uhr || 0) + Math.min(dt, .1)), wa = .010 * kp.distanceTo(kz) * .5; kz.x += Math.sin(z * 2.3) * wa; kz.y += Math.sin(z * 2.9 + 2) * wa; const s = o.wackeln(); if (s > 0) { kp.x += zu() * s * .18; kp.y += zu() * s * .18; kp.z += zu() * s * .18; }
          if (S.licht !== K) { S.licht = K; const F0 = o.film(); if (F0.lichtWahl) F0.lichtWahl(F, K[2] === 'base' ? null : { az: K[0] === 2.35 ? 1.2 : .75, hoch: .6, kraft: 1.1, fuell: 1.25 }, kp, V(O.x, O.y + 1.3, O.z)); }
          cam.position.copy(kp); M.lookAt(kp, kz, hoch); q2.setFromRotationMatrix(M); cam.quaternion.copy(q2); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
          const L = o.linse && o.linse(); if (L) { if (K[2] === 'base') { L.an = 1; L.staerke = 0; L.fokus = 20; } else { L.an = 1; L.fokus = Math.max(.5, kp.distanceTo(V(O.x, O.y + 1.35, O.z))); L.staerke = S.K && S.K[0] === 2.35 ? 0 : 1.1; L.rand = .12; L.blende = .010; } }
        },
        ende(frueh) { S.vorbei = true; laeuft = null; G.visible = false; for (const q of teile) { q.m.visible = false; schein(q.i).visible = false; } p.pos.copy(O); p.facing = S.y; if (!S.gewechselt) o.trage(art === 'an' ? 'bollwerk' : 'falke'); R.zaehler[art]++; R.cd = 4; if (o.fertig) o.fertig(art, frueh); }
      };
      return Z;
    }

    /* ================= Taste ================= */
    R.an = () => !!laeuft; R.szene = () => laeuft;
    R.ruf = function () {
      if (laeuft || R.wartet) return true; const nein = o.darf(); if (nein) { o.popup(nein); return true; } if (R.cd > 0) { o.popup('Die Rüstung ist gleich wieder bereit.'); return true; }
      const art = o.schwer() ? 'aus' : 'an'; R.wartet = true; R.bereite().then((ok) => {
        R.wartet = false; if (!ok) { o.popup('Die schwere Rüstung konnte nicht geladen werden.'); return; } if (o.darf()) return; const t = o.zeit(), kampf = o.gefahr(), schnell = kampf || t - R.zuletzt < 60; R.zuletzt = t; o.film().fremd(szene(art, schnell));
      }).catch((e) => { R.wartet = false; console.warn('Ruestung:', e && e.message || e); o.trage(art === 'an' ? 'bollwerk' : 'falke'); }); return true;
    };
    R.takt = function (dt) { if (R.cd > 0) R.cd -= dt; };
    R.teile = () => teile; return R;
  };
})();
