/* ======================= Netze =======================
   Alles Sichtbare rund ums Netz, das es vorher nicht gab:
     stern     Netzstern, wo ein Faden an Wand oder Kante haftet
     lose      losgelassener Faden, der noch faellt und ausblendet
     marke     Zielzeichen fuer Kanten und Masten (Taste E)
     fang      Fangnetz: fliegt als Blatt los und legt sich um den Gegner
     wand      gespanntes Netz, das einen besiegten Gegner an der Wand haelt
     fetzen    Netzstuecke, wenn sich ein schwerer Gegner losreisst
   window.CITY_NETZ(THREE, { scene, canvasTex, faden: makeWebStrand, lege: placeStrand }) */
(function () {
  'use strict';
  window.CITY_NETZ = function (T, o) {
    const { scene, lege } = o, aus = {};
    const glatt = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
    const hash = (i) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

    /* ---- Netzmuster: Speichen und durchhaengende Ringe ---- */
    function male(g, n, speichen, ringe, rand, dick) {
      const m = n / 2; g.clearRect(0, 0, n, n); g.lineCap = 'round';
      const w = [], L = []; for (let i = 0; i < speichen; i++) { w.push((i + (hash(i + speichen) - .5) * .55) / speichen * Math.PI * 2); L.push(m * (rand ? .80 + .19 * hash(i * 3 + 1) : 1.45)); }
      for (const [farbe, b] of [['rgba(120,140,165,.55)', dick * 2.3], ['#ffffff', dick]]) {
        g.strokeStyle = farbe;
        for (let i = 0; i < speichen; i++) { g.lineWidth = b * 1.25; g.beginPath(); g.moveTo(m + Math.cos(w[i]) * (rand ? 0 : m * .05 * (1 + i % 3)), m + Math.sin(w[i]) * (rand ? 0 : m * .05 * (1 + i % 3))); g.lineTo(m + Math.cos(w[i]) * L[i], m + Math.sin(w[i]) * L[i]); g.stroke(); }
        for (let r = 1; r <= ringe; r++) {
          g.lineWidth = b * .8; const rad = (r / (ringe + (rand ? .7 : 0))) * m * (rand ? .82 : 1.4) * (.94 + .1 * hash(r));
          for (let i = 0; i < speichen; i++) {
            const a = w[i], z = i + 1 < speichen ? w[i + 1] : w[0] + Math.PI * 2, c = (a + z) / 2;
            g.beginPath(); g.moveTo(m + Math.cos(a) * rad, m + Math.sin(a) * rad);
            g.quadraticCurveTo(m + Math.cos(c) * rad * .80, m + Math.sin(c) * rad * .80, m + Math.cos(z) * rad, m + Math.sin(z) * rad); g.stroke();
          }
        }
      }
    }
    const sternTex = o.canvasTex(256, 256, (g) => male(g, 256, 11, 5, true, 3.2));
    const blattTex = o.canvasTex(512, 512, (g) => male(g, 512, 19, 13, false, 3.0));

    /* ---- Stern ---- */
    const sterne = []; let sNr = 0;
    const sGeo = new T.PlaneGeometry(1, 1);
    for (let i = 0; i < 10; i++) {
      const m = new T.Mesh(sGeo, new T.MeshBasicMaterial({ map: sternTex, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.visible = false; m.renderOrder = 4; m.name = 'Netz · Stern'; scene.add(m); sterne.push({ m, t: 9, gr: 1, halt: 3 });
    }
    const _n = new T.Vector3();
    aus.stern = function (p, n, gr, halt) {
      const s = sterne[sNr = (sNr + 1) % sterne.length];
      _n.copy(n); if (_n.lengthSq() < .01) _n.set(0, 1, 0); _n.normalize();
      s.m.position.copy(p).addScaledVector(_n, .035); s.m.lookAt(s.m.position.x + _n.x, s.m.position.y + _n.y, s.m.position.z + _n.z);
      s.m.rotateZ(hash(sNr + p.x) * 6); s.t = 0; s.gr = gr || 1; s.halt = halt || 3; s.m.visible = true; return s;
    };

    /* ---- Loser Faden ---- */
    const lose = []; let lNr = 0;
    for (let i = 0; i < 3; i++) lose.push({ m: o.faden(), t: 9, von: new T.Vector3(), nach: new T.Vector3(), v: new T.Vector3() });
    aus.lose = function (von, nach, v) {
      if (von.distanceTo(nach) < 2) return;
      const l = lose[lNr = (lNr + 1) % lose.length]; l.von.copy(von); l.nach.copy(nach); l.v.copy(v).multiplyScalar(.45); l.t = 0; l.m.visible = true;
    };

    /* ---- Zielzeichen ---- */
    const mTex = o.canvasTex(128, 128, (g) => {
      g.clearRect(0, 0, 128, 128); g.lineCap = 'round'; g.save(); g.translate(64, 64); g.rotate(Math.PI / 4);
      for (const [f, b] of [['rgba(6,18,32,.85)', 19], ['#ffffff', 10]]) { g.strokeStyle = f; g.lineWidth = b; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-38, -13); g.lineTo(-38, -38); g.lineTo(-13, -38); g.stroke(); } }
      g.restore(); g.fillStyle = 'rgba(6,18,32,.85)'; g.beginPath(); g.arc(64, 64, 27, 0, 7); g.fill();
      if (o.taste) { g.fillStyle = '#7fe9ff'; g.font = '700 40px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.taste, 64, 67); }
      else { g.fillStyle = '#7fe9ff'; g.beginPath(); g.arc(64, 64, 12, 0, 7); g.fill(); }
    });
    const marke = new T.Sprite(new T.SpriteMaterial({ map: mTex, transparent: true, depthTest: false, depthWrite: false, fog: false }));
    marke.visible = false; marke.renderOrder = 27; marke.name = 'Netz · Zielzeichen'; scene.add(marke); let mSicht = 0;
    aus.marke = function (ziel, dt, kamera, zeit) {
      mSicht += ((ziel ? 1 : 0) - mSicht) * Math.min(1, dt * (ziel ? 13 : 9));
      if (ziel) { if (mSicht < .15) marke.position.set(ziel.x, ziel.y, ziel.z); else marke.position.lerp(_n.set(ziel.x, ziel.y, ziel.z), Math.min(1, dt * 20)); }
      marke.visible = mSicht > .04; if (!marke.visible) return;
      marke.scale.setScalar(Math.max(.5, marke.position.distanceTo(kamera.position) * .082) * (1.35 - .35 * mSicht) * (1 + .05 * Math.sin(zeit * 6)));
      marke.material.opacity = mSicht * .92;
    };

    /* ---- Netzblatt: ein Gitter, das sich woelben laesst ---- */
    /* Mehrere kleine Geometrien zu einer: ein Zeichenaufruf statt vieler. */
    function eins(liste) {
      const P = [], U = [], I = []; let n = 0;
      for (const g of liste) { P.push(...g.attributes.position.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + n); n += g.attributes.position.count; g.dispose(); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
    }
    const NX = 14, NY = 14;
    function blatt() {
      const g = new T.PlaneGeometry(1, 1, NX, NY); g.attributes.position.setUsage(T.DynamicDrawUsage);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: blattTex, transparent: true, depthWrite: false, side: T.DoubleSide, color: 0xf4f8fc }));
      m.frustumCulled = false; m.renderOrder = 5; m.visible = false; return m;
    }

    /* Fangnetz: 0 bis .45 Flug als flatterndes Blatt, danach schliesst es
       sich um den Gegner. e.pos wird jedes Bild neu gelesen. */
    const faenge = []; for (let i = 0; i < 5; i++) { const m = blatt(); m.name = 'Netz · Fang'; scene.add(m); faenge.push({ m, t: 9, von: new T.Vector3(), e: null, stark: 1 }); }
    let fNr = 0;
    aus.fang = function (von, e, stark) {
      const f = faenge[fNr = (fNr + 1) % faenge.length]; f.von.copy(von); f.e = e; f.t = 0; f.stark = stark || 1; f.m.visible = true; f.dreh = hash(fNr + von.x) * 2 - 1;
    };
    const _r = new T.Vector3(), _q = new T.Vector3();
    function fangSchritt(f, dt) {
      f.t += dt; const DA = .10, U = .24, ENDE = .9;
      if (f.t > ENDE || !f.e) { f.m.visible = false; f.e = null; return; }
      const e = f.e, k = glatt(f.t / DA), u = glatt((f.t - DA) / U), z = e.pos, h = 1.0;
      _r.set(z.x - f.von.x, 0, z.z - f.von.z); if (_r.lengthSq() < .001) _r.set(0, 0, 1); _r.normalize(); _q.set(_r.z, 0, -_r.x);
      const cx = f.von.x + (z.x - f.von.x) * k, cy = f.von.y + (z.y + h - f.von.y) * k, cz = f.von.z + (z.z - f.von.z) * k;
      const gr = .25 + 1.75 * k * f.stark, p = f.m.geometry.attributes.position; f.m.position.set(cx, cy, cz);
      for (let j = 0, i = 0; j <= NY; j++) for (let a = 0; a <= NX; a++, i++) {
        const s = a / NX - .5, v = .5 - j / NY, rr = Math.hypot(s, v) * 2;
        // flach, die Raender haengen im Flug nach
        const fx = s * gr, fy = v * gr * .95, fz = -.38 * rr * rr * (.4 + k) + .05 * Math.sin(f.t * 60 + a * 1.9 + j * 1.3) * (1 - u);
        // gewickelt: Winkel um den Koerper, oben und unten enger
        const w = s * Math.PI * 2.1 + v * f.dreh * 1.2, eng = .33 - .06 * Math.abs(v) + .02 * Math.sin(a * 2.7 + j * 3.1);
        const wx = Math.sin(w) * eng, wz = -Math.cos(w) * eng, wy = v * 1.05 + .02;
        const x = fx + (wx - fx) * u, y = fy + (wy - fy) * u, d = fz + (wz - fz) * u;
        p.setXYZ(i, _q.x * x + _r.x * d, y, _q.z * x + _r.z * d);
      }
      p.needsUpdate = true; f.m.material.opacity = f.t < .5 ? 1 : 1 - glatt((f.t - .5) / (ENDE - .5));
    }

    /* ---- An der Wand ----
       Das Blatt liegt am Rand auf der Wand und woelbt sich ueber den
       Koerper. Der Kopf bleibt frei. Lokales System der Figur: z zeigt
       von der Wand weg, die Wand liegt bei -abstand. */
    aus.wand = function (abstand, nr) {
      const gr = new T.Group(); gr.name = 'Netz · Wand';
      const m = blatt(); m.visible = true; gr.add(m); const p = m.geometry.attributes.position;
      /* Zweite, feinere Lage auf derselben Woelbung, um eine Handbreit versetzt. */
      const g2 = m.geometry.clone(); g2.setAttribute('position', p); const uv = g2.attributes.uv; for (let i = 0; i < uv.count; i++) { const a = uv.getX(i) - .5, b = uv.getY(i) - .5; uv.setXY(i, .53 + (a * .93 - b * .37) * .58, .60 + (a * .37 + b * .93) * .58); }
      const m2 = new T.Mesh(g2, new T.MeshBasicMaterial({ map: blattTex, transparent: true, depthWrite: false, side: T.DoubleSide, color: 0xc9d6e4, opacity: .85 })); m2.frustumCulled = false; m2.renderOrder = 4; m2.position.z = -.012; gr.add(m2);
      const B = 2.15, H = 2.05, mitte = .84;
      const ziel = [];
      for (let j = 0, i = 0; j <= NY; j++) for (let a = 0; a <= NX; a++, i++) {
        const s = a / NX - .5, v = .5 - j / NY; let x = s * B, y = mitte + v * H;
        const ecke = Math.max(0, Math.hypot(s, v) * 2 - .82); x *= 1 - ecke * .38; y = mitte + (y - mitte) * (1 - ecke * .38);
        // Koerperumriss: Schultern breiter als die Beine, ueber 1,42 m frei
        const breit = .36 + .09 * glatt((y - .75) / .5), kk = Math.exp(-Math.pow(Math.abs(x) / breit, 3.2)) * glatt((1.58 - y) / .22) * glatt((y + .12) / .3);
        const z = -abstand + .03 + (abstand + .20 - .05 * Math.abs(y - 1.1)) * kk + .012 * Math.sin(a * 2.3 + j * 1.7 + nr);
        if (y > 1.38 && Math.abs(x) < .34) y = 1.38 + (y - 1.38) * .10; // um den Hals herum
        ziel.push(x, y, z);
      }
      const faeden = [];
      for (let i = 0; i < 9; i++) {
        const w = (i + .5 * hash(i + nr)) / 9 * Math.PI * 2, l = 1.15 + .75 * hash(i * 3 + nr);
        const a = new T.Vector3(Math.cos(w) * .62, mitte + Math.sin(w) * .66, -abstand + .05), b = new T.Vector3(Math.cos(w) * l * 1.05, mitte + Math.sin(w) * l, -abstand + .02);
        const c = a.clone().lerp(b, .5); c.y -= .05;
        faeden.push(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, c, b), 6, .010, 4, false));
      }
      const sterneW = [];
      for (let i = 0; i < 4; i++) { const g = new T.PlaneGeometry(1, 1), q = .5 + .3 * hash(i * 7 + nr); g.scale(q, q, 1); g.translate((i % 2 ? 1 : -1) * (.85 + .2 * hash(i + nr)), mitte + (i < 2 ? .8 : -.55), -abstand + .025); sterneW.push(g); }
      const fm = new T.MeshBasicMaterial({ color: 0xeef4fa }), qm = new T.MeshBasicMaterial({ map: sternTex, transparent: true, depthWrite: false, side: T.DoubleSide });
      const F = [new T.Mesh(eins(faeden), fm), new T.Mesh(eins(sterneW), qm)]; gr.add(F[0], F[1]);
      /* k 0..1: das Netz schlaegt auf und spannt sich; ruck: Zappeln */
      gr.userData.setze = function (k, ruck, zeit) {
        const u = k < 1 ? 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2) : 1, f = Math.max(.05, u);
        for (let i = 0; i < ziel.length / 3; i++) {
          const x = ziel[i * 3], y = ziel[i * 3 + 1], z = ziel[i * 3 + 2];
          const w = ruck ? ruck * (z + abstand) * .16 * Math.sin(zeit * 21 + y * 7) : 0;
          p.setXYZ(i, x * f + w, mitte + (y - mitte) * f, -abstand + .03 + (z + abstand - .03) * Math.min(1, k * 1.3) + (1 - Math.min(1, k)) * .5);
        }
        p.needsUpdate = true; for (const q of F) q.visible = k > .55;
      };
      gr.userData.weg = function () { m.geometry.dispose(); m.material.dispose(); g2.dispose(); m2.material.dispose(); for (const q of F) q.geometry.dispose(); fm.dispose(); qm.dispose(); };
      gr.userData.setze(0, 0, 0);
      return gr;
    };

    /* ---- Huellen am Koerper ----
       Offene Netzschlaeuche, die am Knochen haengen: Brust, Brust mit
       angelegten Armen, Beine. Oben und unten ausgefranst durch das Muster. */
    const hMat = new T.MeshBasicMaterial({ map: blattTex, transparent: true, depthWrite: false, side: T.DoubleSide, color: 0xe9f1f8 });
    function schlauch(y0, y1, r0, r1, r2, nr) {
      const NU = 22, NV = 7, P = [], U = [], I = [];
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const v = j / NV, w = i / NU * Math.PI * 2, r = (v < .5 ? r0 + (r1 - r0) * glatt(v * 2) : r1 + (r2 - r1) * glatt(v * 2 - 1)) * (1 + .035 * Math.sin(w * 5 + j * 2.1 + nr));
        P.push(Math.sin(w) * r, y0 + (y1 - y0) * v + .02 * Math.sin(w * 3 + nr), Math.cos(w) * r); U.push(1 - Math.abs(2 * (i / NU) - 1), .06 + .88 * v);
      }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
    }
    const HG = { brust: schlauch(-.20, .36, .215, .265, .235, 1), arme: schlauch(-.30, .34, .30, .345, .29, 2), beine: schlauch(-.80, .02, .165, .185, .235, 3) };
    aus.huelle = function (art) { const m = new T.Mesh(HG[art], hMat); m.name = 'Netz · Huelle'; m.visible = false; m.frustumCulled = false; m.renderOrder = 4; return m; };

    /* ---- Fetzen ---- */
    const fetzen = []; for (let i = 0; i < 26; i++) {
      const m = new T.Mesh(sGeo, new T.MeshBasicMaterial({ map: sternTex, transparent: true, depthWrite: false, side: T.DoubleSide })); m.visible = false; m.name = 'Netz · Fetzen'; scene.add(m);
      fetzen.push({ m, t: 9, v: new T.Vector3(), d: new T.Vector3() });
    }
    let zNr = 0;
    aus.fetzen = function (p, n, wucht) {
      for (let i = 0; i < n; i++) {
        const f = fetzen[zNr = (zNr + 1) % fetzen.length], w = hash(zNr * 3.3 + p.x) * 6.283, h = hash(zNr * 5.1 + p.z);
        f.m.position.set(p.x + Math.cos(w) * .3, p.y + .5 + h * .9, p.z + Math.sin(w) * .3); f.v.set(Math.cos(w) * (1.6 + 2.6 * h) * wucht, 1.5 + 3 * hash(zNr), Math.sin(w) * (1.6 + 2.6 * h) * wucht);
        f.d.set(hash(zNr + 1) * 9, hash(zNr + 2) * 9, hash(zNr + 3) * 9); f.m.scale.setScalar(.18 + .30 * hash(zNr + 9)); f.t = 0; f.m.visible = true;
      }
    };

    const _unten = new T.Vector3();
    aus.takt = function (dt) {
      for (const s of sterne) if (s.m.visible) {
        s.t += dt; const auf = Math.min(1, s.t / .09); s.m.scale.setScalar(s.gr * (auf < 1 ? auf * 1.15 : 1.15 - .15 * Math.min(1, (s.t - .09) / .1)));
        const e = (s.t - s.halt) / .8; s.m.material.opacity = e > 0 ? 1 - e : 1; if (e >= 1) s.m.visible = false;
      }
      for (const l of lose) if (l.m.visible) {
        l.t += dt; const k = l.t / .75; if (k >= 1) { l.m.visible = false; continue; }
        l.v.y -= 15 * dt; l.v.multiplyScalar(1 - 1.4 * dt); l.von.addScaledVector(l.v, dt);
        lege(l.m, l.von, l.nach, .02 + .26 * glatt(k * 1.5), 1.15); l.m.material.opacity = 1 - glatt((k - .35) / .65); l.m.visible = true;
      }
      for (const f of faenge) if (f.m.visible) fangSchritt(f, dt);
      for (const f of fetzen) if (f.m.visible) {
        f.t += dt; if (f.t > .9) { f.m.visible = false; continue; }
        f.v.y -= 9 * dt; f.v.multiplyScalar(1 - 2.2 * dt); f.m.position.addScaledVector(f.v, dt);
        f.m.rotation.set(f.d.x * f.t, f.d.y * f.t, f.d.z * f.t); f.m.material.opacity = 1 - glatt((f.t - .35) / .55);
      }
    };
    return aus;
  };
})();

