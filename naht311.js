/* ======================= Löcher eines Hauses verbinden 3.11 =======================
   Jede Bruchstelle baut ihren eigenen Raum mit Boden, Decke und vier Wänden.
   Lagen zwei Bruchstellen übereck oder nebeneinander, stand die Wand des einen
   Raums mitten im anderen: Von vorn sah man eine glatte Mauer statt hindurch.

   Hier werden die Räume eines Hauses zu einem einzigen vereinigt:
     Wände     alles, was im Nachbarraum steht, wird herausgeschnitten
     Böden     doppelte Platten behält nur der Raum mit Vorrang
     Möbel     im gemeinsamen Teil nur einmal, nichts hängt an einer Wand, die weg ist
     Kanten    wo die Wand stand, liegen Bruchsteine, an der Hausecke bleibt ein Pfeiler

   Raum: { gruppe, vol:{x0,x1,y0,y1,z0,z1}, seite, key, moebel }
   window.CITY_NAHT311(THREE, { teile, kasten, stein, raum, spar }) -> { verbinde, zaehler }
   Prüfungen: tools/test-naht311.cjs */
(function (root) {
  'use strict';
  const fabrik = function (T, o) {
    const S = { zaehler: { paare: 0, waende: 0, platten: 0, moebel: 0, kanten: 0, pfeiler: 0 } };
    const M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), G = new T.Vector3(), F = new T.Color(), LEER = new T.Matrix4().makeScale(0, 0, 0), KEINE = new T.Quaternion(), HILF = new T.Object3D();
    const ueber = (a, b, d) => Math.min(a[d + '1'], b[d + '1']) - Math.max(a[d + '0'], b[d + '0']);
    const drin = (p, v, r) => p.x > v.x0 + r && p.x < v.x1 - r && p.z > v.z0 + r && p.z < v.z1 - r && p.y > v.y0 - .05 && p.y < v.y1 + .05;
    const abstand = (p, b) => Math.hypot(Math.max(0, b.x0 - p.x, p.x - b.x1), Math.max(0, b.y0 - p.y, p.y - b.y1), Math.max(0, b.z0 - p.z, p.z - b.z1));
    /* Alle Instanzen eines Raums: Ort, Maße, gerade oder gekippt */
    function lies(Z) {
      const l = [];
      for (const m of Z.gruppe.children) {
        if (!m.isInstancedMesh || m.userData.faellt311 || m.geometry !== o.kasten && m.geometry !== o.stein) continue;
        for (let j = 0; j < m.count; j++) {
          m.getMatrixAt(j, M); M.decompose(P, Q, G); if (Math.abs(G.x) + Math.abs(G.y) < 1e-4) continue;
          const gerade = m.geometry === o.kasten && Math.abs(Q.w) > .9999;
          l.push({ m, j, p: P.clone(), s: G.clone(), gerade, satz: m.userData.saetze311 ? m.userData.saetze311[j] : 0, raum: !!m.userData.saetze311, b: { x0: P.x - G.x / 2, x1: P.x + G.x / 2, y0: P.y - G.y / 2, y1: P.y + G.y / 2, z0: P.z - G.z / 2, z1: P.z + G.z / 2 } });
        }
      }
      return l;
    }
    const art = (e) => {
      if (!e.gerade) return 'lose'; const { x, y, z } = e.s, schmal = Math.min(x, z), lang = Math.max(x, z);
      if (e.satz) return 'moebel'; if (y > 1.6 && schmal < .5 && lang < .62) return 'stuetze'; if (y > 1.1 && schmal < .36 && lang > .9) return 'wand'; if (y < .42 && lang > 1.5) return 'platte'; return 'moebel';
    };
    /* Wände enden ein Stück im Nachbarraum, sonst bliebe in der Innenecke ein Spalt. Zur Straße hin wird ganz aufgeschnitten. */
    const innen = (B) => { const v = { ...B.vol }; for (const d of ['x0', 'x1', 'z0', 'z1']) if (d !== B.seite) v[d] += d[1] === '0' ? .24 : -.24; return v; };
    function schneide(Z, N, vorrang, auchStuetzen) {
      const V = N.vol, W = innen(N);
      const l = lies(Z), neu = new Map(), weg = [], geaendert = new Set(), aus = (e) => { e.m.setMatrixAt(e.j, LEER); geaendert.add(e.m); };
      const ersetze = (e, teile) => {
        geaendert.add(e.m); teile = teile.filter((t) => t.x1 - t.x0 > .02 && t.y1 - t.y0 > .01 && t.z1 - t.z0 > .02);
        teile.forEach((t, k) => { HILF.position.set((t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, (t.z0 + t.z1) / 2); HILF.scale.set(t.x1 - t.x0, t.y1 - t.y0, t.z1 - t.z0); HILF.quaternion.copy(KEINE); HILF.updateMatrix(); if (!k) { e.m.setMatrixAt(e.j, HILF.matrix); return; } if (!neu.has(e.m)) neu.set(e.m, []); neu.get(e.m).push({ M: HILF.matrix.clone(), j: e.j }); });
        if (!teile.length) aus(e);
      };
      for (const e of l) {
        const k = e.art = art(e), v = k === 'wand' ? W : V; if (k !== 'wand' && k !== 'platte' && !(auchStuetzen && k === 'stuetze')) continue;
        if (ueber(e.b, v, 'x') <= .01 || ueber(e.b, v, 'z') <= .01 || ueber(e.b, v, 'y') <= .01) continue;
        /* Die oberste Decke eines niedrigeren Raums hängt sonst als Brett im höheren */
        if (k === 'platte' && vorrang && !(e.b.y1 > Z.vol.y1 - .15 && e.b.y1 < V.y1 - .5)) continue;
        const stuecke = o.teile(e.b, v); if (stuecke.length === 1 && stuecke[0] === e.b) continue;
        if (k === 'wand') { weg.push({ x0: Math.max(e.b.x0, v.x0), x1: Math.min(e.b.x1, v.x1), y0: Math.max(e.b.y0, v.y0), y1: Math.min(e.b.y1, v.y1), z0: Math.max(e.b.z0, v.z0), z1: Math.min(e.b.z1, v.z1) }); S.zaehler.waende++; } else S.zaehler.platten++;
        ersetze(e, stuecke);
      }
      /* Möbel als Ganzes betrachten, nicht Brett für Brett */
      const saetze = new Map(), fort = new Set(); for (const e of l) if (e.satz) { let q = saetze.get(e.satz); if (!q) saetze.set(e.satz, q = { n: 0, p: new T.Vector3(), y0: 1e9 }); q.n++; q.p.add(e.p); q.y0 = Math.min(q.y0, e.b.y0); }
      const boden = (y) => { let b = 0; for (const e of l) if (e.art === 'platte' && e.b.y1 <= y + .12 && e.b.y1 > b) b = e.b.y1; return b; }, haengt = (p, y0) => y0 > boden(y0) + .5 && weg.some((w) => abstand(p, w) < .4);
      for (const [nr, q] of saetze) { q.p.multiplyScalar(1 / q.n); if (!vorrang && drin(q.p, V, .05) || haengt(q.p, q.y0)) { fort.add(nr); S.zaehler.moebel++; } }
      /* Zwei Löcher nebeneinander in derselben Wand: Bruchsteine hängen nicht in der Öffnung des anderen */
      const LO = N.b && N.b.form, FT = LO && LO.t, offen = LO && N.seite === Z.seite ? (p) => p[FT] > N.b[FT + '0'] + .1 && p[FT] < N.b[FT + '1'] - .1 && p.y < N.b.y1 - .1 && ((p[FT] - LO.mitte) / (LO.w * .93)) ** 2 + ((p.y - LO.y) / (LO.h * .93)) ** 2 < .86 && Math.abs(p[N.seite[0]] - V[N.seite]) < .75 : () => false;
      for (const e of l) {
        if (e.satz) { if (fort.has(e.satz)) aus(e); continue; } if (e.art === 'wand' || e.art === 'platte' || e.art === 'stuetze') continue;
        if (e.raum ? !vorrang && drin(e.p, V, .02) || haengt(e.p, e.b.y0) : e.p.y > .95 && drin(e.p, V, .12) && !(vorrang && e.s.y < .5 && e.gerade) || !e.raum && !e.gerade && e.p.y > .95 && offen(e.p)) aus(e);
      }
      if (fort.size) for (const q of Z.moebel || []) if (fort.has(q.userData.satz)) q.visible = false;
      for (const [m, teile] of neu) {
        const b = new T.InstancedMesh(m.geometry, m.material, teile.length); b.name = m.name; b.receiveShadow = m.receiveShadow; b.matrixAutoUpdate = false; if (m.userData.saetze311) b.userData.saetze311 = teile.map(() => 0);
        teile.forEach((t, k) => { b.setMatrixAt(k, t.M); if (m.instanceColor) { m.getColorAt(t.j, F); b.setColorAt(k, F); } }); b.frustumCulled = false; Z.gruppe.add(b);
      }
      for (const m of geaendert) m.instanceMatrix.needsUpdate = true;
      return weg;
    }
    /* Bruchkante: Steine am Boden, wo die Wand stand. Ihre Enden stoßen immer an eine Wand des Nachbarraums. */
    function kanten(Z, weg, mat) {
      const l = []; for (const w of weg) {
        const t = w.x1 - w.x0 > w.z1 - w.z0 ? 'x' : 'z', a = t === 'x' ? 'z' : 'x', lang = w[t + '1'] - w[t + '0'], mitte = (w[a + '0'] + w[a + '1']) / 2; if (lang < .5 || w.y1 - w.y0 < 1) continue;
        const stein = (tt, y, r, j) => { const p = new T.Vector3(0, y, 0); p[t] = tt; p[a] = mitte + .22 * Math.sin(j * 5.1); l.push({ p, r, j }); };
        if (w.y0 < .6) for (let j = 0, n = Math.ceil(lang / (o.spar?.() ? .9 : .5)); j < n; j++) stein(w[t + '0'] + lang * (j + .5 + .3 * Math.sin(j * 7.7)) / n, .28 + .05 * Math.sin(j * 3), .09 + .11 * Math.abs(Math.sin(j * 4.3)), j);
      }
      if (!l.length) return; const b = new T.InstancedMesh(o.stein, mat, l.length); b.name = 'Nahtsteine'; l.forEach((e, k) => { HILF.position.copy(e.p); HILF.rotation.set(e.j, e.j * .7, e.j * .3); HILF.scale.set(e.r * 1.2, e.r * .8, e.r); HILF.updateMatrix(); b.setMatrixAt(k, HILF.matrix); }); HILF.rotation.set(0, 0, 0);
      b.receiveShadow = true; b.matrixAutoUpdate = false; b.frustumCulled = false; Z.gruppe.add(b); S.zaehler.kanten += l.length;
    }
    /* Wo die Rückwände zweier Räume übereck zusammenstoßen, deckt ein Wandstück die Schnittkanten ab */
    function innenecke(A, B) {
      const a = A.seite[0], b = B.seite[0], name = 'Innenecke'; if (a === b || !o.raum) return; const p = { [a]: A.seite[1] === '1' ? A.vol[a + '0'] : A.vol[a + '1'], [b]: B.seite[1] === '1' ? B.vol[b + '0'] : B.vol[b + '1'] };
      if (p[b] < A.vol[b + '0'] || p[b] > A.vol[b + '1'] || p[a] < B.vol[a + '0'] || p[a] > B.vol[a + '1']) return; const k = name + ' ' + A.key + B.key; for (const Z of [A, B]) { const alt = Z.gruppe.getObjectByName(k); if (alt) Z.gruppe.remove(alt); }
      const y0 = Math.max(A.vol.y0, B.vol.y0), y1 = Math.min(A.vol.y1, B.vol.y1), m = new T.Mesh(o.kasten, o.raum); m.name = k; m.position.set(p.x, (y0 + y1) / 2, p.z); m.scale.set(.62, y1 - y0, .62); m.receiveShadow = true; A.gruppe.add(m);
    }
    /* Zwischen zwei Löchern übereck bleibt der Eckpfeiler stehen, sonst schwebte das Haus */
    function pfeiler(A, B, mat, stahl) {
      const a = A.seite[0], b = B.seite[0]; if (a === b) return; const na = A.seite[1] === '1' ? 1 : -1, nb = B.seite[1] === '1' ? 1 : -1, ea = A.vol[A.seite], eb = B.vol[B.seite];
      if (Math.abs(A.vol[b + (nb > 0 ? '1' : '0')] - eb) > 1.7 || Math.abs(B.vol[a + (na > 0 ? '1' : '0')] - ea) > 1.7) return;
      const name = 'Eckpfeiler ' + A.seite + B.seite, name2 = 'Eckpfeiler ' + B.seite + A.seite; for (const Z of [A, B]) for (const n of [name, name2]) { const alt = Z.gruppe.getObjectByName(n); if (alt) Z.gruppe.remove(alt); }
      const g = new T.Group(), hoch = Math.min(A.vol.y1, B.vol.y1) + .1, setze = (x, y, z, sx, sy, sz, m) => { const q = new T.Mesh(o.kasten, m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); q.castShadow = q.receiveShadow = true; g.add(q); return q; }; g.name = name;
      const p = { [a]: ea - na * .40, [b]: eb - nb * .40 }; setze(p.x, hoch / 2, p.z, .50, hoch, .50, mat); setze(p.x, .30, p.z, .74, .6, .74, mat); setze(p.x, hoch - .2, p.z, .78, .4, .78, mat);
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) setze(p.x + u * .27, hoch * .5, p.z + v * .27, .035, hoch * .62, .035, stahl);
      A.gruppe.add(g); S.zaehler.pfeiler++;
    }
    /** Räume eines Hauses vereinigen. Darf beliebig oft laufen: Was schon offen ist, ändert sich nicht mehr. */
    S.verbinde = function (raeume, mat, stahl, ohne) {
      let n = 0; const l = raeume.filter((z) => z && z.gruppe && z.vol).sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
        const A = l[i], B = l[j]; if (ueber(A.vol, B.vol, 'x') < .2 || ueber(A.vol, B.vol, 'z') < .2 || ueber(A.vol, B.vol, 'y') < .9) continue;
        kanten(A, schneide(A, B, true), mat); kanten(B, schneide(B, A, false), mat); if (!ohne || !ohne.has(A.seite + B.seite) && !ohne.has(B.seite + A.seite)) pfeiler(A, B, mat, stahl); innenecke(A, B); n++; S.zaehler.paare++;
      }
      return n;
    };
    /** Hausecke weggebrochen (3.13): Wände der Räume enden dort, der Eckpfeiler ist fort */
    S.oeffne = function (Z, vol, mat, ecke) {
      if (!Z || !Z.gruppe) return; for (const n of ['Eckpfeiler ' + ecke, 'Eckpfeiler ' + ecke.slice(2) + ecke.slice(0, 2)]) { const alt = Z.gruppe.getObjectByName(n); if (alt) Z.gruppe.remove(alt); }
      if (ueber(Z.vol, vol, 'x') < .05 || ueber(Z.vol, vol, 'z') < .05 || ueber(Z.vol, vol, 'y') < .3) return; kanten(Z, schneide(Z, { vol, seite: '--' }, true, true), mat);
    };
    /** Alle Wände eines Raums, die in Kopfhöhe im Weg stehen, als Kisten: Was man sieht, hält auch auf (3.13) */
    S.waende = function (Z) {
      const r = []; if (!Z || !Z.gruppe) return r; for (const e of lies(Z)) { if (art(e) !== 'wand' || e.b.y0 > 1 || e.b.y1 < 1.5) continue; r.push({ ...e.b }); } return r;
    };
    return S;
  };
  root.CITY_NAHT311 = fabrik;
})(typeof window === 'undefined' ? module.exports : window);
