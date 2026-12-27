/* ======================= Trainingsplatz =======================
   Neun Uebungen auf dem Trainingspier am Westufer. Oben steht, welche Taste
   als naechste dran ist; jede leuchtet erst auf, wenn die Technik wirklich
   gesessen hat, nicht schon beim Druecken. Geht etwas schief, steht dort,
   woran es lag. Dreimal sauber, dann kommt die naechste Uebung.
   Die Partner teilen nur leicht aus und stehen wieder auf, Punkte gibt es
   erst fuer die gemeisterte Uebung.
   window.CITY_UEBUNG(o) -> { an, start, ende, treffer, takt, kandidat } */
(function () {
  'use strict';
  const K = { klick: ['Klick', 'X', 'Schlag'], f: ['F', 'Y', 'Tritt'], r: ['R', 'LT', 'Haken'], q: ['Q', 'LB', 'Netz'], g: ['G', 'RT', 'Packen'], strg: ['Strg', 'B', 'Rolle'], w: ['W + Klick', '↑ + X', '↑ + Schlag'], zwei: ['2', 'Kreuz ↑', 'Finale'], drei: ['3', 'Kreuz →', 'Welle'], warte: ['warten', 'warten', 'warten'], weg: ['Abstand', 'Abstand', 'Abstand'] };
  const schlag = (e) => e.t === 'schaden' && e.typ === 'punch' && !e.fin && !e.kette && !e.rund && !e.luft, faust = (tipp) => ({ k: 'klick', ok: schlag, tipp });
  const UEBUNGEN = [
    { id: 'kette', name: 'Schlagkette', text: 'Dreimal treffen, dann dicht am Gegner treten. Hier gelten für alle die Grundangriffe.', n: 1, ab: 2.2, folge: [faust(), faust(), faust(), { k: 'f', ok: (e) => e.t === 'schaden' && e.fin, tipp: 'Abschluss' }] },
    { id: 'rund', name: 'Rundumschlag', text: 'Zwei Schläge, kurz warten, dann noch einer. Trifft alle ringsum.', n: 3, ab: 1.9, folge: [faust(), faust(), { k: 'warte', ok: (e) => e.t === 'pause', tipp: 'kurz loslassen', frueh: 'Zu früh: nach dem zweiten Schlag kurz loslassen' }, { k: 'klick', ok: (e) => e.t === 'schaden' && e.rund, frist: 1.0, tipp: 'Jetzt!' }] },
    { id: 'sprung', name: 'Sprungangriff', text: 'Aus vier bis acht Metern auf den Gegner zu schlagen: er springt hin.', n: 1, ab: 6, steh: true, folge: [{ k: 'weg', ok: (e) => e.t === 'abstand', frist: 0, tipp: 'ein paar Schritte zurück' }, { k: 'w', ok: (e) => e.t === 'schaden' && e.sprung, frist: 0, tipp: 'zum Gegner hin' }] },
    { id: 'luft', name: 'Luftkombo', text: 'Mit dem Haken hoch, oben zweimal schlagen, mit dem Tritt herunter.', n: 1, ab: 2.0, folge: [{ k: 'r', ok: (e) => e.t === 'schaden' && e.hebt && !e.luft, tipp: 'Aufwärtshaken' }, { k: 'klick', ok: (e) => e.t === 'schaden' && e.luft && !e.fin }, { k: 'klick', ok: (e) => e.t === 'schaden' && e.luft && !e.fin }, { k: 'f', ok: (e) => e.t === 'schaden' && e.luft && e.fin, tipp: 'Abschluss' }] },
    { id: 'konter', name: 'Konter und Kette', text: 'Ausweichen, wenn das Zeichen aufleuchtet. Danach vier Treffer von einem zum andern.', n: 2, ab: 2.4, greiftAn: true, folge: [{ k: 'strg', ok: (e) => e.t === 'perfekt', frist: 0, tipp: 'bei „Jetzt ausweichen“' }, { k: 'klick', ok: (e) => e.t === 'schaden' && !e.kette && !e.luft, frist: 2.2, tipp: 'Konter' }, ...[1, 2, 3].map((n) => ({ k: 'klick', ok: (e) => e.t === 'schaden' && e.kette === n, frist: 2.4, tipp: 'Kette ×' + n }))] },
    { id: 'netz', name: 'Einwickeln', text: 'Drei Netze hintereinander, dann klebt er fest.', n: 1, ab: 6, steh: true, folge: [1, 2, 3].map((n) => ({ k: 'q', ok: (e) => e.t === 'netz' && e.stufe >= n, frist: n > 1 ? 4 : 0, tipp: n === 3 ? 'fertig verpackt' : '' })) },
    { id: 'wurf', name: 'Packen und werfen', text: 'Greifen und auf den nächsten schleudern.', n: 2, ab: 1.8, folge: [{ k: 'g', ok: (e) => e.t === 'griff', frist: 0, tipp: 'dicht davor' }, { k: 'g', ok: (e) => e.t === 'wurf', frist: 4, tipp: 'werfen' }] },
    { id: 'finale', name: 'Fokus-Finale', text: 'Volles Fokus-Feld: er greift zu und macht den Rest selbst.', n: 2, ab: 2.0, fokus: true, folge: [{ k: 'zwei', ok: (e) => e.t === 'finale', frist: 0, tipp: 'dicht am Gegner' }] },
    { id: 'welle', name: 'Netzwelle', text: 'Zwei volle Felder: alle im Umkreis hängen im Netz.', n: 3, ab: 4, fokus: true, folge: [{ k: 'drei', ok: (e) => e.t === 'welle', frist: 0, tipp: 'mitten unter ihnen' }] },
  ];
  const STIL = `#uebung{position:absolute;left:50%;top:10px;transform:translateX(-50%);width:min(520px,48vw);background:var(--panel,rgba(6,15,32,.87));border-bottom:3px solid var(--gold,#ffc15e);padding:7px 14px 8px;color:#f3f7ff;font:500 12.5px/1.3 system-ui,sans-serif;text-shadow:none}
    #uebung[hidden]{display:none}#uebung .uk{display:flex;justify-content:space-between;align-items:baseline;gap:12px}#uebung .un{font-size:15px;font-weight:800;letter-spacing:.2px}#uebung .uz{color:#ffc15e;font-weight:700;white-space:nowrap}
    #uebung .ut{color:#c3d0e4;margin:0 0 6px}#uebung .uf{display:flex;flex-wrap:nowrap;gap:6px;align-items:flex-start}
    #uebung .us{min-width:52px;text-align:center}#uebung .us b{display:block;padding:4px 9px;border-radius:6px;background:#16263f;border:2px solid #31486b;color:#93a6c2;font-size:14px;font-weight:800;white-space:nowrap}
    #uebung .us small{display:block;margin-top:2px;font-size:10.5px;line-height:1.15;color:#8fa2bf;max-width:112px}#uebung .us.dran b{border-color:#ffc15e;color:#fff;background:#3a2f16}#uebung .us.dran small{color:#ffe0a4}
    #uebung .us.gut b{background:#1f7a4d;border-color:#54d793;color:#fff}#uebung .us.warte b{font-weight:600}
    #uebung .ub{height:4px;margin-top:6px;background:#16263f;border-radius:3px;overflow:hidden}#uebung .ub i{display:block;height:100%;width:100%;background:#ffc15e;transform-origin:left;transform:scaleX(0)}#uebung .ub.blau i{background:#66d4ff}
    #uebung .uu{display:flex;justify-content:space-between;gap:12px;margin-top:4px;min-height:17px}#uebung .um{font-weight:700;color:#ffb0a0}#uebung .um.gut{color:#7af0b2}#uebung .uh{font-size:11px;color:#8fa2bf;white-space:nowrap}#uebung .uh b{color:#dfe9f8}
    @media (max-width:820px){#uebung{width:min(430px,50vw);font-size:10.5px;padding:5px 9px}#uebung .un{font-size:13px}#uebung .us{min-width:40px}#uebung .us b{font-size:11.5px;padding:3px 6px}#uebung .us small{font-size:9.5px}#uebung .uh{display:none}}`;
  const merk = { lies() { try { return JSON.parse(localStorage.getItem('cityswing_uebungen') || '{}') || {}; } catch (e) { return {}; } }, schreib(v) { try { localStorage.setItem('cityswing_uebungen', JSON.stringify(v)); } catch (e) { /* ohne Speicher eben nur fuer diese Runde */ } } };

  window.CITY_UEBUNG = function (o) {
    const p = o.player, G = o.enemies, P = o.platz, S = { an: false, nr: 0, i: 0, rest: 0, frist: 0, sauber: 0, partner: [], pause: 0, fertig: merk.lies(), ruhe: 0 };
    let el = null, letzter = null, zael = {}, hielt = null, netzSumme = 0, meldT = 0, neuT = 0, freiT = 0, pausiert = false;
    const U = () => UEBUNGEN[S.nr], Z = () => o.manoever().Z;
    function feld() {
      if (el) return; const st = document.createElement('style'); st.textContent = STIL; document.head.appendChild(st); el = document.createElement('div'); el.id = 'uebung'; el.setAttribute('role', 'status'); (document.getElementById('hud') || document.body).appendChild(el);
      window.addEventListener('keydown', (e) => { if (!S.an || e.repeat || !o.aktiv()) return; if (e.code === 'KeyN') waehle(S.nr + 1); else if (e.code === 'KeyB') waehle(S.nr - 1); });
    }
    const art = () => o.touch() ? 2 : o.pad() ? 1 : 0;
    function zeichne() {
      const u = U(), a = art(); el.innerHTML = `<div class="uk"><span class="un">${u.name}</span><span class="uz">Übung ${S.nr + 1} von ${UEBUNGEN.length} · ${'●'.repeat(S.sauber)}${'○'.repeat(3 - S.sauber)}${S.fertig[u.id] ? ' ✓' : ''}</span></div><div class="ut">${u.text}</div><div class="uf">${u.folge.map((s) => `<div class="us${s.k === 'warte' || s.k === 'weg' ? ' warte' : ''}"><b>${K[s.k][a]}</b><small>${s.tipp || ''}</small></div>`).join('')}</div><div class="ub"><i></i></div><div class="uu"><div class="um"></div><div class="uh">${a ? '' : '<b>N</b> nächste · <b>B</b> vorige · '}${a === 2 ? 'Pier verlassen: Training endet' : '<b>C</b> beenden'}</div></div>`; stand();
    }
    function stand() { [...el.querySelectorAll('.us')].forEach((q, i) => { q.classList.toggle('gut', i < S.i); q.classList.toggle('dran', i === S.i); }); }
    function melde(t, gut) { const m = el.querySelector('.um'); m.textContent = t; m.className = 'um' + (gut ? ' gut' : ''); meldT = 2.6; }

    /* ---- Partner ---- */
    function weg(e) { const i = G.indexOf(e); if (i >= 0) G.splice(i, 1); if (e.visual && e.visual.root) o.szene.remove(e.visual.root); if (p.haeltGegner === e) p.haeltGegner = null; if (p.ziel === e) p.ziel = null; }
    function platziere(e, i, n) {
      const u = U(), quer = n > 1 ? (i - (n - 1) / 2) * (u.id === 'rund' || u.id === 'welle' ? 1.9 : 1.0) : 0; let x = 0, z = 0, best = 1e9;
      /* Reicht der Platz in Blickrichtung nicht, steht er dort, wo er reicht. */
      const blick = o.blick ? o.blick() : p.facing; for (const v of [0, .6, -.6, 1.2, -1.2, 2, -2, 3.14]) { const w = blick + v + quer, a = Math.max(P.x0 + 1, Math.min(P.x1 - 1, p.pos.x + Math.sin(w) * u.ab)), b = Math.max(P.z0 + 1, Math.min(P.z1 - 1, p.pos.z + Math.cos(w) * u.ab)), f = Math.abs(Math.hypot(a - p.pos.x, b - p.pos.z) - u.ab) + Math.abs(v) * .35; if (f < best - .01) { best = f; x = a; z = b; } }
      e.pos.set(x, P.y, z); e.vel.set(0, 0, 0); e.facing = Math.atan2(p.pos.x - x, p.pos.z - z); e.visual.root.position.copy(e.pos); e.visual.root.rotation.y = e.facing; if (e.visual.play && !e.visual.procedural) e.visual.play('idle', { t: 0, speed: 0, speed01: 0, phase: 0 }, .02);
    }
    function hole(i, n) {
      const e = o.spawn(P.mx, P.mz, U().greiftAn ? 'schlaeger' : i % 2 ? 'schlaeger' : 'duellant'); if (!e) return null; e.training = true; e.gang.cleared = true; e.elite = e.anfuehrer = false; e.hp = e.hpMax = 260; platziere(e, i, n); return e;
    }
    function raum() { /* Steht der Held am Rand, ist nach innen mehr Platz. */ if (Math.hypot(p.pos.x - P.mx, p.pos.z - P.mz) > 5 && !p.attack) { const w = Math.atan2(P.mx - p.pos.x, P.mz - p.pos.z); p.facing = w; } }
    function stelleAuf(alle) {
      if (alle) raum();
      const n = U().n; if (alle) { S.partner.forEach(weg); S.partner = []; } S.partner = S.partner.filter((e) => { if (e.dead || !G.includes(e)) return false; return true; });
      while (S.partner.length > n) weg(S.partner.pop()); let k = 0; while (S.partner.length < n && k++ < 5) { const e = hole(S.partner.length, n); if (e) S.partner.push(e); }
    }
    function zuruecksetzen() {
      p.attackBuffer = p.attack = p.ziel = null;
      p.combo = p.stufe = p.attackCd = p.comboTimer = 0;
      Z().wunsch = Z().kette = null;
    }
    function waehle(nr) { zuruecksetzen(); S.nr = (nr + UEBUNGEN.length) % UEBUNGEN.length; S.sauber = 0; S.i = 0; S.frist = S.rest = 0; S.pause = 0; stelleAuf(true); zeichne(); lade(); merkStand(); }
    function lade() { if (U().fokus) Z().fokus = 3; }
    function merkStand() { const z = Z().zaehler; zael = { perfekt: z.perfekt, welle: z.welle, abschluss: z.abschluss }; hielt = p.haeltGegner; netzSumme = S.partner.reduce((a, e) => a + (e.webStufe || 0), 0); letzter = p.attack; }

    /* ---- Ablauf ---- */
    function neu(warum) { S.i = 0; S.frist = S.rest = 0; if (warum) melde(warum); stand(); }
    function ereignis(e) {
      if (!S.an || S.pause > 0) return; const u = U(), s = u.folge[S.i];
      if (s.ok(e)) { S.i++; if (u.id === 'kette' && S.i === 3) melde('Jetzt den Tritt treffen!', true); if (S.i >= u.folge.length) { geschafft(); return; } const n = u.folge[S.i]; S.frist = S.rest = n.frist === undefined ? (u.id === "kette" && S.i === 3 ? 3.8 : 2.6) : n.frist; o.ton('schritt'); stand(); return; }
      if (e.t !== 'schaden') return;
      if (s.frueh) { neu(s.frueh); return; }
      if (S.i > 0) { const g = K[s.k][art()], w = e.typ === 'kick' ? 'ein Tritt' : e.typ === 'uppercut' ? 'der Haken' : e.typ === 'web' ? 'ein Netz' : 'ein Schlag'; const war = S.i; neu(); if (u.folge[0].ok(e)) { S.i = 1; S.frist = S.rest = 2.6; stand(); } melde(`Das war ${w}. Schritt ${war + 1} ist: ${g}`); }
    }
    function geschafft() {
      S.sauber++; stand(); S.pause = 1.5; o.ton('gut'); const u = U();
      if (S.sauber < 3) { melde(`Sauber! Noch ${3 - S.sauber}×`, true); }
      else { const neuDabei = !S.fertig[u.id]; S.fertig[u.id] = 1; merk.schreib(S.fertig); S.pause = 2.4; const n = UEBUNGEN.filter((q) => S.fertig[q.id]).length; const lohn = n === UEBUNGEN.length ? 600 : 120; melde((n === UEBUNGEN.length ? 'Alle neun Übungen gemeistert!' : 'Sitzt!') + (neuDabei ? ` +${lohn} Punkte` : ' Weiter mit der nächsten.'), true); o.ton('fertig'); if (neuDabei) o.belohne(lohn); }
      const z = el.querySelector('.uz'); z.textContent = `Übung ${S.nr + 1} von ${UEBUNGEN.length} · ${'●'.repeat(S.sauber)}${'○'.repeat(3 - S.sauber)}${S.fertig[u.id] ? ' ✓' : ''}`;
    }
    function start() {
      if (S.an) return true; const grund = o.gesperrt(); if (grund) { o.popup(grund); return false; }
      feld(); S.an = true; document.getElementById('hud')?.classList.add('amPier'); o.blockiere(true); if (o.frei) o.frei(true); el.hidden = false; const offen = UEBUNGEN.findIndex((u) => !S.fertig[u.id]); p.hp = o.hpMax(); o.updateHUD(); waehle(offen < 0 ? 0 : offen); return true;
    }
    function ende(still) { if (!S.an) return; S.an = false; document.getElementById('hud')?.classList.remove('amPier'); S.partner.forEach(weg); S.partner = []; if (el) el.hidden = true; o.blockiere(false); if (!still) o.popup('Training beendet'); }

    function takt(dt) {
      if (!S.an) return; const u = U(), draussen = p.pos.x > P.x1 + 7 || p.pos.x < P.x0 - 4 || p.pos.z < P.z0 - 6 || p.pos.z > P.z1 + 6; S.ruhe = draussen ? S.ruhe + dt : 0;
      if (p.dead || S.ruhe > 2.5) { ende(); return; }
      if (p.hp < o.hpMax()) { p.hp = Math.min(o.hpMax(), Math.max(35, p.hp + 30 * dt)); if ((neuT -= dt) <= 0) { neuT = .25; o.updateHUD(); } }
      if (o.frei && (freiT -= dt) <= 0) { freiT = .3; o.frei(false); }
      if (meldT > 0 && (meldT -= dt) <= 0) el.querySelector('.um').textContent = '';
      /* Partner in Form halten */
      let liegen = 0; for (const e of S.partner) {
        if (e.dead || !G.includes(e) || e.pos.y < -1 || Math.hypot(e.pos.x - P.mx, e.pos.z - P.mz) > 34) { liegen++; continue; }
        if (e.staggerT <= 0 && !e.gehalten && e.hp < e.hpMax) e.hp = Math.min(e.hpMax, e.hp + 160 * dt);
        e.poiseRest = Math.max(e.poiseRest || 0, 30); e.mut = 1; e.abbau = false; e.ausweichCd = 9; e.paradeCd = 9; e.blockCd = Math.max(e.blockCd, 3); if (e.blockT > 0) e.blockT = 0;
        if (u.greiftAn && S.i === 0 && S.pause <= 0) { e.uebSteht = false; e.attackCd = Math.min(e.attackCd, 1.1); if (e.staggerT <= 0) { e.target = 'player'; e.state = 'chase'; } }
        else { e.uebSteht = false; e.attackCd = Math.max(e.attackCd, 1); const ab = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z); if (e.onGround && e.staggerT <= 0 && !e.gehalten && !(e.geworfen > 0) && !(e.webT > 0) && (u.steh || ab < (u.id === 'wurf' || u.id === 'finale' ? 2.0 : 3.4))) { e.uebSteht = true; const w = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z); e.facing += Math.atan2(Math.sin(w - e.facing), Math.cos(w - e.facing)) * Math.min(1, dt * 6); } }
      }
      const beschaeftigt = o.finisherAn() || p.attack && !p.attack.hitDone;
      if (liegen && !beschaeftigt) { if ((S.nach = (S.nach || 0) + dt) > (S.pause > 0 ? 1.1 : 1.8)) { S.nach = 0; S.partner.filter((e) => !e.dead && G.includes(e)).forEach((e) => { if (e.pos.y < -1 || Math.hypot(e.pos.x - P.mx, e.pos.z - P.mz) > 34) weg(e); }); S.partner = S.partner.filter((e) => !e.dead && G.includes(e)); stelleAuf(false); merkStand(); } } else S.nach = 0;
      if (S.pause > 0) { if ((S.pause -= dt) <= 0 && !beschaeftigt) { if (S.sauber >= 3) waehle(S.nr + 1); else { S.i = 0; S.frist = S.rest = 0; for (const e of S.partner) { e.webT = 0; e.webStufe = 0; if (e.cocoon) e.cocoon.visible = false; } zuruecksetzen(); stelleAuf(true); lade(); stand(); el.querySelector('.um').textContent = ''; } merkStand(); } else if (S.pause <= 0) S.pause = .1; balken(0); return; }
      /* Ereignisse, die nicht ueber einen Treffer kommen */
      const z = Z().zaehler; if (z.perfekt > zael.perfekt) { zael.perfekt = z.perfekt; ereignis({ t: 'perfekt' }); } if (z.welle > zael.welle) { zael.welle = z.welle; ereignis({ t: 'welle' }); } if (z.abschluss > zael.abschluss) { zael.abschluss = z.abschluss; ereignis({ t: 'finale' }); }
      if (p.haeltGegner !== hielt) { const h = hielt; hielt = p.haeltGegner; if (hielt) ereignis({ t: 'griff' }); else if (h && (h.geworfen > 0 || Math.hypot(h.vel.x, h.vel.z) > 5)) ereignis({ t: 'wurf' }); else if (h && S.i > 0) neu('Losgelassen: ein zweites Mal G wirft ihn'); }
      const w = S.partner.reduce((a, e) => a + (e.webStufe || 0), 0); if (w > netzSumme) ereignis({ t: 'netz', stufe: Math.max(...S.partner.map((e) => e.webStufe || 0)) }); netzSumme = w;
      const s = u.folge[S.i] || u.folge[0]; if (s.k === 'weg') { const q = S.partner[0]; if (q && Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) > 4.4) ereignis({ t: 'abstand' }); } if (s.k === 'warte' && o.manoever().rundOffen() > 0) ereignis({ t: 'pause' });
      if (u.fokus && Z().fokus < 2 && !beschaeftigt) lade();
      if (S.frist > 0 && !o.finisherAn()) { S.rest -= dt; if (S.rest <= 0) neu('Zu langsam: ' + K[(u.folge[S.i] || u.folge[0]).k][art()] + ' kam nicht rechtzeitig'); }
      balken(S.frist > 0 ? S.rest / S.frist : 0, S.i > 0 && u.id === 'rund' && S.i === 3);
    }
    function balken(v, blau) { const b = el.querySelector('.ub'); b.firstElementChild.style.transform = 'scaleX(' + Math.max(0, Math.min(1, v)).toFixed(3) + ')'; b.classList.toggle('blau', !!blau); }
    return Object.assign(S, { start, ende, takt, waehle, liste: UEBUNGEN,
      treffer(e, art2) { if (!S.an || !S.partner.includes(e)) return; const a = p.attack; if (art2 === 'web' || !a || a === letzter || a.type === 'web') return; letzter = a; ereignis({ t: 'schaden', typ: a.type, fin: !!a.finisher, kette: a.kette || 0, rund: !!a.rund, hebt: !!a.hebt, luft: !!a.duell, sprung: !!(a.tritt && a.tritt.schnell) }); },
      /* Hinweis unten in der Mitte: am Eingang starten, sonst beenden */
      kandidat() { if (p.dead) return null; if (S.an) return { text: '', tun: () => ende() }; if (p.pos.x < P.x1 + 6 && p.pos.x > P.x0 && p.pos.z > P.z0 && p.pos.z < P.z1 && Math.abs(p.pos.y - P.y) < 1.5) return { text: 'Training starten', tun: () => start() }; return null; } });
  };
})();
