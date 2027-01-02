/* ======================= Meldungen am Rand 3.14 =======================
   Bis 3.13 standen Levelaufstieg, neuer Held, freie Punkte und Pruefungen in der
   Bildmitte, oft uebereinander und mitten im Kampf. Jetzt gibt es eine Schlange:
   eine Karte nach der anderen, rechts unter der Karte der Stadt, und im Kampf
   wartet alles. Die City Swing News zeigen hier ihre Bilder.

   window.CITY_MELDUNG314(o) -> { melde(m), takt(dt), leeren(), an, warten }
     o.ruhig()  true: nichts los, Karten duerfen kommen
     m: { art, rang, farbe, klein, titel, text, hinweis, bilder, dauer, ton }
        art     gleiche Art ersetzt die wartende Karte (Level 4 nach Level 3)
        bilder  [canvas, ...] 16:9, laufen nacheinander durch
   Pruefungen: tools/test-meldung314.cjs */
(function (root) {
  'use strict';
  const STIL = `#meldung314{position:fixed;right:18px;top:246px;width:312px;z-index:30;pointer-events:none;zoom:var(--hudm,1);font-family:system-ui,sans-serif;color:#eef3f8}
#meldung314 .karte{position:relative;background:rgba(8,12,19,.9);border-radius:10px;border-left:4px solid var(--mf,#ffa63d);overflow:hidden;transform:translateX(calc(100% + 30px));opacity:0;transition:transform .42s cubic-bezier(.2,.8,.25,1),opacity .3s}
#meldung314 .karte.da{transform:none;opacity:1}
#meldung314 canvas{display:block;width:100%;aspect-ratio:16/9;background:#10151d}
#meldung314 .kopf{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 14px 0;font-size:12.5px;font-weight:700;color:var(--mf,#ffa63d)}
#meldung314 .news .kopf{position:absolute;left:0;right:0;top:0;padding:9px 11px;color:#fff;text-shadow:0 1px 5px #000c;background:linear-gradient(180deg,rgba(5,8,13,.75),rgba(5,8,13,0))}
#meldung314 .kopf i{font-style:normal;padding:3px 8px;border-radius:4px;background:var(--mf,#ffa63d);color:#0a0d12;text-shadow:none;font-weight:800;font-size:11.5px}
#meldung314 b{display:block;padding:5px 14px 0;font-weight:800;font-size:17px;line-height:1.22}
#meldung314 p{margin:0;padding:4px 14px 0;font-size:13.5px;line-height:1.34;color:#c6d0dc}
#meldung314 em{display:block;padding:6px 14px 0;font-style:normal;font-size:12.5px;color:#9aa8b8}
#meldung314 .karte::after{content:'';display:block;height:12px}
/* Handy: schmal und oben in der Mitte, dort liegt kein Knopf */
body.touch #meldung314{left:50%;right:auto;top:calc(6px + env(safe-area-inset-top,0px));width:min(340px,44vw);margin-left:max(-170px,-22vw)}
body.touch #meldung314 .karte{transform:translateY(calc(-100% - 20px))}body.touch #meldung314 .karte.da{transform:none}
body.touch #meldung314 b{font-size:13.5px;padding-top:2px}body.touch #meldung314 p{font-size:11.5px;padding-top:2px}body.touch #meldung314 em{display:none}body.touch #meldung314 .kopf{font-size:11px;padding-top:6px}body.touch #meldung314 .karte::after{height:8px}
body.touch #meldung314 .news{display:grid;grid-template-columns:118px 1fr;align-items:start}body.touch #meldung314 .news canvas{grid-column:1;grid-row:1/5;height:100%;aspect-ratio:auto;object-fit:cover}body.touch #meldung314 .news .kopf{position:static;grid-column:2;background:none;color:var(--mf);padding:6px 10px 0}body.touch #meldung314 .news b,body.touch #meldung314 .news p{grid-column:2;padding-left:10px;padding-right:8px}
@media (prefers-reduced-motion:reduce){#meldung314 .karte{transition:opacity .2s;transform:none}}`;
  root.CITY_MELDUNG314 = function (o) {
    const S = { an: null, warten: [], gezeigt: 0 }; let wurzel = null, karte = null, stille = 0, rausT = 0, bildT = 0, bildNr = 0, flaeche = null;
    const esc = (t) => String(t === undefined || t === null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    function dom() {
      if (wurzel || typeof document === 'undefined') return wurzel; const s = document.createElement('style'); s.textContent = STIL; document.head.appendChild(s);
      wurzel = document.createElement('div'); wurzel.id = 'meldung314'; wurzel.setAttribute('role', 'status'); wurzel.setAttribute('aria-live', 'polite'); (document.getElementById('hud') || document.body).appendChild(wurzel); return wurzel;
    }
    S.melde = function (m) {
      if (!m || !m.titel) return false; const e = Object.assign({ art: 'info', rang: 1, dauer: 5.5 }, m), i = S.warten.findIndex((q) => q.art === e.art && (q.art !== 'news' || S.warten.filter((x) => x.art === 'news').length > 1));
      if (i >= 0) S.warten.splice(i, 1); S.warten.push(e); S.warten.sort((a, b) => b.rang - a.rang); if (S.warten.length > 5) S.warten.length = 5; return true;
    };
    function malBild(nr, misch) {
      const l = S.an && S.an.bilder; if (!l || !l.length || !flaeche) return; const c = flaeche.getContext('2d'), a = l[nr % l.length], b = l[(nr + 1) % l.length], k = 1 + .05 * Math.min(1, bildT / 2.4);
      const zeig = (q, d, z) => { c.globalAlpha = d; const w = flaeche.width * z, h = flaeche.height * z; try { c.drawImage(q, (flaeche.width - w) / 2, (flaeche.height - h) / 2, w, h); } catch (e) { /* Bild noch nicht da */ } }; zeig(a, 1, k); if (misch > 0 && l.length > 1) zeig(b, misch, 1); c.globalAlpha = 1;
    }
    function zeige(m) {
      S.an = m; m.t = m.dauer; S.gezeigt++; bildT = 0; bildNr = 0; flaeche = null; if (m.ton) m.ton(); if (m.da) m.da(); if (!dom()) return; if (karte) karte.remove(); karte = document.createElement('div'); karte.className = 'karte' + (m.art === 'news' ? ' news' : ''); karte.style.setProperty('--mf', m.farbe || '#ffa63d');
      karte.innerHTML = '<div class="kopf"><span>' + esc(m.klein || '') + '</span>' + (m.marke ? '<i>' + esc(m.marke) + '</i>' : '') + '</div><b>' + esc(m.titel) + '</b>' + (m.text ? '<p>' + esc(m.text) + '</p>' : '') + (m.hinweis ? '<em>' + esc(typeof m.hinweis === 'function' ? m.hinweis() : m.hinweis) + '</em>' : '');
      if (m.bilder && m.bilder.length) { flaeche = document.createElement('canvas'); flaeche.width = 640; flaeche.height = 360; karte.insertBefore(flaeche, karte.firstChild); malBild(0, 0); }
      wurzel.appendChild(karte); void karte.offsetWidth; karte.classList.add('da');
    }
    function raus() { if (!S.an) return; S.an = null; rausT = .55; if (karte) karte.classList.remove('da'); }
    S.takt = function (dt) {
      const ruhig = !o.ruhig || o.ruhig(); stille = ruhig ? stille + dt : 0; if (rausT > 0) { rausT -= dt; if (rausT <= 0 && karte && !S.an) { karte.remove(); karte = null; } return; }
      if (S.an) {
        const m = S.an; m.t -= dt; if (flaeche && m.bilder.length > 1) { bildT += dt; if (bildT > 2.4) { bildT -= 2.4; bildNr++; } malBild(bildNr, Math.max(0, (bildT - 2.0) / .4)); }
        /* Faengt ein Kampf an, verschwindet die Karte. War sie kaum zu sehen, kommt sie spaeter noch einmal */
        if (m.t <= 0) raus(); else if (!ruhig) { const frueh = m.dauer - m.t < 2.2; raus(); if (frueh && !m.nochmal) { m.nochmal = true; S.warten.unshift(m); } }
        return;
      }
      if (S.warten.length && stille > 1.4) zeige(S.warten.shift());
    };
    S.leeren = function () { S.warten.length = 0; raus(); };
    return S;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CITY_MELDUNG314;
})(typeof window !== 'undefined' ? window : globalThis);