/* Ein gemeinsamer, wiederverwendeter Fächer aus fünf radialen Zugfäden
   und gekrümmten Querbrücken. Ein Drawcall pro sichtbarem Strang. */
window.CITY_GEFLECHT = function(T,gruppe){
  const n=7, seg=48, geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(n*seg*3*2*3),3);
  geo.setAttribute('position',pos);
  const m=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc9f0ff,transparent:true,opacity:.83,depthWrite:false}));
  m.name='Netz · Querfäden';m.frustumCulled=false;m.visible=false;m.renderOrder=4;gruppe.add(m);
  const v=()=>new T.Vector3(), a=v(),b=v(),c=v(),u=v(),seit=v(),hoch=v(),mitte=v();
  const punkte=Array.from({length:2*n},v);
  function stelle(von,bis,lauf){
    const len=u.subVectors(bis,von).length();m.visible=len>.38;if(!m.visible)return;
    u.multiplyScalar(1/len);seit.set(0,0,1);if(Math.abs(u.z)>.94)seit.set(1,0,0);
    seit.cross(u).normalize();hoch.crossVectors(u,seit);
    let k=0;
    for(let i=0;i<=seg;i++){
      const t=i/seg, s=t<.5?2*t*t:1-2*(1-t)*(1-t);
      if(lauf)lauf(mitte,s);else mitte.lerpVectors(von,bis,s);
      const h=s*len, e=(1-s)*len;
      // Dicht gebündelt zwischen den Fingern, einzelne Spinnfäden im Zugstrang.
      // Zum Klebepunkt öffnen sich Speichen mit konkaven Querfäden.
      const fang=Math.min(1,h*4);
      const radius=.007+fang*(.017+.032*Math.exp(-h*2)+
        Math.min(.95,len*.1)*(.73*Math.exp(-e*2.1)+.22*Math.exp(-e*.56)));
      const j=(i%2)*n;
      for(let f=0;f<n;f++){
        const w=f*Math.PI*2/n+(1-Math.exp(-e*1.35))*(.21*Math.sin(10*s+.4)+s*4+.60*Math.sin(h*3.2)*Math.exp(-h*.43));
        b.copy(mitte).addScaledVector(seit,radius*Math.cos(w)).addScaledVector(hoch,radius*Math.sin(w));
        punkte[j+f].copy(b);
        if(i){a.copy(punkte[n-j+f]);pos.setXYZ(k++,a.x,a.y,a.z);pos.setXYZ(k++,b.x,b.y,b.z)}
      }
      if(i && (h>.115&&h<1.8||e<2.8||i%4===0))for(let f=0;f<n;f++){
        a.copy(punkte[j+f]);b.copy(punkte[j+(f+1)%n]);
        c.lerpVectors(a,b,.5).lerp(mitte,.155).addScaledVector(u,-(.09+.045*Math.sin(2*i+f))*radius);
        pos.setXYZ(k++,a.x,a.y,a.z);pos.setXYZ(k++,c.x,c.y,c.z);
        pos.setXYZ(k++,c.x,c.y,c.z);pos.setXYZ(k++,b.x,b.y,b.z);
      }
    }
    geo.setDrawRange(0,k);pos.needsUpdate=true;
  }
  return {m,stelle};
};

