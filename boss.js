/* ======================= Koerper der Bosse =======================
   Bisher war ein Boss ein gewoehnlicher Gegner, nur groesser und in Rot.
   Jetzt hat jeder einen eigenen, selbst gebauten Koerper auf dem Skelett
   des Helden - damit kann er alle Bewegungen, die der Held auch kann.

   ENFORCER  Abrissmaschine: Ofen in der Brust, Kolbenarm mit Hammerfaust,
             Schildschulter, Auspuffrohre. Raucht, glueht mit jeder Phase
             heller, die Faust zischt nach schweren Schlaegen.
   SCHATTEN  langer zerfetzter Mantel, blasse Maske mit einem Riss, Klingen
             an den Unterarmen. Zieht Rauch hinter sich her.
   ABRISS    Mann im Baggergestell: Kaefig ueber dem Kopf, Winde rechts,
             Greifer links, Ketten an den Beinen. Abgas aus dem Motorblock.

   REFLEX    die Prueferin aus reflex.js: Spiegelvisier, Porzellanplatten,
             Aufzeichnungsscheibe auf dem Ruecken.

   window.CITY_BOSS(THREE, o) -> { hol, umziehen, takt, koerper } */
(function () {
  'use strict';
  window.CITY_BOSS = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), B = { an: null, laedt: {} };
    const KOERPER = B.koerper = {
      ENFORCER: { datei: 'assets/boss-enforcer.glb?v=23500', groesse: 1.38, glut: [1.15, 1.6, 2.3], licht: 0xff7a2a },
      SCHATTEN: { datei: 'assets/boss-schatten.glb?v=23500', groesse: 1.12, glut: [1.2, 1.5, 2.0], licht: 0x9a6bff },
      REFLEX: { datei: 'assets/boss-reflex.glb?v=23500', groesse: 1.05, glut: [1.15, 1.45, 1.9], licht: 0xff4a60 },
      ABRISS: { datei: 'assets/boss-abriss.glb?v=23500', groesse: 1.42, glut: [1.1, 1.5, 2.1], licht: 0xfff0c8 },
    };
    /* vorab laden, damit beim Auftritt nichts nachkommt */
    B.hol = (name) => { const K = KOERPER[name]; if (!K) return Promise.resolve(null); return B.laedt[name] || (B.laedt[name] = o.lade(K.datei).catch((e) => { delete B.laedt[name]; console.warn('Boss:', e && e.message || e); return null; })); };
    B.umziehen = function (e) {
      const K = KOERPER[e.bossName]; if (!K || e.koerper) return Promise.resolve(false); e.koerper = 'laedt';
      return B.hol(e.bossName).then((g) => {
        if (!g || e.dead || !e.boss || !e.visual || !e.visual.root.parent) { e.koerper = null; return false; }
        const alt = e.visual, r = alt.root, v = o.figur(g); if (!v) { e.koerper = null; return false; }
        const n = v.root; n.position.copy(r.position); n.rotation.copy(r.rotation); n.scale.setScalar(K.groesse); n.visible = r.visible;
        /* Balken, Zeichen und Netzhuelle ziehen mit um, der alte Koerper geht. */
        for (const k of r.children.slice()) { let leib = false; k.traverse((q) => { if (q.isBone || q.isSkinnedMesh) leib = true; }); if (!leib) n.add(k); }
        r.parent.add(n); r.parent.remove(r); if (o.vergiss) o.vergiss(alt);
        e.visual = v; v.eigenerKoerper = e.bossName; v.haeute = []; n.traverse((q) => { if (q.isSkinnedMesh && q.visible && q.material && q.material.emissive) v.haeute.push(q.material); });
        e.radius = .4 * K.groesse; e.koerper = e.bossName; if (o.angezogen) o.angezogen(e); return true;
      });
    };

    /* Ein Trugbild: gleicher Koerper, dunkel, ohne Glut in Augen und Klingen */
    B.verkleide = function (e, name) {
      const K = KOERPER[name]; return B.hol(name).then((g) => { if (!g || !e.visual) return false; const alt = e.visual, r = alt.root, v = o.figur(g); if (!v) return false; const n = v.root; n.scale.setScalar(K.groesse); n.visible = r.visible; for (const k of r.children.slice()) { let leib = false; k.traverse((q) => { if (q.isBone || q.isSkinnedMesh) leib = true; }); if (!leib) n.add(k); } if (r.parent) { r.parent.add(n); r.parent.remove(r); } if (o.vergiss) o.vergiss(alt); e.visual = v; v.eigenerKoerper = name; v.haeute = [];
        n.traverse((q) => { if (q.isSkinnedMesh && q.material && q.material.color) { const m = q.material.clone(); m.onBeforeCompile = q.material.onBeforeCompile; m.customProgramCacheKey = q.material.customProgramCacheKey; m.color.multiplyScalar(.62); if (m.emissive) m.emissiveIntensity = .12; q.material = m; } }); e.koerper = name; if (o.angezogen) o.angezogen(e); return true; });
    };

    /* Rauch kommt aus dem gemeinsamen Vorrat (filmtrick.js) */
    B.rauch = (ort, art, gr) => { if (o.trick) o.trick.wolke(ort, art, gr); };

    /* ---- Leben im Koerper: Glut, Rauch, Dampf ---- */
    const p = V(), q = V(); let rauchT = 0, dampfT = 0, hiebAlt = null;
    const ort = (v, n, x, y, z) => { const b = v.knochen && v.knochen[n]; if (!b) return null; b.updateWorldMatrix(true, false); return p.set(x || 0, y || 0, z || 0).applyMatrix4(b.matrixWorld); };
    B.takt = function (dt, e) {
      if (!e || e.dead || !e.visual || !e.visual.eigenerKoerper || !e.visual.root.visible) return; const v = e.visual, K = KOERPER[v.eigenerKoerper]; if (!K) return; const ph = Math.max(0, Math.min(2, e.bossPhase || 0)), z = o.zeit();
      const hieb = e.attack ? .55 * Math.sin(Math.min(1, (e.attackT || 0) * 3) * Math.PI) : 0, atem = v.eigenerKoerper === 'ENFORCER' ? .16 * Math.sin(z * (2.6 + ph * 1.5)) + .08 * Math.sin(z * 17.3) : .22 * Math.sin(z * 1.9);
      const glut = K.glut[ph] + atem + Math.max(0, hieb); for (const m of v.haeute) m.emissiveIntensity = glut;
      const fern = v.root.position.distanceTo(o.kamera().position); if (fern > 60) return;
      rauchT -= dt; dampfT -= dt;
      if (v.eigenerKoerper === 'ENFORCER') {
        const s = Math.sin(e.facing), c = Math.cos(e.facing), g = v.root.scale.x;
        if (rauchT <= 0) { rauchT = [.17, .11, .065][ph]; const b = ort(v, 'spine2'); if (b) { const i = Math.random() < .6 ? -1 : 1; q.set(b.x + (c * .13 * i - s * .20) * g, b.y + .52 * g, b.z + (-s * .13 * i - c * .20) * g); B.rauch(q, ph > 1 ? 'glut' : 'dunkel', .26 + .07 * ph); } }
        /* nach einem schweren Schlag laesst der Kolben Dampf ab */
        if (hiebAlt && !e.attack && dampfT <= 0) { dampfT = .8; const h = ort(v, 'righthand'); if (h) for (let i = 0; i < 4; i++) B.rauch(q.copy(h), 'dampf', .30); if (o.zisch) o.zisch(v.root.position); }
      } else if (v.eigenerKoerper === 'ABRISS') {
        if (rauchT <= 0) { rauchT = [.20, .13, .08][ph]; const s = Math.sin(e.facing), c = Math.cos(e.facing), g = v.root.scale.x, b = ort(v, 'spine2'); if (b) { q.set(b.x - s * .32 * g, b.y + .34 * g, b.z - c * .32 * g); B.rauch(q, ph > 1 && Math.random() < .4 ? 'glut' : 'dunkel', .22 + .06 * ph); } }
      } else if (v.eigenerKoerper === 'REFLEX') { /* kein Rauch, nur die Scheibe glueht */ } else if (rauchT <= 0) { rauchT = .11; const b = ort(v, Math.random() < .5 ? 'leftupleg' : 'rightupleg'); if (b) { q.copy(b); q.x += (Math.random() - .5) * .4; q.z += (Math.random() - .5) * .4; q.y -= .2 + Math.random() * .4; B.rauch(q, 'violett', .24); } }
      hiebAlt = e.attack || null;
    };
    return B;
  };
})();
