/* ======================= MANOEVER: der erweiterte Kampf =======================
   Ergaenzt das vorhandene Kampfsystem, ersetzt es nicht. Alle Stellwerte
   stehen oben. Aus mit ?kampf=alt oder window.__WEBHERO_MANOEVER_ALT.

   Sprungangriff   Schlag oder Tritt Richtung Gegner ueberbrueckt bis zu 8,5 m
   Konterkette     nach einem Konter drei Anschlusstreffer von Gegner zu Gegner
   Rundumschlag    Schlag, Schlag, kurz warten, Schlag: trifft alle ringsum
   Fokus           1 heilt, 2 Spezialabschluss, 3 Netzwelle
   Umgebung        Waende, Parkautos, Masten und andere Ganoven tun weh
*/
(function () {
'use strict';
const WERTE = {
  sprung:  { ab: 3.3, bis: 8.5, tempo: 20, kurz: .17, lang: .40, flugAb: 4.6, hub: .62, blick: .80 },
  kette:   { fenster: 1.7, weiter: 1.35, weite: 9, schaden: [1.35, 1.6, 2.1], zeitlupe: .16 },
  rund:    { von: .20, bis: 1.05, ab: 2, radius: 3.8, schaden: 13, stoss: 8.5, hoch: 4.4, taumel: 1.15 },
  fokus:   { max: 3, jeSchaden: .0042, konter: .34, rund: .10, umgebung: .12, ko: .07, heilung: 40, boss: 45, welle: 8.5 },
  umgebung:{ ab: 3.8, sockel: 9, jeTempo: 1.7, max: 30, taumel: 1.4, pause: .7, dominoAb: 7.2 },
  schleuder: { abschluss: 15.5, kette: 18, fokus: 20 },
  boss: 1.3,                                             // Lebensfaktor fuer Bosse
  stil:    [[8, 'STARK'], [15, 'WILD'], [25, 'IRRE'], [40, 'LEGENDE']],
};

window.CITY_KAMPF = function (T, o) {
  const p = o.player, G = o.enemies, W = WERTE, klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  const Z = { fokus: 0, kette: null, wunsch: null, ruhe: 9, hub: 0, hubAlt: 0, zuletzt: [], art: 0, versteckt: new Set(), alarm: [], perfekt: 0,
    zaehler: { sprung: 0, kette: 0, rund: 0, wand: 0, auto: 0, mast: 0, domino: 0, heilung: 0, abschluss: 0, welle: 0, perfekt: 0 } };
  const uhr = () => o.elapsed(), kraft = () => o.kraft();
  const abst = (e) => Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
  const da = (e) => e && !e.dead && !e.gehalten && !e.anWand;

  /* ---------------- Fokus und Anzeige ---------------- */
  const feld = document.createElement('div'); feld.id = 'fokus';
  feld.innerHTML = '<div class="fbalken"><i></i><i></i><i></i></div><div class="fhilfe"><b>1</b>Heilen <b>2</b>Finale <b>3</b>Welle</div>';
  const stil = document.createElement('style');
  stil.textContent = `#fokus{margin-top:7px;font-size:11px;letter-spacing:.2px;white-space:nowrap;color:#dfe9f5;text-shadow:0 1px 3px #000a}
    #fokus .fbalken{display:flex;gap:5px}#fokus .fbalken i{position:relative;display:block;width:58px;height:8px;border-radius:2px;background:#0b1420b0;box-shadow:inset 0 0 0 1px #ffffff2e;overflow:hidden;transform:skewX(-18deg)}
    #fokus .fbalken i::after{content:'';position:absolute;inset:0;width:var(--v,0%);background:linear-gradient(90deg,#2f8fd8,#7fe0ff);transition:width .16s}
    #fokus .fbalken i.voll::after{background:linear-gradient(90deg,#52c9ff,#d8fbff)}#fokus .fbalken i.voll{box-shadow:0 0 9px #6fdcffb0,inset 0 0 0 1px #d8fbff90}
    #fokus .fhilfe{margin-top:4px;opacity:.42;transition:opacity .2s}#fokus.geht .fhilfe{opacity:1}
    #fokus .fhilfe b{display:inline-block;min-width:13px;text-align:center;margin:0 4px 0 7px;padding:0 3px;border-radius:3px;background:#ffffff24;font-size:11px}#fokus .fhilfe b:first-child{margin-left:0}
    #fokus u{text-decoration:none}#fokus .gross,#fokus.ent .norm{display:none}#fokus.ent .gross{display:inline;color:#ffd23c;font-weight:800;letter-spacing:.6px;animation:ent310 1s ease-in-out infinite alternate}#fokus.ent .fbalken i.voll::after{background:linear-gradient(90deg,#ffb02a,#fff0b0)}#fokus.ent .fbalken i.voll{box-shadow:0 0 11px #ffc94ac0,inset 0 0 0 1px #fff3c890}@keyframes ent310{from{text-shadow:0 0 2px #ffb02a40}to{text-shadow:0 0 11px #ffb02ae0}}
    body.touch #fokus .fhilfe{display:none}
    #tknoepfe .treihe.r4{order:-1}
    @media (max-width:400px){body.touch #kampfHinweis:not([hidden]){bottom:calc(252px + env(safe-area-inset-bottom,0px))}}
    #perfekt{position:absolute;inset:0;pointer-events:none;opacity:0;box-shadow:inset 0 0 150px 30px #54c8ffb0}
    #stil{display:block;font-size:15px;letter-spacing:3px;color:#7fe0ff;font-style:normal;min-height:18px}
    #combo.takt #comboN{color:#7fe0ff}`;
  document.head.appendChild(stil);
  const anker = document.getElementById('symb'); if (anker) anker.parentNode.insertBefore(feld, anker);
  const blende = document.createElement('div'); blende.id = 'perfekt'; const hud = document.getElementById('hud'); if (hud) hud.appendChild(blende);
  const stilEl = document.createElement('span'); stilEl.id = 'stil'; const combo = document.getElementById('combo'); if (combo) combo.appendChild(stilEl);
  const teile = [...feld.querySelectorAll('i')]; let alt = '';
  function zeige() {
    const s = Z.fokus.toFixed(2) + '|' + stufe(); if (s === alt) return; alt = s;
    teile.forEach((t, i) => { const v = klemm(Z.fokus - i, 0, 1); t.style.setProperty('--v', (v * 100).toFixed(0) + '%'); t.className = v >= .999 ? 'voll' : ''; });
    feld.className = (Z.fokus >= .999 ? 'geht' : '') + (Z.fokus >= 2.999 && o.entfesselt && o.entfesselt() ? ' ent' : ''); stilEl.textContent = stufe();
  }
  /* Beschriftung der Tasten 1, 2, 3 - jeder Held nennt seine anders */
  function namen(l) { l = l || ['Heilen', 'Finale', 'Welle']; feld.querySelector('.fhilfe').innerHTML = l.map((n, i) => '<span><b>' + (i + 1) + '</b>' + (i === 2 ? '<u class="norm">' + n + '</u><u class="gross">' + (o.entfesselt && o.entfesselt() || n) + '</u>' : n) + '</span>').join(' '); }
  namen();
  function stufe() { let s = ''; if (p.combo > 0) for (const [n, t] of W.stil) if (p.combo >= n) s = t; return s; }
  /* In einer Menge faellt dauernd jemand um: dort fuellt sich der Fokus langsamer, sonst kaeme der grosse Moment alle zehn Sekunden */
  const dichte = () => o.menge && o.menge() > 6 ? .5 : 1;
  function gib(v) { const vor = Math.floor(Z.fokus + 1e-6); Z.fokus = klemm(Z.fokus + v, 0, W.fokus.max); if (Math.floor(Z.fokus + 1e-6) > vor && o.SFX.fokus) o.SFX.fokus(); }
  function nimm(n) { if (Z.fokus < n - .001) { o.popupScreen(n > 1 ? 'Dafür braucht es ' + n + ' volle Fokus-Felder' : 'Fokus noch nicht voll: triff, weiche aus, wechsle die Angriffe'); return false; } Z.fokus -= n; return true; }

  /* ---------------- Ziel in der Ferne ---------------- */
  function weg(e) {
    const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
    const nach = new T.Vector3(e.pos.x - dx / d * .95, p.pos.y, e.pos.z - dz / d * .95);
    return Math.abs(e.pos.y - p.pos.y) <= .85 && o.frei(p.pos, nach, p.radius, 1.5) >= .97 && o.zielFrei(e);
  }
  function fern(richtung, bis, eng, ohne) {
    const sicht = richtung || { x: Math.sin(p.facing), z: Math.cos(p.facing) }; let b = null, w = 1e9;
    for (const e of G) {
      if (!da(e) || e === ohne || e.inDerLuft > .2) continue; const d = abst(e); if (d > bis || (e.target !== 'player' && !e.boss && d > 6.5)) continue;
      const s = ((e.pos.x - p.pos.x) * sicht.x + (e.pos.z - p.pos.z) * sicht.z) / (d || 1); if (s < eng) continue;
      const v = d * .6 + (1 - s) * (richtung ? 7 : 3); if (v < w && weg(e)) { w = v; b = e; } }
    return b;
  }
  const fernZiel = (richtung) => fern(richtung, W.sprung.bis, W.sprung.blick) || (richtung ? null : fern(o.blick(), W.sprung.bis, .86));

  /* ---------------- Entscheidung beim Tastendruck ----------------
     Liefert eine besondere Technik oder null (dann gilt die normale Kombo). */
  const FERTIG = [{ art: 'kick', ziel: .60, arm: 'R', finisher: true }, { art: 'luftangriff', ziel: .74, arm: 'R', finisher: true, frei: true, boden: true }, { art: 'knie', ziel: .62, arm: 'R', finisher: true, frei: true }];
  const KETTE = [{ art: 'hook', ziel: .34, arm: 'L' }, { art: 'kick', ziel: .44, arm: 'R' }, { art: 'kick', ziel: .52, arm: 'R', finisher: true }];
  function vorAngriff(type, richtung) {
    if (Z.wunsch) { const w = Z.wunsch; Z.wunsch = null; return w; }
    if (!p.onGround || type === 'uppercut') return null;
    if (Z.kette && !(p.konterT > 0)) {
      const ziel = (richtung && fern(richtung, W.kette.weite, .55, Z.kette.letzter)) || fern(null, W.kette.weite, -1, Z.kette.letzter) || (da(Z.kette.letzter) && abst(Z.kette.letzter) < W.kette.weite && weg(Z.kette.letzter) ? Z.kette.letzter : null);
      if (ziel) return { ziel, k: KETTE[Z.kette.n], kette: Z.kette.n + 1 };
    }
    if (type === 'punch' && !p.symAn && (p.stufe || 0) >= W.rund.ab && p.comboTimer > 0 && Z.ruhe >= W.rund.von && Z.ruhe <= W.rund.bis) {
      let n = 0, nah = null, w = 9; for (const e of G) { if (!da(e)) continue; const d = abst(e); if (d > W.rund.radius || Math.abs(e.pos.y - p.pos.y) > .9) continue; n++; if (d < w && o.zielFrei(e)) { w = d; nah = e; } }
      if (n > 1 && nah) return { ziel: nah, k: { art: 'spin_l', ziel: .56, arm: 'R', frei: true, rund: true }, rund: true };
    }
    return null;
  }
  /* Rundumschlag nur, wenn wirklich mehrere dicht stehen. Gegen einen allein
     flog er sieben Meter weg, und der naechste Schlag ging ins Leere. */
  function umringt() { let n = 0; for (const e of G) if (da(e) && abst(e) <= W.rund.radius && Math.abs(e.pos.y - p.pos.y) <= .9) n++; return n > 1; }
  /* 1..0, solange das Zeitfenster fuer den Rundumschlag offen ist */
  function rundOffen() { return !p.attack && !p.symAn && p.onGround && (p.stufe || 0) >= W.rund.ab && p.comboTimer > 0 && Z.ruhe >= W.rund.von && Z.ruhe <= W.rund.bis && umringt() ? 1 - (Z.ruhe - W.rund.von) / (W.rund.bis - W.rund.von) + .01 : 0; }
  function sprungDauer(weite) { return klemm(weite / W.sprung.tempo, W.sprung.kurz, W.sprung.lang); }
  function nachAngriff(a, neu, abstand) {
    if (neu) { a.kette = neu.kette || 0; a.rund = !!neu.rund; a.fokus = !!neu.fokus; a.bodenSchlag = !!(neu.k && neu.k.boden); a.frei = !!(neu.k && neu.k.frei); }
    const b = a.tritt; if (!b || !b.ziel || !(b.vorlauf > 0)) return;
    if (abstand < W.sprung.ab) return;
    b.schnell = true; Z.zaehler.sprung++; b.vorlaufMax = b.vorlauf;
    if (abstand > W.sprung.flugAb) { b.flug = true; o.held().attackOneShot(0, abstand > 6.4 && o.held().hatClip('frontflip') ? 'frontflip' : 'kunst_b', abstand > 6.4 ? b.vorlauf * 1.25 : b.vorlauf * 2.6); }
    o.SFX.swoosh(); if (kraft() > .9) o.kamImpuls(.35);
  }

  /* ---------------- Treffer ---------------- */
  const schaden = (a, e) => a.fokus ? 1 : a.kette ? W.kette.schaden[a.kette - 1] || 1.5 : 1;
  const festSchaden = (a, e) => a.fokus ? (e.boss ? W.fokus.boss : e.hp + 6) : 0;
  function treffer(a, e, konter) {
    merke(a.rund ? 'rund' : a.kette ? 'kette' : a.art);
    /* In der Menge geht ein Schlag durch: wer direkt daneben steht, bekommt etwas ab. Gegen zwei oder drei bleibt alles wie gewohnt. */
    if (!a.rund && !a.bodenSchlag && !a.hebt && e && !e.boss) { const l = G.filter((q) => da(q) && !q.boss && !(q.iFrames > 0) && !q.nieder && abst(q) < 3.1 && Math.abs(q.pos.y - p.pos.y) < 1.1); if (l.length >= 4) { const zx = e.pos.x - p.pos.x, zz = e.pos.z - p.pos.z, zl = Math.hypot(zx, zz) || 1; let n = 0;
      for (const q of l) { if (q === e || n >= 3) continue; const x = q.pos.x - p.pos.x, z = q.pos.z - p.pos.z, d = Math.hypot(x, z) || 1; if ((x * zx + z * zz) / d / zl < -.1) continue; n++; Z.zaehler.schwung = (Z.zaehler.schwung || 0) + 1; o.brichAb(q); o.schadeGegner(q, a.finisher ? 13 : 7, 'kick'); if (q.dead) { q.vel.set(x / d * 7, 4, z / d * 7); continue; } if (a.finisher && o.wucht && o.wucht(q, x / d * 9, 4.6, z / d * 9)) continue; q.staggerT = Math.max(q.staggerT || 0, .55); q.vel.x += x / d * 3; q.vel.z += z / d * 3; o.reaktion(q, o.richtung(q, p.pos.x, p.pos.z), .7); } } }
    if (konter) { Z.kette = { t: W.kette.fenster, n: 0, letzter: e }; gib(W.fokus.konter * .5); o.popupScreen('Kette offen: weiter schlagen!'); }
    if (a.kette) {
      Z.zaehler.kette++; o.popupWorld('KETTE ×' + a.kette, e.pos, '#7fe0ff'); gib(.05 * a.kette); if (kraft() > .9) o.zeitlupe(W.kette.zeitlupe);
      Z.kette = a.kette >= 3 ? null : { t: W.kette.weiter, n: a.kette, letzter: e }; e.staggerT = Math.max(e.staggerT, .9); o.brichAb(e);
    }
    if (a.rund) {
      Z.zaehler.rund++; o.popupWorld('RUNDUMSCHLAG!', e.pos, '#ffd23c'); p.stufe = 0; let n = 0;
      for (const q of G) { if (!da(q) || q.iFrames > 0) continue; const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if (d > W.rund.radius || Math.abs(q.pos.y - p.pos.y) > .9 || !o.zielFrei(q)) continue;
        if (!q.boss) o.brichAb(q); if (q !== e) o.schadeGegner(q, W.rund.schaden, 'kick'); const f = q.boss ? .25 : 1;
        q.vel.x = dx / d * W.rund.stoss * f; q.vel.z = dz / d * W.rund.stoss * f; q.vel.y = W.rund.hoch * f; q.staggerT = Math.max(q.staggerT, W.rund.taumel * (q.boss ? .4 : 1)); o.reaktion(q, o.richtung(q, p.pos.x, p.pos.z), 1); n++; p.combo += q === e ? 0 : 1; }
      gib(W.fokus.rund * n); ring(p.pos, W.rund.radius, 0xbfe6ff); o.staub(p.pos, 1.7);
      if (o.regie) o.regie.treffer('finisher', null, e.pos.x - p.pos.x, e.pos.z - p.pos.z, null, kraft());
    }
    if (a.bodenSchlag) { const m = e.pos.clone(); m.y = o.boden(m.x, m.z); if (kraft() > 0 && !o.bruch(m, .85)) o.staub(m, 1.9); ring(m, 4, 0xffd9a0); e.vel.set(0, -3, 0);
      for (const q of G) { if (!da(q) || q === e || q.boss) continue; const dx = q.pos.x - m.x, dz = q.pos.z - m.z, d = Math.hypot(dx, dz) || 1; if (d > 4 || Math.abs(q.pos.y - m.y) > 1) continue; o.brichAb(q); o.schadeGegner(q, 14 * (1.2 - d / 4), 'kick'); q.vel.set(dx / d * 7.5, 4.6, dz / d * 7.5); q.staggerT = Math.max(q.staggerT, 1.1); } }
    if (a.fokus) { Z.zaehler.abschluss++; o.popupWorld('FOKUS-ABSCHLUSS!', e.pos, '#7fe0ff'); if (kraft() > .9) o.kamImpuls(1); }
  }
  /* Abschluesse schleudern. Der Flug laeuft ueber die vorhandene Wurfphysik und kann andere umreissen. */
  function schleudern(a, e, nx, nz) {
    if (e.boss || a.bodenSchlag || a.hebt) return; const v = a.fokus ? W.schleuder.fokus : a.kette >= 3 ? W.schleuder.kette : a.finisher ? W.schleuder.abschluss : 0; if (!v) return;
    if (o.wucht && o.wucht(e, nx * v, 5.6, nz * v)) return; const f = 1 - ((e.typ && e.typ.standfest) || 0) * .35; e.vel.set(nx * v * f, 5.4, nz * v * f); if (!e.dead) { e.geworfen = 1.1; e.staggerT = Math.max(e.staggerT, 1.5); } e.schleuder = true;
  }
  function merke(art) { Z.zuletzt.push(art); if (Z.zuletzt.length > 5) Z.zuletzt.shift(); }
  function schadenGemacht(e, dmg) {
    const l = Z.zuletzt, gleich = l.length ? l.filter((x) => x === l[l.length - 1]).length : 1;        // Abwechslung lohnt sich
    gib(dichte() * (Math.min(dmg, 40) * W.fokus.jeSchaden * (gleich >= 4 ? .5 : gleich <= 2 ? 1.3 : 1) + (e.hp <= 0 ? W.fokus.ko : 0)));
  }
  function perfekt(e) { Z.zaehler.perfekt++; gib(W.fokus.konter); if (kraft() > .2) Z.perfekt = 1; if (o.SFX.perfekt) o.SFX.perfekt(); ring(p.pos, 2.2, 0x7fe0ff); }
  function getroffen() { Z.kette = null; Z.wunsch = null; }

  /* ---------------- Fokus-Techniken ---------------- */
  const bereit = () => o.held() && !p.dead && p.state !== 'climb' && p.state !== 'swing' && !p.haeltGegner && !(p.rollT > 0);
  function heilen() {
    if (p.dead) return; if (p.hp >= o.hpMax - .5) { o.popupScreen('Volle Gesundheit'); return; } if (!nimm(1)) return;
    p.hp = Math.min(o.hpMax, p.hp + W.fokus.heilung); Z.zaehler.heilung++; ring(p.pos, 1.6, 0x86ffb0); o.popupWorld('+' + W.fokus.heilung, p.pos, '#86ffb0'); if (o.SFX.perfekt) o.SFX.perfekt(); o.updateHUD();
  }
  function abschluss() {
    if (!bereit() || !p.onGround) return; if (p.attack && !p.attack.hitDone) return;
    if (Z.fokus < .999) { nimm(1); return; }
    const r = o.eingabe(), ziel = (r && fern(r, 9, .6)) || (da(p.ziel) && abst(p.ziel) < 9 && weg(p.ziel) ? p.ziel : null) || fern(null, 9, -1);
    if (!ziel) { o.popupScreen('Kein Gegner in Reichweite'); return; }
    nimm(1); p.attack = null; p.attackCd = 0; p.attackBuffer = null; p.iFrames = Math.max(p.iFrames, 1.0);
    o.brichAb(ziel); ziel.staggerT = Math.max(ziel.staggerT, .8); ziel.vel.x = ziel.vel.z = 0; ziel.iFrames = 0; ziel.blockT = 0;
    /* Dicht genug: greifen (finisher.js). Sonst einer der drei Spruenge. */
    if (aus.finisher && aus.finisher.start(ziel)) { Z.zaehler.abschluss++; merke('griff'); return; }
    const k = FERTIG[Z.art++ % FERTIG.length]; Z.wunsch = { ziel, k: o.held().hatClip(k.art) || k.art === 'kick' ? k : FERTIG[0], fokus: true }; o.angriff('kick', r);
    Z.wunsch = null;
  }
  function welle() {
    if (!bereit()) return; if (Z.fokus < 1.999) { nimm(2); return; }
    const l = G.filter((e) => da(e) && abst(e) < W.fokus.welle && Math.abs(e.pos.y - p.pos.y) < 3).sort((a, b) => abst(a) - abst(b)).slice(0, 8);
    if (!l.length) { o.popupScreen('Kein Gegner in Reichweite'); return; } nimm(2); Z.zaehler.welle++;
    if (o.eigeneWelle && o.eigeneWelle()) return;             // Helden ohne Netz, siehe kobalt.js
    /* Erst sammeln (Arme an die Brust, Knie beugen), dann aufreissen: die
       Netze fliegen genau im Moment, in dem sich die Arme oeffnen. */
    p.attack = { type: 'web', art: 'netzwelle', t: 0, dauer: .66, hitDone: true }; p.attackCd = .6; p.iFrames = Math.max(p.iFrames, .7);
    p.wellenT = .0001; Z.wurf = { t: .2, l }; o.SFX.swoosh && o.SFX.swoosh();
  }
  function wellenWurf(l) {
    l = l.filter(da);
    l.forEach((e, i) => { const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; o.brichAb(e);
      const h = i & 1 ? 'L' : 'R', von = o.hand ? o.hand(new T.Vector3(), h) : new T.Vector3(p.pos.x, p.pos.y + 1.35, p.pos.z);
      o.faden(von, new T.Vector3(e.pos.x, e.pos.y + 1.1, e.pos.z), h, true); if (o.fang) o.fang(von, e, 1.2);
      o.schadeGegner(e, 6, 'web'); if (e.dead) return; for (let k = e.boss || (o.schwer && o.schwer(e)) ? 2 : 3; k-- && !e.dead;) o.netz(e); if (!e.anWand && !e.boss) { e.vel.x = dx / d * 4; e.vel.z = dz / d * 4; } });
    ring(p.pos, W.fokus.welle, 0xe6f6ff); o.SFX.web(); o.hitstop(.07); o.popupScreen('NETZWELLE: ' + l.length + ' erwischt'); if (o.regie) o.regie.treffer('finisher', null, Math.sin(p.facing), Math.cos(p.facing), null, kraft());
  }

  /* ---------------- Umgebung ---------------- */
  function wogegen(e, nx, nz) {
    const r = e.radius + .16; let b = null;
    for (const c of o.kollider(e.pos.x, e.pos.z)) { if (e.pos.x < c.x0 - r || e.pos.x > c.x1 + r || e.pos.z < c.z0 - r || e.pos.z > c.z1 + r || c.h < e.pos.y + .5 || (c.y0 !== undefined && c.y0 > e.pos.y + 1.7)) continue; if (!b || c.parkAuto || (!b.parkAuto && c.h > b.h)) b = c; }
    return b;
  }
  function klatsch(e, c, tempo, nx, nz) {
    const auto = c && c.parkAuto, mast = c && !auto && (c.klein || c.x1 - c.x0 < 1.2 && c.z1 - c.z0 < 1.2), art = auto ? 'auto' : mast ? 'mast' : 'wand', q = new T.Vector3(e.pos.x - nx * .3, e.pos.y + (auto ? .85 : 1.15), e.pos.z - nz * .3);
    Z.zaehler[art]++; e.slamBis = uhr() + W.umgebung.pause;
    if (o.regie) o.regie.treffer('schwer', q, nx, nz, e, kraft(), auto ? 0xbfe9ff : 0xffd9a0); else o.funken(q, 1.7, 0xffd23c);
    o.staub(e.pos, auto ? .9 : 1.5); o.hitstop(.075); if (o.SFX.wucht) o.SFX.wucht(.9, p.combo); if (auto || mast) o.SFX.crash(auto ? .5 : .28, 0); if (auto) alarmAn(c);
    o.popupWorld(auto ? 'GEGEN DEN WAGEN!' : mast ? 'VOLL DAGEGEN!' : 'GEGEN DIE WAND!', e.pos, '#ffd23c'); o.punkte(40, '', e.pos); gib(W.fokus.umgebung); o.mut(e.pos, .16, 10);
  }
  function aufprall(e, vx, vz) {
    if (e.dead || e.slamBis > uhr() || e.wandFinish || e.luftFinish || e.anWand || e.gehalten || e.kontaktZeit === uhr()) return;
    const dx = e.vel.x - vx, dz = e.vel.z - vz, stoss = Math.hypot(dx, dz);
    if (stoss > W.umgebung.ab) {
      const nx = dx / stoss, nz = dz / stoss, c = wogegen(e, nx, nz); klatsch(e, c, stoss, nx, nz);
      e.geworfen = 0; e.vel.set(nx * 2.4, 2.2, nz * 2.4); o.schadeGegner(e, Math.min(W.umgebung.max, W.umgebung.sockel + (stoss - W.umgebung.ab) * W.umgebung.jeTempo) * (e.boss ? .6 : 1), 'kick');
      if (!e.dead) { e.staggerT = Math.max(e.staggerT, W.umgebung.taumel * (e.boss ? .5 : 1)); if (!e.boss) { e.poiseRest = .001; o.brichAb(e); } o.reaktion(e, 'hinten', 1); } return; }
    if (e.geworfen > 0 || e.boss || e.dominoBis > uhr() || Math.hypot(vx, vz) < W.umgebung.dominoAb) return;
    for (const q of G) { if (q === e || !da(q) || q.boss || q.iFrames > 0 || q.dominoBis > uhr() || Math.hypot(q.pos.x - e.pos.x, q.pos.z - e.pos.z) > 1.05 || Math.abs(q.pos.y - e.pos.y) > 1.2) continue;
      Z.zaehler.domino++; e.dominoBis = q.dominoBis = uhr() + .6; o.brichAb(q); q.vel.set(vx * .62, 3, vz * .62); q.staggerT = Math.max(q.staggerT, .85); o.reaktion(q, o.richtung(q, e.pos.x, e.pos.z), .9); o.schadeGegner(q, 7, 'kick'); e.vel.x *= .5; e.vel.z *= .5; gib(.05); break; }
  }
  /* K.o. im Flug: nicht mehr durch Waende, und am Boden einmal nachfedern. */
  function leiche(e, dt) {
    const v = Math.hypot(e.vel.x, e.vel.z); if (v < 2 || e.luftFinish) return; const nach = new T.Vector3(e.pos.x + e.vel.x * dt * 1.6, e.pos.y, e.pos.z + e.vel.z * dt * 1.6), f = o.frei(e.pos, nach, e.radius, 1.1);
    if (f >= .98) return; const nx = -e.vel.x / v, nz = -e.vel.z / v, c = wogegen({ pos: nach, radius: e.radius }, nx, nz); if (v > 6 && !e.gewandet) { e.gewandet = true; klatsch(e, c, v, nx, nz); } e.vel.x = nx * 1.8; e.vel.z = nz * 1.8; }
  const flugNeigung = (e) => !e.liegt && e.schleuder && !e.luftFinish && Math.hypot(e.vel.x, e.vel.z) > 3 ? -.95 : 0;
  function nachfedern(e, gy) {
    if (e.luftFinish || e.gefedert || e.vel.y > -5.5) return false; e.gefedert = true; e.pos.y = gy + .01; e.vel.y = Math.min(3.8, -e.vel.y * .36); e.vel.x *= .62; e.vel.z *= .62; o.staub(e.pos, 1.0); if (o.SFX.wucht) o.SFX.wucht(.35, 0); return true; }

  /* ---------------- Bodenring und Alarmanlage ---------------- */
  const ringe = []; let rn = 0; const ringG = new T.PlaneGeometry(2, 2); ringG.rotateX(-Math.PI / 2);
  for (let i = 0; i < 4; i++) { const m = new T.Mesh(ringG, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { u: { value: 1 }, f: { value: new T.Color() } }, vertexShader: 'varying vec2 q; void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 q; uniform float u; uniform vec3 f; void main(){ float r=length(q),k=1.-pow(1.-u,3.),b=.05+.12*(1.-u); float a=smoothstep(k-b*2.,k-b*.3,r)*(1.-smoothstep(k-b*.3,k,r)); a+=.22*(1.-u)*smoothstep(k,0.,r)*step(r,k); gl_FragColor=vec4(f*a*(1.-u)*1.05,1.); }' })); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; m.name = 'Kampfring'; o.szene.add(m); ringe.push({ m, t: 1 }); }
  function ring(ort, r, farbe) { if (kraft() < .2) return; const R = ringe[rn++ % 4]; R.t = 0; R.m.visible = true; R.m.position.set(ort.x, ort.y + .07, ort.z); R.m.scale.set(r, 1, r); R.m.material.uniforms.f.value.setHex(farbe); }
  const blink = new T.InstancedMesh(new T.SphereGeometry(.11, 8, 6), new T.MeshBasicMaterial({ color: 0xffa21c }), 12); blink.count = 0; blink.frustumCulled = false; blink.name = 'Warnblinker'; o.szene.add(blink); const M = new T.Matrix4();
  function alarmAn(c) { if (Z.alarm.some((a) => a.c === c)) return; if (Z.alarm.length > 2) Z.alarm.shift(); Z.alarm.push({ c, t: 6, cd: 0 }); }

  /* ---------------- je Bild ---------------- */
  function vor() { const H = o.held(); if (Z.hubAlt && H) { H.root.position.y -= Z.hubAlt; } Z.hubAlt = 0; for (const r of Z.versteckt) r.visible = true; Z.versteckt.clear(); }
  function takt(echt, dt) {
    if (p.wellenT > 0) { p.wellenT += dt; if (p.wellenT > .66 || p.dead) p.wellenT = 0; }
    if (Z.wurf && (Z.wurf.t -= dt) <= 0) { const l = Z.wurf.l; Z.wurf = null; if (!p.dead) wellenWurf(l); }
    const a = p.attack; Z.ruhe = a ? 0 : Z.ruhe + dt; if (Z.kette && (Z.kette.t -= dt) <= 0) Z.kette = null;
    const b = a && a.tritt, H = o.held(); if (H && b && b.flug && b.vorlauf > 0) { const u = 1 - b.vorlauf / b.vorlaufMax; Z.hubAlt = Math.sin(Math.PI * klemm(u, 0, 1)) * W.sprung.hub; H.root.position.y += Z.hubAlt; }
    for (const R of ringe) if (R.m.visible) { R.t += echt / .5; if (R.t >= 1) R.m.visible = false; else R.m.material.uniforms.u.value = R.t; }
    if (Z.perfekt > 0) { Z.perfekt = Math.max(0, Z.perfekt - echt * 2.4); blende.style.opacity = (Z.perfekt * .8).toFixed(2); }
    if (combo) combo.classList.toggle('takt', rundOffen() > 0);
    let n = 0; for (let i = Z.alarm.length - 1; i >= 0; i--) { const A = Z.alarm[i]; A.t -= dt; A.cd -= dt; const c = A.c, x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2, d = Math.hypot(x - p.pos.x, z - p.pos.z); if (A.t <= 0 || d > 60) { Z.alarm.splice(i, 1); continue; }
      if (A.cd <= 0) { A.cd = .95; o.SFX.autoAlarm(.05 * klemm(1 - d / 60, 0, 1), 0); } if (A.cd > .47) for (const sx of [-1, 1]) for (const sz of [-1, 1]) blink.setMatrixAt(n++, M.makeTranslation(x + sx * (c.x1 - c.x0) * .46, .72, z + sz * (c.z1 - c.z0) * .46)); }
    blink.count = n; if (n) blink.instanceMatrix.needsUpdate = true;
    /* Steht ein Ganove direkt vor der Linse, wird er fuer dieses Bild ausgeblendet. */
    const k = o.kamera.position; for (const e of G) { const r = e.visual && e.visual.root; if (!r || !r.visible) continue; const y = klemm(k.y, e.pos.y + .3, e.pos.y + (e.nieder ? .5 : 1.7)); if (Math.hypot(k.x - e.pos.x, k.y - y, k.z - e.pos.z) < .95) { r.visible = false; Z.versteckt.add(r); } }
    zeige();
  }
  const aus = { ring, alarmAn, finisher: null, rundOffen, vorAngriff, fernZiel, sprungDauer, nachAngriff, schaden, festSchaden, treffer, schleudern, schadenGemacht, perfekt, getroffen, heilen, abschluss, welle, nimm, namen, aufprall, leiche, flugNeigung, nachfedern, vor, takt, Z, WERTE, gib };
  return aus;
};
window.CITY_KAMPF.WERTE = WERTE;
})();
