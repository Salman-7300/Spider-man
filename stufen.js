/* ====================== Stufen: nur Dreiecke zeichnen, die man sieht ======================
   Gemessen auf dem Laptop mit Intel-Grafik: 14 von 20 ms je Bild gehen in
   Dreiecke, kaum etwas in Bildpunkte. Und die meisten sieht niemand: eine
   Laterne aus 3400 Dreiecken ist in 60 m Entfernung vier Punkte breit.

   Hier entstehen zu jedem groesseren Netz einfachere Fassungen, und zwar
   nebenbei in einem Arbeiter (stufen-arbeiter.js). Jede Fassung hat eine
   feste Abweichung in Metern. Genommen wird sie erst ab der Entfernung,
   ab der diese Abweichung kleiner als dreiviertel Bildpunkt ist - auf
   grossen Bildschirmen also spaeter. Die Ecken bleiben dieselben, neu ist
   nur die Liste der Dreiecke; Speicher kostet das fast keinen.

   window.CITY_STUFEN({ THREE, klammer }) -> { bitte, takt, stufe, abstand, geo, einzeln, vor, nach } */
(function () {
  'use strict';
  const FEHLER = [.02, .045, .1, .22, .5];
  window.CITY_STUFEN = function (o) {
    const T = o.THREE, klammer = o.klammer || ((f) => f()), S = { FEHLER, PX: .75, hoch: 829, an: true, geht: false, offen: 0, netze: 0, vorher: 0, nachher: 0, fehler: 0, ms: 0 };
    const reihe = [], fertige = [], warten = new Map(); let arbeiter = null, nr = 0, unterwegs = 0, letzte = null;
    try {
      arbeiter = new Worker('stufen-arbeiter.js?v=1'); S.geht = true;
      arbeiter.onmessage = (e) => { fertige.push(e.data); };
      arbeiter.onerror = () => { S.geht = false; arbeiter = null; reihe.length = 0; warten.clear(); };
    } catch (e) { arbeiter = null; }

    /* Ecken fuer den Arbeiter: Ort, dazu Normale, Farbe und Bildlage. Hier wird nur kopiert,
       umgerechnet wird dort - bei einem Netz mit 300 000 Ecken waeren das sonst 20 ms am Stueck. */
    const roh = (a) => { if (!a) return null; const v = a.isInterleavedBufferAttribute, F = v ? a.data.array : a.array; return { F: F.slice(), s: v ? a.data.stride : a.itemSize, o: v ? a.offset : 0, n: a.count, t: a.normalized ? F instanceof Int8Array ? 127 : F instanceof Uint8Array ? 255 : F instanceof Int16Array ? 32767 : F instanceof Uint16Array ? 65535 : 1 : 1 }; };
    const rohSatz = (g, mat) => { const a = g.attributes; return { P: roh(a.position), N: roh(a.normal), C: mat && mat.vertexColors ? roh(a.color) : null, U: mat && mat.map ? roh(a.uv) : null }; };
    /* Dreiecksliste des Netzes, nur der Teil, der gezeichnet wird */
    const liste = (g) => { const R = g.drawRange, a = R.start, b = Math.min(g.index ? g.index.count : g.attributes.position.count, a + R.count), n = Math.max(0, b - a), l = n - n % 3; if (g.index) return new Uint32Array(g.index.array.subarray(a, a + l)); const I = new Uint32Array(l); for (let i = 0; i < l; i++) I[i] = a + i; return I; };
    const anzahl = (g) => Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count);

    /* a: { g, mat, I (sonst die des Netzes), ab (Grenzen einzelner Teile), fehler (sonst FEHLER), haut, satz, fertig(stufen) } */
    S.bitte = function (a) { if (!S.geht) return false; reihe.push(a); S.offen++; return true; };
    S.dicht = function (L, n, fertig) { if (!S.geht) return false; reihe.push({ L, n, fertig }); S.offen++; return true; };
    function sende(a) {
      const q = ++nr; warten.set(q, a); unterwegs++;
      if (a.L) { arbeiter.postMessage({ art: 'dicht', nr: q, L: a.L.map((l) => [l[0].slice(), l[1]]), n: a.n }); return; }
      const I = a.I ? new Uint32Array(a.I) : liste(a.g), key = a.satz || a.g.attributes.position, m = { nr: q, I, ab: a.ab || null, faktor: a.faktor || null, bis: a.bis || null, fehler: a.fehler || FEHLER, haut: !!a.haut }, fort = [I.buffer];
      a.tri = I.length / 3; if (letzte !== key || a.satz) { letzte = key; if (a.satz) m.satz = a.satz; else { m.roh = rohSatz(a.g, a.mat); for (const k in m.roh) if (m.roh[k]) fort.push(m.roh[k].F.buffer); } }
      arbeiter.postMessage(m, fort);
    }
    /* Je Bild hoechstens zwei Millisekunden: Neues hinschicken, Fertiges einbauen */
    S.takt = function (kamera, hoehe) {
      if (kamera && hoehe) S.hoch = Math.max(60, (kamera.isPerspectiveCamera ? kamera.projectionMatrix.elements[5] : 1) * hoehe / 2);
      if (!S.geht || !S.offen) return false; const t = performance.now(), budget = o.sofort ? 1e9 : 2;
      while (fertige.length && performance.now() - t < budget) {
        const m = fertige.shift(), a = warten.get(m.nr); warten.delete(m.nr); unterwegs--; S.offen--; if (!a || a.g && !a.g.attributes.position) continue; if (m.fehler) { S.fehler++; S.grund = m.fehler; continue; }
        try { klammer(() => { if (a.L) a.fertig(m); else { S.netze++; a.fertig(m.stufen, a); } }); } catch (e) { S.fehler++; S.grund = String(e && e.message || e); }
      }
      /* Netze, die inzwischen abgebaut sind (ein Laden ging wieder zu), fallen aus der Reihe */
      while (reihe.length && unterwegs < 8 && performance.now() - t < budget) { const a = reihe.shift(); if (a.g && !a.g.attributes.position) { S.offen--; continue; } sende(a); }
      S.ms = S.ms * .95 + (performance.now() - t) * .05; return true;
    };
    /* Welche Fassung reicht in d Metern (-1: nur das Original)? Und umgekehrt. */
    S.stufe = function (d, masse) { const e = d * S.PX / S.hoch / (masse || 1); let k = -1; while (k + 1 < FEHLER.length && FEHLER[k + 1] <= e) k++; return k; };
    S.abstand = (fehler) => fehler * S.hoch / S.PX;
    /* Netz mit denselben Ecken und anderer Dreiecksliste */
    S.geo = function (g, I) { const h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new T.BufferAttribute(I, 1)); if (!g.boundingSphere) g.computeBoundingSphere(); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; h.userData.stufe = true; return h; };
    /* Fassungen als Netze; was kaum etwas spart, faellt mit der feineren zusammen */
    S.netzeVon = function (g, stufen) { const n0 = anzahl(g), L = []; let vorige = null, n = n0; for (const s of stufen) { if (s.I.length < n * .85) { vorige = S.geo(g, s.I); n = s.I.length; } L.push(vorige); } S.vorher += n0 / 3; S.nachher += n / 3; return vorige ? L : null; };
    S.anzahl = anzahl;
    S.taugt = (m) => { const q = m.material; return !!q && !Array.isArray(q) && !(q.alphaTest > 0) && !q.wireframe && !/Laub|Foliage|Branches|Leaf|Buesche|Blatt|Hecke/i.test(m.name + ' ' + (q.name || '')); };

    /* ---- Einzelne Netze ----
       Hausteile, die nicht im Stapel stecken, Parkboden, Autos: vor dem
       Zeichnen tauschen, danach zurueck. Das Spiel selbst rechnet immer mit
       dem Original. */
    const einzel = [], vonGeo = new Map(), dabei = new WeakSet(), getauscht = []; let rund = 0;
    S.einzeln = function (wurzel, ausser) {
      if (!S.geht) return;
      wurzel.traverse((m) => {
        if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || dabei.has(m) || m.userData.immer || m.userData.ganz || m.userData.sicht || m.userData.figurFern || ausser && ausser(m)) return; /* 3.13: Manche Netze bekommen ihre Form erst im Shader (die Rueckenarme): ihre Ecken sind keine Orte, sondern
           Formwerte rund um den Stadtnullpunkt. Vereinfacht blieb davon nichts uebrig - die Arme waren unsichtbar. */
        if (m.material && m.material.isShaderMaterial && !m.frustumCulled) return;
        const g = m.geometry, p = g && g.attributes && g.attributes.position; if (!p) return;
        const n = (g.index ? g.index.count : p.count) / 3; if (n < 260 || g.groups.length || g.morphAttributes.position || g.drawRange.count !== Infinity || (p.isInterleavedBufferAttribute ? p.data.usage : p.usage) !== T.StaticDrawUsage || !S.taugt(m)) return; dabei.add(m);
        let e = vonGeo.get(g); if (!e) { vonGeo.set(g, e = { L: null }); S.bitte({ g, mat: m.material, fertig: (s) => { e.L = S.netzeVon(g, s); } }); } if (!g.boundingSphere) g.computeBoundingSphere();
        einzel.push({ m, g, e, h: null });
      });
      S.einzelne = einzel.length;
    };
    /* Reihum ein Zwoelftel neu einstufen; getauscht wird nur, wer gerade eine einfachere Fassung hat. */
    let aktiv = [];
    S.vor = function (kamera) {
      getauscht.length = 0; if (!S.an || !einzel.length) return; const n = einzel.length, kx = kamera.matrixWorld.elements[12], ky = kamera.matrixWorld.elements[13], kz = kamera.matrixWorld.elements[14]; rund = (rund + 1) % 12; let neu = false;
      /* Nach einem Kameraschnitt alles sofort neu einstufen, sonst stehen nahe Wagen kurz als Kloetze da */
      const sprung = Math.abs(kx - (S.kx || 0)) + Math.abs(ky - (S.ky || 0)) + Math.abs(kz - (S.kz || 0)) > 7; S.kx = kx; S.ky = ky; S.kz = kz;
      for (let i = sprung ? 0 : rund; i < n; i += sprung ? 1 : 12) {
        const q = einzel[i]; if (!q.e.L) continue; const e = q.m.matrixWorld.elements, b = q.g.boundingSphere, c = b.center, s = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])), x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12] - kx, y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13] - ky, z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14] - kz, d = Math.sqrt(x * x + y * y + z * z) - b.radius * s;
        const k = d > 700 ? -1 : S.stufe(d, s), h = k >= 0 ? q.e.L[k] : null; if (h !== q.h) { if (!h !== !q.h) neu = true; q.h = h; }
      }
      if (neu) aktiv = einzel.filter((q) => q.h);
      for (let i = 0; i < aktiv.length; i++) { const q = aktiv[i]; if (!q.h || q.m.geometry !== q.g) continue; q.m.geometry = q.h; getauscht.push(q); }
    };
    S.nach = function () { for (let i = 0; i < getauscht.length; i++) getauscht[i].m.geometry = getauscht[i].g; getauscht.length = 0; };
    if (typeof window !== 'undefined' && window.__WEBHERO_TEST__) window.__ST = S; return S;
  };
})();
