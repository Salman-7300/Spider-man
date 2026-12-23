/* ======================= Tempo =======================
   Zwei Bremsen, gemessen auf einem Laptop mit Intel-Grafik im Prozessor:

   1. Shader. Beim ersten Bild wurden rund 80 Programme auf einmal
      uebersetzt. Drei davon (die Zimmer hinter den Fenstern) brauchen
      dort drei bis fuenf Sekunden, zusammen stand die Grafikkarte fast
      16 Sekunden. Haengt sie so lange, bricht der Browser die Verbindung
      ab. Jetzt kommt hoechstens ein Programm je Bild dran (vorwaermen).

   2. Matrizen. three.js rechnet je Bild die Lage ALLER Objekte neu, auch
      der unsichtbaren und der unbewegten - 26 600 Stueck, 12 ms je Bild.
      Jetzt fallen unsichtbare Aeste ganz weg, und was sich nicht bewegt
      hat, behaelt seine Matrix (matrizen).

   Aufruf: window.CITY_TEMPO(THREE, renderer, scene, camera). */
(function () {
  'use strict';
  window.CITY_TEMPO = function (T, renderer, scene, camera) {
    const aus = {};

    /* ---- Welche Grafikkarte? ---- */
    aus.karte = (function () {
      try {
        const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info');
        return String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER));
      } catch (e) { return ''; }
    })();
    /* Grafik im Prozessor oder reine Software - eine Intel Arc als
       Steckkarte (A.., B..) zaehlt nicht dazu. */
    aus.schwach = /Intel|UHD|Iris|Radeon(?:\(TM\))? (?:Vega \d+ )?Graphics|Radeon\(TM\) \d{3}M|Basic Render|SwiftShader|llvmpipe/i.test(aus.karte) &&
      !/Arc(?:\(TM\))? [AB]\d/i.test(aus.karte);

    /* ---- Matrizen ----
       Ersetzt scene.updateMatrixWorld, das three.js vor jedem Bild ruft.
       Je Objekt liegt der Stand von Ort, Drehung und Groesse, zu dem seine
       Matrix gehoert, in _tm. Stimmt er noch und hat sich kein Elternknoten
       bewegt, ist nichts zu tun.
       Auch updateMatrix nutzt den Stand: getWorldPosition ruft es fuer die
       ganze Kette bis zur Szene. Ohne _tmGleich gaelte die Szene danach
       als bewegt, und alles unter ihr wuerde neu gerechnet. */
    aus.gerechnet = 0; aus.besucht = 0;
    const O = T.Object3D.prototype, normal = O.updateMatrixWorld;
    const knochenLauf = T.SkinnedMesh.prototype.updateMatrixWorld;
    const alt = /[?&]tempo=alt(?:&|$)/.test(window.location ? window.location.search : '');
    /* true, wenn die Matrix neu zusammengesetzt wurde */
    function eigeneMatrix(o) {
      const p = o.position, q = o.quaternion, s = o.scale; let m = o._tm;
      if (!m) m = o._tm = [NaN, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      else if (m[0] === p.x && m[1] === p.y && m[2] === p.z && m[3] === q._x && m[4] === q._y && m[5] === q._z && m[6] === q._w &&
               m[7] === s.x && m[8] === s.y && m[9] === s.z) return false;
      m[0] = p.x; m[1] = p.y; m[2] = p.z; m[3] = q._x; m[4] = q._y; m[5] = q._z; m[6] = q._w; m[7] = s.x; m[8] = s.y; m[9] = s.z;
      o.matrix.compose(p, q, s);
      return true;
    }
    if (!alt) O.updateMatrix = function () {
      if (!this.matrixAutoUpdate) { this._tm = null; this.matrix.compose(this.position, this.quaternion, this.scale); this._tmGleich = false; }
      else if (eigeneMatrix(this)) this._tmGleich = false;
      else if (!this.matrixWorldNeedsUpdate) this._tmGleich = true;
      this.matrixWorldNeedsUpdate = true;
    };
    function lauf(o, zwang) {
      if (o.visible === false) { if (zwang) o._tmZwang = true; return; }
      if (o._tmZwang) { o._tmZwang = false; zwang = true; }
      aus.besucht++;
      const eigen = o.updateMatrixWorld;
      if (eigen !== normal && eigen !== knochenLauf && o !== scene) { o.updateMatrixWorld(zwang); return; }
      let neu = zwang;
      if (o.matrixAutoUpdate && eigeneMatrix(o)) neu = true;
      if (o.matrixWorldNeedsUpdate) { if (!o._tmGleich) neu = true; o.matrixWorldNeedsUpdate = false; }
      o._tmGleich = false;
      if (neu) {
        if (o.parent === null) o.matrixWorld.copy(o.matrix);
        else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
        aus.gerechnet++;
        if (eigen === knochenLauf) {
          if (o.bindMode === 'attached') o.bindMatrixInverse.copy(o.matrixWorld).invert();
          else if (o.bindMode === 'detached') o.bindMatrixInverse.copy(o.bindMatrix).invert();
        }
      }
      const k = o.children;
      for (let i = 0, n = k.length; i < n; i++) lauf(k[i], neu);
    }
    if (!alt) {
      let erster = true;
      scene.updateMatrixWorld = function (zwang) {
        /* Einmal alles, auch das Unsichtbare: danach stimmen auch dort die Lagen. */
        if (erster || zwang) { erster = false; normal.call(scene, zwang); return; }
        aus.gerechnet = aus.besucht = 0; lauf(scene, false);
      };
    }

    /* ---- Shader vorwaermen ----
       o.fort(anteil)   Fortschritt 0..1
       o.fertig()       danach
       o.zustand()      optional: stellt den Zielzustand ein (Schatten an
                        oder aus) und gibt eine Funktion zurueck, die ihn
                        zuruecknimmt - so entstehen die Programme der neuen
                        Grafikstufe, waehrend die alte noch laeuft.
       Je Bild wird hoechstens EIN neues Programm uebersetzt. */
    function proben() {
      const gesehen = new Set(), vorn = [], hinten = [];
      const nimm = (o, sichtbar) => {
        if (sichtbar && o.visible === false) sichtbar = false;
        if (o.material && !o.isScene) {
          const g = o.geometry && o.geometry.attributes || {};
          const art = (o.isSkinnedMesh ? 's' : '') + (o.isInstancedMesh ? (o.instanceColor ? 'I' : 'i') : '') +
            (g.color ? 'c' + g.color.itemSize : '') + (g.tangent ? 't' : '');
          const s = (Array.isArray(o.material) ? o.material.map((m) => m && m.uuid).join() : o.material.uuid) + art;
          if (!gesehen.has(s)) { gesehen.add(s); (sichtbar ? vorn : hinten).push(o); }
        }
        for (const k of o.children) nimm(k, sichtbar);
      };
      nimm(scene, true);
      return vorn.concat(hinten);
    }
    aus.laeuft = false;
    aus.vorwaermen = function (o) {
      const liste = proben(), lichter = [];
      scene.traverseVisible((x) => { if (x.isLight) lichter.push(x); });
      let i = 0; aus.laeuft = true;
      const spaeter = (f) => { if (document.hidden) setTimeout(f, 30); else requestAnimationFrame(f); };
      const schritt = () => {
        if (window.CITY_SCHUTZ && window.CITY_SCHUTZ.verloren) { aus.laeuft = false; return; }
        const ende = performance.now() + (o.ms || 14), davor = renderer.info.programs.length;
        const zurueck = o.zustand ? o.zustand() : null;
        let batch = null;
        /* renderer.compile laeuft ueber die ganze Szene. Hier bekommt es je
           Aufruf nur die Lichter und ein einziges Objekt zu sehen. */
        scene.traverseVisible = (f) => lichter.forEach(f);
        scene.traverse = (f) => f(batch);
        try {
          while (i < liste.length) {
            batch = liste[i++];
            try { renderer.compile(scene, camera); } catch (e) { /* zeigt sich beim Zeichnen */ }
            if (renderer.info.programs.length > davor || performance.now() > ende) break;
          }
        } finally { delete scene.traverseVisible; delete scene.traverse; if (zurueck) zurueck(); }
        if (o.fort) o.fort(i / Math.max(1, liste.length));
        if (i < liste.length) spaeter(schritt);
        else { aus.laeuft = false; if (o.fertig) o.fertig(); }
      };
      spaeter(schritt);
    };
    return aus;
  };
})();
