/* CITY SWING: New-York-Paket.
   Grosser Stadtpark im Norden, abgestufte Hochhaeuser, der Platz der Lichter,
   Laubbaeume aus Blattkarten, Strassenbild, scharfe Boeden, Nachtlicht.

   Regeln: das Strassenraster und die vorhandenen Haeuser bleiben, wie sie sind.
   Alles hier zieht seinen Zufall aus dem Ort (hash), nie aus Math.random - das
   ist der Zufallsstrom der Stadt. Bauten, Werbung und Namen sind erfunden.
   Abschalten zum Vergleichen: ?newyork=alt oder window.__WEBHERO_NEWYORK_ALT. */
(function () {
'use strict';
const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
const misch = (a, b, t) => a + (b - a) * t;
const glatt = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hash(i, k) { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }
function rausch(x, z) {
  const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const h = (a, b) => hash(a * 1.37 + b * 57.31, a * .71 - b * 2.13);
  return misch(misch(h(i, j), h(i + 1, j), u), misch(h(i, j + 1), h(i + 1, j + 1), u), v);
}

/* ================= Lage des Parks (Meter, -z ist Norden) ================= */
const P = { x0: -330, x1: 190, z0: -545, z1: -281,      // Boden
            tx0: -292, tx1: 132, tz0: -532, tz1: -299,  // Gruen innerhalb der Mauer
            hoehe: .25 };
const EINGANG = [-225, -75, 75];                         // Tore in der Suedmauer
const SEE = [{ x: -70, z: -432, a: 74, b: 34, d: .18 }, { x: 0, z: -412, a: 40, b: 26, d: -.4 }];
const PLATZ = { x: -75, z: -368, r: 19 };                // Brunnenplatz
const WIESE = { x: -215, z: -385, a: 58, b: 40 };
const STEG = { x: -20, z0: -452, z1: -381, b: 2.3, h: 4.1 };   // Bogenbruecke ueber den See
const PAVILLON = { x: -190, z: -468, r: 7.2 };
const WARTE = { x: 78, z: -486, w: 13, d: 11 };          // Aussichtswarte auf dem Fels

function seeTiefe(x, z) {                                // > 0 im Wasser, Meter bis zum Ufer (genaehert)
  let t = -99;
  for (const s of SEE) {
    const c = Math.cos(s.d), n = Math.sin(s.d), u = (x - s.x) * c + (z - s.z) * n, v = -(x - s.x) * n + (z - s.z) * c;
    const fern = (1.2 - Math.hypot(u / s.a, v / s.b)) * Math.min(s.a, s.b); if (fern < -40) { t = Math.max(t, fern); continue; }   // weit weg: grob reicht
    const w = Math.atan2(v / s.b, u / s.a), rand = 1 + .13 * Math.sin(w * 3 + s.x) + .07 * Math.sin(w * 7 + s.z);
    t = Math.max(t, (rand - Math.hypot(u / s.a, v / s.b)) * Math.min(s.a, s.b));
  }
  return t;
}
/* Wege als Linienzuege: [Breite, Punkte] */
const WEGE = [
  [5.2, [[-225, -299], [-222, -325], [-180, -345], [-128, -352], [-75, -349], [-30, -346], [30, -338], [75, -326], [75, -299]]],
  [5.2, [[-75, -299], [-75, -349], [-75, -368]]],
  [4.2, [[-222, -325], [-262, -350], [-276, -395], [-262, -440], [-215, -452], [-190, -468], [-160, -492], [-90, -505], [-20, -490], [40, -502], [78, -508], [112, -470], [118, -410], [104, -355], [75, -326]]],
  [3.2, [[-20, -490], [-20, -452]]], [3.2, [[-20, -381], [-30, -346]]],
  [2.6, [[-128, -352], [-160, -400], [-190, -468]]], [2.6, [[40, -502], [52, -440], [44, -385], [30, -338]]],
];
function wegAbstand(x, z) {
  let m = 1e9;
  for (const [b, p] of WEGE) for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], vx = bx - ax, vz = bz - az;
    const t = klemm(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
    m = Math.min(m, Math.hypot(x - ax - vx * t, z - az - vz * t) - b / 2);
  }
  return Math.min(m, Math.hypot(x - PLATZ.x, z - PLATZ.z) - PLATZ.r);
}
function imPark(x, z) { return x > P.x0 && x < P.x1 && z > P.z0 && z < P.z1; }
/* Gelaende ohne Bruecke: sanfte Huegel, Seemulde, eben an Mauer und Platz */
function gelaende(x, z) {
  if (x < P.tx0 || x > P.tx1 || z < P.tz0 || z > P.tz1) return P.hoehe;
  const rand = glatt(0, 26, Math.min(x - P.tx0, P.tx1 - x, z - P.tz0, P.tz1 - z));
  const eben = glatt(PLATZ.r + 1, PLATZ.r + 20, Math.hypot(x - PLATZ.x, z - PLATZ.z)) *
    glatt(.75, 1.25, Math.hypot((x - WIESE.x) / WIESE.a, (z - WIESE.z) / WIESE.b)) *
    glatt(9, 22, Math.hypot(x - PAVILLON.x, z - PAVILLON.z)) * glatt(10, 24, Math.hypot(x - WARTE.x, z - WARTE.z));
  const s = seeTiefe(x, z), ufer = glatt(2, 24, -s);
  let h = P.hoehe + 4.2 * rausch(x * .021 + 7, z * .021) * rand * eben * ufer;
  if (s > -4) h = misch(h, -.42, glatt(-1.6, 2.6, s));
  return h;
}
function stegHoehe(x, z) {
  if (Math.abs(x - STEG.x) > STEG.b + .35 || z < STEG.z0 || z > STEG.z1) return -9;
  const t = (z - STEG.z0) / (STEG.z1 - STEG.z0);
  return P.hoehe + STEG.h * Math.sin(Math.PI * t) ** .8 * glatt(0, .05, t) * glatt(1, .95, t) + .04;
}
function hoehe(x, z) { return Math.max(gelaende(x, z), stegHoehe(x, z)); }

/* ================= Baukasten ================= */
function bauen(T, o) {
  const { gruppe, merge, mergeTeile, addCollider, haeuser, nacht, licht } = o;
  const S = { zeit: { value: 0 }, nacht, fenster: licht, nah: { value: 200 }, fern: { value: 520 } };
  const aus = { S };
  const kasten = (l, w, h, d, x, y, z, farbe, ry, rx, rz) => l.push({ w, h, d, x, y, z, farbe, ry: ry || 0, rx: rx || 0, rz: rz || 0 });
  const netz = (geo, mat, name, schatten = true) => {
    const m = new T.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = schatten; m.matrixAutoUpdate = false; gruppe.add(m); return m;
  };
  const vfarbe = new T.MeshLambertMaterial({ vertexColors: true, color: 0xa2a2a2 }), rinde = Object.assign(new T.MeshLambertMaterial({ vertexColors: true, color: 0xa2a2a2 }), { defines: { GLANZ_RINDE: '' } });
  const leinwand = (w, h, malen, wdh) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (wdh) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  };
  let sn = 0; const z01 = () => hash(++sn, 17.3);        // eigener Strom fuer Zeichnungen

  /* ---------------- Fassade im Shader ----------------
     Ein Material fuer alle neuen Hochhaeuser. Jede Kiste kostet zwoelf
     Dreiecke, die Fenster rechnet der Shader aus der Weltlage.
     stil: x Achsmass, y Geschosshoehe, z Art (0 Lochfassade, 1 Pfeiler,
     2 Glas, <0 ohne Fenster), w Kennzahl des Hauses */
  const turmMat = new T.MeshLambertMaterial({ vertexColors: true });
  turmMat.onBeforeCompile = (sh) => {
    sh.uniforms.nyNacht = S.fenster;
    sh.vertexShader = 'attribute vec4 stil; varying vec4 vStil; varying vec3 vOrt,vNorm;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvStil=stil; vOrt=position; vNorm=normal;');
    sh.fragmentShader = `uniform float nyNacht; varying vec4 vStil; varying vec3 vOrt,vNorm;
      float hNY(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
    ` + sh.fragmentShader.replace('#include <map_fragment>', `
      float scheibe=0.,anNY=0.; vec3 lichtNY=vec3(0.);
      if(vStil.z>-.5 && abs(vNorm.y)<.5){
        vec2 u=vec2(abs(vNorm.x)>.5?vOrt.z:vOrt.x,vOrt.y);
        vec2 q=u/vStil.xy, zelle=floor(q), f=fract(q), w=fwidth(q)+.0001;
        vec2 halb=vStil.z<.5?vec2(.27,.31):vStil.z<1.5?vec2(.31,.43):vec2(.47,.45);
        vec2 d=abs(f-vec2(.5,.52));
        vec2 k=1.-smoothstep(halb-w*.7,halb+w*.7,d);
        float nah=1.-smoothstep(.35,1.1,max(w.x,w.y));
        scheibe=mix(4.*halb.x*halb.y,k.x*k.y,nah);
        /* Die Hausnummer kommt als Zwischenwert aus dem Vertexshader und
           wackelt auf mancher Grafikkarte in der letzten Stelle. Der Zufall
           macht daraus ein anderes Fenster je Bildpunkt: gepunktete Scheiben.
           Deshalb erst auf eine feste Zahl runden. */
        float nrNY=floor(vStil.w*16.+.5)*.0625;
        float r=hNY(vec3(zelle,nrNY)), r2=hNY(vec3(zelle.yx+7.,nrNY));
        vec3 blickNY=normalize(vOrt-cameraPosition); float fr=pow(1.-abs(dot(blickNY,vNorm)),3.);
        vec3 himmel=mix(vec3(.30,.43,.56),vec3(.62,.75,.86),clamp(.5-blickNY.y*1.4,0.,1.));
        vec3 glasNY=mix(vec3(.105,.130,.155)+.06*r,himmel,(vStil.z>1.5?.40+.12*r2:.16)+.45*fr);
        // Sturzschatten oben, Rahmen in der Mitte, manchmal ein Rollo
        glasNY*=1.-.45*smoothstep(.22,.42,f.y-.52)*nah;
        if(r2>.66) glasNY=mix(glasNY,vec3(.62,.59,.52),step(.62+.3*fract(r2*9.),f.y)*nah*.8);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.90+.10*hNY(vec3(floor(u*vec2(.7,1.6)),3.))),glasNY,scheibe);
        // Rows of offices, lit rooms and warm lobbies fade in at different times.
        float buero=hNY(vec3(zelle.y,4.,nrNY));
        float frueh=smoothstep(.02+.28*r2,.51+.37*r2,nyNacht);
        float etage=mix(.53,1.,smoothstep(.2,.8,buero));
        anNY=step(.51,r+.08*buero)*(.32+.68*r2)*etage*frueh;
        if(zelle.y<2.)anNY=max(anNY,.65*frueh);
        diffuseColor.rgb+=scheibe*fr*vec3(.11,.18,.27)*(1.-nyNacht);
        lichtNY=mix(vec3(1.,.72,.40),vec3(.82,.92,1.),step(.72,r2))*anNY*scheibe;
        // Schmutzfahnen unter Simsen
        diffuseColor.rgb*=1.-.10*smoothstep(.4,.9,hNY(vec3(floor(u.x*2.6),1.,nrNY)))*(1.-scheibe);
      } else if(vNorm.y>.5) diffuseColor.rgb*=.86+.2*hNY(vec3(floor(vOrt.xz*2.),1.));
    `).replace('#include <tonemapping_fragment>', `
      gl_FragColor.rgb=mix(gl_FragColor.rgb,lichtNY*1.14,nyNacht*scheibe*.91);
      #include <tonemapping_fragment>`);
    /* Nebel zuletzt, sonst leuchten ferne Fenster durch den Dunst */
  };
  turmMat.extensions = { derivatives: true };
  turmMat.customProgramCacheKey = () => 'ny-turm-2';
  const tuerme = [];                                      // {kiste, stil}
  const teil = (w, h, d, x, y, z, farbe, stil) => tuerme.push({ w, h, d, x, y: y + h / 2, z, farbe, ry: 0, rz: 0, stil });
  const zier = [];
  const kron = [];                                        // selbstleuchtend, nachts

  const STEINE = [0x8b7f6b, 0x7c6a58, 0x958d7e, 0x6b5546, 0x757067, 0x856650];
  const DUNKEL = [0x3a444e, 0x46525c, 0x2e3a46];
  // Dieselbe Rechnung wie setzeHausModelle: welcher Turmstil steht darunter?
  const UNTEN = [['glas', 0x3d5661], ['pfeiler', 0x8f8b7e], ['loch', 0x735449], ['glas', 0x566570]];
  /* Ein Haus aus Rueckspruengen. y0: Fuss. Liefert die Oberkante. */
  let bau268=null,merkKoll=null;
  const kollNeu=(c)=>{addCollider(c);if(merkKoll)merkKoll.push(c)};
  function hochhaus(x, z, w, d, y0, stufen, art, nr, ton, stilNr) {
    const stein = ton || (art === 'glas' ? DUNKEL[nr % 3] : STEINE[nr % STEINE.length]);
    const achse = art === 'glas' ? 1.55 : 2.15 + .5 * hash(nr, 3), stock = 3.35;
    const st = [achse, stock, art === 'glas' ? 2 : art === 'pfeiler' ? 1 : 0, nr % 97 + 1], ohne = [1, 1, -1, 0];
    let y = y0, bw = w, bd = d; const weiter = stilNr !== undefined && o.aufsatz ? [] : null;   // im Stil des Hauses darunter
    for (const [f, h] of stufen) {
      bw = w * f; bd = d * (f * .5 + .5 * Math.max(f, .62));
      if (weiter) weiter.push({ w: bw, h, d: bd, y: y - y0 }); else teil(bw, h, bd, x, y, z, stein, st);
      kollNeu({ bau:bau268?.koll, x0: x - bw / 2, x1: x + bw / 2, z0: z - bd / 2, z1: z + bd / 2, h: y + h, y0: y - (y === y0 ? 1.5 : .4) });
      if (weiter) { y += h; continue; }
      // Gesims und Brustung bleiben in der Kollisionskiste, nur 6 cm Vorsprung
      kasten(zier, bw + .12, .5, bd + .12, x, y + h - .25, z, art === 'glas' ? 0x7d8b97 : 0xb0a793);
      if (art !== 'glas') for (const s of [-1, 1]) for (const t of [-1, 1])
        kasten(zier, .7, h, .7, x + s * (bw / 2 - .3), y + h / 2, z + t * (bd / 2 - .3), art === 'pfeiler' ? 0xa79e8c : new T.Color(stein).multiplyScalar(1.35).getHex());
      if (art === 'pfeiler') {                            // senkrechte Rippen zeichnen die Hoehe nach
        const n = Math.max(2, Math.round(bw / 4.3));
        for (let i = 1; i < n; i++) for (const t of [-1, 1]) kasten(zier, .34, h - .6, .12, x - bw / 2 + bw * i / n, y + h / 2 - .3, z + t * (bd / 2 + .03), 0xa9a08d);
        const m = Math.max(2, Math.round(bd / 4.3));
        for (let i = 1; i < m; i++) for (const t of [-1, 1]) kasten(zier, .12, h - .6, .34, x + t * (bw / 2 + .03), y + h / 2 - .3, z - bd / 2 + bd * i / m, 0xa9a08d);
      }
      kasten(kron, bw * .82, .16, .08, x, y + h - .75, z + bd / 2 + .08, 0xffd9a0); kasten(kron, bw * .82, .16, .08, x, y + h - .75, z - bd / 2 - .08, 0xffd9a0);
      y += h;
    }
    if (weiter) { const g = o.aufsatz(weiter, stilNr, nr * 7 + 3); g.position.set(x, y0, z); g.updateMatrixWorld(true); gruppe.add(g); if(bau268)Object.defineProperty(bau268,"aufsatz268",{value:g,configurable:true}); }
    return { y, bw, bd, ohne, weiter };
  }
  function spitze(art, x, z, q, nr) {
    const istBasis = !!aus.basis && aus.basis.x === x && aus.basis.z === z;
    let { y, bw, bd } = q; const ohne = [1, 1, -1, 0];
    const kup = [0x3f6e60, 0x4b6c5d, 0x6d5138][nr % 3];
    const block = (w, h, d, f) => { teil(w, h, d, x, y, z, f, ohne); kollNeu({ bau:bau268?.koll,x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: y + h, y0: y - .4 }); y += h; };
    if (art === 'pyramide') {                             // gestuftes Kupferdach
      const n = 6; for (let i = 0; i < n; i++) block(bw * (.94 - i * .145), 1.75, bd * (.94 - i * .145), kup);
      kasten(kron, 1.1, 2.2, 1.1, x, y + 1.1, z, 0xffdf9c); kasten(zier, .22, 9, .22, x, y + 6, z, 0xb9a468);
    } else if (art === 'laterne') {                       // Laternenhaus mit Nadel
      block(bw * .52, 4.6, bd * .52, 0xa39a87); block(bw * .34, 5.4, bd * .34, 0x9a8f76);
      kasten(kron, bw * .3, 3.2, bd * .36, x, y - 2.6, z, 0xffe2a8); kasten(kron, bw * .36, 3.2, bd * .3, x, y - 2.6, z, 0xffe2a8);
      kasten(zier, .6, 9, .6, x, y + 4.5, z, 0x9aa4ad); kasten(zier, .24, 11, .24, x, y + 13, z, 0xb4bcc4); kasten(kron, .5, .5, .5, x, y + 18.6, z, 0xff4a38);
    } else {                                              // Technikgeschoss mit Mast
      block(bw * .6, 3.4, bd * .6, 0x4b525a);
      /* Auf dem Turm der Heldenbase (base.js) kein Mast. */
      if (!istBasis) { kasten(zier, .3, 13, .3, x + bw * .14, y + 6.5, z, 0x8b949c); kasten(kron, .45, .45, .45, x + bw * .14, y + 13.1, z, 0xff4a38); }
    }
    return y;
  }

  /* ---------------- Aufstockung der hoechsten Haeuser ---------------- */
  const kandidaten = haeuser.map((h, i) => ({ h, i })).filter(({ h }) => h.visual === 'model' && h.h > 46 && Math.min(h.w, h.d) > 7.9)
    .sort((a, b) => b.h.h - a.h.h).slice(0, 26);
  const gewaehlt = [], liste = [];
  for (const { h, i } of kandidaten) {
    if (gewaehlt.length >= 15) break;
    if (gewaehlt.some((g) => Math.hypot(g.x - h.x, g.z - h.z) < 34)) continue;   // Luft zum Schwingen
    gewaehlt.push(h); liste.push({ h, i });
  }
  /* ---- Der Turm der Heldenbase ----
     Jeder Spielstand hat seine eigene Stadt (WELT_KEIM). Deshalb sucht sich
     die Base hier ihren Turm: am liebsten einen Glasturm nahe der Mitte von
     Midtown, hoch genug fuer die Aussicht und mit Platz fuer die Plattform. */
  const stil = (h) => UNTEN[Math.abs(Math.round(h.x * 7.3 + h.z * 3.1)) % 4][0];
  let basisTurm = null, besterWert = 1e9;
  if (window.CITY_BASE) for (const { h } of liste) {
    const w = Math.hypot(h.x - 101.5, h.z + 48.3) + (stil(h) === 'glas' ? 0 : 140) + Math.max(0, 15 - Math.min(h.w, h.d)) * 11 + Math.max(0, 70 - h.h) * .6;
    if (h.x > 158 || haeuser.some((q) => q !== h && q.h > h.h + 14 && Math.abs(q.x - h.x) < 13 + q.w / 2 && Math.abs(q.z - h.z) < 16 + q.d / 2)) continue;
    if (w < besterWert) { besterWert = w; basisTurm = h; }
  }
  for (const { h, i } of liste) {
    const nr = i, mitte = 1 - klemm((Math.abs(h.x) + Math.abs(h.z)) / 330, 0, 1), hoch = .75 + .75 * mitte;
    const r = hash(nr, 9), sNr = Math.abs(Math.round(h.x * 7.3 + h.z * 3.1)) % 4, [art, ton] = UNTEN[sNr];
    const y0 = h.h + o.slab - .1;
    const stufen = art === 'glas' ? [[.9, 24 * hoch], [.74, 15 * hoch]] : [[.9, 15 * hoch], [.72, 12 * hoch], [.52, 10 * hoch]];
    bau268=h;h.basis268=h===basisTurm;
    const start268=[tuerme.length,zier.length,kron.length];
    const q = hochhaus(h.x, h.z, h.w, h.d, y0, stufen, art, nr, ton, sNr);
    if (h === basisTurm) aus.basis = { x: h.x, z: h.z, dach: q.y, bw: q.bw, bd: q.bd, w: h.w, d: h.d, stil: sNr, fuss: y0, stufen: (q.weiter || []).map((s) => ({ y: y0 + s.y, w: s.w, d: s.d })) };
    h.aufstockung = spitze(art === 'glas' || h === basisTurm ? 'technik' : r < .24 ? 'laterne' : 'pyramide', h.x, h.z, q, nr);
    h.dach257?.push(...tuerme.slice(start268[0]),...zier.slice(start268[1]),...kron.slice(start268[2]));bau268=null;
  }
  aus.aufgestockt = gewaehlt.map((h) => ({ x: h.x, z: h.z, dach: h.h, spitze: +h.aufstockung.toFixed(1) }));

  /* ---------------- Parkfront: Wohntuerme links und rechts, Reihe im Norden ---------------- */
  aus.front = []; aus.parktuerme = [];
  const front = (x, z, w, d, h, nr) => {
    const anfang = [tuerme.length, zier.length, kron.length]; merkKoll = [];
    if (nr % 3 === 0) {                                   // Zwillingstuerme auf gemeinsamem Sockel
      const q = hochhaus(x, z, w, d, P.hoehe, [[1, h * .55]], 'loch', nr);
      for (const s of [-1, 1]) {
        const lang = d > w, tx = lang ? x : x + s * w * .3, tz = lang ? z + s * d * .3 : z;
        const p = hochhaus(tx, tz, lang ? w * .72 : w * .3, lang ? d * .3 : d * .72, q.y - .1, [[1, h * .3], [.72, h * .12]], 'loch', nr);
        spitze('pyramide', tx, tz, p, nr);
      }
    } else {
      const art = nr % 3 === 1 ? 'pfeiler' : nr % 2 ? 'glas' : 'loch';
      spitze(art === 'glas' ? 'technik' : 'laterne', x, z, hochhaus(x, z, w, d, P.hoehe, [[1, h * .6], [.8, h * .22], [.58, h * .16]], art, nr), nr);
    }
    // Sockelzone: Portal, Markise, Lobbylicht zur Parkseite
    aus.front.push({ x, z, w, d, h });
    /* Eigenes Netz je Turm, damit man auch ihn zerstoeren kann (dynamik224.js). Gesimse und Lichter bleiben im gemeinsamen Netz. */
    const teile = tuerme.splice(anfang[0]), koll = merkKoll; merkKoll = null; for (const c of koll.slice(1)) c.bau = koll[0];
    const geo = merge(teile), st = new Float32Array(geo.attributes.position.count * 4); for (const t of teile) for (let i = t.vo; i < t.vo + t.vn; i++) st.set(t.stil, i * 4); geo.setAttribute('stil', new T.BufferAttribute(st, 4)); geo.computeBoundingSphere(); geo.computeBoundingBox();
    const m = new T.Mesh(geo, turmMat), g = new T.Group(); m.name = 'NY Hochhaus'; m.castShadow = m.receiveShadow = true; g.add(m); gruppe.add(g);
    aus.parktuerme.push({ x, z, w, d, koll: koll[0], oben: Math.max(...koll.map((c) => c.h)), glas: nr % 3 === 2 && nr % 2 === 1, objekt: g, zier: zier.slice(anfang[1]).concat(kron.slice(anfang[2])) });
  };
  [[-512, 58], [-468, 74], [-424, 46], [-380, 82], [-336, 55]].forEach(([z, h], i) => { front(-314, z, 21, 32, h, 11 + i); front(161, z, 21, 32, h * .92 + 6, 23 + i); });
  if (tuerme.length) {
    const geo = merge(tuerme), st = new Float32Array(geo.attributes.position.count * 4);
    for (const t of tuerme) for (let i = t.vo; i < t.vo + t.vn; i++) st.set(t.stil, i * 4);
    geo.setAttribute('stil', new T.BufferAttribute(st, 4));
    netz(geo, turmMat, 'NY Hochhaeuser');
  }
  netz(merge(zier), vfarbe, 'NY Gesimse');
  const kronMat = new T.MeshBasicMaterial({ vertexColors: true });
  kronMat.onBeforeCompile = (sh) => { sh.uniforms.nyNacht = S.fenster;
    sh.fragmentShader = 'uniform float nyNacht;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.42,1.25,nyNacht);'); };
  kronMat.customProgramCacheKey = () => 'ny-kron-1';
  netz(merge(kron), kronMat, 'NY Kronenlicht', false);

  /* ================= PARK ================= */
  const zuBild = (x, z, B, H) => [(x - P.x0) / (P.x1 - P.x0) * B, (z - P.z0) / (P.z1 - P.z0) * H];
  const BB = 2048, BH = 1024;
  const plan = leinwand(BB, BH, (g) => {
    const m = BB / (P.x1 - P.x0), ort = (x, z) => zuBild(x, z, BB, BH);
    g.fillStyle = '#8d8d8c'; g.fillRect(0, 0, BB, BH);    // Gehweg rundum
    let [ax, az] = ort(P.tx0, P.tz0), [bx, bz] = ort(P.tx1, P.tz1);
    g.fillStyle = '#4c5f31'; g.fillRect(ax, az, bx - ax, bz - az);
    g.save(); g.beginPath(); g.rect(ax, az, bx - ax, bz - az); g.clip();
    for (let i = 0; i < 2600; i++) {                      // Wiesenflecken, Trockenes, Klee
      const x = ax + z01() * (bx - ax), z = az + z01() * (bz - az), r = 5 + z01() * 26;
      g.fillStyle = ['rgba(92,122,56,.13)', 'rgba(58,84,38,.15)', 'rgba(128,128,70,.09)', 'rgba(74,104,48,.16)'][i & 3];
      g.beginPath(); g.ellipse(x, z, r, r * (.5 + z01() * .5), z01() * 3, 0, 7); g.fill();
    }
    let [wx, wz] = ort(WIESE.x, WIESE.z);                 // gemaehte Bahnen
    g.save(); g.beginPath(); g.ellipse(wx, wz, WIESE.a * m, WIESE.b * m, 0, 0, 7); g.clip();
    for (let i = -30; i < 30; i++) { g.fillStyle = i & 1 ? 'rgba(108,128,62,.34)' : 'rgba(76,98,46,.34)'; g.fillRect(wx + i * 13, wz - 300, 13, 600); }
    g.restore();
    const linie = (p) => { g.beginPath(); p.forEach(([x, z], i) => { const [u, v] = ort(x, z); i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.stroke(); };
    g.lineJoin = g.lineCap = 'round';
    for (const [b, p] of WEGE) { g.strokeStyle = 'rgba(70,62,46,.55)'; g.lineWidth = (b + 1.1) * m; linie(p); }
    for (const [b, p] of WEGE) { g.strokeStyle = '#8f8a80'; g.lineWidth = b * m; linie(p); g.strokeStyle = 'rgba(160,154,142,.5)'; g.lineWidth = b * m * .55; linie(p); }
    let [px, pz] = ort(PLATZ.x, PLATZ.z);
    for (let r = PLATZ.r; r > 0; r -= 2.4) { g.fillStyle = Math.round(r / 2.4) & 1 ? '#a08468' : '#b59a7c'; g.beginPath(); g.arc(px, pz, r * m, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(80,62,48,.5)'; g.lineWidth = 1.4;
    for (let i = 0; i < 24; i++) { const w = i / 24 * 6.283; g.beginPath(); g.moveTo(px, pz); g.lineTo(px + Math.cos(w) * PLATZ.r * m, pz + Math.sin(w) * PLATZ.r * m); g.stroke(); }
    [px, pz] = ort(PAVILLON.x, PAVILLON.z); g.fillStyle = '#9c9484'; g.beginPath(); g.arc(px, pz, 10.5 * m, 0, 7); g.fill();
    // Uferstreifen: Schlamm, dann Schilfgruen
    const bild = g.getImageData(0, 0, BB, BH), a = bild.data;
    for (let j = 0; j < BH; j++) for (let i = 0; i < BB; i++) {
      const x = P.x0 + (i + .5) / m, z = P.z0 + (j + .5) / BH * (P.z1 - P.z0);
      if (z > -340 || x < -190 || x > 60 || z < -480) continue;
      const s = seeTiefe(x, z); if (s < -3.4) continue;
      const k = glatt(-3.4, -.4, s) * .85, o4 = (j * BB + i) * 4;
      a[o4] = misch(a[o4], 74, k); a[o4 + 1] = misch(a[o4 + 1], 68, k); a[o4 + 2] = misch(a[o4 + 2], 46, k);
    }
    g.putImageData(bild, 0, 0); g.restore();
  });
  plan.flipY = false;
  const korn = leinwand(512, 512, (g) => {                // Feinzeichnung: Halme und Kies, mittleres Grau = neutral
    g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 15000; i++) {
      const x = z01() * 512, y = z01() * 512, l = 3 + z01() * 8, h = 92 + z01() * 82 | 0;
      g.strokeStyle = `rgba(${h},${h + 8},${h - 12},.5)`; g.lineWidth = .8 + z01();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (z01() - .5) * 5, y - l); g.stroke();
    }
  }, true);
  const bodenMat = new T.MeshLambertMaterial({ map: plan, color: 0x787878 });
  /* Feinzeichnung in der Naehe: Halme auf Gras, Koernung auf Wegen. Rechnet nur aus dem Ort, braucht kein Bild. */
  bodenMat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vOrtNY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrtNY=position;');
    sh.fragmentShader = `varying vec3 vOrtNY;
      float hNY(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*43.7); }
      float nNY(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hNY(i),hNY(i+vec2(1,0)),f.x),mix(hNY(i+vec2(0,1)),hNY(i+vec2(1,1)),f.x),f.y); }
      ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 q=vOrtNY.xz; float weit=length(fwidth(q)), gras=smoothstep(.02,.09,diffuseColor.g-diffuseColor.r);
        float fein=nNY(q*vec2(19.,7.5))*.5+nNY(q*vec2(8.,23.)+7.)*.5, korn=nNY(q*26.), fleck=nNY(q*.42)*.6+nNY(q*1.7)*.4;
        float nah=1.-smoothstep(.03,.17,weit);
        diffuseColor.rgb*=1.+(fleck-.5)*mix(.13,.30,gras)+nah*mix((korn-.5)*.24,(fein-.5)*.85,gras);
        diffuseColor.rgb+=gras*nah*vec3(.030,.026,.0)*smoothstep(.62,.9,fein); }`); };
  bodenMat.customProgramCacheKey = () => 'ny-boden-1';
  bodenMat.onBeforeCompile = (sh) => {
    sh.uniforms.korn = { value: korn };
    sh.vertexShader = 'varying vec3 vB;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;');
    sh.fragmentShader = 'uniform sampler2D korn; varying vec3 vB;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float nahB=1.-smoothstep(18.,95.,length(vB-cameraPosition));
      vec3 kB=texture2D(korn,vB.xz*.31).rgb*texture2D(korn,vB.zx*.083+.3).rgb*4.;
      diffuseColor.rgb*=mix(vec3(1.),kB,.72*nahB+.18);`);
  };
  bodenMat.customProgramCacheKey = () => 'ny-park-1';
  const NX = 4, NZ = 2, SCH = 2.6;                        // Kacheln, damit das Sichtfeld wegschneidet
  for (let kx = 0; kx < NX; kx++) for (let kz = 0; kz < NZ; kz++) {
    const x0 = misch(P.x0, P.x1, kx / NX), x1 = misch(P.x0, P.x1, (kx + 1) / NX), z0 = misch(P.z0, P.z1, kz / NZ), z1 = misch(P.z0, P.z1, (kz + 1) / NZ);
    const nx = Math.round((x1 - x0) / SCH), nz = Math.round((z1 - z0) / SCH), pos = [], uv = [], nor = [], ix = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = misch(x0, x1, i / nx), z = misch(z0, z1, j / nz), e = .8;
      pos.push(x, gelaende(x, z), z); uv.push((x - P.x0) / (P.x1 - P.x0), (z - P.z0) / (P.z1 - P.z0));
      const n = new T.Vector3(gelaende(x - e, z) - gelaende(x + e, z), 2 * e, gelaende(x, z - e) - gelaende(x, z + e)).normalize(); nor.push(n.x, n.y, n.z);
      if (i < nx && j < nz) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix); netz(g, bodenMat, 'NY Parkboden').castShadow = false;
  }
  /* Seen: Himmel gespiegelt ueber den Blickwinkel, kleine Wellen */
  const seeMat = new T.ShaderMaterial({ uniforms: { zeit: S.zeit, nacht: S.fenster, dunst: { value: o.nebel.color }, nah: S.nah, fern: S.fern }, transparent: true,
    vertexShader: 'varying vec3 p; attribute float tief; varying float vT; void main(){p=position;vT=tief;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p; varying float vT; uniform float zeit,nacht,nah,fern; uniform vec3 dunst;
      float w(vec2 q,float t){return sin(q.x*1.7+t)*.5+sin(q.y*2.3-t*1.2+q.x*.7)*.35+sin((q.x+q.y)*4.1+t*1.9)*.15;}
      void main(){ vec3 b=normalize(cameraPosition-p); vec2 e=vec2(.06,0.); float h=w(p.xz,zeit);
        vec3 n=normalize(vec3((h-w(p.xz+e.xy,zeit))*.5,1.,(h-w(p.xz+e.yx,zeit))*.5));
        float fr=.06+.94*pow(1.-max(dot(b,n),0.),4.);
        vec3 him=mix(vec3(.47,.66,.80),vec3(.045,.07,.15),nacht), tief=mix(vec3(.10,.19,.16),vec3(.018,.03,.045),nacht);
        vec3 c=mix(tief,him,fr); c+=vec3(1.,.97,.86)*pow(max(dot(reflect(-b,n),normalize(vec3(.5,.7,.3))),0.),140.)*(1.-nacht)*.8;
        float saum=1.-smoothstep(0.,1.5,vT+.3*h); c=mix(c,mix(vec3(.55,.60,.52),vec3(.07,.09,.11),nacht),saum*.35);
        c=mix(c,dunst,smoothstep(nah,fern,length(cameraPosition-p)));
        gl_FragColor=vec4(c,smoothstep(-.9,1.6,vT)*.95); }` });
  { const pos = [], t = [], ix = [], x0 = -150, x1 = 46, z0 = -474, z1 = -376, s = 2, nx = (x1 - x0) / s, nz = (z1 - z0) / s, id = new Map();
    const e = (i, j) => { const k = i + ',' + j; if (!id.has(k)) { const x = x0 + i * s, z = z0 + j * s; id.set(k, pos.length / 3); pos.push(x, .06, z); t.push(seeTiefe(x, z)); } return id.get(k); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (seeTiefe(x0 + (i + .5) * s, z0 + (j + .5) * s) > -2.4) ix.push(e(i, j), e(i, j + 1), e(i + 1, j), e(i + 1, j), e(i, j + 1), e(i + 1, j + 1));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('tief', new T.Float32BufferAttribute(t, 1)); g.setIndex(ix);
    g.computeBoundingSphere(); const m = netz(g, seeMat, 'NY See', false); m.renderOrder = 1; }

  const bau = [];                                         // Mauern, Steg, Brunnen, Pavillon, Baenke
  const fest = (x0, x1, z0, z1, y0, h, mehr) => addCollider(Object.assign({ x0, x1, z0, z1, y0, h }, mehr));
  const stein = (i) => [0x86827a, 0x7a766e, 0x918c82, 0x6f6b64][i & 3];
  /* Parkmauer: Bruchstein mit Deckplatte, Tore mit Pfeilern und Laternen */
  const mauer = (x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.5)), lx = Math.abs(x1 - x0) > .1;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = misch(x0, x1, t), z = misch(z0, z1, t), b = l / n - .03;
      kasten(bau, lx ? b : .5, 1.0 + .05 * hash(i, x0), lx ? .5 : b, x, P.hoehe + .5, z, stein(hash(i, 4) * 9 | 0)); }
    kasten(bau, lx ? l : .66, .14, lx ? .66 : l, (x0 + x1) / 2, P.hoehe + 1.1, (z0 + z1) / 2, 0xa39e93);
    fest(Math.min(x0, x1) - (lx ? 0 : .3), Math.max(x0, x1) + (lx ? 0 : .3), Math.min(z0, z1) - (lx ? .3 : 0), Math.max(z0, z1) + (lx ? .3 : 0), 0, P.hoehe + 1.17, { klein: true });
  };
  let vx = P.tx0; for (const ex of [...EINGANG, null]) { const bis = ex === null ? P.tx1 : ex - 5.5; mauer(vx, P.tz1, bis, P.tz1); if (ex !== null) vx = ex + 5.5; }
  mauer(P.tx0, P.tz0, P.tx1, P.tz0); mauer(P.tx0, P.tz0, P.tx0, P.tz1); mauer(P.tx1, P.tz0, P.tx1, P.tz1);
  for (const ex of EINGANG) for (const s of [-1, 1]) {
    const x = ex + s * 5.7; kasten(bau, 1.3, 2.7, 1.3, x, P.hoehe + 1.35, P.tz1, 0x938e84); kasten(bau, 1.6, .25, 1.6, x, P.hoehe + 2.8, P.tz1, 0xb0ab9f);
    fest(x - .65, x + .65, P.tz1 - .65, P.tz1 + .65, 0, P.hoehe + 2.9, { klein: true });
  }
  /* Bogenbruecke: Bruestung aus Stein, Bogenring, Pfeiler im Wasser */
  { const n = 96; for (let i = 0; i < n; i++) {
      const z = misch(STEG.z0, STEG.z1, (i + .5) / n), l = (STEG.z1 - STEG.z0) / n, y = stegHoehe(STEG.x, z), y2 = stegHoehe(STEG.x, z + .5), nei = Math.atan2(y - y2, .5);
      kasten(bau, STEG.b * 2 + .5, .42, l + .06, STEG.x, y - .22, z, 0x9b958a, 0, nei);
      for (const s of [-1, 1]) { const x = STEG.x + s * (STEG.b + .2); kasten(bau, .32, .95, l + .05, x, y + .4, z, stein(i >> 1), 0, nei); kasten(bau, .5, .12, l + .06, x, y + .92, z, 0xb3ad9f, 0, nei);
        if (i % 6 === 0) fest(x - .16, x + .16, z - l * .5, z + l * 5.5, y - .6, y + .95, { klein: true, keinKlettern: true });
        const t = (z - STEG.z0) / (STEG.z1 - STEG.z0), bogen = Math.abs(((t * 3) % 1) - .5) * 2, unten = misch(.1, y - .7, Math.sqrt(Math.max(0, 1 - bogen * bogen)));
        if (y - .4 > unten) kasten(bau, .3, y - .4 - unten, l + .03, x, (y - .4 + unten) / 2, z, stein((i >> 1) + 1)); }
    } }
  /* Brunnen: drei Schalen, eigene Form, oben eine Bluete aus Bronzeblaettern */
  { const { x, z } = PLATZ, y = P.hoehe, rund = (r, r2, h, yy, f, n = 28) => bauTeile.push({ geo: new T.CylinderGeometry(r2, r, h, n), farbe: f, x, y: yy + h / 2, z });
    var bauTeile = [];
    rund(6.4, 6.4, .55, y, 0x9a948a, 40); rund(5.9, 5.9, .06, y + .5, 0x35606a, 40); rund(1.1, .7, 2.0, y, 0x8d877c, 12); rund(.9, 2.9, .5, y + 1.9, 0xa09a8e); rund(2.6, 2.6, .05, y + 2.36, 0x4b7f88);
    rund(.5, .36, 1.6, y + 2.3, 0x8d877c, 10); rund(.5, 1.5, .34, y + 3.7, 0xa09a8e, 20);
    for (let i = 0; i < 9; i++) { const w = i / 9 * 6.283; bauTeile.push({ geo: new T.SphereGeometry(.5, 8, 6), farbe: 0x4f7d68, x: x + Math.cos(w) * .34, y: y + 4.7, z: z + Math.sin(w) * .34, sx: .34, sy: 1.5, sz: .5, ry: -w, rz: 0 }); }
    fest(x - 4.6, x + 4.6, z - 6.2, z + 6.2, 0, y + .55, { klein: true }); fest(x - 6.2, x + 6.2, z - 4.6, z + 4.6, 0, y + .55, { klein: true }); fest(x - .8, x + .8, z - .8, z + .8, 0, y + 4.1, { klein: true });
    aus.brunnen = { x, y, z };
    /* Pavillon: acht Saeulen, begehbares Runddach */
    const p = PAVILLON; for (let i = 0; i < 8; i++) { const w = (i + .5) / 8 * 6.283, a = p.x + Math.cos(w) * p.r * .86, b = p.z + Math.sin(w) * p.r * .86;
      bauTeile.push({ geo: new T.CylinderGeometry(.2, .26, 4.1, 10), farbe: 0xe2dccc, x: a, y: y + 2.4, z: b }); fest(a - .24, a + .24, b - .24, b + .24, 0, y + 4.4, { klein: true }); }
    bauTeile.push({ geo: new T.CylinderGeometry(p.r, p.r + .4, .4, 24), farbe: 0xb9b1a1, x: p.x, y: y + .2, z: p.z }, { geo: new T.CylinderGeometry(p.r + .5, p.r + .5, .4, 24), farbe: 0xd9d2c0, x: p.x, y: y + 4.6, z: p.z },
      { geo: new T.CylinderGeometry(p.r * .62, p.r + .5, 1.1, 24), farbe: 0x547f6e, x: p.x, y: y + 5.35, z: p.z }, { geo: new T.CylinderGeometry(p.r * .62, p.r * .62, .12, 24), farbe: 0x47705f, x: p.x, y: y + 5.95, z: p.z });
    const q = p.r * .72; fest(p.x - q, p.x + q, p.z - q, p.z + q, y + 4.4, y + 6.0); if (o.platz) for (let i = 0; i < 9; i++) { const w = i * 2.4, r = 8 + 4 * hash(i, 31); o.platz(x + Math.cos(w) * r, y, z + Math.sin(w) * r, i & 1 ? Math.atan2(-Math.cos(w), -Math.sin(w)) : w); }
    aus.podest = { x: p.x, z: p.z, r: p.r, y: y + .4 };
    netz(mergeTeile(bauTeile), vfarbe, 'NY Brunnen und Pavillon'); }
  /* Felsen: geschichteter Glimmerschiefer. Jede sichtbare Platte ist eine Kollisionskiste. */
  const fels = [];
  const felsen = (x, z, w, d, n, nr) => { let y = gelaende(x, z) - .5, bw = w, bd = d, bx = x, bz = z;
    for (let i = 0; i < n; i++) { const h = .85 + hash(nr + i, 5) * .75;
      const g = new T.BoxGeometry(bw, h, bd, 5, 1, 5), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const a = p.getX(k), b = p.getY(k), c = p.getZ(k), q = hash(Math.round(a * 7) + nr * 13 + i, Math.round(c * 7) + Math.round(b)), r = Math.abs(a) > bw * .49 || Math.abs(c) > bd * .49;
        p.setXYZ(k, a * (r ? .9 + .13 * q : 1), b + (b > 0 ? (q - .5) * .1 : 0), c * (r ? .9 + .13 * hash(q * 90, 2) : 1)); }
      const flach = g.toNonIndexed(); flach.computeVertexNormals();
      fels.push({ geo: flach, farbe: [0x6d6c69, 0x7d7a74, 0x5f605f, 0x74716a][(nr + i) & 3], x: bx, y: y + h / 2, z: bz });
      fest(bx - bw * .47, bx + bw * .47, bz - bd * .47, bz + bd * .47, y - .5, y + h);
      y += h; bw *= .74 + .12 * hash(nr + i, 8); bd *= .74 + .12 * hash(nr + i, 9); bx += (hash(nr + i, 6) - .5) * bw * .3; bz += (hash(nr + i, 7) - .5) * bd * .3; } return y; };
  felsen(-250, -500, 22, 15, 4, 1); felsen(-140, -325, 13, 10, 3, 2); felsen(96, -440, 15, 12, 4, 3); felsen(20, -520, 17, 9, 3, 4); felsen(-272, -322, 10, 12, 3, 5); felsen(-118, -478, 12, 8, 2, 6); felsen(12, -362, 11, 8, 3, 7);
  /* Warte: Turm auf Fels, Wahrzeichen des Parks und einziger hoher Netzpunkt in der Mitte */
  { const { x, z, w, d } = WARTE, y = felsen(x, z, 30, 26, 3, 9) - .15, turm = (bw, h, bd, bx, bz, by, f) => { kasten(bau, bw, h, bd, bx, by + h / 2, bz, f); fest(bx - bw / 2, bx + bw / 2, bz - bd / 2, bz + bd / 2, by - .4, by + h); };
    turm(w, 7.5, d, x, z, y, 0x8d8576); turm(5.6, 21, 5.6, x - 3.4, z - 2.4, y + 7.4, 0x988f7e); turm(6.6, 1.4, 6.6, x - 3.4, z - 2.4, y + 28.3, 0xa79e8c);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { kasten(bau, .9, .8, .5, x - w / 2 + 1 + i * (w - 2) / 6, y + 7.85, z + s * (d / 2 - .25), 0x9c9482); kasten(bau, .5, .8, .9, x + s * (w / 2 - .25), y + 7.85, z - d / 2 + 1 + i * (d - 2) / 6, 0x9c9482); }
    for (const [a, b] of [[1.6, d / 2 + .02], [4.4, d / 2 + .02], [-4.6, d / 2 + .02]]) { kasten(bau, 1.2, 2.6, .1, x + a, y + 3.6, z + b, 0x2c3338); kasten(bau, 1.6, .25, .16, x + a, y + 5.05, z + b, 0xb5ab97); }
    for (const h of [12, 18, 24]) { kasten(bau, .8, 1.7, 5.7, x - 3.4, y + h, z - 2.4, 0x2c3338); kasten(bau, 5.7, 1.7, .8, x - 3.4, y + h, z - 2.4, 0x2c3338); }
    for (let i = 0; i < 5; i++) kasten(bau, 6 - i * 1.25, .9, 6 - i * 1.25, x - 3.4, y + 30.1 + i * .9, z - 2.4, 0x5c8a78);
    kasten(bau, .16, 5, .16, x - 3.4, y + 36.8, z - 2.4, 0xb4bcc4); kasten(bau, 1.9, 1.0, .06, x - 2.4, y + 38.6, z - 2.4, 0x2b6fa3); }
  netz(mergeTeile(fels), vfarbe, 'NY Felsen');
  /* Baenke und Laternen laengs der Wege */
  aus.baenke = []; let bn = 0;
  for (const [b, p] of WEGE) for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let s = 9; s < l - 6; s += 17) { const seite = bn++ & 1 ? 1 : -1, off = b / 2 + 1.0, x = ax + ux * s - uz * off * seite, z = az + uz * s + ux * off * seite;
      if (seeTiefe(x, z) > -2.5 || Math.hypot(x - PLATZ.x, z - PLATZ.z) < PLATZ.r + 1 || stegHoehe(x, z) > 0) continue;
      const y = gelaende(x, z), ry = Math.atan2(uz * seite, -ux * seite) ;
      if (bn % 3 === 0) { if (o.laterne) o.laterne(x, z, Math.atan2(-(ux * -seite), uz * seite)); continue; }
      const dreh = Math.atan2(uz * seite, -ux * seite) , blick = Math.atan2(uz * seite, -ux * seite);
      const c = Math.cos(ry), n = Math.sin(ry), teilB = (w, h, d, lx, ly, lz, f, rx) => kasten(bau, w, h, d, x + lx * c + lz * n, y + ly, z - lx * n + lz * c, f, ry, rx);
      for (let k = 0; k < 4; k++) teilB(1.9, .05, .11, 0, .46, -.17 + k * .125, 0x5d4630);
      for (let k = 0; k < 3; k++) teilB(1.9, .1, .04, 0, .62 + k * .14, -.27 - k * .03, 0x5d4630);
      for (const q of [-.8, .8]) { teilB(.06, .46, .5, q, .23, 0, 0x23272b); teilB(.06, .5, .05, q, .72, -.3, 0x23272b); }
      fest(x - .7, x + .7, z - .7, z + .7, y - .3, y + .48, { klein: true, keinKlettern: true }); aus.baenke.push({ x, y, z, ry }); if (o.platz && bn % 3 !== 2) o.platz(x, y, z, ry, y + .485); } }
  /* Mehr Licht am Abend: Laternenring am Brunnen, dazu die freie Wegseite */
  if (o.laterne) { for (let i = 0; i < 8; i++) { const w = (i + .5) / 8 * 6.283, r = PLATZ.r - 1.6; o.laterne(PLATZ.x + Math.cos(w) * r, PLATZ.z + Math.sin(w) * r, Math.PI - w); }
    let ln = 0; for (const [b, p] of WEGE) for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
      for (let s = 17; s < l - 6; s += 25) { const seite = ln++ & 1 ? 1 : -1, off = b / 2 + .8, x = ax + ux * s - uz * off * seite, z = az + uz * s + ux * off * seite; if (seeTiefe(x, z) > -2.5 || Math.hypot(x - PLATZ.x, z - PLATZ.z) < PLATZ.r + 3 || stegHoehe(x, z) > 0) continue; o.laterne(x, z, Math.atan2(ux * seite, uz * seite)); } } }
  netz(merge(bau), vfarbe, 'NY Parkbauten');

  /* ================= LAUB: Blattkarten statt Klumpen =================
     Eine Krone sind rund neunzig Karten mit Blattbild, die Normalen zeigen
     vom Kronenkern weg. So bekommt der Baum weiches Licht und eine lockere
     Silhouette - bei einem Bruchteil der Dreiecke der Klumpenkronen. */
  const blatt = leinwand(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 190; i++) { const w = z01() * 6.283, r = Math.sqrt(z01()) * 108, x = 128 + Math.cos(w) * r, y = 128 + Math.sin(w) * r, s = 7 + z01() * 9, h = 150 + z01() * 105 | 0;
      g.save(); g.translate(x, y); g.rotate(z01() * 6.28); g.fillStyle = `rgb(${h},${h},${h})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .72, s, 0); g.quadraticCurveTo(0, s * .72, -s, 0); g.fill();
      g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore(); } });
  const laubMat = new T.MeshLambertMaterial({ map: blatt, vertexColors: true, alphaTest: .42, side: T.DoubleSide });
  /* Laub vor der Kamera: was zwischen Kamera und Held haengt oder der Linse
     zu nahe kommt, loest sich gerastert auf. Vorher fuhr die Kamera hinter dem
     Auto mitten durch die Kronen der Allee und zeigte nur noch Blaetter. */
  const sichtOrt = o.sichtZiel || { value: new T.Vector3(0, -1e4, 0) }, sichtBreit = o.sichtBreit || { value: 1 };
  laubMat.onBeforeCompile = (sh) => { sh.uniforms.zeit = S.zeit; sh.uniforms.csFokus = sichtOrt; sh.uniforms.csBreit = sichtBreit;
    sh.fragmentShader = 'varying vec3 vSichtL; uniform vec3 csFokus; uniform float csBreit;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { vec3 zL=(viewMatrix*vec4(csFokus,1.)).xyz; float aL=dot(vSichtL,zL)/max(dot(zL,zL),.01), offen=smoothstep(3.2,6.4,length(vSichtL));
        if(aL<.97){ float rL=(2.9-1.1*max(0.,aL))*csBreit; offen=min(offen,smoothstep(rL,rL+1.3,length(vSichtL-max(0.,aL)*zL))); }
        if(offen<.999 && offen<=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837)))))discard; }`);
    sh.vertexShader = 'uniform float zeit; varying vec3 vSichtL;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vSichtL=mvPosition.xyz;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float phL=position.x*1.7+position.z*2.1+position.y; vec3 wL=vec3(sin(zeit*1.5+phL),sin(zeit*2.1+phL*1.3)*.5,cos(zeit*1.2+phL)); transformed+=wL*.045*smoothstep(1.5,5.,position.y);`);
    sh.fragmentShader = sh.fragmentShader.replace(/\( ?gl_FrontFacing ?\)/g, '( true )'); };
  laubMat.customProgramCacheKey = () => 'ny-laub-2';
  const laubTief = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: blatt, alphaTest: .42, side: T.DoubleSide });
  function krone(ballen, karten, toene, nr) {             // ballen: [x,y,z,rx,ry]
    const pos = [], nor = [], uv = [], col = [], ix = [], a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3(), c = new T.Color();
    let ym = 0, y1 = -1e9, y0 = 1e9; for (const q of ballen) { ym += q[1] / ballen.length; y1 = Math.max(y1, q[1] + q[4]); y0 = Math.min(y0, q[1] - q[4]); }
    let k = 0; const summe = ballen.reduce((s, q) => s + q[3] * q[3], 0);
    for (const q of ballen) { const m = Math.max(3, Math.round(karten * q[3] * q[3] / summe));
      for (let i = 0; i < m; i++, k++) { const u = 1 - 2 * (i + .5) / m, w = i * 2.39996 + nr, r = Math.sqrt(1 - u * u), t = .62 + .38 * hash(k, nr + 2);
        n.set(Math.cos(w) * r, u, Math.sin(w) * r); const px = q[0] + n.x * q[3] * t, py = q[1] + n.y * q[4] * t, pz = q[2] + n.z * q[3] * t, s = (.52 + .3 * hash(k, nr + 5)) * q[3];
        a.set(hash(k, 11) - .5, hash(k, 12) - .5, hash(k, 13) - .5).cross(n).normalize(); b.copy(n).cross(a).normalize(); a.multiplyScalar(s); b.multiplyScalar(s).addScaledVector(n, (hash(k, 14) - .5) * s);
        const l = n.set(px - q[0] * .4, (py - ym) * 1.1 + .5, pz - q[2] * .4).normalize(); c.setHex(toene[(hash(k, nr + 3) * toene.length) | 0]);
        const hell = (.52 + .62 * glatt(y0, y1, py)) * (.7 + .3 * t) * (.9 + .2 * hash(k, 4)), v = pos.length / 3;
        for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(px + a.x * e + b.x * f, py + a.y * e + b.y * f, pz + a.z * e + b.z * f); nor.push(l.x, l.y, l.z); uv.push(e * .5 + .5, f * .5 + .5); col.push(c.r * hell, c.g * hell, c.b * hell); }
        ix.push(v, v + 1, v + 2, v, v + 2, v + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g;
  }
  function stamm(h, r, aeste, nr, farbe) { const t = [], up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), e = new T.Euler();
    const ast = (a, b, r0, r1) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); q.setFromUnitVectors(up, d.normalize()); e.setFromQuaternion(q); t.push({ geo: new T.CylinderGeometry(r1, r0, l, 7, 1, true), farbe, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: e.x, ry: e.y, rz: e.z }); };
    ast([0, -.4, 0], [.1, h * .45, 0], r * 1.15, r * .72); ast([.1, h * .45, 0], [0, h * .82, .1], r * .72, r * .22);
    for (let i = 0; i < aeste; i++) { const w = i * 2.4 + nr, y = h * (.34 + .3 * hash(i, nr)), l = h * (.24 + .13 * hash(i, nr + 1)); ast([.06, y, 0], [Math.cos(w) * l, y + l * .78, Math.sin(w) * l], r * .4, r * .1); }
    return mergeTeile(t); }
  const GRUEN = [[0x5d7f3a, 0x6d8f42, 0x4c7034, 0x7c9a4c], [0x4a6e38, 0x587c3e, 0x3f6236], [0x7f8f3e, 0x93994a, 0x6b843a, 0xa79c48]];
  const SORTEN = [
    { h: 11.5, s: stamm(11.5, .34, 7, 1, 0x4a3d31), k: krone([[0, 8.6, 0, 3.3, 2.6], [2.5, 7.6, .7, 2.2, 1.8], [-2.3, 7.9, 1.1, 2.3, 1.8], [.4, 7.4, -2.5, 2.2, 1.8], [-.6, 7.5, 2.6, 2.0, 1.6], [.2, 10.4, .1, 2.1, 1.7]], 118, GRUEN[0], 1) },
    { h: 14, s: stamm(14, .4, 8, 2, 0x443a31), k: krone([[0, 9.2, 0, 3.1, 3.4], [1.9, 8.2, 1.3, 2.1, 2.2], [-1.8, 8.6, -1.2, 2.2, 2.3], [.3, 12.2, .2, 2.2, 2.4], [-1.1, 7.0, 1.7, 1.8, 1.6]], 112, GRUEN[1], 2) },
    { h: 8.6, s: stamm(8.6, .26, 6, 3, 0x52422f), k: krone([[0, 6.3, 0, 2.7, 1.9], [1.9, 5.7, .4, 1.7, 1.3], [-1.7, 5.8, .9, 1.8, 1.3], [.1, 5.6, -1.9, 1.7, 1.2], [.2, 7.5, 0, 1.6, 1.2]], 84, GRUEN[2], 3) }];
  const orte = SORTEN.map(() => [[], [], [], []]); aus.baeume = [];
  const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), SK = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  for (let i = 0; i < 620 && aus.baeume.length < 205; i++) {
    const x = misch(P.tx0 + 4, P.tx1 - 4, hash(i, 1)), z = misch(P.tz0 + 4, P.tz1 - 4, hash(i, 2)), dicht = rausch(x * .03, z * .03);
    if (dicht < .36 && hash(i, 3) > .3 || seeTiefe(x, z) > -3.5 || wegAbstand(x, z) < 1.6 || Math.hypot((x - WIESE.x) / WIESE.a, (z - WIESE.z) / WIESE.b) < 1.02) continue;
    if (Math.hypot(x - WARTE.x, z - WARTE.z) < 21 || Math.hypot(x - PAVILLON.x, z - PAVILLON.z) < 12 || aus.baeume.some((b) => Math.hypot(b.x - x, b.z - z) < 6.4)) continue;
    if (fels.some((f) => Math.abs(f.x - x) < 9 && Math.abs(f.z - z) < 8)) continue;
    const art = hash(i, 5) < .5 ? 0 : hash(i, 5) < .8 ? 1 : 2, g = .82 + .42 * hash(i, 6), y = gelaende(x, z) - .05;
    orte[art][(x > (P.tx0 + P.tx1) / 2 ? 1 : 0) + (z > (P.tz0 + P.tz1) / 2 ? 2 : 0)].push([x, y, z, g, hash(i, 7) * 6.283]); const r = .3 * g + .06;
    aus.baeume.push({ x, y, z, h: SORTEN[art].h * g }); fest(x - r, x + r, z - r, z + r, y - .5, y + SORTEN[art].h * g * .5, { klein: true, keinKlettern: true });
  }
  // Allee vor der Mauer: Strassenbaeume im festen Takt
  for (let x = P.x0 + 8; x < P.x1 - 12; x += 13) { if (EINGANG.some((e) => Math.abs(e - x) < 9)) continue; const g = .72 + .16 * hash(x, 3), z = -286.5; orte[2][x > (P.tx0 + P.tx1) / 2 ? 3 : 2].push([x, P.hoehe - .05, z, g * 1.1, x]); fest(x - .3, x + .3, z - .3, z + .3, 0, 4, { klein: true, keinKlettern: true }); }
  const instanz = (geo, mat, liste, name) => { const m = new T.InstancedMesh(geo.clone(), mat, liste.length); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    liste.forEach(([x, y, z, g, r], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, r), SK.set(g, g, g))); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    // r128 schneidet InstancedMesh nach der Kugel der Einzelform weg - deshalb die Kugel des ganzen Feldes
    m.geometry.boundingSphere = new T.Sphere(new T.Vector3((x0 + x1) / 2, 6, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + 16); m.name = name; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; gruppe.add(m); return m; };
  orte.forEach((felder, art) => felder.forEach((l) => { if (!l.length) return; instanz(SORTEN[art].s, rinde, l, 'NY Staemme'); instanz(SORTEN[art].k, laubMat, l, 'NY Laub').customDepthMaterial = laubTief; }));

  /* Dieselben Baeume fuer andere Orte: art 0..2, liste [x, y, z, groesse, dreh] */
  aus.pflanze = (art, liste, name) => { instanz(SORTEN[art].s, vfarbe, liste, name + ' Staemme'); instanz(SORTEN[art].k, laubMat, liste, name + ' Laub').customDepthMaterial = laubTief; };

  /* Alte Stadtbaeume: Klumpenkronen gegen Blattkarten tauschen (nach dem Setzen aufrufen) */
  aus.stadtlaub = function (szene, createTree) {
    if (!createTree) return 0;
    const art = [0, 1, 2, 3].map((v) => { const t = createTree(v), holz = t.children[0].geometry, laub = t.children[1].geometry, h = [6.4, 7.3, 5.8, 6.9][v], w = [2.25, 1.65, 2.45, 1.95][v];
      const b = [[0, h * .84, 0, w * .92, h * .17]]; for (let i = 0; i < 5; i++) { const a = i * 1.2566 + v; b.push([Math.cos(a) * w * .8, h * (.70 + .06 * hash(i, v)), Math.sin(a) * w * .8, w * .66, h * .125]); } b.push([.1, h * .99, 0, w * .58, h * .11]);
      return { laub, n: holz.attributes.position.count, probe: laub.attributes.position.array.slice(0, 3), neu: krone(b, 86, GRUEN[v % 3], 20 + v) }; });
    const passt = (arr, o3) => art.find((q) => Math.abs(arr[o3] - q.probe[0]) < 1e-4 && Math.abs(arr[o3 + 1] - q.probe[1]) < 1e-4);
    const neu = []; let n = 0;
    szene.traverse((m) => {
      if (!m.isMesh) return;
      if (m.name === 'TreeFoliage') { const q = art.find((k) => k.laub === m.geometry) || passt(m.geometry.attributes.position.array, 0); if (q) { m.geometry = q.neu; m.material = laubMat; m.customDepthMaterial = laubTief; n++; } }
      else if (m.isInstancedMesh && m.name === 'StrassenBaum') { const p = m.geometry.attributes.position, q = art.find((k) => p.count > k.n && Math.abs(p.getX(k.n) - k.probe[0]) < 1e-4 && Math.abs(p.getY(k.n) - k.probe[1]) < 1e-4); if (q) neu.push([m, q]); }
    });
    for (const [m, q] of neu) { const g = m.geometry.clone(); g.setDrawRange(0, q.n); m.geometry = g; const l = new T.InstancedMesh(q.neu, laubMat, m.count); l.instanceMatrix = m.instanceMatrix; l.name = 'StrassenLaub'; l.castShadow = l.receiveShadow = true; l.frustumCulled = false; l.customDepthMaterial = laubTief; l.matrixAutoUpdate = m.matrixAutoUpdate; l.matrix.copy(m.matrix); m.parent.add(l); n += m.count; }
    return n;
  };

  aus.takt = function (dt, TAG, wagen, spieler) { S.zeit.value += dt; S.nah.value = o.nebel.near; S.fern.value = o.nebel.far; if (aus.strasseTakt) aus.strasseTakt(dt, TAG, wagen, spieler); };
  Object.assign(aus, { T, netz, merge, mergeTeile, kasten, leinwand, vfarbe, z01, fest, kronMat });
  if (window.CITY_NEWYORK.strasse) window.CITY_NEWYORK.strasse(T, o, aus);
  return aus;
}

