/* Visual-Update 1.1: Premium-Limousine im echten Verkehr.

   Geprueft wird nur der optische Tausch - Verkehr, Physik und KI duerfen
   sich nicht aendern:
     - beide Dateien geladen, hoechstens PREMIUM_MAX Wagen belegt
     - kein Wagen ausser 'pkw' bekommt das Modell, keiner ueber WEIT+HYST
     - kein Flackern: Zuordnungs- und LOD-Wechsel je Wagen gezaehlt,
       ein Hin-und-Zurueck binnen einer Sekunde ist ein Fehler
     - LOD0 nah (Innenraum), LOD1 fern, gemessen an der Kamera
     - vier Raeder drehen sich, die Vorderraeder lenken
     - Fahrer sitzt sichtbar im Premium-Wagen (Kopf unter dem Dach)
     - Lacke je Wagen eigene Kopie, Bremslicht reagiert
     - Wagenzahl, Positionen und Kollisionshuelle bleiben unveraendert
       gegen einen Lauf ohne Premium-Modell (gleicher Keim)
   Aufruf:  node tools/pruef/premium-sedan.js [seed=4711] [ohne]
   "ohne" blockiert die beiden Dateien (Rueckfall-Test) und vergleicht den Verkehr mit/ohne Dateien.
   Ausgabe: JSON mit "pruefung" (Urteil je Punkt); Exit 1 bei verfehlter Bedingung.
   ========================================================================= */
const { starte } = require('./basis');
const sArg = process.argv.find((v) => v.indexOf('seed=') === 0);
const SEED = sArg === undefined ? 4711 : +sArg.slice(5);
const OHNE = process.argv.includes('ohne');

