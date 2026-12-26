/* ======================= Musik =======================
   Vier Lagen: Alltag, Kampf, Boss, Film. Der Alltag ist ein kleines Radio
   mit acht Titeln, Taste N schaltet weiter; im Kampf tritt es zurueck und
   macht danach dort weiter, wo es war. Epische Einsaetze (epos) legen sich
   fuer ein paar Sekunden darueber, alles andere duckt sich.

   Die Titel laufen als Strom aus assets/ton/ (nichts wird im Voraus
   geladen). Alle Stuecke CC0, siehe assets/ton/QUELLEN.md. Kommt eine Datei
   nicht, spielt die alte, gerechnete Musik weiter.

   window.CITY_MUSIK(o) -> { start, takt, naechster, epos, sieg, ducke, stand } */
(function () {
  'use strict';
  const ORT = 'assets/ton/', RADIO = [
    ['stadt1', 'City In The Rearview', 'HoliznaCC0'], ['stadt2', 'Make Money', 'HoliznaCC0'], ['stadt3', 'Midnight Cruiser', 'Zane Little Music'], ['stadt4', 'Fires Uptown', 'HoliznaCC0'],
    ['stadt5', 'Barriers', 'Zane Little Music'], ['stadt6', 'Dream Pop', 'HoliznaCC0'], ['stadt7', 'Breath', 'HoliznaCC0'], ['stadt8', 'Night Life', 'HoliznaCC0']];
  const LAGE = { kampf: { l: ['kampf1', 'kampf2'], v: .60, ein: .7, aus: 2.6 }, boss: { l: ['boss1', 'boss2'], v: .74, ein: .5, aus: 3 }, film: { l: ['film1', 'film2'], v: .66, ein: .5, aus: 1.6 }, alltag: { v: .40, ein: 3.2, aus: .9 } }, RUNDE = { kampf1: 1, boss1: 1 };
  const EPOS = [[0, 5.21], [5.31, 5.61], [11.02, 5.61], [16.74, 5.41]];
  window.CITY_MUSIK = function (o) {
    const S = o.SFX, M = { da: false, lage: 'alltag', zaehler: { wechsel: 0, epos: 0 } }, decks = new Map(), klemm = (x, a, b) => x < a ? a : x > b ? b : x;
    let c = null, haupt = null, filter = null, duckG = null, ruhe = 99, bossRest = 0, nr = 0, pause = 0, eposCd = 0, eposT = 0, duck = 1, eposP = null, siegP = null, feld = null, zeigT = 0, reihe = { kampf: 0, boss: 0, film: 0 }, uhr = 0, fehler = 0;
    const deck = (n) => {
      let d = decks.get(n); if (d) return d; const a = new Audio(); a.preload = 'auto'; a.src = ORT + n + '.ogg?v=1'; a.loop = !!RUNDE[n]; const q = c.createMediaElementSource(a), g = c.createGain(); g.gain.value = 0; q.connect(g); g.connect(filter); d = { n, a, g, v: 0, spielt: false, seit: -99 };
      a.addEventListener('playing', () => { M.da = true; }); a.addEventListener('error', () => { d.kaputt = true; if (++fehler > 1) M.da = false; }); a.addEventListener('ended', () => { d.spielt = false; d.fertig = true; }); decks.set(n, d); return d;
    };
    M.start = function () {
      if (c) return; c = S.kontext(); if (!c || !c.createMediaElementSource || typeof Audio !== 'function') { c = null; return; } haupt = c.createGain(); haupt.gain.value = 0; duckG = c.createGain(); filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 19000; filter.connect(duckG); duckG.connect(haupt); haupt.connect(c.destination);
      nr = klemm(Math.round(o.sender()), 0, RADIO.length); if (Number.isNaN(nr)) nr = 0; const hol = (n) => fetch(ORT + n + '.ogg?v=1').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => c.decodeAudioData(b)); hol('epos').then((b) => { eposP = b; }).catch(() => {}); hol('sieg').then((b) => { siegP = b; }).catch(() => {}); pause = 1.2;
    };
    const spiele = (d) => { if (d.spielt || d.kaputt) return; d.spielt = true; d.fertig = false; const p = d.a.play(); if (p && p.catch) p.catch(() => { d.spielt = false; }); };

    /* ================= Welche Lage? ================= */
    function bestimme(dt, L) {
      if (L.kampf > .5) ruhe = 0; else ruhe += dt; if (L.boss) bossRest = 2.5; else bossRest -= dt;
      const z = L.film ? 'film' : bossRest > 0 ? 'boss' : ruhe < (M.lage === 'kampf' ? 5.5 : .4) ? 'kampf' : 'alltag'; if (z === M.lage) return; const vor = M.lage; M.lage = z; M.zaehler.wechsel++;
      if (z === 'film') reihe.film = L.filmArt === 'ankunft' || L.filmArt === 'finale' ? 1 : 0; if (z === 'boss' && vor !== 'film') reihe.boss = L.bossNr ? 1 : 0; if (z === 'kampf' && vor === 'alltag') reihe.kampf ^= 1;
      if (z !== 'alltag') { const d = deck(LAGE[z].l[reihe[z]]); if (!d.spielt && uhr - d.seit > (z === 'boss' ? 30 : 14)) { try { d.a.currentTime = 0; } catch (e) { /* noch nicht geladen */ } } } else if (pause <= 0) pause = .6;
    }
    M.takt = function (dt, L) {
      if (!c) return; uhr += dt; bestimme(dt, L); const t = c.currentTime, an = L.modus === 'an'; if (eposCd > 0) eposCd -= dt; if (eposT > 0) eposT -= dt; if (pause > 0) pause -= dt;
      let soll = null; if (M.lage !== 'alltag') soll = deck(LAGE[M.lage].l[reihe[M.lage]]); else if (nr < RADIO.length && pause <= 0) soll = deck(RADIO[nr][0]);
      if (soll && soll.fertig) { soll.fertig = false; try { soll.a.currentTime = 0; } catch (e) { /* egal */ } if (M.lage === 'alltag') { if (nr < RADIO.length) nr = (nr + 1) % RADIO.length; o.merke(nr); pause = 7; soll = null; zeig(true); } else { reihe[M.lage] ^= 1; soll = deck(LAGE[M.lage].l[reihe[M.lage]]); } }
      for (const d of decks.values()) {
        const ist = an && d === soll, A = ist ? LAGE[M.lage] : LAGE[d.n.startsWith('stadt') ? 'alltag' : d.n.startsWith('kampf') ? 'kampf' : d.n.startsWith('boss') ? 'boss' : 'film'], z = ist ? A.v : 0; d.v += klemm(z - d.v, -dt * A.v / A.aus, dt * A.v / A.ein); if (ist) { spiele(d); d.seit = uhr; } else if (d.v <= .001 && d.spielt) { d.a.pause(); d.spielt = false; }
        d.g.gain.setTargetAtTime(d.v * d.v / Math.max(.01, A.v), t, .04);
      }
      const ducken = eposT > 1.4 ? .10 : eposT > 0 ? .45 : L.rede ? .42 : 1; duck += (ducken - duck) * Math.min(1, dt * (ducken < duck ? 14 : 1.6)); duckG.gain.setTargetAtTime(duck, t, .03); haupt.gain.setTargetAtTime(S.pegel('musik') * (L.pause ? .5 : 1), t, .15); filter.frequency.setTargetAtTime(L.pause ? 750 : L.unten > .5 ? 1500 : 19000, t, .2); anzeige(dt, an);
    };

    /* ================= Kurze Einsaetze ================= */
    const einwurf = (b, von, lang, v) => { if (!b || S.stumm()) return; const q = c.createBufferSource(), g = c.createGain(); q.buffer = b; g.gain.value = v * S.pegel('musik'); q.connect(g); g.connect(c.destination); q.start(c.currentTime, von, lang); };
    M.epos = function (i, sofort) { if (!c || !eposP || o.modus() !== 'an' || eposCd > 0 && !sofort) return false; const [von, lang] = EPOS[i === undefined ? M.zaehler.epos % EPOS.length : i % EPOS.length]; M.zaehler.epos++; eposCd = 8; eposT = lang - 1.2; einwurf(eposP, von, lang, .82); return true; };
    M.sieg = function () { if (!c || !siegP || o.modus() !== 'an') return; eposCd = 8; eposT = 9; einwurf(siegP, 0, 11.6, .6); };

    /* ================= Radio ================= */
    M.naechster = function () {
      if (!c) return; if (o.modus() !== 'an') { o.anmachen(); nr = nr % RADIO.length; } else { const d = nr < RADIO.length && decks.get(RADIO[nr][0]); if (d) { d.v = Math.min(d.v, .12); try { d.a.currentTime = 0; } catch (e) { /* egal */ } } nr = (nr + 1) % (RADIO.length + 1); } o.merke(nr); pause = .15; zeig(true); if (S.ton) S.ton('tuerauf', { v: .12, rate: 1.7 });
    };
    /* Ganz aus oder wieder an, ohne den Titel zu wechseln */
    M.schalter = function () { pause = Math.min(pause, .15); zeig(true); };
    function zeig(lang) { zeigT = lang ? 7 : 3; if (!feld) return; const r = RADIO[nr], aus = o.modus() !== 'an'; feld.children[1].innerHTML = r && !aus ? '<b>' + r[1] + '</b><span>' + r[2] + '</span>' : '<b>Nur die Stadt</b><span>Musik aus</span>'; }
    function anzeige(dt, an) {
      if (typeof document === 'undefined') return; if (!feld) { const h = document.getElementById('hud'); if (!h) return; feld = document.createElement('button'); feld.id = 'radio'; feld.type = 'button'; feld.title = 'N: nächster Titel · N halten: Musik aus'; feld.innerHTML = '<i><u></u><u></u><u></u></i><div></div><kbd>N</kbd>'; feld.addEventListener('click', (e) => { e.stopPropagation(); feld.blur(); M.naechster(); }); h.appendChild(feld); zeig(true); }
      if (zeigT > 0) zeigT -= dt; const k = (M.lage !== 'alltag' ? 'weg ' : '') + (zeigT > 0 ? 'da ' : '') + (an && nr < RADIO.length && pause <= 0 ? 'laeuft' : ''); if (feld.className !== k) feld.className = k;
    }
    M.stand = () => ({ lage: M.lage, nr, titel: RADIO[nr] ? RADIO[nr][1] : null, da: M.da, duck: +duck.toFixed(2), decks: [...decks.values()].map((d) => [d.n, +d.v.toFixed(2), d.spielt, +(d.a.currentTime || 0).toFixed(1), !!d.kaputt]), epos: M.zaehler.epos, pause: +pause.toFixed(1) });
    M.RADIO = RADIO; return M;
  };
})();
