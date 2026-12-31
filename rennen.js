/* ===================== Zeitrennen =====================
   Ein Startplatz an der Neonkreuzung, je Held eine eigene Art zu rennen:
     SALTO   Netz-Parcours   Ringe zwischen den Haeusern
     KOBALT  Flugstrecke     Ringe weit auseinander, hoch und tief
     ORKAN   Sturmflug       Ringe, die zum Reiten auf dem Wind passen
     SEHNE   Strassenrennen  im Sportwagen durch Lichttore
     BASALT  Sprungbahn      auf jeder Flaeche landen
   Drei Level je Held. Ab Bronze ist das naechste offen. Die Uhr laeuft erst
   ab dem Starttor, und wer langsam ist, verliert nichts.
   window.CITY_RENNEN(THREE, o) -> { takt, kandidat, taste, start, ... } */
(function () {
  'use strict';
  const ARTEN = {
    haupt: { art: 'ring', name: 'Netz-Parcours', tipp: 'Schwing dich durch alle Ringe', weit: 9.4, hoch: 10.6, gross: 1.6 },
    kobalt: { art: 'ring', name: 'Flugstrecke', tipp: 'Flieg durch alle Ringe, Shift ist der Turbo', weit: 6.4, hoch: 6.4 },
    orkan: { art: 'ring', name: 'Sturmflug', tipp: 'Leertaste: Windstoß, halten: reiten. Jeder Ring gibt dir die Windstöße zurück', weit: 7.2, hoch: 8.5 },
    sehne: { art: 'tor', name: 'Straßenrennen', tipp: 'Fahr durch alle Lichttore', weit: 9, hoch: 6 },
    basalt: { art: 'platte', name: 'Sprungbahn', tipp: 'Spring von Fläche zu Fläche: Leertaste halten, loslassen', weit: 6.6, hoch: 2.6 },
  };
  /* Punkte auf dem Strassenraster: [Linie quer, Linie laengs, Hoehe ueber der Strasse].
     Querlinie 4 ist die 7th Avenue (x -125), Laengslinie 6 liegt bei z 25. Halbe Werte liegen mitten im Block. */
  const STRECKEN = {
    /* Nach jeder Ecke kommt der naechste Ring erst im uebernaechsten Haeuserblock: im Schwung braucht man den Platz zum Eindrehen. */
    haupt: [
      [[4, 6, 14], [4, 5, 16], [4, 4, 18], [4, 3, 16], [5.4, 3, 16], [6.4, 3, 18], [7.4, 3, 16], [8.4, 3, 18]],
      [[4, 6, 14], [4, 5, 16], [4, 4, 18], [4, 3, 16], [4, 2, 19], [5.4, 2, 16], [6.4, 2, 19], [7.4, 2, 17], [8, 3.4, 16], [8, 4.4, 19], [8, 5.4, 16], [6.6, 6, 16], [5.6, 6, 19], [4.6, 6, 16]],
      [[4, 6, 14], [4, 5, 16], [4, 4, 19], [2.8, 4, 16], [2, 2.6, 17], [2, 1.6, 19], [3.4, 1, 17], [4.4, 1, 19], [5.4, 1, 17], [6.4, 1, 20], [7, 2.4, 17], [7, 3.4, 19], [7, 4.4, 17], [8.3, 5, 17], [9, 6.4, 17], [9, 7.4, 19], [7.6, 8, 16], [6.6, 8, 19], [5.6, 8, 16], [4.6, 8, 18]] ],
    kobalt: [
      [[4, 6, 14], [4, 4, 22], [4, 2, 40], [6, 2, 60], [8, 2, 40], [8, 4, 18], [8, 6, 14], [6, 6, 26], [4, 6, 16]],
      [[4, 6, 14], [4, 4, 11], [4, 3, 11], [6, 3, 11], [6, 1, 40], [8, 1, 90], [8, 3, 60], [8, 5, 20], [9, 5, 11], [9, 7, 11], [9, 9, 30], [7, 9, 60], [5, 9, 30], [5, 7, 11], [4, 7, 14]],
      [[4, 6, 14], [4, 4, 10], [4, 2, 10], [6, 2, 30], [6, 1, 70], [8, 1, 100], [9, 1, 60], [9, 3, 20], [9, 4, 10], [7, 4, 10], [7, 5, 30], [7, 6.5, 66], [7, 8, 56], [8, 8, 40], [8, 9, 18], [6, 9, 10], [6, 10, 30], [4, 10, 80], [2, 10, 50], [2, 8, 16], [2, 6, 10], [3, 6, 12], [3, 5, 24], [4, 5, 14], [4, 6, 16]] ],
    orkan: [
      [[4, 6, 7], [4, 5, 12], [4, 4, 16], [5, 4, 12], [6, 4, 8], [6, 5, 13], [6, 6, 17], [5, 6, 12], [4, 6, 8]],
      [[4, 6, 7], [4, 5, 12], [4, 4, 17], [4, 3, 13], [4, 2, 9], [5, 2, 7], [6, 2, 12], [6, 3, 17], [7, 3, 12], [7, 4, 8], [7, 5, 13], [6, 5, 18], [6, 6, 14], [5, 6, 10], [4, 6, 7]],
      [[4, 6, 7], [4, 5, 12], [4, 4, 17], [3, 4, 21], [3, 3, 16], [3, 2, 11], [4, 2, 7], [4, 1, 12], [5, 1, 17], [6, 1, 22], [6, 2, 18], [7, 2, 13], [8, 2, 8], [8, 3, 7], [8, 4, 12], [8, 5, 17], [7, 5, 12], [7, 6, 8], [6, 6, 13], [6, 7, 18], [5, 7, 14], [5, 6, 10], [4, 6, 7]] ],
    sehne: [
      [[4, 5.5], [4, 4.5], [4, 3.5], [4.5, 3], [5.5, 3], [6.5, 3], [7, 3.5], [7, 4.5], [7, 5.5], [6.5, 6], [5.5, 6], [4.5, 6], [4, 5.5]],
      [[4, 5.5], [4, 4.5], [4, 3.5], [4, 2.5], [4.5, 2], [5.5, 2], [6, 2.5], [6.5, 3], [7.5, 3], [8, 3.5], [8, 4.5], [8, 5.5], [8, 6.5], [7.5, 7], [6.5, 7], [6, 6.5], [5.5, 6], [4.5, 6], [4, 5.5]],
      [[4, 5.5], [4, 4.5], [4, 3.5], [4, 2.5], [4, 1.5], [4.5, 1], [5.5, 1], [6.5, 1], [7.5, 1], [8, 1.5], [8, 2.5], [8.5, 3], [9, 3.5], [9, 4.5], [9, 5.5], [9, 6.5], [9, 7.5], [8.5, 8], [7.5, 8], [7, 8.5], [6.5, 9], [5.5, 9], [4.5, 9], [3.5, 9], [3, 8.5], [3, 7.5], [3, 6.5], [3, 5.5], [3.5, 5], [4, 5.5]] ],
    /* BASALT springt nach Westen, dort sind die Daecher niedrig genug. ['x', 'z', 'dach'] in Metern. */
    basalt: [
      [[4, 5.6], [4, 5], [3.05, 5], [2, 5], [2, 6], [2, 7], [3, 7], [4, 7], [4, 6.4]],
      [[4, 5.6], [4, 5], [3, 5], [-190, -8, 'dach'], [2, 5.5], [-246, 36, 'dach'], [-242, 60, 'dach'], [-242, 100, 'dach'], [2, 8], [-202, 160, 'dach'], [3, 8.5], [3, 8], [4, 8], [4, 7.5], [-114, 60, 'dach']],
      [[4, 5.6], [4, 5], [3, 5], [-190, -8, 'dach'], [-158, -40, 'dach'], [3, 4], [2, 4], [-242, -92, 'dach'], [-258, -104, 'dach'], [-290, -60, 'dach'], [1, 5], [1, 6], [-246, 36, 'dach'], [-242, 60, 'dach'], [-242, 100, 'dach'], [2, 8], [-242, 156, 'dach'], [-202, 160, 'dach'], [3, 8.5], [3, 8], [4, 8], [4, 7.5], [-114, 60, 'dach']] ],
  };
  /* Zeiten in Sekunden: Gold, Silber, Bronze. Mit dem Selbstlaeufer ausgemessen (test-rennen.cjs prueft die Reihenfolge). */
  const ZEITEN = {
    haupt: [[18, 26, 44], [38, 52, 80], [62, 84, 126]],
    kobalt: [[23, 29, 42], [39, 50, 72], [59, 75, 108]],
    orkan: [[17, 23, 35], [30, 41, 62], [50, 67, 100]],
    sehne: [[38, 48, 70], [56, 70, 100], [86, 106, 150]],
    basalt: [[23, 32, 48], [44, 62, 92], [66, 92, 138]],
  };
  const MEDAILLE = ['Gold', 'Silber', 'Bronze'], FARBE = ['#ffd24a', '#dfe7ee', '#e0935a'];
  const uhr = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1).replace('.', ','); };
  const medaille = (held, level, t) => { const z = ZEITEN[held][level - 1]; for (let i = 0; i < 3; i++) if (t <= z[i]) return 3 - i; return 0; };      // 3 Gold, 2 Silber, 1 Bronze

  window.CITY_RENNEN = function (T, o) {
    const P = o.player, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), H = Math.hypot, klemm = (v, a, b) => v < a ? a : v > b ? b : v;
    const R = { an: null, offen: false, ruft: 0, nochmal: 0, letztes: null, ort: null, zaehler: { start: 0, ziel: 0, aus: 0 } };
    const kennung = (held, level) => held + level, stand = (held, level) => o.stand()[kennung(held, level)] || null;
    const frei = (held, level) => level <= 1 || !!(stand(held, level - 1) && stand(held, level - 1).m > 0);
    R.frei = frei; R.stand = stand;

    /* ---- Punkte in der Welt ---- */
    const linie = (a, i) => { const L = o.linien(a), n = klemm(Math.floor(i), 0, L.length - 2); return L[n] + (L[n + 1] - L[n]) * (i - n); };
    const fertig = {};
    function punkte(held, level) {
      const k = kennung(held, level); if (fertig[k]) return fertig[k];
      const art = ARTEN[held].art, aus = STRECKEN[held][level - 1].map((q) => {
        const dach = q[2] === 'dach', x = dach && art === 'platte' ? q[0] : linie('x', q[0]), z = dach && art === 'platte' ? q[1] : linie('z', q[1]);
        if (dach) { const h = o.dach(x, z); if (art === 'platte') return V(x, h + .05, z); return V(x, h + 9, z); }
        const y = o.boden(x, z, 2); return V(x, art === 'ring' ? y + q[2] : y + .05, z);
      });
      return fertig[k] = aus;
    }
    R.punkte = punkte;
    /* Fahrtrichtung am Punkt i: Mittel aus Kommen und Gehen */
    function richtung(p, i, aus) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; aus.set(b.x - a.x, 0, b.z - a.z); const l = aus.length() || 1; return aus.multiplyScalar(1 / l); }

    /* ---- Zeichen in der Welt ---- */
    const g = new T.Group(); g.name = 'Zeitrennen'; let bau = null; const dreh = V(), hell = new T.Color();
    const leucht = (deck) => new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: deck, side: T.DoubleSide, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending });
    const fest = () => new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, toneMapped: false });
    function karo(b, h, teile) { const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d'), k = h / teile; for (let i = 0; i * k < b; i++) for (let j = 0; j < teile; j++) { x.fillStyle = (i + j) % 2 ? '#0d1016' : '#f4f6f8'; x.fillRect(i * k, j * k, k + 1, k + 1); } const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
    function pfeilbild(art) {      // -1 links, 0 geradeaus, 1 rechts, 2 Ziel
      const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.fillStyle = 'rgba(8,12,20,.92)'; x.fillRect(0, 0, 512, 96);
      if (art === 2) { const k = 24; for (let i = 0; i * k < 512; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillStyle = '#f4f6f8'; x.fillRect(i * k, j * k, k, k); } x.fillStyle = '#0b0f18'; x.fillRect(166, 0, 180, 96); x.fillStyle = '#fff'; x.font = '900 74px Arial'; x.textAlign = 'center'; x.fillText('ZIEL', 256, 74); }
      else { x.strokeStyle = '#fff'; x.lineWidth = 17; x.lineJoin = 'miter'; for (let i = -2; i <= 2; i++) { const m = 256 + i * 78; x.globalAlpha = art ? .45 + .55 * (art * i + 2) / 4 : 1; x.beginPath(); if (art) { x.moveTo(m - 20 * art, 18); x.lineTo(m + 14 * art, 48); x.lineTo(m - 20 * art, 78); } else { x.moveTo(m - 28, 66); x.lineTo(m, 32); x.lineTo(m + 28, 66); } x.stroke(); } }
      return new T.CanvasTexture(c);
    }
    function baue() {
      if (bau) return bau; bau = { ringe: [], tore: [], platten: [], spur: [], welle: null };
      const ringG = new T.TorusGeometry(5.4, .13, 12, 80), hofG = new T.TorusGeometry(5.4, .34, 10, 64), innenG = new T.RingGeometry(4.55, 5.2, 64, 1), kern = new T.TorusGeometry(4.35, .035, 6, 64);
      for (let i = 0; i < 3; i++) { const q = new T.Group(), m = [fest(), leucht(.22), leucht(.12), leucht(.6)]; [ringG, hofG, innenG, kern].forEach((ge, j) => q.add(new T.Mesh(ge, m[j]))); q.visible = false; q.userData = { m, deck: [1, .22, .12, .6] }; g.add(q); bau.ringe.push(q); }
      const saeule = new T.BoxGeometry(.34, 6.2, .34), kante = new T.BoxGeometry(.26, 6.2, .46), schild = new T.PlaneGeometry(11.5, 2.15), boden = new T.PlaneGeometry(14.8, .7), balken = new T.BoxGeometry(15.4, .30, .30), dunkel = new T.MeshPhongMaterial({ color: 0x171b24, shininess: 60 });
      bau.bilder = [pfeilbild(-1), pfeilbild(0), pfeilbild(1), pfeilbild(2)];
      for (let i = 0; i < 3; i++) {
        const q = new T.Group(), licht = fest(), hof = leucht(.16), tafel = new T.MeshBasicMaterial({ map: bau.bilder[1], transparent: true, toneMapped: false, side: T.FrontSide });
        for (const s of [-1, 1]) { const a = new T.Mesh(saeule, dunkel); a.position.set(s * 7.6, 3.1, 0); q.add(a); const b = new T.Mesh(kante, licht); b.position.set(s * 7.36, 3.1, 0); q.add(b); const h = new T.Mesh(new T.PlaneGeometry(1.6, 6.6), hof); h.position.set(s * 7.4, 3.1, -.02); q.add(h); }
        const strich = new T.Mesh(boden, leucht(.55)); strich.rotation.x = -Math.PI / 2; strich.position.y = .05; q.add(strich); const b = new T.Mesh(balken, dunkel); b.position.y = 6.2; q.add(b); const t = new T.Mesh(schild, tafel); t.position.set(0, 7.35, 0); q.add(t); const t2 = new T.Mesh(schild, dunkel); t2.position.set(0, 7.35, -.04); t2.rotation.y = Math.PI; q.add(t2);
        q.visible = false; q.userData = { m: [licht, hof, strich.material], deck: [1, .20, .55], tafel }; g.add(q); bau.tore.push(q);
      }
      const scheibe = new T.CircleGeometry(6, 64), rand = new T.RingGeometry(5.6, 6.05, 64), mitte = new T.RingGeometry(2.1, 2.35, 48), strahl = new T.CylinderGeometry(6, 6, 6, 48, 1, true);
      const verlauf = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), k = x.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, 'rgba(0,0,0,1)'); k.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = k; x.fillRect(0, 0, 4, 128); return new T.CanvasTexture(c); })();
      for (let i = 0; i < 3; i++) {
        const q = new T.Group(), m = [leucht(.16), leucht(1), leucht(.8), leucht(.17)]; m[3].map = verlauf;
        for (const [ge, j] of [[scheibe, 0], [rand, 1], [mitte, 2]]) { const a = new T.Mesh(ge, m[j]); a.rotation.x = -Math.PI / 2; a.position.y = .06 + j * .015; a.renderOrder = 3; q.add(a); } const s = new T.Mesh(strahl, m[3]); s.position.y = 3; q.add(s);
        q.visible = false; q.userData = { m, deck: [.16, 1, .8, .17] }; g.add(q); bau.platten.push(q);
      }
      /* Spur aus kleinen Pfeilen bis zum naechsten Punkt */
      const pf = new T.Shape(); pf.moveTo(-.55, -.3); pf.lineTo(0, .35); pf.lineTo(.55, -.3); pf.lineTo(.55, .02); pf.lineTo(0, .67); pf.lineTo(-.55, .02); pf.closePath(); const pg = new T.ShapeGeometry(pf); pg.rotateX(-Math.PI / 2); pg.rotateY(Math.PI); bau.spurM = leucht(.7);
      for (let i = 0; i < 7; i++) { const a = new T.Mesh(pg, bau.spurM); a.visible = false; g.add(a); bau.spur.push(a); }
      const w = new T.Mesh(new T.RingGeometry(.92, 1, 64), leucht(0)); w.visible = false; g.add(w); bau.welle = w; bau.welleT = 1; o.szene.add(g); return bau;
    }
    const liste = () => ({ ring: bau.ringe, tor: bau.tore, platte: bau.platten })[ARTEN[R.an.held].art];
    function aus() { if (!bau) return; for (const l of [bau.ringe, bau.tore, bau.platten, bau.spur]) for (const q of l) q.visible = false; bau.welle.visible = false; }
    /* Die naechsten drei Punkte: der erste leuchtet, die anderen sind blass. */
    function stelleZeichen() {
      const A = R.an, art = ARTEN[A.held].art, L = liste(); hell.setHex(A.farbe);
      for (let k = 0; k < 3; k++) {
        const q = L[k], i = A.i + k; q.visible = i < A.p.length; if (!q.visible) continue; q.position.copy(A.p[i]); richtung(A.p, i, dreh); const ende = i === A.p.length - 1 || i === 0; q.userData.nr = i;
        q.rotation.y = art === 'platte' ? 0 : Math.atan2(dreh.x, dreh.z) + (art === 'tor' ? Math.PI : 0); const st = [1, .42, .16][k];
        q.userData.m.forEach((m, j) => { m.color.copy(ende ? new T.Color(0xffffff) : hell); m.opacity = q.userData.deck[j] * st; }); q.scale.setScalar(art === 'ring' ? ARTEN[A.held].gross || 1 : 1);
        if (art === 'tor') { const a = A.p[i], b = A.p[i + 1]; let n = 3; if (b) { const w = V(b.x - a.x, 0, b.z - a.z), kr = gierVon(A, i), s = Math.sin(kr) * w.z - Math.cos(kr) * w.x; n = Math.abs(s) < 6 ? 1 : s > 0 ? 2 : 0; } q.userData.tafel.map = bau.bilder[n]; q.userData.tafel.opacity = k ? .55 : 1; q.userData.tafel.color.copy(n === 3 ? new T.Color(0xffffff) : hell); q.rotation.y = gierVon(A, i) + Math.PI; }
      }
      const z = A.p[A.i], von = A.i ? A.p[A.i - 1] : A.start; for (let i = 0; i < bau.spur.length; i++) { const a = bau.spur[i], u = (i + 1) / (bau.spur.length + 1); a.visible = art !== 'tor'; a.position.lerpVectors(von, z, u); if (art === 'platte') a.position.y = Math.max(von.y, z.y) * 1 + 1.2 + 9 * Math.sin(Math.PI * u); a.rotation.y = Math.atan2(z.x - von.x, z.z - von.z); a.scale.setScalar(.75); }
      bau.spurM.color.copy(hell);
    }
    /* Ein Tor steht mitten im Block: die Strasse gibt die Richtung vor. */
    function gierVon(A, i) { const q = STRECKEN[A.held][A.level - 1][i], quer = Math.abs(q[0] % 1) > .2, a = A.p[i], v = i ? A.p[i - 1] : A.p[1], s = i ? 1 : -1; return quer ? (s * (a.x - v.x) >= 0 ? Math.PI / 2 : -Math.PI / 2) : (s * (a.z - v.z) >= 0 ? 0 : Math.PI); }

    /* ---- Der Startplatz in der Stadt ---- */
    let stand3 = null;
    function platz() {
if (R.ort) return R.ort; const x = linie('x', 4) - 9.4, z = linie('z', 5.72), q = o.gehweg(x, z) || { x, z }; return R.ort = V(q.x, o.boden(q.x, q.z, 2), q.z);
    }
    R.platz = platz;
    function standBauen() {
      const q = new T.Group(), p = platz(); q.position.copy(p); q.name = 'Zeitrennen · Startplatz';
      const stange = new T.Mesh(new T.CylinderGeometry(.035, .045, 3.5, 14), new T.MeshPhongMaterial({ color: 0xc9d2da, shininess: 90 })); stange.position.y = 1.75; stange.castShadow = true; q.add(stange); const knauf = new T.Mesh(new T.SphereGeometry(.07, 16, 12), new T.MeshPhongMaterial({ color: 0xffd24a, shininess: 100 })); knauf.position.y = 3.53; q.add(knauf);
      const fuss = new T.Mesh(new T.CylinderGeometry(.26, .32, .12, 28), new T.MeshPhongMaterial({ color: 0x1b2029, shininess: 50 })); fuss.position.y = .06; fuss.castShadow = true; q.add(fuss);
      const fg = new T.PlaneGeometry(1.5, .95, 18, 6); fg.translate(.79, 0, 0); const flagge = new T.Mesh(fg, new T.MeshPhongMaterial({ map: karo(256, 160, 5), side: T.DoubleSide, shininess: 10 })); flagge.position.y = 2.98; flagge.castShadow = true; q.add(flagge);
      const ringM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false, toneMapped: false }), ring = new T.Mesh(new T.RingGeometry(1.5, 1.72, 56), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; q.add(ring);
      const c = document.createElement('canvas'); c.width = 512; c.height = 160; const schild = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false })); schild.renderOrder = 14; q.add(schild);
      const saeuleM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false }), licht = new T.Mesh(new T.CylinderGeometry(.5, .5, 60, 14, 1, true), saeuleM); licht.position.y = 30; q.add(licht);
      stand3 = { q, flagge, ring, ringM, schild, c, saeuleM, grund: fg.attributes.position.array.slice(), held: null, t: 0 }; o.szene.add(q); return stand3;
    }
    function standTakt(dt) {
      const p = platz(), d = H(P.pos.x - p.x, P.pos.z - p.z); if (!stand3) { if (d > 420) return; o.optik(standBauen); }
      const s = stand3; s.q.visible = !R.an && d < 700 && !o.versteckt(); if (!s.q.visible) return; s.t += dt; const h = o.held();
      if (s.held !== h.id) { s.held = h.id; const f = '#' + h.farbe.toString(16).padStart(6, '0'), x = s.c.getContext('2d'); x.clearRect(0, 0, 512, 160); x.fillStyle = 'rgba(8,14,26,.80)'; x.beginPath(); x.roundRect ? x.roundRect(6, 6, 500, 148, 30) : x.rect(6, 6, 500, 148); x.fill(); x.lineWidth = 6; x.strokeStyle = f; x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 54px Arial'; x.fillText('Zeitrennen', 256, 68); x.font = '600 38px Arial'; x.fillStyle = '#cfe0f2'; x.fillText(h.name + ' · ' + ARTEN[h.id].name, 256, 122); s.schild.material.map.needsUpdate = true; s.ringM.color.setHex(h.farbe); s.saeuleM.color.setHex(h.farbe); }
      const w = klemm(d / 9, 1, 8); s.schild.scale.set(2.5 * w, .78 * w, 1); s.schild.position.y = 3.9 + .55 * w; s.saeuleM.opacity = klemm((d - 14) / 50, 0, 1) * (R.ruft > 0 ? .42 : .16); s.ring.scale.setScalar(1 + .05 * Math.sin(s.t * 3));
      s.schild.material.depthTest = !(R.ruft > 0 && d > 40);      // gerufen von weitem: durch Haeuser sichtbar, sonst wie jedes Schild davor oder dahinter
      if (d < 60) { const a = s.flagge.geometry.attributes.position, b = s.grund; for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.array[i * 3 + 2] = Math.sin(x * 4.6 - s.t * 7) * .09 * x + Math.sin(x * 9 - s.t * 11) * .02 * x; } a.needsUpdate = true; }
    }

    /* ---- Tafel: Level waehlen ---- */
    let tafel = null, hud = null, karte = null, karteT = 0;
    const el = (id, wo) => { const d = document.createElement('div'); d.id = id; (wo || o.hud()).appendChild(d); return d; };
    const punkt = (m, gross) => m > 0 ? '<i class="med m' + m + (gross ? ' gross' : '') + '"></i>' : '<i class="med leer' + (gross ? ' gross' : '') + '"></i>';
    function zeigeTafel() {
      if (!tafel) { tafel = el('rennTafel'); tafel.addEventListener('pointerdown', (e) => { const z = e.target.closest('[data-l]'); if (!z) return; e.preventDefault(); e.stopPropagation(); const l = +z.dataset.l; if (l) waehle(l); else zu(); }); }
      if (!R.offen || R.tafelHeld !== o.held().id) { R.wahl = 1; for (let l = 1; l <= 3; l++) if (frei(o.held().id, l)) { R.wahl = l; if (!stand(o.held().id, l) || !stand(o.held().id, l).m) break; } }
      const h = o.held(), a = ARTEN[h.id]; let t = '<div class="kopf"><b>' + a.name + '</b><span>' + h.name + '</span></div>';
      for (let l = 1; l <= 3; l++) {
        const s = stand(h.id, l), z = ZEITEN[h.id][l - 1], ok = frei(h.id, l);
        t += '<div class="zeile' + (ok ? '' : ' zu') + (l === R.wahl ? ' an' : '') + '" data-l="' + l + '"><kbd>' + l + '</kbd>' + punkt(s ? s.m : 0, true) + '<div class="wort"><b>Level ' + l + '</b><span>' + (ok ? (s && s.t ? 'Bestzeit ' + uhr(s.t) : 'Noch keine Zeit') : 'Öffnet mit Bronze in Level ' + (l - 1)) + '</span></div><div class="ziele">' + z.map((q, i) => '<span>' + punkt(3 - i) + uhr(q) + '</span>').join('') + '</div></div>';
      }
      tafel.innerHTML = t + '<div class="tipp">' + a.tipp + '</div><div class="los" data-l="' + R.wahl + '"><kbd>' + (o.touch() ? '▶' : 'C') + '</kbd> Level ' + R.wahl + ' starten</div>' + (o.touch() ? '<div class="fuss" data-l="0">Schließen</div>' : '<div class="fuss"><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> anderes Level · <kbd>X</kbd> zurück</div>'); tafel.style.setProperty('--f', '#' + h.farbe.toString(16).padStart(6, '0')); tafel.style.display = 'block'; R.offen = true; R.tafelHeld = h.id; o.klang('auf');
    }
    function zu() { R.offen = false; if (tafel) tafel.style.display = 'none'; }
    function waehle(l) { const h = o.held(); if (!frei(h.id, l)) { o.melde('Level ' + l + ' öffnet mit Bronze in Level ' + (l - 1)); o.klang('nein'); return; } zu(); start(h.id, l); }
    R.taste = (code) => {
      if (!R.offen) {
        if (R.an && code === 'KeyJ') { ende('aus'); return true; }
        /* Im Rennwagen hiesse C sonst aussteigen: solange die Karte steht, geht es damit gleich weiter. */
        if (!R.an && code === 'KeyC' && karteT > 0 && o.faehrt()) { const k = R.kandidat(); if (k) { k.tun(); return true; } } return false;
      }
      const n = /^(?:Digit|Numpad)([123])$/.exec(code); if (n) { waehle(+n[1]); return true; }
      /* Noch einmal C, Enter oder ein Klick startet das markierte Level. */
      if (code === 'KeyC' || code === 'Enter' || code === 'NumpadEnter' || code === 'Klick') { waehle(R.wahl); return true; }
      if (code === 'ArrowUp' || code === 'ArrowDown') { const h = o.held().id, w = R.wahl + (code === 'ArrowUp' ? -1 : 1); if (w >= 1 && w <= 3 && frei(h, w)) { R.wahl = w; zeigeTafel(); } return true; }
      if (code === 'KeyX' || code === 'Backspace') { zu(); return true; } return false;
    };

    /* ---- Start ---- */
    function start(held, level) {
      if (R.an || o.nein()) return false; const h = o.held(); if (h.id !== held) return false; const a = ARTEN[held], p = punkte(held, level); if (!p || p.length < 3) return false;
      o.optik(baue); const A = { held, level, farbe: h.farbe, p, i: 0, t: 0, laeuft: false, warte: 0, splits: [], alt: stand(held, level), start: null, gier: 0 };
      const d = V(p[1].x - p[0].x, 0, p[1].z - p[0].z).normalize(), weg = a.art === 'tor' ? 16 : a.art === 'platte' ? 0 : 20; A.gier = Math.atan2(d.x, d.z); let s = V(p[0].x - d.x * weg, 0, p[0].z - d.z * weg);
      if (a.art === 'platte') { s = platz().clone(); A.gier = Math.atan2(p[0].x - s.x, p[0].z - s.z); }
      s.y = o.boden(s.x, s.z, 2); A.start = s.clone(); R.an = A; R.ruft = 0; R.nochmal = 0; R.zaehler.start++;
      if (a.art === 'tor') { if (!o.wagen(s, A.gier)) { R.an = null; return false; } } else o.stelle(s, A.gier);
      stelleZeichen(); o.begonnen(A); zeigeHud(true); if (karte) karte.style.display = 'none'; karteT = 0; o.melde('Level ' + level + ' · Die Uhr läuft ab dem Starttor'); o.klang('los'); return true;
    }
    R.start = start;

    /* ---- Anzeige waehrend des Rennens ---- */
    function zeigeHud(an) { if (!hud) { if (!an) return; hud = el('rennHud'); hud.innerHTML = '<div class="uhr"></div><div class="med-z"></div><div class="tor"></div><div class="ab"></div>'; } hud.style.display = an ? 'flex' : 'none'; if (an) hud.style.setProperty('--f', '#' + R.an.farbe.toString(16).padStart(6, '0')); }
    let hudCd = 0;
    function hudTakt(dt) {
      const A = R.an; if ((hudCd -= dt) > 0) return; hudCd = .05; const z = ZEITEN[A.held][A.level - 1], k = hud.children; k[0].textContent = uhr(A.t); let i = 0; while (i < 3 && A.t > z[i]) i++;
      const w = i < 3 ? punkt(3 - i) + (A.laeuft ? 'noch ' + (z[i] - A.t).toFixed(1).replace('.', ',') + ' s' : 'bis ' + uhr(z[i])) : 'ohne Medaille'; if (k[1].innerHTML !== w) k[1].innerHTML = w; const w2 = 'Level ' + A.level + ' · ' + (A.laeuft ? A.i + '/' + (A.p.length - 1) : 'Start') + ' · J bricht ab'; if (k[2].textContent !== w2) k[2].textContent = w2;
      if (A.abT > 0) { A.abT -= .05; if (A.abT <= 0) k[3].textContent = ''; }
    }
    function durch() {
      const A = R.an, i = A.i, q = A.p[i]; if (!i) { A.laeuft = true; A.t = 0; } A.splits[i] = A.t; const letzter = i === A.p.length - 1;
      const w = bau.welle; w.visible = true; bau.welleT = 0; w.position.copy(q); w.material.color.setHex(letzter || !i ? 0xffffff : A.farbe); if (ARTEN[A.held].art === 'platte') { w.rotation.set(-Math.PI / 2, 0, 0); w.position.y += .3; } else { richtung(A.p, i, dreh); w.rotation.set(0, Math.atan2(dreh.x, dreh.z), 0); if (ARTEN[A.held].art === 'tor') w.position.y += 3; }
      o.funken(q, A.farbe); o.klang('punkt', i / (A.p.length - 1)); o.lade(A.held); A.letzt = q;
      if (i && A.alt && A.alt.s && A.alt.s[i] !== undefined && !letzter) { const d = A.t - A.alt.s[i]; hud.children[3].textContent = (d <= 0 ? '−' : '+') + Math.abs(d).toFixed(1).replace('.', ',') + ' s'; hud.children[3].className = 'ab ' + (d <= 0 ? 'gut' : 'schlecht'); A.abT = 1.6; }
      A.i++; if (letzter) return ende('ziel'); stelleZeichen();
    }
    /* ---- Ende ---- */
    function ende(grund) {
      const A = R.an; if (!A) return; R.an = null; aus(); zeigeHud(false); R.letztes = { held: A.held, level: A.level, grund, t: A.t }; R.nochmal = grund === 'held' ? 0 : 25;
      if (grund !== 'ziel') { R.zaehler.aus++; o.fertig(false, A); o.melde(grund === 'zeit' ? '🏁 Zeit vorbei – C: noch einmal' : grund === 'weit' ? '🏁 Zu weit weg – C: noch einmal' : grund === 'held' ? '🏁 Rennen beendet' : '🏁 Rennen abgebrochen – C: noch einmal'); return; }
      R.zaehler.ziel++; const m = medaille(A.held, A.level, A.t), alt = A.alt, neu = !alt || !alt.t || A.t < alt.t, mAlt = alt ? alt.m : 0, auf = m > 0 && !mAlt && A.level < 3;
      o.stand()[kennung(A.held, A.level)] = { t: neu ? +A.t.toFixed(2) : alt.t, m: Math.max(m, mAlt), s: neu ? A.splits.map((x) => +x.toFixed(2)) : alt.s }; o.merken();
      /* Bewusst wenig Punkte: Rennen sollen keine Level-Maschine sein. */
      const lohn = Math.round(m > mAlt ? [0, 70, 110, 170].slice(mAlt + 1, m + 1).reduce((a, b) => a + b, 0) * [1, 1.4, 1.8][A.level - 1] : neu && alt ? 30 : 15); o.fertig(true, A, { m, neu, lohn, auf }); R.letztes.m = m; R.letztes.auf = auf; zeigeKarte(A, m, neu, alt, auf, lohn);
    }
    R.ende = ende;
    function zeigeKarte(A, m, neu, alt, auf, lohn) {
      if (!karte) karte = el('rennKarte'); const z = ZEITEN[A.held][A.level - 1], fehlt = m < 3 ? 'Bis ' + MEDAILLE[m === 0 ? 2 : m === 1 ? 1 : 0] + ' fehlen ' + (A.t - z[m === 0 ? 2 : m === 1 ? 1 : 0]).toFixed(1).replace('.', ',') + ' s' : 'Schneller geht es nur noch gegen dich selbst';
      karte.innerHTML = '<div class="scheibe m' + m + '"><em>' + (m ? 4 - m : '–') + '</em></div><div class="wort"><b>' + (m ? MEDAILLE[3 - m] : 'Im Ziel') + '</b><strong>' + uhr(A.t) + '</strong><span>' + (neu ? alt && alt.t ? 'Neue Bestzeit, vorher ' + uhr(alt.t) : 'Erste Bestzeit' : 'Bestzeit ' + uhr(alt.t)) + '</span><span>' + (auf ? 'Level ' + (A.level + 1) + ' ist jetzt offen' : fehlt) + '</span><small><kbd>C</kbd> ' + (auf ? 'weiter' : 'noch einmal') + '</small></div>';
      karte.style.setProperty('--m', m ? FARBE[3 - m] : '#8fa2b4'); karte.style.display = 'flex'; karte.classList.remove('rein'); void karte.offsetWidth; karte.classList.add('rein'); karteT = 7;
    }

    /* ---- Takt ---- */
    const alt = V();
    R.ziel = () => R.an ? R.an.p[Math.min(R.an.i, R.an.p.length - 1)] : null;
    R.schritt = (dt) => {
      const A = R.an; if (!A) return; const a = ARTEN[A.held], h = o.held(); if (h.id !== A.held) return ende('held'); if (P.dead || o.drinnen()) return ende('aus'); if (A.laeuft) A.t += dt;
      const z = A.p[A.i], x = P.pos.x, y = P.pos.y + (a.art === 'ring' ? .9 : 0), q = P.pos.z, dh = H(x - z.x, q - z.z); let da = false;
      if (a.art === 'ring') { da = dh < a.weit && Math.abs(y - z.y) < a.hoch; if (!da && A.war) { /* schnell durchgeflogen: naechster Punkt auf der Bahn des letzten Bildes */ const dx = x - alt.x, dy = y - alt.y, dz = q - alt.z, l = dx * dx + dy * dy + dz * dz; if (l > .01 && l < 100) { const u = klemm(((z.x - alt.x) * dx + (z.y - alt.y) * dy + (z.z - alt.z) * dz) / l, 0, 1); da = H(alt.x + dx * u - z.x, alt.z + dz * u - z.z) < a.weit && Math.abs(alt.y + dy * u - z.y) < a.hoch; } } }
      else if (a.art === 'tor') { const k = gierVon(A, A.i), fx = Math.sin(k), fz = Math.cos(k), l = (x - z.x) * fx + (q - z.z) * fz, s = Math.abs((x - z.x) * fz - (q - z.z) * fx); da = o.faehrt() && s < a.weit && l > -1.5 && l < 9; }
      else da = P.onGround && dh < a.weit && Math.abs(y - z.y) < a.hoch;
      alt.set(x, y, q); A.war = true; if (da) { durch(); if (!R.an) return; }
      A.warte = A.laeuft ? 0 : A.warte + dt; if (!A.laeuft && A.warte > 60) return ende('aus'); if (A.t > ZEITEN[A.held][A.level - 1][2] * 1.6 + 12) return ende('zeit'); if (dh > 270) return ende('weit');
      if (a.art === 'tor' && !o.faehrt()) { A.zuFuss = (A.zuFuss || 0) + dt; if (A.zuFuss > 2.5 && !A.hinweis) { A.hinweis = true; o.melde('Die Tore zählen nur im Auto'); } } else { A.zuFuss = 0; A.hinweis = false; }
      A.puls = (A.puls || 0) + dt; const L = liste(), s0 = 1 + .035 * Math.sin(A.puls * 5); if (a.art === 'ring') { L[0].scale.setScalar(s0 * (a.gross || 1)); L[0].children[3].rotation.z += dt * 1.4; } else if (a.art === 'platte') { L[0].children[2].scale.setScalar(.7 + .5 * ((A.puls * .8) % 1)); L[0].userData.m[2].opacity = .8 * (1 - (A.puls * .8) % 1); }
      bau.spurM.opacity = .55 + .25 * Math.sin(A.puls * 6); if (a.art !== 'tor') for (const w of bau.spur) w.visible = H(w.position.x - x, w.position.z - q) > 9 && (w.position.x - x) * (z.x - x) + (w.position.z - q) * (z.z - q) > 0; hudTakt(dt);
    };
    R.takt = (dt) => {
      standTakt(dt); if (R.ruft > 0) { R.ruft -= dt; if (H(P.pos.x - platz().x, P.pos.z - platz().z) < 5) R.ruft = 0; } if (R.nochmal > 0 && !R.an) R.nochmal -= dt; if (karteT > 0) { karteT -= dt; if (karteT <= 0) karte.style.display = 'none'; }
      if (R.offen) { const p = platz(); if (R.an || P.dead || H(P.pos.x - p.x, P.pos.z - p.z) > 6 || o.nein()) zu(); else if (R.tafelHeld !== o.held().id) zeigeTafel(); }
      if (bau && bau.welle.visible) { bau.welleT += dt / .55; const u = bau.welleT; bau.welle.scale.setScalar(5 + 7 * (1 - (1 - u) * (1 - u))); bau.welle.material.opacity = .9 * (1 - u); if (u >= 1) bau.welle.visible = false; }
    };
    /* Taste C: am Startplatz die Tafel, nach dem Ziel gleich noch einmal */
    R.kandidat = () => {
      if (R.offen) return { text: 'Level ' + R.wahl + ' starten', tun: () => waehle(R.wahl) };
      /* Vom Dach gefallen: zurueck zur letzten Flaeche, kostet drei Sekunden */
      if (R.an && ARTEN[R.an.held].art === 'platte' && R.an.letzt && P.onGround && R.an.p[R.an.i].y - P.pos.y > 9 && R.an.letzt.y - P.pos.y > 6) return { text: 'Zurück zur letzten Fläche (+3 s)', tun: () => { const A = R.an, z = A.p[A.i]; A.t += 3; o.stelle(V(A.letzt.x, A.letzt.y + .1, A.letzt.z), Math.atan2(z.x - A.letzt.x, z.z - A.letzt.z)); } };
      if (R.an || o.nein()) return null; const p = platz(), h = o.held();
      if (H(P.pos.x - p.x, P.pos.z - p.z) < 2.8 && Math.abs(P.pos.y - p.y) < 2.4) return { text: 'Zeitrennen: ' + ARTEN[h.id].name, tun: zeigeTafel };
      /* Gerade das naechste Level geoeffnet: gleich weiter, sonst noch einmal */
      const l = R.letztes; if (!(R.nochmal > 0) || !l || l.held !== h.id) return null; const n = l.auf ? l.level + 1 : l.level;
      return { text: l.auf ? 'Weiter: Level ' + n : 'Noch einmal: Level ' + n, tun: () => { start(l.held, n); } };
    };
    R.neu = () => { if (R.an) stelleZeichen(); };
    R.ARTEN = ARTEN; R.STRECKEN = STRECKEN; R.ZEITEN = ZEITEN; R.medaille = medaille; R.uhr = uhr; R.zeigeTafel = zeigeTafel; R.zu = zu; R.gierVon = (i) => gierVon(R.an, i);
    return R;
  };
  window.CITY_RENNEN.ARTEN = ARTEN; window.CITY_RENNEN.STRECKEN = STRECKEN; window.CITY_RENNEN.ZEITEN = ZEITEN; window.CITY_RENNEN.medaille = medaille;
})();