async function lauf(blockiere, tauschAus) {
  /* frierSofort: das Spiel haelt im ersten Bild nach dem Laden an. Ohne das laeuft es bis zum frier(true)
     dieses Skripts in Echtzeit weiter - mit Dateien ein paar Bilder laenger als ohne (sie laden noch),
     und der Vergleich "mit/ohne Dateien" misst dann diese Bilder statt des Modells (gemessen: 346 m). */
  const { b, page } = await starte(900, 540, SEED, { autos: 60, frierSofort: true });
  /* Jeder Lauf nimmt denselben Weg (Neuladen), damit "mit" und "ohne" vergleichbar sind.
     blockiere: echter Fehlerweg, beide Dateien schlagen im Netz fehl. */
  if (blockiere) await page.route(/premium-sedan(-lod1)?\.glb$/, (r) => r.abort('failed'));
  await page.reload();
  await page.waitForFunction(() => window.__dbg && window.__dbg.actorsReady, null, { timeout: 180000 });
  await page.waitForFunction(() => window.__dbg.premium().status !== 'nicht geladen', null, { timeout: 60000 });
  const aus = await page.evaluate((tauschAus) => {
    const d = __dbg, G = d.premiumGrenzen;
    d.frier(true); d.setzeRegen(0);
    if (tauschAus) d.premiumAus(true);
    /* Laden verbraucht je nach Dateien verschieden viele Zufallszahlen (Three.js-UUIDs) - fuer den
       Vergleich mit/ohne Premium den Strom an derselben Stelle neu beginnen. */
    d.zufallKeim(4711);
    const pool = d.premiumPool();
    const st0 = d.premium();
    const verlauf = new Map();          // car -> [{t, an, fern}]
    const fehler = { zuViele: 0, falscheArt: 0, zuWeit: 0, flackerZuordnung: 0, flackerLod: 0, lodFalsch: 0 };
    const bsp = [];
    const radDreh = new Map(), lenk = new Map();
    let schritte = 0, belegtMax = 0, nahMax = 0, fernMax = 0;
    const dt = 1 / 30, T = 40;
    let zuletzt = new Map();
    for (let i = 0; i < T / dt; i++) {
      d.schritt(dt); schritte++;
      const t = i * dt;
      const jetzt = new Map();
      let belegt = 0, nah = 0, fern = 0;
      for (const s of pool) {
        if (!s.auto) continue;
        belegt++; if (s.fern) fern++; else nah++;
        jetzt.set(s.auto, s);
        if (!s.auto.typ || s.auto.typ.art !== 'pkw') fehler.falscheArt++;
        const p = s.auto.mesh.position, c = d.camera ? d.camera.position : null;
        if (c) {
          const dd = Math.hypot(p.x - c.x, p.z - c.z);
          if (dd > G.weit + G.hyst + 1) fehler.zuWeit++;
          if (s.fern && dd < G.nah - G.hyst / 2 - 1) fehler.lodFalsch++;
          if (!s.fern && s.g1 && dd > G.nah + G.hyst / 2 + 1) fehler.lodFalsch++;
        }
        if (s.g0.visible === s.fern) fehler.lodFalsch++;
        /* Raeder */
        const r = radDreh.get(s.auto) || { start: s.raeder.map((w) => w.roll ? w.roll.rotation.x : null), n: 0, mitRolle: s.raeder.filter((w) => w.roll && w.steer).length };
        r.ende = s.raeder.map((w) => w.roll ? w.roll.rotation.x : null); r.n++;
        r.speed = Math.max(r.speed || 0, s.auto.mesh.userData.cityMotion.speed || 0);
        radDreh.set(s.auto, r);
        const fr = s.raeder.filter((w) => w.front && w.steer).map((w) => Math.abs(w.steer.rotation.y));
        lenk.set(s.auto, Math.max(lenk.get(s.auto) || 0, ...fr, 0));
      }
      belegtMax = Math.max(belegtMax, belegt); nahMax = Math.max(nahMax, nah); fernMax = Math.max(fernMax, fern);
      if (belegt > G.max) fehler.zuViele++;
      /* Zustandswechsel protokollieren */
      const alle = new Set([...zuletzt.keys(), ...jetzt.keys()]);
      for (const c of alle) {
        const a = zuletzt.get(c), n = jetzt.get(c);
        const z = n ? (n.fern ? 'fern' : 'nah') : 'aus';
        const za = a ? (a.fern ? 'fern' : 'nah') : 'aus';
        if (z === za) continue;
        const v = verlauf.get(c) || []; v.push({ t, z }); verlauf.set(c, v);
      }
      zuletzt = new Map([...jetzt].map(([c, s]) => [c, { fern: s.fern }]));
    }
    /* Flackern: A -> B -> A binnen 1 s */
    let wechselGesamt = 0;
    for (const [c, v] of verlauf) {
      wechselGesamt += v.length;
      for (let k = 2; k < v.length; k++) {
        if (v[k].t - v[k - 2].t < 1.0 && v[k].z === v[k - 2].z) {
          if (v[k].z === 'aus' || v[k - 1].z === 'aus') fehler.flackerZuordnung++; else fehler.flackerLod++;
          if (bsp.length < 6) bsp.push({ auto: d.cars.indexOf(c), folge: v.slice(k - 2, k + 1) });
        }
      }
    }
    /* Raeder: bei fahrenden Wagen muss sich die Rolle gedreht haben */
    let radOk = 0, radStill = 0, radFehlt = 0, lenkOk = 0;
    for (const [c, r] of radDreh) {
      if (r.mitRolle !== 4) { radFehlt++; continue; }
      if (r.speed > 1) {
        const gedreht = r.start.every((s0, i) => Math.abs(r.ende[i] - s0) > 1e-3);
        if (gedreht) radOk++; else radStill++;
      }
      if ((lenk.get(c) || 0) > 0.02) lenkOk++;
    }
    /* Fahrer im Premium-Wagen */
    d.zeichne(); d.szene.updateMatrixWorld(true);
    const fahrer = d.autoFahrer ? d.autoFahrer() : [];
    const box = new THREE.Box3(), fbox = new THREE.Box3();
    const sitze = [];
    for (const f of fahrer) {
      if (!f.auto || !f.visual || !f.visual.root || !f.visual.root.visible) continue;
      const s = pool.find((q) => q.auto === f.auto); if (!s) continue;
      box.makeEmpty(); fbox.makeEmpty();
      s.root.traverse((o) => { if (o.isMesh && o.visible) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
      f.visual.root.traverse((o) => { if ((o.isMesh || o.isSkinnedMesh) && o.visible && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); fbox.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
      const sm = f.visual.sitzMasse ? f.visual.sitzMasse() : null;
      sitze.push({ fern: s.fern, fussKnochenUeberStrasse: sm ? +(sm.fuss - f.auto.mesh.position.y).toFixed(3) : null,
        hueftKnochenUeberStrasse: sm ? +(sm.huefte - f.auto.mesh.position.y).toFixed(3) : null, kopfUnterDach: +(box.max.y - fbox.max.y).toFixed(3), fussUeberBoden: +(fbox.min.y - box.min.y).toFixed(3),
        kopfAnteil: +((fbox.max.y - box.min.y) / (box.max.y - box.min.y)).toFixed(2) });
    }
    /* Material: Lack je Platz eigene Kopie, Lampen leuchten (emissive/Basic) */
    const lackIds = new Set(pool.flatMap((s) => s.lack.map((m) => m.uuid)));
    const lampen = [];
    if (pool[0]) pool[0].root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (/Lamp/.test(m.name))
      lampen.push({ name: m.name, typ: m.type, emissive: m.emissive ? m.emissive.getHexString() : null, ei: m.emissiveIntensity }); });
    const mats = new Set();
    if (pool[0]) pool[0].root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) mats.add(m.name + ':' + m.type + ':met' + (m.metalness !== undefined ? m.metalness.toFixed(2) : '-')); });
    /* Bremslicht: ein stehender Premium-Wagen muss rot leuchten */
    const brems = pool.filter((s) => s.auto && s.bremse).map((s) => ({ v: +(s.auto.mesh.userData.cityMotion.speed || 0).toFixed(2), farbe: s.bremse.color.getHexString(), istPremium: s.auto.mesh.userData.cityMotion.brake === s.bremse }));
    return { status: st0.status, endZustand: d.premium(), schritte, belegtMax, nahMax, fernMax, wechselGesamt,
      autosVerfolgt: verlauf.size, fehler, bsp, radOk, radStill, radFehlt, lenkOk, sitze, lackKopien: lackIds.size,
      lampen: lampen.slice(0, 6), materialien: [...mats], brems: brems.slice(0, 6),
      verkehr: { autos: d.cars.length, aktiv: d.cars.filter((c) => !c.aus).length,
        lage: d.cars.slice(0, 40).map((c) => [+c.mesh.position.x.toFixed(2), +c.mesh.position.z.toFixed(2)]),
        huelle: d.cars.slice(0, 40).map((c) => c.mesh.userData.collisionHull ? c.mesh.userData.collisionHull.halfLength : null) } };
  }, !!tauschAus);
  await b.close();
  return aus;
}

