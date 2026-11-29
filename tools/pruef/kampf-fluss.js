/* City Swing 2.0: Kampf-Fluss – wie fluessig fuehlt sich Kampf und Bewegung an?
   =========================================================================
   Echte Eingaben wie ein Spieler (auch schnelles Tippen, ohne auf das Ende
   der Bewegung zu warten), echte Gegner. Gemessen wird je Ablauf:

     Eingaben     gedrueckt / ausgefuehrt / gepuffert / verloren
     Reaktion     Bilder vom Druck bis die Bewegung startet (Mittel, groesster)
     Treffer      Angriffe mit Treffer / ohne Treffer (Gegner war in Reichweite)
     Ruckler      groesste Drehung eines Knochens zwischen zwei Bildern (Grad),
                  Zahl der Bilder ueber 25 Grad (bei 60 Bildern/s ein sichtbarer Sprung)
     Figur        Ortssprung des Koerpers (cm/Bild ueber der Eigenbewegung),
                  Drehsprung der Blickrichtung (Grad/Bild)
     Leerlauf     Bilder ohne laufende Bewegung zwischen zwei gedrueckten Angriffen
                  (sieht aus wie "Haenger" in der Kombo)

   Aufruf:  node pruef/kampf-fluss.js [aus=datei.json] [nur=name,name]
   ========================================================================= */
const fs = require('node:fs');
const { starte } = require('./basis');
const arg = (k, def) => { const a = process.argv.find((v) => v.indexOf(k + '=') === 0); return a === undefined ? def : a.slice(k.length + 1); };
const AUS = arg('aus', null), NUR = arg('nur', null);

