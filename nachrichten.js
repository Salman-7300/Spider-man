/* ======================= City Swing News =======================
   Die Stadt redet ueber dich. Was gerade passiert ist, wird zur Schlagzeile:
   auf dem Laufband ueber den Laeden und auf grossen Bildschirmen an der
   Neonkreuzung, dort mit einem Bild vom Einsatz selbst. Danach sprechen dich
   Passanten eine Weile darauf an.

   window.CITY_NACHRICHTEN(T, o) -> { melde, nachBild, takt, frisch, schlagzeilen } */
(function () {
  'use strict';
  /* {H} Held, {O} Viertel, {P} Partner, {T} Titel. gut: false = schlechte Presse */
  const TEXTE = {
    ueberfall: ['{H} stoppt Überfall in {O}', 'Überfall in {O} vereitelt, {H} war schneller'], gang: ['{H} räumt in {O} auf', 'Bande in {O} zerschlagen'], unfall: ['Unfall in {O}: {H} hilft vor Ort', '{H} rettet Verletzte in {O}'], laden: ['Laden in {O} gerettet, Besitzer dankt {H}'], autodieb: ['Autodieb in {O} gestellt', '{H} holt gestohlenen Wagen zurück'],
    dachrettung: ['{H} holt Menschen vom Dach', 'Rettung in letzter Sekunde: {H} in {O}'], enforcer: ['ENFORCER geschlagen, {O} atmet auf'], boss: ['{T} geschlagen, {O} atmet auf'], feuer: ['Feuer in {O} gelöscht, {H} war zuerst da'], auftrag: ['{H} schließt ab: „{T}“', 'Nach „{T}“: Die Stadt dankt {H}'], duo: ['{H} und {P} gemeinsam im Einsatz', 'Doppelpack in {O}: {H} und {P}'],
    reflexDu: ['Maskierte Unbekannte weicht vor {H} zurück'], reflexSie: ['Rückschlag für {H}: Unbekannte mit Spiegelmaske schlägt zu'], reflexEnde: ['Duell entschieden: {H} besteht die Prüfung'], angefahren: ['{H} fährt Passanten an, {O} ist empört', 'Verletzte in {O}: Was ist mit {H} los?'] };
  const SCHLECHT = new Set(['angefahren', 'reflexSie']), FUELL = ['U-Bahn fährt wieder pünktlich', 'Parkfest am Brunnen heute Abend', 'Dachgarten gewinnt Stadtpreis', 'Regen am Wochenende, danach Sonne', 'Neue Fähre über den Fluss startet im Frühjahr'];
  window.CITY_NACHRICHTEN = function (T, o) {
    const S = { liste: [], TEXTE, zaehler: { gemeldet: 0, bilder: 0 }, neuT: 0 }, nr = {}, V = (x, y, z) => new T.Vector3(x, y, z); let wartet = null, schirme = null, blatt = null, foto = null, karte = null, stummT = 0, ansageT = 0;
    const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    S.satz = function (art, x) { const l = TEXTE[art]; if (!l) return null; nr[art] = (nr[art] === undefined ? Math.floor(Math.random() * l.length) : nr[art] + 1); const d = Object.assign({ H: o.held(), O: o.ort(), P: '', T: '' }, x); return l[nr[art] % l.length].replace(/\{(\w)\}/g, (_, k) => d[k] || ''); };
    /* Neue Schlagzeile. Dieselbe Art kommt fruehestens nach einer Weile wieder. */
    S.melde = function (art, x) {
      if (!art || !TEXTE[art] || (art === 'duo' || art === 'angefahren') && stummT > 0) return false; if (art === 'duo' || art === 'angefahren') stummT = 150; const t = S.satz(art, x); S.liste.unshift({ t, gut: !SCHLECHT.has(art) }); if (S.liste.length > 5) S.liste.length = 5; S.zaehler.gemeldet++; S.neuT = 240; wartet = { t: .35, art }; o.merken(S.liste); return t;
    };
    S.schlagzeilen = () => S.liste.map((q) => q.t);
    S.frisch = () => (S.neuT > 0 && S.liste.length ? S.liste[0] : null);

    /* ---- Laufband ---- */
    function band() {
      const b = o.band(); if (!b || !b.image || !b.image.getContext) return; const c = b.image.getContext('2d'), w = b.image.width, h = b.image.height, l = S.liste.slice(0, 3).map((q) => q.t).concat(FUELL).slice(0, 5); c.fillStyle = '#0b0c10'; c.fillRect(0, 0, w, h); c.font = 'bold 46px Arial'; c.textBaseline = 'middle'; let s = 'CITY SWING NEWS'; const breit = () => c.measureText(s + '   +++   ' + l.map((q) => q.toUpperCase()).join('   +++   ') + '   +++   ').width; while (l.length > 2 && breit() > w * 1.12) l.pop();
      c.fillStyle = '#ffb431'; c.fillText(s + '   +++   ' + l.map((q) => q.toUpperCase()).join('   +++   ') + '   +++   ', 0, h * .53, w); b.needsUpdate = true;
    }
    /* ---- Bildschirme an der Kreuzung ---- */
    function baue() {
      if (schirme) return schirme; const l = o.tafeln(); if (!l || !l.length || typeof document === 'undefined') return null; schirme = []; blatt = leinwand(1024, 576); karte = new T.CanvasTexture(blatt); karte.anisotropy = 8; const m = new T.MeshBasicMaterial({ map: karte }), r = new T.MeshBasicMaterial({ color: 0x07080b });
      /* die groessten Flaechen nahe der Mitte, je Blickrichtung hoechstens zwei */
      const [mx, mz] = o.mitte(), wert = (q) => Math.min(q.w, q.h * 1.78) * 3 - Math.hypot(q.x - mx, q.z - mz) * .55 - Math.max(0, q.y - 16) * .8, je = {}; for (const q of l.slice().sort((a, b) => wert(b) - wert(a))) { const k = q.nx + ',' + q.nz; if ((je[k] || 0) >= 1 || Math.min(q.w, q.h * 1.78) < 5 || o.sichtbar && !o.sichtbar(q)) continue; je[k] = 1; const w = Math.min(q.w, q.h * 16 / 9) * .97, g = new T.Group(), a = new T.Mesh(new T.PlaneGeometry(q.w, q.h), r), b = new T.Mesh(new T.PlaneGeometry(w, w * 9 / 16), m); b.position.z = .03; g.add(a, b); g.position.set(q.x + q.nx * .05, q.y, q.z + q.nz * .05); g.rotation.y = Math.atan2(q.nx, q.nz); g.visible = false; g.name = 'Nachrichtenschirm'; g.updateMatrixWorld(true); o.szene.add(g); schirme.push(g); if (schirme.length >= 4) break; }
      S.schirme = schirme; return schirme;
    }
    function zeile(c, t, x, y, breit, hoch) { const w = t.split(' '); let l = '', n = []; for (const q of w) { if (c.measureText(l + ' ' + q).width > breit && l) { n.push(l); l = q; } else l = l ? l + ' ' + q : q; } n.push(l); n = n.slice(0, 2); n.forEach((q, i) => c.fillText(q, x, y + i * hoch, breit)); return n.length; }
    S.male = function () {
      if (!baue()) return; const c = blatt.getContext('2d'), W = 1024, H = 576, neu = S.liste[0]; if (!neu) return; c.fillStyle = '#10151d'; c.fillRect(0, 0, W, H);
      if (foto) c.drawImage(foto, 0, 0, W, H); else { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#16324a'); g.addColorStop(1, '#4a1d2c'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
      const farbe = neu.gut ? '#ffb431' : '#ff4d57', f = c.createLinearGradient(0, H - 210, 0, H); f.addColorStop(0, 'rgba(5,8,13,0)'); f.addColorStop(.45, 'rgba(5,8,13,.82)'); f.addColorStop(1, 'rgba(5,8,13,.96)'); c.fillStyle = f; c.fillRect(0, H - 210, W, 210);
      c.fillStyle = farbe; c.fillRect(36, H - 140, 9, 104); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '900 44px Arial'; zeile(c, neu.t, 62, H - 98, W - 104, 50); c.fillStyle = farbe; c.fillRect(36, 30, 236, 48); c.fillStyle = '#0a0d12'; c.font = '900 30px Arial'; c.fillText(neu.gut ? 'EILMELDUNG' : 'AUFREGUNG', 50, 65); c.textAlign = 'right'; c.fillStyle = '#fff'; c.shadowColor = '#000'; c.shadowBlur = 10; c.font = 'italic 900 30px Arial'; c.fillText('CITY SWING NEWS', W - 36, 66); c.shadowBlur = 0;
      karte.needsUpdate = true; for (const s of schirme) s.visible = true;
    };
    /* Direkt nach dem Zeichnen: das Bild, das der Spieler gerade sieht */
    S.nachBild = function (bild) {
      if (!wartet || wartet.t > 0) return false; const w = wartet; wartet = null; if (bild && bild.width) { try { foto = foto || leinwand(1024, 576); const c = foto.getContext('2d'), a = Math.min(bild.width, bild.height * 16 / 9), h = a * 9 / 16; c.drawImage(bild, (bild.width - a) / 2, (bild.height - h) / 2, a, h, 0, 0, 1024, 576); S.zaehler.bilder++; } catch (e) { /* ohne Bild */ } } S.male(); band(); void w; return true;
    };
    S.start = function (alt) { if (Array.isArray(alt)) S.liste = alt.filter((q) => q && typeof q.t === 'string').slice(0, 5).map((q) => ({ t: q.t.slice(0, 90), gut: q.gut !== false })); if (S.liste.length) { band(); S.male(); } };
    S.takt = function (dt) {
      if (wartet && wartet.t > 0) wartet.t -= dt; if (S.neuT > 0) S.neuT -= dt; if (stummT > 0) stummT -= dt; if ((ansageT -= dt) <= 0) { ansageT = 1.2; if (S.frisch() && schirme && !S.frisch().gesagt) { const p = o.spieler(); let d = 1e9; for (const s of schirme) d = Math.min(d, Math.hypot(s.position.x - p.x, s.position.z - p.z)); if (d < 42) { S.frisch().gesagt = true; o.ansage(); } } }
    };
    return S;
  };
  window.CITY_NACHRICHTEN.TEXTE = TEXTE;
})();
