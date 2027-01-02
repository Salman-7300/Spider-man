/* ======================= BASALT =======================
   Der Steinbrucharbeiter, dem Basaltsaeulen aus Schultern und Armen wachsen.
   Er schwingt nicht und fliegt nicht: er springt, wirft und schlaegt zu.

     Leertaste halten   Kraft sammeln, loslassen: Riesensprung in Blickrichtung
     Klick   schwere Faeuste, jeder vierte Schlag stoesst eine Saeule aus dem
             Boden. Auf Abstand rammt er mit der Schulter in den Gegner
     Q       Steinwurf: antippen klein, halten gross
     E       packen: Gegner fliegen in andere Gegner, geparkte Autos hebt er
             ueber den Kopf, sonst bricht er einen Block aus dem Boden.
             Noch einmal E, Q oder Klick: werfen
     G       Bodenschlag, eine Reihe Saeulen nach vorn. In der Luft: Einschlag
     T       Erdbeben: drei Ringe aus Saeulen
     V       Riesensprung mit voller Kraft aus dem Stand
     An Waenden haelt er sich mit den Haenden fest und klettert.             */
(function () {
  'use strict';
  const W = { sprung: { lade: .75, hochMin: 12, hoch: 37, vorMin: 8, vor: 30, fall: 27 }, landung: { dmg: 16, weit: 4.2 }, sturz: { dmg: 58, weit: 7.6, tempo: 58 }, stein: { cd: .42, lade: .85, dmg: 20, voll: 72, tempo: 44, weit: 60 }, packen: { weit: 3.5, dmg: 30 }, wagen: { dmg: 105, weit: 6.2, tempo: 31 }, block: { dmg: 74, weit: 4.4, cd: 2.6 }, reihe: { dmg: 40, zahl: 8, cd: 3.0 }, beben: { dmg: 40, cd: 22, weit: 13 }, saeule: { dmg: 98, weit: 3.6 }, berg: { dmg: 92, weit: 11 }, ramme: { cd: 1.3, weit: 14, tempo: 21, dmg: 34 } };
  const GLUT = 0xff8a3a;

  window.CITY_BASALT = function (T, o) {
    const p = o.player, G = o.enemies, A = window.CITY_KRAFT(T, o, { name: 'Basalt', hell: 0xffb07a, tief: 0xc2461a, teilchen: 340 }), V = A.V, klemm = A.klemm, zu = A.zu, g = A.g, S = o.SFX;
    const K = { flug: false, A, W, laden: -1, steinCd: 0, steinT: -1, blockCd: 0, reiheCd: 0, bebenCd: 0, rammeCd: 0, sturz: false, berg: null, traegt: null, griff: null, ramme: null, ein: 0, haut: 0, hautT: 0, zaehler: { sprung: 0, landung: 0, sturz: 0, stein: 0, treffer: 0, wagen: 0, block: 0, geworfen: 0, saeulen: 0, beben: 0, reihe: 0, ramme: 0, berg: 0 } };
    const tmp = V(), tmp2 = V(), hoch = V(0, 1, 0), an = () => o.ist() && !p.dead, handOrt = (h) => o.hand(V(), h || 'R');
    const roh = (m) => { m.defines = Object.assign(m.defines || {}, { GLANZ_ROH: '' }); return m; };

    /* ======================= Saeulen =======================
       Gewachsene Basaltbuendel, Brocken und Bodenrisse kommen aus fels.js. */
    const FE = window.CITY_FELS(T, { gruppe: g, kamera: o.kamera, boden: o.boden, staub: o.staub }); K.fels = FE;
    const saeule = (x, y, z, h, w) => { K.zaehler.saeulen++; return FE.pfeiler(x, y, z, h, w); };
    K.saeule = saeule;
    K.wall = [];
    // Das ganze Flugsegment prüfen, damit schnelle Geschosse nicht hindurchspringen.
    K.blockt = (a,b) => {
      if (!K.wall.length) return false;
      const dx=b.x-a.x, dz=b.z-a.z, l=dx*dx+dz*dz;
      for (const s of K.wall) {
        if (s.t < .095 || s.t > s.d-.1) continue;
        const u=klemm(((s.x-a.x)*dx+(s.z-a.z)*dz)/(l||1),0,1);
        const x=a.x+u*dx, y=a.y+(b.y-a.y)*u, z=a.z+u*dz;
        if (y<s.y || y>s.y+s.h || (s.x-x)**2+(s.z-z)**2>s.r*s.r*.238) continue;
        FE.brocken(V(x,y,z),4,3,.07);
        K.zaehler.geblockt=(K.zaehler.geblockt||0)+1;
        return true;
      }
      return false;
    };
    /* Ein Ring aus Pfeilern, leicht nach aussen geneigt */
    function ring(m, r, zahl, h, warte, dauer) { const w0 = Math.random() * 6.28; for (let i = 0; i < zahl; i++) { const w = w0 + i / zahl * 6.28 + zu() * .08, rr = r + zu() * .35, x = m.x + Math.cos(w) * rr, z = m.z + Math.sin(w) * rr, y = o.boden(x, z, m.y + .8); if (Math.abs(y - m.y) > 1.4) continue; saeule(x, y, z, h * (.65 + Math.random() * .6), { r: .55 + Math.random() * .45, warte: warte + Math.random() * .05, dauer: dauer || 1.5, kx: Math.cos(w) * .30, kz: Math.sin(w) * .30 }); } }
    K.ring = ring;

    /* ======================= Brocken ======================= */
    const brocken = (gross) => { const m = FE.klotz(gross); if (gross) m.scale.setScalar(.60); g.add(m); return m; };
    const wuerfe = []; for (let i = 0; i < 9; i++) wuerfe.push({ m: brocken(false), z: 'frei', t: 0, pos: V(), v: V() }); const grosser = brocken(true);
    let wn = 0; const freierWurf = () => wuerfe.find((q) => q.z === 'frei') || wuerfe[wn++ % wuerfe.length];

    /* ======================= Gesten =======================
       Er erschafft den Stein mit dem Koerper: greift hinein, hebt an, schlaegt zu.
       Vorher stand er fuer jede Kraft im selben Stampfer da. [vorn, links, hoch] */
    const ST = { b: 0, h: [0, 0, .86, .10, 0, 0], s: [.10, 0, 0], kopf: [-.05, 0], k: [0, 0], hl: [.28, .32, 1.12], hr: [.28, -.32, 1.12], fl: [.20, .24, .10, 0], fr: [-.24, -.25, .10, .05] }, G_ = (w) => Object.assign({}, ST, w);
    const GB = {
      reihe: { d: .98, l: [[0, ST], [.15, G_({ h: [-.08, 0, .95, -.16, -.42, 0], s: [-.16, -.34, 0], kopf: [.12, .5], hl: [.40, .26, 1.24], hr: [-.18, -.34, 1.98], fl: [.26, .22, .16, -.2] })], [.27, G_({ h: [.20, 0, .52, .66, .16, 0], s: [.44, .16, 0], kopf: [-.62, -.1], hl: [-.02, .52, .78], hr: [.70, -.06, .10], fl: [.46, .24, .10, 0], fr: [-.42, -.26, .13, .9] }), 'in'], [.60, G_({ h: [.18, 0, .54, .62, .16, 0], s: [.42, .16, 0], kopf: [-.66, -.1], hl: [-.04, .54, .82], hr: [.68, -.06, .12], fl: [.46, .24, .10, 0], fr: [-.42, -.26, .13, .9] })], [.98, ST]] },
      beben: { d: 1.35, l: [[0, ST], [.26, G_({ h: [-.08, 0, .99, -.20, 0, 0], s: [-.28, 0, 0], kopf: [.10, 0], hl: [-.12, .24, 1.98], hr: [-.12, -.24, 1.98], fl: [.14, .24, .10, 0], fr: [-.20, -.26, .10, .3] })], [.38, G_({ h: [.12, 0, .50, .66, 0, 0], s: [.50, 0, 0], kopf: [-.55, 0], hl: [.62, .26, .08], hr: [.62, -.26, .08], fl: [.34, .32, .10, 0], fr: [-.38, -.32, .13, .8] }), 'in'], [.70, G_({ h: [.10, 0, .52, .60, 0, 0], s: [.46, 0, 0], kopf: [-.50, 0], hl: [.60, .28, .10], hr: [.60, -.28, .10], fl: [.34, .32, .10, 0], fr: [-.38, -.32, .13, .8] })], [.98, G_({ h: [0, 0, .90, -.08, 0, 0], s: [-.16, 0, 0], kopf: [-.10, 0], hl: [.22, .62, 1.22], hr: [.22, -.62, 1.22], fl: [.24, .28, .10, 0], fr: [-.28, -.30, .11, .2] })], [1.35, ST]] },
      hoch: { d: 1.05, l: [[0, ST], [.18, G_({ h: [.04, 0, .60, .46, -.20, 0], s: [.34, -.14, 0], kopf: [-.45, .1], hl: [.24, .44, .78], hr: [.36, -.20, .18], fl: [.36, .24, .10, 0], fr: [-.34, -.26, .13, .7] })], [.34, G_({ h: [.02, 0, 1.0, -.16, .22, 0], s: [-.26, .16, 0], kopf: [-.12, -.1], hl: [-.16, .46, 1.0], hr: [.46, -.10, 1.98], fl: [.22, .22, .10, 0], fr: [-.22, -.24, .12, .5] }), 'in'], [.68, G_({ h: [.02, 0, .99, -.14, .22, 0], s: [-.24, .16, 0], kopf: [-.12, -.1], hl: [-.16, .46, 1.0], hr: [.48, -.10, 1.94], fl: [.22, .22, .10, 0], fr: [-.22, -.24, .12, .5] })], [1.05, ST]] },
      wurf: { d: .62, l: [[0, G_({ h: [-.06, 0, .86, -.12, -.55, 0], s: [-.16, -.38, 0], kopf: [-.02, .6], hl: [.52, .14, 1.36], hr: [-.44, -.36, 1.60], fl: [.30, .22, .10, 0] })], [.10, G_({ h: [-.05, 0, .86, -.10, -.55, 0], s: [-.14, -.38, 0], kopf: [-.02, .6], hl: [.52, .14, 1.36], hr: [-.46, -.36, 1.64], fl: [.30, .22, .10, 0] })], [.20, G_({ h: [.12, 0, .80, .34, .42, 0], s: [.32, .32, 0], kopf: [-.12, -.4], hl: [-.14, .46, .98], hr: [.80, .06, 1.16], fl: [.44, .20, .10, 0], fr: [-.42, -.24, .15, .8] }), 'in'], [.36, G_({ h: [.11, 0, .80, .34, .50, 0], s: [.32, .34, 0], kopf: [-.12, -.4], hl: [-.14, .46, .98], hr: [.56, .28, .84], fl: [.44, .20, .10, 0], fr: [-.42, -.24, .15, .8] })], [.62, ST]] },
      hebt: { d: .86, l: [[0, G_({ h: [.02, 0, .62, .50, 0, 0], s: [.40, 0, 0], kopf: [-.40, 0], hl: [.46, .34, .20], hr: [.46, -.34, .20], fl: [.18, .30, .10, 0], fr: [-.18, -.30, .10, .1] })], [.28, G_({ h: [.02, 0, .50, .62, 0, 0], s: [.46, 0, 0], kopf: [-.50, 0], hl: [.52, .36, .06], hr: [.52, -.36, .06], fl: [.18, .32, .10, 0], fr: [-.18, -.32, .10, .1] })], [.62, G_({ h: [-.02, 0, .82, -.08, 0, 0], s: [-.12, 0, 0], kopf: [-.20, 0], hl: [.12, .36, 1.90], hr: [.12, -.36, 1.90], fl: [.18, .30, .10, 0], fr: [-.20, -.30, .10, .1] })], [.86, G_({ h: [0, 0, .90, 0, 0, 0], s: [-.04, 0, 0], hl: [.02, .36, 1.98], hr: [.02, -.36, 1.98], fl: [.14, .26, .10, 0], fr: [-.16, -.26, .10, 0] })]] },
      erde: { d: 1.25, l: [[0, ST], [.24, G_({ h: [.02, 0, .50, .30, 0, 0], s: [.26, 0, 0], kopf: [.10, 0], hl: [.22, .22, .60], hr: [.44, -.18, .06], fl: [.34, .20, .10, 0], fr: [-.36, -.20, .13, .9] })], [.85, G_({ h: [.02, 0, .52, .24, 0, 0], s: [.18, 0, 0], kopf: [-.10, 0], hl: [.22, .22, .62], hr: [.44, -.18, .06], fl: [.34, .20, .10, 0], fr: [-.36, -.20, .13, .9] })], [1.25, ST]] }
    };
    const gK = { in: (u) => u ** 2.4 }, gW = (u) => u * u * (3 - 2 * u), GF = ['h', 's', 'kopf', 'hl', 'hr', 'fl', 'fr'], PG = { b: 0, k: [0, 0] };
    const bildBei = (L, t) => { let i = 0; while (i < L.length - 2 && t >= L[i + 1][0]) i++; const a = L[i], b = L[i + 1], k = (gK[b[2]] || gW)(klemm((t - a[0]) / (b[0] - a[0]), 0, 1)); for (const n of GF) PG[n] = a[1][n].map((x, j) => x + ((b[1][n][j] || 0) - x) * k); return PG; };
    function geste(n, ab) { K.geste = { n, t: ab || 0, d: GB[n].d }; p.attack = null; p.attackCd = Math.max(p.attackCd || 0, GB[n].d * .45); K.haltT = Math.max(K.haltT || 0, GB[n].d * .62); }
    function gestenTakt(dt, v) { const q = K.geste; if (!q) return; q.t += dt; if (q.t >= q.d || K.flug || p.dead || p.state !== 'ground' || p.attack || o.zu()) { K.geste = null; return; } if (!v || !v.marionette || !v.knochen) return; const gewicht=klemm(q.t / .07, 0, 1)*klemm((q.d-q.t)/.18,0,1);
      const bild=bildBei(GB[q.n].l,q.t);
      if(q.n==='beben'){
        // Versetzt ausholen, im ersten Ring beide Fäuste aufsetzen.
        const hol=Math.sin(Math.PI*klemm(q.t/.38,0,1));
        const welle=t=>Math.exp(-(((q.t-t)/.065)**2));
        const druck=welle(.43)+.61*welle(.59)+.38*welle(.75);
        bild.s[1]+=.31*hol;bild.h[4]+=.14*hol;
        bild.hl[0]-=.12*hol;bild.hr[0]+=.16*hol;bild.hr[2]-=.12*hol;
        bild.h[2]-=.052*druck;bild.kopf[0]+=.14*druck;
        bild.s[0]+=.083*druck;
      }
      A.haltung(v,bild,gewicht);
      if(q.n==='beben'||q.n==='reihe'){
        const last=klemm(q.t/.21,0,1)*(1-klemm((q.t-.63)/.39,0,1));
        for(const s of ['L','R'])v.handForm?.(s,'faust',null,null,last*gewicht);
      }
    }
    K.gestik = geste;

    const RIESE = K.riese = window.CITY_BERGFORM && o.bergHaut ? window.CITY_BERGFORM(T, K, o, A) : null;
    if (RIESE) { const sch = A.schaden; A.schaden = function (e, d, art) { RIESE.heiz(.010); return sch(e, d * (RIESE.an ? 1.5 : 1), art); }; }
    /* Bergform: halber Schaden, kein Taumeln */
    K.panzert = (d) => { if (RIESE) RIESE.heiz(.03); return RIESE && RIESE.an ? d * .45 : null; };
    /* ======================= Aufschlag ======================= */
    function wucht(b, weit, dmg, kraft) { A.welle(b, weit * 1.5, .6, 0xa8521c); A.welle(b, weit * .8, .4, 0x6e4a2c); o.staub(b, 1.2 + weit * .28); if (o.bruch) o.bruch(V(b.x, b.y, b.z), klemm(weit * .16, .5, 1.4)); o.ruck(klemm(weit * .055, .12, .55)); const n = A.flaeche(V(b.x, b.y + .6, b.z), weit, dmg, kraft || 11, 6, (e) => { e.staggerT = Math.max(e.staggerT || 0, e.boss ? .5 : 1.5); }); K.zaehler.treffer += n; if (o.wagenTreffer) o.wagenTreffer(b, weit * .6, 1, 'wucht'); if (o.schreck) o.schreck(b, weit + 9); return n; }
    K.wucht = wucht;
    function splitter(ort, n, k) { FE.brocken(ort, Math.max(2, Math.round(n * .45)), k * .9, .08 + Math.min(.12, n * .004)); for (let i = 0; i < n * .5; i++) A.funke(ort, tmp2.set(zu() * k, Math.random() * k, zu() * k), .05 + Math.random() * .05, .3 + Math.random() * .3, null, false, 14); }

    /* ======================= Steinwurf (Q) ======================= */
    const wurfTempo = (von, nach, tempo, fall) => { const d = V().copy(nach).sub(von), l = d.length() || 1, t = l / tempo; d.multiplyScalar(1 / t); d.y += fall * t * .5; return d; };
    function steinLos(kraft) {
      const u = klemm(kraft, 0, 1), z = A.ziel(W.stein.weit, .95), a = handOrt('R'), q = freierWurf(); p.facing = Math.atan2(z.ort.x - p.pos.x, z.ort.z - p.pos.z); if (p.onGround && p.state === 'ground') geste('wurf', .11); else { A.zeige(z.ort, 'R', .26); o.hieb('wurf', .42); } K.steinCd = W.stein.cd; K.zaehler.stein++;
      Object.assign(q, { z: 'flug', t: 0, art: 'stein', dmg: W.stein.dmg + (W.stein.voll - W.stein.dmg) * u * u, gr: .28 + .34 * u, fall: 9, voll: u > .7, schon: new Set() }); q.pos.copy(a); q.v.copy(wurfTempo(a, z.ort, W.stein.tempo - 8 * u, q.fall)); q.m.visible = true; q.m.scale.setScalar(q.gr); klang.wurf(u); if (u > .7) o.ruck(.08);
    }
    /* ======================= Packen und werfen (E) ======================= */
    const schwerE = (e) => e.boss || e.typ && (e.typ.standfest || 0) > .75;
    function packen() {
      if (K.traegt) return werfen(); if (K.griff || K.ramme || K.flug || K.laden >= 0) return true; if (o.zu()) return true;
      let e = null, bd = W.packen.weit; const fx = Math.sin(p.facing), fz = Math.cos(p.facing); for (const q of G) { if (!A.lebt(q) || q.anWand || Math.abs(q.pos.y - p.pos.y) > 1.8) continue; const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz), v = (dx * fx + dz * fz) / (d || 1); if (d < bd && (v > -.1 || d < 1.6)) { bd = d; e = q; } }
      if (e) { p.facing = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); if (schwerE(e)) { kopfstoss(e); return true; } K.griff = { e, t: 0 }; o.brichAb(e); e.staggerT = Math.max(e.staggerT || 0, 1.4); p.attack = null; klang.griff(); return true; }
      if (!p.onGround) { klang.leer(); return true; }
      const br = o.heber && o.heber.brocken && o.heber.brocken(3.4); if (br) { K.traegt = { art: 'brocken', m: br.m, w: br, t: 0, von: br.m.position.clone(), ry: br.m.rotation.y }; K.schwer = true; p.facing = Math.atan2(br.m.position.x - p.pos.x, br.m.position.z - p.pos.z); klang.heben(); o.staub(br.m.position, 1); o.ruck(.1); return true; }
      const w = o.heber && o.heber.finde(4.4); if (w) { const m = o.heber.nimm(w); if (m) { K.traegt = { art: 'wagen', m, w, t: 0, von: m.position.clone(), ry: m.rotation.y }; K.schwer = true; p.facing = Math.atan2(m.position.x - p.pos.x, m.position.z - p.pos.z); K.zaehler.wagen++; klang.heben(); o.staub(m.position, 1.2); o.ruck(.12); return true; } }
      if (K.blockCd > 0) { klang.leer(); o.popup('Der Boden braucht noch ' + Math.ceil(K.blockCd) + ' s'); return true; } const y = o.boden(p.pos.x, p.pos.z, p.pos.y + .5), vorn = V(p.pos.x + fx * .9, y, p.pos.z + fz * .9); K.traegt = { art: 'block', m: grosser, t: 0, d: .80, von: V(vorn.x, y - .5, vorn.z), ry: p.facing }; K.schwer = true; K.zaehler.block++; geste('hebt'); o.bruch(vorn, .6); o.staub(vorn, 1.6); FE.risse(vorn.x, y, vorn.z, 3.4, 0, 1.2); splitter(V(vorn.x, y + .2, vorn.z), 14, 5); grosser.scale.setScalar(.06); FE.sammle(vorn, () => K.traegt && K.traegt.art === 'block' ? grosser.position : null, 26, .55, { gr: .20, weit: 2.0, streu: .30 }); klang.heben(); o.ruck(.16); return true;
    }
    function kopfstoss(e) { const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, l = Math.hypot(x, z) || 1; o.hieb('punch3', .40); K.spaeter = { t: .16, f: () => { if (!A.lebt(e)) return; const m = A.mitte(e); o.brichAb(e); A.schaden(e, W.packen.dmg * 1.3, 'kick'); e.staggerT = Math.max(e.staggerT || 0, 1.3); A.stosse(e, x / l, z / l, 8, 3); A.kugel(m, 1, .4); splitter(m, 10, 6); o.halt(.07); o.ruck(.2); klang.schlag(1); K.zaehler.treffer++; if (o.kombo) o.kombo(); } }; }
    function griffTakt(dt) {
      const Gf = K.griff; if (!Gf) return; const e = Gf.e; Gf.t += dt; if (!e || e.dead || G.indexOf(e) < 0 || p.dead) { K.griff = null; return; } p.vel.x *= .6; p.vel.z *= .6; p.iFrames = Math.max(p.iFrames || 0, .2); e.vel.set(0, 0, 0); e.staggerT = Math.max(e.staggerT || 0, .5);
      const u = klemm(Gf.t / .30, 0, 1), fx = Math.sin(p.facing), fz = Math.cos(p.facing), h = u < .5 ? u * 1.1 : .55 + (u - .5) * 2.1; e.pos.set(p.pos.x + fx * (1.0 - .5 * u), p.pos.y + h, p.pos.z + fz * (1.0 - .5 * u));
      if (Gf.t < .34) return; K.griff = null; o.hieb('wurf', .40); const z = A.ziele(2, 26, .72).find((q) => q !== e && o.frei(p.pos.x, p.pos.y + 1.4, p.pos.z, q.pos.x, q.pos.y + 1, q.pos.z)); A.blickHolen(); const d = z ? V(z.pos.x - p.pos.x, 0, z.pos.z - p.pos.z).normalize() : V(A.blick.x, 0, A.blick.z).normalize(); p.facing = Math.atan2(d.x, d.z);
      A.schaden(e, W.packen.dmg * .5, 'kick'); e.vel.set(d.x * 22, z ? 3.6 : 6.2, d.z * 22); e.geworfen = Math.max(e.geworfen || 0, 1.3); e.staggerT = 1.8; K.kugelE = { e, t: 0, d, schon: new Set([e]) }; klang.wurf(1); K.zaehler.geworfen++; o.ruck(.12);
    }
    /* Der geworfene Gegner reisst andere mit */
    function kugelTakt(dt) { const Q = K.kugelE; if (!Q) return; Q.t += dt; const e = Q.e; if (Q.t > 1 || !e.pos || G.indexOf(e) < 0) { K.kugelE = null; return; } for (const q of G.slice()) if (A.lebt(q) && !Q.schon.has(q) && q.pos.distanceTo(e.pos) < 1.7) { Q.schon.add(q); const m = A.mitte(q); o.brichAb(q); A.schaden(q, W.packen.dmg, 'kick'); A.stosse(q, Q.d.x + zu() * .3, Q.d.z + zu() * .3, 11, 5); if (A.lebt(e)) A.schaden(e, W.packen.dmg * .6, 'kick'); A.kugel(m, .8, .36); splitter(m, 6, 5); klang.schlag(.8); o.halt(.04); K.zaehler.treffer++; if (o.kombo) o.kombo(); } }

    function werfen() {
      const H = K.traegt; if (!H || H.los) return true; if (H.t < (H.d || .42) * .85) { H.gleich = true; return true; } H.los = { t: 0 }; const z = A.ziel(58, .93); H.ziel = z.ort.clone(); if (z.e) H.ziel.y -= .3;
      /* Mit einem Ziel im Auftrag: grob hinschauen reicht */
      { const q = H.w && H.w.ziel && H.w.ziel(); if (q) { const d = V(q.x - p.pos.x, 0, q.z - p.pos.z), l = d.length() || 1; A.blickHolen(); if (l < 34 && (d.x * A.blick.x + d.z * A.blick.z) / l / (Math.hypot(A.blick.x, A.blick.z) || 1) > .90) H.ziel.copy(q); } } p.facing = Math.atan2(H.ziel.x - p.pos.x, H.ziel.z - p.pos.z); o.hieb('wurf', .5); return true;
    }
    function ablegen() { const H = K.traegt; if (!H) return; K.traegt = null; K.schwer = false; K.geste = null; if (H.art === 'wagen') { if (o.heber) o.heber.zurueck(H.w, H.m); } else if (H.art === 'brocken') H.w.landet(p.pos.clone()); else H.m.visible = false; }
    const flieger = []; const trageOrt = (H, z) => { const a = H.art === 'wagen' ? 1.64 : H.art === 'block' ? 2.42 : 2.50; return z.set(p.pos.x + Math.sin(p.facing) * .06, p.pos.y + a, p.pos.z + Math.cos(p.facing) * .06); };
    function trageTakt(dt, v) {
      const H = K.traegt; if (!H) return; H.t += dt; if (!an()) { ablegen(); return; } const m = H.m; m.visible = true; const u = klemm(H.t / (H.d || .42), 0, 1), e = H.d ? klemm((u - .30) / .62, 0, 1) ** 2 * (3 - 2 * klemm((u - .30) / .62, 0, 1)) : u * u * (3 - 2 * u); if (H.art === 'block') m.scale.setScalar(.06 + .54 * klemm(u / .62, 0, 1)); trageOrt(H, tmp); if (H.los) { H.los.t += dt; const w = klemm(H.los.t / .2, 0, 1); tmp.y += .12 * Math.sin(w * Math.PI); tmp.x += Math.sin(p.facing) * (w - .4) * .5; tmp.z += Math.cos(p.facing) * (w - .4) * .5; }
      m.position.lerpVectors(H.von, tmp, e); m.position.y += Math.sin(e * Math.PI) * .35 + .03 * Math.sin(A.zeit * 6) * (Math.hypot(p.vel.x, p.vel.z) > 1 ? 1.6 : .4); const ry = p.facing + (H.art === 'wagen' ? Math.PI / 2 : 0), dr = Math.atan2(Math.sin(ry - H.ry), Math.cos(ry - H.ry)), q = Math.abs(dr) > Math.PI / 2 && H.art === 'wagen' ? dr - Math.sign(dr) * Math.PI : dr; m.rotation.set(H.art === 'wagen' ? .04 * Math.sin(A.zeit * 2.3) : 0, H.ry + q * e, .03 * Math.sin(A.zeit * 1.9)); if (u >= 1) H.ry += q;
      if (v && v.greif && v.knochen) { const s = H.art === 'wagen' ? .46 : .36, c = Math.cos(p.facing), si = Math.sin(p.facing), k = H.d ? klemm((u - .55) / .3, 0, 1) : klemm(H.t / .16, 0, 1); if (k > 0) for (const [n, i] of [['left', 1], ['right', -1]]) v.greif(n, V(m.position.x + c * s * i, m.position.y + (H.art === 'wagen' ? .26 : H.art === 'block' ? -.44 : -.52), m.position.z - si * s * i), k); }
      if (H.gleich && H.t > (H.d || .42)) { H.gleich = false; werfen(); }
      if (H.los && H.los.t > .20) { const von = m.position.clone(), F = { art: H.art, m, w: H.w, t: 0, pos: von, fall: 15, schon: new Set(), dreh: V(zu() * 2 + 3.4, zu() * 1.2, zu() * 1.6) }; F.v = wurfTempo(von, H.ziel, W.wagen.tempo * klemm(von.distanceTo(H.ziel) / 14, .62, 1), F.fall); flieger.push(F); K.traegt = null; K.schwer = false; if (H.art === 'block') K.blockCd = W.block.cd; klang.wurf(1); o.ruck(.2); K.zaehler.geworfen++; if (o.sag) o.sag('wurf'); }
    }
    function fliegerTakt(dt) {
      for (let i = flieger.length - 1; i >= 0; i--) {
        const F = flieger[i]; F.t += dt; if (F.liegt !== undefined) { F.liegt += dt; if (F.liegt < 7 && Math.random() < dt * 9) A.funke(tmp.set(F.pos.x + zu(), F.pos.y + 1, F.pos.z + zu()), tmp2.set(zu() * .4, 1.5, zu() * .4), 1.1, 1.8, [.20, .20, .21], true); if (F.liegt > 9 && (F.liegt > 30 || !o.heber.imBild(F.pos.x, F.pos.z))) { o.heber.weg(F.w, F.m); flieger.splice(i, 1); } continue; }
        const a = F.pos.clone(); F.v.y -= F.fall * dt; F.pos.addScaledVector(F.v, dt); const wagen = F.art === 'wagen', r = wagen ? 2.1 : 1.5; let ende = F.t > 5;
        for (const e of G.slice()) if (A.lebt(e) && !F.schon.has(e) && A.mitte(e).distanceTo(F.pos) < r + .5) { F.schon.add(e); ende = true; }
        const f = o.trifft(a, F.pos), y = o.boden(F.pos.x, F.pos.z, a.y + .5); if (f < 1) { F.pos.copy(a).lerp(F.pos, Math.max(0, f - .04)); ende = true; F.wand = true; } if (F.pos.y < y + (wagen ? .55 : .6)) { F.pos.y = y + (wagen ? .55 : .6); ende = true; }
        F.m.position.copy(F.pos); F.m.rotation.x += F.dreh.x * dt; F.m.rotation.y += F.dreh.y * dt; F.m.rotation.z += F.dreh.z * dt; if (Math.random() < .6) A.funke(F.pos, tmp2.set(zu(), zu(), zu()), .6, .5, [.34, .32, .30], true);
        if (o.wagenTreffer && !F.fluch && o.wagenTreffer(F.pos, r, 1, 'fels')) { F.fluch = true; ende = true; } if (!ende) continue; if (F.wand && o.hausSchlag) o.hausSchlag(F.pos, wagen ? 'auto' : 'fels', wagen ? 1.7 : 1.25);
        const by = o.boden(F.pos.x, F.pos.z, F.pos.y + 1), b = V(F.pos.x, by, F.pos.z); if (F.art === 'brocken') { flieger.splice(i, 1); F.m.rotation.set(0, F.m.rotation.y, 0); F.w.landet(F.pos.clone()); wucht(b, 2.2, 30, 8); klang.krach(false); continue; } if (F.pos.y - by < 5) wucht(b, wagen ? W.wagen.weit : W.block.weit, wagen ? W.wagen.dmg : W.block.dmg, 14); else { A.flaeche(F.pos, wagen ? W.wagen.weit : W.block.weit, wagen ? W.wagen.dmg : W.block.dmg, 12, 5); o.ruck(.3); } A.kugel(F.pos, wagen ? 2.6 : 1.8, .4); splitter(F.pos, 22, 9); o.halt(.07); klang.krach(wagen);
        if (wagen) { F.m.rotation.set(0, F.m.rotation.y, Math.random() < .55 ? Math.PI + zu() * .1 : zu() * .12); F.pos.set(b.x, by + (Math.abs(F.m.rotation.z) > 1 ? 1.42 : 0), b.z); if (o.heber.delle) o.heber.delle(F.m); F.m.position.copy(F.pos); F.liegt = 0; } else { F.m.visible = false; ring(b, 1.2, 5, 1.1, 0, 1.1); flieger.splice(i, 1); }
      }
    }
    K.flieger = flieger;
    /* Fuer Filme: ein Brocken, der nur gut aussieht. Fuer die Geschichte: eine einzelne Saeule. */
    K.filmStein = function (von, nach, d) { const q = freierWurf(); Object.assign(q, { z: 'film', t: 0, d, gr: .95 }); q.von = von.clone(); q.nach = nach.clone(); q.m.visible = true; q.m.scale.setScalar(.95); };
    K.saeuleBauen = FE.saeule;
    function wuerfeTakt(dt) {
      let l = false; for (const q of wuerfe) {
        if (q.z === 'frei') continue; l = true; q.t += dt; if (q.z === 'film') { const u = klemm(q.t / q.d, 0, 1); q.pos.lerpVectors(q.von, q.nach, u); q.m.position.copy(q.pos); q.m.rotation.x += dt * 14; if (u >= 1) { q.z = 'frei'; q.m.visible = false; splitter(q.pos, 22, 9); } continue; } const a = tmp.copy(q.pos).clone(); q.v.y -= q.fall * dt; q.pos.addScaledVector(q.v, dt); let halt = q.t > 3.2, getroffen = null; for (const e of G) { if (!A.lebt(e)) continue; const m = A.mitte(e), ab = V().copy(q.pos).sub(a), u = klemm(V().copy(m).sub(a).dot(ab) / (ab.lengthSq() || 1), 0, 1); if (m.distanceTo(ab.multiplyScalar(u).add(a)) < .72 + q.gr * .6) { getroffen = e; halt = true; break; } }
        if (!halt && o.wagenTreffer && o.wagenTreffer(q.pos, q.gr, q.voll ? 1 : .4, 'fels')) halt = true; const f = o.trifft(a, q.pos), y = o.boden(q.pos.x, q.pos.z, a.y + .5); if (f < 1) { q.pos.copy(a).lerp(q.pos, f); halt = true; if (o.hausSchlag) o.hausSchlag(q.pos, 'fels', q.voll ? .95 : .3); } if (q.pos.y < y + .1) { q.pos.y = y + .1; halt = true; }
        q.m.position.copy(q.pos); q.m.rotation.x += dt * 11; q.m.rotation.z += dt * 7; if (!halt) continue; q.z = 'frei'; q.m.visible = false; splitter(q.pos, q.voll ? 20 : 9, q.voll ? 8 : 5); A.kugel(q.pos, .5 + q.gr, .32); klang.schlag(q.voll ? 1 : .5);
        if (getroffen) { const e = getroffen, h = Math.hypot(q.v.x, q.v.z) || 1; o.brichAb(e); A.schaden(e, q.dmg, 'kick'); A.stosse(e, q.v.x / h, q.v.z / h, 6 + q.gr * 6, 3.5); K.zaehler.treffer++; if (o.kombo) o.kombo(); o.halt(q.voll ? .06 : .02); } if (q.voll) { const by = o.boden(q.pos.x, q.pos.z, q.pos.y + .5); if (q.pos.y - by < 2.5) wucht(V(q.pos.x, by, q.pos.z), 3.3, q.dmg * .45, 9); }
      } return l;
    }

    /* ======================= Bodenschlag, Beben, Saeulenfaust ======================= */
    function reihe() {
      if (K.reiheCd > 0) { klang.leer(); return true; } K.reiheCd = W.reihe.cd; K.zaehler.reihe++; const e = A.ziele(1, 18, .55)[0]; if (e) p.facing = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); const fx = Math.sin(p.facing), fz = Math.cos(p.facing), m = p.pos.clone(), schon = new Set(); geste('reihe');
      for (let i = 0; i < W.reihe.zahl; i++) { const d = 1.8 + i * 1.75, warte = .28 + i * .055; for (const s of i < 2 ? [0] : [-.55, .55]) { const x = m.x + fx * d + fz * s * (1 + i * .12), z = m.z + fz * d - fx * s * (1 + i * .12), y = o.boden(x, z, m.y + .9); if (Math.abs(y - m.y) > 1.3 || o.trifft(V(m.x, m.y + .7, m.z), V(x, y + .7, z)) < .98) continue;
        saeule(x, y, z, 1.1 + i * .22 + Math.random() * .4, { r: .7 + Math.random() * .25, warte, dauer: 1.25 + i * .05, kx: fx * .35, kz: fz * .35, fn: () => { const c = V(x, y, z); A.welle(c, 2.4, .35); klang.stoss(i); if (o.wagenTreffer) o.wagenTreffer(c, 1.4, .5, 'wucht'); for (const q of G.slice()) if (A.lebt(q) && !schon.has(q) && Math.hypot(q.pos.x - x, q.pos.z - z) < 2.5 && Math.abs(q.pos.y - y) < 2.4) { schon.add(q); o.brichAb(q); A.schaden(q, W.reihe.dmg, 'kick'); A.stosse(q, fx + ((q.pos.x - x) * .25), fz + ((q.pos.z - z) * .25), 8, 8.5); K.zaehler.treffer++; } } }); } }
      K.spaeter = { t: .27, f: () => { wucht(V(m.x + fx * .9, m.y, m.z + fz * .9), 3.2, 18, 8); klang.stampf(.8); } }; return true;
    }
    function beben() {
      if (K.bebenCd > 0) { klang.leer(); o.popup('Erdbeben lädt noch ' + Math.ceil(K.bebenCd) + ' s'); return true; } if (!p.onGround) { K.bebenNach = true; if (!sturzAb()) K.bebenNach = false; return true; } bebenLos(); return true;
    }
    function bebenLos() {
      K.stoss193=1; K.bebenCd = W.beben.cd; K.zaehler.beben++; const m = V(p.pos.x, p.pos.y, p.pos.z); geste('beben'); klang.beben(); if (o.sag) o.sag('beben'); for (let i = 0; i < 3; i++) ring(m, 3.2 + i * 3.6, 9 + i * 6, 1.5 + i * .35, .40 + i * .17, 1.7);
      K.folge = [.40, .57, .74].map((t, i) => ({ t, f: () => { const r = 3.2 + i * 3.6; A.welle(m, r * 2.1, .55); o.ruck(.34 + i * .06); klang.stampf(.7 + i * .15); for (const e of G.slice()) { if (!A.lebt(e)) continue; const dx = e.pos.x - m.x, dz = e.pos.z - m.z, d = Math.hypot(dx, dz) || 1; if (d < r + 2.1 && d > r - 2.6 - (i ? 0 : 2) && Math.abs(e.pos.y - m.y) < 3) { o.brichAb(e); A.schaden(e, W.beben.dmg, 'kick'); A.stosse(e, dx / d, dz / d, 8, 8.5); K.zaehler.treffer++; } } if (o.wagenTreffer) o.wagenTreffer(V(m.x, m.y + .5, m.z), r, 1.25 - i * .15, 'wucht'); } })); o.staub(m, 3); if (o.bruch) o.bruch(m.clone(), 1.3); if (o.schreck) o.schreck(m, 26);
    }
    const faustZiel = () => A.ziele(1, 40, .45)[0] || A.nah(p.pos, 16);
    /* Taste 2: ein Pfeiler stoesst das Ziel in den Himmel */
    function saeulenFaust() {
      const e = faustZiel(), wg = !e && o.wagenZiel && o.wagenZiel(44, .6), z = e ? e.pos : wg.ort, y = o.boden(z.x, z.z, z.y + 1), m = V(z.x, y, z.z); p.facing = Math.atan2(z.x - p.pos.x, z.z - p.pos.z); geste('hoch'); if (e) { o.brichAb(e); e.staggerT = Math.max(e.staggerT || 0, .8); } FE.risse(m.x, y, m.z, 6, 0, 1.4); FE.sammle(m, () => V(m.x, y + .3, m.z), 14, .30, { gr: .16, weit: 2.6 }); klang.grollen(); A.welle(m, 3, .5);
      K.folge = [{ t: .34, f: () => { if (e && A.lebt(e)) m.set(e.pos.x, o.boden(e.pos.x, e.pos.z, e.pos.y + 1), e.pos.z); saeule(m.x, m.y, m.z, 5.2, { r: 1.5, dauer: 2.1 }); ring(m, 1.7, 7, 1.6, .04, 1.7); wucht(m, W.saeule.weit, W.saeule.dmg * .4, 10); if (e && A.lebt(e)) { A.schaden(e, W.saeule.dmg, 'kick'); if (!e.boss) { e.vel.set(zu() * 2, 15, zu() * 2); e.geworfen = 1.6; } } A.kugel(V(m.x, m.y + 2, m.z), 2.4, .45); o.halt(.1); o.ruck(.42); klang.stampf(1.1); } }];
    }
    /* Taste 3: Bergsturz - hoch hinauf und mitten hinein */
    function bergsturz() { const e = faustZiel(), z = e ? e.pos : (A.ziel(26, .9).ort), y = o.boden(z.x, z.z, z.y + 1); K.berg = { t: 0, von: p.pos.clone(), nach: V(z.x, y, z.z), e }; K.zaehler.berg++; ablegen(); flugAb(); K.sturz = false; p.iFrames = Math.max(p.iFrames || 0, 2); klang.sprung(1); if (o.sag) o.sag('berg'); o.staub(p.pos, 2.4); o.bruch && o.bruch(p.pos.clone(), .8); ring(p.pos, 1.3, 6, 1.2, 0, 1); }
    K.fokus = [{ name: 'Erdkraft', kosten: 1, nein: () => o.voll(), tun: () => { geste('erde'); o.heilen(); ring(p.pos, 1.25, 6, .8, .18, 1.1); FE.sammle(p.pos, (i, u) => V(p.pos.x + Math.sin(i * 2.4) * .3, p.pos.y + .3 + (i % 6) * .25, p.pos.z + Math.cos(i * 2.4) * .3), 18, .8, { gr: .10, weit: 1.8 }); A.welle(p.pos, 3, .5); klang.grollen(); for (let i = 0; i < 22; i++) A.funke(tmp.set(p.pos.x + zu() * .6, p.pos.y + .1, p.pos.z + zu() * .6), tmp2.set(0, 1.6 + Math.random() * 2, 0), .06, .8, null, false, 0); } },
      { name: 'Säulenfaust', kosten: 1, nein: () => faustZiel() || o.wagenZiel && o.wagenZiel(44, .6) ? null : 'Kein Gegner in Reichweite', tun: saeulenFaust },
      { name: 'Bergsturz', kosten: 2, nein: () => K.berg ? 'Läuft schon' : o.innen && o.innen() ? 'Dafür braucht es freien Himmel' : null, tun: bergsturz }];

    const STEIG = K.steigen = window.CITY_STEIG ? window.CITY_STEIG(T, K, o, A) : null;
    /* Gegen ein Haus gesprungen: abfedern, Fassade beschaedigen, abstossen (aufprall311.js) */
    const AP = K.aufprall = window.CITY_AUFPRALL311 && o.griff311 ? window.CITY_AUFPRALL311(T, K, o, A, { splitter: (q, n, k) => splitter(q, n, k), klang: { schlag: (k) => klang.schlag(k), stampf: (k) => klang.stampf(k), sprung: (k) => klang.sprung(k) } }) : null;
    /* ======================= Springen ======================= */
    function flugAb() { K.flug = true; p.flug = true; p.state = 'air'; p.onGround = false; p.gleiten = false; p.attack = null; p.zip = null; p.luftDreh = null; p.luftSalto = 0; p.sturz = null; p.rollT = 0; p.jumps = 1; K.ein = 0; K.stau = 0; K.flugT = 0; }
    function ende(land) { K.berg = null; if (!K.flug) return; K.flug = false; p.flug = false; K.sturz = false; if (!land) p.state = 'air'; }
    K.ende = (l) => { if (STEIG) STEIG.ab(); if (AP) AP.ab(); ablegen(); K.griff = null; K.ramme = null; K.laden = -1; K.steinT = -1; ende(l); };
    function abheben(u) {
      const kam = o.kam(), d = o.eingabe(), fx = -Math.sin(kam.gier), fz = -Math.cos(kam.gier), dir = d ? V(d.x, 0, d.z).normalize() : V(fx, 0, fz), steil = klemm((-(kam.neig - .17)) * .9 + .1, 0, 1); K.laden = -1; K.zaehler.sprung++;
      const h = W.sprung.hochMin + (W.sprung.hoch - W.sprung.hochMin) * u * (.80 + .20 * steil), v = (W.sprung.vorMin + (W.sprung.vor - W.sprung.vorMin) * u) * (1 - .62 * steil) * (d || u > .3 ? 1 : .35); flugAb(); p.vel.set(dir.x * v, h, dir.z * v); p.facing = Math.atan2(dir.x, dir.z); klang.sprung(u); o.staub(p.pos, 1 + u * 1.8); A.welle(p.pos, 2 + 4 * u, .5); if (u > .55) { if (o.bruch) o.bruch(p.pos.clone(), .4 + .5 * u); ring(p.pos, 1.1, 5, .5 + .5 * u, 0, .9); o.ruck(.12 + .16 * u); } if (u > .8 && o.sag && Math.random() < .35) o.sag('sprung');
    }
    function sturzAb() { if (K.sturz) return true; if (p.onGround) return false; const y = o.boden(p.pos.x, p.pos.z, p.pos.y); if (!K.flug) { if (o.gesperrt() || p.pos.y - y < 2.2) return false; const v = p.vel.clone(); flugAb(); p.vel.copy(v); } K.sturz = true; K.sturzVon = p.pos.y; p.vel.y = Math.max(p.vel.y, 4); klang.wurf(1); return true; }
    K.schritt = function (dt) {
      if (!K.flug) return false; if (!an() || o.gesperrt()) { if (STEIG) STEIG.ab(); if (AP) AP.ab(); ende(false); return false; }
      if (AP && AP.an) { const r = AP.schritt(dt); A.uhren(dt); if (r === 'boden') { ende(true); aufsetzen(); return false; } if (r && r.klettern) { if (!(STEIG && STEIG.start(r.klettern))) { p.vel.set(0, 2, 0); } K.ein = 0; K.stau = 0; } return true; }
      if (STEIG && STEIG.an) { p.state = 'air'; p.anim = 'idle'; p.attack = null; const r = STEIG.schritt(dt); if (r === true) return true; if (r === 'boden') { ende(true); aufsetzen(); return false; } K.ein = 0; K.stau = 0; return true; }
      K.ein = Math.min(1, K.ein + dt / .14); K.flugT += dt; p.state = 'air'; p.anim = 'idle';
      if (K.ramme) return rammSchritt(dt);
      if (K.berg) { const B = K.berg; B.t += dt; if (B.t < .55) { const u = B.t / .55; p.vel.set((B.nach.x - B.von.x) * .9, 62 * (1 - u) + 4, (B.nach.z - B.von.z) * .9); A.bewege(dt, true); p.facing = Math.atan2(B.nach.x - B.von.x, B.nach.z - B.von.z) || p.facing; A.uhren(dt); return true; }
        if (B.e && A.lebt(B.e)) B.nach.set(B.e.pos.x, o.boden(B.e.pos.x, B.e.pos.z, B.e.pos.y + 1), B.e.pos.z); if (!B.los) { B.los = true; o.zeitlupe && o.zeitlupe(.25); } K.sturz = true; const d = tmp.set(B.nach.x - p.pos.x, B.nach.y - p.pos.y, B.nach.z - p.pos.z), l = d.length() || 1, s = Math.min(l / Math.max(dt, .001), 66); p.vel.copy(d).multiplyScalar(s / l); const r = A.bewege(dt, false); if (r === 'boden' || l < 1.4 || B.t > 2.6) { const m = V(p.pos.x, o.boden(p.pos.x, p.pos.z, p.pos.y + 1), p.pos.z); ende(true); aufsetzen(); wucht(m, W.berg.weit, W.berg.dmg, 15); for (let i = 0; i < 3; i++) ring(m, 2 + i * 2.9, 7 + i * 5, 2.4 - i * .4, i * .07, 2); A.kugel(V(m.x, m.y + 1, m.z), 4, .5); splitter(V(m.x, m.y + .6, m.z), 36, 12); o.halt(.12); o.ruck(.6); klang.beben(); return false; } A.uhren(dt); return true; }
      if (AP && AP.pruef(dt)) { A.uhren(dt); return true; }
      const d = o.eingabe(), vor = p.pos.clone(); if (K.sturz) { p.vel.x *= Math.max(0, 1 - 3 * dt); p.vel.z *= Math.max(0, 1 - 3 * dt); p.vel.y = Math.max(-W.sturz.tempo, p.vel.y - 175 * dt); p.iFrames = Math.max(p.iFrames || 0, .2); } else { p.vel.y -= W.sprung.fall * dt; if (d) { p.vel.x += d.x * 13 * dt; p.vel.z += d.z * 13 * dt; const h = Math.hypot(p.vel.x, p.vel.z), m = Math.max(12, W.sprung.vor); if (h > m) { p.vel.x *= m / h; p.vel.z *= m / h; } } }
      const soll = Math.hypot(p.vel.x, p.vel.z) * dt, fallT = -p.vel.y, r = A.bewege(dt, false); if (r === 'boden') { landen(fallT); return false; }
      /* An einer Wand: loslassen, damit er sich festhalten und klettern kann */
      K.stau = soll > .05 && Math.hypot(p.pos.x - vor.x, p.pos.z - vor.z) < soll * .35 ? K.stau + dt : 0; if (K.stau > .05 && !K.sturz) { splitter(V(p.pos.x + Math.sin(p.facing) * .5, p.pos.y + 1.2, p.pos.z + Math.cos(p.facing) * .5), 8, 4); klang.schlag(.5); { const c = o.wandVorn && o.wandVorn(); if (c && STEIG && STEIG.start(c)) return true; } ende(false); p.vel.x *= .3; p.vel.z *= .3; p.vel.y = Math.max(p.vel.y * .5, 5); p.keinHaltCd = 0; return false; }
      const hv = Math.hypot(p.vel.x, p.vel.z); if (hv > 2) { const zb = Math.atan2(p.vel.x, p.vel.z); p.facing += Math.atan2(Math.sin(zb - p.facing), Math.cos(zb - p.facing)) * (1 - Math.exp(-dt * 7)); } p.wallInfo = null; A.uhren(dt); return true;
    };
    function aufsetzen() { p.state = 'ground'; p.onGround = true; p.jumps = 0; p.vel.set(0, 0, 0); }
    function landen(v) {
      const st = K.sturz, b = V(p.pos.x, p.pos.y, p.pos.z), hoehe = st ? Math.max(0, (K.sturzVon || 0) - p.pos.y) : 0, nachlauf = p.vel.clone(); ende(true); aufsetzen(); if (st && K.bebenNach) { K.bebenNach = false; K.zaehler.sturz++; wucht(b, W.sturz.weit, W.sturz.dmg, 12); bebenLos(); o.landeBild(); return; }
      if (st) { const u = klemm(hoehe / 30, 0, 1); K.zaehler.sturz++; o.schlagBild(); K.haltT = .35; wucht(b, W.sturz.weit * (1 + .4 * u), W.sturz.dmg * (1 + .5 * u), 13); ring(b, 2.4, 8, 1.4 + u, .02, 1.5); if (u > .4) ring(b, 4.8, 12, 1.5 + u, .09, 1.6); splitter(V(b.x, b.y + .4, b.z), 20, 9); o.halt(.08); klang.stampf(1 + u * .3); if (o.sag) o.sag('stampf'); return; }
      const u = klemm((v - 11) / 30, 0, 1); K.zaehler.landung++; if (u > 0) { wucht(b, W.landung.weit * (.7 + .6 * u), W.landung.dmg * (1 + u), 8); klang.stampf(.4 + .5 * u); if (u > .5) ring(b, 1.6, 6, .5 + .5 * u, 0, 1); } else { o.staub(b, 1); klang.stampf(.2); } p.vel.set(nachlauf.x * .35, 0, nachlauf.z * .35); o.landeBild();
    }
    /* Kraft sammeln */
    function ladeTakt(dt, v) {
      if (K.laden < 0) return; if (!an() || !p.onGround || p.state !== 'ground' || K.traegt && K.traegt.los || o.zu()) { K.laden = -1; return; } const haelt = o.tasten.Space || o.schwungKnopf(); K.laden += dt; const u = klemm(K.laden / W.sprung.lade, 0, 1); p.vel.x *= Math.max(0, 1 - 9 * dt); p.vel.z *= Math.max(0, 1 - 9 * dt);
      if (u > .25) { o.ruck(.02 + .03 * u); if (Math.random() < u) A.funke(tmp.set(p.pos.x + zu() * .9, p.pos.y + .1, p.pos.z + zu() * .9), tmp2.set(zu() * .6, 1.4 + Math.random() * 2 * u, zu() * .6), .07, .5, Math.random() < .5 ? null : [.40, .37, .34], false, 3); } if (u >= 1 && !K.ladeVoll) { K.ladeVoll = true; klang.voll(); A.welle(p.pos, 2.2, .4); }
      if (!haelt) { K.ladeVoll = false; if (K.laden < .13) { K.laden = -1; abheben(.10); } else abheben(u); }
    }
    /* ---- Schulterstoss ---- */
    function ramme(e) { const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z; K.rammeCd = W.ramme.cd; K.zaehler.ramme++; p.facing = Math.atan2(x, z); flugAb(); K.ramme = { e, t: 0 }; klang.sprung(.4); o.staub(p.pos, 1.3); return true; }
    function rammSchritt(dt) {
      const R = K.ramme, e = R.e; R.t += dt; const da = A.lebt(e), x = da ? e.pos.x - p.pos.x : Math.sin(p.facing), z = da ? e.pos.z - p.pos.z : Math.cos(p.facing), l = Math.hypot(x, z) || 1; p.iFrames = Math.max(p.iFrames || 0, .15); if (da && l > 1.55 && R.t < .8) { const v = Math.min(W.ramme.tempo * klemm(R.t / .12, .4, 1), (l - 1.3) / Math.max(dt, .001)), y = o.boden(p.pos.x, p.pos.z, p.pos.y + .5); p.vel.set(x / l * v, p.pos.y - y > .1 ? -8 : 0, z / l * v); const vor = p.pos.clone(); A.bewege(dt, true); p.facing = Math.atan2(x, z); if (Math.random() < .7) A.funke(tmp.set(p.pos.x + zu() * .4, p.pos.y + .1, p.pos.z + zu() * .4), tmp2.set(zu(), 1.2, zu()), .9, .5, [.42, .40, .37], true); R.stau = p.pos.distanceTo(vor) < v * dt * .3 ? (R.stau || 0) + dt : 0; if (!(R.stau > .08)) { A.uhren(dt); return true; } }
      K.ramme = null; ende(true); const y = o.boden(p.pos.x, p.pos.z, p.pos.y + .6); if (p.pos.y - y < .6) { p.pos.y = y; aufsetzen(); } else { p.state = 'air'; p.onGround = false; } if (da && l < 2.6) { const m = A.mitte(e); o.brichAb(e); imStil = true; A.schaden(e, W.ramme.dmg, 'kick'); imStil = false; A.stosse(e, x / l, z / l, 14, 5); e.staggerT = Math.max(e.staggerT || 0, e.boss ? .6 : 1.3); for (const q of G.slice()) if (q !== e && A.lebt(q) && q.pos.distanceTo(e.pos) < 2.6) { A.schaden(q, W.ramme.dmg * .6, 'kick'); A.stosse(q, x / l + zu() * .4, z / l + zu() * .4, 9, 4); } A.kugel(m, 1.2, .42); splitter(m, 14, 7); o.halt(.07); o.ruck(.26); klang.schlag(1.1); K.zaehler.treffer++; if (o.kombo) o.kombo(); } return false;
    }

    /* ======================= Kampfstil ======================= */
    let imStil = false; const FOLGE = [{ art: 'punch', ziel: .40, arm: 'R', reich: 1.15, wuchtig: .6 }, { art: 'hook', ziel: .44, arm: 'L', reich: 1.10, wuchtig: .8 }, { art: 'punch3', ziel: .46, arm: 'R', reich: 1.15, wuchtig: 1 }, { art: 'hook2', ziel: .54, arm: 'R', reich: 1.15, wuchtig: 1.4, saeule: true, finisher: true }];
    K.stil = { folge: FOLGE, kick: (s) => ({ art: 'kick', ziel: .56, arm: 'R', reich: 1.25, wuchtig: 1.1, tritt: true, finisher: s >= 3 }),
      fern(type) {
        if (o.zu() || p.attack || p.state === 'climb') return false; if (K.traegt) return werfen(); if (!p.onGround) return sturzAb(); if (type !== 'punch' || K.rammeCd > 0) return false;
        for (const e of G) if (A.lebt(e) && Math.abs(e.pos.y - p.pos.y) < 1.5 && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 3.4) return false; const e = A.ziele(1, W.ramme.weit, .80).find((q) => Math.abs(q.pos.y - p.pos.y) < 1.2 && o.frei(p.pos.x, p.pos.y + 1, p.pos.z, q.pos.x, q.pos.y + 1, q.pos.z)); return e ? ramme(e) : false;
      } };
    K.trifft = function (e, art) {
      if (!o.ist() || A.eigen || imStil || p.flug || art !== 'punch' && art !== 'kick') return; const a = p.attack, s = a && a.stil, m = A.mitte(e), k = s && s.wuchtig || .5, x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, l = Math.hypot(x, z) || 1; imStil = true;
      try { splitter(m, 4 + Math.round(6 * k), 4 + 3 * k); A.kugel(m, .5 + .35 * k, .34); klang.schlag(.45 + .4 * k); if (RIESE) { RIESE.heiz(.022 + .02 * k); RIESE.trifft(e, m, k); } o.ruck(.06 + .10 * k); o.halt(.02 + .025 * k); if (A.lebt(e)) A.schaden(e, 8 + 8 * k, art); for (const q of G.slice()) if (q !== e && A.lebt(q)) { const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 3.1 && (dx * x + dz * z) / d / l > .15) { A.schaden(q, 12 * k, art); if (k >= .95) A.stosse(q, dx / d, dz / d, 8, 4); else q.staggerT = Math.max(q.staggerT || 0, .7); } }
        if (s && s.saeule) { const y = o.boden(e.pos.x, e.pos.z, e.pos.y + 1), b = V(e.pos.x, y, e.pos.z); saeule(b.x + x / l * .3, y, b.z + z / l * .3, 2.1, { r: 1, dauer: 1.3 }); ring(b, 1.15, 5, .9, .03, 1.1); A.flaeche(V(b.x, y + .7, b.z), 3.2, 16, 9, 7); A.welle(b, 5, .5); o.staub(b, 1.5); o.bruch(b, .6); klang.stampf(.7); o.halt(.07); } if (s && s.tritt && !e.boss) A.stosse(e, x / l, z / l, 13, 4.5);
      } finally { imStil = false; }
    };

    /* ======================= Haltung ======================= */
    const P = { b: 0 };
    K.pose = function (v) {
      if (AP && AP.an && AP.pose(v)) return;
      if (STEIG && STEIG.an && STEIG.pose(v)) return;
      if (!v || !v.marionette || !v.knochen) return; const s = Math.sin(A.zeit * 2.4), hv = Math.hypot(p.vel.x, p.vel.z), u = klemm(hv / 24, 0, 1), auf = klemm(p.vel.y / 14, -1, 1); P.b = 0;
      if (K.ramme) Object.assign(P, { h: [.08, 0, .84, .62, .45, 0], s: [.22, .25, 0], kopf: [-.35, -.35], hl: [.34, .16, 1.10], hr: [-.18, -.30, 1.02], fl: [.46, .14, .12, .3], fr: [-.52, -.13, .18, 1.2], b: .9 });
      else if (K.sturz) Object.assign(P, { h: [0, 0, .95, .30, 0, 0], s: [-.10, 0, 0], kopf: [.35, 0], hl: [.16, .10, 1.98], hr: [.16, -.10, 1.98], fl: [-.10, .15, .34, 1.1], fr: [-.24, -.15, .44, 1.3], b: 1 });
      else if (auf > .05) Object.assign(P, { h: [0, 0, .95, .22 + .20 * u, 0, 0], s: [-.05, 0, 0], kopf: [-.30, 0], hl: [-.26, .40, .92], hr: [.34, -.24, 1.62], fl: [.32, .13, .56, .2], fr: [-.34, -.13, .10, 1.2], b: 1 });
      else Object.assign(P, { h: [0, 0, .93, .12 + .1 * u, 0, 0], s: [.10, 0, 0], kopf: [.22, 0], hl: [.12, .62, 1.44 + .05 * s], hr: [.10, -.62, 1.40 - .05 * s], fl: [.24, .16, .30 + .02 * s, .1], fr: [-.10, -.16, .20 - .02 * s, .7], b: .7 });
      // Vor dem Aufschlag abfangen, Hände versetzt und Knie angewinkelt.
      if(!K.ramme && !K.sturz && auf<0 && !K.traegt){
        const druck=klemm(-auf*1.35,0,1);
        P.s=[.11+.18*druck,-.13*druck,0];
        P.hl=[.26,.49,1.34+.20*druck]; P.hr=[.04,-.44,1.15-.19*druck];
        P.fl=[.31,.20,.28+.21*druck,.12];P.fr=[-.18,-.21,.18,.62+druck*.29];
      }
      A.haltung(v, P, K.ein);
      if(!K.traegt)for(const seite of ['L','R'])v.handForm?.(seite,K.sturz||K.ramme?'faust':'halten',null,null,K.ein);
    };
    let hocke = 0; const PH = {};
    function hockePose(dt, v) {
      const an_ = K.laden >= .06; hocke = klemm(hocke + (an_ ? dt * 7 : -dt * 9), 0, 1); if (hocke <= .01 || K.flug || !v || !v.marionette || !v.knochen || p.state !== 'ground') return; const u = klemm(K.laden / W.sprung.lade, 0, 1), z = .012 * Math.sin(A.zeit * 46) * u; Object.assign(PH, { h: [-.12 - .10 * u, z, .72 - .20 * u, .10, 0, 0], s: [.42 + .16 * u, 0, 0], kopf: [-.40, 0], hl: [-.34 - .14 * u, .40, .66], hr: [-.34 - .14 * u, -.40, .66], fl: [.16, .24, 0, .05], fr: [-.14, -.24, 0, .25], b: 0 }); A.haltung(v, PH, hocke);
    }

    /* ======================= Klang ======================= */
    const klang = { sprung(u) { S.noise(.35 + .3 * u, .16 + .16 * u, 0, { tp: 700 }); S.tone(62, .35 + .3 * u, 'sine', .20 + .16 * u, 1.9); }, stampf(u) { if (S.ton) S.ton('knall', { v: .55 * u, rate: .55, streu: .08 }); S.tone(44, .55, 'sine', .34 * u, .5); S.noise(.30, .26 * u, 0, { tp: 520 }); }, stoss(i) { S.noise(.12, .13, 0, { tp: 900 + i * 60 }); S.tone(84 + i * 6, .16, 'square', .05, .5); }, schlag(k) { if (S.ton) S.ton('schlag', { v: .5 * k, rate: .72, streu: .1 }); S.tone(74, .22, 'sine', .22 * k, .5); S.noise(.07, .18 * k, 1100); }, wurf(u) { S.noise(.24, .10 + .08 * u, 700); S.tone(140, .22, 'triangle', .08, 1.6); }, krach(w) { if (S.ton) { S.ton(w ? 'krach' : 'knall', { v: .85, rate: w ? .92 : .6 }); if (w) S.ton('blech', { v: .6, bei: .06 }); } S.tone(40, .8, 'sine', .32, .5); }, heben() { S.noise(.5, .16, 0, { tp: 480 }); S.tone(52, .5, 'sawtooth', .06, 1.5); if (S.ton) S.ton('blech', { v: .22, rate: .7 }); }, tritt() { S.noise(.07, .10, 0, { tp: 1000 }); S.tone(92, .10, 'sine', .08, .6); }, koerner() { S.noise(.05, .05, 0, { tp: 1500 }); S.tone(150 + Math.random() * 90, .05, 'triangle', .03, .7); }, griff() { S.noise(.08, .14, 900); S.tone(120, .1, 'square', .06, .7); }, grollen() { S.noise(1.2, .22, 0, { tp: 240 }); S.tone(38, 1.1, 'sine', .24, 1.4); }, beben() { S.noise(1.8, .34, 0, { tp: 300 }); S.tone(34, 1.7, 'sine', .36, .7); }, voll() { S.tone(96, .25, 'triangle', .14, 1.5); }, leer() { S.tone(120, .09, 'square', .04, .8); } };
    K.klang = klang;
    K.tuerArt = null;

    /* ======================= Je Bild ======================= */
    A.wach = () => FE.laeuft() || flieger.length > 0 || wuerfe.some((q) => q.z !== 'frei') || K.helfer;
    K.takt = function (dt, v) {
      K.stoss193=Math.max(0,(K.stoss193||0)-dt*.72);
      const da = o.ist(); for (const n of ['steinCd', 'blockCd', 'reiheCd', 'bebenCd', 'rammeCd', 'haltT']) if (K[n] > 0) K[n] = Math.max(0, K[n] - dt);
      if (!da && RIESE && RIESE.an) RIESE.weg(true); if (!da && (K.flug || K.traegt || K.griff || K.laden >= 0)) K.ende(false); if (p.dead) { if (K.flug) ende(false); if (K.traegt) ablegen(); K.laden = -1; }
      if (K.spaeter && (K.spaeter.t -= dt) <= 0) { const f = K.spaeter.f; K.spaeter = null; f(); } if (K.folge) { for (const q of K.folge) if (!q.weg && (q.t -= dt) <= 0) { q.weg = true; q.f(); } if (K.folge && K.folge.every((q) => q.weg)) K.folge = null; }
      if (o.heber && o.heber.takt) o.heber.takt(); if (AP) AP.takt(dt);
      FE.takt(dt); for (let i=K.wall.length-1;i>=0;i--) if(K.wall[i].t>=K.wall[i].d-.1) K.wall.splice(i,1); wuerfeTakt(dt); fliegerTakt(dt); A.takt(dt, da); if (!da) return;
      if (K.haltT > 0 && p.onGround && !K.flug) { p.vel.x *= Math.max(0, 1 - 12 * dt); p.vel.z *= Math.max(0, 1 - 12 * dt); }
      if (K.steinT >= 0) {
        K.steinT += dt; const q = wuerfe[8], u = klemm((K.steinT - .12) / W.stein.lade, 0, 1);
        if (o.zu() || p.dead) K.steinT = -1; else if (K.steinT > .15 && !(o.tasten.KeyQ || K.taste > 0)) { K.steinT = -1; steinLos(u); }
        else {
          const si = Math.sin(p.facing), co = Math.cos(p.facing); K.steinOrt = K.steinOrt || V(); K.steinOrt.set(p.pos.x + si * (.30 - .34 * u) - co * (.46 + .12 * u), p.pos.y + 1.14 + .42 * u, p.pos.z + co * (.30 - .34 * u) + si * (.46 + .12 * u));
          if ((K.sammelT = (K.sammelT || 0) - dt) <= 0) { K.sammelT = .07; FE.sammle(p.pos, () => K.steinT >= 0 ? K.steinOrt : null, u < 1 ? 3 : 1, .30, { gr: .10 + .08 * u, streu: .05, weit: 1.1 }); if (Math.random() < .5) klang.koerner(); }
          if (q.z === 'frei') { const w = klemm(K.steinT / .15, 0, 1); q.m.visible = true; q.m.position.copy(K.steinOrt); q.m.position.y += .14 + .20 * u; q.m.scale.setScalar(.08 + .16 * w + .28 * u); q.m.rotation.y += dt * (3 + 5 * u); q.m.rotation.x += dt * 2; } if (v && v.greif) v.greif('right', K.steinOrt, klemm(K.steinT / .10, 0, 1));
          FE.stoff.userData.glut && (FE.stoff.userData.glut.value = .5 + .9 * u);
        }
      } else { if (wuerfe[8].z === 'frei') wuerfe[8].m.visible = false; if (FE.stoff.userData.glut) FE.stoff.userData.glut.value += (.35 - FE.stoff.userData.glut.value) * Math.min(1, dt * 4); } if (K.taste > 0) K.taste -= dt;
      ladeTakt(dt, v); hockePose(dt, v); gestenTakt(dt, v); griffTakt(dt); kugelTakt(dt); trageTakt(dt, v); K.ausbauTakt(dt, v); if (RIESE) RIESE.takt(dt, v);
      /* Die Naehte glimmen, wenn Kraft in ihm steckt */ const soll = klemm(.85 + 1.6 * klemm(K.laden / W.sprung.lade, 0, 1) + (K.haut > 0 ? 1.4 : 0) + (K.berg || K.sturz ? 1.8 : 0), 0, 3.2); K.glut = (K.glut || 1) + (soll - (K.glut || 1)) * (1 - Math.exp(-dt * 6)); if (o.leuchte) o.leuchte(K.glut);
    };
    K.werk310 = { saeule };
    K.aktion = function (n, a) {
      if (!o.ist() || p.dead) return false; if (o.haelt && o.haelt()) return n !== 'gleiten'; if (K.berg || K.ramme) return n !== 'gleiten'; if (AP && AP.an && (n === 'sprung' || n === 'schwung' || n === 'katapult')) { if (AP.an.t > .10) AP.sprung(); else AP.an.gleich = true; return true; } if ((STEIG && STEIG.an || AP && AP.an) && n !== 'sprung' && n !== 'schwung') return true;
      switch (n) {
        case 'sprung': if (STEIG && STEIG.an) { STEIG.sprung(); K.ein = 0; K.flugT = 0; return true; } if (K.flug) return true; if (o.zu()) return false; if (p.onGround && p.state === 'ground' && !o.gesperrt() && !p.attack) { if (K.laden < 0) { K.laden = 0; K.ladeVoll = false; } return true; } return p.state !== 'climb' && !p.onGround ? true : false;
        case 'schwung': if (STEIG && STEIG.an) return true; p.keinHaltCd = 0; if (!K.flug && p.onGround && p.state === 'ground' && o.schwungKnopf() && !o.gesperrt() && !o.zu() && K.laden < 0) { K.laden = 0; K.ladeVoll = false; } return true;
        case 'katapult': if (p.onGround && !o.gesperrt() && !o.zu() && K.laden < 0) abheben(1); return true;
        case 'netz': if (K.traegt) return werfen(); if (o.zu() || K.steinCd > 0 || K.steinT >= 0 || K.griff) return true; K.steinT = 0; if (!o.tasten.KeyQ) K.taste = .05; return true;
        case 'zug': return packen(); case 'symbiont': return o.gesperrt() ? true : beben(); case 'griff': return p.onGround ? (o.zu() ? true : K.traegt ? werfen() : reihe()) : sturzAb() || true; case 'welle': K.reiheCd = 0; if (p.onGround) bebenKlein(); return true;
        case 'angriff': if (K.traegt) return werfen(); if (K.griff || K.laden >= 0) return true; return K.flug ? sturzAb() : false; case 'haken': return K.traegt || K.flug ? (K.flug ? sturzAb() : werfen()) : false; case 'ausweichen': return K.flug || !!K.traegt; case 'gleiten': return true; case 'klettern': { if (K.traegt || K.flug || K.laden >= 0 || K.griff || p.pos.y > 1e5 || !STEIG || !a) return true; const v = p.vel.clone(); flugAb(); p.vel.copy(v); if (!STEIG.start(a)) ende(false); return true; }
      } return false;
    };
    function bebenKlein() { const m = p.pos.clone(); geste('reihe'); K.spaeter = { t: .27, f: () => { wucht(m, 6, 26, 11); ring(m, 2.6, 7, .85, .08, 1.05); klang.stampf(.9); } }; }
    K.anzeige = () => { const H = K.traegt; return [{ k: 'Q', n: H ? 'Werfen' : 'Stein', v: H ? 1 : K.steinT >= 0 ? klemm(K.steinT / W.stein.lade, 0, 1) : 1 - K.steinCd / W.stein.cd, an: K.steinT >= 0 || !!H }, { k: 'E', n: H ? 'Werfen' : 'Packen', v: H ? 1 : 1 - K.blockCd / W.block.cd, an: !!H }, { k: 'G', n: p.onGround ? 'Reihe' : 'Einschlag', v: 1 - K.reiheCd / W.reihe.cd, zu: K.reiheCd > 0 && p.onGround }, { k: 'T', n: 'Beben', v: 1 - K.bebenCd / W.beben.cd, zu: K.bebenCd > 0 }, { k: '␣', n: 'Sprung', v: K.laden >= 0 ? klemm(K.laden / W.sprung.lade, 0, 1) : 1, an: K.laden >= 0 }, { k: 'B', n: RIESE && RIESE.an ? 'Berg' : 'Bergform', v: RIESE ? (RIESE.an ? RIESE.rest / RIESE.dauer : RIESE.glut) : 0, an: !!(RIESE && RIESE.an), zu: !(RIESE && (RIESE.an || RIESE.glut >= 1)) }]; };
    K.hinweise = { deckung: ['Deckung brechen'], wand: null, netz: null, ramme: null, luftEnde: ['Einschlag', 'F', 'Y', 'Tritt'], salve: ['Schulterstoß', 'Klick', 'X', 'Schlag'], feger: ['Stampftritt'], abschluss: ['Stampftritt'], luft: ['Einschlag'], finale: ['Säulenfaust'] };
    K.knoepfe = { tSchwung: 'Laden', tNetz: 'Stein', tZip: 'Packen', tWurf: 'Reihe', tSymbiont: 'Beben', tKatapult: 'Weitsatz', tGleiten: 'Tempo' };
    K.hilfe = [['Leertaste halten', 'Kraft sammeln, loslassen: Riesensprung'], ['V', 'Riesensprung mit voller Kraft'], ['In der Luft: Klick oder G', 'von oben einschlagen'], ['E', 'Gegner, Auto oder Felsblock packen; nochmal: werfen'], ['Q', 'Stein werfen. Halten, um einen größeren Felsbrocken zu werfen.'], ['G', 'Bodenschlag, eine Reihe Säulen nach vorn'], ['T', 'Erdbeben'], ['B', 'Bergform (wenn die Glut voll ist)'], ['Klick', 'schwere Fäuste, auf Abstand Schulterstoß'], ['F / R', 'Stampftritt / Haken'], ['Gegen ein Haus springen', 'er federt in der Fassade ab: Leertaste stößt ab, sonst klettert er weiter'], ['An der Wand', 'Steintritte: hoch, runter, seitwärts'], ['1', 'Erdkraft: heilen (ein Fokus-Feld)'], ['2', 'Säulenfaust'], ['3', 'Bergsturz (zwei Felder)']];
    K.worte = [[/Stoppe es mit drei Treffern – Rammen zählt/, 'Drei Treffer mit Steinen (Q) oder einem Auto (E)'], [/ein Netz \(Q\) hält ihn fest/, 'ein Stein (Q) stoppt ihn'], [/Netz oder Schlag/, 'Stein oder Schlag'], [/Netz \(Q\)/g, 'Stein (Q)'], [/^🕸️ /, '✋ '], [/an die Wand netzen/, 'mit dem Bodenschlag (G) umwerfen'], [/Flieg durch alle Ringe/, 'Spring durch alle Ringe']];

    /* ======================= Ausbau (koennen.js) ======================= */
    const W0 = JSON.parse(JSON.stringify(W)); let regt = 0;
    K.staerken = function (hat) {
      const f = 1 + .10 * hat('faust'), w = 1 + .12 * hat('wurf'), s = 1 + .09 * hat('beine'), b = 1 + .12 * hat('beben'), a = 1 + .15 * hat('aufprall'); regt = hat('erde');
      for (const n of ['stein', 'block', 'wagen', 'packen']) W[n].dmg = W0[n].dmg * w; W.stein.voll = W0.stein.voll * w; W.wagen.weit = W0.wagen.weit * (1 + .08 * hat('wurf')); W.ramme.dmg = W0.ramme.dmg * f; W.reihe.dmg = W0.reihe.dmg * f; W.reihe.zahl = W0.reihe.zahl + 2 * hat('reihe'); W.reihe.cd = W0.reihe.cd - .4 * hat('reihe'); W.stein.lade = W0.stein.lade * (1 - .15 * hat('griffig')); W.block.cd = W0.block.cd * (1 - .25 * hat('griffig'));
      W.sprung.hoch = W0.sprung.hoch * s; W.sprung.vor = W0.sprung.vor * s; W.sprung.lade = W0.sprung.lade * (1 - .12 * hat('beine')); W.beben.dmg = W0.beben.dmg * b; W.beben.cd = W0.beben.cd - 3 * hat('beben'); W.sturz.dmg = W0.sturz.dmg * a; W.sturz.weit = W0.sturz.weit * (1 + .08 * hat('aufprall')); W.landung.dmg = W0.landung.dmg * a; W.saeule.dmg = W0.saeule.dmg * (1 + .2 * hat('berg')); W.berg.dmg = W0.berg.dmg * (1 + .2 * hat('berg'));
    };
    K.modul = function (id) {
      if (id === 'horcht') {
        if (!p.onGround || K.traegt || K.flug) { o.popup('Freien Stand am Boden suchen'); return false; }
        const x = Math.sin(p.facing), z = Math.cos(p.facing), a = p.pos, plaetze = [];
        for (let i = -2; i <= 2; i++) {
          const d = 2.85 - i * i * .12, X = a.x + x*d + z*i*.95, Z = a.z + z*d - x*i*.95, y = o.boden(X,Z,a.y+.9);
          if (Math.abs(y-a.y) < .75 && o.frei(a.x,a.y+.9,a.z,X,y+.9,Z)) plaetze.push({X,y,Z,i});
        }
        if (!plaetze.some(s=>!s.i)) { o.popup('Mehr Platz vor dir nötig'); return false; }
        geste('reihe'); klang.stampf(.65); o.schlagBild();
        for (const {X,y,Z,i} of plaetze) K.wall.push(saeule(X,y,Z,2.55-.18*Math.abs(i), { r:1.32, warte:.12+.065*Math.abs(i), dauer:5, einzeln:true }));
        return true;
      }
      if (id === 'haut') { K.haut = 8; K.zaehler.haut = (K.zaehler.haut || 0) + 1; ring(p.pos, 1.1, 6, 1, 0, .9); A.kugel(V(p.pos.x, p.pos.y + 1, p.pos.z), 2, .8); klang.stampf(.6); if (o.sag) o.sag('haut'); return true; } return false;
    };
    /* Steinhaut: wer zuschlaegt, tut sich selbst weh */
    K.gekontert = function (von) { if (!(K.haut > 0) || !von) return; const e = A.nah(V(von.x, von.y, von.z), 3); if (!e) return; const m = A.mitte(e); splitter(m, 8, 5); o.brichAb(e); A.schaden(e, 14, 'punch'); e.staggerT = Math.max(e.staggerT || 0, .9); klang.schlag(.6); };
    K.ausbauTakt = function (dt) { if (K.haut > 0) { K.haut -= dt; if ((K.hautT -= dt) <= 0) { K.hautT = .16; A.funke(tmp.set(p.pos.x + zu() * .5, p.pos.y + .3 + Math.random() * 1.4, p.pos.z + zu() * .5), tmp2.set(zu(), .8, zu()), .05, .5, null, false, 1); } } if (regt && p.onGround && !p.dead && p.hp < o.hpMax() && Math.hypot(p.vel.x, p.vel.z) < .6) p.hp = Math.min(o.hpMax(), p.hp + 2.5 * dt); };
    return K;
  };
})();