const seitenCode = () => {
  const d = __dbg, P = d.player, H = () => d.heroVisual;
  d.frier(true);
  const K = window.__kf = {};
  const KN = ['hips', 'spine', 'spine2', 'neck', 'head', 'leftarm', 'leftforearm', 'lefthand', 'rightarm', 'rightforearm',
              'righthand', 'leftupleg', 'leftleg', 'leftfoot', 'rightupleg', 'rightleg', 'rightfoot'];
  K.vorbereiten = () => {
    d.evAlleBeenden && d.evAlleBeenden();
    d.mega && d.mega.blockiere(true);
    if (d.stufe < 3 && d.addScore) d.addScore(60000);
    for (const g of d.enemies) { if (!g.dead) { g.dead = true; g.deadT = 0.01; g.liegt = true; } }
    for (let i = 0; i < 30; i++) d.schritt(1 / 60);
  };
  K.setze = (x, z, bx, bz) => {
    const y = d.groundYAt(x, z, 2);
    P.pos.set(x, y, z); P.vel.set(0, 0, 0);
    P.state = 'ground'; P.onGround = true; P.dead = false; P.hp = 100; P.attackCd = 0; P.attack = null; P.combo = 0; P.stufe = 0;
    P.facing = Math.atan2(bx - x, bz - z);
    d.kamStart(Math.atan2(-(bx - x), -(bz - z)), 0.2);
  };
  K.gegner = (x, z, hp) => {
    const g = d.spawnGang(x, z, 1, 'event').enemies[0];
    g.pos.set(x, d.groundYAt(x, z, 2), z);
    g.hp = g.hpMax = hp || 600;
    g.state = 'chase'; g.target = 'player'; g.anfuehrer = false;
    g.blockT = 0; g.blockCd = 99; g.paradeCd = 99; g.ausweichCd = 99;
    return g;
  };
  /* Ein Ablauf: Liste von [bildNr, aktion]. Laeuft n Bilder und misst jedes Bild. */
  K.lauf = (name, plan, bilder, aufbau) => {
    K.vorbereiten();
    const x = 25, z = 25;
    K.setze(x - 1.4, z, x, z);
    const gs = aufbau ? aufbau(x, z) : [K.gegner(x, z)];
    if (d.motAn) { d.motAn(true); d.motLeeren(); }
    const v = H(), kn = v.knochen;
    const q = new THREE.Quaternion(), p = new THREE.Vector3();
    let alt = null, altRoot = null, altFacing = P.facing, altPos = P.pos.clone();
    const R = { name, eingaben: 0, ausgefuehrt: 0, reaktion: [], treffer: 0, leer: 0, maxKnochen: 0, ruckBilder: 0, ruckWer: {},
                maxOrt: 0, maxDreh: 0, leerlauf: 0, clips: [], fehler: [] };
    const reihe = {}; for (const n of KN) reihe[n] = [];
    const offen = [];         // gedrueckte Eingaben, die noch nicht gestartet sind
    let letzteArt = null, letzterAngriff = null, hpVor = gs.map((g) => g.hp), lief = false, seitDruck = -1;
    for (let f = 0; f < bilder; f++) {
      for (const [bf, akt] of plan) if (bf === f) {
        R.eingaben++; offen.push(f); seitDruck = 0;
        try { akt(); } catch (e) { R.fehler.push(String(e.message).slice(0, 80)); }
      }
      if (d.mega) d.mega.blockiere(true); if (P.hp < 60) P.hp = 100;
      d.schritt(1 / 60);
      v.root.updateMatrixWorld(true);
      /* neue Bewegung gestartet? */
      const art = (P.attack && P.attack.art) || (v.einmalArt) || (P.state === 'swing' ? 'SCHWUNG' : (d.katapult && d.katapult.aktiv ? 'KATAPULT' : null)) || (v.aktuellerClip ? '~' + v.aktuellerClip : null);
      const a = P.attack;
      if (a && a !== letzterAngriff) {
        letzterAngriff = a; R.ausgefuehrt++;
        if (offen.length) R.reaktion.push(f - offen.shift());
        R.clips.push(a.art);
        if (a.art === 'luftangriff') (R.luftInfo = R.luftInfo || []).push([f, P.state, P.onGround, !!P.anlaufSatz, +(P.pos.y - d.groundYAt(P.pos.x, P.pos.z, 2)).toFixed(2), +P.vel.y.toFixed(1)]);
        a.__getroffen = false;
      }
      if (a) {
        const jetzt = gs.map((g) => g.hp);
        if (jetzt.some((h, i) => h < hpVor[i])) { if (!a.__getroffen) { a.__getroffen = true; R.treffer++; } }
        hpVor = jetzt;
      }
      if (letzterAngriff && letzterAngriff !== a) { if (!letzterAngriff.__getroffen && !letzterAngriff.__gezaehlt) { letzterAngriff.__gezaehlt = true;
        const nah = gs.some((g) => !g.dead && Math.hypot(g.pos.x - P.pos.x, g.pos.z - P.pos.z) < 2.4); if (nah) R.leer++; } }
      /* Leerlauf: zwischen Druck und Start keine Bewegung sichtbar */
      const laeuft = !!(P.attack || v.einmalLaeuft || P.rollT > 0);
      if (offen.length && !laeuft) R.leerlauf++;
      /* Knochen-Ruckler */
      const jetztQ = {};
      for (const n of KN) { const b = kn[n]; if (!b) continue; b.getWorldQuaternion(q); jetztQ[n] = q.clone(); }
      if (alt) {
        // Drehung der ganzen Figur herausrechnen (Hueftdrehung relativ)
        for (const n of KN) {
          if (!alt[n] || !jetztQ[n]) continue;
          const winkel = 2 * Math.acos(Math.min(1, Math.abs(alt[n].dot(jetztQ[n])))) * 180 / Math.PI;
          reihe[n].push([winkel, f, art || '-']);
          if (winkel > R.maxKnochen) { R.maxKnochen = winkel; R.maxWo = n + '@' + f + ' ' + (art || '-'); }
          if (winkel > 25) { R.ruckBilder++; R.ruckWer[n] = (R.ruckWer[n] || 0) + 1; }
        }
      }
      if (window.__spur && f >= window.__spur[0] && f <= window.__spur[1]) {
        const ms = d.mischStand ? d.mischStand() : {};
        const dl = (n) => alt && alt[n] && jetztQ[n] ? Math.round(2 * Math.acos(Math.min(1, Math.abs(alt[n].dot(jetztQ[n])))) * 180 / Math.PI) : 0;
        (R.spur = R.spur || []).push([f, art, 'LA' + dl('leftarm'), 'LF' + dl('leftforearm'), 'LL' + dl('leftleg'), 'RL' + dl('rightleg'), 'RUL' + dl('rightupleg'), P.state, 'landT' + (+(P.landT || 0).toFixed(2)), 'hart' + (+(P.hartLandung || 0).toFixed(2)), 'perch' + (+(P.perchMix || 0).toFixed(2)), 'hocke' + (+(P.hockeT || 0).toFixed(2)), 'duck' + (P.duckt ? 1 : 0), v.aktuellerClip, 'wurf' + (+(P.wurfT || 0).toFixed(2)),
          'schuss' + (+(P.schussT || 0).toFixed(2)), P.gleiten ? 'gleit' : '', 'salto' + (+(P.luftSalto || 0).toFixed(2)), JSON.stringify(ms).replace(/"/g, '')]);
      }
      alt = jetztQ;
      R.maxHoehe = Math.max(R.maxHoehe || 0, P.pos.y - d.groundYAt(P.pos.x, P.pos.z, 2));
      /* Unter dem Boden? Knoechel/Handgelenk/Huefte/Kopf gegen den Boden an der Stelle */
      { const gy = d.groundYAt(P.pos.x, P.pos.z, P.pos.y + 0.5);
        for (const [nm, rand] of [['leftfoot', 0.05], ['rightfoot', 0.05], ['lefthand', 0.03], ['righthand', 0.03], ['hips', 0.1], ['head', 0.1]]) {
          if (!kn[nm]) continue; const y = kn[nm].getWorldPosition(p).y - gy - rand;
          if (y < (R.unterBoden || 0)) { R.unterBoden = y; R.unterWo = nm + '@' + f + ' ' + (art || '-'); } } }
      /* Hand ueber dem Kopf? (Fehlbild beim Ueberblenden: Arm schiesst hoch) */
      { const hy = Math.max(kn.lefthand.getWorldPosition(p).y, kn.righthand.getWorldPosition(new THREE.Vector3()).y);
        const ky = kn.head.getWorldPosition(new THREE.Vector3()).y; R.handUeberKopf = Math.max(R.handUeberKopf || -9, hy - ky); }
      /* Figur: Ort und Blick */
      v.root.getWorldPosition(p);
      if (altRoot && f > 3) {
        const soll = P.pos.clone().sub(altPos).length();
        const ist = p.distanceTo(altRoot);
        if ((ist - soll) * 100 > R.maxOrt) { R.maxOrt = (ist - soll) * 100; R.ortWo = f + ' ' + (art || '-') + ' ' + P.state; }
      }
      altRoot = p.clone(); altPos = P.pos.clone();
      /* sichtbare Drehung der Figur (nicht der Rechenwert player.facing, der wird nachgezogen) */
      const gier = v.root.rotation.y;
      let dr = Math.abs(gier - altFacing) % (Math.PI * 2); if (dr > Math.PI) dr = Math.PI * 2 - dr;
      if (f > 3) R.maxDreh = Math.max(R.maxDreh, dr * 180 / Math.PI); altFacing = gier;
    }
    /* Spitzen: ein Bild springt viel staerker als seine Nachbarn (Schnitt statt Bewegung) */
    R.spitzen = 0; R.spitzeMax = 0; R.spitzenWo = {};
    for (const n of KN) {
      const r = reihe[n];
      for (let i = 2; i < r.length - 2; i++) {
        const w = r[i][0], nb = (r[i - 2][0] + r[i - 1][0] + r[i + 1][0] + r[i + 2][0]) / 4;
        if (w > 12 && w > nb * 2.5 + 4) {
          R.spitzen++; const k = r[i][2]; R.spitzenWo[k] = (R.spitzenWo[k] || 0) + 1;
          (R.spitzenListe = R.spitzenListe || []).push([n, r[i][1], k, +w.toFixed(0), +nb.toFixed(0)]);
          if (w > R.spitzeMax) { R.spitzeMax = +w.toFixed(1); R.spitzeWo = n + '@' + r[i][1] + ' ' + k; }
        }
      }
    }
    const mot = d.motStand ? d.motStand() : null;
    R.verloren = mot ? mot.verloren.angriff : null; R.gepuffert = mot ? mot.gepuffert.angriff : null;
    R.offenAmEnde = offen.length;
    if (window.__sz) { R.sz = window.__sz; window.__sz = null; }
    for (const g of gs) { g.dead = true; g.deadT = 0.01; }
    const m = (a) => a.length ? +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1) : null;
    R.reaktionMittel = m(R.reaktion); R.reaktionMax = R.reaktion.length ? Math.max(...R.reaktion) : null;
    R.maxKnochen = +R.maxKnochen.toFixed(1); R.handUeberKopf = +((R.handUeberKopf || 0) * 100).toFixed(0); R.maxOrt = +R.maxOrt.toFixed(1); R.maxDreh = +R.maxDreh.toFixed(1);
    delete R.reaktion;
    return R;
  };
  const alle = (n, abstand, akt, start) => Array.from({ length: n }, (_, i) => [(start || 5) + i * abstand, akt]);
  K.ablaeufe = {
    schlag_schnell: () => K.lauf('Schlag-Kombo, schnell tippen (alle 0,12 s)', alle(12, 7, () => d.tryAttack('punch')), 160),
    schlag_takt: () => K.lauf('Schlag-Kombo im Takt (alle 0,3 s)', alle(8, 18, () => d.tryAttack('punch')), 190),
    gemischt: () => K.lauf('Gemischt: Schlag Schlag Tritt Schlag Schlag Tritt', [
      [5, () => d.tryAttack('punch')], [20, () => d.tryAttack('punch')], [35, () => d.tryAttack('kick')],
      [55, () => d.tryAttack('punch')], [70, () => d.tryAttack('punch')], [85, () => d.tryAttack('kick')]], 170),
    haken_luft: () => K.lauf('Aufwaertshaken, Sprung, Luftschlag, Lufttritt', [
      [5, () => d.uppercut()], [40, () => d.tryJump()], [52, () => d.tryAttack('punch')], [70, () => d.tryAttack('kick')]], 170),
    netz: () => K.lauf('Netzschuss, Netzschuss, Schlag, Schlag', [
      [5, () => d.webShot()], [35, () => d.webShot()], [65, () => d.tryAttack('punch')], [80, () => d.tryAttack('punch')]], 160),
    zip: () => K.lauf('Netz-Zip zum Gegner auf 8 m, dann Schlaege', [
      [5, () => d.webZip()], [45, () => d.tryAttack('punch')], [58, () => d.tryAttack('punch')], [71, () => d.tryAttack('kick')]], 170,
      (x, z) => { P.pos.x = x - 8; P.facing = Math.PI / 2; return [K.gegner(x, z)]; }),
    ausweichen: () => K.lauf('Kombo mit Ausweichrolle in der Mitte', [
      [5, () => d.tryAttack('punch')], [18, () => d.tryAttack('punch')], [30, () => d.dodge()], [45, () => d.tryAttack('punch')],
      [52, () => d.tryAttack('punch')], [65, () => d.tryAttack('punch')]], 160),
    gruppe: () => K.lauf('Drei Gegner rundum, schnell tippen', alle(14, 9, () => d.tryAttack('punch')), 170,
      (x, z) => [K.gegner(x, z), K.gegner(x - 2.6, z + 1.8), K.gegner(x - 2.8, z - 1.6)]),
    ...Object.fromEntries(['rolle_h', 'roll', 'ausw_l', 'backflip'].map((c) => ['ohneT_' + c, () => {
      d.setzeRollClip(c); d.setzeTraeg(false);
      const r = K.lauf('OHNE Traegheit: ' + c, [[5, () => d.tryAttack('punch')], [18, () => d.tryAttack('punch')], [30, () => d.dodge()]], 90);
      d.setzeRollClip(null); d.setzeTraeg(true); return r; }])),
    ...Object.fromEntries(['rolle_h', 'ausw_h', 'roll', 'backflip', 'rolle_hl', 'ausw_hl', 'rolle_v', 'ausw_l', 'ausw_r', 'spin_l'].map((c) => ['rolle_' + c, () => {
      d.setzeRollClip(c);
      const r = K.lauf('Ausweichen mit ' + c + ' (nach 2 Schlaegen)', [[5, () => d.tryAttack('punch')], [18, () => d.tryAttack('punch')], [30, () => d.dodge()]], 90);
      d.setzeRollClip(null); return r; }])),
    schwung: () => K.lauf('Netzschwung: halten, loslassen, neu ansetzen (2x)', [
      [5, () => d.taste('Space', true)], [95, () => d.taste('Space', false)], [125, () => d.taste('Space', true)], [215, () => d.taste('Space', false)]], 300,
      (x, z) => { P.pos.y += 24; P.state = 'air'; P.onGround = false; P.vel.set(0, 0, 9); P.facing = 0; return []; }),
    schwung_angriff: () => K.lauf('Aus dem Schwung auf Gegner: loslassen, Sturz-Schlag, Kombo', [
      [5, () => d.taste('Space', true)], [60, () => d.taste('Space', false)], [75, () => { const z = d.sturzZiel(); const g = d.enemies.find((e) => !e.dead);
        window.__sz = { ziel: !!z, cd: +P.attackCd.toFixed(2), state: P.state, salto: +(P.luftSalto || 0).toFixed(2), roll: P.rollT, g: g ? [+(g.pos.x - P.pos.x).toFixed(1), +(g.pos.y - P.pos.y).toFixed(1), +(g.pos.z - P.pos.z).toFixed(1)] : null, vel: [P.vel.x, P.vel.z].map((x) => +x.toFixed(1)) };
        d.tryAttack('punch'); }], [95, () => d.tryAttack('punch')],
      [110, () => d.tryAttack('punch')], [125, () => d.tryAttack('kick')]], 220,
      (x, z) => { P.pos.y += 14; P.pos.z -= 14; P.state = 'air'; P.onGround = false; P.vel.set(0, 0, 8); P.facing = 0; return [K.gegner(x, z + 4)]; }),
    netz_ruck: () => K.lauf('Netz-Ruck: Tritt auf Gegner in 6 m, dann Schlaege', [
      [5, () => d.tryAttack('kick')], [45, () => d.tryAttack('punch')], [60, () => d.tryAttack('punch')], [75, () => d.tryAttack('kick')]], 160,
      (x, z) => { P.pos.x = x - 6; P.facing = Math.PI / 2; return [K.gegner(x, z)]; }),
    katapult: () => K.lauf('Netzkatapult: spannen 1 s, los, Flug, Landung', [
      [5, () => { d.katapultStart(); window.__katStart = !!d.katapult.aktiv; }], [8, () => d.taste('KeyS', true)], [65, () => { d.taste('KeyS', false); window.__katLadung = d.katapult.ladung; d.katapultLos(); }]], 260, () => []),
    wurf: () => K.lauf('Packen und werfen', [[5, () => d.packenUndWerfen()], [60, () => d.tryAttack('punch')]], 140),
  };
  return Object.keys(K.ablaeufe);
};

(async () => {
  const { b, page } = await starte(800, 480, 4711);
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(String(e.message).slice(0, 160)));
  const namen = await page.evaluate(seitenCode);
  if (arg('spur', null)) await page.evaluate((s) => { window.__spur = s.split('-').map(Number); }, arg('spur', null));
  const erg = [];
  for (const n of namen) {
    if (NUR && NUR.split(',').indexOf(n) < 0) continue;
    try { erg.push(await page.evaluate((n) => window.__kf.ablaeufe[n](), n)); }
    catch (e) { erg.push({ name: n, absturz: String(e.message).slice(0, 160) }); }
  }
  console.log('\n=== Kampf-Fluss ===');
  console.log('Ablauf'.padEnd(52), 'Eing aus  ver  Reakt(max)  Treff leer  Leerl  Knochen°max  Spitzen  Ort cm  Dreh°');
  for (const r of erg) {
    if (r.absturz) { console.log(r.name.padEnd(52), 'ABSTURZ', r.absturz); continue; }
    console.log(r.name.slice(0, 52).padEnd(52), String(r.eingaben).padStart(4), String(r.ausgefuehrt).padStart(4), String(r.verloren).padStart(4),
      (String(r.reaktionMittel) + '(' + r.reaktionMax + ')').padStart(11), String(r.treffer).padStart(6), String(r.leer).padStart(4),
      String(r.leerlauf).padStart(6), String(r.maxKnochen).padStart(11), String(r.spitzen).padStart(8), String(r.maxOrt).padStart(7), String(r.maxDreh).padStart(6));
    if (r.spitzen) console.log('    Spitzen je Bewegung', JSON.stringify(r.spitzenWo), 'groesste:', r.spitzeMax + '° ' + r.spitzeWo);
    if (process.argv.includes('detail=1') && r.spitzenListe) console.log('    Liste:', JSON.stringify(r.spitzenListe.sort((a, b) => a[1] - b[1]).slice(0, 40)));
    if (r.spur) for (const z of r.spur) console.log('    ' + z.join(' '));
    if (r.sz) console.log('    Sturzziel-Pruefung:', JSON.stringify(r.sz));
    if (r.luftInfo) console.log('    Luftangriff bei', JSON.stringify(r.luftInfo));
    if (r.fehler.length) console.log('    Fehler:', r.fehler.join(' | '));
    console.log('    Folge:', r.clips.join(' > '), '| Hand ueber Kopf max', r.handUeberKopf, 'cm | Ortssprung bei', r.ortWo, '| hoechster Punkt', (r.maxHoehe||0).toFixed(1), 'm | unter Boden', Math.round((r.unterBoden||0)*100), 'cm', r.unterWo || '');
  }
  console.log('Seitenfehler:', fehler.length ? fehler : 0);
  if (AUS) fs.writeFileSync(AUS, JSON.stringify({ erg, fehler }, null, 1));
  await b.close();
})();