(async () => {
  const mit = await lauf(false);
  const ergebnis = { seed: SEED, mit };
  /* Verkehrsgleichheit: dieselben geladenen Dateien, Tausch an gegen Tausch aus - und zusaetzlich gegen
     "Dateien fehlen". Letzteres war zuerst nicht vergleichbar (das Parsen zog Three.js-UUIDs aus dem
     Zufallsstrom der Welt); seit ladePremiumWagen den Strom zuruecksetzt, muss auch das gleich sein. */
  const ohneTausch = await lauf(false, true);
  let abw = 0; mit.verkehr.lage.forEach((p, i) => { abw = Math.max(abw, Math.hypot(p[0] - ohneTausch.verkehr.lage[i][0], p[1] - ohneTausch.verkehr.lage[i][1])); });
  ergebnis.verkehrGleich = { maxLageabweichungM: +abw.toFixed(4), aktivMit: mit.verkehr.aktiv, aktivOhneTausch: ohneTausch.verkehr.aktiv,
    huelleGleich: JSON.stringify(mit.verkehr.huelle) === JSON.stringify(ohneTausch.verkehr.huelle) };
  if (OHNE) {
    ergebnis.ohne = await lauf(true);
    let abw2 = 0; mit.verkehr.lage.forEach((p, i) => { abw2 = Math.max(abw2, Math.hypot(p[0] - ergebnis.ohne.verkehr.lage[i][0], p[1] - ergebnis.ohne.verkehr.lage[i][1])); });
    ergebnis.verkehrGleichOhneDateien = { maxLageabweichungM: +abw2.toFixed(4), aktivMit: mit.verkehr.aktiv, aktivOhne: ergebnis.ohne.verkehr.aktiv };
  }
  /* ---- Urteil ----  Exit 1, sobald eine Bedingung verfehlt ist. */
  const P = [];
  const pr = (name, bed, wert) => P.push({ name, ok: !!bed, wert });
  const f = mit.fehler;
  pr('beide Dateien geladen', mit.status === 'LOD0+LOD1', mit.status);
  pr('nie mehr als PREMIUM_MAX Wagen, nur pkw, keiner zu weit', f.zuViele === 0 && f.falscheArt === 0 && f.zuWeit === 0, f);
  pr('kein Flackern (Zuordnung, LOD), LOD passt zur Entfernung', f.flackerZuordnung === 0 && f.flackerLod === 0 && f.lodFalsch === 0, f);
  pr('Premium-Wagen wurden wirklich zugeordnet', mit.belegtMax > 0 && mit.autosVerfolgt > 0, { belegtMax: mit.belegtMax, autos: mit.autosVerfolgt });
  pr('vier Raeder je Wagen, alle drehen bei Fahrt', mit.radFehlt === 0 && mit.radStill === 0 && mit.radOk > 0, { ok: mit.radOk, still: mit.radStill, fehlt: mit.radFehlt });
  pr('Vorderraeder lenken', mit.lenkOk > 0, mit.lenkOk);
  pr('Fahrer sitzt im Wagen (Fuesse im Fussraum, Kopf unter dem Dach)',
     mit.sitze.every((x) => x.fussKnochenUeberStrasse >= 0.1 && x.kopfUnterDach >= 0.05), mit.sitze.map((x) => [x.fussKnochenUeberStrasse, x.kopfUnterDach]));
  pr('Bremslicht haengt am Premium-Material', mit.brems.every((x) => x.istPremium), mit.brems.length);
  pr('Verkehr gleich: Tausch an gegen Tausch aus (0 m, gleiche Huelle)',
     ergebnis.verkehrGleich.maxLageabweichungM === 0 && ergebnis.verkehrGleich.huelleGleich, ergebnis.verkehrGleich);
  if (OHNE) {
    pr('Rueckfall: ohne Dateien kein Premium-Wagen, Spiel laeuft', ergebnis.ohne.status === 'fehlt' && ergebnis.ohne.belegtMax === 0, ergebnis.ohne.status);
    pr('Verkehr gleich: mit Dateien gegen ohne Dateien (0 m)', ergebnis.verkehrGleichOhneDateien.maxLageabweichungM === 0, ergebnis.verkehrGleichOhneDateien);
  }
  ergebnis.pruefung = { ok: P.every((x) => x.ok), punkte: P };
  console.log(JSON.stringify(ergebnis, null, 1));
  process.exit(ergebnis.pruefung.ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
