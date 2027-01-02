/* ======================= Die ersten Minuten =======================
   Spielbarer Einstieg direkt nach dem Vorspann: laufen, schwingen, schlagen,
   ausweichen. Immer genau eine Aufgabe, der Haken kommt von selbst, und beim
   ersten Ausweichen haelt die Zeit fast an, bis die richtige Taste gedrueckt ist.
   Enter beendet den Einstieg jederzeit.

   window.CITY_ERSTE(o) -> { start(), takt(dt), taste(code), ende(), an, schritt, SCHRITTE } */
(function () {
  'use strict';
  window.CITY_ERSTE = function (o) {
    const S = { an: false, i: 0, zaehler: { fertig: 0, abgebrochen: 0 } }, p = o.player, G = o.enemies, touch = () => o.touch(); let u = 0, stand = {}, dom = null, warte = 0, geredet = false;
    /* Gegner kommen erst, wenn der Held steht, und sie kommen neu, wenn er ihnen davonschwingt */
    const nah = (e) => !e.dead && G.includes(e) && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 42;
    function gang(z, n, dt) {
      if (z.gang) { if (z.gang.some(nah) || z.gang.every((e) => e.dead)) { z.fern = 0; return true; } if ((z.fern = (z.fern || 0) + dt) < 2.5) return true; z.gang = null; z.fern = 0; o.marke(null); }
      if (!p.onGround || p.state !== 'ground') return false; z.such = (z.such || 0) + dt; if (z.such < .4) return false; z.gang = o.gegner(n); z.fehl = (z.fehl || 0) + (z.gang ? 0 : 1); z.such = z.gang ? 0 : -1; if (!z.gang) return z.fehl > 6 ? null : false;
      z.hp = z.gang.map((e) => e.hp); for (const e of z.gang) e.attackCd = 1.4; return true;
    }
    const kb = (t) => '<kbd>' + t + '</kbd>';
    S.SCHRITTE = [
      { id: 'laufen', titel: 'Beine vertreten', text: () => touch() ? 'Mit dem linken Daumen laufen, rechts umschauen.' : kb('W') + kb('A') + kb('S') + kb('D') + ' laufen, mit der Maus umschauen.', ziel: 9, takt: (dt, z) => { if (p.onGround) z.n += Math.hypot(p.vel.x, p.vel.z) * dt; } },
      { id: 'schwingen', titel: 'Schwingen', text: () => touch() ? 'SCHWUNG halten. Am tiefsten Punkt trägt es dich nach vorn, oben loslassen.' : 'Rechte Maustaste halten. Unten holst du Tempo, oben loslassen und neu greifen.', sagt: 'Also los. Einmal um den Block.', ziel: 90,
        takt: (dt, z) => { if (p.state === 'swing') z.n += Math.hypot(p.vel.x, p.vel.z) * dt; } },
      { id: 'schlagen', titel: 'Zuschlagen', text: () => touch() ? 'Lauf zu den beiden und tippe SCHLAG. Mehrmals tippen ergibt eine Folge.' : 'Lauf zu den beiden. ' + kb('Linke Maus') + ' schlägt, ' + kb('F') + ' tritt. Mehrmals drücken ergibt eine Folge.', sagt: 'Da unten sucht jemand Streit. Na, den kann er haben.', ziel: 5,
        takt: (dt, z) => { const da = gang(z, 2, dt); if (da === null) { z.n = 5; return; } if (!da) return; z.gang.forEach((e, i) => { e.attackCd = Math.max(e.attackCd || 0, 1.2); const h = e.dead ? 0 : e.hp; if (h < z.hp[i] - .5) z.n++; z.hp[i] = h; if (!e.dead && z.n < 5 && e.hp < e.hpMax * .3) e.hp = e.hpMax * .3; }); if (z.gang.every((e) => e.dead)) z.n = 5; const e = z.gang.find(nah); o.marke(e ? e.pos : null); } },
      { id: 'ausweichen', titel: 'Ausweichen', text: () => 'Wenn über einem Gegner das Zeichen aufleuchtet: ' + (touch() ? 'AUSWEICHEN' : kb('Strg')) + '. Danach gleich zurückschlagen.', ziel: 2,
        rein: (z, alt) => { z.gang = (alt.gang || []).filter(nah); for (const e of z.gang) { e.hp = e.hpMax; e.attackCd = 1.4; } if (!z.gang.length) z.gang = null; z.war = false; },
        takt: (dt, z) => {
          const los = gang(z, 1, dt); if (los === null) { z.n = 2; return; } if (!los) return; const da = z.gang.filter(nah); if (!da.length) { if (z.gang.every((e) => e.dead)) z.gang = null; return; } o.marke(da[0].pos); for (const e of da) if (e.hp < e.hpMax * .25) e.hp = e.hpMax * .25;
          const droht = da.find((e) => (e.warnT > 0 && e.warnT < .34 || e.attack && !e.attack.hitDone) && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 3.2), weicht = p.dodgeT > 0; z.jetzt = !!droht && !weicht; if (droht) z.gefahr = .5; else z.gefahr = Math.max(0, (z.gefahr || 0) - dt);
          if (z.jetzt && z.n < 1) o.bremse(.12); if (weicht && !z.war && z.gefahr > 0) { z.n++; if (z.n === 1) o.sprich('Nicht getroffen. Schade, was?'); } z.war = weicht;
        } },
    ];
    function bau() { if (dom || typeof document === 'undefined') return dom; const e = document.createElement('div'); e.id = 'erste'; e.innerHTML = '<div class="kopf"><b></b><i></i></div><p></p><div class="balken"><span></span></div><em></em><strong>Jetzt!</strong>'; (document.getElementById('hud') || document.body).appendChild(e); const q = (s) => e.querySelector(s); return dom = { e, titel: q('b'), zahl: q('i'), text: q('p'), balken: q('span'), hin: q('em'), jetzt: q('strong') }; }
    function zeig(kl) { const d = bau(); if (!d) return; const s = S.SCHRITTE[S.i]; d.e.className = kl; if (!s) return; d.titel.textContent = s.titel; d.zahl.textContent = (S.i + 1) + ' von ' + S.SCHRITTE.length; d.text.innerHTML = s.text(); d.hin.textContent = touch() ? '' : 'Enter: Einstieg beenden'; d.balken.style.width = '0%'; }
    function rein(i) { const alt = stand; S.i = i; stand = { n: 0 }; geredet = false; const s = S.SCHRITTE[i]; if (s.rein) s.rein(stand, alt); zeig('an'); u = 0; }
    S.start = function () { if (S.an) return false; S.an = true; warte = 0; o.beginnt(); rein(0); return true; };
    S.ende = function (fertig) {
      if (!S.an) return; S.an = false; S.zaehler[fertig ? 'fertig' : 'abgebrochen']++; o.marke(null); if (dom) dom.e.className = ''; for (const e of stand.gang || []) if (!e.dead && !fertig) e.attackCd = 1; o.beendet(!!fertig);
    };
    S.taste = (code) => { if (!S.an || code !== 'Enter' || p.dead) return false; S.ende(false); return true; };
    S.takt = function (dt) {
      if (!S.an || !o.laeuft()) return; const s = S.SCHRITTE[S.i], d = bau(); u += dt;
      if (warte > 0) { warte -= dt; if (warte <= 0) { if (S.i + 1 < S.SCHRITTE.length) rein(S.i + 1); else { o.sprich('Läuft doch. Die Stadt gehört uns.'); S.ende(true); } } return; }
      if (s.sagt && !geredet && u > .5) { geredet = true; o.sprich(s.sagt); } s.takt(dt, stand); const a = Math.min(1, stand.n / s.ziel); if (d) { d.balken.style.width = (a * 100).toFixed(0) + '%'; d.jetzt.className = stand.jetzt ? 'an' : ''; }
      if (a >= 1) { o.marke(null); if (d) { d.e.className = 'an fertig'; d.jetzt.className = ''; } o.geschafft(); if (s.id === 'schwingen') o.sprich('So fühlt sich Fliegen an. Fast.'); warte = s.id === 'schwingen' ? 2.4 : 1.3; }
    };
    return S;
  };
})();
