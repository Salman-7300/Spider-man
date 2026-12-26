/* ===================== Funk und Takt der Einsaetze =====================
   Zwei Dinge gehoeren zusammen:
     Ruhe  Zwischen zwei Sachen, die Aufmerksamkeit wollen, liegt eine
           gemeinsame Pause. Auftraege und Stadt-Ereignisse zaehlen beide
           hinein, vorher hatte jedes seine eigene Uhr.
     Funk  Alles, was laenger dauert (Fahrauftraege, Rennen), kommt als
           Anfrage. J nimmt an, wer nichts tut, sagt nichts zu.
   window.CITY_FUNK(o) -> { takt, bereit, dran, biete, taste, ... } */
(function () {
  'use strict';
  /* mal = Faktor auf die Pause von 60 bis 90 Sekunden */
  const MENGE = {
    selten: { name: 'Selten', text: 'zwei bis drei Minuten Ruhe dazwischen', mal: 2 },
    normal: { name: 'Normal', text: 'etwa eine Minute Ruhe dazwischen', mal: 1 },
    viel: { name: 'Viel', text: 'fast immer ist etwas los', mal: .3 },
  };
  window.CITY_FUNK = function (o) {
    const F = { an: null, seit: 0, kampfT: 0, kurz: false, soll: 30, wer: null, werT: 0, statistik: { ruhe: 0, betrieb: 0, laengste: 0, geboten: 0, angenommen: 0, still: 0 } };
    const zf = o.zufall, menge = () => MENGE[o.menge()] || MENGE.normal; let el = null;
    const neuesSoll = () => { F.soll = (60 + 30 * zf()) * menge().mal * (F.kurz ? .65 : 1); F.kurz = false; F.wer = null; F.werT = 0; };
    F.neuesSoll = neuesSoll;
    /* Laeuft gerade etwas? Jedes Ende beginnt die Pause von vorn. */
    F.takt = (dt) => {
      if (F.an) { F.an.t -= dt; if (el) el.style.setProperty('--u', Math.max(0, F.an.t / F.an.dauer).toFixed(3)); if (F.an.t <= 0 || o.nein()) { F.kurz = true; weg(); } }
      if (o.pausiert()) return;                                        // drinnen, in der Base, im Film: die Uhr steht
      /* Eine kurze Rempelei haelt die Uhr nur an, erst eine richtige Schlaegerei
         stellt sie zurueck. Wer etwas liegen laesst (kurz), bekommt frueher
         etwas anderes angeboten. */
      const k = o.kampf(); F.kampfT = k ? F.kampfT + dt : 0; const b = !!F.an || o.betrieb() || F.kampfT > 8; if (k && !b) return;
      if (b) { if (F.seit > 0) { F.statistik.laengste = Math.max(F.statistik.laengste, F.seit); neuesSoll(); } F.seit = 0; F.statistik.betrieb += dt; }
      else { F.seit += dt; F.statistik.ruhe += dt; if (F.seit >= F.soll) { if (!F.wer) F.wer = zf() < .5 ? 'stadt' : 'auftrag'; F.werT += dt; } }
    };
    /* Wer nach der Pause drankommt, wird gelost. Findet er nichts, darf der andere auch. */
    F.bereit = (wer) => F.seit >= F.soll && (F.wer === wer || F.werT > 12);
    F.dran = () => F.seit >= F.soll;
    /* Ein Ereignis ist irgendwo angelaufen. Wird es bemerkt, beginnt die Pause
       danach von vorn. Bemerkt es keiner, kommt nach der halben Zeit etwas Neues. */
    F.angelaufen = () => { neuesSoll(); F.seit = F.soll * .5; };

    function weg() { F.an = null; if (el) el.className = ''; }
    F.weg = weg;
    F.biete = (a) => {
      if (F.an || o.nein()) return false; F.an = Object.assign({ dauer: 16 }, a); F.an.t = F.an.dauer; F.statistik.geboten++;
      if (typeof document === 'undefined') return true;
      if (!el) { el = document.createElement('div'); el.id = 'funk'; o.hud().appendChild(el); el.addEventListener('pointerdown', (e) => { if (!F.an) return; e.preventDefault(); e.stopPropagation(); nimm(); }); }
      el.innerHTML = '<div class="bild">' + a.zeichen + '</div><div class="wort"><small>Funk</small><b></b><span></span></div><div class="nimm">' + (o.touch() ? '<b>Annehmen</b>' : '<kbd>J</kbd> annehmen') + '</div><i></i>';
      el.querySelector('.wort b').textContent = a.titel; el.querySelector('.wort span').textContent = a.text; el.className = 'da'; o.klang(); return true;
    };
    function nimm() { const a = F.an; if (!a) return false; weg(); if (a.tun() === false) { o.melde('Der Einsatz hat sich gerade erledigt'); return true; } F.statistik.angenommen++; return true; }
    F.nimm = nimm;
    F.taste = () => F.an ? nimm() : false;
    F.MENGE = MENGE; return F;
  };
  window.CITY_FUNK.MENGE = MENGE;
})();
