/* ======================= Drehbuch des Vorspanns =======================
   Alle Orte in Metern der Stadt, Zeiten in Sekunden. Der Schauplatz ist die
   Neonkreuzung auf der 7th Avenue (x -125, z 54), das Dach liegt 140 m nordwaerts.
   spuren: Stuecke aus den Mitschnitten T1 (Dach, Schwingen), T3 (Kampf allein),
   T4 (umzingelt, Einschlag), T6 (beide zusammen). stellt: gestellte Haltungen. */
(function () {
  'use strict';
  window.CITY_INTROBUCH = function (T, w) {
    const { V, klemm, weich } = w, H = window.CITY_INTROBUCH.haltung();
    /* ---- Gestellte Figuren ---- */
    const mischP = (a, b, u) => { const P = { b: 0, geh: 0, quer: 0 }; for (const k of ['h', 's', 'k', 'hl', 'hr', 'fl', 'fr']) P[k] = (a[k] || []).map((x, i) => x + (((b[k] || [])[i] === undefined ? x : b[k][i]) - x) * u); P.b = (a.b || 0) + ((b.b || 0) - (a.b || 0)) * u; P.kopf = P.k; return P; };
    /* L = [[t, Haltung, [x, y, z], Blick]] */
    function spiele(v, t, L, atem = 1) {
      let i = 0; while (i < L.length - 2 && t >= L[i + 1][0]) i++; const a = L[i], b = L[Math.min(i + 1, L.length - 1)], roh = b === a ? 0 : klemm((t - a[0]) / (b[0] - a[0]), 0, 1), u = b[4] === 'in' ? roh * roh : b[4] === 'gerade' ? roh : weich(roh), P = mischP(H[a[1]], H[b[1]], u), q = Math.sin(t * 1.9 + v.root.id) * atem * (1 - P.b);
      P.h[2] += q * .006; P.s[0] += q * .018; P.hl[2] += q * .008; P.hr[2] += q * .007; P.k[0] += Math.sin(t * 1.3) * .015; const o = a[2].map((x, j) => x + (b[2][j] - x) * u), y = a[3] + Math.atan2(Math.sin(b[3] - a[3]), Math.cos(b[3] - a[3])) * u; v.marionette(P, V(o[0], o[1], o[2]), y, 1);
    }
    /* Eine Bewegungsaufnahme auf der Stelle, Fuesse auf dem Boden */
    const tw = V(); function steh(v, x, z, blick, clip, t, y = 0) {
      const r = v.root, kn = v.knochen, d = v.clipDauer(clip) || 1; r.position.set(x, y, z); r.rotation.set(0, blick, 0); r.visible = true; if (!v.probe(clip, (t / d) % 1)) return spiele(v, t, [[0, 'stand', [x, y, z], blick], [1, 'stand', [x, y, z], blick]]);
      r.updateMatrixWorld(true); let h = 1e9; for (const s of ['left', 'right']) { const f = kn[s + 'foot'], q = kn[s + 'toebase']; if (f) h = Math.min(h, f.getWorldPosition(tw).y - .095); if (q) h = Math.min(h, q.getWorldPosition(tw).y - .03); } if (h < 1e8) { r.position.y += y - h; r.updateMatrixWorld(true); }
    }
    H.redet = H.redet || { h: [0, 0, .92, .02, -.12, 0], s: [.03, -.05, 0], k: [-.02, .1], hl: [.10, .30, .92], hr: [.38, -.24, 1.16], fl: [.10, .14, .1, 0], fr: [-.08, -.15, .1, .05], b: 0 }; H.zuckt = H.zuckt || { h: [0, 0, .92, 0, 0, 0], s: [-.02, 0, 0], k: [-.06, -.12], hl: [.26, .42, 1.06], hr: [.26, -.42, 1.06], fl: [.08, .14, .1, 0], fr: [-.06, -.15, .1, .05], b: 0 };
    H.wach = H.wach || { h: [0, 0, .84, .08, -.25, 0], s: [.14, -.1, 0], k: [-.05, .15], hl: [.40, .16, 1.24], hr: [.26, -.20, 1.20], fl: [.26, .16, .1, 0], fr: [-.26, -.18, .11, .3], b: 0 };
    const G3 = { g1: 'a1', g2: 'a5', g3: 'a3', g4: 'a4' }, G4 = { k1: 'a1', k2: 'a2', k3: 'a3', k4: 'a4', k5: 'a5', k6: 'a6', k7: 'a7', k8: 'a8' }, G6 = { m1: 'a1', m2: 'a3', m3: 'a4', m4: 'a5', m5: 'a6', m6: 'a2' }, vier = Object.keys(G3), acht = Object.keys(G4), sechs = Object.keys(G6);
    const T1 = (von, rate, x) => Object.assign({ nimm: 'T1', von, rate: rate || 1, fig: ['salto'] }, x), T3 = (von, rate, x) => Object.assign({ nimm: 'T3', von, rate: rate || 1, fig: ['salto', ...vier], als: G3 }, x), T4 = (von, rate, x) => Object.assign({ nimm: 'T4', von, rate: rate || 1, fig: ['salto', ...acht], als: G4 }, x), T6 = (von, rate, x) => Object.assign({ nimm: 'T6', von, rate: rate || 1, fig: ['salto', 'kobalt', ...sechs], als: G6 }, x);
    const S = [-125, 0, 54], KO = [-125, 0, 51.6], NAH = { az: .7, hoch: .6, kraft: .9, farbe: 0xffd9c0, fuell: 1.25 };
    const szenen = [
      /* Die Stadt bei Nacht */
      { ab: 0, stadt: [-60, 60, 30], platz: 0, kamera: { art: 'fest', von: [20, 128, 176], bis: [-34, 112, 122], auf: [-20, 34, -20], aufBis: [-60, 40, -30], fov: [46, 42], hand: .1, linear: true } },
      { ab: 3.6, spuren: [T1(0, .8)], platz: 0, kamera: { art: 'fest', von: [-112, 76, -40], bis: [-128.5, 58.6, -76], auf: [-141, 54, -88], aufBis: [-140.6, 55.0, -87.8], fov: [40, 34], hand: .2 } },
      { ab: 6.5, spuren: [T1(1.6, .8)], platz: 0, licht: { az: 2.3, hoch: .5, kraft: 1.0, farbe: 0xbfd4ff, fuell: 1.3 }, kamera: { art: 'folgt', richtung: 1.2, ab: [2.7, 1.1, .95], abBis: [2.2, .6, 1.0], auf: [.22, 0, 1.0], fov: [33, 30], bl: .8, fokus: 'salto', hand: .35 } },
      /* Sprung */
      { ab: 9.5, spuren: [T1(4.35, 1, { tempo: [[0, 1], [1.05, .62], [1.4, .8]] })], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'schaut', von: [-143.1, 56.5, -89.6], bis: [-141.9, 56.3, -88.9], breit: .1, auf: [.5, 0, .7], aufBis: [3, 0, .2], fov: [62, 66], hand: .5 } },
      { ab: 11.05, spuren: [T1(5.72, .92)], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'folgt', ab: [-4.6, 1.3, .9], abBis: [-3.4, -1.5, .3], auf: [2.2, 0, .9], fov: [66, 62], hand: .6, roll: [-.05, .08] } },
      { ab: 12.9, spuren: [T1(8.95, .95)], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'folgt', ab: [5.6, -2.0, -.4], abBis: [3.4, 1.9, .5], auf: [-1.2, 0, 1.0], fov: [56, 50], hand: .5, roll: [.06, -.05] } },
      { ab: 14.6, spuren: [T1(10.54, .95)], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'folgt', ab: [-4.4, -.6, 2.2], abBis: [-3.2, .8, 3.0], auf: [2.6, 0, -.6], aufBis: [3.4, 0, -1.8], fov: [68, 74], hand: .5 } },
      /* Unten warten vier */
      { ab: 16.35, spuren: [T3(.60, 1, { tempo: [[0, .9], [.28, .3], [.75, .51]] })], licht: NAH, kamera: { art: 'schaut', fig: 'salto', breit: .1, von: [-126.9, .42, 49.4], bis: [-126.4, .6, 47.9], auf: [0, 0, 1.15], aufBis: [0, 0, .85], fov: [60, 46], hand: .5 } },
      { ab: 18.3, spuren: [T3(1.62, .42, { fig: ['salto', 'g1', 'g2', 'g4'] })], licht: { az: .9, hoch: .55, kraft: 1.05, farbe: 0xffc9e6, fuell: 1.25 }, kamera: { art: 'folgt', richtung: 0, ab: [2.5, -.95, 1.42], abBis: [2.0, -.6, 1.5], auf: [0, .05, 1.42], fov: [34, 30], bl: .8, fokus: 'salto', hand: .3 } },
      { ab: 21.1, spuren: [T3(2.62, .68)], licht: NAH, kamera: { art: 'folgt', richtung: 0, ab: [-1.7, .75, 1.75], abBis: [-1.35, .6, 1.66], auf: [4, -.5, 1.1], fov: [46, 42], hand: .6 } },
      /* Kampf allein */
      { ab: 22.75, spuren: [T3(3.86, 1, { tempo: [[0, 1], [1.36, .22], [1.76, .9]] })], licht: NAH, kamera: { art: 'folgt', richtung: 0, ab: [-3.6, -2.5, 1.2], abBis: [-2.3, -3.0, 1.0], auf: [.3, 0, 1.0], fov: [44, 40], hand: .8 } },
      { ab: 24.9, spuren: [T3(6.9, 1, { tempo: [[0, 1], [.34, .3], [.58, 1.1]] })], licht: NAH, kamera: { art: 'folgt', richtung: 0, ab: [-3.4, -1.6, .55], abBis: [-2.9, -2.3, .75], auf: [.3, 0, 1.05], fov: [46, 44], hand: .9 } },
      { ab: 26.3, spuren: [T3(8.05, 1.08, { tempo: [[0, 1.08], [2.2, .28], [2.45, 1.05]] })], licht: NAH, kamera: { art: 'folgt', richtung: 0, ab: [2.6, -2.9, 1.5], abBis: [-1.2, -3.6, 1.1], auf: [0, 0, 1.0], fov: [46, 42], hand: .8 } },
      { ab: 28.95, spuren: [T3(10.86, .95, { tempo: [[0, .95], [.46, .4], [.7, .95]] })], licht: NAH, kamera: { art: 'folgt', richtung: 0, breit: .16, ab: [-2.4, 2.4, -.35], abBis: [-2.2, 1.6, -1.4], auf: [.3, 0, 1.2], aufBis: [.3, 0, 1.6], fov: [56, 60], hand: .7 } },
      /* Umzingelt */
      { ab: 30.3, spuren: [T4(.2, .95)], licht: NAH, kamera: { art: 'dreht', um: S, umBis: S, w: [3.6, 4.7], r: [7.6, 6.2], h: [4.6, 3.1], auf: [0, .5, 0], aufBis: [0, 1.0, 0], fov: [46, 42], hand: .4 } },
      { ab: 33.6, spuren: [T4(3.75, .8)], licht: { az: .6, hoch: .7, kraft: 1.0, farbe: 0xffe0c8, fuell: 1.25 }, kamera: { art: 'fest', von: [-127.3, 1.25, 51.7], bis: [-126.8, 1.1, 52.1], auf: [-125, 1.3, 54], aufBis: [-125, 1.62, 54], fov: [40, 32], bl: .7, fokus: 'salto', hand: .5 } },
      /* KOBALT kommt */
      { ab: 35.0, stadt: S, spuren: [T4(4.7, .3, { fig: ['k2', 'k4', 'k5', 'k6'] })], brennt: (t) => 7 - 5 * t, stellt: { kobalt: (v, t, A) => { spiele(v, t, [[0, 'faustRunter', [-126.0, 44, 44], .1], [.72, 'faustRunter', [-125, 1.6, 51.4], .1, 'gerade'], [.8, 'faustRunter', [-125, .6, 51.6], .1, 'gerade']]); const h = v.knochen.hips.getWorldPosition(V()); A.I.strahl(h.clone().add(V(-.25, 10.5, -1.75)), h, .34); A.I.strahl(h.clone().add(V(-.14, 6, -1)), h, .16); } }, kamera: { art: 'fest', von: [-127.0, .5, 55.2], bis: [-126.8, .45, 55.0], auf: [-126.0, 45, 44], aufBis: [-125, 2.4, 51.4], fov: [34, 66], hand: .6, linear: true } },
      { ab: 35.72, spuren: [T4(4.98, 1, { fig: acht, tempo: [[0, .9], [.10, .16], [.75, .5], [1.2, .9]] })], brennt: (t) => .5 * klemm(1 - t / .5, 0, 1), licht: { az: 1.0, hoch: .6, kraft: 1.25, farbe: 0xffd0a0, fuell: 1.2 }, stellt: { kobalt: (v, t) => spiele(v, t, [[0, 'landet', [...KO], .1], [1.9, 'landet', [...KO], .1], [2.6, 'stand', [...KO], .1]]), salto: (v, t) => spiele(v, t, [[0, 'schuetzt', [-125, 0, 54.0], PI_], [.35, 'schuetzt', [-125, 0, 54.5], PI_], [1.8, 'schuetzt', [-125, 0, 54.6], PI_], [2.5, 'stand', [-125, 0, 54.6], PI_]]) }, kamera: { art: 'fest', von: [-130.4, .55, 47.9], bis: [-128.9, .75, 48.9], auf: [-125, 1.3, 53], aufBis: [-125, 1.05, 52.4], fov: [56, 46], hand: .8 } },
      { ab: 38.1, spuren: [T4(6.0, .35, { fig: ['k3', 'k4', 'k6'] })], licht: { az: .8, hoch: .55, kraft: 1.05, farbe: 0xffdcc0, fuell: 1.3 }, stellt: { kobalt: (v, t) => spiele(v, t, [[0, 'landet', [...KO], .1], [.35, 'stand', [...KO], .1], [.9, 'gerade', [...KO], .22], [9, 'gerade', [...KO], .22]]), salto: (v, t) => spiele(v, t, [[0, 'stand', [-125.2, 0, 54.4], PI_ - .1], [9, 'stand', [-125.2, 0, 54.4], PI_ - .1]]) }, kamera: { art: 'fest', von: [-123.9, 1.42, 54.1], bis: [-124.2, 1.52, 53.8], auf: [-125, 1.0, 51.6], aufBis: [-124.98, 1.56, 51.6], fov: [38, 31], bl: .8, fokus: 'kobalt', hand: .3 } },
      { ab: 40.9, spuren: [T4(6.6, .4, { fig: ['k1', 'k8'] })], licht: { az: -.9, hoch: .55, kraft: 1.05, farbe: 0xffc9e6, fuell: 1.3 }, stellt: { kobalt: (v, t) => spiele(v, t + 5, [[0, 'gerade', [...KO], .15], [20, 'gerade', [...KO], .15]]), salto: (v, t) => spiele(v, t, [[0, 'stand', [-125.1, 0, 53.8], PI_ - .25], [.45, 'zuckt', [-125.1, 0, 53.8], PI_ - .22], [1.3, 'redet', [-125.1, 0, 53.8], PI_ - .3], [2.2, 'gerade', [-125.1, 0, 53.8], PI_ - .3]]) }, kamera: { art: 'fest', von: [-126.1, 1.52, 51.4], bis: [-125.95, 1.55, 51.6], auf: [-125.05, 1.45, 53.7], fov: [36, 32], bl: .8, fokus: 'salto', hand: .3 } },
      /* Ruecken an Ruecken */
      { ab: 43.0, spuren: [T4(.35, .95, { fig: ['k1', 'k3', 'k5', 'k6', 'k8'] })], licht: NAH, stellt: { kobalt: (v, t) => spiele(v, t, [[0, 'gerade', [-125, 0, 53.15], PI_], [.5, 'stand', [-125, 0, 53.45], PI_ + .1], [2.3, 'beideHaende', [-125, 0, 53.45], PI_ - .15], [9, 'beideHaende', [-125, 0, 53.45], PI_ + .3]]), salto: (v, t) => spiele(v, t, [[0, 'stand', [-125, 0, 54.1], -.2], [1.6, 'wach', [-125, 0, 54.1], .25], [3.6, 'wach', [-125, 0, 54.1], -.2]]) }, kamera: { art: 'dreht', um: [-125, 0, 53.8], umBis: [-125, 0, 53.8], w: [1.0, 2.7], r: [3.5, 2.7], h: [1.45, 1.1], auf: [0, 1.15, 0], aufBis: [0, 1.25, 0], fov: [42, 36], bl: .35, hand: .4 } },
      /* Zusammen */
      { ab: 46.6, spuren: [T6(.12, 1, { tempo: [[0, 1], [.55, .45], [.85, 1]] })], brennt: .7, licht: NAH, kamera: { art: 'folgt', spur: 0, fig: 'kobalt', richtung: 0, breit: .2, ab: [-3.6, -2.0, .4], abBis: [-2.8, -2.8, .7], auf: [.2, 0, 1.0], fov: [48, 44], hand: .8 } },
      { ab: 47.9, spuren: [T6(2.62, 1, { tempo: [[0, 1], [.30, .3], [.62, 1.05]] })], brennt: .7, licht: NAH, kamera: { art: 'folgt', fig: 'salto', richtung: 0, ab: [-3.6, 1.8, .8], abBis: [-3.0, 3.0, 1.2], auf: [.2, 0, 1.15], fov: [46, 46], hand: .8 } },
      { ab: 49.75, spuren: [T6(4.45, 1.05)], brennt: .7, licht: NAH, kamera: { art: 'folgt', fig: 'kobalt', ab: [-3.4, -1.2, 1.9], abBis: [-2.6, .9, 1.7], richtung: Math.PI * .5, auf: [2.6, 0, .2], fov: [54, 50], hand: .7 } },
      { ab: 51.2, spuren: [T6(6.12, 1, { tempo: [[0, 1], [1.45, .22], [1.9, .8]] })], brennt: .7, licht: NAH, kamera: { art: 'folgt', fig: 'salto', richtung: 0, ab: [-2.4, -3.3, .9], abBis: [-1.0, -3.7, .8], auf: [.3, 0, 1.35], fov: [48, 44], hand: .8 } },
      /* Ruhe */
      { ab: 53.6, spuren: [T6(8.95, 0, { fig: ['m5', 'm6'], stumm: true })], licht: { az: .8, hoch: .5, kraft: 1.0, farbe: 0xffd8c4, fuell: 1.3 }, stellt: { salto: (v, t) => spiele(v, t, [[0, 'wach', [-125, 0, 54.2], .2], [.9, 'gerade', [-125, 0, 54.2], .35], [1.9, 'gerade', [-125, 0, 54.2], .4], [2.4, 'zuckt', [-125, 0, 54.2], .3], [3.3, 'redet', [-125, 0, 54.2], .5], [4.4, 'gerade', [-125, 0, 54.2], .25]]), kobalt: (v, t) => spiele(v, t, [[0, 'gerade', [-123.9, 0, 54.0], -.45], [9, 'gerade', [-123.9, 0, 54.0], -.55]]) }, kamera: { art: 'dreht', um: [-124.5, 0, 54.1], umBis: [-124.5, 0, 54.1], w: [-.5, .15], r: [3.4, 2.7], h: [1.25, 1.5], auf: [0, 1.32, 0], aufBis: [0, 1.4, 0], fov: [40, 36], bl: .5, fokus: 'salto', hand: .3 } },
      /* Hinauf, es wird Morgen, Titel */
      { ab: 58.2, stadt: [-125, 30, 40], platz: S, spuren: [], stellt: { salto: (v, t) => spiele(v, t, [[0, 'gerade', [-125, 0, 54.2], 0], [9, 'gerade', [-125, 0, 54.2], 0]]), kobalt: (v, t) => spiele(v, t, [[0, 'gerade', [-123.9, 0, 54.0], 0], [1.2, 'duckt', [-123.9, 0, 54.0], 0], [1.7, 'springt', [-123.9, 9, 54.6], 0, 'in'], [2.6, 'springt', [-122, 60, 62], 0, 'gerade'], [9, 'springt', [-118, 240, 90], 0]]) }, brennt: (t) => t > 1.2 ? 1.8 : 0, kamera: { art: 'fest', von: [-125.2, 2.4, 49.2], bis: [-125, 96, -46], auf: [-124.6, 1.6, 54], aufBis: [-112, 66, 120], fov: [44, 56], hand: .15 } },
      { ab: 64.4, spuren: [], stadt: [-125, 0, 54], platz: S, stellt: { salto: (v, t) => spiele(v, t, [[0, 'gerade', [-125, 0, 54.2], 0], [9, 'gerade', [-125, 0, 54.2], 0]]) }, kamera: { art: 'fest', von: [-125, 96, -46], bis: [-125, 2.9, 48.6], auf: [-112, 66, 120], aufBis: [-125, 1.5, 54.2], fov: [56, 58], hand: .1 } },
    ];
    for (let i = 0; i < szenen.length; i++) szenen[i].bis = i + 1 < szenen.length ? szenen[i + 1].ab : 66.2;
    const SA = '#7fe0ff', KB = '#ffb35a', GA = '#ff9a7a';
    return {
      dauer: 66.2, uhr: .925, platz: S, radius: 34, szenen, logoAb: 60.2,
      uhrTakt: (t) => { const u = weich((t - 58.6) / 4.6); return (.925 + .335 * u) % 1; },
      blende: (t) => 1 - weich(t / 1.4),
      ganoven: { a1: 'schlaeger', a2: 'brecher', a3: 'duellant', a4: 'flink', a5: 'stuermer', a6: 'waechter', a7: 'schlaeger', a8: 'stuermer' },
      text: [[1.3, 3.4, 'SALTO', SA, 'Acht Millionen Leute. Und irgendwer macht immer Ärger.'], [8.2, 1.2, 'SALTO', SA, 'Da ist es schon.'], [11.6, 1.8, 'SALTO', SA, 'Ich liebe meinen Arbeitsweg!'], [18.45, 2.5, 'SALTO', SA, 'Guten Abend! Gibt es dafür einen Kassenzettel?'], [21.15, 1.6, 'GANOVE', GA, 'Der schon wieder! Schnappt ihn euch!'],
        [30.8, 2.5, 'SALTO', SA, 'Okay. Das sind doch ein paar mehr als gedacht.'], [38.5, 2.2, 'KOBALT', KB, 'Du hättest auch einfach anrufen können.'], [41.0, 1.8, 'SALTO', SA, 'Und dir den Auftritt verderben?'], [43.3, 1.3, 'SALTO', SA, 'Du links, ich rechts?'], [44.8, 1.5, 'KOBALT', KB, 'Ich nehme beide Seiten.'], [53.8, 1.7, 'KOBALT', KB, 'Gern geschehen. Wieder einmal.'], [55.6, 2.6, 'SALTO', SA, 'Eine Stadt, zwei Verrückte. Das kann ja was werden.']],
      musik: (t) => t < 21 ? 'film' : t < 34.2 ? 'kampf' : t < 53.6 ? 'boss' : 'film',
      ereignis: [
        [.05, (I, A, o, X) => { X.noise(5.5, .05, 0, { tp: 420 }); X.tone(55, 5.5, 'sine', .07, 1.01); }],
        [7.0, (I, A, o, X) => { for (let i = 0; i < 6; i++) { X.tone(i % 2 ? 740 : 988, .19, 'square', .022, 1, { bei: i * .22 }); X.tone(i % 2 ? 740 : 988, .19, 'square', .010, 1, { bei: i * .22 + .16 }); } }],
        [10.35, (I, A, o, X) => { X.noise(1.6, .12, 500); X.tone(160, 1.1, 'sine', .06, .35); }], [11.3, (I, A, o, X) => { if (X.thwip) X.thwip(); else X.web && X.web(); X.noise(1.4, .10, 700); }], [12.95, (I, A, o, X) => { if (X.thwip) X.thwip(); X.noise(1.2, .10, 760); }], [14.65, (I, A, o, X) => X.noise(1.3, .13, 560)],
        [34.1, (I, A, o, X) => { X.noise(1.7, .10, 0, { tp: 900 }); X.tone(90, 1.6, 'sawtooth', .05, 3.4); }], [35.02, (I, A, o, X) => { X.noise(.8, .30, 0, { tp: 2400 }); X.tone(300, .7, 'sawtooth', .07, .3); }],
        [35.72, (I, A, o, X) => {
          const q = V(-125, 0, 51.6); o.wirkung.bruch(q.clone(), 1.6, true); o.wirkung.bruch(V(-125.8, 0, 52.4), .8, false); o.wirkung.ruck(.75); o.wirkung.ring(q, 13, 0xffc070); o.wirkung.ring(q, 7, 0xffffff); o.wirkung.treff(V(-125, .5, 51.6), 2.4, 0xffc890); if (o.film()) o.film().blitz('weiss kurz');
          for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; o.wirkung.wolke(V(q.x, .2, q.z), 'staub', .7, V(Math.cos(a) * 12, .4, Math.sin(a) * 11)); } o.wirkung.splitter(V(q.x, .2, q.z), 'stein', 26, 7, null, 0); X.tone(44, 1.1, 'sine', .42, .5); X.noise(.7, .36, 0, { tp: 700 }); X.noise(.14, .26, 2400); if (X.ton) X.ton('krach', { v: .8 }); o.musik('epos'); }],
        [59.45, (I, A, o, X) => { X.noise(1.4, .22, 0, { tp: 1900 }); o.wirkung.staub(V(-123.9, 0, 54), 1.6); }], [60.2, (I, A, o) => o.musik('titel')], [64.5, (I, A, o, X) => X.noise(1.5, .12, 600)]]
    };
  };
  const PI_ = Math.PI; let HAL = null; window.CITY_INTROBUCH.haltung = () => HAL; window.CITY_INTROBUCH.setzeHaltung = (h) => { HAL = h; };
  /* Hier steht der Spieler danach */
  window.CITY_INTROBUCH.ENDE = { x: -125, y: null, z: 54.2, blick: 0, zeit: .262 };
})();
