/* ======================= Die Stadt baut wieder auf 3.13 =======================
   Bis 3.12 blieb jedes Haus kaputt, bis man das Spiel am naechsten Tag neu lud. Wer
   lange spielte, stand irgendwann in Truemmern.

   Jetzt rueckt nach ein paar ruhigen Minuten ein Bautrupp an:
     Scheiben, Kratzer     werden ersetzt, sobald man nicht hinsieht
     Loecher, Hausecken    Geruest mit Plane vor die offene Seite, dahinter wird repariert
     eingestuerztes Haus   Schutt weg, dann waechst der Rohbau im Geruest Geschoss fuer
                           Geschoss, zuletzt faellt die Plane und das Haus steht wieder

   Gebaut wird nur, wo niemand kaempft und der Held nicht im Weg steht. Trifft ein
   neuer Schlag die Baustelle, faellt das Geruest und die Uhr beginnt von vorn.
   Was ein Haus heil macht, steht in dynamik224.js (heile). Hier stehen Uhr und Baustelle.

   window.CITY_BAUHOF313(THREE, o) -> { bruch, takt, platz, stellen, uhr, plan }
   Pruefungen: tools/test-bauhof313.cjs */
(function (root) {
  'use strict';
  /* Ruhige Sekunden bis zum Baubeginn: nur Glas, Loecher, Einsturz */
  const WARTE = [0, 75, 130, 170], NAH = 26, FERN = 165;
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x;
  /** Zeitplan einer Baustelle. Reine Rechnung. */
  function plan(art, hoch) {
    const auf = art === 3 ? klemm(hoch * .85, 16, 42) : klemm(hoch * .75, 5, 11), raeumen = art === 3 ? 9 : 0, arbeit = art === 3 ? 10 : 34, ab = art === 3 ? 9 : 5;
    return { raeumen, auf, arbeit, ab, ganz: raeumen + auf + arbeit + ab };
  }
  /** Was geschieht zur Zeit t? { ph, u } mit u 0..1 */
  function phase(P, t) {
    for (const k of ['raeumen', 'auf', 'arbeit', 'ab']) { if (t < P[k]) return { ph: k, u: P[k] ? t / P[k] : 1 }; t -= P[k]; } return { ph: 'fertig', u: 1 };
  }
  /** Geruestfelder einer Seite: Kaesten { x, y, z, sx, sy, sz, roll } und Planen, beide von unten nach oben sortiert. t0..t1 quer, hoch in Metern. */
  function geruest(t0, t1, hoch) {
    const K = [], P = [], LAGE = 2.05, TIEF = .95, n = Math.max(1, Math.round((t1 - t0) / 2.35)), b = (t1 - t0) / n, lagen = Math.max(1, Math.ceil(hoch / LAGE));
    for (let l = 0; l < lagen; l++) {
      const y = l * LAGE;
      for (let j = 0; j <= n; j++) { const t = t0 + j * b; for (const d of [.10, TIEF]) K.push({ t, y: y + LAGE / 2, d, st: .055, sy: LAGE, sd: .055, a: 0 }); K.push({ t, y: y + LAGE - .04, d: (TIEF + .10) / 2, st: .045, sy: .045, sd: TIEF - .05, a: 0 }); }
      for (let j = 0; j < n; j++) {
        const m = t0 + (j + .5) * b; K.push({ t: m, y: y + LAGE - .03, d: .52, st: b - .06, sy: .05, sd: .74, a: 1 }); K.push({ t: m, y: y + 1.0, d: TIEF, st: b, sy: .045, sd: .045, a: 0 }); if ((j + l) % 2 === 0) K.push({ t: m, y: y + LAGE / 2, d: TIEF - .03, st: Math.hypot(b, LAGE) * .96, sy: .04, sd: .04, a: 0, roll: Math.atan2(LAGE, b) * (l % 2 ? 1 : -1) });
        P.push({ t: m, y: y + LAGE / 2, d: TIEF + .05, b: b + .02, h: LAGE + .02, nr: l * n + j });
      }
    }
    return { K, P, hoch: lagen * LAGE };
  }
  const fabrik = function (T, o) {
    const uhr = new Map(), stellen = [], S = o.stadt, KASTEN = new T.BoxGeometry(), FELD = new T.PlaneGeometry(1, 1), O = new T.Object3D(), zaehler = { gebaut: 0, still: 0, abgebrochen: 0 };
    let pause = 0, mat = null, warte = 0;
    function stoffe() {
      if (mat) return mat; const netz = (f, schrift) => {
        if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = 512; c.height = schrift ? 192 : 448; const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height);
        if (schrift) { g.fillStyle = '#f2b51e'; g.fillRect(0, 0, 512, 14); g.fillRect(0, 178, 512, 14); g.fillStyle = '#f5f2ea'; g.textAlign = 'center'; g.font = 'bold 62px Arial, sans-serif'; g.fillText('HOCHFIX BAU', 256, 92); g.font = '30px Arial, sans-serif'; g.fillText('Hier entsteht wieder ein Zuhause', 256, 142); }
        else { g.globalAlpha = .16; g.fillStyle = '#ffffff'; for (let x = 0; x < 512; x += 8) g.fillRect(x, 0, 2, 448); for (let y = 0; y < 448; y += 8) g.fillRect(0, y, 512, 2); g.globalAlpha = .30; g.fillStyle = '#0c2a22'; for (let k = 0; k < 7; k++) { const x = 40 + k * 70 + 14 * Math.sin(k * 5); const q = g.createLinearGradient(x - 26, 0, x + 26, 0); q.addColorStop(0, 'rgba(8,30,24,0)'); q.addColorStop(.5, 'rgba(8,30,24,.75)'); q.addColorStop(1, 'rgba(8,30,24,0)'); g.fillStyle = q; g.fillRect(x - 26, 0, 52, 448); } g.globalAlpha = .9; g.fillStyle = '#d9e4dc'; g.fillRect(0, 0, 512, 9); g.fillRect(0, 439, 512, 9); for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(28 + k * 57, 16, 5, 0, 7); g.arc(28 + k * 57, 432, 5, 0, 7); g.fill(); } }
        const t = new T.CanvasTexture(c); if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
      };
      const M = (k) => new T.MeshLambertMaterial(k); return mat = { stahl: M({ color: 0x9aa2a8 }), brett: M({ color: 0xb58a55 }), plane: M({ color: 0xffffff, map: netz('#93a89e'), side: T.DoubleSide }), tafel: M({ color: 0xffffff, map: netz('#1d3f57', true), side: T.DoubleSide }), beton: M({ color: 0xa9a59b }), warn: M({ color: 0xd8442e }), licht: new T.MeshBasicMaterial({ color: 0xffb52e }) };
    }
    const abstand = (h, p) => Math.hypot(Math.max(0, Math.abs(p.x - h.x) - h.w / 2), Math.max(0, Math.abs(p.z - h.z) - h.d / 2));
    function netz(liste, m, geo, schatten) { const x = new T.InstancedMesh(geo || KASTEN, m, Math.max(1, liste.length)); liste.forEach((M, j) => x.setMatrixAt(j, M)); x.receiveShadow = true; x.castShadow = !!schatten; x.matrixAutoUpdate = false; x.frustumCulled = false; x.count = 0; x.userData.ganz = liste.length; return x; }
    /** Steht an dieser Seite gleich ein anderes Haus? Dann passt kein Geruest dazwischen, und man sieht die Wand ohnehin nicht. */
    function zugebaut(h, s, t0, t1) {
      const c = h.koll, a = s[0], t = a === 'x' ? 'z' : 'x', n = s[1] === '1' ? 1 : -1, m = (t0 + t1) / 2; for (const b of o.haeuser()) { if (b === h || !b.koll) continue; const r = b.koll, w = c[s] + n * .6; if (w > r[a + '0'] && w < r[a + '1'] && m > r[t + '0'] - .5 && m < r[t + '1'] + .5) return true; } return false;
    }
    function baue(i, B) {
      const h = o.haeuser()[i], c = h.koll, M = stoffe(), g = new T.Group(); g.name = 'Baustelle313'; const st = [], br = [], pl = [], be = [], wa = [], li = [], tafel = [], kisten = [], ganz = B.art === 3, seiten = {};
      if (ganz) for (const s of ['x0', 'x1', 'z0', 'z1']) { const t = s[0] === 'x' ? 'z' : 'x'; seiten[s] = { t0: c[t + '0'], t1: c[t + '1'], y: Math.min(o.hoehe ? o.hoehe(h) : h.h, h.h + 6) }; } else Object.assign(seiten, B.seiten);
      const setze = (l, x, y, z, sx, sy, sz, ax, w) => { O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(0, 0, 0); if (w) O.rotation[ax] = w; O.updateMatrix(); l.push({ y, M: O.matrix.clone() }); };
      for (const s in seiten) {
        const a = s[0], t = a === 'x' ? 'z' : 'x', n = s[1] === '1' ? 1 : -1, q = seiten[s]; let t0 = Math.max(c[t + '0'] - (ganz ? .9 : .5), q.t0 - .8), t1 = Math.min(c[t + '1'] + (ganz ? .9 : .5), q.t1 + .8); if (!(t1 - t0 > 1) || zugebaut(h, s, t0, t1)) continue;
        const G = geruest(t0, t1, Math.min(q.y + (ganz ? .5 : 1), h.h + 1.5)), ort = (e) => a === 'x' ? [c[s] + n * (e.d + .22), e.y, e.t] : [e.t, e.y, c[s] + n * (e.d + .22)];
        for (const e of G.K) { const p = ort(e); a === 'x' ? setze(e.a ? br : st, ...p, e.sd, e.sy, e.st, 'x', e.roll ? -e.roll : 0) : setze(e.a ? br : st, ...p, e.st, e.sy, e.sd, 'z', e.roll || 0); }
        for (const e of G.P) { const p = ort(e); O.position.set(...p); O.scale.set(e.b, e.h, 1); O.rotation.set(0, a === 'x' ? n * Math.PI / 2 : n > 0 ? 0 : Math.PI, 0); O.updateMatrix(); pl.push({ y: e.y, M: O.matrix.clone() }); }
        const m = (t0 + t1) / 2, w = t1 - t0; if (w > 3.4 && G.hoch > 4) { const e = ort({ t: m, y: Math.min(G.hoch - 1.4, ganz ? 7.2 : 5.1), d: 1.06 }), b = Math.min(5.2, w - .6); O.position.set(...e); O.scale.set(b, b * .375, 1); O.rotation.set(0, a === 'x' ? n * Math.PI / 2 : n > 0 ? 0 : Math.PI, 0); O.updateMatrix(); tafel.push({ y: e[1], M: O.matrix.clone() }); }
        for (const f of [t0 + .5, t1 - .5]) { const e = ort({ t: f, y: 0, d: 1.55 }); for (const [y, l] of [[.82, wa], [.45, wa]]) a === 'x' ? setze(l, e[0], y, e[2], .05, .17, 1.15) : setze(l, e[0], y, e[2], 1.15, .17, .05); for (const k of [-.45, .45]) a === 'x' ? setze(st, e[0], .47, e[2] + k, .05, .94, .05) : setze(st, e[0] + k, .47, e[2], .05, .94, .05); setze(li, e[0], 1.02, e[2], .13, .15, .13); }
        const k = { [t + '0']: t0, [t + '1']: t1, y0: -1, h: .1, bau: null, baustelle313: true }; k[a + '0'] = Math.min(c[s] - n * .3, c[s] + n * 1.25); k[a + '1'] = Math.max(c[s] - n * .3, c[s] + n * 1.25); kisten.push({ k, hoch: G.hoch });
      }
      if (ganz) { /* Rohbau: Decken und Stuetzen wachsen mit */
        const H = seiten.x0.y, dh = 3.55; for (let y = .15; y < H - 1; y += dh) { setze(be, h.x, y, h.z, h.w - .7, .26, h.d - .7); for (const u of [-1, 0, 1]) for (const v of [-1, 1]) setze(be, h.x + u * (h.w / 2 - .7), y + dh / 2, h.z + v * (h.d / 2 - .7), .34, Math.min(dh, H - y), .34); }
        kisten.push({ k: { x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, y0: -1, h: .1, bau: null, baustelle313: true }, hoch: H });
      }
      const N = {}; for (const [k, l, m, geo] of [['st', st, M.stahl], ['br', br, M.brett], ['pl', pl, M.plane, FELD], ['ta', tafel, M.tafel, FELD], ['be', be, M.beton], ['wa', wa, M.warn], ['li', li, M.licht]]) { if (!l.length) continue; l.sort((x, y) => x.y - y.y); N[k] = netz(l.map((e) => e.M), m, geo, k === 'pl' && !(o.spar && o.spar())); N[k].userData.ys = l.map((e) => e.y); g.add(N[k]); }
      o.szene.add(g); const hoch = Math.max(2, ...kisten.map((k) => k.hoch)); return { g, N, kisten, hoch, seiten };
    }
    const bis = (m, y) => { const l = m.userData.ys; let n = l.length; while (n > 0 && l[n - 1] > y) n--; return n; };
    function zeige(B, y0, y1) { /* Geruest bis y1, Plane von y0 bis y1 */ for (const k in B.N) { const m = B.N[k]; m.count = k === 'wa' || k === 'li' ? m.userData.ganz : bis(m, k === 'pl' || k === 'ta' ? y0 : y1); m.visible = m.count > 0; } }
    function kollision(B, y) { for (const q of B.kisten) { const k = q.k; if (!q.an) { q.an = true; o.add(k); } k.h = Math.max(.1, Math.min(q.hoch, y)); } }
    function weg(Z) { if (!Z.B) return; o.szene.remove(Z.B.g); for (const k in Z.B.N) Z.B.N[k].dispose && Z.B.N[k].dispose(); for (const q of Z.B.kisten) if (q.an) o.raus(q.k); Z.B = null; }
    /** Ein neuer Schaden: Uhr auf null, laufende Baustelle bricht ab */
    function bruch(i) {
      const e = uhr.get(i) || { ruhe: 0 }; e.ruhe = 0; uhr.set(i, e); const j = stellen.findIndex((z) => z.i === i); if (j < 0) return; const Z = stellen[j]; if (Z.art === 3 && !Z.heil) return; stellen.splice(j, 1);
      if (Z.B) { const h = o.haeuser()[i]; for (const s in Z.B.seiten) { const a = s[0], n = s[1] === '1' ? 1 : -1, p = new T.Vector3(h.x, Math.min(5, Z.B.hoch * .5), h.z); p[a] = h.koll[s] + n; o.truemmer && o.truemmer(p, { x: a === 'x' ? n * 3 : 0, z: a === 'z' ? n * 3 : 0 }); } } weg(Z); while (Z.jobs && Z.jobs.length) Z.jobs.shift()(); zaehler.abgebrochen++;
    }
    const imHaus = (h, p, r) => abstand(h, p) < r && p.y < h.h + 3;
    function starte(i, e, B) {
      const h = o.haeuser()[i], Z = { i, h, art: B.art, t: 0, P: null, B: null, jobs: null, heil: false, hammer: 1 }; Z.B = baue(i, B); Z.P = plan(B.art, Z.B.hoch); zeige(Z.B, 0, 0); stellen.push(Z); if (B.art === 3) { Z.schutt = S.liste.get(i) && S.liste.get(i).gruppe; if (o.schuttFrei) o.schuttFrei(h.koll); } o.melde && o.melde(h, B.art); return Z;
    }
    function schritt(Z, dt) {
      const { h, B, P } = Z, q = phase(P, Z.t), nah = abstand(h, o.spieler()) < 70;
      /* Steht der Held im Weg, wartet der Bau */
      if (!Z.heil && (q.ph === 'raeumen' || q.ph === 'auf' && q.u < .05) && imHaus(h, o.spieler(), 3)) return true;
      Z.t += dt;
      if (q.ph === 'raeumen') { if (Z.schutt) { Z.schutt.scale.y = Math.max(.02, 1 - q.u); if ((Z.staub = (Z.staub || 0) - dt) <= 0 && nah) { Z.staub = .35; o.staub && o.staub(new T.Vector3(h.x + h.w * (Math.random() - .5), .6, h.z + h.d * (Math.random() - .5)), 2); } } zeige(B, 0, 0); return true; }
      if (Z.schutt) { Z.schutt.visible = false; Z.schutt = null; }
      if (q.ph === 'auf') { const y = .3 + (B.hoch + .3) * q.u; zeige(B, y - 1.6, y); if (q.u >= .02) kollision(B, y); laerm(Z, dt, nah); return true; }
      if (q.ph === 'arbeit') {
        zeige(B, 1e3, 1e3); kollision(B, 1e3); laerm(Z, dt, nah);
        /* Hinter der Plane: ein Arbeitsschritt je Bild, damit nichts ruckelt */
        if (!Z.jobs && q.u > .25 && !imHaus(h, o.spieler(), -.4)) { const l = S.heile(Z.i, true); if (l) Z.jobs = l; else Z.t -= dt; }
        if (Z.jobs && Z.jobs.length) { Z.jobs.shift()(); if (Z.t > P.raeumen + P.auf + P.arbeit - .3) Z.t = P.raeumen + P.auf + P.arbeit - .3; }
        else if (Z.jobs && !Z.heil) { Z.heil = true; if (B.N.be) B.N.be.visible = false, B.N.be.userData.ys = []; uhr.delete(Z.i); }
        if (!Z.heil && Z.t > P.raeumen + P.auf + P.arbeit - .2) Z.t = P.raeumen + P.auf + P.arbeit - .2;
        return true;
      }
      if (q.ph === 'ab') { const y = (B.hoch + .5) * (1 - q.u); zeige(B, Math.max(0, y - .6), y); kollision(B, y); for (const k of B.kisten) if (k.hoch > 0 && y < .4 && k.an) { o.raus(k.k); k.an = false; k.hoch = 0; } return true; }
      weg(Z); zaehler.gebaut++; o.fertig && o.fertig(h, Z.art); return false;
    }
    function laerm(Z, dt, nah) { if (!nah || (Z.hammer -= dt) > 0) return; Z.hammer = .5 + Math.random() * 1.6; const h = Z.h, p = new T.Vector3(h.x + (Math.random() < .5 ? -1 : 1) * h.w * .5, 1.5 + Math.random() * 5, h.z + (Math.random() - .5) * h.d); o.klang && o.klang(p); }
    /* Ueber der Obergrenze kaputter Haeuser: das aelteste weit weg sofort richten */
    function platz(h, q) { let best = -1, alt = 30; for (const [i, e] of uhr) { const b = o.haeuser()[i]; if (b === h || stellen.some((z) => z.i === i) || Math.hypot(b.x - q.x, b.z - q.z) < 55 || e.ruhe <= alt) continue; alt = e.ruhe; best = i; } if (best < 0) return false; if (S.heile(best)) { uhr.delete(best); zaehler.still++; return true; } return false; }
    function takt(dt) {
      for (let j = stellen.length - 1; j >= 0; j--) if (!schritt(stellen[j], dt)) stellen.splice(j, 1);
      pause += dt; if (pause < .5) return; const d = pause; pause = 0; warte -= d; const p = o.spieler(), viele = o.spar && o.spar() ? 1 : 2;
      for (const [i, e] of uhr) {
        if (stellen.some((z) => z.i === i)) continue; const h = o.haeuser()[i]; if (!h || !h.koll) { uhr.delete(i); continue; } if (o.kampf && o.kampf(h)) { e.ruhe = Math.min(e.ruhe, 60); continue; } e.ruhe += d; if (e.ruhe < WARTE[1] || warte > 0) continue;
        const B = S.brueche(i); if (!B.art) { uhr.delete(i); continue; } if (e.ruhe < WARTE[B.art]) continue; const w = abstand(h, p), sicht = o.sichtbar ? o.sichtbar(h) : true;
        /* Weit weg oder nur Glas und niemand sieht hin: gleich fertig */
        if ((w > FERN || B.art === 1 && (w > 60 || !sicht && w > 12 || e.ruhe > WARTE[1] * 4 && w > 8))) { if (!sicht || w > 60 || B.art === 1) { if (S.heile(i)) { uhr.delete(i); zaehler.still++; } warte = 1.5; continue; } }
        if (B.art === 1 || w < (B.art === 3 ? NAH : 9) || stellen.length >= viele || o.besetzt && o.besetzt(h)) continue;
        starte(i, e, B); warte = 4;
      }
    }
    /** Nach dem Laden: Was noch kaputt ist, bekommt seine bisherige Ruhezeit */
    function einlesen() { o.haeuser().forEach((h, i) => { if (!h.koll) return; const B = S.brueche(i); if (B.art) uhr.set(i, { ruhe: klemm((Date.now() - (B.zeit || Date.now())) / 1000, 0, WARTE[3]) }); }); return uhr.size; }
    return { bruch, takt, platz, einlesen, stellen, uhr, zaehler, starte, laeuft: () => stellen.length > 0 };
  };
  fabrik.plan = plan; fabrik.phase = phase; fabrik.geruest = geruest; fabrik.WARTE = WARTE; root.CITY_BAUHOF313 = fabrik;
  if (typeof module !== 'undefined' && module.exports) module.exports = fabrik;
})(typeof window !== 'undefined' ? window : globalThis);
