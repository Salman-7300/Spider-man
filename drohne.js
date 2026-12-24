/* ======================= KOBALTs Drohne =======================
   Taste 4: startet und uebernimmt die Steuerung. Die Kamera sitzt in der
   Drohne, geflogen wird wie KOBALT selbst: WASD in Blickrichtung,
   Leertaste und C fuer die Hoehe, Shift schnell. Gegner, die im Bild sind
   und nicht hinter einer Wand stehen, werden nach einem Augenblick
   markiert; Q schickt eine Welle, die alle im Umkreis findet. Taste 4
   oder V holt die Drohne zurueck. Mit dem Begleitgeschuetz bleibt sie
   danach dreissig Sekunden beim Helden und schiesst.

   window.CITY_DROHNE(THREE, o) -> { start, steuert, takt, kamera, heldPose, ... } */
(function () {
  'use strict';
  window.CITY_DROHNE = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, p = o.player;
    const D = { an: null, akku: 0, pos: V(), vel: V(), gier: 0, zaehler: { start: 0, markiert: 0, welle: 0, schuss: 0 } }, W = { tempo: 15, turbo: 29, weit: 150, akku: 60, sicht: 62, begleit: 30 };
    const tmp = V(), tmp2 = V(), a1 = V(), q1 = new T.Quaternion(), M = new T.Matrix4(), HOCH = V(0, 1, 0);

    /* ---- Das Geraet: flacher Rumpf, vier Ringe mit Propellern, ein Auge ---- */
    let m = null, propeller = [], auge = null, augeMat = null;
    function baue() {
      if (m) return; o.optik(() => {
        m = new T.Group(); m.name = 'Drohne'; const blau = new T.MeshStandardMaterial({ color: 0x1f56b8, roughness: .42, metalness: .1 }), weiss = new T.MeshStandardMaterial({ color: 0xdfe5ec, roughness: .5, metalness: .1 }), dunkel = new T.MeshStandardMaterial({ color: 0x171c24, roughness: .7, metalness: .1 }); augeMat = new T.MeshBasicMaterial({ color: 0xffa63d, toneMapped: false });
        const t = (geo, mat, x, y, z, f) => { const q = new T.Mesh(geo, mat); q.position.set(x, y, z); if (f) f(q); q.castShadow = true; m.add(q); return q; };
        t(new T.SphereGeometry(.15, 18, 12), blau, 0, 0, 0, (q) => q.scale.set(1, .48, 1.35)); t(new T.SphereGeometry(.125, 18, 12), weiss, 0, .032, -.02, (q) => q.scale.set(.85, .42, 1.2)); t(new T.BoxGeometry(.05, .022, .15), dunkel, 0, .085, -.05);
        t(new T.CylinderGeometry(.062, .070, .055, 18), dunkel, 0, -.030, .165, (q) => { q.rotation.x = Math.PI / 2; }); auge = t(new T.SphereGeometry(.044, 14, 10), augeMat, 0, -.030, .188);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const x = sx * .265, z = sz * .225; t(new T.CylinderGeometry(.017, .024, .20, 8), weiss, x * .52, .006, z * .52, (q) => { q.rotation.set(Math.PI / 2, 0, 0); q.lookAt(x * 9, .006, z * 9); q.rotateX(Math.PI / 2); });
          t(new T.TorusGeometry(.118, .013, 8, 26), sz > 0 ? blau : weiss, x, .012, z, (q) => { q.rotation.x = Math.PI / 2; }); t(new T.CylinderGeometry(.020, .024, .045, 10), dunkel, x, .004, z);
          const r = new T.Group(); r.position.set(x, .026, z); for (const w of [0, Math.PI / 2]) { const b = new T.Mesh(new T.BoxGeometry(.205, .004, .017), dunkel); b.rotation.y = w; r.add(b); } m.add(r); propeller.push(r);
          const l = new T.Mesh(new T.SphereGeometry(.011, 6, 5), new T.MeshBasicMaterial({ color: sx > 0 ? 0x66ff9a : 0xff5a4a, toneMapped: false })); l.position.set(x * 1.44, .012, z * 1.2); m.add(l);
        }
        for (const sx of [-1, 1]) t(new T.CylinderGeometry(.012, .012, .13, 8), dunkel, sx * .062, -.062, .10, (q) => { q.rotation.x = Math.PI / 2; }); m.scale.setScalar(1.25); m.visible = false; o.szene.add(m);
      });
    }
    D.modell = () => { baue(); return m; };

    /* ---- Bild im Drohnenauge ---- */
    let hud = null, teile = null;
    function hudBauen() {
      if (hud || typeof document === 'undefined') return; const s = document.createElement('style'); s.textContent = `#drohne{position:fixed;inset:0;pointer-events:none;z-index:26;display:none;color:#e9f1f8;font:600 14px/1.3 system-ui,sans-serif;background:radial-gradient(ellipse at center,transparent 58%,rgba(6,12,22,.62) 100%)}
        #drohne .e{position:absolute;width:46px;height:46px;border:3px solid #ffb45cb0}#drohne .e:nth-child(1){left:6%;top:9%;border-right:0;border-bottom:0}#drohne .e:nth-child(2){right:6%;top:9%;border-left:0;border-bottom:0}#drohne .e:nth-child(3){left:6%;bottom:9%;border-right:0;border-top:0}#drohne .e:nth-child(4){right:6%;bottom:9%;border-left:0;border-top:0}
        #drohne .m{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border:2px solid #ffffff90;border-radius:50%}#drohne .m i{position:absolute;inset:4px;border-radius:50%;background:#ffb45c;transform:scale(var(--v,0))}
        #drohne .a{position:absolute;left:8%;bottom:13%;zoom:var(--hudm,1)}#drohne .a div{width:170px;height:8px;margin-top:6px;border-radius:4px;background:#0009;overflow:hidden}#drohne .a i{display:block;height:100%;background:#ffb45c}
        #drohne .h{position:absolute;right:8%;bottom:13%;text-align:right;zoom:var(--hudm,1);line-height:1.6;color:#c4d0dd;font-weight:500}#drohne .h b{color:#fff}
        body.drohnenblick :is(#heldLeiste,#heldHilfe,#megaPrompt,#topleft,#kampfHinweis,#hint,#objective,#crosshair,#tasten){visibility:hidden}`; document.head.appendChild(s);
      hud = document.createElement('div'); hud.id = 'drohne'; hud.innerHTML = '<div class="e"></div><div class="e"></div><div class="e"></div><div class="e"></div><div class="m"><i></i></div><div class="a"><span></span><div><i></i></div></div><div class="h"><b>W A S D</b> fliegen · <b>Leertaste / C</b> Höhe · <b>Shift</b> schnell<br><b>Q</b> Suchwelle · <b>4</b> zurückholen</div>'; document.body.appendChild(hud); teile = { ring: hud.querySelector('.m i'), text: hud.querySelector('.a span'), balken: hud.querySelector('.a i') };
    }

    const lebt = (e) => e && !e.dead && e.pos, mitte = (e, z) => (z || V()).set(e.pos.x, e.pos.y + 1.1 * ((e.typ && e.typ.groesse) || 1), e.pos.z);
    D.steuert = () => !!D.an && D.an.z === 'flug';
    D.laeuft = () => !!D.an;
    D.start = function () {
      if (D.an) { if (D.an.z === 'flug') zurueck(); else if (D.an.z === 'begleitet') uebernimm(); return true; }
      if (!o.darf()) return false; baue(); hudBauen(); D.zaehler.start++; D.akku = W.akku; D.pos.set(p.pos.x + Math.sin(p.facing) * .5, p.pos.y + 1.9, p.pos.z + Math.cos(p.facing) * .5); D.vel.set(0, 4, 0); D.an = { z: 'flug', t: 0, blick: 0, welleCd: 0, ein: 0 }; D.gier = p.facing; m.visible = true; o.klang('start'); return true;
    };
    function uebernimm() { D.an.z = 'flug'; D.an.t = 0; D.an.ein = 0; D.akku = Math.max(D.akku, W.akku * .5); o.klang('start'); }
    function zurueck() { const A = D.an; if (!A || A.z !== 'flug') return; o.klang('aus'); A.z = o.hat('geschuetz') ? 'begleitet' : 'heim'; A.t = 0; A.rest = W.begleit; A.schuss = 1; if (A.z === 'begleitet' && D.pos.distanceTo(p.pos) > 60) D.pos.set(p.pos.x - Math.sin(p.facing) * 14, p.pos.y + 9, p.pos.z - Math.cos(p.facing) * 14); }
    D.zurueck = zurueck; D.weg = function () { if (D.an) { D.an = null; if (m) m.visible = false; if (hud) { hud.style.display = 'none'; document.body.classList.remove('drohnenblick'); } } };

    const alt = V(), ziel = V(), vorn = V();
    function fliege(dt) {
      const A = D.an, K = o.tasten, d = o.eingabe(), kam = o.kam(), turbo = o.turbo(), fx = -Math.sin(kam.gier), fz = -Math.cos(kam.gier), nick = klemm(kam.neig, -1.35, 1.35), v = turbo ? W.turbo : W.tempo;
      vorn.set(fx * Math.cos(nick), -Math.sin(nick), fz * Math.cos(nick)); ziel.set(0, 0, 0); if (d) { const vor = d.x * fx + d.z * fz, seit = d.x * -fz + d.z * fx; ziel.copy(vorn).multiplyScalar(vor * v).add(tmp.set(-fz * seit * v, 0, fx * seit * v)); } if (K.Space) ziel.y += v * .7; if (K.KeyC || K.KeyX) ziel.y -= v * .7;
      /* Am Rand der Reichweite zieht es sie zurueck. */
      const weg = D.pos.distanceTo(p.pos); if (weg > W.weit * .86) ziel.addScaledVector(tmp.copy(p.pos).sub(D.pos).normalize(), (weg - W.weit * .86) * 1.6); D.vel.lerp(ziel, 1 - Math.exp(-dt * 3.4)); if (A.t < .5) D.vel.y = Math.max(D.vel.y, 3);
      alt.copy(D.pos); tmp2.copy(D.pos).addScaledVector(D.vel, dt); const l = alt.distanceTo(tmp2); if (l > 1e-4) { tmp.copy(tmp2).sub(alt).multiplyScalar((l + .45) / l).add(alt); const f = o.trifft(alt, tmp); if (f < 1) { const s = Math.max(0, f * (l + .45) - .45) / l; tmp2.copy(alt).addScaledVector(D.vel, dt * s); D.vel.multiplyScalar(.2); } }
      D.pos.copy(tmp2); const y = o.boden(D.pos.x, D.pos.z, D.pos.y + .3); if (D.pos.y < y + .6) { D.pos.y = y + .6; D.vel.y = Math.max(0, D.vel.y); } D.pos.y = Math.min(D.pos.y, 210); D.gier = Math.atan2(vorn.x, vorn.z);
      D.akku -= dt; if (D.akku <= 0) { o.popup('Akku leer'); zurueck(); return; } if (p.dead || o.verletzt()) { zurueck(); return; }
      /* Markieren: wer im Bild und nicht verdeckt ist */
      let nah = 0; const k = o.kamera(); k.getWorldDirection(a1); for (const e of o.enemies) { if (!lebt(e) || e.markiert > o.zeit()) continue; mitte(e, tmp); const dist = tmp.distanceTo(D.pos); if (dist > W.sicht) continue; tmp2.copy(tmp).sub(D.pos).normalize(); const c = tmp2.dot(a1); if (c < .80 || !o.frei(D.pos.x, D.pos.y, D.pos.z, tmp.x, tmp.y, tmp.z)) { e.imBlick = Math.max(0, (e.imBlick || 0) - dt); continue; } e.imBlick = (e.imBlick || 0) + dt * (c > .97 ? 3.2 : 1.35); nah = Math.max(nah, e.imBlick / .6); if (e.imBlick > .6) { e.imBlick = 0; if (o.markiere(e)) { D.zaehler.markiert++; o.klang('marke'); } } }
      A.blick += (Math.min(1, nah) - A.blick) * Math.min(1, dt * 12); if (A.welleCd > 0) A.welleCd -= dt;
      if (K.KeyQ && A.welleCd <= 0) { A.welleCd = 7; D.zaehler.welle++; let n = 0; for (const e of o.enemies) if (lebt(e) && e.pos.distanceTo(D.pos) < 48 && o.markiere(e)) { n++; D.zaehler.markiert++; } o.puls(V(D.pos.x, o.boden(D.pos.x, D.pos.z, D.pos.y), D.pos.z), 48); o.klang('puls'); o.popup(n ? n + ' neu markiert' : 'Niemand Neues in der Nähe'); }
    }
    /* ---- Begleiten und schiessen ---- */
    const strich = new T.Mesh(new T.CylinderGeometry(.018, .018, 1, 6, 1, true).translate(0, .5, 0), new T.MeshBasicMaterial({ color: 0xffc070, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); strich.visible = false; strich.frustumCulled = false; o.szene.add(strich); let strichT = 0;
    function begleite(dt) {
      const A = D.an, s = Math.sin(p.facing), c = Math.cos(p.facing); ziel.set(p.pos.x - s * .7 - c * 1.05, p.pos.y + 2.25 + Math.sin(o.zeit() * 2.1) * .09, p.pos.z - c * .7 + s * 1.05); const d = D.pos.distanceTo(ziel); D.pos.lerp(ziel, 1 - Math.exp(-dt * (d > 6 ? 5 : 3.2))); let e = null, bd = 24; for (const q of o.enemies) if (lebt(q) && !q.gehalten && !q.anWand) { const w = q.pos.distanceTo(p.pos) - (q.markiert > o.zeit() ? 6 : 0); if (w < bd) { bd = w; e = q; } }
      const g = e ? Math.atan2(e.pos.x - D.pos.x, e.pos.z - D.pos.z) : p.facing; D.gier += Math.atan2(Math.sin(g - D.gier), Math.cos(g - D.gier)) * (1 - Math.exp(-dt * 8));
      if (e && (A.schuss -= dt) <= 0) { mitte(e, tmp); if (o.frei(D.pos.x, D.pos.y, D.pos.z, tmp.x, tmp.y, tmp.z)) { A.schuss = .55; strichT = .07; tmp2.copy(D.pos); tmp2.y -= .05; strich.position.copy(tmp2); a1.copy(tmp).sub(tmp2); const l = a1.length(); strich.quaternion.setFromUnitVectors(HOCH, a1.normalize()); strich.scale.set(1, l, 1); o.schaden(e, 6); o.funken(tmp); D.zaehler.schuss++; o.klang('schuss'); } else A.schuss = .2; }
      if ((A.rest -= dt) <= 0) { A.z = 'heim'; A.t = 0; }
    }
    D.takt = function (dt) {
      const A = D.an; if (strichT > 0) strichT -= dt; strich.visible = strichT > 0 && !!A; if (!A) return; A.t += dt; A.ein = Math.min(1, A.ein + dt / .45); if (!o.ist()) { D.weg(); return; }
      if (A.z === 'flug') fliege(dt); else if (A.z === 'begleitet') begleite(dt); else { tmp.set(p.pos.x, p.pos.y + 1.4, p.pos.z); D.pos.lerp(tmp, 1 - Math.exp(-dt * 5)); if (A.t > 1.1 || D.pos.distanceTo(tmp) < .4) { D.weg(); return; } }
      m.visible = !(A.z === 'flug' && A.ein > .6); m.position.copy(D.pos); m.rotation.set(klemm(-D.vel.y * .01, -.2, .2) + (A.z === 'flug' ? .12 : .04), D.gier, 0, 'YXZ'); m.scale.setScalar(1.25 * (A.z === 'heim' ? Math.max(.2, 1 - A.t) : 1)); for (let i = 0; i < 4; i++) propeller[i].rotation.y += dt * (i % 3 ? 52 : -52);
      if (hud) { const an = A.z === 'flug' && !o.pausiert(); if (hud.style.display !== (an ? 'block' : 'none')) { hud.style.display = an ? 'block' : 'none'; document.body.classList.toggle('drohnenblick', an); } if (an) { teile.ring.style.setProperty('--v', A.blick.toFixed(2)); teile.text.textContent = 'Akku ' + Math.ceil(D.akku) + ' s · ' + Math.round(D.pos.distanceTo(p.pos)) + ' m entfernt'; teile.balken.style.width = klemm(D.akku / W.akku * 100, 0, 100).toFixed(0) + '%'; } }
    };
    /* ---- Kamera im Auge der Drohne ---- */
    let kg = 0; const kp = V(), kz = V();
    D.kamera = function (cam, dt) {
      const an = D.steuert(); kg = klemm(kg + (an ? dt / .40 : -dt / .30), 0, 1); if (kg <= 0) return; const kam = o.kam(), n = klemm(kam.neig, -1.35, 1.35); kp.copy(D.pos); kp.y -= .05; kz.set(kp.x - Math.sin(kam.gier) * Math.cos(n), kp.y - Math.sin(n), kp.z - Math.cos(kam.gier) * Math.cos(n));
      const g = kg * kg * (3 - 2 * kg); cam.position.lerp(kp, g); M.lookAt(kp, kz, HOCH); q1.setFromRotationMatrix(M); cam.quaternion.slerp(q1, g); cam.fov += (72 - cam.fov) * g; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    };
    /* ---- Haltung: Blick auf das Unterarmdisplay ---- */
    const HALT = { b: 0, h: [0, 0, .93, .02, 0, 0], s: [.10, 0, 0], k: [0, 0], kopf: [.42, .10], hl: [.27, .05, 1.20], hr: [.31, -.05, 1.24], fl: [.03, .11, .10, 0], fr: [-.03, -.11, .10, 0] };
    D.heldPose = (v) => { if (D.an) o.lege(v, HALT, p.pos, p.facing, Math.min(1, D.an.ein * 1.4)); };
    D.W = W; return D;
  };
})();
