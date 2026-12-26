/* ======================= Innenraeume der Altbauten =======================
   Die begehbaren Haeuser waren innen schwarze Hallen mit ein paar Moebeln.
   Jetzt ist jedes ein richtiger Laden mit eigenem Stil: Cafe, Buchladen,
   Friseur, Blumenladen oder Spielhalle. Dazu kommen Boden, Decke, Lampen
   und aussen ein Eingang, den man als solchen erkennt.

   Alles entsteht im Koordinatensystem des Hauses: x nach rechts, z nach
   vorn, die Tuer liegt bei z = vorn. Das Licht ist in die Eckpunktfarben
   gerechnet - die Laeden sind dadurch auch nachts hell, ohne dass eine
   einzige Lampe die Grafikkarte belastet.

   window.CITY_INNEN(THREE, { gruppe, raeume, kollider, kopien, canvasTex }) */
(function () {
  'use strict';
  /* ---- Schaufenster ----
     Hinter den Scheiben der Laeden stand eine glatte Wand: von der Strasse
     sah jedes Fenster aus wie ein zugezogener Vorhang. Jetzt rechnet die
     Flaeche von aussen einen Raum mit Regalen, Ware, Lampen und Spiegelung;
     von innen bleibt sie die Wand, die sie ist. */
  const drin = { value: 0 }, nachtS = { value: 0 };
  function schaufenster(T, mat, wand, akzent, art) {
    if (mat.userData.schau) return; mat.userData.schau = true;
    const alt = mat.onBeforeCompile, key = mat.customProgramCacheKey(), W = { value: new T.Color(wand) }, A = { value: new T.Color(akzent) }, typ = { buch: 1, arcade: 2, blumen: 3 }[art] || 0;
    mat.onBeforeCompile = function (sh, r) {
      if (alt) alt.call(this, sh, r); Object.assign(sh.uniforms, { schDrin: drin, schNacht: nachtS, schWand: W, schAkz: A });
      sh.vertexShader = 'varying vec3 schW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nschW = ( modelMatrix * vec4( transformed, 1. ) ).xyz;');
      sh.fragmentShader = `varying vec3 schW; uniform float schDrin, schNacht; uniform vec3 schWand, schAkz;
        float schH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        vec3 schRaum( vec3 w, vec3 n ) {
          vec3 v = normalize( w - cameraPosition ); float vn = max( .06, abs( dot( v, n ) ) ), tief = 1.9; vec3 q = w + v * tief / vn;
          float u = abs( n.x ) > .5 ? q.z : q.x, y = q.y, licht = mix( .60, .98, schNacht ); vec3 c; float fach = .46;
          if ( y < .18 ) { float s = ( w.y - .18 ) / max( .01, w.y - y ); vec3 b = w + ( q - w ) * s; vec2 f = floor( b.xz * 1.6 ); c = mix( vec3( .30, .21, .14 ), vec3( .36, .26, .18 ), schH( f ) ) * ( .55 + .45 * s ); }
          else if ( y > 3.5 ) { float s = ( 3.5 - w.y ) / max( .01, y - w.y ); vec3 b = w + ( q - w ) * s; vec2 f = fract( b.xz * vec2( .55 ) ) - .5; c = schWand * .55 + vec3( 1., .86, .62 ) * 1.4 * smoothstep( .16, .05, length( f ) ); }
          else { c = schWand * ( .50 + .16 * smoothstep( .2, 3.4, y ) ); float zone = smoothstep( .02, .06, abs( fract( u / 2.6 ) - .5 ) - .08 );
            if ( y < 2.62 && zone > .5 ) { float reihe = floor( y / fach ), yy = fract( y / fach ) * fach, br = ${typ === 1 ? '.055' : typ === 2 ? '.62' : typ === 3 ? '.24' : '.17'}, z = floor( u / br ), h = schH( vec2( z, reihe ) ), hh = fach * ( .42 + .42 * schH( vec2( z + 3., reihe ) ) ); c = vec3( .20, .135, .09 );
              if ( yy < .035 ) c = vec3( .40, .28, .18 ); else if ( yy < hh && h > .10 && fract( u / br ) > .10 ) { vec3 f = mix( mix( schAkz, vec3( .86, .80, .66 ), step( .38, h ) ), mix( vec3( .74, .33, .20 ), vec3( .24, .40, .50 ), step( .8, h ) ), step( .62, h ) ); c = f * ( .62 + .38 * smoothstep( .035, hh, yy ) ); ${typ === 2 ? 'c = mix( vec3( .05, .05, .09 ), .5 + .5 * cos( 6.28 * ( h + vec3( 0., .33, .67 ) ) ), step( .3, fract( u / br ) ) * step( .14, yy ) * step( yy, .34 ) ) * 1.3;' : ''} } }
            c *= .72 + .5 * exp( -pow( abs( ( fract( u * .55 ) - .5 ) * 3.2 ), 2. ) ) * smoothstep( .4, 3.3, y ); }
          /* Auslage auf dem Fensterbrett, dicht hinter der Scheibe */
          c *= licht; float nahT = .34 / vn; vec3 b = w + v * nahT; float bu = abs( n.x ) > .5 ? b.z : b.x, zb = floor( bu / .42 ), hb = schH( vec2( zb, 7. ) ), oben = .98 + .10 + .34 * hb;
          if ( b.y < .98 ) c = vec3( .33, .23, .15 ) * ( .7 + .3 * licht ); else if ( b.y < oben && abs( fract( bu / .42 ) - .5 ) < .16 + .14 * schH( vec2( zb, 3. ) ) && hb > .22 ) c = mix( schAkz, vec3( .88, .78, .58 ), step( .55, hb ) ) * ( .55 + .5 * ( b.y - .98 ) / .44 ) * ( .7 + .3 * licht );
          return c;
        }
        ` + sh.fragmentShader.replace('#include <tonemapping_fragment>', `
          { vec3 sn = normalize( cross( dFdx( schW ), dFdy( schW ) ) ); if ( schDrin < .5 && abs( sn.y ) < .3 && schW.y < 4.6 ) { sn = abs( sn.x ) > abs( sn.z ) ? vec3( sign( sn.x ), 0., 0. ) : vec3( 0., 0., sign( sn.z ) );
            vec3 r = schRaum( schW, sn ); vec3 sv = normalize( cameraPosition - schW ); float f = .05 + .80 * pow( 1. - clamp( abs( dot( sv, sn ) ), 0., 1. ), 3.4 ); vec3 rr = reflect( -sv, sn ); float su = ( abs( sn.x ) > .5 ? schW.z + rr.z * 9. : schW.x + rr.x * 9. ), hk = 5. + 7. * schH( vec2( floor( su / 7. ), 1. ) ), ry = schW.y + rr.y * 14.;
            vec3 spi = mix( mix( vec3( .20, .21, .23 ), vec3( .60, .72, .84 ), smoothstep( hk - .5, hk + .5, ry ) ), vec3( .05, .06, .10 ), schNacht ); gl_FragColor.rgb = mix( r, spi, f ) + spi * .05; } }
          #include <tonemapping_fragment>`); };
    mat.customProgramCacheKey = () => key + '-schau' + typ; mat.needsUpdate = true;
  }
  window.CITY_SCHAU = { drin, nacht: nachtS, schaufenster };
  window.CITY_INNEN = function (T, o) {
    const STILE = [
      { name: 'Café Linden', art: 'cafe', wand: 0xe9dcc3, holz: 0x7a5236, akzent: 0x2f6b52, boden: [0xd9cbb2, 0x8d6d52], schild: ['#24513f', '#f6ead2'], glut: 0x4a3a26 },
      { name: 'Bücher am Eck', art: 'buch', wand: 0xb9c7b1, holz: 0x5d3c26, akzent: 0x8a2f2a, boden: [0xa57b52, 0x936a45], schild: ['#5b2320', '#f3e3c0'], glut: 0x343a2e },
      { name: 'Friseur Rossi', art: 'friseur', wand: 0xe6edf0, holz: 0x3f4c55, akzent: 0xb8322f, boden: [0xf0f0ec, 0x39444c], schild: ['#b8322f', '#ffffff'], glut: 0x3c4246 },
      { name: 'Blumen Mai', art: 'blumen', wand: 0xdcebd6, holz: 0x8d6f4c, akzent: 0xd2628f, boden: [0xc9b79c, 0xbcA98d], schild: ['#8f3560', '#fdeef4'], glut: 0x36402f },
      { name: 'Pixel Arcade', art: 'arcade', wand: 0x4a3f7d, holz: 0x2a2748, akzent: 0x38d6d0, boden: [0x2b2550, 0x3a2f6a], schild: ['#1d1742', '#5ff0e6'], glut: 0x2a2352 },
    ];
    const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    const f = new T.Color(), f2 = new T.Color();

    /* Ein Stapel aus Kisten mit gerechnetem Licht. s = 0 heisst: leuchtet. */
    function stapel() {
      const p = [], c = [], i = [];
      const q = (a, b, d, e, farbe, k) => {
        k *= .92;
        const n = p.length / 3; p.push(...a, ...b, ...d, ...e);
        f.setHex(farbe).multiplyScalar(k); for (let j = 0; j < 4; j++) c.push(f.r, f.g, f.b);
        i.push(n, n + 1, n + 2, n, n + 2, n + 3);
      };
      return {
        kiste(w, h, d, x, y, z, farbe, s = 1) {
          const a = x - w / 2, b = x + w / 2, u = y - h / 2, v = y + h / 2, r = z - d / 2, t = z + d / 2, k = (n) => s ? n : 1;
          q([a, v, t], [b, v, t], [b, v, r], [a, v, r], farbe, k(1));
          q([a, u, r], [b, u, r], [b, u, t], [a, u, t], farbe, k(.5));
          q([a, u, t], [b, u, t], [b, v, t], [a, v, t], farbe, k(.88));
          q([b, u, r], [a, u, r], [a, v, r], [b, v, r], farbe, k(.80));
          q([b, u, t], [b, u, r], [b, v, r], [b, v, t], farbe, k(.70));
          q([a, u, r], [a, u, t], [a, v, t], [a, v, r], farbe, k(.74));
        },
        platte(x0, x1, z0, z1, y, farbe, k = 1, unten) {
          if (unten) q([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], farbe, k);
          else q([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], farbe, k);
        },
        netz(mat, name) {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
          g.setIndex(i); g.computeBoundingSphere();
          const m = new T.Mesh(g, mat); m.name = name; return m;
        },
      };
    }

    const mat = new T.MeshBasicMaterial({ vertexColors: true });
    const aus = { liste: [], stil: (n) => STILE[n % STILE.length] };

    o.raeume.forEach((R, nr) => {
      const S = STILE[(nr * 3 + (nr > 9 ? 1 : 0)) % STILE.length], t = R.t, B = R.B, W = R.W;
      const x0 = t.x0 + W, x1 = t.x1 - W, z0 = t.z0 + W, z1 = t.z1 - W, mx = (x0 + x1) / 2, breit = x1 - x0, tief = z1 - z0;
      const H = 4.05, s = stapel(), tx = (t.tuer.x0 + t.tuer.x1) / 2;
      const gr = new T.Group(); gr.position.set(R.x, 0, R.z); gr.rotation.y = R.ry; gr.name = 'Innenraum ' + S.name;
      const welt = (lx, lz) => ({ x: R.x + lx * Math.cos(R.ry) + lz * Math.sin(R.ry), z: R.z - lx * Math.sin(R.ry) + lz * Math.cos(R.ry) });
      const sperre = (w, h, d, x, y, z, mehr) => {
        const a = welt(x - w / 2, z - d / 2), b = welt(x + w / 2, z + d / 2);
        o.kollider(Object.assign({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z),
          y0: y - h / 2, h: y + h / 2, klein: true, keinKlettern: true, innen: true }, mehr || {}));
      };

      /* ---- Boden: Fliesen oder Dielen, unter den Lampen heller ---- */
      const lampen = [[mx, z0 + tief * .35], [mx, z0 + tief * .75], [mx - breit * .3, z0 + tief * .55], [mx + breit * .3, z0 + tief * .55]];
      const hell = (x, z) => { let h = .62; for (const [a, b] of lampen) h += .30 * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / 5.5); return Math.min(1.12, h); };
      const diele = S.art === 'buch' || S.art === 'blumen', fx = diele ? .42 : 1.0, fz = diele ? 2.4 : 1.0;
      for (let x = x0, i = 0; x < x1 - .01; x += fx, i++) for (let z = z0 - (diele ? (i % 3) * .8 : 0), j = 0; z < z1 - .01; z += fz, j++) {
        const a = Math.max(z, z0), b = Math.min(z + fz, z1), c = Math.min(x + fx, x1); if (b - a < .02) continue;
        const farbe = S.boden[(diele ? Math.floor(hash(i, j) * 2) : (i + j) % 2)];
        s.platte(x + .008, c - .008, a + .008, b - .008, B + .028, farbe, hell((x + c) / 2, (a + b) / 2) * (diele ? .92 + .16 * hash(i + 7, j) : 1));
      }
      s.platte(x0 - .7, x1 + .7, z0 - .7, z1 + .72, B + .022, 0x2c2621);

      /* ---- Die Grundmoebel aus kitMoebel: Regal, Theke, Inseln, Tische ---- */
      for (const [w, h, d, x, y, z, farbe] of R.moebel) {
        if (w > 2.6 && h < .06 && y < B + .1) { s.kiste(w, h, d, x, y + .02, z, S.akzent); s.kiste(w - .3, h, d - .3, x, y + .024, z, new T.Color(S.akzent).lerp(new T.Color(0xffffff), .22).getHex()); continue; }
        const lampe = farbe === 0xf6f2e2 && y > B + 2.5;
        s.kiste(w, h, d, x, y, z, farbe === 0x2a2f36 && h > 1.3 ? S.holz : farbe, lampe ? 0 : 1);
        /* Die Plakate an der Wand waren leere Tafeln. */
        if (farbe === 0xe8e0cc && h > 1.1 && w < .1) {
          const n = x < mx ? 1 : -1, k = Math.floor(hash(nr, z) * 4), px = x + n * .108;
          s.kiste(.01, .5, d - .1, px, y + .3, z, [0xd9654a, 0x3f7f8f, 0xe0b04a, 0x7b5ea7][k]); s.kiste(.012, .22, .22, px, y + .33, z + .1, 0xfdf3dc);
          for (let r = 0; r < 3; r++) s.kiste(.012, .05, d - .3 - r * .12, px, y - .12 - r * .12, z, 0x4b4640);
        }
      }

      /* ---- Decke mit Balken, darueber faengt der leere Dachraum an ---- */
      const dF = S.art === 'arcade' ? 0x1c1838 : 0xf1ebdf;
      for (let z = z0; z < z1 - .01; z += tief / 5) for (let x = x0; x < x1 - .01; x += breit / 5)
        s.platte(x, x + breit / 5, z, z + tief / 5, B + H, dF, .80 + .22 * (hell(x + breit / 10, z + tief / 10) - .62), true);
      s.platte(x0, x1, z0, z1, B + H + .14, 0x4b4640, .7);
      for (let k = 1; k < 5; k++) s.kiste(breit, .20, .22, mx, B + H - .10, z0 + tief * k / 5, S.holz);
      for (const sx of [x0 + .09, x1 - .09]) s.kiste(.18, .16, tief, sx, B + H - .08, (z0 + z1) / 2, S.holz);
      o.kollider({ x0: Math.min(welt(x0, z0).x, welt(x1, z1).x), x1: Math.max(welt(x0, z0).x, welt(x1, z1).x),
        z0: Math.min(welt(x0, z0).z, welt(x1, z1).z), z1: Math.max(welt(x0, z0).z, welt(x1, z1).z), y0: B + H, h: B + H + .2, keinKlettern: true, innen: true });

      /* ---- Taefelung an Rueckwand und Seiten ---- */
      const tH = .86;
      const reihe = (von, bis, fn) => { const n = Math.max(1, Math.round((bis - von) / .9)); for (let k = 0; k < n; k++) fn(von + (k + .5) * (bis - von) / n, (bis - von) / n); };
      for (const [sx, n] of [[x0, 1], [x1, -1]]) {
        s.kiste(.05, tH, tief, sx + n * .03, B + tH / 2, (z0 + z1) / 2, S.holz);
        s.kiste(.09, .06, tief, sx + n * .05, B + tH + .02, (z0 + z1) / 2, S.akzent);
        reihe(z0, z1, (z, w) => s.kiste(.03, tH - .3, w - .2, sx + n * .066, B + tH / 2 + .02, z, new T.Color(S.holz).multiplyScalar(1.25).getHex()));
      }
      s.kiste(breit, tH, .05, mx, B + tH / 2, z0 + .03, S.holz);
      s.kiste(breit, .10, .07, mx, B + 2.72, z0 + .04, S.akzent);

      /* ---- Tuer von innen: Rahmen, Matte, gruenes Schild ---- */
      const tb = t.tuer.x1 - t.tuer.x0;
      for (const k of [-1, 1]) s.kiste(.13, 2.5, .16, tx + k * (tb / 2 + .06), B + 1.25, z1 + .02, S.akzent);
      s.kiste(tb + .38, .15, .18, tx, B + 2.52, z1 + .02, S.akzent);
      s.kiste(.74, .24, .05, tx, B + 2.80, z1 - .05, 0x1fae6a, 0);
      s.kiste(tb + .3, .03, 1.0, tx, B + .03, z1 - .8, 0x37322e);

      /* ---- Pendellampen, zusaetzlich zu den beiden vorhandenen ---- */
      for (const [a, b] of lampen.slice(2)) {
        s.kiste(.03, .8, .03, a, B + H - .4, b, 0x2a2a2c); s.kiste(.46, .16, .46, a, B + H - .86, b, S.akzent); s.kiste(.34, .07, .34, a, B + H - .97, b, 0xfff0c8, 0);
      }
      /* Wandlampen */
      for (const fz2 of [.30, .60, .86]) for (const [sx, n] of [[x0, 1], [x1, -1]]) {
        const z = z0 + tief * fz2; s.kiste(.10, .30, .12, sx + n * .08, B + 2.35, z, 0x3a3532); s.kiste(.12, .20, .18, sx + n * .15, B + 2.45, z, 0xffe3ae, 0);
      }

      const theke = z0 + 1.75, tBr = Math.min(breit - 2.2, 5.0);
      const seiten = [[x0, 1], [x1, -1]];
      if (S.art === 'cafe') {
        /* Kreidetafel, Siebtraeger, Kuchen, Barhocker, Wimpel */
        s.kiste(3.2, .95, .05, mx, B + 3.28, z0 + .08, 0x22302a); s.kiste(3.36, 1.1, .03, mx, B + 3.28, z0 + .06, 0x8c6a47);
        for (let r = 0; r < 5; r++) for (const k of [-1, 1]) s.kiste(.5 + .5 * hash(nr, r * 2 + k), .035, .01, mx + k * .78 - .15, B + 3.60 - r * .15, z0 + .112, r ? 0xe9e6da : 0xf4c86a, 0);
        s.kiste(.85, .46, .46, mx - tBr / 2 + .75, B + 1.24, theke, 0xc9ced2); s.kiste(.85, .07, .5, mx - tBr / 2 + .75, B + 1.50, theke, 0x8d2f28);
        for (const k of [-.2, .2]) { s.kiste(.06, .1, .14, mx - tBr / 2 + .75 + k, B + 1.18, theke + .27, 0x2b2b2b); s.kiste(.08, .08, .08, mx - tBr / 2 + .75 + k, B + 1.06, theke + .3, 0xffffff); }
        for (let k = 0; k < 4; k++) { const cx = mx - .5 + k * .42; s.kiste(.3, .03, .3, cx, B + 1.04, theke, 0xffffff); s.kiste(.22, .12, .22, cx, B + 1.11, theke, [0x6a3d25, 0xe8b7c2, 0xf0d58a, 0xb84a3a][k]); s.kiste(.2, .03, .2, cx, B + 1.185, theke, 0xfff4e6); }
        for (let k = 0; k < 4; k++) { const cx = mx + (k - 1.5) * 1.1; s.kiste(.36, .07, .36, cx, B + .74, theke + .95, S.akzent); s.kiste(.07, .7, .07, cx, B + .36, theke + .95, 0x5b6166); s.kiste(.34, .03, .34, cx, B + .02, theke + .95, 0x5b6166); }
        for (let k = 0; k < 16; k++) s.kiste(.18, .22, .02, x0 + .6 + k * (breit - 1.2) / 15, B + 3.45 - .22 * Math.sin(k / 15 * Math.PI), z0 + tief * .52, [0xd9553f, 0xf0c04c, 0x3f8f79, 0xf4efe2][k % 4]);
      } else if (S.art === 'buch') {
        /* Regale an beiden Seiten, Buecherstapel, Leiter */
        for (const [sx, n] of seiten) for (const [a, b] of [[.16, .42], [.50, .80]]) {
          const za = z0 + tief * a, zb = z0 + tief * b, L = zb - za, zm = (za + zb) / 2, cx = sx + n * .22;
          s.kiste(.36, 2.5, L, cx - n * .04, B + 1.25, zm, S.holz); sperre(.42, 2.5, L, cx, B + 1.25, zm);
          for (let r = 0; r < 5; r++) {
            const y = B + .12 + r * .48; s.kiste(.40, .04, L - .06, cx + n * .02, y, zm, 0x7f5636);
            for (let z = za + .08, k = 0; z < zb - .10; k++) {
              const w = .05 + .06 * hash(nr * 31 + r * 7 + k, n + a * 9), h = .26 + .14 * hash(k, r + a * 5 + n); if (hash(k + r, a * 17 + n) > .06)
                s.kiste(.05, h, w - .008, cx + n * .20, y + .02 + h / 2, z + w / 2, [0xa23b32, 0x2f5d7c, 0xd6b25c, 0x3f6f4e, 0xe8dfc8, 0x6d4a7a, 0xc9743a, 0x26384a][Math.floor(hash(k * 3 + r, n * 2 + a) * 8)]);
              z += w;
            }
          }
        }
        for (const k of [-1, 1]) for (let r = 0; r < 5; r++) s.kiste(.30 - .02 * r, .055, .22, mx + k * 1.7 + .03 * (r % 2), B + 1.04 + r * .057, theke, [0xa23b32, 0x2f5d7c, 0xd6b25c, 0x3f6f4e, 0xe8dfc8][r]);
        s.kiste(.05, 2.7, .05, x0 + .78, B + 1.35, z0 + tief * .27, 0x9a6b41); s.kiste(.05, 2.7, .05, x0 + .78, B + 1.35, z0 + tief * .27 + .5, 0x9a6b41);
        for (let r = 0; r < 7; r++) s.kiste(.05, .04, .5, x0 + .78, B + .35 + r * .36, z0 + tief * .27 + .25, 0x9a6b41);
      } else if (S.art === 'friseur') {
        /* Spiegel mit Lichtrahmen, Stuehle, Ablage */
        for (const [sx, n] of seiten) for (const a of [.22, .36, .50]) {
          const z = z0 + tief * a, cx = sx + n * .09;
          s.kiste(.05, 1.35, .95, cx, B + 1.78, z, 0xfff3d2, 0); s.kiste(.06, 1.15, .75, cx + n * .01, B + 1.78, z, 0xa9c3cf); s.kiste(.065, 1.15, .16, cx + n * .01, B + 1.78, z - .12, 0xc9dde6);
          s.kiste(.42, .06, .98, sx + n * .25, B + .98, z, 0xf2f4f5);
          for (let k = 0; k < 4; k++) s.kiste(.06, .16, .06, sx + n * .16, B + 1.09, z - .3 + k * .14, [0x3a86b8, 0xb8322f, 0xf4f4f4, 0x57a773][k]);
          const st = sx + n * 1.02; s.kiste(.52, .14, .52, st, B + .56, z, S.akzent); s.kiste(.12, .66, .5, st + n * .28, B + .94, z, S.akzent); s.kiste(.14, .16, .34, st + n * .28, B + 1.36, z, S.akzent);
          for (const k of [-1, 1]) s.kiste(.4, .05, .07, st + n * .04, B + .78, z + k * .30, 0xd4d8da);
          s.kiste(.10, .44, .10, st, B + .28, z, 0xb7bdc1); s.kiste(.5, .05, .5, st, B + .03, z, 0xb7bdc1); sperre(.6, 1.0, .6, st, B + .5, z);
        }
      } else if (S.art === 'blumen') {
        /* Stufen mit Eimern, haengende Pflanzen */
        const bl = [0xe0567f, 0xf2b63d, 0xf6f1ea, 0x9a5cc0, 0xe2493b, 0xf28cb0, 0x6aa0e0];
        for (const [sx, n] of seiten) for (let r = 0; r < 2; r++) {
          const cx = sx + n * (.34 + r * .48), h = r ? .28 : .62; s.kiste(.46, h, tief * .52, cx, B + h / 2, z0 + tief * .37, S.holz);
          for (let k = 0; k < 9; k++) {
            const z = z0 + tief * (.13 + k * .06), c = bl[Math.floor(hash(k + r * 11 + n, nr) * bl.length)]; if (z > z0 + tief * .62) continue;
            s.kiste(.26, .24, .26, cx, B + h + .12, z, [0x8f979c, 0x3f5b66, 0xb9793f][k % 3]);
            for (let j = 0; j < 5; j++) { const u = hash(k * 5 + j, r + n) - .5, v = hash(k * 9 + j, r - n) - .5; s.kiste(.03, .24, .03, cx + u * .2, B + h + .34, z + v * .2, 0x3f7a3f); s.kiste(.13, .11, .13, cx + u * .34, B + h + .47 + .1 * hash(j, k), z + v * .34, c); }
          }
          if (!r) sperre(1.0, .7, tief * .52, sx + n * .5, B + .35, z0 + tief * .37);
        }
        for (let k = 0; k < 6; k++) {
          const a = x0 + breit * (.18 + .64 * ((k % 3) / 2)), z = z0 + tief * (k < 3 ? .4 : .6);
          s.kiste(.02, .5, .02, a, B + H - .3, z, 0x6b5a45); s.kiste(.34, .2, .34, a, B + H - .62, z, 0x9a6b41);
          for (let j = 0; j < 7; j++) s.kiste(.09, .3 + .5 * hash(j, k), .09, a + (hash(j, k + 3) - .5) * .5, B + H - .72, z + (hash(j, k + 5) - .5) * .5, [0x3f7a44, 0x5b9a4f, 0x2f6236][j % 3]);
        }
      } else {
        /* Spielautomaten, Neonroehren */
        for (const [sx, n] of seiten) for (let k = 0; k < 6; k++) {
          const z = z0 + tief * (.12 + k * .085), cx = sx + n * .42, c = [0x38d6d0, 0xff4f9a, 0xffc93c, 0x6cf06a, 0xa46bff, 0xff7a3c][(k + (n > 0 ? 0 : 3)) % 6];
          s.kiste(.72, 1.0, .68, cx, B + .5, z, 0x15132b); s.kiste(.46, .9, .68, cx - n * .13, B + 1.42, z, 0x15132b); s.kiste(.5, .22, .7, cx - n * .08, B + 1.96, z, c, 0);
          s.kiste(.03, .46, .54, cx + n * .11, B + 1.48, z, 0x0a1c34); s.kiste(.035, .34, .42, cx + n * .115, B + 1.48, z, 0x17436c, 0);
          for (let j = 0; j < 7; j++) s.kiste(.036, .045, .06, cx + n * .12, B + 1.36 + .25 * hash(j, k), z - .17 + .34 * hash(k, j + 4), [c, 0xffffff, 0xffe25e][j % 3], 0);
          s.kiste(.26, .05, .62, cx + n * .20, B + 1.05, z, 0x3a3560); for (const j of [-1, 0, 1]) s.kiste(.06, .05, .06, cx + n * .24, B + 1.10, z + j * .15, [0xff4040, 0xffe25e, 0x44d0ff][j + 1], 0);
          s.kiste(.04, 1.7, .03, cx + n * .1, B + .95, z + .35, c, 0);
          sperre(.8, 2.0, .7, cx, B + 1.0, z);
        }
        for (const [k, c] of [[.2, 0x38d6d0], [.4, 0xff4f9a], [.6, 0xffc93c], [.8, 0xa46bff]]) s.kiste(breit - .8, .06, .06, mx, B + H - .25, z0 + tief * k, c, 0);
        s.kiste(3.4, .08, .05, mx, B + 3.5, z0 + .1, 0xff4f9a, 0); s.kiste(3.4, .08, .05, mx, B + 2.95, z0 + .1, 0x38d6d0, 0);
      }

      /* ---- Eingang aussen: Vordach, Rahmen, Leuchtschild ---- */
      const v = t.z1 + .02, yT = B + 2.45;
      for (const k of [-1, 1]) s.kiste(.17, 2.55, .12, tx + k * (tb / 2 + .10), B + 1.27, v + .03, S.akzent);
      s.kiste(tb + .54, .18, .14, tx, yT + .09, v + .03, S.akzent);
      s.kiste(tb + 1.3, .10, 1.15, tx, yT + .98, v + .56, 0x2c3034); s.kiste(tb + 1.2, .05, 1.0, tx, yT + .91, v + .54, 0xffedc4, 0);
      for (const k of [-1, 1]) s.kiste(.05, .05, 1.05, tx + k * (tb / 2 + .6), yT + 1.06, v + .54, S.akzent);
      s.kiste(tb + 1.32, .16, .05, tx, yT + .98, v + 1.15, S.akzent);
      for (const k of [-1, 1]) { s.kiste(.16, .34, .16, tx + k * (tb / 2 + .45), B + 1.95, v + .1, 0x24282b); s.kiste(.11, .22, .18, tx + k * (tb / 2 + .45), B + 1.95, v + .11, 0xffe2a4, 0); }
      s.kiste(tb + 1.2, .62, .10, tx, yT + .56, v + .44, S.akzent);
      for (const k of [-1, 1]) s.kiste(.05, .05, .5, tx + k * (tb / 2 + .4), yT + .72, v + .22, 0x24282b);
      if (S.art === 'friseur') for (let k = 0; k < 9; k++) s.kiste(.2, .1, .2, tx - tb / 2 - .85, B + 1.1 + k * .1, v + .16, [0xf4f4f4, 0xc23a34, 0xf4f4f4, 0x2f5fa8][k % 4], 0);
      gr.add(s.netz(mat, 'Laden innen'));

      const tex = o.canvasTex(512, 112, (g) => {
        g.fillStyle = S.schild[0]; g.fillRect(0, 0, 512, 112); g.strokeStyle = S.schild[1]; g.lineWidth = 4; g.strokeRect(9, 9, 494, 94);
        g.fillStyle = S.schild[1]; g.font = '800 54px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(S.name, 256, 60, 450);
      });
      const schild = new T.Mesh(new T.PlaneGeometry(tb + 1.1, .56), new T.MeshBasicMaterial({ map: tex }));
      schild.position.set(tx, yT + .56, v + .50); gr.add(schild);
      gr.visible = false; o.gruppe.add(gr);
      aus.liste.push({ gr, S, x: R.x, z: R.z, B, drin: { x0, x1, z0, z1 } });

      /* Die Innenwaende des Modells waren fast schwarz (#19191d). */
      const kopie = o.kopien.find((k) => Math.abs(k.position.x - R.x) < .1 && Math.abs(k.position.z - R.z) < .1);
      if (kopie) kopie.traverse((m) => {
        if (!m.isMesh || !m.material || m.material.name !== 'MI_Innenraum') return;
        if (!S.innenMat) { S.innenMat = m.material.clone(); S.innenMat.onBeforeCompile = m.material.onBeforeCompile; S.innenMat.customProgramCacheKey = m.material.customProgramCacheKey;
          S.innenMat.color.setHex(S.wand).multiplyScalar(.36); S.innenMat.emissive.setHex(S.wand).multiplyScalar(.30); S.innenMat.name = 'MI_Innenraum ' + S.art; schaufenster(T, S.innenMat, S.wand, S.akzent, S.art); }
        m.material = S.innenMat;
      });
    });

    aus.takt = function (p) {
      for (const l of aus.liste) { const dx = l.x - p.x, dz = l.z - p.z; l.gr.visible = dx * dx + dz * dz < 75 * 75; }
    };
    return aus;
  };
})();
