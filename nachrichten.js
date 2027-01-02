/* ======================= City Swing News =======================
   Die Stadt redet ueber dich. Was gerade passiert ist, wird zur Schlagzeile:
   auf dem Laufband ueber den Laeden und auf grossen Bildschirmen an der
   Neonkreuzung, dort mit einem Bild vom Einsatz selbst. Danach sprechen dich
   Passanten eine Weile darauf an.

   Seit 3.14 laeuft im Kampf eine kleine Bildspur mit. Die Meldung zeigt deshalb den Einsatz selbst und nicht nur die
   leere Strasse danach, auf den Bildschirmen und als Karte am Bildrand (meldung314.js). Die letzten fuenf
   Meldungen bleiben mit Bild gespeichert.

   window.CITY_NACHRICHTEN(T, o) -> { melde, nachBild, takt, frisch, schlagzeilen }
     o.kampf() wahr: Bildspur laeuft, o.karte(m) zeigt die Karte */
(function () {
  'use strict';
  /* {H} Held, {O} Viertel, {P} Partner, {T} Titel. gut: false = schlechte Presse */
  const TEXTE = {
    ueberfall: ['{H} stoppt Überfall in {O}', 'Überfall in {O} vereitelt, {H} war schneller'], gang: ['{H} räumt in {O} auf', 'Bande in {O} zerschlagen'], unfall: ['Unfall in {O}: {H} hilft vor Ort', '{H} rettet Verletzte in {O}'], laden: ['Laden in {O} gerettet, Besitzer dankt {H}'], autodieb: ['Autodieb in {O} gestellt', '{H} holt gestohlenen Wagen zurück'],
    dachrettung: ['{H} holt Menschen vom Dach', 'Rettung in letzter Sekunde: {H} in {O}'], enforcer: ['ENFORCER geschlagen, {O} atmet auf'], boss: ['{T} geschlagen, {O} atmet auf'], feuer: ['Feuer in {O} gelöscht, {H} war zuerst da'], auftrag: ['{H} schließt ab: „{T}“', 'Nach „{T}“: Die Stadt dankt {H}'], duo: ['{H} und {P} gemeinsam im Einsatz', 'Doppelpack in {O}: {H} und {P}'],
    reflexDu: ['Maskierte Unbekannte weicht vor {H} zurück'], reflexSie: ['Rückschlag für {H}: Unbekannte mit Spiegelmaske schlägt zu'], reflexEnde: ['Duell entschieden: {H} besteht die Prüfung'], angefahren: ['{H} fährt Passanten an, {O} ist empört', 'Verletzte in {O}: Was ist mit {H} los?'],
    einsturz: ['Gebäude in {O} eingestürzt', '{O}: Haus stürzt nach Kampf ein'], aufbau: ['{O} baut auf: Das Haus steht wieder', 'Gerüst weg, Lichter an: Neubau in {O} fertig'], schlacht: ['{H} gewinnt Großkampf in {O}', 'Zehn gegen einen: {H} hält {O}'], rennen: ['Neue Bestzeit: {H} jagt durch {O}'] };
  /* Zweite Zeile: was sonst noch zu sagen ist */
  const MEHR = {
    ueberfall: ['Zeugen: „Es ging alles ganz schnell.“', 'Die Polizei nimmt die Täter noch vor Ort mit.', 'Verletzt wurde niemand.'], gang: ['Anwohner klatschen von den Fenstern.', 'Die Polizei sammelt die Waffen ein.', 'Eine Ladenbesitzerin: „Endlich ist hier Ruhe.“'], unfall: ['Rettungswagen und Abschleppdienst sind vor Ort.', 'Alle Beteiligten sind außer Gefahr.'],
    laden: ['Die Kasse ist noch voll, die Scheibe nicht mehr ganz.', 'Heute gibt es dort Kaffee umsonst.'], autodieb: ['Der Wagen ist zurück bei seiner Besitzerin.', 'Ein Kratzer, sonst heil.'], dachrettung: ['Alle Geretteten sind wohlauf.', 'Feuerwehr: „Zwei Minuten später wäre es eng geworden.“'],
    enforcer: ['Die Schäden werden schon aufgenommen.', 'Experten rätseln über seine Rüstung.'], boss: ['Die Aufräumarbeiten laufen.', 'Die Stadt schickt Bautrupps.'], feuer: ['Die Löschzüge rücken wieder ab.', 'Das Haus bleibt bewohnbar.'], auftrag: ['Ein Sprecher der Stadt: „Gut, dass es dich gibt.“', 'Ganz {O} spricht darüber.'],
    duo: ['Zusammen haben sie keine Minute gebraucht.', 'Fans wünschen sich mehr davon.'], reflexDu: ['Wer hinter der Spiegelmaske steckt, ist offen.'], reflexSie: ['{H} ist schon wieder auf den Beinen.'], reflexEnde: ['Die Spiegelmaske wurde seitdem nicht mehr gesehen.'], angefahren: ['Rettungskräfte kümmern sich um die Verletzten.', 'Die Polizei bittet um Rücksicht.'],
    einsturz: ['Das Gebäude war geräumt, der Staub zieht noch durch die Straße.', 'Bautrupps sind unterwegs, die Straße ist gesperrt.'], aufbau: ['Die ersten Bewohner ziehen schon wieder ein.', 'Der Bautrupp brauchte kaum mehr als einen Tag.'], schlacht: ['Die Polizei brauchte drei Wagen für alle.', 'Videos davon laufen auf allen Kanälen.'], rennen: ['Die Messung ist amtlich.', 'Passanten sahen nur einen Streifen.'] };
  const SCHLECHT = new Set(['angefahren', 'reflexSie']), FUELL = ['Plattenladen sucht verschollene Jazz-Aufnahme', 'Neue Bäckerei in East Bank hat ab sechs Uhr offen', 'Straßenmusiker spielen am Samstag im Park', 'U-Bahn fährt wieder pünktlich', 'Parkfest am Brunnen heute Abend', 'Dachgarten gewinnt Stadtpreis', 'Regen am Wochenende, danach Sonne', 'Neue Fähre über den Fluss startet im Frühjahr'];
  window.CITY_NACHRICHTEN = function (T, o) {
    const S = { liste: [], TEXTE, zaehler: { gemeldet: 0, bilder: 0 }, neuT: 0 }, nr = {}, V = (x, y, z) => new T.Vector3(x, y, z); let wartet = null, schirme = null, blatt = null, foto = null, karte = null, stummT = 0, sprechT = 0, uhr = 0, spurT = 0, spurNr = 0; const spur = [], nr2 = {};
    const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    S.satz = function (art, x) { const l = TEXTE[art]; if (!l) return null; nr[art] = (nr[art] === undefined ? Math.floor(Math.random() * l.length) : nr[art] + 1); const d = Object.assign({ H: o.held(), O: o.ort(), P: '', T: '' }, x); return l[nr[art] % l.length].replace(/\{(\w)\}/g, (_, k) => d[k] || ''); };
    /* Neue Schlagzeile. Dieselbe Art kommt fruehestens nach einer Weile wieder. */
    S.melde = function (art, x) {
      if (!art || !TEXTE[art] || (art === 'duo' || art === 'angefahren') && stummT > 0) return false; if (art === 'duo' || art === 'angefahren') stummT = 150; const t = S.satz(art, x); const l = MEHR[art] || [], k = nr2[art] = nr2[art] === undefined ? Math.floor(Math.random() * l.length) : nr2[art] + 1, d = Object.assign({ H: o.held(), O: o.ort(), P: '', T: '' }, x), u = l.length ? l[k % l.length].replace(/\{(\w)\}/g, (_, q) => d[q] || '') : ''; S.liste.unshift({ t, u, gut: !SCHLECHT.has(art) }); if (S.liste.length > 5) S.liste.length = 5; S.zaehler.gemeldet++; S.neuT = 240; wartet = { t: .35, art, e: S.liste[0] }; o.merken(S.liste); return t;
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
    const mitte = (bild, c, w, h) => { const a = Math.min(bild.width, bild.height * 16 / 9), b = a * 9 / 16; c.drawImage(bild, (bild.width - a) / 2, (bild.height - b) / 2, a, b, 0, 0, w, h); };
    /* Ein schwarzes oder leeres Bild ist keine Nachricht wert */
    function taugt(q) { try { const k = leinwand(16, 9), c = k.getContext('2d'); c.drawImage(q, 0, 0, 16, 9); const d = c.getImageData(0, 0, 16, 9); if (!d || !d.data) return true; let m = 0, v = 0; for (let i = 0; i < d.data.length; i += 4) { const l = d.data[i] + d.data[i + 1] + d.data[i + 2]; m += l; v += l * l; } m /= 144; return m > 36 && v / 144 - m * m > 60; } catch (e) { return true; } }
    S.nachBild = function (bild) {
      if (!bild || !bild.width) { if (wartet && wartet.t <= 0) { wartet = null; S.male(); band(); return true; } return false; }
      /* Im Kampf laeuft eine Spur aus drei Bildern mit */
      if (!wartet && o.kampf && spurT <= 0 && o.kampf()) { spurT = 2.3; try { const k = spurNr++ % 3, q = spur[k] || (spur[k] = { c: leinwand(640, 360), t: 0 }); mitte(bild, q.c.getContext('2d'), 640, 360); q.t = uhr; } catch (e) { /* ohne Bild */ } return false; }
      if (!wartet || wartet.t > 0) return false; const w = wartet; wartet = null; let letztes = null; try { letztes = leinwand(640, 360); mitte(bild, letztes.getContext('2d'), 640, 360); S.zaehler.bilder++; } catch (e) { letztes = null; }
      const l = spur.filter((q) => uhr - q.t < 26).sort((x, y) => x.t - y.t).map((q) => { const c = leinwand(640, 360); c.getContext('2d').drawImage(q.c, 0, 0); return c; }); if (letztes) l.push(letztes); const gut = l.filter(taugt), bilder = gut.length ? gut : l.slice(-1); for (const q of spur) q.t = -99;
      foto = bilder[Math.max(0, bilder.length - 2)] || null; if (w.e && foto) try { const k = leinwand(288, 162); k.getContext('2d').drawImage(foto, 0, 0, 288, 162); if (k.toDataURL) { w.e.b = k.toDataURL('image/jpeg', .62); o.merken(S.liste); } } catch (e) { /* ohne Bild */ }
      S.male(); band(); if (o.karte && w.e) { S.zaehler.karten = (S.zaehler.karten || 0) + 1; o.karte({ art: 'news', rang: 6, farbe: w.e.gut ? '#ffb431' : '#ff4d57', klein: 'City Swing News', marke: w.e.gut ? 'Eilmeldung' : 'Aufregung', titel: w.e.t, text: w.e.u, bilder, dauer: Math.max(7.5, 2.4 * bilder.length + 1), da: () => { if (sprechT <= 0) { sprechT = 100; o.ansage(bilder.length > 0); } } }); } return true;
    };
    S.start = function (alt) { if (Array.isArray(alt)) S.liste = alt.filter((q) => q && typeof q.t === 'string').slice(0, 5).map((q) => ({ t: q.t.slice(0, 90), u: typeof q.u === 'string' ? q.u.slice(0, 120) : '', gut: q.gut !== false, b: typeof q.b === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(q.b) && q.b.length < 60000 ? q.b : undefined })); if (S.liste.length) { band(); const e = S.liste[0]; if (e.b && typeof Image !== 'undefined') { const i = new Image(); i.onload = () => { foto = i; S.male(); }; i.onerror = () => S.male(); i.src = e.b; } else S.male(); } };
    S.takt = function (dt) {
      if (wartet && wartet.t > 0) wartet.t -= dt; if (S.neuT > 0) S.neuT -= dt; if (stummT > 0) stummT -= dt; uhr += dt; if (spurT > 0) spurT -= dt; if (sprechT > 0) sprechT -= dt;
    };
    return S;
  };
  window.CITY_NACHRICHTEN.TEXTE = TEXTE;
})();
