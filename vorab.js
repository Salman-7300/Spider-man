/* ================== Dateien holen, waehrend die Stadt entsteht ==================
   Das Spiel baut die Stadt in einem Zug; so lange kann die Seite nichts
   anderes tun - der Browser aber schon. Deshalb werden die Modelle hier als
   Erstes angefordert und liegen bereit, wenn game.js sie laden will.
   Die Liste steht fuer sich: fehlt hier eine Datei, laedt game.js sie wie
   frueher selbst. tools/test-vorab.cjs vergleicht sie mit assets/.       */
(function () {
  'use strict';
  if (typeof fetch !== 'function' || location.protocol === 'file:' || /[?&]vorab=aus/.test(location.search)) return;
  const L = {
    '': `
      hero haeuser stadtteile thug civilian civilian2 civilian3 civilian4 civilian5 civilian6 civilian7 civilian8 civilian9 civilian10 civilian11 civilian12 stadtmoebel bahnhofmoebel base
      gegner-schlaeger gegner-waechter gegner-werfer gegner-flink gegner-brecher gegner-duellant gegner-stuermer`,
    'civilian@': `
      froh gelangweilt reden sitzen streiten tippen trinken winken`,
    'hero@': `
      ausw_h ausw_hl ausw_hr ausw_l ausw_r ausw_v ausw_vl ausw_vr ausweichenL ausweichenR backflip block climb
      ducken fall fallrolle flip_h flip_v frontflip gehen gleiten haengen haengen_frei hit hook idle jubel jump
      kante kick klettern klettern_frei klettern_seit knie kriechen kunst_a kunst_b land luftangriff netzwurf punch
      punch3 roll rolle_h rolle_hl rolle_hr rolle_l rolle_r rolle_v rolle_vl rolle_vr run schleichen schwung
      schwung2 schwungbogen schwunghang schwungland schwungpose sit spin_l spin_r sprint sprint_lang stampfen
      sturzflug sturzflug2 sturzland swing symgang symkombo taunt telefon umschauen uppercut walk wandkriech_h
      wandkriech_hl wandkriech_hr wandkriech_l wandkriech_r wandkriech_v wandkriech_vl wandkriech_vr wandlauf
      wandruhe wandsprung warten wurf wurfgriff ziehen zip_ab zip_dreh zip_zug`
  };
  const V = window.CITY_VORAB = { da: new Map(), genutzt: 0 };
  for (const k in L) for (const n of L[k].trim().split(/\s+/)) {
    const u = 'assets/' + k + n + '.glb';
    V.da.set(u, fetch(u, /assets\/(civilian\d*\.|gegner-)/.test(u) ? { cache: 'no-cache' } : {}).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }));
    V.da.get(u).catch(() => {});
  }
  /* three.js fragt seinen FileLoader - der schaut zuerst hier nach. */
  V.einhaengen = function (T) {
    const P = T.FileLoader.prototype, alt = P.load;
    P.load = function (url, ok, stand, fehler) {
      const p = V.da.get(url);
      if (!p || this.responseType !== 'arraybuffer') return alt.call(this, url, ok, stand, fehler);
      V.da.delete(url); const m = this.manager; m.itemStart(url);
      p.then((b) => setTimeout(() => { V.genutzt++; try { if (ok) ok(b); } finally { m.itemEnd(url); } }, 0),
        () => { m.itemEnd(url); alt.call(this, url, ok, stand, fehler); });
    };
  };
})();
