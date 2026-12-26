/* ======================= Fotomodus =======================
   Taste O haelt die Stadt an. Dann: freie Kamera, Posen fuer den Helden und
   einen Partner, Filter, Tiefenunschaerfe, Tageszeit. Enter oder Klick macht
   das Bild und legt es als Datei ab. O oder Esc fuehrt zurueck, alles steht
   danach wieder genau wie vorher.

   window.CITY_FOTO(T, o) -> { start, ende, takt, taste, bild, an, FILTER, POSEN } */
(function () {
  'use strict';
  const FILTER = [['Ohne', 'none'], ['Kino', 'contrast(1.10) saturate(1.12) brightness(.98)'], ['Neon', 'contrast(1.12) saturate(1.55) hue-rotate(-8deg)'], ['Warm', 'sepia(.28) saturate(1.30) contrast(1.04)'], ['Kalt', 'saturate(.85) hue-rotate(10deg) brightness(1.04) contrast(1.05)'], ['Schwarzweiß', 'grayscale(1) contrast(1.22)'], ['Comic', 'contrast(1.45) saturate(1.75)'], ['Alt', 'sepia(.62) contrast(.94) brightness(1.04)']];
  const POSEN = [['Wie eben', null], ['Bereit', 'stand'], ['Lässig', 'gerade'], ['Landung', 'landet'], ['Auf dem Sprung', 'lauert'], ['Auf dem Knie', 'kniet'], ['Hocke', 'duckt'], ['Gruß', 'ruft'], ['Faust hoch', 'haken'], ['Faust vor', 'faust'], ['Ausholen', 'ausholt'], ['Deckung', 'schuetzt'], ['Sprung', 'springt'], ['Tritt', 'tritt']];
  const RAND = ['Ohne', 'Dunkler Rand', 'Kinobalken'], ZEIT = [['Wie jetzt', null], ['Morgenrot', .262], ['Vormittag', .40], ['Mittag', .5], ['Nachmittag', .66], ['Abendrot', .742], ['Nacht', .93]], UNSCH = [['Aus', 0], ['Leicht', .45], ['Mittel', .8], ['Stark', 1.25]];
  window.CITY_FOTO = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => v < a ? a : v > b ? b : v, S = { an: false, FILTER, POSEN, zaehler: { bilder: 0 } }, WEIT = 24; let W = null, zeile = 0, dom = null, st = null, ui = true;
    const p = o.player, REIHE = [
      { id: 'pose', name: 'Pose', l: () => POSEN.map((q) => q[0]) }, { id: 'dreh', name: 'Blickrichtung', l: () => null }, { id: 'partner', name: 'Partner', l: () => ['Allein'].concat(st.partner.map((q) => q.name)) }, { id: 'pPose', name: 'Pose des Partners', l: () => POSEN.slice(1).map((q) => q[0]), zeig: () => W.partner > 0 },
      { id: 'filter', name: 'Filter', l: () => FILTER.map((q) => q[0]) }, { id: 'unsch', name: 'Unschärfe', l: () => UNSCH.map((q) => q[0]), zeig: () => o.linse() }, { id: 'zeit', name: 'Tageszeit', l: () => ZEIT.map((q) => q[0]) }, { id: 'rand', name: 'Rand', l: () => RAND }, { id: 'zeichen', name: 'Schriftzug', l: () => ['Ohne', 'City Swing'] }];
    const reihen = () => REIHE.filter((r) => !r.zeig || r.zeig());

    /* ---- Skelett merken und zuruecksetzen ---- */
    const merke = (v) => { const l = []; v.root.traverse((k) => { if (k.isBone) l.push([k, k.position.clone(), k.quaternion.clone()]); }); return { l, p: v.root.position.clone(), q: v.root.quaternion.clone() }; };
    const zurueck = (v, m) => { for (const [k, a, q] of m.l) { k.position.copy(a); k.quaternion.copy(q); } v.root.position.copy(m.p); v.root.quaternion.copy(m.q); v.root.updateMatrixWorld(true); };
    function stelle() {
      const v = o.held(), R = o.haltung(), H = {}, P = POSEN[W.pose][1], y = st.blick + W.dreh * Math.PI / 12; for (const [, k] of POSEN) if (k && R[k]) H[k] = Object.assign({}, R[k], { kopf: R[k].kopf || R[k].k }); zurueck(v, st.skelett); if (P && H[P]) { v.root.rotation.set(0, y, 0); v.marionette(H[P], v.root.position, y, 1); } else if (W.dreh) { v.root.rotation.y += W.dreh * Math.PI / 12; } v.root.updateMatrixWorld(true); o.nachPose(y);
      const q = W.partner > 0 ? st.partner[W.partner - 1] : null; if (st.gast && (!q || st.gast.id !== q.id)) { st.gast.v.root.visible = false; st.gast = null; }
      if (q && !st.gast) { const f = o.figur(q.id); if (f) { st.gast = { id: q.id, v: f }; f.play && f.play('idle', { speed: 0, t: 0 }, .5); } else { st.wartet = q.id; o.hole(q.id); } }
      if (st.gast) { const f = st.gast.v, x = v.root.position.x + Math.cos(st.blick) * -1.15, z = v.root.position.z + Math.sin(st.blick) * 1.15, g = o.boden(x, z, v.root.position.y + 1), ort = V(x, Math.abs(g - v.root.position.y) < 1.5 ? g : v.root.position.y, z), Q = POSEN[W.pPose + 1][1]; f.root.visible = true; f.root.position.copy(ort); f.root.rotation.set(0, y, 0); f.marionette(H[Q] || H.stand, ort, y, 1); f.root.updateMatrixWorld(true); }
    }

    /* ---- Anfang und Ende ---- */
    S.start = function () {
      if (S.an) return false; const nein = o.nein(); if (nein) { o.melde(nein); return false; } const v = o.held(), cam = o.kamera(); W = { pose: 0, dreh: 0, partner: 0, pPose: 0, filter: 0, unsch: 0, zeit: 0, rand: 0, zeichen: 0 }; const e = new T.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
      st = { blick: v.root.rotation.y, skelett: merke(v), sicht: v.root.visible, pos: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, yaw: e.y, pitch: e.x, roll: 0, k: cam.position.clone(), f: cam.fov, zeit: o.zeit(), partner: o.partner(), gast: null, weg: [], mitte: p.pos.clone().add(V(0, 1, 0)) }; v.root.visible = true; S.an = true; zeile = 0; ui = true;
      for (const m of o.zeichen()) if (m && m.visible) { m.visible = false; st.weg.push(m); } o.tasten(); o.musik(true); zeig(); return true;
    };
    S.ende = function () {
      if (!S.an) return; const v = o.held(), cam = o.kamera(); if (st.gast) st.gast.v.root.visible = false; zurueck(v, st.skelett); v.root.visible = st.sicht; for (const m of st.weg) m.visible = true; if (W.zeit) o.setzeZeit(st.zeit); cam.position.copy(st.pos); cam.quaternion.copy(st.q); cam.fov = st.fov; cam.updateProjectionMatrix(); o.leinwand().style.filter = ''; S.an = false; o.nachPose(null); const L = o.linse(); if (L) L.an = L.staerke = 0; o.tasten(); o.musik(false); zeig();
    };

    /* ---- Tasten ---- */
    function stell(r, d) {
      const l = r.l(); if (r.id === 'dreh') W.dreh = ((W.dreh + d + 12) % 24 + 24) % 24 - 12; else W[r.id] = (W[r.id] + d + l.length) % l.length; if (r.id === 'zeit') o.setzeZeit(ZEIT[W.zeit][1] === null ? st.zeit : ZEIT[W.zeit][1]); if (/pose|dreh|partner|pPose/i.test(r.id)) stelle(); if (r.id === 'filter') o.leinwand().style.filter = FILTER[W.filter][1] === 'none' ? '' : FILTER[W.filter][1]; o.klick(); zeig();
    }
    S.taste = function (c) {
      if (!S.an) return false; const l = reihen();
      if (c === 'KeyO' || c === 'Backspace') S.ende(); else if (c === 'Enter' || c === 'NumpadEnter') S.bild(); else if (c === 'Tab' || c === 'KeyH') { ui = !ui; zeig(); } else if (c === 'ArrowUp') { zeile = (zeile + l.length - 1) % l.length; zeig(); } else if (c === 'ArrowDown') { zeile = (zeile + 1) % l.length; zeig(); } else if (c === 'ArrowLeft') stell(l[Math.min(zeile, l.length - 1)], -1); else if (c === 'ArrowRight') stell(l[Math.min(zeile, l.length - 1)], 1); else if (c === 'KeyR') { st.k.copy(st.pos); const e = new T.Euler().setFromQuaternion(st.q, 'YXZ'); st.yaw = e.y; st.pitch = e.x; st.roll = 0; st.f = st.fov; }
      return true;
    };
    S.zoom = (d) => { if (S.an) st.f = klemm(st.f * (1 + d * .0009), 12, 95); };

    /* ---- Je Bild: Kamera frei bewegen ---- */
    const vor = V(), seit = V(), E = new T.Euler(0, 0, 0, 'YXZ');
    S.takt = function (dt) {
      const cam = o.kamera(), m = o.maus(), t = o.bewegung(); st.yaw -= m.x * (st.f / 62); st.pitch = klemm(st.pitch - m.y * (st.f / 62), -1.5, 1.5); st.roll = klemm(st.roll + t.roll * dt * .7, -1.2, 1.2); E.set(st.pitch, st.yaw, st.roll); cam.quaternion.setFromEuler(E);
      vor.set(0, 0, -1).applyQuaternion(cam.quaternion); seit.set(1, 0, 0).applyQuaternion(cam.quaternion); const v = (t.schnell ? 9 : 3.2) * dt; st.k.addScaledVector(vor, t.vor * v).addScaledVector(seit, t.seit * v); st.k.y += t.hoch * v; const d = V().copy(st.k).sub(st.mitte), l = d.length(); if (l > WEIT) st.k.copy(st.mitte).addScaledVector(d, WEIT / l); st.k.y = Math.max(st.k.y, o.boden(st.k.x, st.k.z, st.k.y + .5) + .18);
      cam.position.copy(st.k); cam.fov = st.f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); if (st.wartet && o.figur(st.wartet)) { st.wartet = null; stelle(); }
      const L = o.linse(); if (L) { const u = UNSCH[W.unsch][1]; L.an = 1; L.staerke = u; const kopf = o.held().knochen && o.held().knochen.head, z = kopf ? kopf.getWorldPosition(V()) : st.mitte; L.fokus = Math.max(.6, z.sub(cam.position).dot(vor)); L.blende = .010 + .008 * u; L.rand = 0; }
    };

    /* ---- Das Bild ---- */
    S.malt = function (quelle) {
      const w = quelle.width, h = quelle.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if ('filter' in x) x.filter = FILTER[W.filter][1]; x.drawImage(quelle, 0, 0); if ('filter' in x) x.filter = 'none';
      if (W.rand === 1) { const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .42, w / 2, h / 2, Math.hypot(w, h) * .54); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } if (W.rand === 2) { const b = Math.max(0, (h - w / 2.39) / 2); x.fillStyle = '#000'; x.fillRect(0, 0, w, b); x.fillRect(0, h - b, w, b); }
      if (W.zeichen) { const g = Math.round(h * .034); x.font = 'italic 900 ' + g + 'px system-ui,sans-serif'; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = g * .4; x.fillStyle = '#fff'; x.fillText('CITY SWING', w - g, h - g * .8 - (W.rand === 2 ? Math.max(0, (h - w / 2.39) / 2) : 0)); }
      return c;
    };
    S.bild = function () {
      if (!S.an || st.laeuft) return false; st.laeuft = true; o.zeichne(); let c; try { c = S.malt(o.leinwand()); } catch (e) { st.laeuft = false; o.melde('Das Bild ließ sich nicht speichern'); return false; } S.zaehler.bilder++; o.klang(); blitz(); const s = st; c.toBlob((b) => { s.laeuft = false; if (!b) { o.melde('Das Bild ließ sich nicht speichern'); return; } S.letztes = b; const d = new Date(), z = (n) => String(n).padStart(2, '0'); o.speichere(b, 'City-Swing-' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()) + '.png'); melde('Gespeichert im Download-Ordner'); }, 'image/png'); return true;
    };

    /* ---- Anzeige ---- */
    function baue() {
      if (dom || typeof document === 'undefined') return dom; const s = document.createElement('style'); s.textContent = '#foto{position:fixed;inset:0;z-index:60;display:none;font:500 13.5px/1.3 system-ui,sans-serif;color:#eef3f8;pointer-events:none}#foto.an{display:block}#foto .liste{position:absolute;left:24px;top:50%;transform:translateY(-50%);width:336px;padding:14px 10px 10px;background:rgba(8,13,20,.80);border-radius:10px;pointer-events:auto;zoom:var(--hudm,1)}#foto h3{margin:0 10px 9px;font-size:17px;font-weight:800}#foto .r{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:7px;cursor:pointer}#foto .r.w{background:#ffffff17}#foto .r span{flex:1;color:#b9c5d2;white-space:nowrap}#foto .r.w span{color:#fff}#foto .r b{min-width:112px;text-align:center;font-weight:700}#foto .r button{all:unset;padding:0 7px;font:700 17px/22px system-ui;color:#8fa0b2;cursor:pointer}#foto .r.w button{color:#35e6dc}#foto .fuss{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:6px 16px;width:max-content;max-width:94vw;box-sizing:border-box;padding:9px 16px;background:rgba(8,13,20,.80);border-radius:9px;zoom:var(--hudm,1);pointer-events:auto}#foto kbd{margin-right:5px;padding:1px 6px;border:1px solid #ffffff40;border-radius:5px;background:#ffffff14;font:700 12px/18px system-ui}#foto .fuss i{font-style:normal;cursor:pointer;white-space:nowrap}#foto .meld{position:absolute;left:50%;top:26px;transform:translateX(-50%);padding:9px 16px;border-radius:8px;background:rgba(8,13,20,.86);font-weight:700;opacity:0;transition:opacity .2s}#foto .meld.an{opacity:1}#foto .rand{position:absolute;inset:0}#foto .rand.r1{background:radial-gradient(ellipse at center,transparent 46%,rgba(0,0,0,.62) 108%)}#foto .rand.r2{box-shadow:inset 0 calc((100vh - 100vw/2.39)/2) 0 0 #000,inset 0 calc((100vh - 100vw/2.39)/-2) 0 0 #000}#foto .zug{position:absolute;right:3.4vh;bottom:2.7vh;font:italic 900 3.4vh/1 system-ui,sans-serif;color:#fff;text-shadow:0 0 1.4vh #000b;display:none}#foto .blitz{position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .35s}#foto.ohne :is(.liste,.fuss){display:none}body.foto #hud{display:none!important}@media (max-width:820px){#foto .liste{left:8px;width:250px;padding:8px 4px}#foto .r{padding:5px 6px}#foto .r b{min-width:86px}#foto .fuss kbd{display:none}}'; document.head.appendChild(s);
      const e = document.createElement('div'); e.id = 'foto'; e.innerHTML = '<div class="rand"></div><div class="zug">CITY SWING</div><div class="liste"></div><div class="fuss"><i data-t="Enter"><kbd>Enter</kbd>Foto machen</i><i><kbd>W A S D</kbd>bewegen</i><i><kbd>Leertaste</kbd><kbd>Strg</kbd>hoch, runter</i><i><kbd>Mausrad</kbd>Zoom</i><i><kbd>Q</kbd><kbd>E</kbd>neigen</i><i data-t="Tab"><kbd>Tab</kbd>Anzeige aus</i><i data-t="KeyO"><kbd>O</kbd>weiterspielen</i></div><div class="meld"></div><div class="blitz"></div>'; document.body.appendChild(e); const q = (k) => e.querySelector(k); dom = { e, liste: q('.liste'), rand: q('.rand'), zug: q('.zug'), meld: q('.meld'), blitz: q('.blitz') };
      e.addEventListener('click', (ev) => { if (!S.an) return; const t = ev.target.closest('[data-t]'), b = ev.target.closest('[data-d]'), r = ev.target.closest('[data-r]'); ev.stopPropagation(); if (t) S.taste(t.dataset.t); else if (r) { zeile = +r.dataset.r; if (b) stell(reihen()[zeile], +b.dataset.d); else zeig(); } }); return dom;
    }
    function zeig() {
      const d = baue(); if (!d) return; document.body.classList.toggle('foto', S.an); d.e.className = S.an ? 'an' + (ui ? '' : ' ohne') : ''; if (!S.an) return; const l = reihen(); zeile = Math.min(zeile, l.length - 1); d.liste.innerHTML = '<h3>Fotomodus</h3>' + l.map((r, i) => { const a = r.l(), t = r.id === 'dreh' ? (W.dreh * 15) + '°' : a[W[r.id]]; return '<div class="r' + (i === zeile ? ' w' : '') + '" data-r="' + i + '"><span>' + r.name + '</span><button data-d="-1" aria-label="zurück">‹</button><b>' + t + '</b><button data-d="1" aria-label="weiter">›</button></div>'; }).join('');
      d.rand.className = 'rand r' + W.rand; d.zug.style.display = W.zeichen ? 'block' : 'none';
    }
    function melde(t) { const d = baue(); if (!d) return; d.meld.textContent = t; d.meld.className = 'meld an'; clearTimeout(d.uhr); d.uhr = setTimeout(() => { d.meld.className = 'meld'; }, 2200); }
    function blitz() { const d = baue(); if (!d) return; d.blitz.style.transition = 'none'; d.blitz.style.opacity = .85; requestAnimationFrame(() => { d.blitz.style.transition = ''; d.blitz.style.opacity = 0; }); }
    S.wahl = () => W; S.lage = () => st; return S;
  };
  window.CITY_FOTO.FILTER = FILTER; window.CITY_FOTO.POSEN = POSEN;
})();
