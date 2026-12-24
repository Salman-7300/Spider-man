/* ======================= Filmszenen =======================
   Kurze Szenen in einem Bosskampf: Auftritt, Ankunft eines neuen Helden und
   der gemeinsame Schlussschlag. Drei Figuren spielen zusammen (Held, Helfer,
   Boss), eigene Einstellungen, Balken oben und unten, Leertaste ueberspringt.

   Alles steht in Szenenkoordinaten [vor, links, hoch]. "vor" zeigt vom Boss
   zum Helden. Eine Haltung ist wie in finisher.js eine Liste von Punkten in
   Metern; marionette() in game.js setzt sie mit den Gelenken um.          */
(function () {
  'use strict';
  const PI = Math.PI;
  const N = { h: [0, 0, .93, .02, 0, 0], s: [.02, 0, 0], k: [0, 0], hl: [.05, .27, .84], hr: [.05, -.27, .84], fl: [.05, .12, .1, 0], fr: [-.05, -.12, .1, 0], b: 0, geh: 0, z: 0 };
  const Q = (w) => Object.assign({}, N, w);
  const H = {
    gerade: Q({}), stand: Q({ h: [0, 0, .87, .05, 0, 0], s: [.12, 0, 0], hl: [.36, .17, 1.28], hr: [.27, -.18, 1.24], fl: [.24, .14, .1, 0], fr: [-.26, -.16, .11, .25] }),
    speer: Q({ h: [0, 0, .85, .06, -.25, 0], s: [.10, .1, 0], hl: [.34, .22, 1.12], hr: [-.06, -.36, 1.16], fl: [.30, .15, .1, 0], fr: [-.30, -.18, .11, .25] }),
    fliegt: Q({ h: [0, 0, .90, -.85, 0, 0], s: [.55, 0, 0], k: [.4, 0], hl: [.52, .30, 1.25], hr: [.55, -.28, 1.18], fl: [.40, .14, .36, .3], fr: [.48, -.14, .20, .3], b: 1 }),
    liegt: Q({ h: [0, 0, .17, -1.46, 0, 0], s: [.02, 0, 0], k: [.25, .3], hl: [.02, .52, 1.20], hr: [.06, -.46, 1.00], fl: [.02, .17, .10, .4], fr: [.24, -.15, .30, .3], b: 1 }),
    stemmt: Q({ h: [0, 0, .40, .75, 0, 0], s: [.35, 0, 0], k: [-.5, 0], hl: [.55, .24, .12], hr: [.52, -.24, .12], fl: [-.18, .14, .14, 1.0], fr: [-.40, -.14, .13, 1.0] }),
    kniet: Q({ h: [0, 0, .54, .26, 0, 0], s: [.38, 0, 0], k: [-.35, 0], hl: [.34, .16, .66], hr: [.36, -.24, .13], fl: [.32, .15, .1, 0], fr: [-.34, -.16, .13, .9] }),
    schuetzt: Q({ h: [-.04, 0, .52, .02, 0, 0], s: [.10, 0, 0], k: [-.65, 0], hl: [.34, .06, 1.24], hr: [.36, -.10, 1.18], fl: [.32, .15, .1, 0], fr: [-.34, -.16, .13, .9] }),
    nimmt: Q({ h: [.02, 0, .60, .16, 0, 0], s: [.10, 0, 0], k: [-.45, 0], hl: [.10, .24, .62], hr: [.52, .02, 1.04], fl: [.32, .15, .1, 0], fr: [-.30, -.16, .13, .8] }),
    reicht: Q({ h: [.04, 0, .88, .26, 0, 0], s: [.26, 0, 0], k: [-.05, 0], hl: [.02, .34, .92], hr: [.60, -.04, 1.02], fl: [.26, .14, .1, 0], fr: [-.24, -.15, .11, .2] }),
    landet: Q({ h: [0, 0, .46, .50, 0, 0], s: [.42, 0, 0], k: [-.35, 0], hl: [.36, .26, .12], hr: [-.42, -.55, .98], fl: [.32, .26, .1, 0], fr: [-.34, -.28, .13, .8] }),
    ruft: Q({ h: [0, 0, .91, -.04, 0, 0], s: [-.08, 0, 0], k: [-.10, 0], hl: [.04, .32, .86], hr: [.30, -.46, 1.62], fl: [.18, .15, .1, 0], fr: [-.18, -.16, .1, .1] }),
    hochSpeer: Q({ h: [0, 0, 1.0, -.10, 0, 0], s: [-.25, 0, 0], k: [-.5, 0], hl: [-.10, .50, 1.05], hr: [.10, -.22, 2.05], fl: [-.02, .13, .18, .7], fr: [.20, -.12, .42, .6], b: 1 }),
    ausholt: Q({ h: [-.04, 0, .88, -.12, -.5, 0], s: [-.18, -.35, 0], k: [-.05, .3], hl: [.48, .14, 1.40], hr: [-.48, -.34, 1.62], fl: [.32, .14, .12, 0], fr: [-.30, -.17, .1, .1] }),
    wirft: Q({ h: [.08, 0, .84, .30, .35, 0], s: [.30, .3, 0], k: [-.1, 0], hl: [-.10, .42, 1.0], hr: [.66, -.02, 1.36], fl: [.40, .14, .1, 0], fr: [-.40, -.16, .14, .7] }),
    beideHaende: Q({ h: [-.02, 0, .86, .06, 0, 0], s: [.10, 0, 0], hl: [.62, .16, 1.36], hr: [.62, -.16, 1.36], fl: [.32, .16, .1, 0], fr: [-.32, -.18, .11, .3] }),
    zieht: Q({ h: [-.12, 0, .76, -.18, 0, 0], s: [-.15, 0, 0], hl: [.12, .32, 1.06], hr: [.12, -.32, 1.06], fl: [.38, .18, .1, 0], fr: [-.22, -.2, .1, .1] }),
    springt: Q({ h: [0, 0, 1.0, .20, 0, 0], s: [-.05, 0, 0], k: [-.4, 0], hl: [.18, .32, 1.62], hr: [.20, -.24, 1.75], fl: [-.02, .12, .18, .8], fr: [.24, -.12, .50, .6], b: 1 }),
    haken: Q({ h: [.05, 0, 1.00, -.12, .3, 0], s: [-.24, .25, 0], k: [-.4, 0], hl: [.04, .36, .98], hr: [.36, -.04, 1.98], fl: [.10, .14, .13, .5], fr: [-.24, -.14, .2, .8] }),
    duckt: Q({ h: [-.02, 0, .60, .45, -.3, 0], s: [.40, -.2, 0], k: [-.35, 0], hl: [.36, .20, .96], hr: [.05, -.34, .62], fl: [.26, .17, .1, 0], fr: [-.26, -.18, .11, .3] }),
    tritt: Q({ h: [0, 0, 1.0, -.65, 0, 0], s: [.25, 0, 0], k: [.2, 0], hl: [-.10, .44, 1.35], hr: [-.05, -.44, 1.30], fl: [.20, .12, .50, .5], fr: [.62, -.05, .42, -.2], b: 1 }),
    laedt: Q({ h: [0, 0, 1.0, .05, -.4, 0], s: [-.10, -.4, 0], k: [-.1, .3], hl: [.45, .22, 1.25], hr: [-.40, -.34, 1.42], fl: [.28, .13, .46, .3], fr: [-.16, -.12, .32, .9], b: 1 }),
    faustRunter: Q({ h: [0, 0, 1.0, .80, .2, 0], s: [.30, .3, 0], k: [-.3, 0], hl: [-.12, .40, 1.05], hr: [.52, -.04, .72], fl: [-.22, .12, .26, .9], fr: [-.08, -.12, .46, .8], b: 1 }),
    stoesst: Q({ h: [0, 0, 1.0, .72, 0, 0], s: [.25, 0, 0], k: [-.2, 0], hl: [.46, .06, .98], hr: [.40, -.10, .70], fl: [-.18, .12, .22, .9], fr: [-.06, -.12, .44, .8], b: 1 }),
    faust: Q({ h: [.02, 0, .91, .06, 0, 0], s: [.06, 0, 0], hl: [.02, .28, .86], hr: [.50, -.02, 1.24], fl: [.14, .13, .1, 0], fr: [-.12, -.13, .1, .1] }),
    /* der Boss */
    bossGeht: Q({ h: [.02, 0, .90, .12, 0, 0], s: [.14, 0, 0], k: [-.12, 0], hl: [.16, .40, .92], hr: [.12, -.40, .92], geh: 1 }), bossSteht: Q({ h: [0, 0, .90, .04, 0, 0], s: [.06, 0, 0], k: [-.05, 0], hl: [.18, .42, .95], hr: [.18, -.42, .95], fl: [.12, .20, .1, 0], fr: [-.10, -.20, .1, .1] }),
    bossHolt: Q({ h: [-.05, 0, .90, -.20, 0, 0], s: [-.35, 0, 0], k: [.35, 0], hl: [-.04, .20, 2.00], hr: [-.04, -.20, 2.00], fl: [.30, .20, .1, 0], fr: [-.28, -.22, .11, .2] }), bossRunter: Q({ h: [.10, 0, .74, .62, 0, 0], s: [.72, 0, 0], k: [-.5, 0], hl: [.64, .13, .34], hr: [.64, -.13, .34], fl: [.34, .22, .1, 0], fr: [-.34, -.24, .12, .4] }),
    bossHieb0: Q({ h: [0, 0, .86, .05, -.6, 0], s: [.10, -.5, 0], k: [0, .5], hl: [.36, .24, 1.15], hr: [-.36, -.56, 1.40], fl: [.26, .18, .1, 0], fr: [-.26, -.20, .1, .2] }), bossHieb1: Q({ h: [.08, 0, .84, .16, .7, 0], s: [.15, .6, 0], hl: [-.10, .42, 1.05], hr: [.44, .42, 1.42], fl: [.36, .16, .1, 0], fr: [-.36, -.2, .13, .5] }),
    bossBruellt: Q({ h: [0, 0, .90, -.12, 0, 0], s: [-.42, 0, 0], k: [-.5, 0], hl: [.14, .70, 1.12], hr: [.14, -.70, 1.12], fl: [.12, .28, .1, 0], fr: [-.08, -.28, .1, 0] }), taumelt: Q({ h: [-.12, 0, .82, -.28, 0, 0], s: [-.25, 0, .12], k: [.35, .2], hl: [.28, .56, 1.25], hr: [.34, -.50, 1.42], fl: [.28, .18, .13, .1], fr: [-.36, -.20, .11, .2] }),
    bossKniet: Q({ h: [0, 0, .56, .30, 0, 0], s: [.45, 0, 0], k: [.25, 0], hl: [.30, .30, .60], hr: [.36, -.30, .16], fl: [.34, .18, .1, 0], fr: [-.34, -.2, .13, .9] }), bossLuft: Q({ h: [0, 0, 1.0, -1.25, 0, 0], s: [-.35, 0, 0], k: [-.5, .2], hl: [-.20, .55, 1.45], hr: [-.12, -.58, 1.52], fl: [-.05, .20, .20, .5], fr: [.18, -.20, .32, .5], b: 1 })
  };
  const FARBE = { boss: '#ff9a4a', held: '#7fe0ff' };

  /* ======================= Drehbuecher =======================
     Spur: [Zeit, Haltung, {o, d, ...}, Anlauf]. o = Ort, d = Blick (0 schaut nach "vor").
     Kamera: [von, bis, Ort1, Ort2, Blick1, Blick2, Weite1, Weite2]. Hoehen zaehlen in Metern. */
  const BUCH = {
    auftritt: () => ({ dauer: 6.5, platz: [-8, 6],
      boss: [[0, 'bossGeht', { o: [-7.4, 0, 0], d: 0 }], [2.15, 'bossGeht', { o: [-1.2, 0, 0] }, 'gerade'], [2.4, 'bossSteht'], [2.75, 'bossHolt'], [2.98, 'bossHolt'], [3.14, 'bossRunter', {}, 'in'], [3.6, 'bossRunter'], [4.05, 'bossBruellt'], [5.0, 'bossBruellt'], [5.5, 'bossSteht'], [6.5, 'bossSteht']],
      held: [[0, 'gerade', { o: [4.6, 0, 0], d: PI }], [3.12, 'gerade'], [3.26, 'duckt', { o: [4.8, 0, 0] }], [3.9, 'stand'], [6.5, 'stand']],
      kamera: [[0, 1.25, [-.9, .95, .24], [-.6, .85, .24], [-7, .1, .75], [-3.6, 0, .75], 40, 42], [1.25, 2.6, [6.5, -.95, 1.72], [6.1, -.9, 1.66], [-1.6, .2, 1.35], [-1.2, .1, 1.45], 44, 38], [2.6, 3.85, [1.9, -1.5, .40], [1.6, -1.35, .52], [-1.2, 0, 1.9], [-1.0, 0, 1.05], 54, 50], [3.85, 5.15, [1.9, .15, 1.40], [1.25, .10, 1.62], [-1.2, -.78, 1.72], [-1.2, -.66, 1.86], 46, 42], [5.15, 6.5, [3.1, .95, 1.36], [3.45, .80, 1.46], [4.8, 0, 1.36], [4.8, 0, 1.42], 38, 34]],
      treff: [[.30, 'stampf', .1], [.86, 'stampf', .13], [1.40, 'stampf', .16], [1.95, 'stampf', .2], [3.13, 'erde', 1.25], [3.95, 'bruellt'], [.05, 'spannung']], tempo: [[3.10, .35], [3.30, 1]],
      titel: [[4.0, 1.25, (F) => F.bossName, (F) => F.bossText, FARBE.boss]], text: [[5.2, 1.2, 'boss', 0]] }),

    ankunft: () => ({ dauer: 12.6, platz: [-2.6, 8.8],
      held: [[0, 'stand', { o: [1.9, 0, 0], d: PI }], [.34, 'stand'], [.46, 'fliegt', { o: [2.7, 0, .45] }, 'aus'], [.80, 'fliegt', { o: [5.4, 0, .30] }, 'gerade'], [1.0, 'liegt', { o: [6.4, 0, 0] }, 'in'], [1.45, 'liegt', { o: [7.1, 0, 0] }, 'aus'], [2.1, 'liegt'], [2.65, 'stemmt', { o: [7.0, 0, 0] }], [3.1, 'kniet'], [4.1, 'kniet'], [4.4, 'schuetzt'], [5.35, 'schuetzt'], [6.0, 'kniet'], [8.9, 'kniet'], [9.3, 'nimmt'], [9.65, 'nimmt'], [10.25, 'gerade', { o: [6.75, -.30, 0] }], [10.9, 'stand', { o: [6.4, -.75, 0] }], [12.6, 'stand']],
      boss: [[0, 'bossHieb0', { o: [0, 0, 0], d: 0 }], [.22, 'bossHieb0'], [.40, 'bossHieb1', { o: [.35, 0, 0] }, 'in'], [.95, 'bossSteht'], [1.5, 'bossGeht'], [3.7, 'bossGeht', { o: [5.0, 0, 0] }, 'gerade'], [3.95, 'bossSteht'], [4.35, 'bossHolt'], [5.02, 'bossHolt'], [5.10, 'bossHolt', {}], [5.22, 'taumelt', { o: [4.3, 0, 0], z: 1 }, 'aus'], [5.95, 'taumelt', { o: [1.0, 0, 0], z: 1 }, 'aus'], [7.0, 'bossKniet', { o: [.7, 0, 0], z: 1 }], [8.15, 'bossKniet', { z: 0 }], [9.6, 'bossKniet'], [10.3, 'bossSteht', { o: [.4, 0, 0] }], [10.7, 'bossBruellt'], [11.7, 'bossBruellt'], [12.3, 'bossSteht'], [12.6, 'bossSteht']],
      helfer: [[0, 'stoesst', { o: [3.7, 0, 26], d: PI, da: 0 }], [5.80, 'stoesst', { o: [3.7, 0, 22], da: 1 }], [5.98, 'landet', { o: [3.7, 0, 0] }, 'gerade'], [7.05, 'landet'], [7.6, 'gerade'], [7.85, 'ruft'], [8.35, 'ruft'], [8.65, 'gerade', { d: PI * 1.5 }], [8.8, 'gerade', { d: PI * 2, geh: 1 }], [9.2, 'reicht', { o: [5.95, .06, 0] }], [9.7, 'reicht'], [10.25, 'gerade', { o: [5.75, .12, 0] }], [10.8, 'speer', { o: [6.3, .85, 0], d: PI }], [12.6, 'speer']],
      kamera: [[0, .95, [2.2, 4.3, 1.2], [4.8, 4.2, 1.0], [1.2, 0, 1.25], [5.0, 0, .75], 50, 48], [.95, 2.35, [8.9, 1.05, .30], [8.7, .85, .36], [5.6, 0, .75], [4.6, .1, 1.05], 46, 42], [2.35, 3.75, [4.7, -1.55, .72], [5.1, -1.35, .84], [7.0, 0, .62], [7.0, 0, .86], 40, 36], [3.75, 5.14, [8.35, -.80, .52], [8.15, -.66, .46], [5.0, 0, 1.75], [5.0, 0, 2.15], 50, 46], [5.14, 5.76, [4.9, 4.9, 1.2], [3.4, 5.1, 1.2], [4.9, 0, 1.5], [2.6, 0, 1.2], 46, 48], [5.76, 7.5, [.8, -1.55, .34], [1.45, -1.05, .72], [3.7, .35, 1.55], [3.7, .52, 1.08], 54, 42], [7.5, 8.7, [2.6, -3.7, 1.35], [3.2, -3.4, 1.4], [2.3, 0, 1.35], [3.5, 0, 1.45], 46, 42], [8.7, 10.3, [6.2, -2.85, 1.0], [6.35, -2.5, 1.1], [6.35, 0, .85], [6.4, 0, 1.12], 40, 38], [10.3, 12.6, [-1.8, -1.75, 1.75], [-1.3, -1.7, 1.62], [6.3, -.25, 1.15], [6.3, -.15, 1.15], 36, 31]],
      treff: [[.05, 'spannung'], [.40, 'hieb'], [1.0, 'aufprall'], [1.8, 'stampf', .1], [2.35, 'stampf', .1], [2.9, 'stampf', .12], [3.45, 'stampf', .14], [5.12, 'rettung'], [5.80, 'himmel'], [5.98, 'landung'], [8.0, 'zurueck'], [9.35, 'hand'], [10.7, 'bruellt'], [11.6, 'bereit']], tempo: [[4.75, .42], [5.10, .30], [5.24, 1], [5.86, .55], [6.12, 1]],
      titel: [[6.35, 1.5, (F) => F.helfer.name, (F) => F.helfer.rolle, 0]], text: [[3.0, 1.0, 'boss', 1], [8.75, 1.35, 'helfer', 0], [10.35, 1.0, 'helfer', 1], [11.45, .9, 'held', 0]] }),

    finale: (F) => { const nah = F.heldId === 'haupt'; return { dauer: 13.0, platz: [-4, 6.5], qte: [4.45, 5.40],
      helfer: [[0, 'ausholt', { o: [3.6, 1.5, 0], d: PI, da: 1 }], [.30, 'ausholt'], [.44, 'wirft', {}, 'in'], [.80, 'wirft'], [1.2, 'stand'], [2.35, 'stand'], [2.45, 'duckt', { geh: 0 }], [2.72, 'duckt', { o: [.78, .62, 0] }, 'gerade'], [2.92, 'haken', {}, 'in'], [3.2, 'haken'], [3.45, 'springt', { o: [.75, .85, .4] }], [4.25, 'springt', { o: [-.55, .95, 9.0] }, 'aus'], [4.55, 'hochSpeer', { o: [-.60, .95, 9.5] }], [5.34, 'hochSpeer', { o: [-.60, .95, 9.6] }], [5.52, 'stoesst', { o: [-.42, .30, 8.1] }, 'in'], [5.62, 'stoesst'], [5.92, 'stoesst', { o: [-.42, .40, 1.0] }, 'in'], [6.35, 'springt', { o: [1.7, 1.5, 1.8] }], [6.75, 'landet', { o: [3.2, 1.45, 0] }, 'in'], [7.7, 'landet'], [8.5, 'gerade'], [8.9, 'gerade', { d: PI * 1.5, geh: 1 }], [9.7, 'gerade', { o: [3.2, .52, 0], geh: 0 }], [9.95, 'faust'], [10.5, 'faust'], [11.1, 'gerade'], [13, 'gerade']],
      held: [[0, 'stand', { o: [3.6, -1.4, 0], d: PI }], [.75, 'stand'], [.95, 'beideHaende']].concat(nah ? [[1.15, 'beideHaende'], [1.35, 'zieht'], [1.60, 'tritt', { o: [1.9, -.5, .40] }, 'gerade'], [1.78, 'tritt', { o: [.62, -.12, .34] }, 'in'], [2.06, 'springt', { o: [1.8, -.7, .75] }, 'aus'], [2.32, 'duckt', { o: [2.4, -.9, 0] }, 'in']] : [[2.15, 'beideHaende'], [2.35, 'duckt', { o: [3.3, -1.3, 0] }]], [[2.45, 'duckt'], [2.72, 'duckt', { o: [.78, -.62, 0] }, 'gerade'], [2.92, 'haken', {}, 'in'], [3.2, 'haken'], [3.45, 'springt', { o: [.85, -.85, .4] }], [4.30, 'springt', { o: [1.05, -.75, 8.7] }, 'aus'], [4.60, 'laedt', { o: [1.10, -.75, 9.2] }], [5.34, 'laedt', { o: [1.10, -.75, 9.3] }], [5.52, 'faustRunter', { o: [.55, -.25, 8.0] }, 'in'], [5.62, 'faustRunter'], [5.92, 'faustRunter', { o: [.62, -.35, .9] }, 'in'], [6.35, 'springt', { o: [2.1, -1.4, 1.7] }], [6.70, 'landet', { o: [3.3, -1.45, 0] }, 'in'], [7.8, 'landet'], [8.6, 'gerade'], [8.9, 'gerade', { d: PI * .5, geh: 1 }], [9.7, 'gerade', { o: [3.2, -.52, 0], geh: 0 }], [9.95, 'faust'], [10.5, 'faust'], [11.1, 'gerade'], [13, 'gerade']]),
      boss: [[0, 'bossSteht', { o: [0, 0, 0], d: 0 }], [.45, 'bossBruellt'], [.62, 'taumelt', { o: [-.4, 0, 0], z: 1 }, 'aus'], [1.76, 'taumelt', { z: 1 }], [1.95, 'taumelt', { o: [-.75, 0, 0], z: 1 }, 'aus'], [2.70, 'taumelt', { o: [-.10, 0, 0], z: 1 }], [2.92, 'taumelt', { o: [0, 0, 0], z: 1 }], [3.10, 'bossLuft', { o: [0, 0, .9], z: 0 }, 'aus'], [3.75, 'bossLuft', { o: [0, 0, 5.6] }, 'gerade'], [4.45, 'bossLuft', { o: [0, 0, 7.3] }, 'aus'], [5.40, 'bossLuft', { o: [0, 0, 7.4], z: 1 }], [5.62, 'bossLuft', { o: [0, 0, 7.1], z: 1 }], [5.92, 'liegt', { o: [0, 0, 0], z: 1 }, 'in'], [7.0, 'liegt', { z: 1 }], [8.0, 'liegt', { z: 0 }], [13, 'liegt']],
      kamera: [[0, .62, [5.4, -.1, 1.10], [5.0, .1, 1.05], [.2, .55, 1.35], [0, .5, 1.35], 54, 50], [.62, 1.5, [2.3, -1.9, 1.15], [2.7, -2.2, 1.15], [-.3, 0, 1.45], [-.3, 0, 1.4], 42, 46], [1.5, 2.5, [1.3, -5.3, 1.15], [1.5, -4.9, 1.0], [1.2, 0, 1.25], [1.1, 0, 1.2], 48, 46], [2.5, 3.15, [3.6, -2.1, .34], [3.0, -1.9, .30], [.3, 0, 1.15], [.1, 0, 2.0], 52, 56], [3.15, 4.3, [2.9, -1.3, .30], [2.6, -1.1, .34], [.1, 0, 3.2], [.1, 0, 8.4], 58, 52], [4.3, 5.42, [5.4, -2.2, 8.3], [3.9, -4.6, 9.0], [.2, .1, 9.55], [.2, .1, 9.75], 50, 42], [5.42, 5.64, [3.0, -4.0, 8.6], [2.9, -3.7, 8.4], [.1, 0, 8.8], [.1, 0, 8.6], 46, 42], [5.64, 6.45, [5.2, -3.3, .62], [6.2, -3.9, 1.2], [0, 0, 4.6], [.4, 0, .7], 60, 56], [6.45, 7.75, [7.4, .3, .52], [6.9, .1, .75], [.4, 0, 1.0], [.6, 0, .9], 46, 42], [7.75, 9.0, [.2, .15, .36], [-.4, .1, .52], [3.2, 0, 1.18], [3.2, 0, 1.22], 56, 48], [9.0, 10.55, [6.3, .05, 1.36], [5.9, 0, 1.32], [3.2, 0, 1.2], [3.2, 0, 1.24], 36, 33], [10.55, 13.0, [6.6, -.35, .62], [6.1, -.30, .70], [3.2, -1.05, 1.22], [3.2, -1.0, 1.26], 42, 38]],
      treff: [[.02, 'spannung'], [.44, 'wurf'], [.62, 'speerImBoss'], [.98, 'heldGreift'], [1.78, nah ? 'trittTrifft' : 'nichts'], [2.92, 'haken'], [4.55, 'ladung'], [5.55, 'treffer'], [5.92, 'einschlag'], [6.72, 'lande'], [6.77, 'lande2'], [10.02, 'faeuste'], [10.2, 'ende']], tempo: [[2.90, .35], [3.06, 1], [4.30, .55], [5.36, 1], [5.55, .04], [5.558, .5], [5.66, 1], [5.92, .35], [6.15, .75], [6.75, 1]],
      titel: [[10.6, 2.0, (S) => S.helfer.name, 'kämpft jetzt an deiner Seite', 0]], text: [[0.0, .8, 'helfer', 2], [8.7, 1.5, 'helfer', 3]] }; }
  };
  const SPRUECHE = {
    ENFORCER: { text: 'Ihn hält keiner auf', boss: ['„Du stehst mir im Weg.“', '„Zeit zu schlafen, Kleiner.“'] }, SCHATTEN: { text: 'Man sieht ihn erst, wenn es zu spät ist', boss: ['„Du hättest wegsehen sollen.“', '„Ganz still jetzt.“'] },
    orkan: { rolle: 'Der Sturm', rede: { x: ['„Steh auf. Der Große gehört nicht dir allein.“', '„Zusammen?“', '„Jetzt!“', '„Nicht schlecht für jemanden, der an Fäden hängt.“'], kobalt: { 3: '„Nicht schlecht für einen Mann aus Blech.“' }, sehne: { 3: '„Nicht schlecht für jemanden mit einem Bogen.“' } } },
    sehne: { rolle: 'Die Bogenschützin', rede: { x: ['„Auf die Beine. Er blinzelt gleich.“', '„Links oder rechts?“', '„Halt ihn still!“', '„Du bist laut. Aber du triffst.“'] } }, held: ['„Zusammen.“']
  };

  window.CITY_FILM = function (T, o) {
    const p = o.player, G = o.enemies, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => Math.max(a, Math.min(b, v)), zu = () => Math.random() * 2 - 1, kreis = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const S = { an: null, zaehler: { szenen: 0, uebersprungen: 0, qte: 0 }, aus: null }, form = { in: (u) => u ** 2.1, aus: (u) => 1 - (1 - u) ** 3, gerade: (u) => u, '': (u) => u * u * (3 - 2 * u) };

    /* ---- Spuren auffuellen und dazwischen rechnen ---- */
    function fuelle(l) { let o_ = [0, 0, 0], d = 0, da = 1; return l.map(([t, n, w, e]) => { const q = Object.assign({}, H[n], w); if (w && w.o) o_ = w.o; if (w && w.d !== undefined) d = w.d; if (w && w.da !== undefined) da = w.da; q.o = o_; q.d = d; q.da = da; return { t, w: q, e: e || '' }; }); }
    function lage(L, t) {
      let i = 0; while (i < L.length - 2 && t >= L[i + 1].t) i++; const a = L[i], b = L[Math.min(i + 1, L.length - 1)], u = klemm(b.t > a.t ? (t - a.t) / (b.t - a.t) : 1, 0, 1), k = form[b.e](u), P = {}; for (const n of ['h', 's', 'k', 'hl', 'hr', 'fl', 'fr', 'o']) P[n] = a.w[n].map((x, j) => x + (b.w[n][j] - x) * k); P.kopf = P.k; for (const n of ['b', 'd', 'geh', 'z']) P[n] = a.w[n] + (b.w[n] - a.w[n]) * k; P.da = a.w.da; return P;
    }
    const boden = (F, x, z) => { const y = o.boden(x, z, F.O.y + .7); return Math.abs(y - F.O.y) < .6 ? y : F.O.y; };
    function welt(F, q, v) { v = v || V(); const x = F.O.x + F.f.x * q[0] + F.l.x * q[1], z = F.O.z + F.f.z * q[0] + F.l.z * q[1]; return v.set(x, F.O.y + q[2], z); }
    function stell(F, n) { const A = F.A[n], P = lage(A.L, F.t), v = welt(F, P.o, V()); v.y = boden(F, v.x, v.z) + P.o[2]; if (A.v) A.weg += Math.hypot(v.x - A.v.x, v.z - A.v.z); A.v = v; A.y = F.y + P.d; A.P = P; if (P.geh > .02) { const ph = A.weg / A.g * 2.9, s = Math.sin(ph), c = Math.cos(ph), g = P.geh; P.fl = [s * .34 * g, .13, .10 + Math.max(0, c) * .14 * g, Math.max(0, -s) * .5 * g]; P.fr = [-s * .34 * g, -.13, .10 + Math.max(0, -c) * .14 * g, Math.max(0, s) * .5 * g]; P.hl[0] -= s * .16 * g; P.hr[0] += s * .16 * g; P.h[2] += Math.abs(c) * .02 * g; } if (P.z > .05) { const r = .035 * P.z; for (const q of [P.hl, P.hr]) for (let i = 0; i < 3; i++) q[i] += zu() * r; P.k = P.kopf = [P.kopf[0] + zu() * .12 * P.z, P.kopf[1] + zu() * .12 * P.z]; } return A; }
    const setz = (A) => { if (!A.vis || !A.v) return; A.vis.marionette(A.P, A.v, A.y, A.g); if (A.P.da < .5) A.vis.root.visible = false; };

    /* ---- Freier Platz: gerade Strecke mit Rand zu beiden Seiten ---- */
    function platz(mitte, von, bis) {
      const pruef = (O, f) => { const l = V(f.z, 0, -f.x), a = V(O.x + f.x * von, O.y, O.z + f.z * von), b = V(O.x + f.x * bis, O.y, O.z + f.z * bis); for (const s of [0, 1.6, -1.6, 3.4, -3.4]) { const A = V(a.x + l.x * s, a.y, a.z + l.z * s), B = V(b.x + l.x * s, b.y, b.z + l.z * s); if (o.weg(A, B, .35, 1.6) < .98) return s ? Math.abs(s) : 0; } for (const u of [von, 0, bis]) if (Math.abs(o.boden(O.x + f.x * u, O.z + f.z * u, O.y + .7) - O.y) > .45) return 0; return 6; };
      const d0 = Math.atan2(p.pos.x - mitte.x, p.pos.z - mitte.z); let best = null, bw = -1; for (const r of [0, 2, 4, 7, 10, 14, 18, 24]) { for (let i = 0; i < (r ? 10 : 1); i++) { const w = i * .628, x = mitte.x + Math.sin(w) * r, z = mitte.z + Math.cos(w) * r; if (!o.tauglich(x, z)) continue; const O = V(x, o.boden(x, z, mitte.y + 1), z); if (Math.abs(O.y - mitte.y) > 1) continue; for (let k = 0; k < 8; k++) { const y = d0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * PI / 4, f = V(Math.sin(y), 0, Math.cos(y)), g = pruef(O, f) - r * .06 - k * .02; if (g > bw) { bw = g; best = { O, f, y }; } } } if (bw > 5) break; }
      return bw > 1 ? best : null;
    }

    /* ---- Bild: Balken, Titel, Text, Blitz ---- */
    let dom = null; function bild() {
      if (dom || typeof document === 'undefined') return dom; const e = document.createElement('div'); e.id = 'film'; e.innerHTML = '<i class="oben"></i><i class="unten"></i><div class="blitz"></div><div class="titel"><strong></strong><span></span></div><p class="rede"><b></b><span></span></p><em>Leertaste: überspringen</em><div class="qte"><kbd>C</kbd><span>Jetzt!</span></div>'; document.body.appendChild(e);
      const q = (s) => e.querySelector(s); dom = { e, titel: q('.titel'), gross: q('.titel strong'), klein: q('.titel span'), rede: q('.rede'), wer: q('.rede b'), was: q('.rede span'), blitz: q('.blitz'), qte: q('.qte') }; e.addEventListener('pointerdown', () => S.taste('Tipp')); return dom;
    }
    function zeigDom(an) { const d = bild(); if (d) { d.e.className = an ? 'an' : ''; d.titel.className = 'titel'; d.rede.className = 'rede'; d.qte.className = 'qte'; } if (typeof document !== 'undefined') document.body.classList.toggle('filmt', !!an); }
    function blitzBild(art) { const d = bild(); if (!d) return; d.blitz.className = 'blitz'; void d.blitz.offsetWidth; d.blitz.className = 'blitz ' + art; }

    /* ---- Klang: ein paar Toene, die Spannung machen ---- */
    const X = o.SFX, klang = {
      spannung() { X.tone(55, 2.6, 'sawtooth', .07, 1.25); X.tone(82, 2.6, 'sawtooth', .04, 1.25); X.noise(2.2, .05, 0, { tp: 500 }); }, stampf(k) { X.tone(58, .34, 'sine', .22 + k, .5); X.noise(.18, .12, 0, { tp: 420 }); }, wucht() { X.tone(44, .9, 'sine', .36, .5); X.noise(.6, .32, 0, { tp: 700 }); X.noise(.12, .22, 2400); },
      bruellt() { X.tone(120, .9, 'sawtooth', .13, .6); X.tone(87, .9, 'sawtooth', .12, .7); X.noise(.8, .10, 0, { tp: 900 }); }, held() { for (const [f, b] of [[110, 0], [165, .02], [220, .04], [330, .10]]) X.tone(f, 1.6, 'sawtooth', .045, 1.0, { bei: b }); X.tone(660, 1.2, 'sine', .04, 1, { bei: .12 }); }, ladung() { X.tone(140, 1.1, 'sawtooth', .06, 5); X.noise(1.0, .06, 0, { tp: 2600 }); }, ton(f) { X.tone(f, .16, 'triangle', .09, 1.2); }
    };

    /* ======================= Was in den Szenen geschieht ======================= */
    const kn = (A, n) => { const b = A.vis && A.vis.knochen && A.vis.knochen[n]; return b ? b.getWorldPosition(V()) : V(A.v.x, A.v.y + 1.2, A.v.z); };
    const brust = (F) => { const v = kn(F.A.boss, 'spine2'); return v; };
    function funkt(F, a, b, r, d, n) { if (F.K && F.K.blitz) F.K.blitz(a, b, r || .06, d || .2, n || 1, 1.2); }
    const WIRKT = {
      nichts() {}, spannung() { klang.spannung(); }, stampf(F, k) { const v = kn(F.A.boss, Math.random() < .5 ? 'leftfoot' : 'rightfoot'); v.y = F.O.y; o.staub(v, .8); o.ruck(k); klang.stampf(k); },
      erde(F, k) { const a = kn(F.A.boss, 'lefthand').lerp(kn(F.A.boss, 'righthand'), .5); a.y = F.O.y; o.bruch(a, k); o.staub(a, 2.6); o.ring(a, 6, 0xffb070); o.ruck(.5); klang.wucht(); }, bruellt(F) { klang.bruellt(); o.ruck(.12); },
      hieb(F) { const v = kn(F.A.held, 'spine2'); o.funken(v, 1.8, 0xffd9a0); o.ruck(.34); klang.wucht(); blitzBild('weiss kurz'); }, aufprall(F) { o.staub(F.A.held.v, 2); o.ruck(.2); klang.stampf(.2); },
      rettung(F) { const m = brust(F); blitzBild('weiss'); F.speer.wo = 'boss'; o.ruck(.42); klang.wucht(); if (F.stil.rettung) F.stil.rettung(F, m); },
      himmel(F) { if (F.stil.himmel) F.stil.himmel(F, welt(F, [3.7, 0, .3])); }, landung(F) { const v = F.A.helfer.v.clone(); o.bruch(v, 1.05); o.staub(v, 3); o.ruck(.46); klang.wucht(); klang.held(); if (F.stil.landung) F.stil.landung(F, v); blitzBild('weiss kurz'); },
      zurueck(F) { if (F.stil.waffe) { F.speer.wo = 'zurueck'; F.speer.t = 0; F.speer.von = F.speer.pos.clone(); } }, hand(F) { klang.ton(330); }, bereit(F) { klang.held(); },
      wurf(F) { F.speer.wo = 'hin'; F.speer.t = 0; F.speer.von = F.speer.pos.clone(); X.noise(.18, .12, 1800); if (F.stil.wurf) F.stil.wurf(F, brust(F)); }, speerImBoss(F) { F.speer.wo = 'boss'; const m = brust(F); o.funken(m, 1.6, 0xd9ccff); o.ruck(.3); klang.wucht(); if (F.stil.treffer) F.stil.treffer(F, m); },
      heldGreift(F) { const id = F.heldId, m = brust(F); if (id === 'haupt') { X.web && X.web(); for (const h of ['L', 'R']) o.faden(o.hand(V(), h), m.clone().add(V(0, h === 'L' ? .15 : -.1, 0)), h, true); } else if (id === 'sehne') { for (let i = 0; i < 4; i++) o.spaeter(i * .22, () => { const K = o.kraft('sehne'); if (K && K.pfeil) K.pfeil(o.hand(V(), 'L'), brust(F), { dmg: 0, tempo: 60, fall: 0, treffer: () => {} }); o.funken(brust(F), 1, 0xc8ff80); klang.stampf(.05); }); } F.greift = id === 'kobalt' ? 1.15 : 0; },
      trittTrifft(F) { const m = brust(F); o.funken(m, 2, 0xfff0c0); o.ruck(.3); klang.wucht(); }, haken(F) { const m = kn(F.A.boss, 'head'); o.funken(m, 2.4, 0xffe0a0); o.ruck(.5); klang.wucht(); blitzBild('weiss kurz'); o.staub(F.A.boss.v, 2); o.ring(F.A.boss.v, 5, 0xffe0b0); },
      ladung(F) { klang.ladung(); if (F.stil.waffe) F.speer.wo = 'zurueck', F.speer.t = 0, F.speer.von = F.speer.pos.clone(); if (F.stil.ladung) F.stil.ladung(F); },
      treffer(F) { blitzBild('comic'); const m = brust(F); klang.wucht(); klang.wucht(); o.ruck(.5); o.funken(m, 3, 0xffffff); if (F.stil.schluss) F.stil.schluss(F, m); },
      einschlag(F) { const v = F.A.boss.v.clone(); v.y = F.O.y; blitzBild('weiss'); for (const r of [1.5, .9]) o.bruch(v, r); for (let i = 0; i < 5; i++) o.staub(V(v.x + zu() * 2.4, v.y, v.z + zu() * 2.4), 3.2); o.ring(v, 14, 0xffe0b0); o.ring(v, 8, 0xffffff); o.ruck(.75); klang.wucht(); klang.wucht(); if (F.stil.einschlag) F.stil.einschlag(F, v); o.alarm(v); },
      lande(F) { o.staub(F.A.held.v, 1.1); o.ruck(.14); klang.stampf(.12); }, lande2(F) { o.staub(F.A.helfer.v, 1.1); o.ruck(.12); klang.stampf(.12); }, faeuste(F) { const m = kn(F.A.held, 'righthand').lerp(kn(F.A.helfer, 'righthand'), .5); o.funken(m, .7, 0xffffff); klang.ton(440); klang.stampf(.05); if (F.stil.faust) F.stil.faust(F, m); }, ende() { klang.held(); }
    };
    /* Je Helfer das eigene Bild: Orkan mit Blitz und Speer, Sehne mit Pfeilen und Rauch */
    const STILE = {
      orkan: { waffe: true,
        rettung(F, m) { F.K.blitz(V(m.x + F.f.x * 26, m.y + 22, m.z + F.f.z * 26), m, .30, .34, 4, .8); F.K.A.kugel(m, 2.6, 1); F.K.A.spritzer(m, 26, 10); }, himmel(F, v) { F.K.vomHimmel(v, 0, null); F.K.blitz(V(v.x - 4, v.y + 46, v.z + 3), v, .40, .5, 6, .75); }, landung(F, v) { F.K.blitz(V(v.x + 5, v.y + 46, v.z - 2), v, .36, .45, 5, .75); F.K.vomHimmel(V(v.x, v.y + .3, v.z), 0, null); F.K.A.welle(v, 9, .8); for (let i = 0; i < 7; i++) { const w = i * .9; F.K.blitz(V(v.x, v.y + .5, v.z), V(v.x + Math.cos(w) * 3.4, v.y + .1, v.z + Math.sin(w) * 3.4), .07, .34, 1, 1.4); } },
        treffer(F, m) { F.K.vomHimmel(m, 0, null); }, ladung(F) { F.blitzt = 1; }, schluss(F, m) { F.blitzt = 0; F.K.blitz(V(m.x + 2, m.y + 40, m.z - 2), m, .55, .6, 6, .6); F.K.blitz(V(m.x - 3, m.y + 38, m.z + 2), m, .30, .5, 4, .9); F.K.A.kugel(m, 4.4, 1); F.K.A.spritzer(m, 40, 16, .07); }, einschlag(F, v) { for (let i = 0; i < 4; i++) { const w = i * 1.57 + .4, q = V(v.x + Math.cos(w) * 2.6, v.y, v.z + Math.sin(w) * 2.6); F.K.blitz(V(q.x + zu() * 3, q.y + 44, q.z + zu() * 3), q, .26, .45, 4, .8); } F.K.A.kugel(V(v.x, v.y + .8, v.z), 5, .9); F.K.A.welle(v, 16, 1.0); }, faust(F, m) { for (let i = 0; i < 5; i++) F.K.blitz(m, V(m.x + zu() * .5, m.y + zu() * .5, m.z + zu() * .5), .02, .25, 0, 1.8); } },
      sehne: { waffe: false,
        rettung(F, m) { const H_ = F.K.helferin; if (H_) H_.schuss(V(m.x + F.f.x * 16 + F.l.x * 6, m.y + 9, m.z + F.f.z * 16 + F.l.z * 6), F.boss, () => {}, true); F.K.A.kugel(m, 2.2, 1); F.K.A.spritzer(m, 20, 9); }, himmel(F, v) { if (F.K.helferin) F.K.helferin.auftritt(v); }, landung(F, v) { F.K.A.welle(v, 7, .7); F.K.A.kugel(V(v.x, v.y + 1, v.z), 1.8, .7); }, wurf(F, m) { if (F.K.helferin) F.K.helferin.schuss(kn(F.A.helfer, 'lefthand'), F.boss, () => {}, true); }, treffer(F, m) { F.K.A.kugel(m, 2, .9); F.K.A.spritzer(m, 14, 8); },
        ladung(F) { F.blitzt = 2; }, schluss(F, m) { F.blitzt = 0; if (F.K.helferin) F.K.helferin.finale(m, V(m.x, F.O.y, m.z)); F.K.A.kugel(m, 4, 1); F.K.A.spritzer(m, 40, 15, .07); }, einschlag(F, v) { F.K.A.welle(v, 14, 1); F.K.A.kugel(V(v.x, v.y + .8, v.z), 4.4, .9); }, faust() {} }
    };

    /* ---- Der Speer des Helfers ---- */
    const hoch = V(0, 1, 0), tq = new T.Quaternion(), tv = V();
    function speerTakt(F, dt) {
      const s = F.speer; if (!s.m) return; const A = F.A.helfer; s.t += dt; const h = kn(A, 'righthand'), da = !!A && A.P.da > .5; s.m.visible = true; let r = tv;
      if (s.wo === 'boss') { const m = brust(F); r.copy(F.f).multiplyScalar(-1); r.y = -.35; r.normalize(); s.pos.copy(m).addScaledVector(r, -.62); }
      else if (s.wo === 'zurueck' || s.wo === 'hin') { const u = klemm(s.t / (s.wo === 'hin' ? .18 : .34), 0, 1), z = s.wo === 'hin' ? brust(F) : h; r.copy(z).sub(s.von); if (s.wo === 'zurueck') r.multiplyScalar(-1); r.normalize(); s.pos.copy(s.von).lerp(z, u); if (u >= 1 && s.wo === 'zurueck') { s.wo = 'hand'; if (F.K.A) F.K.A.kugel(h, .8, .7); } }
      else { const e = kn(A, 'rightforearm'), art = A.P.b > .5; r.copy(h).sub(e).normalize(); const y = A.y, f = V(Math.sin(y), 0, Math.cos(y)); if (art) { r.copy(f).multiplyScalar(.45 + (F.t < 5.4 ? -.45 : 0)); r.y = F.t < 5.4 && F.art === 'finale' ? 1 : -.9; } else if (F.art === 'finale' && F.t < .5) r.copy(f).setY(.05); else r.lerp(V(f.x * .25, 1, f.z * .25), .8); r.normalize(); s.pos.copy(h); s.m.visible = da; }
      tq.setFromUnitVectors(hoch, r); s.m.quaternion.slerp(tq, s.neu ? 1 - Math.exp(-dt * 24) : 1); s.neu = true; s.m.position.copy(s.pos);
    }

    /* ======================= Ablauf ======================= */
    S.moeglich = () => !S.an && !p.dead && !o.drinnen() && o.held() && o.held().marionette && !o.held().procedural;
    S.spiele = function (art, w) {
      if (!S.moeglich() || !w.boss || w.boss.dead || !w.boss.visual || !w.boss.visual.marionette) return false; const id = w.helfer, hv = id ? w.figur : null; if (art !== 'auftritt' && (!hv || !hv.marionette)) return false;
      const F = { art, t: 0, boss: w.boss, bossName: w.boss.bossName || 'BOSS', heldId: o.heldId(), nach: w.nach, i: 0, ti: 0, xi: 0, geschafft: false }, sp = SPRUECHE[F.bossName] || { text: '', boss: ['', ''] }; F.bossText = sp.text; F.sp = sp; if (id) { const s = SPRUECHE[id]; F.helfer = { id, name: o.name(id), rolle: s.rolle, farbe: o.farbe(id), rede: s.rede }; F.K = o.kraft(id); F.stil = STILE[id] || STILE.orkan; } else F.stil = {};
      const B = F.B = BUCH[art](F), P = platz(w.boss.pos, B.platz[0], B.platz[1]); if (!P) return false; F.O = P.O; F.f = P.f; F.y = P.y; F.l = V(P.f.z, 0, -P.f.x); B.treff.sort((a, b) => a[0] - b[0]);
      const g = (w.boss.typ && w.boss.typ.groesse) || 1; F.A = { boss: { vis: w.boss.visual, L: fuelle(B.boss), g, weg: 0 }, held: { vis: o.held(), L: fuelle(B.held), g: 1, weg: 0 } }; if (hv) F.A.helfer = { vis: hv, L: fuelle(B.helfer), g: 1, weg: 0 };
      F.speer = { wo: art === 'ankunft' ? 'fern' : 'hand', t: 0, pos: V(0, -50, 0), von: V(), m: null }; if (F.stil.waffe && F.K.speerBauen) { F.speer.m = F.K.speerBauen(); F.speer.m.visible = false; F.K.A.g.add(F.speer.m); }
      if (F.K) F.K.helfer = true; for (const e of G) if (!e.dead) { e.film = true; o.brichAb(e); e.vel.set(0, 0, 0); } w.boss.iFrames = 0; p.attack = null; p.attackBuffer = null; p.vel.set(0, 0, 0); p.zip = null; if (o.held().brichOneShot) o.held().brichOneShot(.05); if (o.beginnt) o.beginnt(); F.fovAlt = 0; S.an = F; S.zaehler.szenen++; S.aus = null; zeigDom(true); blitzBild('schwarz'); return true;
    };
    S.taste = function (code) { const F = S.an; if (!F) return false; const q = F.B.qte; if (q && F.t > q[0] - .05 && F.t < q[1] && !F.geschafft) { if (code !== 'Space' && code !== 'Escape') { F.geschafft = true; S.zaehler.qte++; klang.ton(880); klang.ton(1320); blitzBild('gold'); if (dom) dom.qte.className = 'qte'; return true; } } if ((code === 'Space' || code === 'Enter') && F.t > .5) { S.zaehler.uebersprungen++; schluss(F, true); } return true; };
    function schluss(F, frueh) {
      if (S.an !== F) return; F.t = F.B.dauer; for (const n in F.A) stell(F, n); const h = F.A.held, b = F.A.boss, e = F.boss; p.pos.copy(h.v); p.pos.y = o.boden(p.pos.x, p.pos.z, p.pos.y + .6); p.facing = kreis(h.y); p.vel.set(0, 0, 0); p.state = 'ground'; p.onGround = true; p.jumps = 0; p.iFrames = 1.2; p.attackCd = .15; e.pos.copy(b.v); e.pos.y = o.boden(e.pos.x, e.pos.z, e.pos.y + .6); e.facing = kreis(b.y); e.vel.set(0, 0, 0); e.staggerT = F.art === 'finale' ? 0 : .5; e.attackCd = Math.max(e.attackCd || 0, 1.0);
      let i = 0; for (const q of G) { q.film = false; if (q !== e && !q.dead && q.pos.distanceTo(F.O) < 7) { const w = F.y + 2.2 + i++ * .8, x = F.O.x + Math.sin(w) * 9, z = F.O.z + Math.cos(w) * 9; if (o.tauglich(x, z)) q.pos.set(x, o.boden(x, z, F.O.y + 1), z); } } if (F.speer.m) { F.speer.m.visible = false; if (F.speer.m.parent) F.speer.m.parent.remove(F.speer.m); } if (F.K) F.K.helfer = false; const hv = F.A.helfer; if (hv && hv.vis) { hv.vis.root.visible = true; }
      S.an = null; S.aus = frueh ? null : { t: 0, pos: F.kp && F.kp.clone(), blick: F.kq && F.kq.clone(), fov: F.fov || 50 }; zeigDom(false); if (F.nach) F.nach({ helferOrt: hv ? hv.v.clone() : null, helferBlick: hv ? kreis(hv.y) : 0, geschafft: F.geschafft, frueh: !!frueh });
    }
    S.brichAb = () => { if (S.an) schluss(S.an, true); };

    /* ---- je Spielschritt ---- */
    S.schritt = function (dt) {
      const F = S.an; if (!F) return false; if (p.dead || F.boss.dead || G.indexOf(F.boss) < 0) { schluss(F, true); return false; } let m = 1; for (const [t, k] of F.B.tempo || []) if (F.t >= t) m = k; F.tempo = m; F.t += dt * m;
      for (const n in F.A) stell(F, n); const h = F.A.held; p.pos.set(h.v.x, Math.max(o.boden(h.v.x, h.v.z, F.O.y + .7), h.v.y), h.v.z); p.facing = kreis(h.y); p.vel.set(0, 0, 0); p.onGround = h.v.y < F.O.y + .5; p.state = p.onGround ? 'ground' : 'air'; p.iFrames = 1; p.jumps = 0; p.regenCd = Math.max(p.regenCd || 0, .5); return true;
    };
    S.poseHeld = function (v) { const F = S.an; if (!F) return; F.A.held.vis = v; setz(F.A.held); };
    S.stelleFeind = function (e) { const F = S.an; if (!F) return false; if (e !== F.boss) { e.visual.root.visible = false; if (e.hpBar) e.hpBar.g.visible = false; return true; } const A = F.A.boss; if (!A.v) stell(F, 'boss'); e.pos.set(A.v.x, Math.max(F.O.y, A.v.y), A.v.z); e.vel.set(0, 0, 0); e.facing = kreis(A.y); e.onGround = true; setz(A); return true; };
    /* nach allen Figuren: Helfer, Ereignisse, Funken, Texte */
    S.takt = function (dt, leute, wagen) {
      const F = S.an; if (!F || !F.A.held.P) return; const fd = dt * (F.tempo || 1); if (F.A.helfer) setz(F.A.helfer); speerTakt(F, fd);
      while (F.i < F.B.treff.length && F.B.treff[F.i][0] <= F.t) { const [, art, w] = F.B.treff[F.i++]; WIRKT[art](F, w); if (S.an !== F) return; }
      if (F.A.boss.P.z > .3 && F.K && F.K.blitz && F.stil.waffe && Math.random() < .5) { const l = ['head', 'lefthand', 'righthand', 'hips', 'leftfoot', 'rightfoot', 'spine2'], a = kn(F.A.boss, l[Math.floor(Math.random() * 7)]), b = kn(F.A.boss, l[Math.floor(Math.random() * 7)]); funkt(F, a, b.add(tv.set(zu() * .3, zu() * .3, zu() * .3)), .035, .14, 0); }
      if (F.greift > 0) { F.greift -= fd; const K = o.kraft('kobalt'); if (K) { K.fremdT = .06; K.fremdOrt = (K.fremdOrt || V()).copy(brust(F)); } if (Math.random() < .5) o.funken(brust(F), .9, 0xffb35a); o.ruck(.05); }
      if (F.blitzt === 1 && F.speer.m && Math.random() < .7) { const s = F.speer.pos.clone(); s.y += 1.2; F.K.blitz(V(s.x + zu() * 9, s.y + 34, s.z + zu() * 9), s, .12 + Math.random() * .14, .22, 3, 1); F.K.A.spritzer(s, 3, 5); const h = kn(F.A.held, 'righthand'); F.K.blitz(s, h, .05, .16, 1, 1.4); o.funken(h, .5, 0xffffff); } else if (F.blitzt === 2 && Math.random() < .5) { F.K.A.spritzer(kn(F.A.helfer, 'lefthand'), 2, 4); o.funken(kn(F.A.held, 'righthand'), .5, 0xffffff); }
      const O = F.O; if (leute) for (const c of leute) if (c.visual && c.visual.root && c.visual.root.visible && Math.abs(c.pos.x - O.x) < 13 && Math.abs(c.pos.z - O.z) < 13) { const x = c.pos.x - O.x, z = c.pos.z - O.z, v = x * F.f.x + z * F.f.z, q = x * F.l.x + z * F.l.z; if (v > F.B.platz[0] - 3 && v < F.B.platz[1] + 3 && Math.abs(q) < 6.2) c.visual.root.visible = false; }
      if (!F.wagen) { F.wagen = []; if (wagen) for (const c of wagen) if (c.mesh && c.mesh.visible && c.mesh.position.distanceTo(O) < 13) { const x = c.mesh.position.x - O.x, z = c.mesh.position.z - O.z, v = x * F.f.x + z * F.f.z, q = x * F.l.x + z * F.l.z; if (v > F.B.platz[0] - 3 && v < F.B.platz[1] + 4 && Math.abs(q) < 6.5) F.wagen.push(c); } } for (const c of F.wagen) c.mesh.visible = false;
      textTakt(F); if (F.t >= F.B.dauer) schluss(F, false);
    };
    function textTakt(F) {
      const d = bild(); if (!d) return; let r = null; for (const q of F.B.text || []) if (F.t >= q[0] && F.t < q[0] + q[1]) r = q; if (r !== F.rede) { F.rede = r; if (r) { const [, , wer, i] = r; let n, f, t; if (wer === 'boss') { n = F.bossName; f = FARBE.boss; t = F.sp.boss[i]; } else if (wer === 'held') { n = o.name(F.heldId); f = FARBE.held; t = SPRUECHE.held[i]; } else { n = F.helfer.name; f = F.helfer.farbe; const e = F.helfer.rede[F.heldId]; t = e && e[i] || F.helfer.rede.x[i]; } d.wer.textContent = n; d.wer.style.color = f; d.was.textContent = t || ''; d.rede.className = t ? 'rede an' : 'rede'; } else d.rede.className = 'rede'; }
      let k = null; for (const q of F.B.titel || []) if (F.t >= q[0] && F.t < q[0] + q[1]) k = q; if (k !== F.titel) { F.titel = k; if (k) { const w = (x) => typeof x === 'function' ? x(F) : x; d.gross.textContent = w(k[2]); d.klein.textContent = w(k[3]); d.titel.style.setProperty('--ton', k[4] || F.helfer && F.helfer.farbe || '#fff'); d.titel.className = 'titel an'; } else d.titel.className = 'titel'; }
      const q = F.B.qte, an = q && !F.geschafft && F.t > q[0] && F.t < q[1] - .06; if (an !== F.qteAn) { F.qteAn = an; d.qte.className = an ? 'qte an' : 'qte'; }
    }

    /* ---- Kamera ---- */
    const kp = V(), kz = V(), M = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
    S.kamera = function (cam, begrenze, dt) {
      const F = S.an; if (F && !F.A.held.P) return; if (!F) { const A = S.aus; if (!A || !A.pos) return; A.t += dt / .7; if (A.t >= 1) { S.aus = null; return; } const u = A.t * A.t * (3 - 2 * A.t); q2.copy(cam.quaternion); kp.copy(cam.position); cam.position.lerpVectors(A.pos, kp, u); q1.copy(A.blick).slerp(q2, u); cam.quaternion.copy(q1); cam.fov = A.fov + (cam.fov - A.fov) * u; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return; }
      let K = F.B.kamera[0]; for (const k of F.B.kamera) if (F.t >= k[0]) K = k;
      /* Steht etwas im Weg, filmt die Einstellung von der anderen Seite. */
      if (F.schnitt !== K) { F.schnitt = K; const frei = (s) => { let f = 1; for (const [a, b] of [[2, 4], [3, 5]]) f = Math.min(f, begrenze(welt(F, [K[b][0], K[b][1] * s, K[b][2]], V()), welt(F, [K[a][0], K[a][1] * s, K[a][2]], V()))); return f; }, r = frei(1); F.frei = r; F.spiegel = 1; if (r < .8) { const l = frei(-1); if (l > r + .1) { F.spiegel = -1; F.frei = l; } } }
      const u = klemm((F.t - K[0]) / (K[1] - K[0]), 0, 1), w = u * (2 - u) * .6 + u * .4, m = (a, b) => [0, 1, 2].map((i) => (a[i] + (b[i] - a[i]) * w) * (i === 1 ? F.spiegel : 1)); welt(F, m(K[2], K[3]), kp); welt(F, m(K[4], K[5]), kz);
      const wa = .012, t = F.t * 2.1; kp.x += Math.sin(t) * wa; kp.y += Math.sin(t * 1.3 + 1) * wa; if (F.frei > .45 || o.imHaus(kp.x, kp.z)) begrenze(kz.clone(), kp); const y = o.boden(kp.x, kp.z, kp.y + .5) + .14; if (kp.y < y) kp.y = y;
      const s = o.wackeln(); if (s > 0) { kp.x += zu() * s * .22; kp.y += zu() * s * .22; kp.z += zu() * s * .22; } cam.position.copy(kp); M.lookAt(kp, kz, hoch); cam.quaternion.setFromRotationMatrix(M); F.fov = K[6] + (K[7] - K[6]) * w; cam.fov = F.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); F.kp = cam.position; F.kq = cam.quaternion;
    };
    S.BUCH = BUCH; S.HALTUNG = H; return S;
  };
})();
