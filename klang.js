/* ======================= Klang =======================
   Echte Aufnahmen statt reiner Oszillatoren: Schlaege, Schritte, Autos,
   Hupen, Sirenen, Hubschrauber, Knall, Glas, Blech, Leute. Alles liegt in
   einer Datei hintereinander (assets/ton/effekte.ogg), die Karte dazu sagt,
   wo jedes Geraeusch beginnt. Quellen: assets/ton/QUELLEN.md, alles CC0.

   Geladen wird erst nach dem Klick auf "Spielen". Bis dahin - und falls die
   Datei nicht kommt - klingen die alten, gerechneten Geraeusche weiter.

   Einzelne Geraeusche: ton(name, { v, pan, rate, bei, aussen, tp, streu }).
   Ein Name ohne Ziffer meint eine Gruppe: nie zweimal dieselbe Aufnahme.
   Dauernde Stimmen: dauer(id, name, v, pan, rate, tp) - jedes Bild gerufen;
   wer eine Viertelsekunde nicht gerufen wird, klingt von selbst aus.

   window.CITY_KLANG(o) -> { lade, ton, dauer, takt, welt, ... } */
(function () {
  'use strict';
  const ORT = 'assets/ton/', STAND = '1', GRUPPE = { schlag_l: 1, schlag_m: 1, schlag_s: 1, schlag_f: 1, koerper: 1, wusch: 1, wuschgross: 1, lauf: 1, geh: 1, hupekurz: 1, hupelang: 1, luftbremse: 1, tuerzu: 1, krach: 1, blech: 1, glas: 1, knall: 1, donner: 1, beifall: 1 };
  window.CITY_KLANG = function (o) {
    const S = o.SFX, alt = Object.assign({}, S), klemm = (x, a, b) => x < a ? a : x > b ? b : x, K = { da: false, alt, zaehler: { gespielt: 0, ausgelassen: 0 }, stimmen: new Map() };
    let s0 = 0x5f3a91c7; const zf = () => { s0 ^= s0 << 13; s0 ^= s0 >>> 17; s0 ^= s0 << 5; return (s0 >>> 0) / 4294967296; };
    let puffer = null, karte = null, laedt = false, uhr = 0, laufend = 0; const gruppen = {}, zuletzt = {}, eigene = {};

    /* ================= Laden ================= */
    const hole = async (n, art) => { const r = await fetch(ORT + n + '?v=' + STAND); if (!r.ok) throw new Error(n + ' ' + r.status); return art === 'json' ? r.json() : r.arrayBuffer(); };
    K.lade = async function () {
      if (laedt) return; const c = S.kontext(); if (!c || !c.decodeAudioData || typeof fetch !== 'function') return; laedt = true;
      try {
        const [j, b] = await Promise.all([hole('effekte.json', 'json'), hole('effekte.ogg')]); puffer = await c.decodeAudioData(b); karte = j;
        for (const n in j) { const g = n.replace(/\d+$/, ''); if (GRUPPE[g]) (gruppen[g] || (gruppen[g] = [])).push(n); } K.da = true; uebernimm();
        hole('strasse.ogg').then((q) => c.decodeAudioData(q)).then((q) => { eigene.strasse = q; }).catch(() => {});
      } catch (e) { K.fehler = String(e && e.message || e); }
    };
    K.puffer = (n) => eigene[n] || null;

    /* ================= Einzelne Geraeusche ================= */
    const wahl = (n) => { const g = gruppen[n]; if (!g) return karte[n] ? n : null; if (g.length < 2) return g[0]; let k; do k = Math.floor(zf() * g.length); while (k === zuletzt[n]); zuletzt[n] = k; return g[k]; };
    K.ton = function (name, x) {
      if (!K.da || S.stumm()) return false; const n = wahl(name), c = S.kontext(); if (!n || !c) return false; x = x || {}; const v = (x.v === undefined ? .5 : x.v) * S.pegel(); if (v < .002) return true; if (laufend >= 40) { K.zaehler.ausgelassen++; return true; }
      const [von, lang] = karte[n], t = c.currentTime + (x.bei || 0), streu = x.streu === undefined ? .06 : x.streu, rate = (x.rate || 1) * (1 + (zf() * 2 - 1) * streu), q = c.createBufferSource(), g = c.createGain(); q.buffer = puffer; q.playbackRate.value = rate; g.gain.value = v; let e = q;
      if (x.tp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = x.tp; e.connect(f); e = f; } e.connect(g); g.connect(S.ziel(c, { pan: x.pan, aussen: x.aussen })); laufend++; K.zaehler.gespielt++; q.onended = () => { laufend--; }; const d = Math.min(lang, x.lang || 99); if (x.lang) { g.gain.setValueAtTime(v, t + d / rate * .7); g.gain.linearRampToValueAtTime(0, t + d / rate); } q.start(t, von, d); return true;
    };

    /* ================= Dauernde Stimmen ================= */
    K.dauer = function (id, name, v, pan, rate, tp, aussen) {
      if (!K.da) return false; const c = S.kontext(); if (!c) return false; let s = K.stimmen.get(id); if (s && s.name !== name) { weg(s, .18); K.stimmen.delete(id); s = null; } const laut = S.stumm() ? 0 : v * S.pegel(), t = c.currentTime;
      if (!s) {
        if (laut < .0015 || K.stimmen.size > 22) return true; const q = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : null, eig = name === 'rollen' ? rollen(c) : eigene[name]; if (!eig && !karte[name]) return false;
        q.buffer = eig || puffer; q.loop = true; let von = 0, lang = q.buffer.duration; if (!eig) { von = karte[name][0]; lang = karte[name][1]; q.loopStart = von; q.loopEnd = von + lang; } f.type = 'lowpass'; f.frequency.value = tp || 18000; g.gain.value = 0; q.playbackRate.value = rate || 1; q.connect(f); f.connect(g); const ziel = S.ziel(c, { aussen: aussen !== false }); if (p) { p.pan.value = klemm(pan || 0, -1, 1); g.connect(p); p.connect(ziel); } else g.connect(ziel); q.start(t, von + zf() * lang * .9); s = { q, g, f, p, name }; K.stimmen.set(id, s);
      }
      s.uhr = uhr; s.g.gain.setTargetAtTime(laut, t, .07); if (rate) s.q.playbackRate.setTargetAtTime(rate, t, .06); if (tp) s.f.frequency.setTargetAtTime(tp, t, .08); if (s.p) s.p.pan.setTargetAtTime(klemm(pan || 0, -1, 1), t, .07); return true;
    };
    function weg(s, d) { const c = S.kontext(), t = c.currentTime; s.g.gain.setTargetAtTime(0, t, d / 3); try { s.q.stop(t + d * 1.5); } catch (e) { /* laeuft schon aus */ } }
    /* Reifen auf Asphalt: weiches Rauschen mit leichtem Zittern */
    function rollen(c) { if (eigene.rollen) return eigene.rollen; const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let a = 0, e = 0; for (let i = 0; i < n; i++) { const w = zf() * 2 - 1; a += (w - a) * .16; e += (a - e) * .012; d[i] = (a - e) * 1.5; } for (let i = 0; i < 4000; i++) { const u = i / 4000; d[i] = d[i] * u + d[n - 4000 + i] * (1 - u); } return (eigene.rollen = b); }

    /* ================= Alte Namen, neue Aufnahmen ================= */
    let kratzen = 0;
    function uebernimm() {
      const T = K.ton, neu = {
        punch() { T('schlag_l', { v: .50 }); }, kick() { T('schlag_m', { v: .58 }); },
        /* k: Wucht 0..1, die Kombo steigt leise in der Tonhoehe */
        wucht(k, kombo) { const h = 1 + Math.min(kombo || 0, 10) * .012; if (k > .9) { T('schlag_f', { v: .92, streu: .03 }); T('schlag_m', { v: .35, rate: 1.15 * h }); } else if (k > .5) { T('schlag_s', { v: .72, rate: h }); T('schlag_l', { v: .30, rate: 1.1 }); } else T(k > .25 ? 'schlag_m' : 'schlag_l', { v: .58, rate: h }); },
        swoosh() { const s = o.tempo ? o.tempo() : 0; if (s > 15) T('wuschgross', { v: .16 + Math.min(.2, s * .006), rate: .85 + s * .009 }); else T('wusch', { v: .42 }); },
        thwip() { alt.noise(.05, .10, 2600); alt.tone(1500, .1, 'sine', .035, .35); T('wusch', { v: .30, rate: 1.75, streu: .12 }); }, web() { alt.noise(.12, .06, 1500); T('wusch', { v: .26, rate: 1.55, streu: .12 }); T('geh', { v: .10, rate: 1.9, bei: .05 }); }, zip() { alt.tone(500, .2, 'sine', .035, 2.2); T('wuschgross', { v: .26, rate: 1.35 }); },
        schritt(w, leise, nass) { const v = klemm(w === undefined ? .6 : w, 0, 1); T(v > .55 ? 'lauf' : 'geh', { v: (leise ? .08 : .15) + .26 * v, rate: 1, streu: .10 }); if (nass) alt.noise(.06, .040 * v, 2150); },
        landung(w) { const v = klemm(w === undefined ? .5 : w, 0, 1); T('koerper', { v: .22 + .5 * v, rate: 1.05 - .15 * v }); T('lauf', { v: .22 + .2 * v, rate: .85 }); if (v > .6) { T('wucht', { v: .5 * v, lang: 1.6 }); T('blech', { v: .06 * v, rate: .7 }); } },
        koerper(v) { T('koerper', { v: .25 + .45 * v }); }, ko() { T('schlag_f', { v: .8, rate: .86 }); }, hurt() { T('schlag_m', { v: .46, rate: .9 }); },
        hupe(v, pan) { const w = v === undefined ? 1 : v; T(zf() < .24 ? 'hupelang' : 'hupekurz', { v: .34 * w, pan, aussen: true, streu: .09, tp: 1400 + 7000 * w }); },
        autoAlarm(v, pan) { for (const b of [0, .46]) T('hupekurz3', { v: v * 4, pan, aussen: true, bei: b, streu: 0 }); }, motor(v, pan) { T('quietsch', { v: v * 3, pan, aussen: true }); T('motorhoch', { v: v * 4, pan, aussen: true, rate: .8, lang: 1.6 }); },
        crash(v, pan) { T('krach', { v: klemm(v * 5, 0, .95), pan, aussen: true }); }, blech(v) { T('blech', { v: klemm(v * 4, 0, .7) }); T('koerper', { v: klemm(v * 2, 0, .4), rate: 1.2 }); }, glas(v) { T('glas', { v: klemm(v * 5, 0, .8) }); }, autotuer(v, auf) { T(auf ? 'tuerauf' : 'tuerzu', { v: klemm(v * 5, 0, .6) }); },
        rauferei(v, pan) { T('schlag_l', { v: v * 4, pan, aussen: true, tp: 1800 }); }, bruch(k) { alt.bruch(k); T('koerper', { v: .4 * k, rate: .8 }); T('krach0', { v: .14 * k, lang: .7 }); }, boss(s) { alt.boss(s); T('wucht', { v: .7 }); }, symTreff(v) { alt.symTreff(v); T('schlag_s', { v: .4 + .35 * v, rate: .82 }); }, symBoden() { alt.symBoden(); T('wucht', { v: .8 }); },
        sirene() { /* laeuft als dauernde Stimme, siehe welt() */ },
        fahrMotor(an, dreh, gas, rutsch) {
          if (!an) return; const d = klemm(dreh, 0, 1), last = .40 + .60 * gas, leer = klemm(1.15 - d * 2.6, 0, 1), hoch = klemm((d - .42) * 2.2, 0, 1), mitte = klemm(1 - Math.abs(d - .42) * 2, 0, 1);
          K.dauer('ich0', 'motorleer', .42 * leer * (.7 + .3 * gas), 0, .92 + d * 1.25, 5200, false); K.dauer('ich1', 'motorfahrt', .40 * mitte * last, 0, .66 + d * .78, 3600 + 5000 * gas, false); K.dauer('ich2', 'motorhoch', .36 * hoch * last, 0, .58 + d * .52, 3000 + 7000 * gas, false); K.dauer('ichr', 'rollen', .30 * d * d, 0, .8 + d * .7, 1500 + 3500 * d, false);
          if (rutsch > .05) K.dauer('ichq', 'quietschdauer', .34 * klemm(rutsch * 1.4, 0, 1), 0, .88 + .2 * rutsch, 7000, false); if (rutsch > .55 && uhr > kratzen) { kratzen = uhr + 1.6; T('quietsch', { v: .22 * rutsch }); }
        } };
      if (alt.fahrMotor) alt.fahrMotor(0, 0, 0, 0); Object.assign(S, neu, { ton: K.ton, dauer: K.dauer });
    }

    /* ================= Die Stadt um den Helden ================= */
    const wagen = new WeakMap(), _l = [], KLASSE = { bus: 1, lkw: 1, muell: 1, laster: 1, feuerwehr: 1, transporter: 1 }; let weltT = 0;
    function welt(dt) {
      if ((weltT -= dt) > 0) return; const d0 = .05 - weltT; weltT = .05; const p = o.ohr(), drin = o.drin ? o.drin() : false; _l.length = 0; let sum = 0, quer = 0; const autos = o.autos();
      for (const c of autos) {
        if (c.aus || !c.mesh || c === o.meins()) continue; const m = c.mesh.position, dx = m.x - p.x, dy = m.y - p.y, dz = m.z - p.z, d = Math.hypot(dx, dy, dz); if (c.sirene && d < 210) sirene(c, d, dx, dz, m, d0); if (d > 62) continue; const v = c.tempoJetzt || Math.hypot(c.vx || 0, c.vz || 0) || 0; let w = wagen.get(c); if (!w) { wagen.set(c, w = { id: 'auto' + (wagen.n = (wagen.n || 0) + 1), f: .88 + zf() * .28, v, d, cd: 0 }); }
        const nah = 1 / (1 + (d / 7) * (d / 7)), dv = (w.v - v) / d0; w.doppler = klemm(1 + (w.d - d) / d0 / 340, .93, 1.07); w.weg = (w.weg || 0) * .8 + Math.max(0, dv) * .2; w.cd -= d0; const schwer = c.typ && KLASSE[c.typ.art];
        if (w.cd <= 0 && d < 34) { if (w.weg > 7.5 && v > 1.5) { w.cd = 7; K.ton('quietsch', { v: .16 * nah + .02, pan: o.pan(dx, dz), aussen: true, rate: .95 + zf() * .2, tp: 5200 }); } else if (schwer && w.v > .8 && v <= .8) { w.cd = 9; K.ton('luftbremse', { v: .30 * nah + .02, pan: o.pan(dx, dz), aussen: true }); } } w.v = v; w.d = d; w.wert = nah * (.35 + Math.min(1, v / 11)) * (schwer ? 1.5 : 1); if (v > .4 || d < 9) { w.pan = o.pan(dx, dz); w.nah = nah; w.schwer = schwer; _l.push(w); } sum += nah * Math.min(1, v / 12); quer += o.pan(dx, dz) * nah * Math.min(1, v / 12);
      }
      _l.sort((a, b) => b.wert - a.wert); for (let i = 0; i < Math.min(5, _l.length); i++) { const w = _l[i], u = Math.min(1, w.v / 13); K.dauer(w.id, w.schwer ? 'diesel' : u > .5 ? 'motorfahrt' : 'motorleer', w.nah * (.24 + .50 * u) * (w.schwer ? 1.35 : 1), w.pan, w.f * (w.schwer ? .82 + .5 * u : u > .5 ? .62 + .4 * u : .95 + .8 * u) * w.doppler, 700 + 5200 * w.nah + 900 * u); }
      if (sum > .01) K.dauer('rollen', 'rollen', Math.min(.55, .52 * sum), klemm(quer / Math.max(.05, sum), -.8, .8), .9 + .25 * Math.min(1, sum), 900 + 3200 * Math.min(1, sum));
      const L = o.lage(); if (eigene.strasse) K.dauer('strasse', 'strasse', (.15 + .17 * L.verkehr) * (1 - .45 * L.nacht) * (1 - .62 * L.oben) * (1 - .92 * L.unten), 0, 1, 900 + 9000 * (1 - L.oben) * (1 - .6 * L.nacht));
      const n = o.leute(); if (n > 2 && !drin) K.dauer('menge', 'menge', Math.min(.12, (n - 2) * .012) * (1 - L.oben), 0, 1, 3200);
    }
    /* Sirene: langes Heulen, dazwischen das schnelle Jaulen, mit Doppler */
    const sir = new WeakMap();
    function sirene(c, d, dx, dz, m, d0) {
      let w = sir.get(c); if (!w) sir.set(c, w = { id: 'sir' + (sir.n = (sir.n || 0) + 1), t: 2 + zf() * 5, lang: true, d }); if ((w.t -= d0) <= 0) { w.lang = !w.lang; w.t = w.lang ? 6 + zf() * 5 : 3 + zf() * 2.5; } const rtw = c.typ && (c.typ.art === 'rtw' || c.typ.art === 'ems' || c.typ.art === 'feuerwehr'), k = klemm(1 - d / 210, 0, 1), dop = klemm(1 + (w.d - d) / d0 / 300, .92, 1.08); w.d = d; w.dop = (w.dop || 1) * .8 + dop * .2;
      K.dauer(w.id, w.lang ? 'sirenelang' : 'sireneschnell', .52 * k * k * k + .03 * k, o.pan(dx, dz), (rtw ? .84 : 1) * w.dop, 700 + 7000 * k * k);
    }
    K.takt = function (dt) {
      if (!K.da) return; uhr += dt; welt(dt); for (const [id, s] of K.stimmen) if (uhr - s.uhr > .28) { weg(s, .3); K.stimmen.delete(id); }
    };
    /* Pause und Tab im Hintergrund: alles Dauernde aus, es kommt von selbst wieder. */
    K.still = function () { for (const [id, s] of K.stimmen) { weg(s, .12); K.stimmen.delete(id); } };
    return K;
  };
})();