function karte(g, w2x, w2z, m) {                          // Park auf der Minikarte
  g.fillStyle = '#1d6d55'; g.fillRect(w2x(P.tx0), w2z(P.tz0), (P.tx1 - P.tx0) * m, (P.tz1 - P.tz0) * m);
  g.fillStyle = '#2b8f6e'; g.beginPath(); g.ellipse(w2x(WIESE.x), w2z(WIESE.z), WIESE.a * m, WIESE.b * m, 0, 0, 7); g.fill();
  g.strokeStyle = '#a9b08c'; g.lineJoin = g.lineCap = 'round';
  for (const [b, p] of WEGE) { g.lineWidth = b * m; g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(w2x(x), w2z(z)) : g.moveTo(w2x(x), w2z(z))); g.stroke(); }
  g.fillStyle = '#1b7aa8';
  for (let x = -150; x < 48; x += 2) for (let z = -474; z < -374; z += 2) if (seeTiefe(x, z) > 0) g.fillRect(w2x(x), w2z(z), 2 * m + 1, 2 * m + 1);
  g.fillStyle = '#8193ae'; g.fillRect(w2x(STEG.x - STEG.b), w2z(STEG.z0), STEG.b * 2 * m, (STEG.z1 - STEG.z0) * m);
}


/* ================= STRASSENBILD ================= */
function strasse(T, o, A) {
  const { merge, mergeTeile, kasten, leinwand, netz, vfarbe, fest, z01, S } = A, gruppe = o.gruppe;
  const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), SK = new T.Vector3(), UP = new T.Vector3(0, 1, 0);

  /* ---------------- Boeden: 1024 statt 512 und 128, mit Anisotropie ----------------
     Gleiche Kachelgroesse und gleicher Grundton wie vorher, nur mehr Zeichnung. */
  const neu = (tex, n, malen) => { const c = document.createElement('canvas'); c.width = c.height = n; malen(c.getContext('2d'), n); tex.image = c; tex.anisotropy = 8; tex.needsUpdate = true; };
  const [asphalt, gehweg] = o.bodenTex;
  /* Gerechnete Bilder (Splitt, feine Risse, einzelne Platten); bis sie da sind, gilt die Zeichnung unten. */
  const datei = (tex, pfad) => { if (typeof Image === 'undefined') return; const b = new Image(); b.onload = () => { tex.image = b; tex.anisotropy = 8; tex.needsUpdate = true; }; b.src = pfad; };
  const koernen = (g, n, k) => { const b = g.getImageData(0, 0, n, n), a = b.data; let s = 4711; for (let i = 0; i < a.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const r = ((s >> 16) & 255) / 255 - .5, h = r * k; a[i] += h; a[i + 1] += h; a[i + 2] += h * 1.04; } g.putImageData(b, 0, 0); };
  neu(asphalt, 1024, (g, n) => {
    g.fillStyle = '#2f3035'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 70; i++) { const x = z01() * n, y = z01() * n, r = 40 + z01() * 150, v = g.createRadialGradient(x, y, 0, x, y, r), d = i & 1; v.addColorStop(0, d ? 'rgba(14,15,18,.16)' : 'rgba(88,86,84,.10)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 5200; i++) { const h = 38 + z01() * 58 | 0; g.fillStyle = `rgba(${h},${h},${h + 4},.7)`; const q = .8 + z01() * 2; g.fillRect(z01() * n, z01() * n, q, q); }
    for (const [x, y, w, h] of [[120, 610, 250, 120], [690, 150, 130, 300], [560, 800, 180, 90]]) { g.fillStyle = 'rgba(20,21,25,.42)'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(10,10,12,.7)'; g.lineWidth = 5; g.strokeRect(x, y, w, h); }
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { let x = z01() * n, y = z01() * n, w = z01() * 6.28; g.strokeStyle = 'rgba(14,14,16,.8)'; g.lineWidth = 1.6 + z01() * 2.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 26; k++) { w += (z01() - .5) * .9; x += Math.cos(w) * 11; y += Math.sin(w) * 11; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 7; i++) { const x = z01() * n, y = z01() * n, r = 12 + z01() * 34, v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, 'rgba(8,8,11,.6)'); v.addColorStop(1, 'rgba(8,8,11,0)'); g.fillStyle = v; g.beginPath(); g.ellipse(x, y, r, r * .6, z01() * 3, 0, 7); g.fill(); }
    koernen(g, n, 26);
  });
  neu(gehweg, 1024, (g, n) => {
    const k = 3, q = n / k;                               // neun Platten je Kachel: rund 1,3 m wie auf echten Gehwegen
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const h = 92 + (z01() - .5) * 13; g.fillStyle = `rgb(${h},${h},${h + 3})`; g.fillRect(i * q, j * q, q, q);
      const v = g.createRadialGradient((i + z01()) * q, (j + z01()) * q, 0, (i + .5) * q, (j + .5) * q, q * .8); v.addColorStop(0, 'rgba(48,48,52,.16)'); v.addColorStop(1, 'rgba(120,120,118,.06)'); g.fillStyle = v; g.fillRect(i * q, j * q, q, q); }
    for (let i = 0; i < 5200; i++) { const h = 62 + z01() * 62 | 0; g.fillStyle = `rgba(${h},${h},${h},.42)`; const r = .8 + z01() * 2.2; g.fillRect(z01() * n, z01() * n, r, r); }
    for (let i = 0; i < 46; i++) { g.fillStyle = 'rgba(38,38,42,.5)'; g.beginPath(); g.ellipse(z01() * n, z01() * n, 4 + z01() * 5, 3 + z01() * 4, z01() * 3, 0, 7); g.fill(); }   // Kaugummi
    g.lineCap = 'round'; for (let i = 0; i < 4; i++) { let x = z01() * n, y = z01() * n, w = z01() * 6; g.strokeStyle = 'rgba(38,38,42,.6)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); for (let l = 0; l < 20; l++) { w += (z01() - .5) * 1.1; x += Math.cos(w) * 12; y += Math.sin(w) * 12; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i <= k; i++) for (const [f, b, d] of [['rgba(42,42,46,.95)', 7, 0], ['rgba(134,132,128,.5)', 2, 5]]) { g.fillStyle = f; g.fillRect(i * q - b / 2 + d, 0, b, n); g.fillRect(0, i * q - b / 2 + d, n, b); }
    koernen(g, n, 15);
  });

  datei(asphalt, 'assets/texturen/asphalt2.webp'); datei(gehweg, 'assets/texturen/gehweg2.webp');

  /* ---------------- Platz der Lichter: 7 AV / W 42 ST ---------------- */
  const K = { x: -125, z: 25 };
  const NAMEN = [['ORBIT', 'COLA', '#e8344e', '#fff3d6', 0], ['NACHT', 'EXPRESS', '#14224d', '#7fe3ff', 1], ['NUDEL', 'KÖNIG', '#f2a51d', '#48120e', 2], ['SATURN', 'STREET', '#3a1560', '#ffd34f', 3],
    ['LAUTER!', 'DAS MUSICAL', '#0e6f6a', '#ffe9b8', 4], ['HUDSON', 'AIRWAYS', '#1b63c8', '#ffffff', 5], ['KIOSK', '24 H', '#d6512a', '#fff0cf', 6], ['PIXEL', 'PALAST', '#111319', '#8dff6a', 7],
    ['GOLDEN', 'DONUT', '#f7c6d4', '#7a2540', 8], ['METRO', 'NEWS', '#f3f1ea', '#c51f2b', 9], ['ROOFTOP', 'KINO', '#20283f', '#ff8f5a', 10], ['MANGO', 'MOBIL', '#ff6f3c', '#fff7dd', 11]];
  const N = NAMEN.length, SP = 4, ZE = 3;
  const atlas = leinwand(2048, 1536, (g) => NAMEN.forEach(([a, b, bg, fg, m], i) => {
    const s = 512; g.save(); g.translate((i % SP) * s, (i / SP | 0) * s); g.beginPath(); g.rect(0, 0, s, s); g.clip();
    const v = g.createLinearGradient(0, 0, s * .6, s); v.addColorStop(0, bg); v.addColorStop(1, '#' + new T.Color(bg).multiplyScalar(.55).getHexString()); g.fillStyle = v; g.fillRect(0, 0, s, s);
    g.fillStyle = g.strokeStyle = fg; g.lineWidth = 14; g.globalAlpha = .92; const c = 256, y = 178, kreis = (x, q, r) => { g.beginPath(); g.arc(x, q, r, 0, 7); g.fill(); };
    if (m === 0) { for (let r = 0; r < 3; r++) { g.save(); g.translate(c, y); g.rotate(r * 1.05); g.beginPath(); g.ellipse(0, 0, 150, 48, 0, 0, 7); g.stroke(); g.restore(); } kreis(c, y, 34); }
    else if (m === 1) { for (let k = 0; k < 9; k++) g.fillRect(-20 + k * 24, 70 + k * 24, 420 - k * 18, 11); kreis(390, 110, 44); }
    else if (m === 2) { g.beginPath(); g.arc(c, 190, 118, 0, Math.PI); g.fill(); for (let k = 0; k < 7; k++) { g.beginPath(); for (let q = 0; q <= 10; q++) g.lineTo(168 + k * 29 + Math.sin(q * 1.2 + k) * 9, 180 - q * 11); g.stroke(); } }
    else if (m === 3) { kreis(c, y, 82); g.lineWidth = 20; g.beginPath(); g.ellipse(c, y, 172, 38, -.32, 0, 7); g.stroke(); }
    else if (m === 4) { for (let k = 0; k < 13; k++) { const h = 40 + 150 * Math.abs(Math.sin(k * 1.31)); g.fillRect(70 + k * 29, 190 - h / 2, 17, h); } }
    else if (m === 5) { g.beginPath(); g.moveTo(80, 230); g.lineTo(440, 84); g.lineTo(300, 260); g.lineTo(246, 214); g.fill(); }
    else if (m === 6) { g.beginPath(); g.arc(c, y, 112, 0, 7); g.stroke(); g.beginPath(); g.moveTo(c, 96); g.lineTo(c, y); g.lineTo(c + 58, y + 34); g.stroke(); }
    else if (m === 7) { const p = ['0110110', '1111111', '1101011', '1111111', '0101010', '1000001']; p.forEach((r, j) => [...r].forEach((q, k) => { if (q === '1') g.fillRect(130 + k * 36, 70 + j * 36, 32, 32); })); }
    else if (m === 8) { g.lineWidth = 62; g.beginPath(); g.arc(c, y, 84, 0, 7); g.stroke(); g.fillStyle = '#fff4d8'; for (let k = 0; k < 16; k++) { g.save(); g.translate(c + Math.cos(k * 2.4) * (62 + k * 2.6), y + Math.sin(k * 2.4) * (62 + k * 2.6)); g.rotate(k); g.fillRect(-9, -3, 18, 6); g.restore(); } g.fillStyle = fg; }
    else if (m === 9) { g.fillRect(70, 70, 372, 12); for (let k = 0; k < 7; k++) g.fillRect(70, 104 + k * 24, k % 3 === 2 ? 190 : 372, 10); }
    else if (m === 10) { g.fillRect(96, 84, 320, 180); g.fillStyle = bg; for (let k = 0; k < 8; k++) { g.fillRect(108 + k * 39, 94, 20, 16); g.fillRect(108 + k * 39, 238, 20, 16); } g.beginPath(); g.moveTo(222, 134); g.lineTo(312, 176); g.lineTo(222, 218); g.fill(); g.fillStyle = fg; }
    else { g.beginPath(); g.ellipse(c, y, 96, 122, .5, 0, 7); g.fill(); g.fillStyle = '#3f8f3c'; g.beginPath(); g.ellipse(c + 74, 74, 62, 22, -.6, 0, 7); g.fill(); g.fillStyle = fg; }
    g.globalAlpha = 1; g.textAlign = 'center'; g.font = '900 104px Arial'; g.fillText(a, c, 396, 456); g.font = 'bold 52px Arial'; g.fillText(b, c, 462, 440); g.restore(); }));
  const ledMat = new T.MeshBasicMaterial({ map: atlas });
  ledMat.onBeforeCompile = (sh) => { sh.uniforms.zeit = S.zeit; sh.uniforms.nyN = S.fenster;
    sh.vertexShader = 'attribute vec4 led; varying vec4 vLed;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLed=led;');
    sh.fragmentShader = 'uniform float zeit,nyN; varying vec4 vLed;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      float id=floor(vLed.z+.5), tL=zeit*.14+id*.37, k=fract(tL), n0=floor(tL)+id*5.;
      float w=smoothstep(.86,.97,k); vec2 q=vLed.xy; float kante=vLed.w<.5?q.x:q.y; float zeigt=step(kante,w);
      float nr=floor(mod(n0+zeigt+.25,${N}.)); vec2 z=vec2(floor(mod(nr+.25,${SP}.)),floor((nr+.25)/${SP}.));
      vec2 r=vec2((z.x+clamp(q.x,.006,.994))/${SP}.,1.-(z.y+1.-clamp(q.y,.006,.994))/${ZE}.);
      vec3 c=textureGrad(map,r,dFdx(q)/vec2(${SP}.,${ZE}.),dFdy(q)/vec2(${SP}.,${ZE}.)).rgb;
      c+=vec3(1.)*(1.-smoothstep(0.,.035,abs(kante-w)))*step(.001,w)*step(w,.999);
      vec2 g=q*vec2(96.,96.), gw=fwidth(g); vec2 gp=abs(fract(g)-.5); float raster=mix(1.,1.-.30*smoothstep(.30,.5,max(gp.x,gp.y)),1.-smoothstep(.05,.22,max(gw.x,gw.y)));
      c*=raster*(.93+.07*sin(q.y*30.-zeit*5.)); diffuseColor.rgb=c*mix(.92,1.42,nyN);`); };
  ledMat.customProgramCacheKey = () => 'ny-led-1';
  const pos = [], led = [], ix = [], rahmen = [], boden = [];
  A.tafeln = []; const tafel = (x, y, z, nx, nz, w, h, nr, richtung) => { A.tafeln.push({ x, y, z, nx, nz, w, h }); const v = pos.length / 3, tx = nz, tz = -nx;
    for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { pos.push(x + tx * w * a, y + h * b, z + tz * w * a); led.push(a + .5, b + .5, nr, richtung); }
    ix.push(v, v + 1, v + 2, v, v + 2, v + 3); const q = .16;
    for (const s of [-1, 1]) { kasten(rahmen, nx ? .1 : q, h + q * 2, nx ? q : .1, x + tx * s * (w / 2 + q / 2) - nx * .01, y, z + tz * s * (w / 2 + q / 2) - nz * .01, 0x23262c); kasten(rahmen, nx ? .1 : w, q, nx ? w : .1, x - nx * .01, y + s * (h / 2 + q / 2), z - nz * .01, 0x23262c); } };
  let nr = 0; const lauf = []; A.lichter = [];
  const alle = o.haeuser.concat(o.altbau || []);
  for (const h of alle) {
    if (Math.abs(h.x - K.x) > 72 || Math.abs(h.z - K.z) > 72 || h.h < 13) continue;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const lx = h.x + nx * h.w / 2, lz = h.z + nz * h.d / 2, b = nx ? h.d : h.w, weg = nx ? (K.x - lx) * nx : (K.z - lz) * nz;
      const fern = Math.hypot(h.x - K.x, h.z - K.z); if (fern > 66 || b < 6.5) continue;
      if ((weg < 5.5 || weg > 14.5) && !(h.alt && fern < 48)) continue;
      // steht auf derselben Seite ein Nachbar davor?
      if (alle.some((q) => q !== h && Math.abs(q.x - (lx + nx * 2)) < q.w / 2 && Math.abs(q.z - (lz + nz * 2)) < q.d / 2)) continue;
      const vor = h.alt ? .62 : .09, w = Math.min(b * .88, 13), oben = Math.min(h.h - 1.6, 34 - fern * .12); let y = 5.4, k = 0;
      while (y + 4.2 < oben && k < 4) { const hoch = Math.min(oben - y, w * (.62 + .34 * hash(nr, 41))); if (hoch < 3.6) break; tafel(lx + nx * vor, y + hoch / 2 + o.slab, lz + nz * vor, nx, nz, w, hoch, nr++, hash(nr, 5) < .5 ? 0 : 1); y += hoch + .75; k++; }
      if (k && h.alt) { const hh = y - 5.4; kasten(rahmen, nx ? vor - .04 : w + .3, hh, nx ? w + .3 : vor - .04, lx + nx * (vor - .04) / 2, 5.4 + hh / 2 - .2 + o.slab, lz + nz * (vor - .04) / 2, 0x2b2f36); }
      if (k) { lauf.push([lx + nx * (vor + .01), 4.55 + o.slab, lz + nz * (vor + .01), nx, nz, Math.min(b * .94, 14)]); boden.push([lx + nx * 5.5, lz + nz * 5.5, nx, nz, w, nr]); A.lichter.push({ x: lx, z: lz, nx, nz, w, k }); } } }
  if (ix.length) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setAttribute('led', new T.Float32BufferAttribute(led, 4)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere();
    netz(g, ledMat, 'NY Leuchtwaende', false); netz(merge(rahmen), vfarbe, 'NY Tafelrahmen', false);
    /* Laufschrift ueber den Laeden */
    const text = 'CITY SWING NEWS   +++   U-BAHN FÄHRT WIEDER PÜNKTLICH   +++   ÜBERFALL AUF DER 7TH AVENUE VEREITELT   +++   PARKFEST AM BRUNNEN HEUTE ABEND   +++   DACHGARTEN GEWINNT STADTPREIS   +++   ';
    const band = leinwand(4096, 64, (c, w, h) => { c.fillStyle = '#0b0c10'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb431'; c.font = 'bold 46px Arial'; c.textBaseline = 'middle'; c.fillText(text, 0, 34, 4096); }, true);
    const bp = [], bu = [], bi = []; lauf.forEach(([x, y, z, nx, nz, w], i) => { const v = bp.length / 3, tx = nz, tz = -nx, l = w / 46; for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { bp.push(x + tx * w * a, y + .5 * b * 1.6, z + tz * w * a); bu.push((a + .5) * l + i * .19, b + .5); } bi.push(v, v + 1, v + 2, v, v + 2, v + 3); });
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); lg.setAttribute('uv', new T.Float32BufferAttribute(bu, 2)); lg.setIndex(bi); lg.computeVertexNormals(); lg.computeBoundingSphere();
    A.band = band; netz(lg, new T.MeshBasicMaterial({ map: band }), 'NY Laufschrift', false);
    /* Farbschein auf Gehweg und Fahrbahn */
    const sp = [], su = [], sc = [], si = []; const ton = new T.Color(); boden.forEach(([x, z, nx, nz, w, n]) => { const v = sp.length / 3; ton.setHSL(hash(n, 7), .75, .55); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { sp.push(x + a * (nx ? 7 : w * .7), o.slab + .035, z + b * (nx ? w * .7 : 7)); su.push(a, b); sc.push(ton.r, ton.g, ton.b); } si.push(v, v + 2, v + 1, v, v + 3, v + 2); });
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(su, 2)); bg.setAttribute('ton', new T.Float32BufferAttribute(sc, 3)); bg.setIndex(si); bg.computeBoundingSphere();
    netz(bg, new T.ShaderMaterial({ uniforms: { n: S.fenster, zeit: S.zeit }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'attribute vec3 ton; varying vec3 t; varying vec2 u; void main(){t=ton;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 t; varying vec2 u; uniform float n,zeit; void main(){ float a=max(0.,1.-dot(u,u)); gl_FragColor=vec4(mix(t,vec3(.62,.6,.66),.42)*a*a*n*(.19+.03*sin(zeit*2.3+t.r*20.)),1.); }' }), 'NY Farbschein', false);
  }

  /* ---------------- Gehweg-Dach (Baugeruest), Dampfrohre, Zeitungskaesten, Saecke ---------------- */
  const teile = [], rund = [];
  const kand = o.haeuser.filter((h) => h.h > 13 && h.h < 62 && h.x < 170 && h.x > -330).map((h, i) => [h, hash(i, 77)]).sort((a, b) => a[1] - b[1]); A.daecher = [];
  for (const [h] of kand) {
    if (A.daecher.length >= 13) break;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const lx = h.x + nx * h.w / 2, lz = h.z + nz * h.d / 2, b = nx ? h.d : h.w; if (b < 8.5) continue;
      const linie = (v, a) => a + Math.round((v - a) / o.pitch) * o.pitch, weg = nx ? (linie(lx + nx * 10, o.x0) - lx) * nx : (linie(lz + nz * 10, o.z0) - lz) * nz;
      if (weg < 9.2 || weg > 12.6 || Math.hypot(h.x - K.x, h.z - K.z) < 80 || A.daecher.some((d) => Math.hypot(d.x - lx, d.z - lz) < 70)) continue;
      const tief = 2.7, l = Math.min(b, 13), x = lx + nx * (tief / 2 + .1), z = lz + nz * (tief / 2 + .1), hx = nx ? tief / 2 : l / 2, hz = nx ? l / 2 : tief / 2;
      if (o.nahKollider(x, z).some((c) => c.x1 > x - hx && c.x0 < x + hx && c.z1 > z - hz && c.z0 < z + hz && c.h > .4 && (c.y0 === undefined || c.y0 < 4) && !(Math.abs(c.x0 + c.x1 - 2 * h.x) < 1.2 && Math.abs(c.z0 + c.z1 - 2 * h.z) < 1.2))) continue;
      const y = o.slab + 3.05; kasten(teile, hx * 2, .22, hz * 2, x, y + .11, z, 0x3a3f3b); fest(x - hx, x + hx, z - hz, z + hz, y, y + .22);
      const px = lx + nx * (tief + .1), pz = lz + nz * (tief + .1); kasten(teile, nx ? .1 : l, 1.05, nx ? l : .1, px, y + .6, pz, 0x1f5c49); fest(nx ? px - .08 : x - hx, nx ? px + .08 : x + hx, nx ? z - hz : pz - .08, nx ? z + hz : pz + .08, y, y + 1.1, { klein: true, keinKlettern: true });
      for (let k = 0; k <= 4; k++) for (const t of [.35, tief - .05]) { const q = (k / 4 - .5) * (l - .3); kasten(teile, .09, 3.05, .09, lx + nx * t + (nx ? 0 : q), o.slab + 1.52, lz + nz * t + (nx ? q : 0), 0x8d8f8c); }
      for (let k = 0; k < 4; k++) { const q = ((k + .5) / 4 - .5) * (l - .3); kasten(teile, nx ? .05 : 3.6, .06, nx ? 3.6 : .05, lx + nx * tief + (nx ? 0 : q), o.slab + 1.6, lz + nz * tief + (nx ? q : 0), 0x8d8f8c, 0, nx ? (k & 1 ? .75 : -.75) : 0, nx ? 0 : (k & 1 ? .75 : -.75)); }
      for (const q of [-.3, .3]) kasten(teile, nx ? .3 : .9, .07, nx ? .9 : .3, x + (nx ? 0 : q * l), y - .06, z + (nx ? q * l : 0), 0xfff2cf);
      A.daecher.push({ x: lx, z: lz, nx, nz, l, y: y + .22 }); break; } }
  const ecke = (i, j, a, b) => [o.x0 + i * o.pitch + a, o.z0 + j * o.pitch + b]; A.rohre = [];
  for (let n = 0; n < 40 && A.rohre.length < 11; n++) { const i = 1 + (hash(n, 51) * 9 | 0), j = 1 + (hash(n, 52) * 9 | 0), [x, z] = ecke(i, j, hash(n, 53) < .5 ? 6.9 : -6.9, 13 + 9 * hash(n, 54)); if (A.rohre.some((r) => Math.hypot(r[0] - x, r[1] - z) < 60) || !o.nimmPlatz(x, z, .6)) continue;
    for (let k = 0; k < 6; k++) rund.push({ geo: new T.CylinderGeometry(.27, .27, .42, 14, 1, true), farbe: k & 1 ? 0xf1ece0 : 0xd2521e, x, y: o.slab + .21 + k * .42, z }); rund.push({ geo: new T.CylinderGeometry(.42, .46, .1, 14), farbe: 0x3a3d42, x, y: o.slab + .05, z });
    fest(x - .27, x + .27, z - .27, z + .27, 0, o.slab + 2.5, { klein: true, keinKlettern: true }); o.dampf.push({ x, z, y: o.slab + 2.4 }); A.rohre.push([x, z]); }
  const KASTEN = [0x23549b, 0xb3332b, 0xd9a21f, 0x2d7a4b, 0x3d3f45]; A.kaesten = 0; A.saecke = 0; const sack = [];
  for (let i = 0; i < 10; i++) for (let j = 0; j < 11; j++) { const n = i * 11 + j, cx = o.x0 + (i + .5) * o.pitch, cz = o.z0 + (j + .5) * o.pitch;
    if (hash(n, 61) < .5) { const s = hash(n, 62) < .5 ? 1 : -1, x = cx + s * 17.9, z = cz + (hash(n, 63) - .5) * 22; if (o.nimmPlatz(x, z, 1.1)) { for (let k = 0; k < 3; k++) { const q = z + (k - 1) * .56, f = KASTEN[(n + k) % 5]; kasten(teile, .42, .62, .5, x, o.slab + .79, q, f); kasten(teile, .02, .3, .36, x - s * .22, o.slab + .88, q, 0xe9e6da); kasten(teile, .1, .5, .1, x, o.slab + .25, q, 0x2b2e33); kasten(teile, .36, .05, .44, x, o.slab + .03, q, 0x2b2e33); } fest(x - .24, x + .24, z - .85, z + .85, 0, o.slab + 1.1, { klein: true, keinKlettern: true }); A.kaesten++; } }
    if (hash(n, 71) < .6) { const s = hash(n, 72) < .5 ? 1 : -1, z = cz + s * 18.1, x = cx + (hash(n, 73) - .5) * 24; if (o.nimmPlatz(x, z, .9)) { const m = 3 + hash(n, 74) * 4 | 0; for (let k = 0; k < m; k++) sack.push([x + (hash(n, 80 + k) - .5) * 1.5, o.slab + .24 + (k > 3 ? .34 : 0), z + (hash(n, 90 + k) - .5) * .7, .8 + .4 * hash(n, 95 + k), hash(n, 99 + k) * 6]); A.saecke++; } } }
  netz(merge(teile), vfarbe, 'NY Strassenbauten'); netz(mergeTeile(rund), vfarbe, 'NY Dampfrohre');
  { const g = new T.SphereGeometry(.36, 9, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + .16 * Math.sin(x * 19 + z * 13) * Math.cos(y * 17); p.setXYZ(i, x * w, y * .78 * w + (y > .27 ? .12 : 0), z * w); } g.computeVertexNormals();
    const m = new T.InstancedMesh(g, new T.MeshPhongMaterial({ color: 0x15171b, shininess: 60, specular: 0x4a5058 }), sack.length); sack.forEach(([x, y, z, s, r], i) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, r), SK.set(s, s, s)))); m.name = 'NY Saecke'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; gruppe.add(m); }

  /* ---------------- Scheinwerfer und Ruecklichter auf der Fahrbahn ---------------- */
  const LN = 72, licht = (w, l, farbe, name) => { const g = new T.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); const m = new T.InstancedMesh(g, new T.ShaderMaterial({ uniforms: { n: S.nacht, f: { value: new T.Color(farbe) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: name === 'vorn' ? 'varying vec2 u; uniform float n; uniform vec3 f; void main(){ float l=1.-u.y, x=(u.x-.5)*2.; float a=0.; for(int i=0;i<2;i++){ float c=(i==0?-.26:.26)*(1.-.2*l), b=.16+.62*l; a+=exp(-pow((x-c)/b,2.)*2.2)*(1.-l)*smoothstep(0.,.12,l)*(1.-.45*l); } a*=smoothstep(1.,.7,abs(x)); gl_FragColor=vec4(f*a*.62*n,1.); }'
        : 'varying vec2 u; uniform float n; uniform vec3 f; void main(){ vec2 q=(u-.5)*2.; float a=max(0.,1.-dot(q,q)); gl_FragColor=vec4(f*a*a*.17*n,1.); }' }), LN); m.name = 'NY Licht ' + name; m.frustumCulled = false; m.renderOrder = 3; m.count = 0; gruppe.add(m); return m; };
  const vorn = licht(5.6, 13, 0xfff0d2, 'vorn'), hinten = licht(2.6, 2.2, 0xff2a1c, 'hinten');
  /* ---------------- Wasser im Brunnen ---------------- */
  const wasser = []; if (A.brunnen && !window.CITY_BRUNNEN) { const { x, y, z } = A.brunnen, p = [], u = [], q = []; const strahl = (w, r0, h0, v, hoch, n) => { for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + v * t, h = h0 + hoch * t - (hoch + h0 - .52) * t * t, b = .05 + .05 * t; for (const s of [-1, 1]) { p.push(x + Math.cos(w) * r - Math.sin(w) * b * s, y + h, z + Math.sin(w) * r + Math.cos(w) * b * s); u.push(s * .5 + .5, t); } if (i) { const k = p.length / 3; q.push(k - 4, k - 3, k - 2, k - 3, k - 1, k - 2); } } };
    for (let i = 0; i < 14; i++) strahl(i / 14 * 6.283, 2.7, 2.38, 1.7, .3, 9); for (let i = 0; i < 10; i++) strahl(i / 10 * 6.283 + .2, .2, 4.9, 2.1, 1.3, 11);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(q); g.computeBoundingSphere();
    netz(g, new T.ShaderMaterial({ uniforms: { zeit: S.zeit, n: S.fenster }, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u; uniform float zeit,n; void main(){ float s=fract(sin(floor(u.y*26.-zeit*17.)*12.98+floor(u.x*3.)*7.1)*43758.5); gl_FragColor=vec4(mix(vec3(.86,.94,.98),vec3(.42,.52,.66),n),(.28+.45*s)*(1.-.4*u.y)); }' }), 'NY Brunnenwasser', false); }

  const _p = new T.Vector3(), _q = new T.Quaternion(); let bandUhr = 0;
  A.strasseTakt = function (dt, TAG, wagen, spieler) {
    if (A.band) A.band.offset.x = (A.band.offset.x + dt * .028) % 1;
    bandUhr -= dt; if (bandUhr > 0) return; bandUhr = .033;
    let n = 0; const an = S.nacht.value > .08; if (an && wagen && spieler) for (const c of wagen) { if (n >= LN) break; const m = c.mesh; if (!m || !m.visible || c.aus) continue; const dx = m.position.x - spieler.x, dz = m.position.z - spieler.z; if (dx * dx + dz * dz > 19600 || Math.abs(m.position.y - spieler.y) > 90) continue;
      const w = m.rotation.y, si = Math.sin(w), co = Math.cos(w), l = ((c.typ && c.typ.laenge) || 4.5) / 2; _q.setFromAxisAngle(UP, w); SK.set(1, 1, 1);
      vorn.setMatrixAt(n, M.compose(_p.set(m.position.x + si * (l + 6.3), m.position.y + .05, m.position.z + co * (l + 6.3)), _q, SK)); hinten.setMatrixAt(n, M.compose(_p.set(m.position.x - si * (l + .9), m.position.y + .055, m.position.z - co * (l + .9)), _q, SK)); n++; }
    vorn.count = hinten.count = n; vorn.visible = hinten.visible = n > 0; if (n) vorn.instanceMatrix.needsUpdate = hinten.instanceMatrix.needsUpdate = true;
  };
}

window.CITY_NEWYORK = { strasse, P, imPark, hoehe, gelaende, seeTiefe, bauen, karte, hash, PLATZ, WIESE, STEG, WARTE, PAVILLON,
  norden: P.z0 + 4, ost: 186 };
})();
