/* ======================= Gangkampf: wie Gegner stehen, gehen und zusammenhalten =======================
   Die Gegner dachten schon mit (Deckung, Angst, Rueckzug), man sah es ihnen
   nur nicht an: beim Umkreisen spielten sie den normalen Gehschritt ab, die
   Fuesse rutschten, und alle sieben Typen standen gleich da.

   - Schritt   Im Kampf setzt jeder echte Schritte in jede Richtung
               (fussArbeit in game.js), im Lauf steht der Ballen fest
               (laufSchritt). Weiter weg laeuft die Bewegungsdatei.
   - Stil      Haltung, Schrittweite und Takt je Typ: der Brecher stampft,
               der Flinke taenzelt, der Waechter schiebt sich vor.
   - Schlaege  jeder Typ hat eigene, mit sichtbarem Ausholen (schlag).
   - Gruppe    sie helfen sich auf, erschrecken, spotten und halten fest.
   window.CITY_GANGKAMPF(THREE, o) -> { TEMPO, STIL, SCHLAG, schritt, beine, schlag, schlagHaltung } */
(function () {
  'use strict';
  window.CITY_GANGKAMPF = function (T, o) {
    const klemm = (x, a, b) => x < a ? a : x > b ? b : x, S = {};
    /* So schnell traegt die Bewegungsdatei die Figur wirklich (nachgemessen am Standfuss) */
    S.TEMPO = { walk: 1.62, run: 4.6, sprint: 4.3 };
    /* breite, vorn: Stand in Metern - tief: Knie - hub: Fusshoehe - dauer: Schrittzeit
       wankt, deckt: Haltung nach einem Treffer und wie sehr er die Arme hochnimmt
       federn, takt: Wippen - taenzel: Pause zwischen kleinen Zwischenschritten */
    const STIL = S.STIL = {
      schlaeger: { stand: 'g_stand', wankt: 'g_wund', deckt: 0.35, breite: .17, vorn: .22, tief: .085, hub: .075, dauer: .27, federn: .014, takt: 3.1, knie: .30, taenzel: 1.7 },
      brecher: { stand: 'g_stand', wankt: 'g_wund', deckt: 0, breite: .25, vorn: .15, tief: .10, hub: .13, dauer: .42, federn: .010, takt: 1.6, knie: .44, taenzel: 0 },
      flink: { stand: 'g_stand', wankt: 'g_wund', deckt: 0.75, breite: .12, vorn: .21, tief: .11, hub: .07, dauer: .18, federn: .030, takt: 11, knie: .24, taenzel: .34 },
      waechter: { stand: 'g_schild', wankt: 'g_schild', deckt: 0.0, breite: .19, vorn: .26, tief: .13, hub: .05, dauer: .30, federn: .008, takt: 2, knie: .32, taenzel: 2.6, fuehrt: 'left' },
      duellant: { stand: 'g_fechter', wankt: 'g_wund', deckt: 0.45, breite: .08, vorn: .33, tief: .10, hub: .05, dauer: .20, federn: .014, takt: 4, knie: .22, taenzel: .8 },
      stuermer: { stand: 'g_stand', wankt: 'g_wund', deckt: 0.25, breite: .21, vorn: .24, tief: .16, hub: .08, dauer: .24, federn: .020, takt: 5, knie: .38, taenzel: .9 },
      werfer: { stand: 'warten', wankt: 'g_wund', deckt: 0.5, breite: .14, vorn: .16, tief: .05, hub: .07, dauer: .28, federn: .010, takt: 2.4, knie: .26, taenzel: 1.9 },
    };
    const stil = S.stil = (e) => STIL[e.typ && e.typ.art] || STIL.schlaeger, p = o.player;
    const nah = (e) => Math.abs(e.pos.x - p.pos.x) + Math.abs(e.pos.z - p.pos.z) < 19;

    /* ---- Eigene Schlaege ----
       clip mit vier Stellen in Sekunden: von (Anfang), hol (ausgeholt, so lange
       er warnt), treff (Kontakt), bis (Ende). zeit = Ausholen, dauer = Schlag,
       weit = wie weit er dabei vorgeht, beben = trifft den Boden ringsum. */
    const H = (name, clip, z, w) => Object.assign({ name, art: 'punch', clip, z, treff: .36, dauer: .60, zeit: .46, reichweite: 1.30, kontakt: .74, wucht: 1 }, w);
    const SCHLAG = S.SCHLAG = {
      jab_r: H('jab_r', 'g_gerade_r', [0, .08, .32, .80], { dauer: .46, zeit: .40, wucht: .85 }), jab_l: H('jab_l', 'g_gerade_l', [.05, .22, .42, .88], { dauer: .48, zeit: .40, wucht: .9 }),
      dreh: H('dreh', 'g_tritt_dreh', [0, .22, .62, 1.30], { art: 'kick', dauer: .82, treff: .42, zeit: .52, reichweite: 1.62, kontakt: .94, wucht: 1.45, kegel: .1, schub: 4 }), rund: H('rund', 'g_tritt_rund', [0, .12, .42, 1.15], { art: 'kick', dauer: .72, treff: .38, zeit: .48, reichweite: 1.55, kontakt: .92, wucht: 1.25, kegel: .1 }),
      vorn: H('vorn', 'g_tritt_vorn', [0, .17, .43, 1.05], { art: 'kick', dauer: .72, treff: .36, zeit: .50, reichweite: 1.50, kontakt: .84, wucht: 1.2, schub: 3 }), hart: H('hart', 'g_tritt_hart', [.1, .42, .80, 1.55], { art: 'kick', dauer: .86, treff: .36, zeit: .60, reichweite: 1.55, kontakt: .90, wucht: 1.5, schub: 6, schwer: true }),
      haken: H('haken', 'g_haken', [0, .17, .30, .47], { art: 'hook', dauer: .74, treff: .26, zeit: .56, reichweite: 1.60, kontakt: .98, wucht: 1.35, kegel: .2 }),
      hammer: H('hammer', 'g_hammer', [0, .50, .80, 1.55], { dauer: .98, treff: .30, zeit: .72, reichweite: 1.70, kontakt: .96, wucht: 1.6, schwer: true, beben: 2.3 }), boden: H('boden', 'g_boden', [.1, .38, .74, 1.45], { dauer: 1.10, treff: .34, zeit: .78, reichweite: 1.3, kontakt: 1.05, wucht: 1.2, schwer: true, beben: 3.4, weit: .3 }),
      schild: H('schild', 'g_schildstoss', [0, 0, .20, .95], { dauer: .86, treff: .32, zeit: .60, reichweite: 1.45, kontakt: .98, wucht: 1.1, schub: 8, weit: 2.2, schwer: true }),
      hieb_a: H('hieb_a', 'g_hieb_a', [0, .16, .25, .43], { klinge: true, dauer: .66, treff: .30, zeit: .52, reichweite: 1.75, kontakt: 1.12, wucht: 1.2, kegel: .15 }), hieb_b: H('hieb_b', 'g_hieb_b', [0, .15, .25, .54], { klinge: true, dauer: .66, treff: .30, zeit: .50, reichweite: 1.75, kontakt: 1.12, wucht: 1.2, kegel: .15 }), stich: H('stich', 'g_stich', [0, .28, .46, .95], { klinge: true, dauer: .58, treff: .34, zeit: .44, reichweite: 1.8, kontakt: 1.12, wucht: 1.05, weit: 1.3 }),
    };
    /* Reihenfolge je Typ: anfang = moegliche erste Schlaege, dann = was darauf folgt. null = der alte Satz Schlaege. */
    const BUCH = S.BUCH = {
      schlaeger: { nah: ['hieb_a', 'hieb_b', null, null], weit: ['vorn', 'hieb_b'], dann: { hieb_a: 'hieb_b', hieb_b: 'hieb_a', vorn: 'hieb_a' } },
      brecher: { nah: ['hammer', 'haken', 'haken', 'boden'], weit: ['hammer', 'haken'], dann: { haken: 'hammer' } },
      flink: { nah: ['jab_r', 'jab_r', 'rund'], weit: ['dreh', 'jab_r', 'rund'], dann: { jab_r: 'jab_l', jab_l: 'dreh', rund: 'jab_l' } },
      waechter: { nah: ['schild', 'haken'], weit: ['schild'], dann: { schild: 'haken', haken: 'schild' } },
      duellant: { nah: ['hieb_a', 'hieb_b', 'stich'], weit: ['stich'], dann: { stich: 'hieb_a', hieb_a: 'hieb_b', hieb_b: 'stich' } },
      stuermer: { nah: ['hart', 'haken'], weit: ['hart'], dann: { haken: 'hart', hart: 'haken' } },
      werfer: { nah: ['vorn', 'jab_r'], weit: ['vorn'], dann: { jab_r: 'jab_l' } },
    };
    S.schlag = function (e, d, folge) {
      const B = BUCH[e.typ && e.typ.art]; if (!B) return null;
      if (!folge && window.CITY_REBORN){
        const art=window.CITY_REBORN.taktik(e,p,d),zug=SCHLAG[art];
        if(zug && e.visual.hatClip?.(zug.clip))return zug;
      }
      let n; if (folge) { n = B.dann[e.letzterHieb]; if (!n) return null; } else { const L = d > 1.5 ? B.weit : B.nah; n = L[Math.floor(Math.random() * L.length)]; if (n && n === e.letzterHieb && L.length > 1) n = L[Math.floor(Math.random() * L.length)]; }
      const m = n && SCHLAG[n]; return m && e.visual.hatClip && e.visual.hatClip(m.clip) ? m : null;
    };
    const weich = (x) => { x = klemm(x, 0, 1); return x * x * (3 - 2 * x); };

    /* ================= Zusammenhalt =================
       Aufhelfen, Erschrecken, Spotten und Festhalten. Was jemand gerade
       vorhat, steht in e.vor = { art, t, ... }. Ein Treffer bricht es ab. */
    const G = o.enemies, zf = Math.random, wahl = (l) => l[Math.floor(zf() * l.length)]; S.zaehler = { hilf: 0, schreck: 0, spott: 0, griff: 0, los: 0, daneben: 0 };
    const lebt = (e) => e && !e.dead && !e.boss && !e.film && !e.anWand && !e.gehalten && !e.gepackt && !e.policeCustody, weitVon = (e, q) => Math.hypot(e.pos.x - q.x, e.pos.z - q.z), frei = (e) => lebt(e) && e.state === 'chase' && e.target === 'player' && !e.flieht && !e.nieder && !e.vor && !e.attack && !(e.warnT > 0) && !(e.staggerT > 0) && !(e.webT > 0) && !(e.rueckzugT > 0) && !e.training;
    let hilfT = 0, spottT = 5, griffCd = 14, griffT = 0; S.fest = null;
    const RUF = { hilf: ['„Halt durch!“'], schreck: ['„Macht was, macht was!“', '„Rückzug!“', '„Hey, was war das?“'], spott: ['„Mehr hast du nicht drauf?“', '„Falsche Straße, Held.“', '„Ganz allein? Schlechte Idee.“', '„Das ist unser Viertel!“', '„Verzieh dich, Held!“'], griff: ['„Jetzt bist du dran!“', '„Der gehört mir!“'] };
    /* Einmal je Bild, vor allen Gegnern */
    S.gruppe = function (dt) {
      if (S.fest) return; const da = []; for (const e of G) { if (e.vor && (!lebt(e) || e.staggerT > 0 || e.nieder || e.webT > 0 || (e.vor.t += dt) > e.vor.bis)) { if (e.vor.art === 'griff' && S.packt === e) { S.packt = null; griffCd = 9; S.zaehler.daneben++; } e.vor = null; } if (lebt(e) && e.state === 'chase' && nah(e)) da.push(e); }
      if (da.length < 2) { spottT = Math.max(spottT, 3); return; }
      /* Aufhelfen: wer am Boden liegt, bekommt eine Hand */
      if ((hilfT -= dt) < 0) { hilfT = .3; for (const e of da) { if (!e.nieder || e.nieder.ph > 1 || e.nieder.helfer || e.typ.art === 'flink') continue; let b = null, bd = 6.5; for (const q of da) if (q !== e && frei(q)) { const d = weitVon(q, e.pos) + (o.recht(q) ? 2.5 : 0); if (d < bd) { bd = d; b = q; } } if (b && zf() < .7) { e.nieder.helfer = b; b.vor = { art: 'hilf', t: 0, bis: 4.5, zu: e, ph: 0 }; S.zaehler.hilf++; if (zf() < .6) o.ruf(b, wahl(RUF.hilf)); break; } } }
      /* Spotten: wer gerade nicht dran ist, macht den Mund auf */
      if ((spottT -= dt) < 0) { spottT = 5 + zf() * 6; const L = da.filter((e) => frei(e) && !o.recht(e) && (e.mut === undefined || e.mut > .34) && weitVon(e, p.pos) > 2.4 && weitVon(e, p.pos) < 8); if (L.length) { const e = wahl(L), c = e.typ.art === 'brecher' ? ['g_wut', .75, 2] : wahl([['g_spott', 2.6, 1], ['g_komm', 1.3, 1], ['g_wut', .75, 2]]); e.vor = { art: 'spott', t: 0, bis: Math.min(2, c[1] * c[2]), clip: c[0], lang: c[1] }; S.zaehler.spott++; if (zf() < .7) o.ruf(e, wahl(RUF.spott)); } }
      /* Festhalten: einer schleicht sich von hinten an, waehrend die anderen ablenken */
      griffCd -= dt; if (griffCd < 0 && !S.packt && (griffT -= dt) < 0) { griffT = .4; if (da.length >= 3 && o.greifbar()) { const f = p.facing; for (const e of da) { if (!frei(e) || o.recht(e) || !/schlaeger|stuermer|brecher/.test(e.typ.art)) continue; const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, d = Math.hypot(x, z); if (d < 1.3 || d > 5 || (x * Math.sin(f) + z * Math.cos(f)) / d > -.25) continue; e.vor = { art: 'griff', t: 0, bis: 2.3 }; S.packt = e; break; } } }
    };
    /* Der Staerkste faellt: die anderen bekommen es mit der Angst */
    S.gefallen = function (e) { const stark = e.typ && (e.typ.art === 'brecher' || e.anfuehrer || e.elite); if (!stark || S.fest) return; let n = 0; for (const q of G) { if (q === e || !lebt(q) || q.state !== 'chase' || q.typ.art === 'brecher' || q.attack || q.nieder || q.training) continue; const d = weitVon(q, e.pos); if (d > 13) continue; if (q.vor && q.vor.art === 'griff') S.packt = null; q.vor = { art: 'schreck', t: -.12 - d * .025, bis: .95 + zf() * .5, von: e.pos.clone() }; o.brichAb(q); q.attackCd = Math.max(q.attackCd || 0, 1.5); if (!n++) o.ruf(q, wahl(RUF.schreck)); } if (n) S.zaehler.schreck++; };
    /* Wohin will er stattdessen? -> { x, z, v, blick } oder null */
    S.weg = function (e, dt) {
      const W = e.vor; if (!W || e.attack) return null; e.attackCd = Math.max(e.attackCd || 0, .35); e.blockT = 0;
      if (W.art === 'schreck') { if (W.t < 0) return { x: 0, z: 0, v: 0 }; const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d, v: d < 9 ? 2.3 * (1 - weich((W.t - .5) / .5)) : 0 }; }
      if (W.art === 'spott') return { x: 0, z: 0, v: 0 };
      if (W.art === 'hilf') { const q = W.zu, N = q.nieder; if (!N || q.dead) { e.vor = null; return null; } const x = q.pos.x - e.pos.x, z = q.pos.z - e.pos.z, d = Math.hypot(x, z) || 1, b = Math.atan2(x, z);
        if (W.ph === 0) { if (d > 1.16) { if (N.ph !== 1 || N.t < 1.7) N.liegt = Math.max(N.liegt, N.ph === 1 ? N.t + .25 : 0); else { e.vor = null; return null; } return { x: x / d, z: z / d, v: Math.min(4.2, 1.2 + d * 2), blick: b }; } W.ph = 1; W.t = 0; W.bis = 1.5; }
        if (N.ph === 1 && W.t > .45) N.liegt = 0; if (N.ph === 2) N.dauer = Math.min(N.dauer, .95); return { x: 0, z: 0, v: 0, blick: b }; }
      if (W.art === 'griff') { const hx = p.pos.x - Math.sin(p.facing) * .55, hz = p.pos.z - Math.cos(p.facing) * .55, x = hx - e.pos.x, z = hz - e.pos.z, d = Math.hypot(x, z) || 1; if (e.warn) { e.warn.visible = true; if (o.warnfarbe) o.warnfarbe(e, true); }
        if (!o.greifbar() || Math.abs(p.pos.y - e.pos.y) > .6) { e.vor = null; S.packt = null; griffCd = 6; return null; } if (d < .42 && !(p.iFrames > 0) && W.t > .35) { festhalten(e); return null; } return { x: x / d, z: z / d, v: Math.min(4.4, 1.6 + d * 2.4), blick: Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z) }; }
      return null;
    };
    /* Haltung dazu, ueber die Bewegung gelegt */
    function vorHaltung(e) {
      const W = e.vor; if (!W || W.t < 0) return false; const w = weich(W.t / .16) * weich((W.bis - W.t) / .22);
      if (W.art === 'schreck') { e.visual.clipHaltung('g_schreck', (W.t * 1.0) % .16, w * .9); return true; }
      if (W.art === 'spott') { e.visual.clipHaltung(W.clip, W.t % W.lang, w); return true; }
      if (W.art === 'hilf' && W.ph === 1) { const q = W.zu.nieder, u = W.t < .45 ? W.t / .45 * .75 : .75 + klemm((W.t - .45) / 1.0, 0, 1) * .95; e.visual.clipHaltung('g_heb', u, w); void q; return true; }
      if (W.art === 'griff') { e.visual.clipHaltung('g_schieb', .2, w * .75); return true; }
      return false;
    }

    /* ---- Festgehalten ----
       Er klemmt dem Helden von hinten die Arme ein, die anderen duerfen
       zuschlagen. Schnell druecken reisst los, sonst laesst er nach gut
       zwei Sekunden von selbst los. */
    function festhalten(e) { S.packt = null; e.vor = null; S.fest = { e, t: 0, druck: 0, blick: p.facing, ort: p.pos.clone(), n: 0, von: e.pos.clone(), vonB: e.facing }; e.greift = true; e.attack = null; o.brichAb(e); S.zaehler.griff++; o.gepackt(); o.ruf(e, wahl(RUF.griff)); }
    S.zapp = function () { const F = S.fest; if (!F) return false; F.druck += .19; F.n++; F.ruck = .12; return true; };
    S.loesen = function (stark) {
      const F = S.fest; if (!F) return; S.fest = null; griffCd = 16 + zf() * 10; const e = F.e, vx = -Math.sin(F.blick), vz = -Math.cos(F.blick); if (e) { e.greift = false; if (!e.dead) { if (stark) { e.staggerT = 1.5; e.vel.set(vx * 6.5, 4.4, vz * 6.5); e.flugT = .1; } else { e.staggerT = .35; e.vel.set(vx * 2.5, 0, vz * 2.5); } } }
      if (stark) { S.zaehler.los++; for (const q of G) if (q !== e && lebt(q) && !q.nieder && weitVon(q, p.pos) < 2.7) { o.brichAb(q); q.staggerT = Math.max(q.staggerT || 0, .55); const x = q.pos.x - p.pos.x, z = q.pos.z - p.pos.z, d = Math.hypot(x, z) || 1; q.vel.x += x / d * 4; q.vel.z += z / d * 4; } } o.los(stark);
    };
    /* Statt der normalen Heldensteuerung */
    S.festSchritt = function (dt) {
      const F = S.fest; if (!F) return false; F.t += dt; F.ruck = Math.max(0, (F.ruck || 0) - dt); F.druck = Math.max(0, F.druck - .38 * dt); if (F.e.dead || F.e.film || p.dead || !o.haltbar()) { S.loesen(false); return false; } if (F.druck >= 1) { S.loesen(true); return false; } if (F.t > 2.5) { S.loesen(false); return false; }
      p.pos.copy(F.ort); p.vel.set(0, 0, 0); p.facing = F.blick; p.onGround = true; p.state = 'ground'; p.attack = null; return true;
    };
    const griffP = (F) => { const z = .35 + .65 * klemm(F.druck, 0, 1) + (F.ruck > 0 ? .35 : 0), a = Math.sin(F.t * 15), b = Math.sin(F.t * 11.3 + 1); return { z, a, b, w: weich(F.t / .18) }; };
    S.poseHeld = function (v) { const F = S.fest; if (!F || !v.marionette) return; const { z, a, b } = griffP(F), l = Math.max(0, a), r = Math.max(0, -a); v.marionette({ h: [-.05 + .03 * a, .04 * z * b, .885 - .02 * z, -.18 - .12 * z * a, .16 * z * b, .09 * z * a], s: [.16 * z * a, .20 * z * b, .06 * b], kopf: [-.10 + .22 * a * z, .34 * b * z], hl: [.13 + .05 * a, .30, 1.00 + .05 * b, 0], hr: [.13 - .05 * a, -.30, 1.00 - .05 * b, 0], fl: [.13 + .30 * z * l, .13, .10 + .30 * z * l, -.2 * l], fr: [.13 + .30 * z * r, -.13, .10 + .30 * z * r, -.2 * r], b: 0 }, F.ort, F.blick, 1); };
    S.fuehrtGriff = function (e, dt) {
      const F = S.fest; if (!F || F.e !== e) { e.greift = false; return false; } const { z, a, b } = griffP(F), g = (e.typ && e.typ.groesse) || 1, ab = .40 + .08 * g; e.pos.set(F.ort.x - Math.sin(F.blick) * ab, F.ort.y, F.ort.z - Math.cos(F.blick) * ab); e.facing = F.blick; if (F.von && F.t < .16) { const u = weich(F.t / .16); e.pos.set(F.von.x + (e.pos.x - F.von.x) * u, e.pos.y, F.von.z + (e.pos.z - F.von.z) * u); e.facing = F.vonB + Math.atan2(Math.sin(F.blick - F.vonB), Math.cos(F.blick - F.vonB)) * u; } e.vel.set(0, 0, 0); e.staggerT = 0; e.warnT = 0; if (e.warn) e.warn.visible = false; e.hpBar.g.visible = e.hp < (e.hpMax || 1e9);
      e.visual.play('idle', { t: F.t, speed: 0, speed01: 0, phase: 0 }, dt); e.visual.marionette({ h: [.02 * a, .04 * z * b, .87, .14, .10 * z * b, .06 * z * a], s: [.20, .06 * b * z, 0], kopf: [-.05, -.42], hl: [.46, .06, 1.22 + .02 * b, 0], hr: [.47, -.08, 1.12 + .02 * a, 0], fl: [.12, .24, .10, 0], fr: [-.36, -.22, .11, .3], b: 0 }, e.pos, e.facing, g); return true;
    };
    /* Ausholen und Zuschlagen aus der Bewegungsdatei. Wahr, wenn sie gerade fuehrt. */
    S.schlagHaltung = function (e, dt) {
      const P = e.schlagPlan, A = e.attack;
      if (e.haltung310 && e.visual.marionette) { e.visual.marionette(e.haltung310, e.pos, e.facing, (e.typ && e.typ.groesse) || 1); return true; }      // Koloss hebt jemanden hoch und wirft (schlacht310.js)
      if (P && P.m && P.m.clip && e.warnT > 0) { const u = 1 - e.warnT / (e.warnMax || .5), z = P.m.z, x = weich(u / .72), w = weich(u / (P.folge ? .30 : .22)); e.visual.clipHaltung(P.m.clip, z[0] + (z[1] - z[0]) * x + (u > .72 ? .006 * Math.sin(e.warnT * 70) : 0), w); return true; }
      if (!A && !(e.warnT > 0) && e.vor && vorHaltung(e)) return true;
      if (A && A.eigen) { const z = A.eigen.z, t = A.t, k = A.treff, x = t < k ? z[1] + (z[2] - z[1]) * Math.pow(klemm(t / k, 0, 1), 1.35) : z[2] + (z[3] - z[2]) * klemm((t - k) / (1 - k), 0, 1), w = 1 - weich((t - (e.komboRest > 0 ? .86 : .74)) / (e.komboRest > 0 ? .14 : .26)); e.visual.clipHaltung(A.eigen.clip, x, w); return true; }
      return false;
    };
    /* Faust auf den Asphalt: wer nah am Boden steht, spuert es. Springen hilft. */
    S.beben = function (e, a) {
      const x = e.pos.x + a.vorX * .75, z = e.pos.z + a.vorZ * .75, ort = new T.Vector3(x, e.pos.y, z), d = Math.hypot(p.pos.x - x, p.pos.z - z), r = a.eigen.beben; o.bodenStoss(ort, r);
      if (p.dead || p.iFrames > 0 || d > r || !p.onGround || Math.abs(p.pos.y - e.pos.y) > .8) return; const n = d || 1; a.getroffenBeben = true; o.schaden(((e.typ && e.typ.schaden) || 10) * .7 * (1 - .5 * d / r), e.pos); o.schub((p.pos.x - x) / n * 5, 3.2, (p.pos.z - z) / n * 5);
    };

    /* Vor der Bewegung: was machen die Beine in diesem Bild? */
    S.schritt = function (e, vx, vz, dt) {
      const L = e.lauf || (e.lauf = { ph: Math.random(), w: 0, st: 0, bein: 0 }), F = e.fuss || (e.fuss = { aus: true }), a = 1 - Math.exp(-dt * 16);
      if (!(Math.hypot(vx, vz) < 14)) { vx = e.gkVx || 0; vz = e.gkVz || 0; } e.gkVx = (e.gkVx || 0) + (vx - (e.gkVx || 0)) * a; e.gkVz = (e.gkVz || 0) + (vz - (e.gkVz || 0)) * a;
      const v = Math.hypot(e.gkVx, e.gkVz), frei = e.onGround && !e.gehalten && !e.gepackt && !(e.webT > 0) && !(e.staggerT > 0) && !e.attack && (!(e.warnT > 0) && !e.schlagPlan || v > .6 && e.warnT > (e.warnMax || .5) * .5) && !(e.kippT > 0) && !e.ein && !e.antwort && !e.abwehr && !(e.betaeubtT > 0) && !!e.visual.fussArbeit && nah(e);
      const kampf = e.state === 'chase' && e.target === 'player' && !e.flieht && !e.dieb || !!e.training, vorn = v > .3 ? (e.gkVx * Math.sin(e.facing) + e.gkVz * Math.cos(e.facing)) / v : 1;
      const rennt = frei && v > (L.an ? 2.75 : 3.25) && !(kampf && vorn < -.3 && v < 5.2); L.an = rennt; F.an = frei && kampf && !rennt;
      L.w = klemm(L.w + (rennt ? 8 : -9) * dt, 0, 1); e.fussW = klemm((e.fussW || 0) + (F.an ? 7 : -12) * dt, 0, 1); if (e.fussW <= 0) F.aus = true;
      const st = stil(e), wund = e.hp < (e.hpMax || 60) * .26 && e.typ.art !== 'brecher' && e.typ.art !== 'waechter'; let clip = null;
      if (kampf && !rennt && frei) { clip = wund ? 'g_wund' : st.stand; if (!e.visual.hatClip || !e.visual.hatClip(clip)) clip = null; } e.gkStand = clip;
      if (rennt && L.w < .02) { const g = e.visual.gangPhase && e.visual.gangPhase(); L.ph = g === null || g === undefined ? .93 : (g - .28 + 1) % 1; L.st = 0; }
      if (L.w > 0 && e.visual.gangPhase) e.visual.gangPhase(L.ph + .28);
      return { stand: clip, fuss: F.an, rennt };
    };
    /* Nach der Bewegung: die Fuesse an ihren Platz */
    S.beine = function (e, dt) {
      const L = e.lauf, F = e.fuss, g = (e.typ && e.typ.groesse) || 1; if (!L || !F) return false; let da = false;
      if (L.w > .01 && e.onGround && !e.attack && !e.ein) { const v = Math.max(2.6, Math.hypot(e.gkVx, e.gkVz)); L.st = klemm((v - 7) / 3, 0, 1); e.visual.laufSchritt(L, e.pos, e.visual.root.rotation.y, v, L.st, L.w * L.w * (3 - 2 * L.w), dt, 0); da = true; }
      if (e.fussW > .01) { const w = e.fussW * e.fussW * (3 - 2 * e.fussW), tritt = e.visual.fussArbeit(F, e.pos, e.wende ? e.wende.y : e.facing, e.gkVx, e.gkVz, stil(e), w, dt, g); if (tritt && o.tritt) o.tritt(e, F[tritt], tritt); da = true; }
      return da;
    };
    return S;
  };
})();
