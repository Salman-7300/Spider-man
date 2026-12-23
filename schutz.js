/* ======================= Grafikschutz =======================
   Verliert der Browser die Verbindung zur Grafikkarte, bleibt das Bild
   weiss, waehrend das Spiel weiterlaeuft. Dann passiert ab jetzt dreierlei:
     1. eine klare Meldung statt eines weissen Bildes
     2. die Grafik wird fuer die naechsten Starts sparsamer
        Stufe 1: ohne Bildaufbereitung und Schatten
        Stufe 2: dazu die alte, leichtere Karte
     3. kommt die Verbindung von selbst zurueck, geht es weiter
   Wer in den Einstellungen wieder "Hoch" oder "Ultra" waehlt, hebt das auf.
   ?sicher=0 setzt es ebenfalls zurueck. */
(function () {
  'use strict';
  /* "2": Die alten Stufen stammen aus der Zeit vor tempo.js und verfallen. */
  const NAME = 'webhero_grafikschutz2', FEHLER = 'webhero_grafikfehler', BEGINN = Date.now();
  try { localStorage.removeItem('webhero_grafikschutz'); } catch (e) {}
  const lies = () => { try { return Math.max(0, Math.min(2, +localStorage.getItem(NAME) || 0)); } catch (e) { return 0; } };
  const schreib = (v) => { try { v ? localStorage.setItem(NAME, String(v)) : localStorage.removeItem(NAME); } catch (e) {} };
  if (/[?&]sicher=0(?:&|$)/.test(location.search)) schreib(0);
  const S = window.CITY_SCHUTZ = { stufe: lies(), verloren: false, zurueck() { S.stufe = 0; schreib(0); } };
  if (S.stufe >= 2) window.__WEBHERO_NEWYORK_ALT = true;
  let feld = null;
  function zeige(titel, text, klein) {
    if (!feld) {
      feld = document.createElement('div'); feld.id = 'grafikWeg'; feld.setAttribute('role', 'alert');
      feld.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:#0b1420;color:#eaf2fb;font:17px/1.5 Inter,Segoe UI,Arial,sans-serif;text-align:center;cursor:default';
      feld.innerHTML = '<b style="font-size:26px"></b><span style="max-width:560px"></span><button style="font:600 17px Inter,Segoe UI,Arial,sans-serif;padding:12px 26px;border:0;border-radius:6px;background:#ff7a59;color:#111;cursor:pointer">Spiel neu laden</button><small style="opacity:.55;max-width:640px;font-size:13px"></small>';
      feld.querySelector('button').addEventListener('click', () => location.reload());
      document.body.appendChild(feld);
    }
    feld.children[0].textContent = titel; feld.children[1].textContent = text; feld.children[3].textContent = klein || ''; feld.style.display = 'flex';
    if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) {}
  }
  S.zeige = zeige;
  /* o: { vorher() sichert den Spielstand, wieder() nach der Rueckkehr } */
  S.wache = function (canvas, o) {
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault(); S.verloren = true; S.stufe = Math.min(2, S.stufe + 1); schreib(S.stufe);
      try { o.vorher(); } catch (x) {}
let wo = ''; try { wo = o.lage ? o.lage() : ''; } catch (x) {}
      const bericht = (S.karte || 'unbekannte Karte') + ' · nach ' + Math.round((Date.now() - BEGINN) / 1000) + ' s · ' + wo;
      try { localStorage.setItem(FEHLER, JSON.stringify({ wann: new Date().toISOString(), bericht })); } catch (x) {}
      zeige('Die Grafikkarte hat kurz ausgesetzt', 'Dein Spielstand ist gesichert. Lade das Spiel neu, dann startet es mit sparsamer Grafik. Bleibt das Bild danach weg, hat der Browser die Grafikkarte gesperrt: Öffne dann in Chrome die Adresse chrome://restart.', bericht);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      S.verloren = false; if (feld) feld.style.display = 'none'; try { o.wieder(); } catch (x) {}
    });
  };
})();
