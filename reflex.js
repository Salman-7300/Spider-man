/* ======================= REFLEX, die Prueferin =======================
   Sie schaut dir beim Kaempfen zu, merkt sich, womit du am liebsten
   zuschlaegst, und stellt dich danach zur Rede. Was sie schon kennt, wehrt sie
   ab und kontert. Wer abwechselt, ueberrascht sie, dann ist sie offen. Sie geht
   nie zu Boden: wenn sie genug gesehen hat, verschwindet sie und kommt beim
   naechsten Mal besser vorbereitet wieder. Nach fuenf Siegen gibt sie auf.

   window.CITY_REFLEX(T, o) -> { eingabe, faktor, takt, komm, geh, stand, an }
   Der Speicherstand (o.prog()) haelt { treffen, du, sie, ende, h: { Art: Anteil } }. */
(function () {
  'use strict';
  const ARTEN = { schlag: 'Schläge', tritt: 'Tritte', luft: 'Luftangriffe', fern: 'Fernangriffe', sprung: 'Sprungangriffe', haken: 'Aufwärtshaken', wurf: 'Würfe', fokus: 'Fokus', duo: 'Duo' };
  const SAGT = { zuerst: ['Interessant. Du kämpfst immer gleich.', 'Ich habe mitgeschrieben.'], kommt: ['Da bist du ja. Ich habe geübt.', 'Heute ist Prüfung.', 'Neuer Tag, neue Stunde.'], kennt: ['Den kenne ich schon.', 'Wieder derselbe? Wirklich?'], neu: ['Das ist neu. Gut.', 'Damit habe ich nicht gerechnet.'], siegt: ['Zu langsam!', 'Du lernst langsam. Aber du lernst.'], geht: ['Genug gesehen. Bis zum nächsten Mal.'], ende: ['Du hast mich überrascht. Das schafft sonst keiner.', 'Behalte die Stadt. Ich finde eine schwerere Aufgabe.'] };
  /* wie: bei welcher Vorliebe des Spielers sie das selbst oefter macht - sie macht nach, was sie sieht */
  const ANGRIFFE = [
    { id: 'spitze', art: 'punch', wie: 'schlag', warn: .46, dauer: .48, treff: .38, reich: 2.0, wucht: .9, nah: [0, 2.6], gewicht: 1, phase: 0 },
    { id: 'folge', art: 'punch3', wie: 'schlag', warn: .55, dauer: .62, treff: .42, reich: 2.2, wucht: 1.1, nah: [0, 2.8], gewicht: .8, phase: 0, kette: 2 },
    { id: 'feger', art: 'kick', wie: 'tritt', warn: .72, dauer: .80, treff: .52, reich: 2.8, wucht: 1.5, nah: [0, 3.2], gewicht: .8, phase: 0 },
    { id: 'haken', art: 'hook', wie: 'haken', warn: .60, dauer: .62, treff: .46, reich: 2.2, wucht: 1.3, nah: [0, 2.8], gewicht: .7, phase: 0 },
    { id: 'satz', art: 'luftangriff', wie: 'luft', warn: .70, dauer: .80, treff: .55, reich: 2.6, wucht: 1.5, nah: [2.6, 8.5], gewicht: 1.1, phase: 0, satz: 9.5 },
    { id: 'knie', art: 'knie', wie: 'sprung', warn: .70, dauer: .70, treff: .50, reich: 2.0, wucht: 1.5, nah: [0, 2.4], gewicht: .6, phase: 1 } ];
  const PHASEN = [ { ab: .72, aggression: 1.0, telegraph: 1.15, kombo: 2, tempo: 1.0, name: 'sie beobachtet' }, { ab: .46, aggression: 1.25, telegraph: 1.05, kombo: 3, tempo: 1.08, name: 'sie passt sich an' }, { ab: 0, aggression: 1.5, telegraph: .95, kombo: 3, tempo: 1.15, name: 'sie gibt alles' } ];
  const KENNT = .6, REST = .22, ENDE = 5;
  window.CITY_REFLEX = function (T, o) {
    const p = o.player, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => v < a ? a : v > b ? b : v, zu = () => Math.random() * 2 - 1, S = { an: null, ARTEN, SAGT, zaehler: { kam: 0, abgewehrt: 0, ueberrascht: 0 } }; let letzte = { art: 'schlag', t: -9 }, uhr = 150, kampfT = 0, ruheT = 99, A = null, tafel = null, bildT = 0; const nr = {};
    const P = () => { const g = o.prog(); if (!g.h) g.h = {}; return g; }, sage = (k) => { const l = SAGT[k]; nr[k] = nr[k] === undefined ? 0 : nr[k] + 1; o.sprich(l[nr[k] % l.length]); };
    const licht = () => A || (A = o.kraft());

    /* ---- Gewohnheiten: was der Spieler drueckt, zaehlt beim naechsten Treffer ---- */
    S.eingabe = (art) => { letzte = { art, t: o.zeit() }; };
    const artJetzt = () => { if (o.duo()) return 'duo'; const a = o.zeit() - letzte.t < 2.2 ? letzte.art : 'schlag'; return !p.onGround && (a === 'schlag' || a === 'tritt') ? 'luft' : a; };
    function merke(art) { const h = P().h; for (const k in h) h[k] *= .975; h[art] = (h[art] || 0) + 1; for (const k in h) if (h[k] < .02) delete h[k]; }
    S.anteil = (art) => { const h = P().h; let s = 0; for (const k in h) s += h[k]; return s > 6 ? (h[art] || 0) / s : 0; };
    S.liebling = () => Object.keys(P().h).sort((a, b) => P().h[b] - P().h[a])[0] || null;
    /* Vor jedem Schaden des Spielers. Gibt den Faktor zurueck; e ist der Getroffene. */
    S.faktor = function (e, dmg) {
      if (o.hilfe()) return S.an && e === S.an.e ? .5 : 1; const art = artJetzt(); if (dmg >= 3) merke(art); const F = S.an; if (!F || e !== F.e) return 1; if (F.z !== 'kampf') return 0;
      const k = F.k[art] || 0; for (const q in F.k) F.k[q] = klemm(F.k[q] - (q === art ? 0 : .035), 0, 1); F.k[art] = klemm(k + (dmg > 40 ? .16 : .11), 0, 1); F.folge.push(art); if (F.folge.length > 4) F.folge.shift();
      if (F.offenT > 0) return 1.6; if (F.folge.length === 4 && new Set(F.folge).size >= 3 && k < KENNT && F.neuCd <= 0) { ueberrascht(F); return 1.6; }
      if (k >= KENNT) { wehrtAb(F, art); return .18; } return k > .3 ? .75 : 1.12;
    };
    function wehrtAb(F, art) {
      const e = F.e; S.zaehler.abgewehrt++; F.wehrT = .3; const m = V(e.pos.x, e.pos.y + 1.2, e.pos.z); licht().kugel(m, 1.2, .9); licht().spritzer(m, 8, 5, .04); o.klang('wehr'); e.staggerT = 0; e.attackCd = Math.min(e.attackCd || 0, .12); if (F.redeCd <= 0) { F.redeCd = 7; sage('kennt'); } if (F.hinweis !== art) { F.hinweis = art; o.melde('REFLEX kennt deine ' + ARTEN[art] + '. Nimm etwas anderes!'); }
    }
    function ueberrascht(F) { const e = F.e; S.zaehler.ueberrascht++; F.offenT = 2.6; F.neuCd = 11; F.folge.length = 0; F.hinweis = null; for (const q in F.k) F.k[q] = Math.max(0, F.k[q] - .3); o.brichAb(e); e.staggerT = Math.max(e.staggerT || 0, 2.4); licht().welle(e.pos, 5, .6); licht().kugel(V(e.pos.x, e.pos.y + 1.2, e.pos.z), 2, .8); o.klang('offen'); o.zeitlupe(.35); F.redeCd = 5; sage('neu'); o.melde('Überrascht! Jetzt zuschlagen'); }

    /* ---- Auftritt ---- */
    function platz() { for (let r = 8; r <= 13; r += 2.5) for (let i = 0; i < 9; i++) { const a = p.facing + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, x = p.pos.x + Math.sin(a) * r, z = p.pos.z + Math.cos(a) * r, y = o.boden(x, z, p.pos.y + 1.5); if (Math.abs(y - p.pos.y) < 1.2 && o.platzFrei(x, z, y) && o.frei(p.pos.x, p.pos.y + 1.2, p.pos.z, x, y + 1.2, z)) return V(x, y, z); } return null; }
    S.komm = function () {
      if (S.an || o.nein()) return false; const ort = platz(); if (!ort) return false; const g = P(), stufe = Math.min(g.treffen, 6), typ = Object.assign({}, o.typ, { groesse: 1.05, hp: 520 + 95 * stufe, schaden: 9 + stufe, tempo: 5 + .12 * stufe, blockChance: .10, ausweichen: .22 + .02 * stufe, poise: 70, guard: 60, reaktion: .30, telegraph: 1.1, ringNah: 3 });
      const profil = { typ, phasen: PHASEN, angriffe: ANGRIFFE.map((a) => Object.assign({}, a, { gewicht: a.gewicht * (.6 + 2 * S.anteil(a.wie)) })) }, e = o.baue(ort, profil); if (!e) return false; e.reflex = true; e.miniBoss = true; e.hpMin = Math.round(e.hpMax * REST); e.iFrames = 3; e.state = 'idle';
      const k = {}; for (const a in ARTEN) { const s = S.anteil(a); if (s > .12) k[a] = klemm(s * (1.35 + .1 * stufe), 0, .85); } S.an = { e, z: 'kommt', t: 0, k, folge: [], offenT: 0, neuCd: 4, redeCd: 0, wehrT: 0, fernT: 0, hinweis: null, erste: g.treffen === 0, geredet: 0 }; g.treffen++; S.zaehler.kam++; o.merken(); if (e.visual) e.visual.root.visible = false; saeule(ort); o.klang('kommt'); return true;
    };
    function saeule(q) { const L = licht(); for (let i = 0; i < 44; i++) L.funke(V(q.x + zu() * .35, q.y + i * .32, q.z + zu() * .35), V(zu() * .8, 3 + Math.random() * 2, zu() * .8), .13, .5 + Math.random() * .5, undefined, false, 0); L.welle(q, 6, .7); L.kugel(V(q.x, q.y + 1, q.z), 2.2, .9); }
    /* ---- Sie verschwindet: 'du' hat gewonnen, 'sie' hat gewonnen, 'weg' keiner ---- */
    S.geh = function (wer) {
      const F = S.an; if (!F || F.z === 'geht') return; const g = P(); F.z = 'geht'; F.t = 0; F.wer = wer; F.e.iFrames = 9; o.brichAb(F.e); F.e.staggerT = 9; F.e.vel && F.e.vel.set(0, 0, 0);
      if (wer === 'du') { g.du++; const letztes = g.du >= ENDE && !g.ende; if (letztes) { g.ende = true; F.ende = true; } sage(letztes ? 'ende' : 'geht'); } else if (wer === 'sie') { g.sie++; sage('siegt'); } else sage('geht'); uhr = wer === 'du' ? 560 + 60 * Math.min(g.treffen, 6) : 300; o.merken(); o.nachricht(F.wer, !!F.ende);
    };
    function fort(F) { const e = F.e; if (e.visual) saeule(e.pos); S.an = null; o.entferne(e); o.klang('geht'); if (F.wer === 'du') o.sieg(P(), !!F.ende); if (tafel) tafel.className = ''; }

    /* ---- Je Bild ---- */
    S.takt = function (dt) {
      const F = S.an; if (A) A.takt(dt, false); if (!F) {
        if (o.kampf()) { kampfT += dt; ruheT = 0; } else { ruheT += dt; if (ruheT > 30) kampfT = 0; } if (!o.nein()) uhr -= dt;
        if (uhr <= 0 && kampfT > 6 && ruheT > 2.5 && ruheT < 25 && o.reif()) { if (!S.komm()) uhr = 4; else kampfT = 0; } return; }
      const e = F.e; F.t += dt; if (F.redeCd > 0) F.redeCd -= dt; if (F.neuCd > 0) F.neuCd -= dt; if (F.offenT > 0) F.offenT -= dt; if (F.wehrT > 0) F.wehrT -= dt;
      if (o.weg(e)) { S.an = null; if (tafel) tafel.className = ''; uhr = 240; return; }
      if (F.z === 'kommt') {
        e.vel.x = e.vel.z = 0; e.staggerT = Math.max(e.staggerT || 0, .2); e.iFrames = 1; e.facing = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z); if (F.t > .16 && e.visual && !F.da) { F.da = true; e.visual.root.visible = true; if (e.visual.attackOneShot) e.visual.attackOneShot(0, 'sturzland', .9); o.ruck(.22); o.staub(e.pos); }
        if (F.t > .8 && !F.geredet) { F.geredet = 1; if (F.erste) { sage('zuerst'); } else sage('kommt'); } if (F.t > (F.erste ? 3.0 : 2.0) && F.geredet === 1) { F.geredet = 2; const l = S.liebling(); if (l && S.anteil(l) > .22) o.melde('REFLEX kennt deine ' + ARTEN[l] + ' schon. Wechsle ab!'); if (F.erste) sage('zuerst'); }
        if (F.t > (F.erste ? 4.4 : 2.6)) { F.z = 'kampf'; F.t = 0; e.iFrames = 0; e.staggerT = 0; e.state = 'chase'; e.target = 'player'; e.attackCd = .8; } anzeige(dt, F); return; }
      if (F.z === 'geht') { e.staggerT = 9; e.iFrames = 9; if (F.ende && F.t > 2.8 && !F.zwei) { F.zwei = true; sage('ende'); } if (F.t > (F.ende ? 6.6 : 2.4)) fort(F); return; }
      if (p.dead) { S.geh('sie'); return; } if (e.hp <= e.hpMin + .5) { S.geh('du'); return; }
      if (e.target !== 'player') { e.target = 'player'; e.state = 'chase'; } F.fernT = e.pos.distanceTo(p.pos) > 55 || o.nein(true) ? F.fernT + dt : 0; if (F.fernT > 9) { S.geh('weg'); return; }
      for (const q in F.k) F.k[q] = Math.max(0, F.k[q] - dt * .010); if (F.offenT > 0) e.staggerT = Math.max(e.staggerT || 0, .15); anzeige(dt, F);
    };

    /* ---- Was sie kennt, unter der Lebensleiste ---- */
    function anzeige(dt, F) {
      if (typeof document === 'undefined' || (bildT -= dt) > 0) return; bildT = .12;
      if (!tafel) { const s = document.createElement('style'); s.textContent = '#reflexTafel{display:none;justify-content:center;align-items:center;gap:8px;margin-bottom:7px;font:600 12.5px/1.2 system-ui,sans-serif;color:#dfe6ee}#reflexTafel.an{display:flex}#reflexTafel span{color:#ffb3bd}#reflexTafel div{position:relative;overflow:hidden;padding:4px 10px 6px;border-radius:6px;background:rgba(8,13,20,.74);transition:background .2s}#reflexTafel div i{position:absolute;left:0;bottom:0;height:3px;background:#ff5468;transition:width .2s}#reflexTafel div.zu{background:#7a1424;color:#fff}#reflexTafel.offen{width:max-content;margin:0 auto 7px;padding:5px 14px;border-radius:7px;background:#0d5c40;color:#eafff5;font-weight:800;font-size:14px}#reflexTafel.offen div{display:none}'; document.head.appendChild(s); tafel = document.createElement('div'); tafel.id = 'reflexTafel'; const bw = document.getElementById('bosswrap') || document.body; bw.insertBefore(tafel, bw.firstChild); }
      const l = Object.keys(F.k).filter((a) => F.k[a] > .06).sort((a, b) => F.k[b] - F.k[a]).slice(0, 4), offen = F.offenT > 0; tafel.className = 'an' + (offen ? ' offen' : ''); const t = offen ? 'Überrascht! Jetzt zuschlagen' : l.length ? '<span>Sie kennt</span>' + l.map((a) => '<div class="' + (F.k[a] >= KENNT ? 'zu' : '') + '">' + ARTEN[a] + '<i style="width:' + (F.k[a] * 100).toFixed(0) + '%"></i></div>').join('') : ''; if (tafel.alt !== t) { tafel.alt = t; tafel.innerHTML = t; }
    }
    S.stand = () => ({ uhr, kampfT, ruheT, an: !!S.an, z: S.an && S.an.z, k: S.an && Object.assign({}, S.an.k) }); S.bald = () => { uhr = 0; kampfT = 9; ruheT = 3; }; return S;
  };
  window.CITY_REFLEX.ARTEN = ARTEN; window.CITY_REFLEX.SAGT = SAGT;
  window.CITY_REFLEX.leer = () => ({ treffen: 0, du: 0, sie: 0, ende: false, h: {} });
  /* Speicherstand pruefen: nur bekannte Arten und vernuenftige Zahlen */
  window.CITY_REFLEX.pruefe = (r) => { const g = window.CITY_REFLEX.leer(), z = (v, b) => { v = Math.round(+v); return v >= 0 && v <= b ? v : 0; }; if (!r || typeof r !== 'object') return g; g.treffen = z(r.treffen, 9999); g.du = z(r.du, 9999); g.sie = z(r.sie, 9999); g.ende = !!r.ende; if (r.h && typeof r.h === 'object') for (const k in ARTEN) { const v = +r.h[k]; if (v > 0 && v < 1000) g.h[k] = +v.toFixed(2); } return g; };
})();
