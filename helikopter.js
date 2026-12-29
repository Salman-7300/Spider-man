/* ======================= Hubschrauber =======================
   Drei eigene Maschinen: Polizei, Nachrichten und Rettung. Ein Modell aus
   Blender (assets/heli.glb), drei Lackierungen. Aussen Fugen, Nieten, Kufen,
   Mantelschraube, innen Sitze, Instrumente und zwei Piloten.

   Geflogen wird mit Masse: Eine Maschine beschleunigt, neigt dafuer die Nase,
   legt sich in die Kurve und steigt rechtzeitig vor hohen Haeusern. Vorher
   hing sie wie an einer Schnur auf einem Kreis ueber dem hoechsten Dach.

   Polizei   kreist und leuchtet nachts, fliegt bei einem Ueberfall zum Tatort
   News      dreht eine Runde und filmt, wenn der Held kaempft
   Rettung   steht auf einem Dachlandeplatz, startet zu Einsaetzen, landet wieder

   window.CITY_HELI(THREE, o) -> { lade, takt, deck, platz }   (?heli=alt schaltet ab) */
(function () {
  'use strict';
  if (typeof window === 'undefined' || /[?&]heli=alt/.test(window.location ? window.location.search : '')) return;
  const NAH = 95, ROTOR_Y = 3.46, HECK = [0, 1.12, -9.55], KUFE = -1.63, KEGEL = .36, R = 6.9;
  const TEILE = ['Glas', 'Heckrotor', 'Innenraum', 'Lack', 'LackFern', 'Leucht', 'Nabe', 'Rest', 'RestFern', 'Rotor'];
  const klemm = (v, a, b) => Math.max(a, Math.min(b, v)), weich = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  window.CITY_HELI = function (T, o) {
    let keim = 0x2f6b13; const zf = () => { keim ^= keim << 13; keim ^= keim >>> 17; keim ^= keim << 5; return (keim >>> 0) / 4294967296; }, zw = (a, b) => a + (b - a) * zf();
    const H = { liste: [], da: false, platz: null, bericht: 0 }; let teile = null, uhr = 0;

    /* ---- Hoehenkarte: hoechstes Hindernis je 12-m-Feld, mit Rand fuer den Rotor ---- */
    const F = 12, GX = -420, GZ = -330, NX = 74, NZ = 55; let hoch = null;
    function karte() {
      hoch = new Float32Array(NX * NZ);
      for (const c of o.kollider) {
        if (!(c.h > 6)) continue; const r = 9;
        const x0 = Math.max(0, Math.floor((c.x0 - r - GX) / F)), x1 = Math.min(NX - 1, Math.floor((c.x1 + r - GX) / F)), z0 = Math.max(0, Math.floor((c.z0 - r - GZ) / F)), z1 = Math.min(NZ - 1, Math.floor((c.z1 + r - GZ) / F));
        for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) if (c.h > hoch[j * NX + i]) hoch[j * NX + i] = c.h;
      }
    }
    const feld = (x, z) => { const i = Math.floor((x - GX) / F), j = Math.floor((z - GZ) / F); return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : hoch[j * NX + i]; };
    const ringHoch = (x, z, r) => { let h = 0; for (let i = 0; i < 48; i++) { const w = i / 48 * 6.2832; h = Math.max(h, feld(x + Math.cos(w) * r, z + Math.sin(w) * r)); } return h; };
    /* Eine Runde aussuchen, die nicht ueber die Spitzen der hoechsten Tuerme fuehrt */
    function runde(h, nahX, nahZ) {
      let b = null, w = 1e9; for (let i = 0; i < 26; i++) { const x = nahX + zw(-85, 85), z = nahZ + zw(-75, 75), r = zw(48, 105), q = ringHoch(x, z, r) + Math.max(0, Math.abs(z) + r - 235) * .8 + Math.max(0, x + r - 250) * .8 + Math.max(0, -330 - x + r) * .8; if (q < w) { w = q; b = [x, z, r]; } }
      h.mx = b[0]; h.mz = b[1]; h.radius = b[2]; h.neueRunde = uhr + zw(70, 130);
    }

    /* ---- Bilder: Rotorkreis und Lichtpunkte ---- */
    const bild = (n, mal) => { const c = document.createElement('canvas'); c.width = c.height = n; mal(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
    let kreisBild = null, punktBild = null, punktWeich = null;
    function bilder() {
      kreisBild = bild(512, (g, n) => {
        const d = g.createImageData(n, n), a = d.data; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, r = Math.hypot(u, v); if (r > 1) continue; const w = (Math.atan2(v, u) / 6.28318 + 1) * 5 % 1, s = Math.exp(-Math.pow((w - .5) / .20, 2)), k = (y * n + x) * 4;
          let al = (.13 + .24 * s) * weich(.05, .16, r) * (1 - .40 * r); const rand = weich(.935, .955, r) * (1 - weich(.985, 1, r)); a[k] = 24 + 190 * rand; a[k + 1] = 27 + 140 * rand; a[k + 2] = 32; al = Math.max(al, rand * (.10 + .26 * s)) * (1 - weich(.985, 1, r)); a[k + 3] = 255 * al; } g.putImageData(d, 0, 0); });
      punktWeich = bild(128, (g) => { const v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(.62, 'rgba(255,255,255,.80)'); v.addColorStop(.86, 'rgba(255,255,255,.20)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); });
      punktBild = bild(64, (g) => { const v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(.12, 'rgba(255,255,255,.85)'); v.addColorStop(.35, 'rgba(255,255,255,.22)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); });
    }
    function kreisForm() {
      const g = new T.RingGeometry(.12, 1, 56, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); p.setXYZ(i, x * R, r * r * KEGEL, y * R); } g.computeVertexNormals(); g.computeBoundingSphere(); return g;
    }
    let form = null;

    /* ---- Eine Maschine zusammensetzen ---- */
    const lampen = [[1.80, .92, -7.6, 1, .13, .08], [-1.80, .92, -7.6, .12, 1, .32], [0, 3.24, -10.1, 1, .10, .06], [0, -1.2, -.6, 1, .10, .06], [0, -.12, -10.1, 1, 1, 1], [0, -1.08, 3.95, 1, .93, .78]];
    function baue(h, art) {
      const g = h.mesh; for (const c of g.children.slice()) g.remove(c); g.scale.setScalar(1); g.rotation.order = 'YXZ';
      const t = new T.TextureLoader().load('assets/texturen/heli-' + art + '.webp?v=1'); t.flipY = false; t.encoding = T.sRGBEncoding; t.anisotropy = 8;
      const lack = new T.MeshPhongMaterial({ map: t, color: 0xdcdcdc, shininess: 95, specular: 0x30353a }); lack.userData.spiegel = .55; lack.name = 'Heli Lack ' + art;
      const rest = teile.rest, neu = (n, m, x) => { const q = new T.Mesh(teile.geo[n], m); q.name = 'Heli ' + n; (x || g).add(q); return q; };
      h.nah = new T.Group(); h.fern = new T.Group(); g.add(h.nah, h.fern);
      neu('Lack', lack, h.nah).castShadow = true; neu('Rest', rest, h.nah).castShadow = true; neu('Innenraum', teile.innen, h.nah); neu('Leucht', teile.leucht, h.nah); neu('Glas', teile.glas, h.nah).renderOrder = 3;
      neu('LackFern', lack, h.fern); neu('RestFern', rest, h.fern);
      const ro = new T.Group(); ro.position.y = ROTOR_Y; g.add(ro); h.rotor = ro; h.blattMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, transparent: true, side: T.DoubleSide }); neu('Nabe', rest, ro); h.blatt = neu('Rotor', h.blattMat, ro); h.blatt.renderOrder = 4;
      h.kreisMat = new T.MeshBasicMaterial({ map: kreisBild, transparent: true, depthWrite: false, side: T.DoubleSide, opacity: 0 }); h.kreis = new T.Mesh(form, h.kreisMat); h.kreis.position.y = ROTOR_Y; h.kreis.renderOrder = 5; h.kreis.name = 'Heli Rotorkreis'; g.add(h.kreis);
      const he = new T.Group(); he.position.set(...HECK); he.rotation.z = -Math.PI / 2; const hi = new T.Group(); he.add(hi); h.nah.add(he); neu('Heckrotor', teile.dreh, hi); h.heckRotor = hi;
      const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(lampen.flatMap((l) => l.slice(0, 3)), 3)); pg.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(lampen.length * 3), 3)); pg.boundingSphere = new T.Sphere(new T.Vector3(), 14);
      h.punkte = new T.Points(pg, new T.PointsMaterial({ map: punktBild, size: 1.5, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); h.punkte.renderOrder = 6; h.punkte.name = 'Heli Lichter'; g.add(h.punkte);
      Object.assign(h, { neu: true, art, drehzahl: 1, v: new T.Vector3(), a: new T.Vector3(), nick: 0, roll: 0, gier: g.rotation.y, wGier: 0, vx: 0, vz: 0, t: 0 });
      if (h.strahl) { h.strahl.visible = h.fleck.visible = art !== 'news'; h.fleck.material.map = punktWeich; h.fleck.material.blending = T.AdditiveBlending; h.fleck.material.needsUpdate = true; }
      H.liste.push(h);
    }
    function lade(loader) {
      loader.load('assets/heli.glb?v=1', (gl) => o.optik(() => {
        const geo = {}; gl.scene.updateMatrixWorld(true); gl.scene.traverse((m) => { if (!m.isMesh) return; let n = '', q0 = m; while (q0 && !n) { if (TEILE.indexOf(q0.name) >= 0) n = q0.name; q0 = q0.parent; } if (!n) return; m.updateWorldMatrix(true, false); const g = m.geometry;
          /* gepackte Zahlen in Meter umrechnen, die Matrix faellt damit weg */
          const p = g.attributes.position, q = new Float32Array(p.count * 3), v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); v.toArray(q, i * 3); } g.setAttribute('position', new T.BufferAttribute(q, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); geo[n] = g; });
        if (!geo.Lack || !geo.Rotor) return; bilder(); form = kreisForm();
        teile = { geo, rest: new T.MeshPhongMaterial({ vertexColors: true, shininess: 34, specular: 0x2a2e33, side: T.DoubleSide }), innen: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), leucht: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), dreh: new T.MeshPhongMaterial({ vertexColors: true, shininess: 20, side: T.DoubleSide }),
          glas: new T.MeshPhongMaterial({ color: 0x0d1a21, transparent: true, opacity: .34, shininess: 140, specular: 0x9fb4c0, depthWrite: false }) };
        teile.glas.name = 'Heli Glas'; karte();
        const arten = ['polizei', 'news']; o.helis.forEach((h, i) => { baue(h, arten[i % 2]); h.richt = h.tempo > 0 ? 1 : -1; runde(h, i ? 60 : -70, i ? -20 : 20); const p = h.mesh.position; p.set(h.mx + h.radius, 0, h.mz); p.y = Math.max(46, ringHoch(h.mx, h.mz, h.radius) + 14); });
        H.da = true;
      }), undefined, () => {});
    }
    /* Der Landeplatz kommt, sobald die Stadt fertig steht (Hindernisse aendern sich nicht mehr). */
    let zahl = -1, ruhig = 0;
    function platzWarten() {
      if (Math.abs(o.kollider.length - zahl) > 60) { zahl = o.kollider.length; ruhig = 0; return; } if (++ruhig < 90 || o.wechsel?.()) return; H.fertig = true;
      o.optik(() => { karte(); platzBauen(); if (H.platz) { const h = o.neuer(); o.helis.push(h); baue(h, 'rettung'); h.mesh.position.set(H.platz.x, H.platz.y - KUFE, H.platz.z); h.gier = H.platz.w; h.zustand = 'steht'; h.t = zw(18, 34); h.drehzahl = 0; h.richt = 1; } });
    }

    /* ---- Dachlandeplatz ---- Achteck auf Stuetzen, auf einem Dach, um das
       herum nichts Hoeheres steht. Jeder Spielstand hat eine andere Stadt. */
    function platzBauen() {
      // Erst die günstigsten Dächer testen. Bei Gleichstand gewinnt wie zuvor das letzte.
      let best = null;
      const daecher = [];
      for (const c of o.kollider) {
        const b = c.x1 - c.x0, t = c.z1 - c.z0; if (b < 12.5 || t < 12.5 || b > 60 || t > 60 || c.h < 24 || c.h > 112 || c.base) continue; const x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2; if (x < -290 || x > 168 || Math.abs(z) > 172) continue;
        const w = Math.hypot(x, z) + Math.max(0, c.h - 70) * 2 + Math.max(0, 16 - Math.min(b, t)) * 6; daecher.push({c,x,z,w});
      }
      daecher.reverse().sort((a,b)=>a.w-b.w);
      for(const {c,x,z} of daecher){
        /* Aufbauten darunter duerfen bleiben, ringsum darf nichts den Rotor stoeren */
        let hh = c.h, frei = true; for (const q of o.kollider) if (q.h > hh && q.x1 > x - 9.6 && q.x0 < x + 9.6 && q.z1 > z - 9.6 && q.z0 < z + 9.6) { hh = q.h; if (hh > c.h + 6 || q.base) { frei = false; break; } } if (!frei) continue; const y = Math.max(c.h + 2.4, hh + 1.7);
        for (const q of o.kollider) if (q.h > y && q.x1 > x - 13 && q.x0 < x + 13 && q.z1 > z - 13 && q.z0 < z + 13) { frei = false; break; } if (!frei) continue;
        best = { x, z, dach: c.h, y }; break;
      }
      if (!best) return; const P = H.platz = best; P.w = Math.round(zw(0, 3)) * Math.PI / 2 + Math.PI / 4;
      const g = new T.Group(); g.name = 'Heli Landeplatz'; g.position.set(P.x, P.y, P.z);
      const pos = [], far = [], C = new T.Color(), kasten = (b, h, t, x, y, z, f, w) => { const q = new T.BoxGeometry(b, h, t).toNonIndexed(); if (w) q.rotateY(w); q.translate(x, y, z); C.setHex(f).convertSRGBToLinear(); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); far.push(C.r, C.g, C.b); } };
      /* Unterbau: Traeger, Stuetzen bis aufs Dach, Fangnetz rundum, Treppe */
      const tief = P.dach - P.y; for (const x of [-4.6, 0, 4.6]) kasten(.28, .34, 14.6, x, -.52, 0, 0x59636c); for (const z of [-5, 0, 5]) kasten(14.6, .26, .24, 0, -.80, z, 0x59636c);
      for (const x of [-4.6, 4.6]) for (const z of [-5, 0, 5]) { kasten(.30, -tief - .6, .30, x, (tief - .6) / 2, z, 0x68737d); kasten(.62, .08, .62, x, tief + .04, z, 0x4a525a); }
      for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4 + Math.PI / 8, m = i * Math.PI / 4, x = Math.sin(m) * 8.35, z = Math.cos(m) * 8.35; kasten(6.9, .05, .06, Math.sin(m) * 9.0, .02, Math.cos(m) * 9.0, 0xd8dde1, m); kasten(6.4, .02, 1.25, x, -.14, z, 0x3c454d, m); kasten(.07, .07, 1.5, Math.sin(w) * 8.75, -.06, Math.cos(w) * 8.75, 0x8d979f, w); kasten(6.25, .16, .16, Math.sin(m) * 7.62, -.09, Math.cos(m) * 7.62, 0xe9b91c, m); }
      const k = new T.BufferGeometry(); k.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); k.setAttribute('color', new T.Float32BufferAttribute(far, 3)); k.computeVertexNormals(); const u = new T.Mesh(k, new T.MeshLambertMaterial({ vertexColors: true })); u.castShadow = u.receiveShadow = true; g.add(u);
      const flaeche = bild(1024, (q, n) => {
        const s = n / 16.8, m = n / 2; q.fillStyle = '#4b5258'; q.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { q.fillStyle = `rgba(${zf() < .5 ? '20,24,28' : '190,196,200'},${.03 + .06 * zf()})`; const r = 1 + 5 * zf(); q.beginPath(); q.ellipse(zf() * n, zf() * n, r * 2, r, zf() * 3, 0, 7); q.fill(); }
        q.strokeStyle = 'rgba(20,24,28,.5)'; q.lineWidth = 2; for (let i = 1; i < 6; i++) { q.beginPath(); q.moveTo(i * n / 6, 0); q.lineTo(i * n / 6, n); q.moveTo(0, i * n / 6); q.lineTo(n, i * n / 6); q.stroke(); }
        q.strokeStyle = '#eef1f3'; q.lineWidth = .32 * s; q.beginPath(); for (let i = 0; i < 9; i++) { const w = i * Math.PI / 4 + Math.PI / 8; q.lineTo(m + Math.sin(w) * 7.55 * s, m + Math.cos(w) * 7.55 * s); } q.stroke();
        q.strokeStyle = '#f0c022'; q.lineWidth = .42 * s; q.beginPath(); q.arc(m, m, 4.6 * s, 0, 7); q.stroke(); q.fillStyle = '#eef1f3'; for (const [x, y, b, h] of [[-1.75, -2.3, .8, 4.6], [.95, -2.3, .8, 4.6], [-1, -.4, 2, .8]]) q.fillRect(m + x * s, m + y * s, b * s, h * s);
        q.fillStyle = '#f0c022'; q.font = '800 ' + .95 * s + 'px system-ui,sans-serif'; q.textAlign = 'center'; q.fillText('MEDIC', m, m + 6.55 * s); q.fillText('5.0t', m, m - 5.55 * s); q.globalAlpha = .28; q.strokeStyle = '#15181b'; q.lineWidth = .15 * s; for (const x of [-1.42, 1.42]) { q.beginPath(); q.moveTo(m + x * s, m - 2.6 * s); q.lineTo(m + x * s, m + 2.4 * s); q.stroke(); } });
      flaeche.anisotropy = 8; const form8 = new T.CircleGeometry(8.0, 8, Math.PI / 8); { const p = form8.attributes.position, t = form8.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, p.getX(i) / 16.8 + .5, p.getY(i) / 16.8 + .5); } form8.rotateX(-Math.PI / 2);
      const d = new T.Mesh(form8, new T.MeshLambertMaterial({ map: flaeche })); d.receiveShadow = true; d.position.y = .0; g.add(d); const un = new T.Mesh(form8.clone().rotateX(Math.PI), new T.MeshLambertMaterial({ color: 0x3a4249 })); un.position.y = -.30; g.add(un);
      /* Randlichter */
      const lp = []; for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8 + Math.PI / 8, r = i % 2 ? 7.42 : 7.95; lp.push(Math.sin(w) * r, .10, Math.cos(w) * r); } const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); P.lichter = new T.Points(lg, new T.PointsMaterial({ map: punktBild, color: 0x7dffa0, size: .9, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); g.add(P.lichter);
      o.szene.add(g); P.gruppe = g; const bau = { name: 'Landeplatz' }; for (const [b, t] of [[7.4, 3.1], [3.1, 7.4], [5.4, 5.4]]) o.addCollider({ x0: P.x - b, x1: P.x + b, z0: P.z - t, z1: P.z + t, y0: P.y - .45, h: P.y, bau, keinKlettern: true });
      karte();
    }

    /* ======================= Fliegen ======================= */
    const _w = new T.Vector3(), _q = new T.Vector3(), HALT = {};
    function fliege(h, wx, wz, wy, blick, dt, wendig) {
      const p = h.mesh.position, v = h.v, amax = (wendig || 1) * 3.4; let ax = klemm((wx - v.x) * 1.1, -amax, amax), az = klemm((wz - v.z) * 1.1, -amax, amax); const ay = klemm((wy - v.y) * 1.6, -3, 3);
      h.a.x += (ax - h.a.x) * Math.min(1, dt * 2.2); h.a.z += (az - h.a.z) * Math.min(1, dt * 2.2); v.x += h.a.x * dt; v.z += h.a.z * dt; v.y += ay * dt; p.addScaledVector(v, dt);
      let dg = blick - h.gier; dg -= Math.round(dg / 6.28318) * 6.28318; const wg = klemm(dg * .9, -.62, .62); h.wGier += (wg - h.wGier) * Math.min(1, dt * 1.6); h.gier += h.wGier * dt;
      const s = Math.sin(h.gier), c = Math.cos(h.gier), vor = v.x * s + v.z * c, av = h.a.x * s + h.a.z * c, as = h.a.x * c - h.a.z * s, wind = Math.sin(uhr * .9 + h.mx) * .008 + Math.sin(uhr * 2.3 + h.mz) * .004;
      const n = klemm(vor * .0075 + av * .055, -.24, .30), r = klemm(-as * .085, -.42, .42); h.nick += (n - h.nick) * Math.min(1, dt * 2.4); h.roll += (r - h.roll) * Math.min(1, dt * 2.4); h.mesh.rotation.set(h.nick + wind, h.gier, h.roll + wind * 1.6);
    }
    /* Hoehe, die in den naechsten Sekunden noetig ist */
    function noetig(h, weit, rand) {
      const p = h.mesh.position, v = h.v, t = Math.hypot(v.x, v.z), l = t > .5 ? 1 / t : 0; let m = feld(p.x, p.z); for (let d = F; d <= weit; d += F * .8) m = Math.max(m, feld(p.x + v.x * l * d, p.z + v.z * l * d)); return m + rand;
    }
    /* Fehlt viel Hoehe, wird erst gestiegen und dann geflogen */
    const hinauf = (fehlt) => klemm(1 - (fehlt - 5) / 9, 0, 1);
    /* Freie Kreuzung in der Naehe: dort kann eine Maschine zwischen den Haeusern tief schweben */
    function kreuzung(x, z, ab, bis) {
      let b = null, w = 1e9; for (const kx of o.linien.x) for (const kz of o.linien.z) { const d = Math.hypot(kx - x, kz - z); if (d > bis + 40 || eng(kx, kz) > 22) continue; const q = Math.abs(d - ab) + (d > bis ? 60 : 0); if (q < w) { w = q; b = { x: kx, z: kz }; } } return b;
    }
    /* Was steht im Umkreis des Rotors? genau gerechnet, nicht aus der groben Karte */
    function eng(x, z) { let m = 0; for (const c of o.kollider) if (c.h > m && c.x1 > x - 9.5 && c.x0 < x + 9.5 && c.z1 > z - 9.5 && c.z0 < z + 9.5) m = c.h; return m; }
    function kreise(h, dt, mx, mz, r, tempo, mind) {
      const p = h.mesh.position, dx = p.x - mx, dz = p.z - mz, d = Math.hypot(dx, dz) || 1, k = h.richt; let tx = -dz / d * k, tz = dx / d * k; const zu = klemm((r - d) / 26, -1, 1);
      let wx = tx * (1 - Math.abs(zu) * .75) + dx / d * zu, wz = tz * (1 - Math.abs(zu) * .75) + dz / d * zu; const l = Math.hypot(wx, wz) || 1; let y = noetig(h, 62, 11);
      /* auf der Runde auch weiter vorausschauen, damit frueh genug gestiegen wird */
      if (d > r * .7 && d < r * 1.3) { const w0 = Math.atan2(dz, dx); for (let a = .1; a < 1.5; a += .14) y = Math.max(y, feld(mx + Math.cos(w0 + a * k) * r, mz + Math.sin(w0 + a * k) * r) + 11 - Math.max(0, a - .5) * 9); }
      y = Math.max(y, mind, feld(p.x + wx / l * 14, p.z + wz / l * 14) + 11, feld(p.x + wx / l * 26, p.z + wz / l * 26) + 11); const s = tempo * hinauf(y - p.y); wx *= s / l; wz *= s / l;
      fliege(h, wx, wz, klemm((y + Math.sin(uhr * .37 + h.mz) * 1.6 - p.y) * .5, -4.5, 7), Math.atan2(h.v.x + wx * .4, h.v.z + wz * .4), dt);
    }
    function schwebe(h, dt, x, y, z, blick, tempo) {
      const p = h.mesh.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), s = Math.min(tempo || 16, d * .42), l = d > .01 ? s / d : 0; let wy = y; if (d > 4.5) wy = Math.max(y, noetig(h, Math.min(d, 74), 10), feld(p.x + dx / d * 14, p.z + dz / d * 14) + 10); const lang = d > 4.5 ? hinauf(wy - p.y) : 1;
      fliege(h, dx * l * lang, dz * l * lang, klemm((wy - p.y) * .55, -4, 7), d > 9 ? Math.atan2(dx, dz) : blick, dt, 1); return d;
    }

    /* ---- Polizei ---- */
    function polizei(h, dt) {
      if (h.zielMitte) { if (ueber(h, dt, h.zielMitte, 12, 34)) return; h.mx = h.zielMitte.x; h.mz = h.zielMitte.z; h.radius = 32; h.neueRunde = uhr + 25; }
      else { h.kr = null; if (uhr > (h.neueRunde || 0)) runde(h, o.spieler.pos.x * .6 + zw(-50, 50), o.spieler.pos.z * .5); }
      kreise(h, dt, h.mx, h.mz, h.radius, h.zielMitte ? 13 : 16, 44);
    }
    /* Ueber einer Kreuzung am Ort des Geschehens stehen, Nase zum Geschehen */
    function ueber(h, dt, z, ab, y) {
      if (!h.kr || Math.hypot(h.kr.zx - z.x, h.kr.zz - z.z) > 34) { const q = kreuzung(z.x, z.z, ab, 60); h.kr = q ? { x: q.x, z: q.z, zx: z.x, zz: z.z, y: Math.max(y, eng(q.x, q.z) + 12) } : { zx: z.x, zz: z.z, leer: true }; }
      const k = h.kr; if (k.leer) return false; const p = h.mesh.position;
      schwebe(h, dt, k.x + Math.sin(uhr * .23) * 1.4, k.y + Math.sin(uhr * .31) * 1.2, k.z + Math.cos(uhr * .19) * 1.4, Math.atan2(z.x - p.x, z.z - p.z) + (Math.hypot(z.x - p.x, z.z - p.z) < 8 ? uhr * .1 : .5), 17); return true;
    }
    /* ---- Nachrichten ---- filmt, wenn es sich lohnt */
    function news(h, dt) {
      const p = o.spieler.pos, los = o.kampf(); h.los = los ? Math.min(6, (h.los || 0) + dt) : Math.max(-14, (h.los || 0) - dt * .8);
      if (h.los > 2.5 && !h.filmt) { h.filmt = true; h.kr = null; } if (h.los < -10) h.filmt = false;
      if (h.filmt) { if (uhr > H.bericht && Math.hypot(h.mesh.position.x - p.x, h.mesh.position.z - p.z) < 75) { H.bericht = uhr + 260; o.melde && o.melde(); } h.neueRunde = uhr + 8; if (ueber(h, dt, p, 30, Math.max(30, p.y + 22))) return; h.mx = p.x; h.mz = p.z; kreise(h, dt, p.x, p.z, 40, 11, 30); }
      else { h.kr = null; if (uhr > (h.neueRunde || 0)) runde(h, zw(-120, 90), zw(-60, 60)); kreise(h, dt, h.mx, h.mz, h.radius, 15, 48); }
    }
    /* ---- Rettung ---- steht, startet, schwebt ueber dem Einsatzort, landet */
    function rettung(h, dt) {
      const P = H.platz, m = h.mesh, p = m.position, ruhe = P.y - KUFE; h.t -= dt;
      if (h.zustand === 'steht') {
        h.drehzahl = Math.max(0, h.drehzahl - dt * .10); p.set(P.x, ruhe, P.z); m.rotation.set(0, h.gier, 0); h.v.set(0, 0, 0); h.a.set(0, 0, 0); h.nick = h.roll = h.wGier = 0;
        if (h.t < 0) h.zustand = 'anlassen';
      } else if (h.zustand === 'anlassen') {
        h.drehzahl = Math.min(1, h.drehzahl + dt * .13); p.set(P.x, ruhe, P.z); m.rotation.set(0, h.gier, Math.sin(uhr * 21) * .0022 * h.drehzahl); if (h.drehzahl >= 1) { h.zustand = 'steigt'; h.v.set(0, 0, 0); }
      } else if (h.zustand === 'steigt') {
        fliege(h, 0, 0, Math.min(3.2, .5 + (p.y - ruhe) * .6), h.gier, dt); p.x += (P.x - p.x) * dt * .4; p.z += (P.z - p.z) * dt * .4; if (p.y > ruhe + 14) { const e = einsatz(); h.ex = e.x; h.ez = e.z; h.ey = e.y; h.zustand = 'hin'; }
      } else if (h.zustand === 'hin') { if (schwebe(h, dt, h.ex, h.ey, h.ez, h.gier, 19) < 2.5) { h.zustand = 'schwebt'; h.t = zw(26, 38); } }
      else if (h.zustand === 'schwebt') { schwebe(h, dt, h.ex + Math.sin(uhr * .31) * 1.1, h.ey - 5, h.ez + Math.cos(uhr * .27) * 1.1, h.gier, 6); if (h.t < 0 && !h.traegt) h.zustand = 'heim'; }
      else if (h.zustand === 'heim') { if (schwebe(h, dt, P.x, ruhe + 11, P.z, P.w, 19) < 1.2 && Math.hypot(h.v.x, h.v.z) < 1.2) h.zustand = 'sinkt'; }
      else {
        const u = p.y - ruhe; fliege(h, (P.x - p.x) * .8, (P.z - p.z) * .8, -klemm(u * .5, .35, 2.2), P.w, dt); const b = weich(1.6, 0, u); h.nick *= 1 - b * .1; h.roll *= 1 - b * .1;
        if (u < .02) { p.y = ruhe; h.zustand = 'steht'; h.t = zw(45, 80); h.gier -= Math.round((h.gier - P.w) / 6.28318) * 6.28318; }
      }
    }
    function einsatz() { let b = null, w = 1e9; const X = o.linien.x, Z = o.linien.z; for (let i = 0; i < 14; i++) { const x = X[Math.floor(zf() * X.length)], z = Z[Math.floor(zf() * Z.length)], e = eng(x, z), q = Math.abs(Math.hypot(x - H.platz.x, z - H.platz.z) - 140) + e * 2; if (q < w) { w = q; b = { x, z, y: Math.max(29, e + 14) }; } } return b; }

    /* ======================= Jedes Bild ======================= */
    function takt(dt) {
      if (!H.da || !(dt > 0)) return; if (!H.fertig) platzWarten(); uhr += dt; const nacht = o.nacht(), cam = o.kamera.position; let ton = 0, tonH = null;
      for (const h of H.liste) {
        const m = h.mesh, p = m.position, x0 = p.x, z0 = p.z, g0 = h.gier; (h.art === 'polizei' ? polizei : h.art === 'news' ? news : rettung)(h, dt);
        h.vx = (p.x - x0) / dt; h.vz = (p.z - z0) / dt; const w = (h.gier - g0) / dt;
        if (h.traegt) { const s = o.spieler.pos, a = s.x - x0, b = s.z - z0, dg = w * dt, c = Math.cos(dg), q = Math.sin(dg); h.dx = p.x + a * c + b * q - s.x; h.dz = p.z - a * q + b * c - s.z; h.vx = h.dx / dt; h.vz = h.dz / dt; }   // wer mitfliegt, dreht mit
        const d = Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z), nah = d < NAH + (h.nah.visible ? 6 : 0); h.nah.visible = nah; h.fern.visible = !nah; h.blatt.visible = d < 170;
        /* Rotor: stehende Blaetter gehen in den verwischten Kreis ueber */
        const n = h.drehzahl, k = weich(.30, .85, n); h.rotor.rotation.y = (h.rotor.rotation.y - dt * n * 32) % 6.28318; h.heckRotor.rotation.y = (h.heckRotor.rotation.y + dt * n * 47) % 6.28318; h.blattMat.opacity = 1 - .72 * k; h.blattMat.depthWrite = k < .5; h.blatt.position.y = -.17 * (1 - n); h.kreisMat.opacity = k * (.86 - .22 * nacht); h.kreis.visible = k > .01; h.kreis.rotation.y = (h.kreis.rotation.y - dt * (2.1 + 5 * n)) % 6.28318;
        /* Lichter: Position dauernd, rote Warnlichter und weisser Blitz im Takt */
        const c = h.punkte.geometry.attributes.color, u = (uhr + h.mx) % 1.2, an = n > .02 ? 1 : 0, rot = an * (u < .16 ? 1 : 0), blitz = an * ((u > .6 && u < .65) || (u > .72 && u < .77) ? 1.6 : 0), hell = .30 + .70 * nacht;
        for (let i = 0; i < lampen.length; i++) { const l = lampen[i], s = i < 2 ? an * .8 * hell : i < 4 ? rot * (.6 + .4 * nacht) : i === 4 ? blitz : an * nacht * .9; c.setXYZ(i, l[3] * s, l[4] * s, l[5] * s); } c.needsUpdate = true; h.punkte.material.size = 1.3 + d * .011;
        scheinwerfer(h, dt, nacht); const q = n * Math.pow(klemm(1 - d / 170, 0, 1), 2.1); if (q > ton) { ton = q; tonH = h; }
      }
      if (H.platz && H.platz.lichter) H.platz.lichter.material.opacity = .15 + .85 * nacht;
      klang(ton, tonH, cam);
    }

    /* ---- Suchscheinwerfer ---- */
    const _oben = new T.Vector3(0, 1, 0);
    function scheinwerfer(h, dt, nacht) {
      if (!h.strahl || h.art === 'news') return; const p = h.mesh.position, s = Math.sin(h.gier), c = Math.cos(h.gier), an = nacht > .12 && (h.art === 'polizei' || h.zustand !== 'steht' && h.zustand !== 'anlassen'); h.strahl.visible = h.fleck.visible = an; if (!an) return;
      const lx = p.x + s * 3.9, ly = p.y - 1.1, lz = p.z + c * 3.9; h.sucheWinkel = (h.sucheWinkel || 0) + dt * .5; const m = h.zielMitte || (h.art === 'polizei' ? { x: p.x + s * 16, z: p.z + c * 16 } : { x: p.x + s * 5, z: p.z + c * 5 }), r = h.art === 'polizei' ? 13 : 1.5, zx = m.x + Math.cos(h.sucheWinkel) * r, zz = m.z + Math.sin(h.sucheWinkel * .7) * r; if (h.sucheX === undefined || Math.abs(h.sucheX - p.x) > 90) { h.sucheX = zx; h.sucheZ = zz; }
      h.sucheX += (zx - h.sucheX) * Math.min(1, dt * 1.2); h.sucheZ += (zz - h.sucheZ) * Math.min(1, dt * 1.2); const b = o.boden(h.sucheX, h.sucheZ, h.art === 'rettung' ? p.y : undefined), hh = Math.max(1, ly - b), f = klemm(hh / 42, .2, 1.15); _w.set(h.sucheX - lx, b - ly, h.sucheZ - lz); const len = _w.length();
      h.strahl.position.set((lx + h.sucheX) / 2, (ly + b) / 2, (lz + h.sucheZ) / 2); h.strahl.scale.set(f, len, f); h.strahl.quaternion.setFromUnitVectors(_oben, _w.multiplyScalar(1 / len)); h.strahl.material.opacity = (.06 + .46 * nacht) * (h.art === 'polizei' ? 1 : .6); h.fleck.position.set(h.sucheX, b + .07, h.sucheZ); h.fleck.scale.setScalar(f); h.fleck.material.opacity = (.05 + .30 * nacht) * (h.art === 'polizei' ? 1 : .6);
    }

    /* ---- Rotorklang ---- dumpfes Schlagen, lauter wenn die Maschine zukommt */
    let k = null;
    function klang(staerke, h, cam) {
      const S = o.SFX, c = S && S.kontext && S.kontext();
      /* Echte Aufnahmen: Blattschlag traegt weit, die Turbine hoert man nur nah. */
      if (S && S.dauer) { if (k) { k.v.gain.setTargetAtTime(0, c.currentTime, .1); } if (staerke > .004 && h) { _q.copy(cam).sub(h.mesh.position); const l = _q.length() || 1, d = klemm(1 + (h.vx * _q.x + h.v.y * _q.y + h.vz * _q.z) / l / 300, .93, 1.07), r = (.45 + .55 * h.drehzahl) * d, pan = o.pan ? o.pan(h.mesh.position.x - cam.x, h.mesh.position.z - cam.z) : 0; S.dauer('rotor', 'rotor', Math.min(.62, .80 * staerke), pan, r, 500 + 6500 * staerke); S.dauer('turbine', 'turbine', .42 * staerke * staerke, pan, r, 1200 + 9000 * staerke); } return; }
      if (!c || !S.ausgang || !k && staerke < .01) return;
      if (!k) { const l = c.sampleRate, b = c.createBuffer(1, l * 2, l), d = b.getChannelData(0); let x = 0; for (let i = 0; i < d.length; i++) { x = x * .97 + (zf() * 2 - 1) * .24; const t = i / l * 17 % 1; d[i] = x * (.25 + 1.5 * Math.pow(1 - t, 5)) + (zf() * 2 - 1) * .02; }
        const q = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); q.buffer = b; q.loop = true; f.type = 'lowpass'; f.frequency.value = 500; v.gain.value = 0; q.connect(f); f.connect(v); v.connect(S.ausgang()); q.start(); k = { q, f, v }; }
      let rate = 1; if (h) { rate = .35 + .65 * h.drehzahl; _q.copy(cam).sub(h.mesh.position); const l = _q.length() || 1; rate *= klemm(1 + (h.vx * _q.x + h.v.y * _q.y + h.vz * _q.z) / l / 260, .92, 1.08); }
      const t = c.currentTime; k.v.gain.setTargetAtTime(staerke * .55 * S.pegel(), t, .15); k.f.frequency.setTargetAtTime(240 + 1500 * staerke, t, .2); k.q.playbackRate.setTargetAtTime(rate, t, .15);
    }

    /* ---- Stehen und Mitfliegen ---- in Richtung der Maschine gerechnet */
    H.deck = function (h, x, z, r) {
      const p = h.mesh.position, s = Math.sin(h.gier), c = Math.cos(h.gier), dx = x - p.x, dz = z - p.z, lz = dx * s + dz * c, lx = dx * c - dz * s; if (Math.abs(lx) > 1.25 + r || lz > 3.1 + r || lz < -4.6 - r) return null;
      const top = lz > 1.55 ? 1.40 - .20 * weich(2.4, 3.2, lz) : lz < -2 ? 1.90 - .55 * weich(-2.6, -4.6, lz) : 1.92; let schub = null; if (lz < 1.75 && lz > -2.35 && Math.abs(lx) < .75) { const q = lz > -.3 ? 1 : -1; schub = { x: s * q, z: c * q }; }   // vom Mast weg
      return { top: p.y + top - Math.sin(h.nick) * lz * .9, schub };
    };
    /* Kufe auf der Seite des Helden: daran haengt das Netz */
    H.kufe = (h, von) => { const s = Math.sin(h.gier), c = Math.cos(h.gier), p = h.mesh.position, lx = (von.x - p.x) * c - (von.z - p.z) * s; return new T.Vector3(lx > 0 ? 1.42 : -1.42, -1.60, .3); };
    H.lade = lade; H.takt = takt; H.uhr = () => uhr; return H;
  };
})();
