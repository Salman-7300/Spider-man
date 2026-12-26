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
      if (o.visible === false && !o.isBone) { if (zwang) o._tmZwang = true; return; }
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
      const k = o.children, n = k.length;
      /* Die grossen Gruppen (Stadt, U-Bahn) haben ueber tausend Kinder, die
         sich fast nie ruehren. Wer lange still stand, wird nur noch in jedem
         vierten Bild besucht; bewegt er sich, wieder in jedem. */
      if (n > 200 && !neu && ruhig && o !== scene) {
        const t = takt & 3;
        for (let i = 0; i < n; i++) { const c = k[i]; if (c.visible === false) { c._ruhe = 0; continue; } const r = c._ruhe | 0; if (r > 90 && (i & 3) !== t) continue; const g = aus.gerechnet; lauf(c, false); if (aus.gerechnet !== g) c._ruhe = 0; else if (r < 200) c._ruhe = r + 1; }
      } else for (let i = 0; i < n; i++) lauf(k[i], neu);
    }
    let takt = 0; const ruhig = typeof window !== 'undefined' && (!window.__WEBHERO_TEST__ || !!window.__WEBHERO_SPAREN);
    /* Nur die Knochen einer Figur, die selbst nicht gezeichnet wird. */
    aus.lauf = lauf; if (!alt) aus.eigen = eigeneMatrix;
    if (!alt) {
      let erster = true;
      scene.updateMatrixWorld = function (zwang) {
        /* Einmal alles, auch das Unsichtbare: danach stimmen auch dort die Lagen. */
        if (erster || zwang) { erster = false; normal.call(scene, zwang); return; }
        aus.gerechnet = aus.besucht = 0; takt++; lauf(scene, false);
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
    /* ---- Beim Laden: alle Programme gleichzeitig ----
       Der Browser kann Shader im Hintergrund uebersetzen, solange niemand
       nach dem Ergebnis fragt. three.js fragt aber sofort nach den
       Uniforms und wartet damit auf jedes Programm einzeln. Deshalb:
       1. alle Programme anstossen, die Frage nach den Uniforms vertagen,
       2. warten, bis der Treiber alle fertig meldet,
       3. die Uniforms nachtragen.
       Nur solange nichts gezeichnet wird - sonst fehlten sie im Bild. */
    const neu = [], mats = new Set();
    function gleichzeitig(o, gl) {
      const liste = proben(), lichter = [], FERTIG = 0x91B1, vorher = new Set(renderer.info.programs);
      scene.traverseVisible((x) => { if (x.isLight) lichter.push(x); });
      const naechstes = (f) => { if (document.hidden) setTimeout(f, 30); else requestAnimationFrame(f); }, melde = (a) => { if (o.fort) o.fort(a); };
      let i = 0; aus.laeuft = true; aus.zeiten = [performance.now()];
      const anstossen = () => {
        const ende = performance.now() + 30, pruefen = renderer.debug.checkShaderErrors; let batch = null;
        gl.getProgramParameter = function (p, n) { return n === gl.ACTIVE_UNIFORMS || n === gl.ACTIVE_ATTRIBUTES ? 0 : n === gl.LINK_STATUS ? true : WebGLRenderingProto.call(gl, p, n); };
        renderer.debug.checkShaderErrors = false; scene.traverseVisible = (f) => lichter.forEach(f); scene.traverse = (f) => f(batch);
        try { while (i < liste.length && performance.now() < ende) { batch = liste[i++]; try { renderer.compile(scene, camera); } catch (e) { /* zeigt sich beim Zeichnen */ } for (const m of [].concat(batch.material)) if (m) mats.add(m); } }
        finally { delete gl.getProgramParameter; delete scene.traverseVisible; delete scene.traverse; renderer.debug.checkShaderErrors = pruefen; }
        melde(.25 * i / Math.max(1, liste.length));
        if (i < liste.length) return naechstes(anstossen);
        for (const p of renderer.info.programs) if (!vorher.has(p)) neu.push(p); aus.zeiten.push(performance.now());
        if (o.nurAnstossen) { aus.laeuft = false; aus.frueh = neu.length; return; }
        naechstes(warten);
      };
      /* Waehrend der Treiber uebersetzt, wandern schon die Bilder der
         sichtbaren Teile auf die Grafikkarte - sonst haengt damit das
         erste gezeichnete Bild. */
      const bilder = new Set();
      const sammeln = (x) => { for (const m of [].concat(x.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap']) { const t = m && m[k]; if (t && t.isTexture && !t.isVideoTexture && !t.isRenderTargetTexture && t.version > 0) bilder.add(t); } };
      const warten = () => {
        if (!warten.los) { warten.los = 1; scene.traverseVisible(sammeln); warten.reihe = [...bilder]; }
        const bis = performance.now() + 14; while (warten.reihe.length && performance.now() < bis) renderer.initTexture(warten.reihe.pop());
        let n = 0; for (const p of neu) if (p.da || (p.da = !!gl.getProgramParameter(p.program, FERTIG))) n++;
        melde(.25 + .7 * n / Math.max(1, neu.length)); if (n < neu.length && performance.now() - aus.zeiten[1] < 40000 && !(window.CITY_SCHUTZ && window.CITY_SCHUTZ.verloren)) return naechstes(warten);
        aus.zeiten.push(performance.now()); nachtragen();
      };
      const nachtragen = () => {
        for (const p of neu) {
          const U = p.getUniforms().constructor; aus.U = U; delete p.da;
          if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) console.error('Shader: ' + gl.getProgramInfoLog(p.program));
          const echt = new U(gl, p.program); p.getUniforms = () => echt;
        }
        for (const m of mats) { const mp = renderer.properties.get(m); if (mp.currentProgram && mp.uniforms && aus.U) mp.uniformsList = aus.U.seqWithValue(mp.currentProgram.getUniforms().seq, mp.uniforms); }
        aus.zeiten.push(performance.now()); aus.gleichzeitig = neu.length; neu.length = 0; mats.clear(); aus.laeuft = false; melde(1); if (o.fertig) o.fertig();
      };
      const WebGLRenderingProto = Object.getPrototypeOf(gl).getProgramParameter;
      naechstes(anstossen);
    }
    /* ---- Im laufenden Spiel: neue Grafikstufe im Hintergrund ----
       Vorher kam je Bild ein Programm dran, und dafuer sprang die Stufe in
       jedem Bild hin und her. Danach prueft three.js jedes Material neu -
       gemessen fiel die Bildrate so fuer zehn Sekunden auf vier. Jetzt gehen
       alle Programme in wenigen Schueben an den Treiber, der uebersetzt
       nebenher, und umgeschaltet wird erst, wenn alle fertig sind. */
    function imSpiel(o, gl) {
      const liste = proben(), lichter = [], frisch = [], FERTIG = 0x91B1, echtFrage = Object.getPrototypeOf(gl).getProgramParameter, P = renderer.properties, t0 = performance.now();
      scene.traverseVisible((x) => { if (x.isLight) lichter.push(x); });
      const bald = (f) => { if (document.hidden) setTimeout(f, 30); else requestAnimationFrame(f); }, weg = () => window.CITY_SCHUTZ && window.CITY_SCHUTZ.verloren;
      let i = 0, pause = 0; aus.laeuft = true;
      const anstossen = () => {
        if (weg()) { aus.laeuft = false; return; }
        if (pause-- > 0) return bald(anstossen);
        pause = 6; const ende = performance.now() + (o.ms || 18), pruefen = renderer.debug.checkShaderErrors, vorher = new Set(renderer.info.programs), merk = new Map(), zurueck = o.zustand ? o.zustand() : null; let batch = null;
        gl.getProgramParameter = function (p, n) { return n === gl.ACTIVE_UNIFORMS || n === gl.ACTIVE_ATTRIBUTES ? 0 : n === gl.LINK_STATUS ? true : echtFrage.call(gl, p, n); };
        renderer.debug.checkShaderErrors = false; scene.traverseVisible = (f) => lichter.forEach(f); scene.traverse = (f) => f(batch);
        try {
          while (i < liste.length && performance.now() < ende) {
            batch = liste[i++]; for (const m of [].concat(batch.material)) if (m && !merk.has(m)) { const q = P.get(m); merk.set(m, [q.currentProgram, q.uniformsList, q.lightsStateVersion]); }
            try { renderer.compile(scene, camera); } catch (e) { /* zeigt sich beim Zeichnen */ }
          }
        } finally { delete gl.getProgramParameter; delete scene.traverseVisible; delete scene.traverse; renderer.debug.checkShaderErrors = pruefen; if (zurueck) zurueck(); }
        /* Bis zum Umschalten zeichnet jedes Material mit seinem alten Programm
           weiter. Wer noch keines hatte, fragt beim ersten Mal selbst nach. */
        for (const [m, [p, u, v]] of merk) { const q = P.get(m); if (p) { q.currentProgram = p; q.uniformsList = u; q.lightsStateVersion = v; } else { q.lightsStateVersion = -1; q.__version = -1; } }
        for (const p of renderer.info.programs) if (!vorher.has(p)) { const U = p.getUniforms().constructor; p.getUniforms = () => { const echt = new U(gl, p.program); p.getUniforms = () => echt; return echt; }; frisch.push(p); }
        bald(i < liste.length ? anstossen : warten);
      };
      let k = 0, j = 0;
      const warten = () => {
        if (weg()) { aus.laeuft = false; return; }
        if (++k % 4) return bald(warten);
        const offen = frisch.some((p) => !(p.da || (p.da = !!echtFrage.call(gl, p.program, FERTIG))));
        if (offen && performance.now() - t0 < 30000) return bald(warten);
        einlesen();
      };
      /* Die Namen der Uniforms einlesen, auch das auf mehrere Bilder verteilt */
      const einlesen = () => { const bis = performance.now() + 5; while (j < frisch.length && performance.now() < bis) { const p = frisch[j++]; delete p.da; p.getUniforms(); } if (j < frisch.length) return bald(einlesen); aus.laeuft = false; aus.wechsel = { programme: frisch.length, ms: Math.round(performance.now() - t0) }; if (o.fertig) o.fertig(); };
      bald(anstossen);
    }
    aus.vorwaermen = function (o) {
      const gl = renderer.getContext();
      if (o.zustand && renderer.properties && gl.getExtension('KHR_parallel_shader_compile') && !/[?&]shader=einzeln/.test(window.location ? window.location.search : '')) return imSpiel(o, gl);
      if (o.nurAnstossen && aus.gleichzeitig !== undefined) return;
      if (o.gleichzeitig && renderer.properties && gl.getExtension('KHR_parallel_shader_compile') && !/[?&]shader=einzeln/.test(window.location ? window.location.search : '')) return gleichzeitig(o, gl);
      if (o.nurAnstossen) return;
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
