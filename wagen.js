/* ======================= Wagen: neue Bauarten, Tueren, Beulen =======================
   1. baue(kind): sechs weitere Bauarten zu den sechs aus city-visuals.js:
      6 Pickup, 7 Lieferwagen, 8 Kleinwagen, 9 Cabrio, 10 Klassiker, 11 Muscle.
   2. tuer(mesh): schneidet die Fahrertuer aus der fertigen Karosserie und
      haengt sie an ein Scharnier. Geht mit jeder Bauart, weil nicht das
      Modell, sondern seine Dreiecke geteilt werden.
   3. beule(mesh, ...): drueckt Blech und Glas an der getroffenen Stelle ein.
   window.CITY_WAGEN */
(function () {
  'use strict';
  const cache = new Map();
  const V = {
    6: { name: 'Rancher', hl: 2.58, rad: .40, rz: [1.52, -1.52], roof: 1.92, hip: .93, belt: 1.16, nose: 1.08, a: .50, c: -.42, tail: -.56, width: .77, foot: 1.12, leather: 0x4a3a30, zweisitzer: true, seatZ: .16, art: 'pickup' },
    7: { name: 'Kurier', hl: 2.52, rad: .36, rz: [1.52, -1.50], roof: 2.28, hip: 1.02, belt: 1.24, nose: 1.02, a: 1.10, c: -2.30, tail: -2.40, width: .90, foot: 1.62, leather: 0x32363d, seatZ: .50, art: 'van', zweisitzer: true },
    8: { name: 'Pico', hl: 1.86, rad: .33, rz: [1.20, -1.18], roof: 1.86, hip: .92, belt: 1.08, nose: .92, a: .50, c: -1.26, tail: -1.62, width: .74, foot: 1.02, leather: 0x7a5a3c, seatZ: .10, art: 'klein' },
    9: { name: 'Riviera', hl: 2.22, rad: .35, rz: [1.36, -1.32], roof: 1.60, hip: .70, belt: .98, nose: .80, a: .44, c: -.9, tail: -.95, width: .74, foot: .98, leather: 0xa8552e, seatZ: -.05, art: 'cabrio', offen: true },
    10: { name: 'Monarch', hl: 2.58, rad: .36, rz: [1.56, -1.50], roof: 1.74, hip: .80, belt: 1.05, nose: .90, a: .46, c: -1.02, tail: -1.42, width: .74, foot: .98, leather: 0xc2a27a, seatZ: .0, art: 'klassiker' },
    11: { name: 'Bison', hl: 2.44, rad: .37, rz: [1.48, -1.36], roof: 1.62, hip: .68, belt: 1.00, nose: .86, a: .30, c: -.92, tail: -1.62, width: .72, foot: .98, leather: 0x24272c, seatZ: -.12, art: 'muscle', sport: true },
    12: { name: 'Strada GT', hl: 2.36, rad: .35, rz: [1.43,-1.4], roof: 1.57, hip:.655, belt:.96, nose:.79, a:.41,c:-.69,tail:-1.71,width:.695,foot:1.14,leather:0x863729,seatZ:-.12,art:'sport',sport:true,zweisitzer:true,serie:'gt' },
    13: { name: 'Nordkap', hl: 2.48, rad:.405, rz:[1.49,-1.48],roof:2.025,hip:.97,belt:1.21,nose:1.08,a:.635,c:-1.9,tail:-2.265,width:.825,foot:1.085,leather:0x463c32,seatZ:.105,art:'suv',suv:true,serie:'trail' },
    14: { name: 'Sillage', hl:2.49,rad:.375,rz:[1.53,-1.49],roof:1.74,hip:.785,belt:1.075,nose:.92,a:.57,c:-1.23,tail:-1.98,width:.754,foot:1.145,leather:0xcfa777,seatZ:.04,art:'limo',premium:true,serie:'ev' },
  };
  const NACHB = 0x151e2a, CHROM = 0xc6ced3;

  function spec(kind) {
    const S = V[kind], seat = { x: .44, y: S.hip, z: S.seatZ };
    return Object.assign({ premium: false, sport: false, suv: false, seat, wheel: { x: seat.x, y: seat.y + .276, z: seat.z + .437, r: .174, tilt: .32 } }, S);
  }
  /* Seitenstreifen aus Querschnitten [z, x, oben]; low = Schwellerhoehe. */
  function flanke(b, liste, farbe, low) {
    for (const s of [-1, 1]) {
      const sl = liste.map(([z, x, y]) => [[s * .84, low, z], [s * (x - .03), low + .03, z], [s * (x - .008), low + .17, z], [s * x, y - .20, z], [s * (x + .010), y - .10, z], [s * (x - .040), y, z], [s * .83, y, z]]);
      for (let i = 1; i < sl.length; i++) for (let j = 0; j < 6; j++) { const q = [sl[i - 1][j], sl[i - 1][j + 1], sl[i][j + 1], sl[i][j]]; b.quad(...(s > 0 ? q : q.reverse()), farbe); }
    }
  }
  function radlauf(b, z, r, x, farbe, dick) {
    for (const s of [-1, 1]) { let v; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12, p = [s * x, r - .01 + (r + .045) * Math.sin(a), z + (r + .05) * Math.cos(a)]; if (v) b.beam(v, p, dick, dick, farbe); v = p; } }
  }
  function kanzel(open, trim, glass, S, farbe, dach, hinten) {
    const rb = S.roof - .079, A0 = S.belt - .018;
    for (const s of [-1, 1]) {
      const A = [s * .885, A0, S.foot], B = [s * S.width, rb, S.a], C = [s * S.width, rb, S.c], D = [s * .885, S.belt + .008, S.tail], post = S.post !== undefined ? S.post : S.seat.z - .40;
      trim.beam(A, B, .05, .058, NACHB); open.beam(B, A, .054, .041, dach); trim.beam(B, C, .052, .056, NACHB); trim.beam(D, A, .03, .048, NACHB);
      open.beam(C, D, S.art === 'klassiker' ? .06 : .11, .12, dach); trim.beam([s * .879, S.belt, post], [s * (S.width + .004), rb, post - .05], .046, .085, NACHB);
      if (hinten) {   // Lieferwagen: hinter der Tuer geschlossenes Blech
        const u = [s * .885, S.belt, post], o = [s * S.width, rb, post - .05], q = [D, C, o, u]; open.quad(...(s > 0 ? q : q.reverse()), dach);
        const g = [u, o, B, A]; glass.quad(...(s > 0 ? g : g.reverse()), 0xffffff);
      } else { const g = [D, C, B, A]; glass.quad(...(s > 0 ? g : g.reverse()), 0xffffff); }
    }
    const w = S.width, f = S.foot; glass.quad([-.885, A0, f], [.885, A0, f], [w, rb, S.a], [-w, rb, S.a], 0xffffff);
    if (hinten) open.quad([-.885, S.belt, S.tail], [-w, rb, S.c], [w, rb, S.c], [.885, S.belt, S.tail], dach);
    else glass.quad([-.885, S.belt + .008, S.tail], [-w, rb, S.c], [w, rb, S.c], [.885, S.belt + .008, S.tail], 0xffffff);
  }
  function dachhaut(L, b, S, farbe) { L(b, [[S.c - .07, S.width - .05, S.roof - .11, S.roof - .06], [S.c + .13, S.width + .02, S.roof - .08, S.roof - .008], [S.a - .20, S.width + .018, S.roof - .08, S.roof], [S.a + .06, S.width - .02, S.roof - .106, S.roof - .062]], farbe); }

  function teile(W, kind, farbe) {
    const key = kind + ':' + farbe; if (cache.has(key)) return cache.get(key);
    const S = spec(kind), o = new W.Batch(), t = new W.Batch(), g = new W.Batch(), l = new W.Batch(), L = W.loft, H = S.hl, b = S.belt, n = S.nose, low = S.art === 'pickup' ? .40 : .30;
    const zwei = { 8: 0xeef0ee, 10: 0xf0ead8 }[kind], dach = zwei ? new W.T.Color(zwei).multiplyScalar(.86).getHex() : farbe, rh = S.rz[1], rv = S.rz[0];
    /* Boden und Schweller */
    L(o, [[-H + .02, .74, low + .05, low + .14], [-H + .35, .92, low - .05, low + .06], [H - .45, .92, low - .05, low + .06], [H - .02, .745, low + .05, low + .14]], S.art === 'pickup' ? NACHB : farbe);
    if (S.art === 'pickup') {
      L(o, [[.94, .92, .38, b - .04], [1.2, .94, .37, b - .01], [2.1, .935, .38, n + .05], [H - .10, .90, .42, n], [H, .84, .46, n - .06]], farbe);
      flanke(o, [[-.62, .93, b], [.1, .945, b - .004], [.98, .94, b - .02]], farbe, .37);
      L(o, [[-.62, .92, .40, b], [-.55, .92, .40, b]], farbe);
      /* Ladeflaeche: Boden, Bordwaende, Heckklappe */
      t.box(1.74, .06, H - .62, 0, .72, -(H + .62) / 2, 0x2b3036);
      for (let i = -3; i <= 3; i++) t.box(.05, .025, H - .70, i * .22, .765, -(H + .62) / 2, 0x3a4149);
      for (const s of [-1, 1]) { o.softBox(.10, .74, H - .64, s * .895, .795, -(H + .60) / 2, farbe); t.box(.13, .045, H - .66, s * .895, 1.19, -(H + .60) / 2, NACHB); }
      o.softBox(1.78, .56, .08, 0, .90, -H + .06, farbe); t.box(.36, .05, .03, 0, 1.06, -H + .012, CHROM);
      o.box(1.72, .60, .05, 0, .92, -.66, farbe);
    } else if (S.art === 'van') {
      L(o, [[-H, .88, .32, b], [-H + .16, .95, .30, b + .01], [-1.0, .95, .29, b + .01]], farbe);
      L(o, [[1.50, .93, .30, b - .04], [1.72, .945, .30, b - .10], [2.20, .92, .32, n + .02], [H, .82, .40, n - .10]], farbe);
      flanke(o, [[-1.02, .95, b + .01], [.10, .955, b], [1.52, .945, b - .02]], farbe, .29);
    } else if (S.art === 'klein') {
      L(o, [[-H, .76, .36, b - .20], [-H + .14, .90, .29, b - .05], [S.tail + .02, .925, .27, b + .01], [-.92, .92, .27, b - .01]], farbe);
      L(o, [[.92, .915, .27, b - .03], [1.14, .925, .27, b - .06], [1.60, .90, .29, n + .02], [H - .02, .78, .38, n - .10]], farbe);
      flanke(o, [[-.94, .93, b], [.0, .945, b - .004], [.94, .935, b - .02]], farbe, .28);
    } else if (S.art === 'klassiker') {
      L(o, [[-H, .72, .40, b - .22], [-H + .16, .90, .30, b - .10], [-1.62, .935, .28, b - .02], [S.tail + .1, .93, .28, b]], farbe);
      L(o, [[.94, .92, .28, b - .02], [1.4, .94, .28, b - .015], [2.1, .92, .30, n + .06], [H - .10, .86, .36, n], [H, .76, .44, n - .10]], farbe);
      flanke(o, [[-1.36, .94, b + .01], [-.40, .95, b], [.96, .945, b - .01]], farbe, .28);
      for (const s of [-1, 1]) {   // Heckflossen, Chromleisten, zweite Farbe
        o.quad(...(s > 0 ? [[.90, b - .06, -1.30], [.93, b - .06, -H + .06], [.965, b + .24, -H + .02], [.90, b, -1.36]] : [[-.90, b, -1.36], [-.965, b + .24, -H + .02], [-.93, b - .06, -H + .06], [-.90, b - .06, -1.30]]), farbe);
        o.quad(...(s > 0 ? [[.84, b - .06, -1.30], [.84, b, -1.36], [.93, b + .24, -H + .02], [.86, b - .06, -H + .06]] : [[-.86, b - .06, -H + .06], [-.93, b + .24, -H + .02], [-.84, b, -1.36], [-.84, b - .06, -1.30]]), farbe);
        t.beam([s * .965, .70, -2.40], [s * .965, .70, 2.30], .018, .03, CHROM); t.beam([s * .955, b - .16, -2.44], [s * .958, .72, .10], .016, .026, CHROM);
        l.softBox(.10, .16, .05, s * .90, b + .06, -H - .005, 0xe2362f);
      }
      t.softBox(1.76, .13, .12, 0, .47, H + .02, CHROM); t.softBox(1.74, .13, .12, 0, .47, -H - .01, CHROM);
      for (const s of [-1, 1]) t.softBox(.12, .22, .14, s * .52, .50, H + .05, CHROM);
      for (let i = 0; i < 5; i++) t.box(1.16, .016, .02, 0, .60 + i * .045, H + .012, CHROM);
    } else {
      const mu = S.art === 'muscle', hb = mu ? b + .02 : b - .02;
      L(o, [[-H, .78, .36, b - .16], [-H + .16, .92, .28, hb - .03], [S.tail - .1, .945, .27, hb], [-.86, .93, .27, b - .01]], farbe);
      L(o, [[.90, .91, .27, b - .04], [1.2, .935, .27, b - .03], [2.0, .92, .30, n + .06], [H - .02, .80, .38, n - .04]], farbe);
      flanke(o, [[-.88, .94, b], [.0, .945, b - .006], [.92, .935, b - .022]], farbe, .28);
      if (mu) {   // Hutze, Streifen, Spoiler
        o.softBox(.56, .085, .62, 0, b + .005, 1.42, farbe); t.box(.44, .05, .03, 0, b + .02, 1.735, 0x0c1016);
        for (const s of [-1, 1]) { t.box(.17, .008, .95, s * .16, b + .052, 1.36, 0xe9ecee); t.box(.17, .008, S.a - S.c - .1, s * .16, S.roof + .003, (S.a + S.c) / 2, 0xe9ecee); t.box(.17, .010, .70, s * .16, hb + .006, -1.98, 0xe9ecee); }
        o.softBox(1.60, .05, .22, 0, hb + .15, -H + .16, farbe); for (const s of [-1, 1]) o.box(.06, .14, .14, s * .66, hb + .07, -H + .18, farbe);
        for (const s of [-1, 1]) t.box(.10, .05, .06, s * .55, .33, -H - .01, CHROM);
      }
    }
    if (S.offen) {
      /* Cabrio: Scheibenrahmen, Persenning, Ueberrollbuegel */
      const rb = S.roof - .04, w = S.width; g.quad([-.86, b - .02, S.foot], [.86, b - .02, S.foot], [w, rb, S.a], [-w, rb, S.a], 0xffffff);
      for (const s of [-1, 1]) { t.beam([s * .875, b - .02, S.foot], [s * w, rb, S.a], .045, .05, CHROM); t.softBox(.05, .30, .05, s * .44, b + .22, -.52, CHROM); }
      t.beam([-w, rb, S.a], [w, rb, S.a], .045, .045, CHROM); t.beam([-.60, b + .37, -.52], [.60, b + .37, -.52], .05, .05, CHROM); for (const s of [-1, 1]) t.beam([s * .60, b + .37, -.52], [s * .66, b, -.52], .05, .05, CHROM);
      L(t, [[-1.34, .76, b - .04, b + .01], [-1.16, .80, b - .02, b + .11], [-.92, .80, b - .02, b + .06]], 0x3a2a22);
      L(o, [[-1.62, .93, b - .10, b - .012], [-1.30, .93, b - .10, b]], farbe);
    } else { kanzel(o, t, g, S, farbe, dach, S.art === 'van'); dachhaut(L, o, S, dach); }
    /* Anbauteile */
    const griffZ = S.art === 'van' ? [S.seat.z - .24, -.35] : S.zweisitzer || S.sport || S.offen ? [S.seat.z - .26] : [-.88, S.seat.z - .1];
    const post = S.seat.z - .40, vz = S.art === 'van' ? 1.40 : .82;
    for (const s of [-1, 1]) {
      for (const z of griffZ) t.softBox(.022, .03, .165, s * .962, b - .125, z, CHROM);
      t.beam([s * .958, b - .06, post], [s * .952, .42, post], .010, .012, NACHB); t.beam([s * .958, b - .06, vz], [s * .952, .42, vz], .010, .012, NACHB);
      const mz = S.foot - .40; t.beam([s * .87, b, mz + .07], [s * .99, b + .08, mz + .02], .027, .023, NACHB); o.softBox(.15, S.art === 'van' || S.art === 'pickup' ? .20 : .09, .16, s * 1.0, b + (S.art === 'van' || S.art === 'pickup' ? .15 : .095), mz, farbe); t.box(.115, S.art === 'van' || S.art === 'pickup' ? .16 : .06, .013, s * 1.0, b + (S.art === 'van' || S.art === 'pickup' ? .15 : .095), mz - .085, 0x72889a);
      if (S.art === 'klassiker' || S.art === 'klein' || S.art === 'muscle') {   // Rundscheinwerfer
        const T3 = W.T, zyl = (r, d, z, c, ziel, dx) => { const q = new T3.CylinderGeometry(r, r, d, 16).toNonIndexed(), m = new T3.Matrix4().makeRotationX(Math.PI / 2); m.setPosition(s * dx, n - .13, z); ziel.geometry(q, c, m); q.dispose(); };
        for (const dx of S.art === 'klein' ? [.58] : [.50, .70]) { const r = S.art === 'klein' ? .125 : .085; zyl(r + .018, .05, H - .02, CHROM, t, dx); zyl(r, .06, H - .012, 0xe9f4fb, l, dx); }
      } else { t.softBox(.36, .15, .04, s * .60, n - .10, H - .005, NACHB); l.softBox(.28, .085, .03, s * .60, n - .09, H + .012, 0xe6f3fb); }
      if (S.art === 'van') t.box(.012, .02, 1.7, s * .958, b - .02, -1.45, NACHB);
    }
    radlauf(t, rv, S.rad, .965, S.art === 'pickup' ? NACHB : 0x384553, S.art === 'pickup' ? .05 : .024); radlauf(t, rh, S.rad, S.art === 'pickup' ? .955 : .965, S.art === 'pickup' ? NACHB : 0x384553, S.art === 'pickup' ? .05 : .024);
    if (S.art !== 'klassiker') { t.softBox(.80, .17, .05, 0, n - .26, H, NACHB); for (let j = 0; j < 4; j++) t.box(.74, .012, .014, 0, n - .32 + j * .04, H + .028, S.art === 'pickup' ? CHROM : 0x697882); t.softBox(1.62, .15, .10, 0, .44, H - .01, S.art === 'pickup' ? CHROM : NACHB); t.softBox(1.62, .15, .10, 0, .45, -H + .01, S.art === 'pickup' ? CHROM : NACHB); }
    t.softBox(.31, .10, .02, 0, S.art === 'pickup' ? .62 : b - .38, -H - .02, 0xb3bfc9); t.softBox(.25, .082, .021, 0, .55, H + .045, 0xc0c7ca);
    /* Innenraum: die Einrichtung liegt im Kasten zwischen Schweller und Gurt. */
    W.cabin(t, S);
    if (S.art === 'van') { t.box(1.66, .95, .04, 0, 1.55, S.seat.z - .52, 0x59626b); }
    const r = [o.finish(), t.finish(), g.finish(), l.finish()]; cache.set(key, r); return r;
  }
  const radGeo = new Map();
  function rad(W, S, kind) {
    if (!radGeo.has(kind)) { const g = (S.sport ? W.premiumWheel(3) : S.art === 'cabrio' ? W.premiumWheel(4) : W.wheel()).clone(), k = S.rad / .35; g.scale(S.art === 'muscle' ? 1.18 : 1.05, k, k); radGeo.set(kind, g); }
    return radGeo.get(kind);
  }
  function baue(T, W, kind, color) {
    W.T = T; const S = spec(kind), neu = W.ka ? W.karosse(kind, S) : null, lack = new T.Color(color).multiplyScalar(.80).getHex(), g = new T.Group(), P = neu ? [W.gelackt(kind, S, lack), neu.teile[1], neu.teile[2], neu.teile[3]] : teile(W, kind, lack), mats = [W.enamel, W.materials.trim, W.materials.windows, W.materials.light], wheels = [];
    P.forEach((geo, i) => { const m = new T.Mesh(geo, mats[i]); m.name = ['Body', 'Trim', 'Windows', 'LED'][i]; m.castShadow = i < 2; m.receiveShadow = true; g.add(m); });
    for (const z of S.rz) for (const sx of [-1, 1]) { const steer = new T.Group(), roll = new T.Mesh(neu ? W.radNeu(S) : rad(W, S, kind), W.materials.trim); steer.position.set(sx * (neu ? .822 : .90), S.rad, z); steer.add(roll); g.add(steer); steer.name = (z > 0 ? 'Front' : 'Rear') + (sx < 0 ? 'Left' : 'Right'); wheels.push({ steer, roll, front: z > 0 }); }
    const brake = new T.MeshBasicMaterial({ color: 0x8d292b }), tail = new W.Batch(), y = S.art === 'pickup' ? .98 : S.art === 'van' ? 1.02 : S.belt - .27, w = S.art === 'pickup' || S.art === 'van' ? .12 : .30, h = S.art === 'pickup' || S.art === 'van' ? .30 : .075;
    for (const sx of [-1, 1]) tail.box(w, h, .024, sx * (S.art === 'pickup' ? .90 : S.art === 'van' ? .82 : .58), y, -S.hl - .012, 0xffffff);
    if (neu) { const m = new T.Mesh(neu.brems, brake); m.name = 'BrakeLights'; g.add(m); } else g.add(tail.mesh(brake, 'BrakeLights')); if (neu) g.userData.seite = neu.seite; g.name = 'WEB_HERO_' + S.name;
    Object.assign(g.userData, { cockpit: S, visualKind: 'modern-car', lack: color, variant: kind, roofHeight: S.offen ? 1.3 : S.roof, laenge: S.hl * 2, collisionHull: { halfWidth: 1.06, halfLength: S.hl + .04, roof: S.offen ? 1.2 : S.roof }, cityMotion: { wheels, brake, speed: 0, yaw: null, steering: 0, radius: S.rad } });
    return g;
  }

  /* ======================= Tueren ======================= */
  const NICHT = /BrakeLights|FleetSign|Passengers|Tuer|Splitter/;
  /* Ein Dreiecksnetz an Halbraeumen teilen: [n, d] behaelt n*p >= d. */
  function teile2(T, geo, ebenen) {
    const G = geo.index ? geo.toNonIndexed() : geo, P = G.attributes.position.array, Q = G.attributes.normal ? G.attributes.normal.array : null, C = G.attributes.color ? G.attributes.color.array : null, U = G.attributes.uv ? G.attributes.uv.array : null;
    const rein = [], raus = [], n = P.length / 3; let traf = 0;
    const ecke = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], Q ? Q[i * 3] : 0, Q ? Q[i * 3 + 1] : 1, Q ? Q[i * 3 + 2] : 0, C ? C[i * 3] : 1, C ? C[i * 3 + 1] : 1, C ? C[i * 3 + 2] : 1, U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0];
    const fach = (ziel, v) => { for (let i = 1; i < v.length - 1; i++) ziel.push(v[0], v[i], v[i + 1]); };
    for (let i = 0; i < n; i += 3) {
      let v = [ecke(i), ecke(i + 1), ecke(i + 2)]; const ganz = v, weg = [];
      for (const [e, d] of ebenen) {
        const h = v.map((p) => p[0] * e[0] + p[1] * e[1] + p[2] * e[2] - d); if (h.every((x) => x >= -1e-6)) continue; if (h.every((x) => x <= 1e-6)) { v = null; break; }
        const inn = [], aus = [];
        for (let j = 0; j < v.length; j++) { const k = (j + 1) % v.length; (h[j] >= 0 ? inn : aus).push(v[j]); if (h[j] >= 0 !== h[k] >= 0) { const t = h[j] / (h[j] - h[k]), m = v[j].map((x, q) => x + (v[k][q] - x) * t); inn.push(m); aus.push(m); } }
        if (aus.length > 2) weg.push(aus); v = inn; if (v.length < 3) { v = null; break; }
      }
      if (!v) { raus.push(...ganz); continue; } traf++; fach(rein, v); for (const w of weg) fach(raus, w);
    }
    if (!traf) return null;
    const bau = (l) => { const g = new T.BufferGeometry(), p = new Float32Array(l.length * 3), q = new Float32Array(l.length * 3), c = new Float32Array(l.length * 3), u = new Float32Array(l.length * 2); l.forEach((v, i) => { p.set(v.slice(0, 3), i * 3); q.set(v.slice(3, 6), i * 3); c.set(v.slice(6, 9), i * 3); u.set(v.slice(9, 11), i * 2); }); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.computeBoundingSphere(); return g; };
    return [bau(rein), bau(raus)];
  }
  /* Umriss der Fahrertuer in (z, y), gegen den Uhrzeigersinn. */
  function umriss(m, typ) {
    const S = m.userData.cockpit, H = m.userData.collisionHull;
    if (S && S.belt) { const h = S.seat.z - (S.sport && !S.art ? .575 : S.art ? .40 : .49), v = S.art === 'van' ? 1.40 : S.art ? .82 : .78, rb = S.roof - .085; return { x: .70, u: S.offen ? [[h, .40], [v, .40], [v + .04, S.belt + .03], [h, S.belt + .03]] : [[h, .40], [v, .40], [v + .10, S.belt - .02], [S.a - .05, rb], [h - .05, rb]], gurt: S.belt }; }
    const L = H ? H.halfLength : 4, B = H ? H.halfWidth : 1.15;
    if (typ === 'bus' && m.userData.busTuer) { const [a, b] = m.userData.busTuer; return { x: B - .30, u: [[a, .42], [b, .42], [b, 2.33], [a, 2.33]], gurt: 1.35, schiebe: true }; }
    if (typ === 'bus') return { x: B - .30, u: [[L - 1.02, .42], [L - .34, .42], [L - .34, 2.32], [L - 1.02, 2.32]], gurt: 1.35, schiebe: true };
    return { x: B - .34, u: [[L - 1.95, .50], [L - .85, .50], [L - .62, 1.32], [L - .85, 2.18], [L - 1.95, 2.18]], gurt: 1.32 };
  }
  /* Wie weit liegt das Tuerblech an seiner schmalsten Stelle aussen? Gemessen auf einem Raster im Umriss. */
  function blechMin(g, s, un, zs) {
    const innen = (z, y) => { let r = false; for (let i = 0, j = un.length - 1; i < un.length; j = i++) { const a = un[i], b = un[j]; if (a[1] > y !== b[1] > y && z < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
    const zz = un.map((p) => p[0]), yy = un.map((p) => p[1]), z0 = Math.min(...zz), z1 = Math.max(...zz), y0 = Math.min(...yy), y1 = Math.max(...yy); let kl = Infinity;
    const netze = g.children.filter((k) => k.isMesh && !k.userData.glas).map((k) => k.geometry.attributes.position.array);
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
      const z = z0 + (z1 - z0) * (.03 + .94 * i / 6), y = y0 + (y1 - y0) * (.03 + .94 * j / 6); if (!innen(z, y)) continue; const q = z - zs; let m = -Infinity;
      for (const P of netze) for (let t = 0; t < P.length; t += 9) { const az = P[t + 2], ay = P[t + 1], bz = P[t + 5], by = P[t + 4], cz = P[t + 8], cy = P[t + 7], n = (by - cy) * (az - cz) + (cz - bz) * (ay - cy); if (Math.abs(n) < 1e-9) continue; const u = ((by - cy) * (q - cz) + (cz - bz) * (y - cy)) / n, v = ((cy - ay) * (q - cz) + (az - cz) * (y - cy)) / n; if (u < 0 || v < 0 || u + v > 1) continue; m = Math.max(m, s * (u * P[t] + v * P[t + 3] + (1 - u - v) * P[t + 6])); }
      if (m > -Infinity) kl = Math.min(kl, m);
    }
    return kl < Infinity ? kl : null;
  }
  /* Tuer ausschneiden (einmal je Wagen). seite: -1 = lokales -x. */
  function tuer(T, m, typ, seite) {
    if (m.userData.tuer) return m.userData.tuer;
    const S = m.userData.cockpit, sitz = m.userData.fahrerSitz || S && S.seat || m.userData.sitzplaetze && m.userData.sitzplaetze[0], s = seite || (typ === 'bus' ? -1 : Math.sign(sitz && sitz.x || 1)), F = umriss(m, typ), u = F.u, eb = [[[s, 0, 0], F.x]];
    for (let i = 0; i < u.length; i++) { const a = u[i], b = u[(i + 1) % u.length], nz = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nz, ny) || 1; eb.push([[0, ny / l, nz / l], (a[1] * ny + a[0] * nz) / l]); }
    const g = new T.Group(); g.name = 'Tuer'; const xs = F.x + (typ === 'bus' || typ === 'lkw' ? .28 : .24), zs = Math.max(u[1][0], u[2][0]) - .02; g.position.set(s * xs, 0, zs);
    for (const k of m.children.slice()) {
      if (!k.isMesh || k.isInstancedMesh || k.isSkinnedMesh || NICHT.test(k.name) || !k.geometry.attributes.position || k.visible === false) continue;
      k.updateMatrix(); const roh = k.geometry.clone(); roh.applyMatrix4(k.matrix); const t = teile2(T, roh, eb); roh.dispose(); if (!t) continue;
      k.position.set(0, 0, 0); k.quaternion.set(0, 0, 0, 1); k.scale.set(1, 1, 1); k.geometry = t[1]; k.userData.eigen = true; if (k.userData.beult) k.userData.beult = t[1].attributes.position.array.slice();   // sonst passt die Ruheform nicht mehr zu den Ecken: Beulen ergaben "keine Zahl"
     
      t[0].translate(-g.position.x, 0, -g.position.z); const w = new T.Mesh(t[0], k.material); w.name = 'Tuer-' + (k.name || 'Teil'); w.castShadow = k.castShadow; w.receiveShadow = true; w.userData.glas = k.material.transparent === true || /Window|Glas/i.test(k.name); g.add(w);
    }
    /* Innenseite, damit die offene Tuer kein leeres Blech ist. */
    const form = new T.Shape(), un = u.map(([z, y]) => [z, Math.min(y, F.gurt - .02)]).filter((p, i, l) => !i || Math.abs(p[0] - l[i - 1][0]) + Math.abs(p[1] - l[i - 1][1]) > .02); un.forEach(([z, y], i) => i ? form.lineTo(z - zs, y) : form.moveTo(z - zs, y));
    const ig = new T.ExtrudeGeometry(form, { depth: .055, bevelEnabled: false }); ig.rotateY(-Math.PI / 2); ig.translate(s > 0 ? -.045 : .10, 0, 0);
    /* Die neuen Karosserien sind verschieden breit und gewoelbt: die Verkleidung bleibt ueberall hinter dem Blech. */
    if (typ !== 'bus') { const frei = blechMin(g, s, un, zs); ig.computeBoundingBox(); const aussen = s > 0 ? ig.boundingBox.max.x : -ig.boundingBox.min.x; if (frei !== null && aussen > frei - .022) ig.translate(s * (frei - .022 - aussen), 0, 0); }
    const innen = new T.Mesh(ig, INNEN || (INNEN = new T.MeshLambertMaterial({ color: 0x2b3037 }))); innen.name = 'Tuer-Innen'; innen.castShadow = true; if (typ !== 'bus') g.add(innen);
    m.add(g); return m.userData.tuer = { g, s, w: 0, ziel: 0, tempo: 6, weg: false, schiebe: !!F.schiebe, zs, griff: [s * (xs + .03), F.gurt - .13, Math.min(u[0][0], u[u.length - 1][0]) + .16], fenster: [s * xs, F.gurt + .28, (u[0][0] + zs) / 2] };
  }
  let INNEN = null;
  const inGang = new Set(), flug = []; let splitter = null, SP = [], kopf = 0, szene = null, boden = null;
  function richte(T, o) { szene = o.szene; boden = o.boden; if (!splitter) { splitter = new T.InstancedMesh(new T.TetrahedronGeometry(1, 0), new T.MeshPhongMaterial({ color: 0xcfe6ee, transparent: true, opacity: .72, shininess: 120, specular: 0xffffff }), 70); splitter.name = 'Wagen · Splitter'; splitter.frustumCulled = false; splitter.visible = false; splitter.count = 70; szene.add(splitter); for (let i = 0; i < 70; i++) { SP.push({ t: 0, p: new T.Vector3(), v: new T.Vector3(), r: new T.Vector3(), g: 0 }); splitter.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); } } }
  function oeffnen(m, auf, tempo) { const t = m.userData.tuer; if (!t || t.weg) return; t.ziel = auf ? 1 : 0; t.tempo = tempo || 6; inGang.add(m); }
  let saat = 11; const zf = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  function glas(T, p, v, n) { for (let i = 0; i < n; i++) { const q = SP[kopf]; kopf = (kopf + 1) % SP.length; q.t = .7 + zf() * .9; q.g = .018 + zf() * .035; q.p.set(p.x + (zf() - .5) * .7, p.y + (zf() - .5) * .4, p.z + (zf() - .5) * .7); q.v.set(v.x + (zf() - .5) * 4.5, v.y + zf() * 3.2, v.z + (zf() - .5) * 4.5); q.r.set(zf() * 9, zf() * 9, zf() * 9); } if (splitter) splitter.visible = true; }
  /* Scheibe der Tuer (oder die ganze Verglasung) zerspringt. */
  function scheibe(T, m, v) { const t = m.userData.tuer; if (!t || t.weg || t.ohneGlas) return; t.ohneGlas = true; for (const k of t.g.children.slice()) if (k.userData.glas) t.g.remove(k); const p = new T.Vector3(...t.fenster); m.localToWorld(p); glas(T, p, v || new T.Vector3(), 34); }
  /* Tuer vom Scharnier reissen: sie fliegt als eigener Koerper davon. */
  function reissen(T, m, v, dreh) { const t = m.userData.tuer; if (!t || t.weg) return null; t.weg = true; inGang.delete(m); m.updateMatrixWorld(true); szene.attach(t.g); const p = new T.Vector3(0, 1, -.5); t.g.localToWorld(p); flug.push({ g: t.g, v: v.clone(), r: dreh || new T.Vector3(3 + zf() * 4, (zf() - .5) * 9, 5 + zf() * 4), t: 0, liegt: 0 }); return t.g; }

  /* Tuer loesen und in der Hand behalten; geworfen wird sie erst danach. */
  function loesen(T, m) { const t = m.userData.tuer; if (!t || t.weg) return null; t.weg = true; inGang.delete(m); m.updateMatrixWorld(true); szene.attach(t.g); return t.g; }
  function wirf(T, g, v, klang) { flug.push({ g, v: v.clone(), r: new T.Vector3(2 + zf() * 3, (zf() - .5) * 11, 5 + zf() * 4), t: 0, liegt: 0, klang }); }

  /* ======================= Beulen ======================= */
  /* Lange Dreieckskanten halbieren, damit sich Blech verformen laesst.
     Geteilt wird nur nach der Laenge der Kante: Nachbarn teilen dieselbe
     Kante gleich, es reisst also nichts auf. */
  function feiner(T, geo, max) {
    const G = geo.index ? geo.toNonIndexed() : geo, P = G.attributes.position.array, C = G.attributes.color && G.attributes.color.array, U = G.attributes.uv && G.attributes.uv.array, p = [], c = [], u = [];
    const e = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], C ? C[i * 3] : 1, C ? C[i * 3 + 1] : 1, C ? C[i * 3 + 2] : 1, U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0], mitte = (a, b) => a.map((x, i) => (x + b[i]) / 2), l = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, M = max * max;
    const tri = (a, b, d, t) => { const x = l(a, b), y = l(b, d), z = l(d, a), g = Math.max(x, y, z); if (g <= M || t > 9) { for (const v of [a, b, d]) { p.push(v[0], v[1], v[2]); c.push(v[3], v[4], v[5]); u.push(v[6], v[7]); } return; } if (g === x) { const m = mitte(a, b); tri(a, m, d, t + 1); tri(m, b, d, t + 1); } else if (g === y) { const m = mitte(b, d); tri(a, b, m, t + 1); tri(a, m, d, t + 1); } else { const m = mitte(d, a); tri(a, b, m, t + 1); tri(m, b, d, t + 1); } };
    for (let i = 0; i < P.length / 3; i += 3) tri(e(i), e(i + 1), e(i + 2), 0);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g;
  }
  const verformbar = (k) => k.isMesh && !k.isInstancedMesh && !k.isSkinnedMesh && k.visible !== false && !/Passengers|FleetSign/.test(k.name) && k.geometry.attributes.position && !(k.position.lengthSq() + Math.abs(k.rotation.x) + Math.abs(k.rotation.y) + Math.abs(k.rotation.z) > 1e-6 && k.name !== 'BrakeLights');
  function aufbereiten(T, k) {
    /* feiner() liefert neue Dreiecke ohne Normalen. Ohne Normalen rechnet die Grafikkarte
       das Licht zu "keine Zahl": Bus, Lkw und Rettungswagen standen danach schwarz da. */
    const fein = k.name === 'Body' || !/Trim|LED|Windows|BrakeLights/.test(k.name), g = fein ? feiner(T, k.geometry, .30) : k.geometry.index ? k.geometry.toNonIndexed() : k.geometry.clone(); if (fein || !g.attributes.normal) g.computeVertexNormals(); k.geometry = g; k.userData.beult = g.attributes.position.array.slice(); k.userData.glatt = !fein;
  }
  /* Vor der ersten Beule wird das Blech fein unterteilt. Das kostet, darum je Bild
     nur ein Teil: true, solange noch etwas zu tun war. */
  function vorbereiten(T, m) { for (const k of m.children) if (verformbar(k) && !k.userData.beult) { aufbereiten(T, k); return true; } return false; }
  /* p, r in Koordinaten des Wagens; tief in Metern. */
  function beule(T, m, p, r, tief) {
    const R = .55 + tief * 1.7;
    const falte238=Math.min(.095,Math.max(0,tief-.065)*.46);
    for (const k of m.children) {
      if (!verformbar(k)) continue; if (!k.userData.beult) aufbereiten(T, k);
      const A = k.geometry.attributes.position, P = A.array, O = k.userData.beult; let n = 0;
      for (let i = 0; i < P.length; i += 3) {
        const dx = P[i] - p.x, dy = (P[i + 1] - p.y) * .8, dz = P[i + 2] - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= R) continue;
        const h = Math.sin(O[i] * 12.1 + O[i + 1] * 17.7 + O[i + 2] * 8.3) * .5 + .5;
        const f = tief * (1 - d / R) ** 2 * (1 + 1.5*d/R) * (.85 + .25*h + Math.max(0,tief-.12)*1.6*Math.sin(O[i+1]*21 + O[i+2]*3));
        // Verformte Stellen werden matt und dunkel, tiefe Schrammen legen Metall frei.
        if (k.name === 'Body' && k.geometry.attributes.color) {
          const C = k.geometry.attributes.color.array, q = Math.min(.85, f * 3.9);
          for (let j = 0; j < 3; j++) C[i+j] = C[i+j] * (1-q) + q * (h > .91 ? .29 : .026);
        }
        let x = P[i] + r.x * f, y = P[i + 1] + r.y * f + f * (dy > 0 ? .50 * Math.min(1,dy*4) : -.12), z = P[i + 2] + r.z * f; // Blech wirft eine Falte quer zur Stoßrichtung, Glas bleibt glatt.
        if(k.name==='Body'&&falte238>0){
          const quer=dx*r.z-dz*r.x, bogen=Math.sin(Math.PI*d/R);
          y+=falte238*bogen* Math.cos(quer*15+dy*5);
          const rand=falte238*.37*bogen*Math.sin(quer*12);
          x+=r.z*rand;z-=r.x*rand;
        }
        const ox = x - O[i], oy = y - O[i + 1], oz = z - O[i + 2], w = Math.sqrt(ox * ox + oy * oy + oz * oz), q = w > .36 ? .36 / w : 1;
        P[i] = O[i] + ox * q; P[i + 1] = O[i + 1] + oy * q; P[i + 2] = O[i + 2] + oz * q; n++;
      }
      if (n) { A.needsUpdate = true; k.geometry.computeBoundingSphere(); if (k.name === 'Body' && k.geometry.attributes.color) k.geometry.attributes.color.needsUpdate = true; if (!k.userData.glatt) k.geometry.computeVertexNormals(); }
    }
  }

  /* ---- Je Bild: Scharniere, fliegende Tueren, Splitter ---- */
  function takt(T, dt) {
    for (const m of inGang) { const t = m.userData.tuer; if (!t || t.weg) { inGang.delete(m); continue; } const d = t.ziel - t.w; t.w += d * Math.min(1, dt * t.tempo); if (Math.abs(d) < .004) { t.w = t.ziel; inGang.delete(m); }
      if (t.schiebe) { t.g.position.z = t.zs - t.w * 1.25; t.g.position.x = t.s * (Math.abs(t.g.position.x) * 0 + (t.g.userData.x || (t.g.userData.x = Math.abs(t.g.position.x))) + Math.min(t.w * 4, 1) * .07); } else t.g.rotation.y = -t.s * t.w * 1.18; }
    for (let i = flug.length - 1; i >= 0; i--) {
      const f = flug[i]; f.t += dt; const g = f.g, h = boden(g.position.x, g.position.z, g.position.y + .5);
      if (!f.liegt) { f.v.y -= 20 * dt; g.position.addScaledVector(f.v, dt); g.rotation.x += f.r.x * dt; g.rotation.y += f.r.y * dt; g.rotation.z += f.r.z * dt;
        if (g.position.y < h + .12 && f.v.y < 0) { f.schlag = (f.schlag || 0) + 1; if (f.klang) f.klang(f.schlag); f.v.y *= -.32; f.v.x *= .55; f.v.z *= .55; f.r.multiplyScalar(.5); g.position.y = h + .12; if (f.schlag > 2 || Math.abs(f.v.y) < .8) { f.liegt = f.t; f.ziel = f.lage ? f.lage(g) : [Math.round(g.rotation.x / Math.PI) * Math.PI, (Math.round((g.rotation.z - Math.PI / 2) / Math.PI) + .5) * Math.PI]; } } }
      else { const k = Math.min(1, dt * 9); g.rotation.x += (f.ziel[0] - g.rotation.x) * k; g.rotation.z += (f.ziel[1] - g.rotation.z) * k; g.position.y += (h + .06 - g.position.y) * k; if (f.t - f.liegt > (f.ruhe || 25)) { g.parent && g.parent.remove(g); flug.splice(i, 1); } }
    }
    if (splitter && splitter.visible) { let da = false; const M = splitter.userData.M || (splitter.userData.M = [new T.Object3D(), new T.Matrix4().makeScale(0, 0, 0)]);
      SP.forEach((q, i) => { if (q.t <= 0) return; q.t -= dt; if (q.t <= 0) { splitter.setMatrixAt(i, M[1]); return; } da = true; const h = boden(q.p.x, q.p.z, q.p.y + .4) + .015; if (q.p.y > h) { q.v.y -= 15 * dt; q.p.addScaledVector(q.v, dt); M[0].rotation.set(q.r.x * q.t, q.r.y * q.t, q.r.z * q.t); } else q.p.y = h; M[0].position.copy(q.p); M[0].scale.setScalar(q.g * Math.min(1, q.t * 4)); M[0].updateMatrix(); splitter.setMatrixAt(i, M[0].matrix); });
      splitter.instanceMatrix.needsUpdate = true; splitter.visible = da; }
  }
  window.CITY_WAGEN = { baue, V, spec, tuer, oeffnen, reissen, loesen, wirf, scheibe, glas, beule, vorbereiten, takt, richte, flug };
})();
