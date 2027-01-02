/* ======================= Controller und Handy 3.14 =======================
   Bis 3.13 konnte man mit dem Controller weder den Helden wechseln noch sich
   verwandeln, und kein Menue liess sich damit bedienen. Auf dem Handy standen
   ueber zwanzig Knoepfe gleichzeitig auf dem Bild.

   Controller
     View/Share tippen   handeln (wie bisher)
     View/Share halten   Schnellwahl: A wechseln, B Duo, X verwandeln, Y Baum,
                         Steuerkreuz fuer Foto, Auftrag, Hilfe, Radio
     im Menue            Steuerkreuz oder Stick wandert, A waehlt, B schliesst,
                         LB/RB blaettern, links/rechts stellt Regler
   Handy
     Es bleibt stehen, was man immer braucht. Der Rest kommt, wenn er passt
     (Gleiten in der Luft, Klettern an der Wand, Wurf im Kampf) oder ueber "Mehr".

   window.CITY_STEUERUNG314(o) -> { pad(k, achse, dt, kennung), name(i), wahl, mehr, lage(id) }
   Pruefungen: tools/test-steuerung314.cjs */
(function (root) {
  'use strict';
  const XBOX = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menü', 10: 'L3', 11: 'R3', 12: '↑', 13: '↓', 14: '←', 15: '→' };
  const PS = { ...XBOX, 0: '✕', 1: '○', 2: '□', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'Share', 9: 'Options' };
  const STIL = `.pad314{outline:3px solid #7ad0ff!important;outline-offset:3px;border-radius:6px}
#wahl314{position:fixed;left:50%;bottom:92px;transform:translate(-50%,14px);z-index:33;display:grid;grid-template-columns:1fr 1fr;gap:4px 22px;padding:14px 20px;background:rgba(8,12,19,.93);border-radius:12px;color:#eef3f8;font:600 14px/1.25 system-ui,sans-serif;opacity:0;transition:.16s;pointer-events:none;zoom:var(--hudm,1)}
#wahl314.da{opacity:1;transform:translate(-50%,0)}
#wahl314 div{display:flex;gap:11px;align-items:center;min-width:196px;padding:5px 0}#wahl314 div.aus{opacity:.42}
#wahl314 kbd{flex:none;min-width:27px;height:27px;display:grid;place-items:center;border-radius:14px;background:#243042;font:800 13px/1 system-ui,sans-serif;color:#fff;padding:0 5px}
#wahl314 span{display:block;font-weight:500;font-size:12px;color:#a9b6c5}`;
  root.CITY_STEUERUNG314 = function (o) {
    const S = { wahl: false, mehr: 0, menue: null }, vor = {}; let altF = null, zielNr = 0, namen = XBOX, zeit = 0, viewT = -1, feld = null, wieder = 0, ziel = null, stilDa = false;
    const doc = typeof document === 'undefined' ? null : document;
    function stil() { if (stilDa || !doc) return; stilDa = true; const s = doc.createElement('style'); s.textContent = STIL; doc.head.appendChild(s); }
    S.name = (i) => namen[i] || String(i);
    const sichtbar = (e) => { if (!e || e.hidden || e.disabled) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const c = root.getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > .05; };
    /* Das oberste offene Fenster. Das Startbild zaehlt nur, wenn sonst nichts offen ist. */
    function fenster() { if (!doc) return null; const l = [...doc.querySelectorAll('[role=dialog],.menu-modal,#thilfe')].filter((e) => sichtbar(e) && e.id !== 'overlay' && !(e.parentElement && e.parentElement.closest('[role=dialog]'))); if (l.length) return l[l.length - 1]; const a = doc.getElementById('overlay'); return sichtbar(a) ? a : null; }
    const punkte = (f) => [...f.querySelectorAll('button,input,select,a[href],[role=button],[role=tab],[tabindex]:not([tabindex="-1"])')].filter((e) => sichtbar(e) && !e.closest('[hidden]'));
    /** Der naechste Punkt in eine Richtung: was genau in der Richtung liegt, geht vor */
    S.naechster = function (r, liste, dx, dy) {
      const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; let b = null, bw = 1e9;
      for (const e of liste) { const q = e.r, u = (q.left + q.right) / 2 - x, v = (q.top + q.bottom) / 2 - y, vorn = u * dx + v * dy, quer = Math.abs(u * dy) + Math.abs(v * dx), breit = dx ? (q.bottom - q.top + r.bottom - r.top) / 2 : (q.right - q.left + r.right - r.left) / 2; if (vorn < 4) continue; const w = vorn + Math.max(0, quer - breit * .5) * 2.6 + quer * .12; if (w < bw) { bw = w; b = e; } } return b;
    };
    function zeige(e) { if (ziel && ziel !== e) ziel.classList.remove('pad314'); ziel = e; if (!e) return; { const f = fenster(); if (f) zielNr = punkte(f).indexOf(e); } stil(); e.classList.add('pad314'); try { e.focus({ preventScroll: true }); } catch (x) { /* nicht fokussierbar */ } if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    function gehe(f, dx, dy) { const l = punkte(f); if (!l.length) return; if (!ziel || !l.includes(ziel)) { zeige(l.includes(doc.activeElement) ? doc.activeElement : l[0]); return; } const b = S.naechster(ziel.getBoundingClientRect(), l.filter((e) => e !== ziel).map((e) => ({ e, r: e.getBoundingClientRect() })), dx, dy); if (b) zeige(b.e); else if (dy) { const i = l.indexOf(ziel) + dy; if (l[i]) zeige(l[i]); } }
    const melde = (e, n) => e.dispatchEvent(new root.Event(n, { bubbles: true }));
    function regler(e, d) { if (!e) return false; if (e.type === 'range') { const s = Math.max(+e.step || 1, (+e.max - +e.min) / 20); e.value = Math.max(+e.min, Math.min(+e.max, +e.value + d * s)); melde(e, 'input'); melde(e, 'change'); return true; } if (e.tagName === 'SELECT') { const i = e.selectedIndex + d; if (i >= 0 && i < e.options.length) { e.selectedIndex = i; melde(e, 'input'); melde(e, 'change'); } return true; } return false; }
    function blaettern(f, d) { const l = [...f.querySelectorAll('[role=tab]')].filter(sichtbar); if (!l.length) return; const i = l.findIndex((e) => e.getAttribute('aria-selected') === 'true'), q = l[(i + d + l.length) % l.length]; q.click(); zeige(q); }
    /* ---------- Schnellwahl ---------- */
    function malWahl() { if (!doc) return; stil(); if (!feld) { feld = doc.createElement('div'); feld.id = 'wahl314'; (doc.getElementById('hud') || doc.body).appendChild(feld); } feld.replaceChildren(...o.wahl().map((e) => { const d = doc.createElement('div'), k = doc.createElement('kbd'), t = doc.createElement('b'), u = doc.createElement('span'); k.textContent = S.name(e.k); t.textContent = e.t; u.textContent = e.u || ''; t.appendChild(u); d.append(k, t); if (!e.geht) d.className = 'aus'; return d; })); void feld.offsetWidth; feld.classList.add('da'); }
    function wahlZu() { S.wahl = false; if (feld) feld.classList.remove('da'); }
    /** Je Bild. k(i) gedrueckt, achse(i) -1..1. Liefert true, wenn das Spiel diese Eingabe nicht bekommen soll. */
    S.pad = function (k, achse, dt, kennung) {
      if (kennung !== undefined) namen = /sony|dualsense|dualshock|054c|playstation/i.test(kennung) ? PS : XBOX; zeit += dt; const neu = (i) => k(i) && !vor[i], f = fenster(); let weg = false; S.menue = f;
      if (f) {
        weg = true; if (S.wahl) wahlZu(); viewT = -1; const x = Math.abs(achse(0)) > .55 ? Math.sign(achse(0)) : k(15) ? 1 : k(14) ? -1 : 0, y = Math.abs(achse(1)) > .55 ? Math.sign(achse(1)) : k(13) ? 1 : k(12) ? -1 : 0;
        if (!x && !y) wieder = 0; else if (wieder <= 0) { wieder = S.hielt ? .12 : .34; S.hielt = true; if (y) gehe(f, 0, y); else if (!regler(ziel && f.contains(ziel) ? ziel : null, x)) gehe(f, x, 0); } else wieder -= dt; if (!x && !y) S.hielt = false;
        if (!ziel || !f.contains(ziel) || !sichtbar(ziel)) { const l = punkte(f); zeige(l.includes(doc.activeElement) ? doc.activeElement : l.find((e) => e.id === 'clickmsg') || (f === altF ? l[Math.min(Math.max(0, zielNr), l.length - 1)] : l[0]) || null); } altF = f;
        if (neu(0) && ziel) { const z = ziel; if (o.klick) o.klick(z); else z.click(); } if (neu(4)) blaettern(f, -1); if (neu(5)) blaettern(f, 1);
        if ((neu(1) || neu(9)) && f.id !== 'overlay') { const e = new root.KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }); doc.dispatchEvent(e); const z = fenster(); if (z === f) { const q = f.querySelector('[data-close],.zu,#thilfeZu'); if (q) q.click(); } if (S.ausSpiel && o.zurueck) { const n = fenster(); if (!n || n.id === 'overlay') { S.ausSpiel = false; o.zurueck(); } } } else if (neu(9) && f.id === 'overlay' && o.klick) { const q = doc.getElementById('clickmsg'); if (q) o.klick(q); }
      } else {
        if (ziel) { ziel.classList.remove('pad314'); ziel = null; }
        S.ausSpiel = o.spielt();
        if (o.spielt()) {
          if (neu(8)) viewT = 0; if (viewT >= 0 && k(8)) { viewT += dt; if (viewT > .28 && !S.wahl) { S.wahl = true; malWahl(); } }
          if (viewT >= 0 && !k(8)) { if (!S.wahl) o.handeln(); viewT = -1; wahlZu(); }
          if (S.wahl) { weg = true; for (const e of o.wahl()) if (neu(e.k)) { if (e.geht) { e.tun(); if (!o.spielt()) { viewT = -1; wahlZu(); } else malWahl(); } else if (o.nein) o.nein(e); } }
        } else if (S.wahl) wahlZu();
      }
      for (let i = 0; i < 17; i++) vor[i] = k(i); return weg;
    };
    /* ---------- Handy ---------- */
    S.takt = function (dt) { if (S.mehr > 0) S.mehr -= dt; };
    /** Soll dieser Knopf jetzt da sein? undefined: immer */
    S.lage = function (id) { if (S.mehr > 0) return true; const l = o.lagen && o.lagen[id]; return l ? !!l() : true; };
    return S;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CITY_STEUERUNG314;
})(typeof window !== 'undefined' ? window : globalThis);
