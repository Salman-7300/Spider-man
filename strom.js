/* ======================= Verkehrsstrom rund um den Helden =======================
   In der ganzen Stadt sind 30 km Fahrspur, aber nur gut hundert Wagen. Gleich-
   maessig verteilt sah man deshalb fast keinen: am Tag sechs fahrende Wagen im
   Umkreis von 90 m, nachts keine drei.
   Jetzt haelt sich der Verkehr dort auf, wo man hinschaut. Wagen, die weit weg
   und verdeckt sind, werden ausser Sicht auf eine Strasse in der Naehe gesetzt
   und kommen von dort angefahren. Es entsteht kein neuer Wagen, und keiner
   taucht vor den Augen auf.
   window.CITY_STROM(THREE, o) -> { takt, stand, soll } */
(function () {
  'use strict';
  window.CITY_STROM = function (T, o) {
    const RING = 150, WEG = 178, S = { umgesetzt: 0, nah: 0, soll: 0, ohnePlatz: 0 }; let uhr = 0, keim = 0x51f7a3;
    const zf = () => { keim ^= keim << 13; keim ^= keim >>> 17; keim ^= keim << 5; return (keim >>> 0) / 4294967296; };
    const frei = (c) => !c.held && !c.flucht && !c.notfall && !c.jagdZiel && !c.eventId && !c.auftrag && !c.bogen && !c.um && !c.sirene && !c.dieb && !c.taxiHalt && !c.fest && !c.parkt && (!c.manoever || c.manoever.art === 'wartet');
    /* Sieht der Spieler diese Stelle? Bildwinkel mit Reserve, dazu Haeuser davor. */
    const _v = new T.Vector3(), _w = new T.Vector3();
    function sichtbar(x, z, weit) {
      const k = o.kamera(); _v.set(x - k.position.x, 1 - k.position.y, z - k.position.z); const d = _v.length(); if (d < 45) return true; k.getWorldDirection(_w); if (_v.dot(_w) / d < .30) return false;
      if (o.verdeckt && o.verdeckt(x, 1.2, z, 3.2)) return false; return d < (weit || 1e9);
    }
    S.sichtbar = sichtbar;
    /* Wie viele sollen es sein? Viertel und Tageszeit. */
    function soll() {
      const p = o.held(), t = o.tag(), spitze = t > .30 && t < .40 || t > .68 && t < .78 ? 1.12 : 1, nacht = t < .22 || t > .90 ? .70 : t < .28 || t > .84 ? .84 : 1, hoch = p.y > 45 ? 1.15 : 1;
      return Math.round(62 * (.62 + .38 * o.bezirk(p.x, p.z)) * spitze * nacht * hoch * (o.dichte ? o.dichte() : 1));
    }
    S.soll = 0;
    function platz(p) {
      for (let v = 0; v < 18; v++) {
        const achse = zf() < .5 ? 'x' : 'z', quer = achse === 'x' ? 'z' : 'x', L = o.linien(quer), px = achse === 'x' ? p.x : p.z, pq = achse === 'x' ? p.z : p.x;
        /* Strassen in der Naehe, grosse oefter */
        let sum = 0; const w = L.map((l) => { const d = Math.abs(l - pq); const g = d > RING - 20 ? 0 : o.gewicht(quer, l) * (d < 60 ? 1.5 : 1); sum += g; return g; }); if (!sum) continue; let r = zf() * sum, i = 0; while (i < L.length - 1 && (r -= w[i]) > 0) i++; const linie = L[i];
        const dq = Math.abs(linie - pq), seite = zf() < .5 ? 1 : -1, a = Math.sqrt(Math.max(0, RING * RING - dq * dq)), s = px + seite * (Math.max(0, 78 - dq * .3) + zf() * Math.max(6, a - 78)); const G = o.grenzen(achse); if (s < G[0] + 16 || s > G[1] - 16) continue;
        const nahL = o.linien(achse).reduce((b, l) => Math.min(b, Math.abs(l - s)), 99); if (nahL < 15) continue;                    // nicht mitten auf eine Kreuzung
        const x = achse === 'x' ? s : linie, z = achse === 'x' ? linie : s; if (o.gesperrt && o.gesperrt(x, z) || sichtbar(x, z, 128)) continue;
        /* Meist auf den Helden zu, damit man ihn auch sieht. */
        const dir = zf() < .78 ? -seite : seite, spuren = o.spuren(quer, linie, dir), lane = spuren[Math.floor(zf() * spuren.length)]; if (lane === undefined) continue;
        if (o.cars.some((c) => !c.aus && c.axis === achse && Math.abs(c.lane - lane) < 1.2 && Math.abs(c.s - s) < 13)) continue;
        return { achse, quer, linie, s, lane, dir, x, z };
      }
      return null;
    }
    function setze(c, q) {
      if (c.manoever) { c.manoever = null; c.mesh.visible = true; }            // hat eingeparkt und war so lange unterwegs nirgends
      c.axis = q.achse; c.lane = q.lane; c.dir = q.dir; c.s = q.s; c.plan = c.will = c.planId = null; c.um = null; c.quer = 0; c.kurve = 0; c.kreuzung = null; c.offen = 0; c.gleitX = c.gleitZ = 0; c.stauT = c.umT = c.wartBogen = c.raeumT = 0; c.fussgaenger = 0;
      c.speed = o.tempo(q.quer, q.linie) * (c.typ && (c.typ.art === 'bus' || c.typ.art === 'lkw') ? .72 : 1); c.tempoJetzt = c.speed * .8; o.setzeGrenzen(c);
      c.mesh.position.set(q.achse === 'x' ? q.s : q.lane, 0, q.achse === 'x' ? q.lane : q.s); c.mesh.rotation.set(0, q.achse === 'x' ? (q.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (q.dir > 0 ? 0 : Math.PI), 0); if (o.neu) o.neu(c); S.umgesetzt++;
    }
    /* Einen bestimmten Wagen (Taxi) ausser Sicht auf eine Spur holen, damit er gleich vorbeikommt */
    S.bringe = function (passt, achse, linie, dir, lane, ziel) {
      const p = o.held(), quer = achse === 'x' ? 'z' : 'x', G = o.grenzen(achse); let c = null, cd = 95; for (const a of o.cars) { if (a.aus || !passt(a) || !frei(a)) continue; const m = a.mesh.position, d = Math.hypot(m.x - p.x, m.z - p.z); if (d > cd && !sichtbar(m.x, m.z, 300)) { cd = d; c = a; } } if (!c) return null;
      for (let w = 46; w < 150; w += 7) { const s = ziel - dir * w; if (s < G[0] + 14 || s > G[1] - 14) break; if (o.linien(achse).some((l) => Math.abs(l - s) < 15)) continue; const x = achse === 'x' ? s : lane, z = achse === 'x' ? lane : s; if (o.gesperrt && o.gesperrt(x, z) || sichtbar(x, z, 150) || o.cars.some((a) => !a.aus && a !== c && a.axis === achse && Math.abs(a.lane - lane) < 1.2 && Math.abs(a.s - s) < 11)) continue; setze(c, { achse, quer, linie, s, lane, dir, x, z }); return c; }
      return null;
    };
    S.takt = function (dt) {
      if ((uhr -= dt) > 0) return; uhr = .2; const p = o.held(); if (p.y < -3 || o.pause && o.pause()) return; const fern = []; let nah = 0;
      for (const c of o.cars) { if (c.aus) continue; const m = c.mesh.position, d = Math.hypot(m.x - p.x, m.z - p.z); if (d < RING) nah++; else if (d > WEG && frei(c) && !sichtbar(m.x, m.z, 420)) fern.push([d, c]); }
      /* Wer sich hoffnungslos festgefahren hat und nicht zu sehen ist, faengt woanders neu an. */
      for (const c of o.cars) if (c.festT > 16 && !c.aus && (frei(c) || c.bogen && !c.held && !c.notfall && !c.flucht) && !sichtbar(c.mesh.position.x, c.mesh.position.z, 300)) { const q = platz(p); if (q) { c.festT = 0; c.bogen = null; c.rueck = null; setze(c, q); S.befreit = (S.befreit || 0) + 1; } break; }
      S.nah = nah; S.soll = soll(); let fehlt = Math.min(3, S.soll - nah); if (fehlt <= 0 || !fern.length) return; fern.sort((a, b) => b[0] - a[0]);
      while (fehlt-- > 0 && fern.length) { const q = platz(p); if (!q) { S.ohnePlatz++; return; } setze(fern.shift()[1], q); }
    };
    return S;
  };
})();
