/* Visual-Update 1.1: der schwere Gegner "Brecher" mit und ohne assets/enforcer.glb (echter Netzfehler).
     normal        -> Brecher traegt das Enforcer-Modell (visual.modell 'enforcer'), keine zweite Weste
                      von dressEnemy (cityGear ist nur der Platzhalter)
     ohneEnforcer  -> Brecher ist ein thug-Koerper wie vor dem Update (visual.modell 'thug'),
                      mit der bisherigen Ausruestung
   In beiden Faellen: Kampf laeuft (Verfolgen, Treffer, K.o.), kein Seitenfehler.
   Die Art wird nicht erzwungen: es werden Gangs erzeugt, bis der Zufall einen Brecher liefert -
   nur so entsteht der Koerper auf dem echten Weg (makeCharacterVisual mit cfg.model).
   Aufruf:  node tools/pruef/enforcer-rueckfall.js      Exit 1 bei verfehlter Bedingung
   ========================================================================= */
const { starte } = require('./basis');

async function fall(name, sperren) {
  const { b, page } = await starte(800, 480, 4711, { frierSofort: true });
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  if (sperren) await page.route(/\/assets\/enforcer\.glb$/, (r) => r.abort('failed'));
  await page.reload();
  await page.waitForFunction(() => window.__dbg && window.__dbg.actorsReady, null, { timeout: 180000 });
  const aus = await page.evaluate(() => {
    const d = __dbg, P = d.player; d.frier(true); d.setzeRegen(0);
    for (const e of d.enemies) { e.dead = true; e.deadT = 0.01; }
    let br = null;
    for (let k = 0; k < 80 && !br; k++) {
      const g = d.spawnGang(P.pos.x + 5, P.pos.z + 5, 4, 'test');
      br = g.enemies.find((e) => e.typ && e.typ.art === 'brecher') || null;
      for (const e of g.enemies) if (e !== br) { e.dead = true; e.deadT = 0.01; if (e.visual && e.visual.root) e.visual.root.visible = false; }
    }
    if (!br) return { brecher: false };
    let netze = 0, dreiecke = 0; const mats = new Set();
    br.visual.root.traverse((o) => { if ((o.isMesh || o.isSkinnedMesh) && o.visible && o.geometry && o.geometry.attributes.position.count > 100) {
      netze++; dreiecke += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      for (const m of [].concat(o.material)) mats.add(m.name || m.type); } });
    const gear = br.visual.cityGear;
    /* Kampf: Brecher 2,2 m vor den Helden, verfolgen lassen, zuschlagen bis K.o. */
    br.pos.set(P.pos.x, P.pos.y, P.pos.z + 2.2); br.state = 'chase'; br.target = 'player';
    const hp0 = br.hp; let schlaege = 0;
    for (let i = 0; i < 900 && !br.dead; i++) {
      P.facing = Math.atan2(br.pos.x - P.pos.x, br.pos.z - P.pos.z);
      if (i % 12 === 0 && Math.hypot(br.pos.x - P.pos.x, br.pos.z - P.pos.z) < 2.4) { d.tryAttack('punch'); schlaege++; }
      if (P.hp < 60) P.hp = P.hpMax || 100;
      d.schritt(1 / 60);
    }
    return { brecher: true, modell: br.visual.modell, quelle: br.visual.quelle, groesse: br.typ.groesse, radius: +br.radius.toFixed(3),
      netze, dreiecke: Math.round(dreiecke), materialien: [...mats],
      /* dressEnemy haengt die Rollenweste als Netz an den Koerper (thug) - beim Enforcer steht dort nur ein
         Platzhalter ohne Platz im Szenengraphen; dressEnemy schreibt ihm die geteilte Geometrie zu, gezeichnet wird nichts. */
      gearImBild: !!(gear && gear.isObject3D && gear.parent), gearPlatzhalter: !!gear && !gear.isObject3D,
      enforcerGeladen: !!d.glbModels.enforcer, hpVorher: hp0, hpNachher: Math.max(0, Math.round(br.hp)), ko: !!br.dead, schlaege,
      heldLebt: !P.dead && Number.isFinite(P.pos.x) };
  });
  await b.close();
  return { fall: name, ...aus, seitenfehler: fehler.slice(0, 5) };
}

(async () => {
  const n = await fall('normal', false), o = await fall('ohneEnforcer', true);
  const P = [];
  const pr = (name, bed, wert) => { P.push({ name, ok: !!bed, wert }); console.log('PRUEF ' + (bed ? 'ok    ' : 'FEHLER') + '  ' + name + '  ' + JSON.stringify(wert)); };
  pr('normal: Zufall liefert einen Brecher mit Enforcer-Koerper', n.brecher && n.modell === 'enforcer' && n.enforcerGeladen, { modell: n.modell, netze: n.netze, dreiecke: n.dreiecke });
  pr('normal: keine zweite Weste (cityGear ist Platzhalter, genau die zwei Netze des Modells)', n.gearPlatzhalter && !n.gearImBild && n.netze === 2, { platzhalter: n.gearPlatzhalter, imBild: n.gearImBild, netze: n.netze });
  pr('normal: Kampf bis K.o., Held lebt, kein Seitenfehler', n.ko && n.heldLebt && !n.seitenfehler.length, { hp: [n.hpVorher, n.hpNachher], schlaege: n.schlaege, seitenfehler: n.seitenfehler });
  pr('ohne Datei: Brecher ist ein thug-Koerper mit bisheriger Ausruestung', o.brecher && o.modell === 'thug' && !o.enforcerGeladen && o.gearImBild, { modell: o.modell, netze: o.netze, westeImBild: o.gearImBild });
  pr('ohne Datei: gleiche Spielwerte (Groesse, Radius)', o.groesse === n.groesse && o.radius === n.radius, { normal: [n.groesse, n.radius], ohne: [o.groesse, o.radius] });
  pr('ohne Datei: Kampf bis K.o., Held lebt, kein Seitenfehler', o.ko && o.heldLebt && !o.seitenfehler.length, { hp: [o.hpVorher, o.hpNachher], schlaege: o.schlaege, seitenfehler: o.seitenfehler });
  const ok = P.every((x) => x.ok);
  console.log('ERGEBNIS ' + P.filter((x) => x.ok).length + '/' + P.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
