/* ======================= Finisher mit Greifen =======================
   Fuenf Abschluesse, in denen beide Figuren zusammen spielen: Der Held packt
   den Gegner, und eine eigene Kamera schaut zu.

     karussell  an den Beinen packen, herumwirbeln, wegschleudern
     wurf       eindrehen und ueber die Schulter auf den Boden
     salto      an der Brust hochlaufen, Kinntritt, Rueckwaertssalto
     wand       vor die naechste Hauswand rammen und dort festnetzen
     haube      mit dem Kopf auf die Motorhaube eines geparkten Autos

   Jede Haltung ist eine Liste von Zielpunkten in Metern, von der Figur aus
   gesehen: [vor, links, hoch]. Dazwischen wird gerechnet. Die Punkte setzt
   marionette() in game.js mit den Gelenken um, Boden und Waende stimmen
   deshalb immer. Aus mit ?finisher=alt.                                   */
(function () {
'use strict';
const PI = Math.PI;
const STAND = { o: [0, 0, 0], d: 0, h: [0, 0, .87, .05, 0, 0], s: [.12, 0, 0], k: [0, 0], hl: [.36, .17, 1.28], hr: [.27, -.18, 1.24], fl: [.24, .14, .1, 0], fr: [-.26, -.16, .11, .25], b: 0, an: 0 };
const WANK = { o: [0, 0, 0], d: 0, h: [-.04, 0, .85, -.06, 0, 0], s: [.18, 0, 0], k: [.15, 0], hl: [.22, .30, 1.05], hr: [.20, -.30, 1.02], fl: [.18, .17, .1, 0], fr: [-.20, -.18, .11, .2], b: 0, an: 0 };

window.CITY_FINISHER = function (T, o) {
  const p = o.player, G = o.enemies, klemm = (v, a, b) => Math.max(a, Math.min(b, v)), V = (x, y, z) => new T.Vector3(x, y, z);
  const S = { an: null, zahl: 0, zuletzt: '' };
  const kreis = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  /* ---- Drehbuecher ---- H: Held, E: Gegner, [Zeit, Aenderungen, Anlauf] */
  const BUCH = {
    salto() { return { dauer: 1.62, abstand: 1.15,
      H: [[0, { o: [-1.15, 0, 0] }], [.15, { o: [-.66, 0, 0], h: [.02, 0, 1.0, .10, 0, 0], fr: [.44, -.08, .74, -.35], fl: [-.24, .10, .16, .8], hl: [.52, .20, 1.46], hr: [.52, -.20, 1.46] }],
        [.33, { o: [-.74, 0, 0], h: [-.10, 0, 1.33, -.50, 0, 0], s: [.30, 0, 0], fl: [.52, .07, 1.20, -1.15], fr: [.40, -.10, .80, -.5], hl: [.30, .34, 1.70], hr: [.30, -.34, 1.70] }],
        [.46, { o: [-.86, 0, 0], h: [-.20, 0, 1.66, -1.25, 0, 0], s: [-.05, 0, 0], k: [-.2, 0], fr: [.62, -.04, 1.66, -1.5], fl: [.30, .10, 1.05, -.6], hl: [-.55, .42, 1.75], hr: [-.55, -.42, 1.75] }, 'in'],
        [.60, { o: [-1.12, 0, 0], h: [-.10, 0, 2.02, -2.75, 0, 0], s: [.55, 0, 0], k: [.3, 0], fl: [.40, .10, .66, .3], fr: [.42, -.10, .62, .3], hl: [.40, .20, .84], hr: [.40, -.20, .84], b: 1 }],
        [.78, { o: [-1.55, 0, 0], h: [0, 0, 1.72, -4.7, 0, 0], s: [.45, 0, 0], fl: [.36, .11, .55, .3], fr: [.34, -.11, .52, .3] }],
        [.95, { o: [-1.86, 0, 0], h: [0, 0, .58, -2 * PI + .28, 0, 0], s: [.55, 0, 0], k: [-.45, 0], fl: [.26, .24, .1, 0], fr: [-.34, -.26, .13, .5], hl: [-.30, .52, .92], hr: [.34, -.22, .12], b: 0 }],
        [1.22, { h: [0, 0, .56, -2 * PI + .30, 0, 0] }], [1.62, { h: [0, 0, .87, -2 * PI + .05, 0, 0], s: STAND.s, k: [0, 0], hl: STAND.hl, hr: STAND.hr, fl: STAND.fl, fr: STAND.fr }]],
      E: [[0, {}], [.15, { h: [-.02, 0, .82, .06, 0, 0], hl: [.30, .30, 1.15], hr: [.30, -.30, 1.15] }], [.33, { h: [-.10, 0, .84, -.24, 0, 0], k: [-.25, 0], hl: [.34, .36, 1.20], hr: [.34, -.36, 1.20] }], [.46, { h: [-.16, 0, .90, -.42, 0, 0], s: [-.35, 0, 0], k: [-.9, 0], hl: [.45, .52, 1.55], hr: [.45, -.52, 1.55] }, 'in']],
      treff: [[.17, 'tipp'], [.34, 'tipp'], [.46, 'ko', { zurueck: 5.2, hoch: 4.4, hoehe: 1.55, art: 'kopf' }], [.95, 'lande']],
      kamera: [[0, .50, [-.7, 3.1, 1.0], [-.8, 2.6, 1.0], [-.5, 0, 1.05], [-.6, 0, 1.35], 46], [.50, 9, [-1.5, 3.5, .75], [-2.6, 3.0, .8], [-1.0, 0, 1.5], [-1.6, 0, .85], 50]] }; },

    wurf() { return { dauer: 1.72, abstand: 1.0,
      H: [[0, { o: [-1.0, 0, 0] }], [.16, { o: [-.66, .05, 0], h: [.05, 0, .84, .16, 0, 0], hl: [.50, .14, 1.36], hr: [.48, -.24, 1.24], fl: [.28, .16, .1, 0] }],
        [.40, { o: [-.40, .06, 0], d: -PI, h: [0, 0, .60, .42, 0, 0], s: [.30, 0, 0], hl: [.02, .02, 1.30], hr: [.10, -.24, 1.26], fl: [.12, .26, .1, 0], fr: [-.04, -.28, .1, 0] }],
        [.60, { h: [-.10, 0, .78, .72, 0, 0], s: [.55, .1, 0], hl: [.42, -.02, 1.16], hr: [.44, -.22, 1.12] }], [.78, { h: [-.16, 0, .64, .90, 0, 0], s: [.80, .15, 0], k: [-.3, 0], hl: [.62, .02, .52], hr: [.60, -.20, .48], fl: [.20, .28, .1, 0], fr: [-.26, -.30, .12, .4] }, 'in'],
        [1.18, { h: [-.10, 0, .62, .72, 0, 0], s: [.55, 0, 0], hl: [.50, .16, .62], hr: [.36, -.30, .70] }], [1.72, { h: STAND.h, s: STAND.s, k: [0, 0], hl: STAND.hl, hr: STAND.hr, fl: STAND.fl, fr: STAND.fr }]],
      E: [[0, {}], [.16, { h: [.03, 0, .84, .12, 0, 0], hl: [.32, .26, 1.18], hr: [.38, -.16, 1.24] }], [.40, { an: 1, d: PI, o: [0, 0, 0], h: [-.34, -.06, .94, .30, 0, 0], s: [.3, 0, 0], hl: [.30, .24, 1.42], hr: [.40, -.12, 1.40], fl: [.02, .13, .12, .5], fr: [-.10, -.13, .14, .7] }],
        [.52, { h: [-.16, -.08, 1.22, 1.30, 0, 0], s: [.35, 0, 0], hl: [.25, .30, 1.65], hr: [.35, -.20, 1.70], fl: [-.18, .14, .16, .8], fr: [-.10, -.14, .22, .8], b: 1 }],
        [.65, { h: [.28, -.08, 1.40, 2.85, 0, 0], s: [.10, 0, 0], fl: [.16, .16, .22, .6], fr: [.30, -.14, .34, .6], hl: [.20, .40, 1.62], hr: [.30, -.30, 1.66] }], [.78, { h: [.84, -.06, .20, 4.50, 0, 0], s: [-.10, 0, 0], k: [-.3, 0], fl: [.18, .24, .20, .4], fr: [.34, -.20, .36, .4], hl: [.10, .58, 1.36], hr: [.12, -.56, 1.42] }, 'in']],
      treff: [[.17, 'griff'], [.44, 'wusch'], [.78, 'ko', { zurueck: 1.6, hoch: 2.6, hoehe: .25, art: 'boden', krater: true }]],
      kamera: [[0, .42, [-.2, 3.0, 1.35], [-.5, 2.7, 1.15], [-.5, 0, 1.1], [-.5, 0, 1.0], 46], [.42, 9, [-.9, 2.9, .62], [-1.5, 2.7, .55], [-.7, 0, .95], [-1.1, 0, .45], 50]] }; },

    karussell(X) { const W = X.dreh; return { dauer: 2.25, abstand: 1.0,
      H: [[0, { o: [-1.0, 0, 0] }], [.18, { o: [-.84, 0, 0], h: [.10, 0, .60, .62, 0, 0], s: [.35, 0, 0], k: [-.35, 0], hl: [.62, .15, .46], hr: [.62, -.15, .46], fl: [.30, .20, .1, 0], fr: [-.30, -.20, .13, .4] }],
        [.44, { h: [-.14, 0, .82, -.20, 0, 0], s: [.10, 0, 0], k: [0, 0], hl: [.60, .11, .92], hr: [.60, -.11, .92], fl: [.24, .24, .1, 0], fr: [-.16, -.26, .11, .1] }], [.62, { d: W * .10 }, 'in'], [1.56, { d: W, h: [-.20, 0, .80, -.26, 0, 0], hl: [.62, .10, 1.04], hr: [.62, -.10, 1.04] }, 'zug'],
        [1.70, { h: [.12, 0, .84, .30, 0, 0], s: [.25, 0, 0], hl: [.74, .26, 1.44], hr: [.74, -.26, 1.44], fl: [.36, .17, .1, 0], fr: [-.34, -.18, .14, .6] }, 'aus'], [1.95, {}], [2.25, { h: STAND.h, s: STAND.s, hl: STAND.hl, hr: STAND.hr, fl: STAND.fl, fr: STAND.fr }]],
      E: [[0, {}], [.18, { h: [-.05, 0, .82, -.12, 0, 0], hl: [.30, .40, 1.25], hr: [.30, -.40, 1.25] }], [.34, { an: 1, o: [.62, 0, 0], h: [-.56, 0, .46, -.95, 0, 0], s: [.1, 0, 0], k: [.2, 0], hl: [.10, .62, 1.30], hr: [.10, -.62, 1.30], fl: [.02, .13, .12, 0], fr: [.02, -.13, .12, 0], b: 1 }],
        [.48, { h: [-.82, 0, .66, -1.46, 0, 0], hl: [-.12, .50, 1.75], hr: [-.12, -.50, 1.75] }], [.95, { h: [-.84, 0, 1.00, -1.50, 0, 0], s: [-.12, 0, 0], k: [-.3, 0], hl: [-.10, .34, 1.98], hr: [-.05, -.40, 1.95] }], [1.56, { h: [-.85, 0, 1.16, -1.62, 0, 0], hl: [-.16, .28, 2.0], hr: [-.12, -.30, 2.0] }]],
      treff: [[.19, 'griff'], [.62, 'wusch'], [.95, 'wusch'], [1.22, 'wusch'], [1.45, 'wusch'], [1.56, 'wurf']], wirbel: [.55, 1.56],
      kamera: [[0, .46, [-.4, 3.0, 1.1], [-.6, 3.1, 1.2], [-.4, 0, .8], [-.4, 0, .8], 46], [.46, 1.50, [-1.6, 3.7, 2.5], [-.6, 4.1, 1.7], [-.84, 0, .85], [-.84, 0, .95], 54], [1.50, 9, [-2.7, 1.3, 1.55], [-3.1, 1.2, 1.7], [4, 0, .9], [5, 0, .8], 56, 'held']] }; },

    wand(X) { const D = X.weit, q = X.quer, t1 = .24 + klemm(D * .13, .14, .5), n = Math.max(2, Math.round(D / .75)), H = [[0, { o: [-1.0, 0, 0] }], [.16, { o: [-.72, 0, 0], h: [.06, 0, .84, .20, 0, 0], hl: [.50, .14, 1.38], hr: [.50, -.14, 1.38] }]];
      for (let i = 1; i <= n; i++) { const u = i / n, l = i & 1; H.push([.16 + (t1 - .16) * u, { o: [-.72 + (D - .30 - .60 + .72) * u, q * u, 0], h: [.08, 0, .80, .42 - .22 * u * u, 0, 0], fl: l ? [.42, .13, .14, 0] : [-.44, .13, .22, .9], fr: l ? [-.44, -.13, .22, .9] : [.42, -.13, .14, 0] }, 'gerade']); }
      H.push([t1 + .16, { h: [.02, 0, .84, .14, 0, 0], hl: [.50, .06, 1.40], hr: [-.20, -.36, 1.40], s: [.1, -.45, 0], fl: [.28, .15, .1, 0], fr: [-.32, -.18, .13, .3] }], [t1 + .27, { h: [.10, 0, .84, .20, 0, 0], s: [.15, .45, 0], hr: [.62, .02, 1.50], hl: [.22, .26, 1.30] }, 'in'], [t1 + .40, {}],
        [t1 + .62, { o: [D - 1.95, q, 0], h: [-.06, 0, .72, .05, 0, 0], s: [.1, 0, 0], hl: [.56, .15, 1.36], hr: [.56, -.15, 1.36], fl: [.30, .22, .1, 0], fr: [-.34, -.22, .12, .3] }], [t1 + .95, {}], [t1 + 1.25, { h: STAND.h, s: STAND.s, hl: STAND.hl, hr: STAND.hr, fl: STAND.fl, fr: STAND.fr }]);
      return { dauer: t1 + 1.25, abstand: 1.0, H,
        E: [[0, {}], [.16, { h: [-.06, 0, .86, -.10, 0, 0], hl: [.34, .30, 1.30], hr: [.34, -.30, 1.30] }], [t1 - .01, { o: [D - .34, q, 0], h: [-.10, 0, .86, -.24, 0, 0], k: [.35, 0], hl: [.42, .42, 1.25], hr: [.42, -.42, 1.25], fl: [.40, .15, .11, -.2], fr: [.24, -.15, .11, -.1] }, 'gerade'], [t1 + .05, { h: [-.04, 0, .84, -.02, 0, 0], s: [-.12, 0, 0], k: [-.75, 0], hl: [.05, .58, 1.35], hr: [.05, -.58, 1.35] }, 'aus'], [t1 + .18, { k: [.30, 0], s: [.15, 0, 0], h: [.02, 0, .78, .06, 0, 0] }], [t1 + .27, {}], [t1 + .32, { k: [-.35, .95], s: [-.12, .4, 0], h: [-.03, 0, .78, -.03, 0, 0] }, 'aus'], [t1 + .62, { h: [.02, 0, .68, .10, 0, 0], k: [.4, .2], s: [.25, 0, 0], hl: [.18, .30, .90], hr: [.18, -.30, .90] }], [t1 + .72, {}]],
        treff: [[.17, 'griff'], [t1, 'wand'], [t1 + .27, 'faust'], [t1 + .64, 'netz']],
        kamera: [[0, t1 - .08, [-2.4, 2.1, 1.45], [D - 3.0, 2.2, 1.35], [.6, 0, 1.15], [D - .4, q, 1.15], 54], [t1 - .08, 9, [D - 1.5, q + 2.5, 1.45], [D - 2.0, q + 2.7, 1.25], [D - .55, q, 1.22], [D - .8, q, 1.05], 46]] }; },

    haube(X) { const D = X.weit, q = X.quer, t1 = .28 + klemm(D * .13, .12, .5), an = [D, q, 0];
      return { dauer: t1 + 1.35, abstand: .95, seite: -1,
        H: [[0, { o: [-.95, 0, 0] }], [.18, { o: [-.50, .36, 0], d: -.7, h: [.05, 0, .85, .15, 0, 0], hl: [.40, .05, 1.42], hr: [.55, -.20, 1.42] }], [t1, { o: [D - .06, q + .62, 0], d: -.85, h: [0, 0, .82, .20, 0, 0], hl: [.40, .02, 1.30], hr: [.62, -.05, 1.52], fl: [.24, .16, .1, 0], fr: [-.28, -.18, .12, .2] }],
          [t1 + .14, { hr: [.50, -.02, 1.66], h: [0, 0, .88, .05, 0, 0] }], [t1 + .27, { hr: [.74, .16, 1.06], hl: [.46, .20, 1.0], h: [.06, 0, .72, .52, 0, 0], s: [.35, -.2, 0] }, 'in'], [t1 + .40, {}], [t1 + .56, { hr: [.50, -.02, 1.64], hl: [.40, .05, 1.35], h: [0, 0, .88, .05, 0, 0], s: [.05, 0, 0] }], [t1 + .68, { hr: [.76, .18, 1.02], hl: [.50, .24, .98], h: [.08, 0, .68, .60, 0, 0], s: [.40, -.25, 0] }, 'in'], [t1 + .95, {}],
          [t1 + 1.35, { h: STAND.h, s: STAND.s, hl: STAND.hl, hr: STAND.hr, fl: STAND.fl, fr: STAND.fr }]],
        E: [[0, {}], [.18, { h: [.02, 0, .84, .16, 0, 0], k: [.4, 0] }], [t1, { o: an, d: -PI, h: [0, 0, .86, .45, 0, 0], s: [.2, 0, 0], k: [.2, 0], hl: [.46, .34, 1.12], hr: [.46, -.34, 1.12], fl: [.04, .15, .1, 0], fr: [-.24, -.16, .13, .4] }], [t1 + .14, { h: [-.05, 0, .92, .12, 0, 0], k: [-.35, 0], hl: [.44, .40, 1.20], hr: [.44, -.40, 1.20] }],
          [t1 + .27, { h: [-.10, 0, .88, 1.16, 0, 0], s: [.38, 0, 0], k: [-.05, .5], hl: [.52, .46, 1.02], hr: [.50, -.46, 1.02] }, 'in'], [t1 + .38, {}], [t1 + .56, { h: [-.06, 0, .92, .25, 0, 0], s: [.05, 0, 0], k: [-.4, 0], hl: [.30, .50, 1.30], hr: [.30, -.50, 1.30] }], [t1 + .68, { h: [-.10, 0, .88, 1.20, 0, 0], s: [.42, 0, 0], k: [-.05, -.6], hl: [.40, .60, 1.04], hr: [.42, -.58, 1.04] }, 'in']],
        treff: [[.19, 'griff'], [t1 + .27, 'blech'], [t1 + .68, 'ko', { zurueck: -1.5, hoch: .6, hoehe: 1.0, art: 'boden', blech: true }]],
        kamera: [[0, t1 - .05, [-2.0, 2.5, 1.55], [-1.7, 2.7, 1.45], [.35, -.2, 1.1], [.5, -.35, 1.1], 52, 'folge'], [t1 - .05, t1, [D - 1.5, q + 2.5, 1.5], [D - 1.4, q + 2.5, 1.5], [D, q, 1.1], [D, q, 1.1], 50], [t1, 9, [D - .5, q + 2.5, 1.45], [D - .9, q + 2.4, 1.30], [D + .15, q, 1.05], [D + .1, q, .95], 46]] }; }
  };

  /* ---- Haltungen zwischen den Marken ---- */
  function fuelle(l, anfang) { let v = anfang; return l.map(([t, w, e]) => { v = Object.assign({}, v, w); return { t, w: v, e }; }); }
  const form = { in: (u) => u * u * (1.6 * u - .6 + .0) + 0, aus: (u) => 1 - (1 - u) * (1 - u) * (1 - u), gerade: (u) => u, zug: (u) => .35 * u + .65 * u * u, '': (u) => u * u * (3 - 2 * u) };
  form.in = (u) => Math.pow(u, 2.1);
  function lage(L, t) {
    let i = 0; while (i < L.length - 2 && t >= L[i + 1].t) i++; const a = L[i], b = L[Math.min(i + 1, L.length - 1)], u = klemm(b.t > a.t ? (t - a.t) / (b.t - a.t) : 1, 0, 1), k = form[b.e || ''](u), P = { a: a.w, z: b.w, k };
    // Durchgehende Gelenkgeschwindigkeit zwischen gleich gerichteten
    // Schlüsselposen. Richtungswechsel, Anschläge und Halte bleiben fest.
    function tangente(l,m,r,n,j) {
      if(!l || !r || l.e==='in' || m.e || r.e || r.t<=m.t || m.t<=l.t)return 0;
      const x=(m.w[n][j]-l.w[n][j])/(m.t-l.t);
      const y=(r.w[n][j]-m.w[n][j])/(r.t-m.t);
      return x*y>0 ? 2*x*y/(x+y) : 0;
    }
    for (const n of ['h','s','k','hl','hr','fl','fr']) P[n==='k'?'kopf':n]=a.w[n].map((x,j)=>{
      const linear=x+(b.w[n][j]-x)*k;
      if(b.e || u===0 || u===1 || n==='fr' || n==='fl')return linear;
      const d=(b.t-a.t)*u*(1-u);
      return linear+d*((1-u)*tangente(L[i-1],a,b,n,j)-u*tangente(a,b,L[i+2],n,j));
    });
    P.b = a.w.b + (b.w.b - a.w.b) * k; P.d = a.w.d + (b.w.d - a.w.d) * k; P.o = a.w.o.map((x, j) => x + (b.w.o[j] - x) * k); return P;
  }
  function boden(x, z, y) { const b = o.boden(x, z, y + .5); return Math.abs(b - y) < .6 ? b : y; }
  function heldOrt(F, P) { const x = F.o.x + F.f.x * P.o[0] + F.l.x * P.o[1] * F.s, z = F.o.z + F.f.z * P.o[0] + F.l.z * P.o[1] * F.s; return { v: V(x, boden(x, z, F.o.y) + P.o[2], z), y: F.y + P.d * F.s }; }
  function feindOrt(F, w, H) {
    if (w.an) { const s = Math.sin(H.y), c = Math.cos(H.y); return { v: V(H.v.x + s * w.o[0] + c * w.o[1], H.v.y + w.o[2], H.v.z + c * w.o[0] - s * w.o[1]), y: H.y + PI + w.d * F.s }; }
    const x = F.o.x + F.f.x * w.o[0] + F.l.x * w.o[1] * F.s, z = F.o.z + F.f.z * w.o[0] + F.l.z * w.o[1] * F.s; return { v: V(x, boden(x, z, F.o.y) + w.o[2], z), y: F.y + PI + w.d * F.s };
  }

  /* ---- Allein vor der Kamera: der Ausbruch der Arme (Taste T) ----
     Erst kruemmt er sich, dann reisst es ihn auf: Brust hoch, Kopf in den
     Nacken, und die Arme aus dem Ruecken stemmen ihn vom Boden. */
  /* 3.13: Die Faeuste stehen neben der Brust statt ueber Kreuz vor dem Gesicht, und beim Aufbaeumen bleibt der
     Kopf im Bild: Der Ruecken biegt sich, er klappt nicht mehr nach hinten weg. Laenger, damit man die Arme sieht. */
  const AUSBRUCH = { dauer: 2.10, H: [[0, {}], [.18, { h: [.02, 0, .70, .46, 0, 0], s: [.44, 0, 0], k: [.45, 0], hl: [.30, .27, 1.02], hr: [.30, -.27, 1.02], fl: [.14, .22, .1, 0], fr: [-.16, -.22, .11, .15] }], [.32, { h: [.05, .02, .65, .54, .08, .05], s: [.52, .12, 0], hl: [.26, .31, .96], hr: [.26, -.31, .96] }], [.46, { h: [.04, -.02, .62, .58, -.08, -.05], s: [.58, -.12, 0], k: [.52, .15], hl: [.24, .33, .92], hr: [.24, -.33, .92] }],
      [.62, { o: [0, 0, .30], h: [.08, 0, 1.00, -.16, 0, 0], s: [-.34, 0, 0], k: [-.42, 0], hl: [-.10, .72, 1.16], hr: [-.10, -.72, 1.16], fl: [-.06, .20, .14, .75], fr: [-.20, -.20, .18, .95] }, 'aus'], [1.02, { o: [0, 0, .62], h: [.10, 0, 1.03, -.20, 0, 0], s: [-.40, 0, 0], k: [-.36, 0], hl: [-.14, .80, 1.26], hr: [-.14, -.80, 1.26], fl: [-.08, .17, .20, .9], fr: [-.26, -.18, .26, 1.1] }], [1.44, { o: [0, 0, .58], h: [.08, 0, 1.02, -.12, 0, 0], s: [-.22, 0, 0], k: [-.10, 0], hl: [.02, .74, 1.12], hr: [.02, -.74, 1.12] }],
      [1.62, { o: [0, 0, 0], h: [0, 0, .54, .42, 0, 0], s: [.42, 0, 0], k: [-.5, 0], hl: [.40, .42, .52], hr: [.28, -.34, .14], fl: [.28, .28, .1, 0], fr: [-.34, -.28, .13, .5] }, 'in'], [1.82, {}], [2.10, { h: STAND.h, s: STAND.s, k: [0, 0], hl: [.24, .26, 1.16], hr: [.20, -.26, 1.12], fl: STAND.fl, fr: STAND.fr }]],
    kamera: [[0, .54, [2.6, 1.0, .85], [2.2, .8, .80], [0, 0, 1.0], [0, 0, .95], 44], [.54, 1.56, [2.9, .75, .95], [3.25, 1.05, 1.15], [0, 0, 1.60], [0, 0, 1.78], 54], [1.56, 9, [3.25, 1.05, 1.15], [3.5, 1.6, 1.0], [0, 0, 1.60], [0, 0, 1.05], 52]] };
  S.solo = function (tu, lande) {
    if (S.an || !p.onGround || p.state !== 'ground' || p.dead || p.attack || !o.held().marionette || o.held().procedural) return false; const y = p.facing, f = V(Math.sin(y), 0, Math.cos(y)), l = V(f.z, 0, -f.x), O = p.pos.clone();
    const B = Object.assign({ treff: [[.48, 'ruf', { tu }], [1.60, 'ruf', { tu: lande }]] }, AUSBRUCH), mess = (r) => o.frei(O, V(O.x + l.x * 1.2 * r + f.x * 2.6, O.y, O.z + l.z * 1.2 * r + f.z * 2.6), .2, 1.5);
    S.an = { art: 'ausbruch', solo: true, e: null, o: O, f, l, y, s: 1, B, X: {}, H: fuelle(B.H, STAND), t: 0, vor: 1, vorZeit: .1, von: O.clone(), vonY: y, g: 1, seite: mess(1) >= mess(-1) ? 1 : -1, ko: true, i: 0, getroffen: new Set() };
    p.attack = null; p.vel.set(0, 0, 0); p.iFrames = 2.15; p.brems = null; p.ein = null; return true;
  };

  /* ---- Passt der Platz? ---- */
  const frei = (a, b, r = .34) => o.frei(a, b, r, 1.5) >= .98;
  function rundum(O, r) { for (let i = 0; i < 8; i++) { const w = i * PI / 4; if (!frei(O, V(O.x + Math.sin(w) * r, O.y, O.z + Math.cos(w) * r), .2)) return false; } return true; }
  function wandSuchen(O) {
    for (const w of o.mauern(O, 4.6)) { const f = V(-w.nx, 0, -w.nz), D = (w.x - O.x) * f.x + (w.z - O.z) * f.z; if (D < .5) continue; const l = V(f.z, 0, -f.x), q = (w.x - O.x) * l.x + (w.z - O.z) * l.z; if (Math.abs(q) > 1.6) continue;
      const vor = V(w.x + w.nx * .75, O.y, w.z + w.nz * .75), start = V(O.x - f.x, O.y, O.z - f.z); if (Math.abs(boden(vor.x, vor.z, O.y) - O.y) > .3 || !frei(O, vor, .3) || !frei(O, start, .3) || !frei(vor, V(w.x + w.nx * 2, O.y, w.z + w.nz * 2), .3)) continue; return { f, weit: D, quer: q, wand: w }; }
    return null;
  }
  function autoSuchen(O) {
    let best = null, bw = 5; const gesehen = new Set(); for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) for (const c of o.kollider(O.x + dx, O.z + dz)) { if (!c.parkAuto || gesehen.has(c)) continue; gesehen.add(c);
      const X = c.x1 - c.x0 > c.z1 - c.z0, mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2; for (const r of [-1, 1]) { const n = X ? V(r, 0, 0) : V(0, 0, r), e = X ? V(r > 0 ? c.x1 : c.x0, O.y, mz) : V(mx, O.y, r > 0 ? c.z1 : c.z0), f = n.clone().negate(), l = V(f.z, 0, -f.x), D = (e.x - O.x) * f.x + (e.z - O.z) * f.z, q = (e.x - O.x) * l.x + (e.z - O.z) * l.z; if (D < .1 || Math.hypot(D, q) > bw) continue;
        const steh = V(e.x + n.x * .55, O.y, e.z + n.z * .55), held = V(steh.x + l.x * .62, O.y, steh.z + l.z * .62); if (Math.abs(boden(steh.x, steh.z, O.y) - O.y) > .3 || !frei(O, steh, .25) || !frei(steh, held, .25)) continue; bw = Math.hypot(D, q); best = { f, weit: D - .30, quer: q, auto: c }; } }
    return best;
  }

  /* Liefert true, wenn ein Finisher beginnt. */
  S.start = function (e, wunsch) {
    if (S.an || !e || e.dead || e.boss || (e.typ && e.typ.groesse > 1.32) || !p.onGround || p.state !== 'ground' || !e.onGround || !e.visual || !e.visual.marionette || !o.held().marionette || e.visual.procedural || o.held().procedural) return false;
    const O = e.pos.clone(); if (Math.abs(O.y - p.pos.y) > .5) return false; let f = V(O.x - p.pos.x, 0, O.z - p.pos.z); const weit = f.length(); if (weit < .05) f.set(Math.sin(p.facing), 0, Math.cos(p.facing)); f.normalize();
    const start = V(O.x - f.x, O.y, O.z - f.z); const plan = {};
    if (!wunsch || wunsch === 'wand') plan.wand = (S.zuletzt !== 'wand' || wunsch) && !(o.ohneNetz && o.ohneNetz()) ? wandSuchen(O) : null; if (!wunsch || wunsch === 'haube') plan.haube = S.zuletzt !== 'haube' || wunsch ? autoSuchen(O) : null;
    for (const k of ['wand', 'haube']) if (plan[k] && !frei(p.pos, V(O.x - plan[k].f.x, O.y, O.z - plan[k].f.z), .3)) plan[k] = null;
    let art = wunsch; if (!art) { if (plan.haube && plan.wand) art = S.zahl & 1 ? 'haube' : 'wand'; else if (plan.haube) art = 'haube'; else if (plan.wand) art = 'wand';
      else { const l = ['salto', 'wurf', 'karussell', null].filter((n) => n !== S.zuletzt || n === null); S.runde = ((S.runde || 0) + 1); art = l[S.runde % l.length]; if (art === 'karussell' && !rundum(O, 2.7)) art = 'wurf'; if (art === null) { S.zuletzt = ''; return false; } } }
    if ((art === 'wand' || art === 'haube') && !plan[art]) return false; const X = plan[art] || {}; if (X.f) f = X.f.clone();
    if (!X.f && (!frei(O, start, .3) || !rundum(O, 1.5))) return false;
    /* Karussell: am Ende zeigt der Wurf auf den naechsten anderen Gegner. */
    if (art === 'karussell') { let z = null, w = 13; for (const q of G) { if (q === e || q.dead || q.gehalten || q.anWand) continue; const d = Math.hypot(q.pos.x - O.x, q.pos.z - O.z); if (d < w && d > 2) { w = d; z = q; } } const mitte = V(O.x - f.x * .84, 0, O.z - f.z * .84), y = Math.atan2(f.x, f.z), b = o.blick(), zy = z ? Math.atan2(z.pos.x - mitte.x, z.pos.z - mitte.z) : Math.atan2(b.x, b.z); let r = kreis(zy - y); if (r < 0) r += 2 * PI; X.dreh = r + 2 * PI + (r < 2 ? 2 * PI : 0); X.opfer = z; }
    const B = BUCH[art](X), l = V(f.z, 0, -f.x); const F = S.an = { art, e, o: O, f, l, y: Math.atan2(f.x, f.z), s: 1, B, X, H: fuelle(B.H, STAND), E: fuelle(B.E, WANK), t: 0, vor: 0, vorZeit: klemm((weit - B.abstand) / 15, .10, .42), von: p.pos.clone(), vonY: p.facing, feindY: e.facing, g: (e.typ && e.typ.groesse) || 1, seite: 1, ko: false, i: 0, k: 0, getroffen: new Set(), zuPos: null };
    /* Kameraseite: dort, wo mehr Platz ist. */
    const mess = (r) => o.frei(O, V(O.x + l.x * 3.2 * r - f.x * .6, O.y, O.z + l.z * 3.2 * r - f.z * .6), .2, 1.5); F.seite = B.seite || (mess(1) >= mess(-1) ? 1 : -1);
    e.gehalten = true; e.finish = true; e.iFrames = 0; e.blockT = 0; e.vel.set(0, 0, 0); e.staggerT = 0; e.ein = null; e.wegflug = null; o.brichAb(e); p.attack = null; p.attackBuffer = null; p.vel.set(0, 0, 0); p.ein = null; p.brems = null; p.iFrames = 1; S.zuletzt = art; S.zahl++; if (o.held().brichOneShot) o.held().brichOneShot(.08);
    o.popupWorld({ karussell: 'KARUSSELL!', wurf: 'SCHULTERWURF!', salto: 'SALTOKICK!', wand: 'AB AN DIE WAND!', haube: 'HAUBENKNALLER!' }[art], O, '#7fe0ff'); o.SFX.swoosh(); return true;
  };

  function handOrt(kn, n) { const b = kn[n]; return b ? b.getWorldPosition(V(0, 0, 0)) : null; }
  function wirkung(F, art, w) {
    if (art === 'ruf') { if (w.tu) w.tu(); return; }
    const e = F.e, H = F.heldJetzt, dx = Math.sin(H.y), dz = Math.cos(H.y), kn = e.visual.knochen, kr = o.kraft();
    const punkt = (h) => V(e.visual.root.position.x, F.o.y + h * F.g, e.visual.root.position.z);
    if(['ko','wurf','faust','blech','wand'].includes(art))F.impact=F.t;
    if (art === 'griff') { o.SFX.punch(); o.hitstop(.02); }
    else if (art === 'wusch') o.SFX.swoosh();
    else if (art === 'tipp') { o.SFX.punch(); if (o.regie) o.regie.treffer('leicht', handOrt(o.held().knochen, F.t < .25 ? 'rightfoot' : 'leftfoot'), F.f.x, F.f.z, e, kr); }
    else if (art === 'lande') { o.staub(F.heldJetzt.v, .9); o.SFX.kick(); }
    else if (art === 'wand' || art === 'blech' || art === 'faust') {
      const q = art === 'blech' ? handOrt(kn, 'head') : art === 'faust' ? handOrt(kn, 'head') : punkt(1.2); if (o.regie) o.regie.treffer(art === 'faust' ? 'schwer' : 'finisher', q, F.f.x, F.f.z, e, kr, 0xffd9a0); o.hitstop(art === 'wand' ? .10 : .08); o.SFX.wucht(1, 3); if (art === 'wand') o.staub(punkt(0), 1.5); if (art === 'blech') { o.SFX.crash(.45, 0); F.X.auto && o.alarm(F.X.auto); }
      e.hp = Math.max(1, e.hp - 25);
    }
    else if (art === 'netz') { loese(F); p.combo += 3; p.comboTimer = 3; o.SFX.web(); const w0 = F.X.wand; for (const h of ['L', 'R']) o.faden(o.hand(V(0, 0, 0), h), punkt(1.2), h, true); o.anWand(e, w0); F.ko = true; }
    else if (art === 'ko' || art === 'wurf') {
      loese(F); F.ko = true; const q = art === 'wurf' ? handOrt(kn, 'hips') : w.art === 'kopf' ? handOrt(kn, 'head') : punkt(w.hoehe); const rx = art === 'wurf' ? dx : F.f.x, rz = art === 'wurf' ? dz : F.f.z, v = art === 'wurf' ? 15.5 : w.zurueck, vz = F.art === 'wurf' ? -1 : 1;
      if (o.regie) o.regie.treffer(art === 'wurf' ? 'schwer' : 'finisher', q, rx * vz, rz * vz, e, kr, 0xffc457); o.hitstop(art === 'wurf' ? .05 : .13); if (kr > .9) o.zeitlupe(art === 'wurf' ? .22 : .30); o.SFX.wucht(1, 5); o.SFX.kick(); if (art === 'ko' && w.blech) { o.SFX.crash(.7, 0); F.X.auto && o.alarm(F.X.auto); }
      if (w && w.krater) { const m = punkt(0); m.x += dx * .84; m.z += dz * .84; if (!(kr > 0 && o.bruch(m, .95))) o.staub(m, 2); else o.staub(m, 1.2); o.ring(m, 3.4, 0xffd9a0); }
      e.pos.copy(e.visual.root.position); e.pos.y = Math.max(F.o.y, e.pos.y); if (F.art === 'wurf') { e.pos.x += dx * .8; e.pos.z += dz * .8; } if (art === 'wurf') { const h = q; e.pos.set(h.x, Math.max(F.o.y, h.y - .95 * F.g), h.z); }
      e.vel.set(rx * v * vz, art === 'wurf' ? 4.6 : w.hoch, rz * v * vz); e.schleuder = art === 'wurf'; e.wegflug = null; if (w && w.krater) e.sturzHoch = 2.2; if (w && w.blech) { e.sturzHoch = 1.6; if (F.X.auto) o.haube(F.X.auto); } p.combo += 3; p.comboTimer = 3; o.schadeGegner(e, e.hp + 8, 'kick'); o.sturz(e); if (!e.dead) { e.geworfen = 1; e.staggerT = 1.6; } o.punkte(60, '', e.pos);
      if (art === 'wurf') { F.bahn = { x: e.pos.x, z: e.pos.z, dx, dz, t: 0 }; }
    }
  }
  function loese(F) { const e = F.e; e.gehalten = false; e.finish = false; }
  function umreissen(F, q, dx, dz, v) { F.getroffen.add(q); o.brichAb(q); q.vel.set(dx * v, 4.2, dz * v); q.staggerT = Math.max(q.staggerT, 1.2); o.reaktion(q, o.richtung(q, q.pos.x - dx, q.pos.z - dz), 1); o.schadeGegner(q, 18, 'kick'); if (o.regie) o.regie.treffer('schwer', V(q.pos.x, q.pos.y + 1.1, q.pos.z), dx, dz, q, o.kraft()); }

  /* ---- je Spielschritt, aus updatePlayer ---- */
  S.schritt = function (dt) {
    const F = S.an; if (!F) return false; const e = F.e; p.iFrames = Math.max(p.iFrames, .35); p.vel.set(0, 0, 0); p.regenCd = Math.max(p.regenCd || 0, 1);
    if (p.dead || !F.ko && e.dead) { S.ende(); return false; }
    if (F.solo) p.regenCd = 0;
    if (F.vor < 1) { F.vor = Math.min(1, F.vor + dt / F.vorZeit); if (F.vor < 1) { const z = heldOrt(F, lage(F.H, 0)), u = F.vor; F.heldJetzt = { v: F.von.clone().lerp(z.v, 1 - (1 - u) * (1 - u)), y: F.vonY + kreis(z.y - F.vonY) * Math.min(1, u * 1.8) }; p.pos.copy(F.heldJetzt.v); p.facing = F.heldJetzt.y; return true; } }
    const vorher = F.t; F.t += dt; F.heldP = lage(F.H, F.t); F.heldJetzt = heldOrt(F, F.heldP); p.pos.copy(F.heldJetzt.v); p.pos.y = boden(p.pos.x, p.pos.z, F.o.y); p.facing = kreis(F.heldJetzt.y); p.onGround = true; p.state = 'ground'; p.jumps = 0;
    const W = F.B.wirbel; if (W && F.t > W[0] && F.t < W[1]) { const s = Math.sin(F.heldJetzt.y), c = Math.cos(F.heldJetzt.y); for (const q of G) { if (q === e || q.dead || q.gehalten || q.anWand || F.getroffen.has(q) || q.boss) continue; const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d < 2.7 && Math.abs(q.pos.y - p.pos.y) < 1.2 && (dx * s + dz * c) / (d || 1) > .72) umreissen(F, q, dx / d, dz / d, 7.5); } }
    if (F.bahn) { const b = F.bahn; b.t += dt; const weg = b.t * 15; for (const q of G) { if (q === e || q.dead || q.gehalten || q.anWand || F.getroffen.has(q)) continue; const dx = q.pos.x - b.x, dz = q.pos.z - b.z, l = dx * b.dx + dz * b.dz; if (l > 0 && l < weg && l < 11 && Math.abs(dx * b.dz - dz * b.dx) < 1.1) umreissen(F, q, b.dx, b.dz, q.boss ? 2 : 8); } }
    while (F.i < F.B.treff.length && F.B.treff[F.i][0] <= F.t) { const [t, art, w] = F.B.treff[F.i++]; S.stelleFeind(); wirkung(F, art, w || {}); if (!S.an) return true; }
    if (F.t >= F.B.dauer) S.ende(); return true;
  };
  S.ende = function () { const F = S.an; if (!F) return; if (F.e) { if (!F.ko) loese(F); else { F.e.finish = false; } } S.an = null; S.aus = { t: 0, pos: F.kamPos, blick: F.kamBlick, fov: F.kamFov }; p.attackCd = .12; p.iFrames = Math.max(p.iFrames, .3); p.vel.set(0, 0, 0); };

  /* ---- Haltungen setzen ---- */
  S.poseHeld = function (v) { const F = S.an; if (!F || !F.heldJetzt) return; if (F.vor < 1 || !F.heldP) { const P = lage(F.H, 0), u = F.vor; P.h = [.10, 0, .84, .55, 0, 0]; P.fl = [.45 * Math.cos(u * 9), .12, .22, 0]; P.fr = [-.45 * Math.cos(u * 9), -.12, .22, .5]; P.hl = [.52, .15, 1.36]; P.hr = [.52, -.15, 1.36]; v.marionette(P, F.heldJetzt.v, F.heldJetzt.y, 1); return; }
    const P = F.heldP; if (F.B.wirbel && F.t > F.B.wirbel[0] && F.t < F.B.wirbel[1]) { const w = F.heldJetzt.y * 2.4; P.fl = [.20, .24, .1 + .07 * Math.max(0, Math.sin(w)), 0]; P.fr = [-.14, -.26, .1 + .07 * Math.max(0, -Math.sin(w)), .1]; } v.marionette(P, F.heldJetzt.v, F.heldJetzt.y, 1, F.s); };
  S.stelleFeind = function () {
    const F = S.an; if (!F || F.ko || !F.e || F.e.dead) return false; const e = F.e, t = F.vor < 1 ? 0 : F.t, P = lage(F.E, t), H = F.heldJetzt || { v: p.pos, y: p.facing }; const a = feindOrt(F, P.a.an === P.z.an ? { an: P.a.an, o: P.o, d: P.d } : P.a, H), b = P.a.an === P.z.an ? a : feindOrt(F, P.z, H); const y = a.y + kreis(b.y - a.y) * P.k, v = a.v.clone().lerp(b.v, P.k);
    const yy = t < .14 ? F.feindY + kreis(y - F.feindY) * (F.vor < 1 ? F.vor * .5 : .5 + t / .28) : y; if (P.a.an || P.z.an) { const s = Math.sin(e.phase + t * 19) * .05; P.hl[1] += s; P.hr[1] += s; P.hl[2] += s; P.hr[2] -= s; }
    e.pos.set(v.x, F.o.y, v.z); e.vel.set(0, 0, 0); e.onGround = true; e.facing = kreis(yy); e.visual.marionette(P, v, yy, F.g, F.s); return true;
  };

  /* ---- eigene Kamera ---- */
  const kp = V(0, 0, 0), kz = V(0, 0, 0), q1 = new T.Quaternion(), q2 = new T.Quaternion(), M = new T.Matrix4();
  S.kamera = function (cam, begrenze, dt) {
    const F = S.an; if (!F) { const A = S.aus; if (!A || !A.pos) return; A.t += dt / .42; if (A.t >= 1) { S.aus = null; return; } const u = A.t * A.t * (3 - 2 * A.t); q2.copy(cam.quaternion); kp.copy(cam.position); cam.position.lerpVectors(A.pos, kp, u); begrenze(V(p.pos.x, p.pos.y + 1.4, p.pos.z), cam.position); q1.copy(A.blick).slerp(q2, u); cam.quaternion.copy(q1); const f = cam.fov; cam.fov = A.fov + (f - A.fov) * u; cam.updateProjectionMatrix(); return; }
    if (o.kraft() < .2 || !F.heldJetzt) return; const t = F.vor < 1 ? 0 : F.t; let K = F.B.kamera[0], n = 0; F.B.kamera.forEach((k, i) => { if (t >= k[0]) { K = k; n = i; } }); const ende = Math.min(K[1], F.B.dauer), u = klemm((t - K[0]) / Math.max(.1, ende - K[0]), 0, 1), w = u * (2 - u), m = (a, b, i) => a[i] + (b[i] - a[i]) * w;
    const folge = K[7] === 'folge', held = K[7] === 'held' || folge, y = K[7] === 'held' ? F.heldJetzt.y : F.y, O = held ? F.heldJetzt.v : F.o, fx = Math.sin(y), fz = Math.cos(y), lx = fz * F.seite, lz = -fx * F.seite, setze = (v, a, b, sp) => v.set(O.x + fx * m(a, b, 0) + lx * m(a, b, 1) * (sp ? F.seite * F.s : 1), F.o.y + m(a, b, 2), O.z + fz * m(a, b, 0) + lz * m(a, b, 1) * (sp ? F.seite * F.s : 1));
    setze(kp, K[2], K[3]); setze(kz, K[4], K[5], true); if (F.X.quer && !held) { /* Der Querversatz im Ziel gilt ohne Kameraseite, die Kamera nimmt ihn mit. */ const q = F.X.quer, c = F.seite; kp.x += F.l.x * q * w * (1 - c); kp.z += F.l.z * q * w * (1 - c); }
    // Der Bogen und der Rückstoß liegen vor der Kollisionsprüfung.
    const delta=F.impact===undefined?1:t-F.impact;
    const schub=delta<.39?Math.sin(17*delta)*Math.exp(-9*delta):0;
    const kraft=o.kraft(),bogen=Math.sin(Math.PI*u)*kraft;
    kp.x+=lx*.215*bogen;kp.z+=lz*.215*bogen;
    kp.y+=.087*bogen;kp.lerp(kz,-.114*schub*kraft);
    const innen = kz.clone(); innen.y = Math.max(innen.y, F.o.y + 1.1); begrenze(innen, kp); if (kp.y < F.o.y + .3) kp.y = F.o.y + .3; M.lookAt(kp, kz, V(0, 1, 0)); q1.setFromRotationMatrix(M); const ein = F.kamEin = Math.min(1, (F.kamEin || 0) + dt / .20), g = ein * ein * (3 - 2 * ein), fov = K[6];
    const ruck = cam.position.clone().sub(F.kamAlt || cam.position); const weg = Math.min(cam.position.distanceTo(kz), kp.distanceTo(kz)); cam.position.lerp(kp, g); if (g < 1) { const da = cam.position.distanceTo(kz); if (da < weg && da > .05) cam.position.sub(kz).multiplyScalar(weg / da).add(kz); /* beim Hinschwenken bleibt der Blick auf der Figur */ M.lookAt(cam.position, kz, V(0, 1, 0)); q1.setFromRotationMatrix(M); } cam.quaternion.slerp(q1, 1 - (1 - ein) * (1 - ein) * (1 - ein)); const f = cam.fov; cam.fov = f + (fov - f) * g; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); F.kamPos = cam.position.clone();
    /* Wer zwischen Kamera und Geschehen steht, ist fuer dieses Bild unsichtbar. */
    const zx = kz.x - cam.position.x, zy = kz.y - cam.position.y, zz = kz.z - cam.position.z, zl = zx * zx + zy * zy + zz * zz || 1;
    for (const q of G) { const r = q.visual && q.visual.root; if (!r || !r.visible || q === F.e) continue; const ax = q.pos.x - cam.position.x, ay = q.pos.y + 1 - cam.position.y, az = q.pos.z - cam.position.z, u2 = klemm((ax * zx + ay * zy + az * zz) / zl, 0, .8); if (Math.hypot(ax - zx * u2, az - zz * u2) < .85) { r.visible = false; o.versteckt.add(r); } } F.kamBlick = cam.quaternion.clone(); F.kamFov = cam.fov;
  };
  S.liste = Object.keys(BUCH); return S;
};
})();
