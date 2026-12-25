/* ======================= SEHNE =======================
   Die Bogenschuetzin: Abstand, Tricks und leise Wege.

     Q   Pfeil: antippen schnell, halten spannt den Bogen (voll = durchschlaegt)
     E   Seilpfeil: zieht dich zum Ziel, leichte Gegner zu dir
     T   Pfeilhagel auf eine Stelle
     G   Rauchsprung: Tritt, Salto zurueck, Rauch - Gegner verlieren dich
     Ahnungslose Gegner trifft sie doppelt so hart.                        */
(function () {
  'use strict';
  const W = { schuss: { min: 17, max: 48, tempo: 74, weit: 78, cd: .26, spann: .72 }, kopf: 1.35, leise: 2.2, seil: { weit: 52, tempo: 34, cd: 1.1, gegner: 24 }, hagel: { zahl: 16, dmg: 17, weit: 5.6, cd: 17, dauer: 1.5 }, rauch: { cd: 6.5, weit: 5.2, dauer: 4.2, dmg: 18 }, meister: { dmg: 125, weit: 90 }, spreng: { zahl: 3, dmg: 34, weit: 4.6 }, schock: { weit: 5.5, dauer: 3.2, dmg: 12 }, horch: { weit: 58 } };

  window.CITY_SEHNE = function (T, o) {
    const p = o.player, G = o.enemies, A = window.CITY_KRAFT(T, o, { name: 'Sehne', hell: 0xb6ff5a, tief: 0x3f8f1e, teilchen: 240 }), V = A.V, klemm = A.klemm, zu = A.zu, g = A.g, S = o.SFX;
    const K = { flug: false, A, W, zieht: false, spann: 0, cd: 0, seil: null, seilCd: 0, hagel: null, hagelCd: 0, rauchCd: 0, spreng: 0, naechster: null, bogenT: 0, zaehler: { schuss: 0, treffer: 0, voll: 0, leise: 0, seil: 0, zug: 0, hagel: 0, rauch: 0, spezial: 0 } };
    const tmp = V(), tmp2 = V(), tmp3 = V(), hoch = V(0, 1, 0), an = () => o.ist() && !p.dead;

    /* ======================= Bogen ======================= */
    const dunkel = new T.MeshPhongMaterial({ color: 0x23282a, shininess: 60, specular: 0x59636a }), sand = new T.MeshPhongMaterial({ color: 0x9a8156, shininess: 24, specular: 0x33302a }), leucht = new T.MeshBasicMaterial({ color: 0xb6ff5a, toneMapped: false }), schaft = new T.MeshPhongMaterial({ color: 0x8b7550, shininess: 20, specular: 0x2a2620 });
    const SEHNE_WEIT = .16;
    function bogenBauen() {
      const b = new T.Group(), glied = (P, m, n) => { for (let i = 0; i < P.length - 1; i++) { const a = V(...P[i]), c = V(...P[i + 1]), d = V().copy(c).sub(a), l = d.length(), q = new T.Mesh(new T.CylinderGeometry(P[i + 1][3] || .011, P[i][3] || .011, l * 1.04, n || 6), m); q.position.copy(a).add(c).multiplyScalar(.5); q.quaternion.setFromUnitVectors(hoch, d.normalize()); q.scale.z = 1.7; b.add(q); } };
      /* Griff zeigt nach +z zum Ziel, die Sehne liegt bei -z */
      const griff = new T.Mesh(new T.BoxGeometry(.030, .20, .046), dunkel); b.add(griff); const w = new T.Mesh(new T.BoxGeometry(.034, .10, .034), sand); w.position.z = -.008; b.add(w);
      for (const s of [-1, 1]) { glied([[0, s * .10, .004, .015], [0, s * .24, .030, .014], [0, s * .40, .012, .012], [0, s * .55, -.060, .010], [0, s * .66, -.150, .008], [0, s * .715, -.140, .006]], dunkel); glied([[0, s * .13, .026, .004], [0, s * .25, .050, .004], [0, s * .40, .030, .003]], leucht, 4); const r = new T.Mesh(new T.CylinderGeometry(.030, .030, .012, 14), sand); r.rotation.z = Math.PI / 2; r.position.set(0, s * .690, -.150); b.add(r); }
      const f = new Float32Array(9), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(f, 3)); const l = new T.Line(sg, new T.LineBasicMaterial({ color: 0xd8ffa0, toneMapped: false })); l.frustumCulled = false; b.add(l);
      b.userData.sehne = (z) => { f[0] = 0; f[1] = .69; f[2] = -.165; f[3] = 0; f[4] = 0; f[5] = -SEHNE_WEIT - z; f[6] = 0; f[7] = -.69; f[8] = -.165; sg.attributes.position.needsUpdate = true; }; b.userData.sehne(0); return b;
    }
    function pfeilBauen(licht) { const q = new T.Group(), a = new T.Mesh(new T.CylinderGeometry(.0065, .0065, .72, 6), schaft), k = new T.Mesh(new T.ConeGeometry(.017, .075, 6), licht || leucht); a.position.y = -.36; k.position.y = .035; q.add(a, k); for (let i = 0; i < 3; i++) { const f = new T.Mesh(new T.BoxGeometry(.002, .10, .030), leucht); f.position.set(Math.sin(i * 2.094) * .016, -.66, Math.cos(i * 2.094) * .016); f.rotation.y = i * 2.094; q.add(f); } return q; }
    K.bogenBauen = bogenBauen; K.pfeilBauen = pfeilBauen;
    const bogen = bogenBauen(), aufgelegt = pfeilBauen(); g.add(bogen, aufgelegt);

    /* ======================= Pfeile ======================= */
    const SPUR = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { f: { value: new T.Color(0xb6ff5a) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 f;varying vec2 u;void main(){float r=1.-abs(u.x*2.-1.);gl_FragColor=vec4(mix(f,vec3(1.),r*r*.6)*pow(max(0.,r),1.5)*pow(max(0.,u.y),1.6)*.85,1.);}' });
    const pfeile = []; for (let i = 0; i < 30; i++) { const q = pfeilBauen(); q.visible = false; const s = new T.Group(); for (const w of [0, Math.PI / 2]) { const m = new T.Mesh(new T.PlaneGeometry(.10, 3.2), SPUR); m.position.y = -1.8; m.rotation.y = w; m.renderOrder = 6; s.add(m); } q.add(s); g.add(q); pfeile.push({ q, s, z: 'frei', t: 0, pos: V(), v: V() }); }
    let nr = 0; const frei = () => pfeile.find((x) => x.z === 'frei') || pfeile.filter((x) => x.z === 'steckt').sort((a, b) => b.t - a.t)[0] || pfeile[nr++ % pfeile.length];
    /* art: 'normal' | 'spreng' | 'rauch' | 'schock' | 'horch' | 'hagel' | 'meister' | 'seil'; von: eigener Helfer statt Spieler */
    function pfeil(a, ziel, w) { const P = frei(); Object.assign(P, { z: 'flug', t: 0, art: 'normal', dmg: 20, durch: 0, fall: 5, tempo: W.schuss.tempo, treffer: null, an: null, wer: null }, w); P.schon = new Set(); P.pos.copy(a); P.v.copy(ziel).sub(a); const l = P.v.length() || 1; P.v.multiplyScalar(P.tempo / l); if (P.fall) P.v.y += P.fall * l / P.tempo * .5; P.q.visible = true; P.s.visible = true; P.q.scale.setScalar(P.art === 'meister' ? 1.5 : 1); return P; }
    K.pfeil = pfeil;
    const ahnungslos = (e) => !e.boss && e.target !== 'player' && e.state !== 'chase';
    function trifft(P, e, ort) {
      P.schon.add(e); if (P.treffer) { P.treffer(e, ort); return; } let d = P.dmg; const still = ahnungslos(e), kopf = ort.y > e.pos.y + 1.5 * ((e.typ && e.typ.groesse) || 1); if (still) { d *= W.leise; K.zaehler.leise++; } if (kopf) d *= W.kopf;
      o.brichAb(e); A.schaden(e, d, 'kick'); const l = Math.hypot(P.v.x, P.v.z) || 1; if (P.dmg > 34 || e.dead) A.stosse(e, P.v.x / l, P.v.z / l, P.art === 'meister' ? 13 : 6, 3); else e.staggerT = Math.max(e.staggerT || 0, .45); A.kugel(ort, .55 + P.dmg * .012, .6); A.spritzer(ort, 6, 5, .035); klang.treffer(P.dmg); K.zaehler.treffer++; if (P.dmg > 34) { o.halt(.04); o.ruck(.07); }
      if (still && e.dead) o.popup('Lautlos ausgeschaltet');
    }
    function wirkung(P, ort) {
      const y = o.boden(ort.x, ort.z, ort.y + .6), am = V(ort.x, y, ort.z);
      if (P.art === 'spreng') { A.kugel(ort, 3.4, 1); A.welle(am, 6, .5); A.spritzer(ort, 22, 9, .06); A.flaeche(ort, W.spreng.weit, W.spreng.dmg, 11, 6); o.staub(am, 1.6); o.bruch(am, .7); o.ruck(.24); klang.knall(); if (o.wagenTreffer) o.wagenTreffer(ort, 2.4, 1); }
      else if (P.art === 'rauch') wolkeSetzen(am, W.rauch.weit, W.rauch.dauer + 1.5);
      else if (P.art === 'schock') { A.kugel(ort, 2.6, .9); A.welle(am, W.schock.weit * 1.4, .6, 0xd8ffb0); klang.schock(); for (const e of G.slice()) if (A.lebt(e) && e.pos.distanceTo(am) < W.schock.weit) { o.brichAb(e); A.schaden(e, W.schock.dmg, 'punch'); e.betaeubtT = Math.max(e.betaeubtT || 0, e.boss ? .9 : W.schock.dauer); e.staggerT = Math.max(e.staggerT || 0, e.boss ? .5 : 1); A.spritzer(A.mitte(e), 5, 4, .03); } }
      else if (P.art === 'horch') { let n = 0; for (const e of G) if (A.lebt(e) && e.pos.distanceTo(am) < W.horch.weit && o.markiere && o.markiere(e, 30)) n++; A.welle(am, 34, 1.1); A.welle(am, 18, .8); klang.horch(); o.popup(n ? n + ' Gegner gehört' : 'Hier ist es still'); }
    }
    function pfeilTakt(dt) {
      let l = false; for (const P of pfeile) {
        if (P.z === 'frei') continue; l = true; P.t += dt;
        if (P.z === 'steckt') { if (P.an) { if (P.an.dead && P.t > 1.4 || G.indexOf(P.an) < 0) { P.z = 'frei'; P.q.visible = false; continue; } P.pos.copy(P.an.pos).add(P.rel); P.q.position.copy(P.pos); } if (P.t > 7) { P.z = 'frei'; P.q.visible = false; } continue; }
        const a = tmp3.copy(P.pos); P.v.y -= P.fall * dt; const b = tmp2.copy(a).addScaledVector(P.v, dt); let halt = null;
        for (const e of G) { if (!A.lebt(e) || P.schon.has(e)) continue; const m = A.mitte(e), gr = (e.typ && e.typ.groesse) || 1, ab = tmp.copy(b).sub(a), u = klemm((m.x - a.x) * ab.x + (m.y - a.y) * ab.y + (m.z - a.z) * ab.z, 0, 1e9) / (ab.lengthSq() || 1), x = a.x + ab.x * Math.min(1, u), y = a.y + ab.y * Math.min(1, u), z = a.z + ab.z * Math.min(1, u); if (Math.hypot(x - m.x, z - m.z) < .52 * gr && Math.abs(y - m.y) < .95 * gr) { const ort = V(x, y, z); trifft(P, e, ort); if (P.art !== 'normal' && P.art !== 'meister' && P.art !== 'hagel') wirkung(P, ort); if (P.durch-- > 0) continue; halt = { e, ort }; break; } }
        if (halt) { if (P.art === 'normal' || P.art === 'hagel') { P.z = 'steckt'; P.t = 0; P.an = halt.e; P.rel = halt.ort.clone().sub(halt.e.pos); P.s.visible = false; } else { P.z = 'frei'; P.q.visible = false; } continue; }
        if (o.wagenTreffer && !P.wagen && (P.art === 'normal' || P.art === 'meister') && o.wagenTreffer(b, .5, P.dmg > 34 ? 1 : .34)) { P.wagen = true; A.spritzer(b, 8, 6); klang.steckt(); P.z = 'frei'; P.q.visible = false; continue; }
        const f = o.trifft(a, b), y = o.boden(b.x, b.z, a.y + .5);
        if (f < 1 || b.y < y + .02) { P.pos.copy(a).lerp(b, Math.min(1, f)); if (P.pos.y < y + .02) P.pos.y = y + .02; if (P.art === 'normal' || P.art === 'hagel' || P.art === 'meister' || P.art === 'horch') { P.z = 'steckt'; P.t = 0; P.s.visible = false; if (P.art !== 'hagel' || Math.random() < .4) klang.steckt(); A.spritzer(P.pos, 4, 3, .03); } else { P.z = 'frei'; P.q.visible = false; } if (P.art !== 'normal' && P.art !== 'meister' && P.art !== 'hagel') wirkung(P, P.pos.clone()); P.q.position.copy(P.pos); continue; }
        P.pos.copy(b); if (P.t * P.tempo > W.meister.weit + 20) { P.z = 'frei'; P.q.visible = false; continue; } P.q.position.copy(P.pos); P.q.quaternion.setFromUnitVectors(hoch, tmp.copy(P.v).normalize());
      } return l;
    }

    /* ======================= Rauch ======================= */
    const wolken = []; function wolkeSetzen(ort, weit, dauer) { wolken.push({ ort: ort.clone(), weit, t: 0, dauer, takt: 0 }); if (wolken.length > 4) wolken.shift(); K.zaehler.rauch++; klang.rauch(); for (let i = 0; i < 22; i++) { const w = Math.random() * 6.28, k = 2 + Math.random() * 5; A.funke(tmp.set(ort.x, ort.y + .4, ort.z), tmp2.set(Math.cos(w) * k, .6 + Math.random() * 1.6, Math.sin(w) * k), 1.5, 1.2 + Math.random(), [.46, .50, .44], true); } }
    K.rauchAn = (x, y, z) => wolken.some((w) => Math.hypot(x - w.ort.x, z - w.ort.z) < w.weit && Math.abs(y - w.ort.y) < 4);
    function wolkenTakt(dt) {
      for (let i = wolken.length - 1; i >= 0; i--) { const w = wolken[i]; w.t += dt; if (w.t > w.dauer) { wolken.splice(i, 1); continue; } if ((w.takt -= dt) <= 0 && w.t < w.dauer - .8) { w.takt = .05; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * w.weit * .85; A.funke(tmp.set(w.ort.x + Math.cos(a) * r, w.ort.y + .3 + Math.random() * 1.2, w.ort.z + Math.sin(a) * r), tmp2.set(zu() * .5, .35, zu() * .5), 2.0, 1.5 + Math.random() * .6, [.44, .48, .42], true); }
        for (const e of G) if (A.lebt(e) && Math.hypot(e.pos.x - w.ort.x, e.pos.z - w.ort.z) < w.weit && Math.abs(e.pos.y - w.ort.y) < 3) { e.betaeubtT = Math.max(e.betaeubtT || 0, e.boss ? .12 : .35); if (!e.boss && p.pos.distanceTo(e.pos) > 3.2) { e.state = 'patrol'; e.target = null; } } }
    }

    /* ======================= Schiessen ======================= */
    const naechsterArt = () => { if (K.spreng > 0) { K.spreng--; return 'spreng'; } return 'normal'; };
    function los(kraft) {
      const z = A.ziel(W.schuss.weit, .955), a = o.hand(V(), 'L'), voll = kraft > .97, u = klemm(kraft, 0, 1), art = naechsterArt(); K.cd = W.schuss.cd; K.zaehler.schuss++; if (voll) K.zaehler.voll++; K.bogenT = 2.2; K.los = .18; K.zielOrt = z.ort.clone(); if (!K.flug) p.facing = Math.atan2(z.ort.x - p.pos.x, z.ort.z - p.pos.z);
      const zahl = K.doppel && voll ? 2 : 1; for (let i = 0; i < zahl; i++) { const ort = z.ort.clone(); if (i) { const e2 = A.ziele(4, W.schuss.weit, .90).find((e) => e !== z.e); if (e2) ort.copy(A.mitte(e2)); else ort.x += .8; } pfeil(a, ort, { art, dmg: W.schuss.min + (W.schuss.max - W.schuss.min) * u * u, durch: voll ? 2 : 0, fall: 7 - 6 * u, tempo: W.schuss.tempo * (.72 + .28 * u) }); } klang.schuss(u); if (voll) { o.ruck(.06); A.kugel(a, .5, .6); }
    }
    function spannTakt(dt) {
      if (K.cd > 0) K.cd -= dt; const haelt = o.tasten.KeyQ || K.taste > 0; if (K.taste > 0 && !o.tasten.KeyQ) K.taste -= dt;
      if (K.zieht) { if (!an() || o.zu()) { K.zieht = false; K.spann = 0; return; } const war = K.spann; K.spann = Math.min(1, K.spann + dt / W.schuss.spann); if (war < 1 && K.spann >= 1) klang.voll(); K.bogenT = 2.2; const z = A.ziel(W.schuss.weit, .955); K.zielOrt = z.ort.clone(); if (!K.flug) { const d = Math.atan2(z.ort.x - p.pos.x, z.ort.z - p.pos.z) - p.facing; p.facing += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 14)); } if (!haelt) { K.zieht = false; los(K.spann); K.spann = 0; } }
    }

    /* ======================= Seilpfeil ======================= */
    const seilNetz = new T.Mesh(new T.CylinderGeometry(.013, .013, 1, 5), new T.MeshBasicMaterial({ color: 0xcfe6a8 })); seilNetz.visible = false; seilNetz.frustumCulled = false; g.add(seilNetz); const spitze = pfeilBauen(); spitze.visible = false; g.add(spitze);
    const zieleKaputt = () => { klang.leer(); return true; };
    function seil() {
      if (K.seil || K.seilCd > 0) return zieleKaputt(); if (o.gesperrt()) return true;
      const e = A.ziele(1, W.seil.gegner, .965)[0]; if (e && !e.boss && p.onGround && o.frei(p.pos.x, p.pos.y + 1.3, p.pos.z, e.pos.x, e.pos.y + 1.1, e.pos.z)) { K.seil = { t: 0, z: 'hin', e, ziel: A.mitte(e), pos: o.hand(V(), 'L') }; K.zaehler.zug++; }
      else { A.blickHolen(); const von = o.kamera.position.clone(), b = A.blick.clone(), nah = Math.max(0, tmp.copy(p.pos).sub(von).dot(b)); von.addScaledVector(b, nah + .6); const ende = von.clone().addScaledVector(b, W.seil.weit), f = o.trifft(von, ende); if (f >= 1) { o.popup('Zu weit für den Seilpfeil'); return zieleKaputt(); } const ziel = von.lerp(ende, f); if (ziel.y < o.boden(ziel.x, ziel.z, p.pos.y + 1) + .3 && ziel.distanceTo(p.pos) < 7) return zieleKaputt();
        /* Dachkante dicht darueber? Dann gleich hinauf */
        let dach = null; for (let h = .5; h <= 5.5 && dach === null; h += .5) { const y = o.boden(ziel.x + b.x * .7, ziel.z + b.z * .7, ziel.y + h); if (y > ziel.y - .4 && y < ziel.y + h) dach = y; } K.seil = { t: 0, z: 'hin', ziel, dach, n: V(-b.x, 0, -b.z).normalize(), pos: o.hand(V(), 'L') }; K.zaehler.seil++; }
      K.seilCd = W.seil.cd; K.bogenT = 1.5; K.los = .2; K.zielOrt = K.seil.ziel.clone(); p.facing = Math.atan2(K.seil.ziel.x - p.pos.x, K.seil.ziel.z - p.pos.z); klang.seil(); return true;
    }
    function flugAb() { K.flug = true; p.flug = true; p.state = 'air'; p.onGround = false; p.gleiten = false; p.attack = null; p.zip = null; p.luftDreh = null; p.luftSalto = 0; p.sturz = null; p.rollT = 0; p.jumps = 1; K.ein = 0; }
    function ende(land) { if (!K.flug) return; K.flug = false; p.flug = false; if (!land) p.state = 'air'; }
    K.ende = (l) => { K.seil = null; K.salto = null; K.zieht = false; K.spann = 0; ende(l); };
    function seilTakt(dt) {
      const L = K.seil; if (!L) { seilNetz.visible = spitze.visible = false; return; } L.t += dt; const h = o.hand(V(), 'L');
      if (L.e) { if (!A.lebt(L.e)) { K.seil = null; return; } L.ziel.copy(A.mitte(L.e)); }
      if (L.z === 'hin') { const d = tmp.copy(L.ziel).sub(L.pos), l = d.length(), s = 95 * dt; if (l <= s) { L.pos.copy(L.ziel); L.z = 'zieht'; L.t = 0; klang.steckt(); A.spritzer(L.pos, 6, 4, .03); if (L.e) { o.brichAb(L.e); L.e.betaeubtT = Math.max(L.e.betaeubtT || 0, 1.1); } else { flugAb(); p.vel.copy(tmp.copy(L.ziel).sub(p.pos).normalize()).multiplyScalar(12); } } else L.pos.addScaledVector(d, s / l); }
      else if (L.e) { const e = L.e, dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, l = Math.hypot(dx, dz) || 1; if (l < 2.1 || L.t > 1.3) { e.vel.set(0, 0, 0); e.staggerT = Math.max(e.staggerT || 0, 1.3); K.seil = null; klang.fang(); return; } const k = 21 * ((e.typ && e.typ.standfest) ? .55 : 1); e.vel.x = dx / l * k; e.vel.z = dz / l * k; if (L.t < .1) e.vel.y = 3.2; e.staggerT = Math.max(e.staggerT || 0, .4); L.pos.copy(A.mitte(e)); }
      else if (L.t > 3.2 || !K.flug) { K.seil = null; if (K.flug) ende(false); return; }
      const a = L.pos, d = tmp.copy(a).sub(h), l = d.length(); seilNetz.visible = spitze.visible = l > .1; seilNetz.scale.y = l; seilNetz.position.copy(h).addScaledVector(d, .5); d.multiplyScalar(1 / (l || 1)); seilNetz.quaternion.setFromUnitVectors(hoch, d); spitze.position.copy(a); spitze.quaternion.copy(seilNetz.quaternion);
    }
    K.schritt = function (dt) {
      if (!K.flug) return false; if (!an() || o.gesperrt()) { K.ende(false); return false; } K.ein = Math.min(1, K.ein + dt / .12);
      if (K.salto) { const s = K.salto; s.t += dt; p.vel.y -= 22 * dt; const r = A.bewege(dt, true); p.iFrames = Math.max(p.iFrames || 0, .12); if (s.t > .12 && r === 'boden' || s.t > 1.4) { K.salto = null; ende(r === 'boden'); if (r === 'boden') { p.state = 'ground'; p.onGround = true; p.vel.multiplyScalar(.25); p.vel.y = 0; o.landeBild(); } return false; } p.state = 'air'; p.anim = 'idle'; A.uhren(dt); return true; }
      const L = K.seil; if (!L || L.z !== 'zieht' || L.e) { if (!L) ende(false); return K.flug; }
      const ziel = tmp.copy(L.ziel).addScaledVector(L.n, .55), auf = L.dach !== null && L.dach !== undefined; ziel.y = auf ? L.dach + .9 : L.ziel.y - .9; const d = ziel.sub(p.pos), l = d.length(), t = W.seil.tempo * klemm(L.t / .25, .35, 1); d.multiplyScalar(1 / (l || 1)); p.vel.lerp(tmp2.copy(d).multiplyScalar(t), 1 - Math.exp(-dt * 12)); p.facing = Math.atan2(L.ziel.x - p.pos.x, L.ziel.z - p.pos.z); L.pos.copy(L.ziel);
      const vor = p.pos.distanceTo(L.ziel); A.bewege(dt, true); if (l < 1.3 || L.t > .4 && p.pos.distanceTo(L.ziel) > vor - .02 * dt * 60 * .2 && l < 3.5) { K.seil = null; ende(false); if (auf) { p.vel.set(-L.n.x * 6.5, 6.2, -L.n.z * 6.5); if (p.pos.y < L.dach) p.pos.y = L.dach + .05; } else p.vel.set(L.n.x * 2, 7.5, L.n.z * 2); p.jumps = 0; klang.fang(); return false; }
      p.state = 'air'; p.anim = 'idle'; p.wallInfo = null; A.uhren(dt); return true;
    };
    const P0 = {};
    K.pose = function (v) {
      if (!v || !v.marionette || !v.knochen) return;
      if (K.salto) { const u = klemm(K.salto.t / .62, 0, 1), e = Math.sin(u * Math.PI); Object.assign(P0, { h: [0, .05 * e, .95, -u * Math.PI * 2 * (u < 1 ? 1 : 0), 0, 0], s: [.35 * e, 0, 0], kopf: [.2 * e, 0], hl: [.36, .22, 1.05 + .2 * e], hr: [.34, -.22, 1.05 + .2 * e], fl: [.18 * e, .12, .10 + .42 * e, .8], fr: [.10 * e, -.12, .08 + .44 * e, .9] }); }
      else { const s = Math.sin(A.zeit * 3); Object.assign(P0, { h: [0, 0, .95, .30, 0, 0], s: [-.10, .10, 0], kopf: [-.15, 0], hl: [.34, .12, 1.95], hr: [-.18, -.30, 1.02], fl: [-.18, .11, .22 + .02 * s, .9], fr: [-.46, -.10, .42, 1.5] }); }
      A.haltung(v, P0, K.ein);
    };

    /* ======================= Pfeilhagel ======================= */
    function hagel() {
      if (K.hagel) return true; if (K.hagelCd > 0) { klang.leer(); o.popup('Pfeilhagel lädt noch ' + Math.ceil(K.hagelCd) + ' s'); return true; }
      if (o.innen && o.innen()) { o.popup('Dafür braucht es freien Himmel'); return true; } const z = A.ziel(48, .93), y = o.boden(z.ort.x, z.ort.z, z.ort.y + .6); K.hagel = { t: 0, n: 0, ort: V(z.ort.x, y, z.ort.z) }; K.hagelCd = W.hagel.cd; K.zaehler.hagel++; K.bogenT = 2; K.los = .3; K.zielOrt = V(p.pos.x + (z.ort.x - p.pos.x) * .3, p.pos.y + 14, p.pos.z + (z.ort.z - p.pos.z) * .3); p.facing = Math.atan2(z.ort.x - p.pos.x, z.ort.z - p.pos.z); const a = o.hand(V(), 'L'); for (let i = 0; i < 5; i++) pfeil(a, tmp.copy(K.zielOrt).add(tmp2.set(zu(), 0, zu())).clone(), { art: 'hagel', dmg: 0, tempo: 60, treffer: () => {} }); klang.schuss(1); klang.schuss(.6); return true;
    }
    function hagelTakt(dt) {
      const H = K.hagel; if (!H) return; H.t += dt; if (H.t < .55) { if (Math.random() < .3) A.welle(H.ort, W.hagel.weit * 1.9, .5); return; } const soll = Math.min(W.hagel.zahl, Math.floor((H.t - .55) / W.hagel.dauer * W.hagel.zahl) + 1);
      while (H.n < soll) { H.n++; const l = G.filter((e) => A.lebt(e) && Math.hypot(e.pos.x - H.ort.x, e.pos.z - H.ort.z) < W.hagel.weit), e = l.length && Math.random() < .62 ? l[Math.floor(Math.random() * l.length)] : null, w = Math.random() * 6.28, r = Math.sqrt(Math.random()) * W.hagel.weit, x = e ? e.pos.x : H.ort.x + Math.cos(w) * r, z = e ? e.pos.z : H.ort.z + Math.sin(w) * r; pfeil(V(x - 3 + zu(), H.ort.y + 24, z + 2 + zu()), V(x, H.ort.y + .8, z), { art: 'hagel', dmg: W.hagel.dmg, tempo: 58, fall: 0 }); if (H.n % 3 === 0) klang.sirr(); } if (H.t > W.hagel.dauer + .8) K.hagel = null;
    }

    /* ======================= Rauchsprung ======================= */
    function rauchSprung() {
      if (o.zu()) return true; if (K.rauchCd > 0 || K.flug) { klang.leer(); return true; } K.rauchCd = W.rauch.cd; const b = V(p.pos.x, p.pos.y, p.pos.z), n = A.flaeche(V(b.x, b.y + .8, b.z), 3.1, W.rauch.dmg, 8, 3.5); if (n) { klang.tritt(); o.ruck(.12); o.halt(.04); K.zaehler.treffer += n; }
      wolkeSetzen(b, W.rauch.weit, W.rauch.dauer); const d = o.eingabe(), x = d ? d.x : -Math.sin(p.facing), z = d ? d.z : -Math.cos(p.facing); if (d) p.facing = Math.atan2(-d.x, -d.z); p.iFrames = Math.max(p.iFrames || 0, .8); if (o.gesperrt()) { /* drinnen: ein weiter Satz zurueck statt des Saltos */ p.vel.set(x * 9, 5.5, z * 9); p.state = 'air'; p.onGround = false; return true; } flugAb(); K.salto = { t: 0 }; p.vel.set(x * 10.5, 7.2, z * 10.5); p.iFrames = Math.max(p.iFrames || 0, .8); return true;
    }

    /* ======================= Tasten 1, 2, 3 ======================= */
    function salbe() { o.heilen(); K.rauchCd = K.seilCd = 0; for (let i = 0; i < 22; i++) { const w = i * .8; A.funke(tmp.set(p.pos.x + Math.cos(w) * .6, p.pos.y + i * .08, p.pos.z + Math.sin(w) * .6), tmp2.set(-Math.sin(w), 1, Math.cos(w)), .05, .7, null, false, 0); } }
    const meisterZiel = () => A.ziele(1, W.meister.weit, .80)[0] || o.wagenZiel && o.wagenZiel(60, .7);
    function meister() { const z = A.ziele(1, W.meister.weit, .80)[0], wg = !z && o.wagenZiel && o.wagenZiel(60, .7), ort = z ? A.mitte(z) : wg.ort.clone(); K.meister = { t: 0, e: z, wagen: wg && wg.c, ort }; K.zielOrt = ort.clone(); p.facing = Math.atan2(ort.x - p.pos.x, ort.z - p.pos.z); p.iFrames = Math.max(p.iFrames || 0, .8); klang.voll(); K.zaehler.spezial++; }
    function meisterTakt(dt) { const M = K.meister; if (!M) return; M.t += dt; K.bogenT = 1.6; K.spann = Math.min(1, M.t / .5); if (M.e && A.lebt(M.e)) M.ort.copy(A.mitte(M.e)); else if (M.wagen && M.wagen.mesh) M.ort.copy(M.wagen.mesh.position).setY(M.wagen.mesh.position.y + .8); K.zielOrt.copy(M.ort); if (Math.random() < .6) { const h = o.hand(V(), 'L'); A.funke(h.add(tmp.set(zu() * .5, zu() * .5, zu() * .5)), tmp2.set(0, .4, 0), .05, .4, null, false, 0); } if (M.t >= .55) { K.meister = null; K.spann = 0; K.los = .28; const h = o.hand(V(), 'L'); pfeil(h, M.ort, { art: 'meister', dmg: W.meister.dmg, durch: 9, tempo: 130, fall: 0 }); klang.schuss(1); klang.knall(.5); A.kugel(h, 1.1, .8); o.ruck(.2); o.halt(.05); } }
    K.fokus = [{ name: 'Kräutersalbe', kurz: 'Salbe', kosten: 1, nein: () => o.voll(), tun: salbe }, { name: 'Meisterschuss', kosten: 1, nein: () => K.meister ? 'Läuft schon' : meisterZiel() ? null : 'Kein Ziel im Blick', tun: meister }, { name: 'Sprengköpfe', kosten: 2, nein: () => K.spreng > 0 ? 'Noch ' + K.spreng + ' im Köcher' : null, tun: () => { K.spreng = W.spreng.zahl; K.zaehler.spezial++; o.popup('Die nächsten ' + K.spreng + ' Pfeile explodieren'); klang.voll(); } }];
    K.worte = [[/Stoppe es mit drei Treffern – Rammen zählt/, 'Drei Treffer mit Pfeilen (Q)'], [/ein Netz \(Q\) hält ihn fest/, 'ein voll gespannter Pfeil (Q halten) stoppt ihn'], [/Netz oder Schlag/, 'Pfeil oder Schlag'], [/Netz \(Q\)/g, 'Pfeil (Q)'], [/^🕸️ /, '🏹 '], [/an die Wand netzen/, 'mit dem Seilpfeil (E) heranziehen'], [/Flieg durch alle Ringe/, 'Zieh dich mit dem Seilpfeil (E) durch alle Ringe']];

    /* ======================= Klang ======================= */
    const klang = { schuss(u) { S.noise(.05, .10 + .10 * u, 2600); S.tone(180 + 90 * u, .13, 'triangle', .13, .35); S.noise(.18, .06, 0, { tp: 5200, bei: .03 }); }, treffer(d) { S.noise(.05, .16, 1700); S.tone(120, .12, 'square', .06 + d * .001, .5); }, steckt() { S.tone(230, .11, 'triangle', .07, .6); S.noise(.04, .06, 2200); }, voll() { S.tone(620, .09, 'sine', .05, 1.4); }, leer() { S.tone(140, .09, 'square', .04, .8); }, seil() { S.noise(.35, .08, 0, { tp: 3800 }); S.tone(260, .3, 'triangle', .06, 1.9); }, fang() { S.noise(.07, .09, 1900); }, rauch() { S.noise(.9, .16, 0, { tp: 900 }); S.noise(.08, .12, 1400); }, knall(l) { l = l || 1; S.noise(.07, .28 * l, 1300); S.noise(.6, .26 * l, 0, { tp: 420, bei: .01 }); S.tone(60, .5, 'sine', .24 * l, .5); }, schock() { S.tone(900, .25, 'sawtooth', .06, .2); S.noise(.2, .12, 3000); }, horch() { S.tone(480, .5, 'sine', .09, 1.6); S.tone(720, .6, 'sine', .05, 1.5, { bei: .12 }); }, sirr() { S.noise(.12, .05, 4200); }, tritt() { S.noise(.07, .2, 900); S.tone(90, .15, 'square', .12, .5); } };

    /* ======================= Arme: Bogen halten und spannen =======================
       Zwei Glieder, ein Ziel: Schulter und Ellbogen so drehen, dass die Hand
       dort liegt, wo sie hingehoert. Laeuft nach der normalen Bewegung. */
    const qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), va = V(), vb = V(), vc = V(), vd = V(), ve = V();
    function dreh(b, von, nach, w) { qa.setFromUnitVectors(von.normalize(), nach.normalize()); b.getWorldQuaternion(qb); b.parent.getWorldQuaternion(qc); qa.multiply(qb); qc.invert().multiply(qa); b.quaternion.slerp(qc, w); b.updateMatrixWorld(true); }
    function arm(kn, s, ziel, pol, w) { const o1 = kn[s + 'arm'], u = kn[s + 'forearm'], h = kn[s + 'hand']; if (!o1 || !u || !h || w <= 0) return; o1.getWorldPosition(va); u.getWorldPosition(vb); h.getWorldPosition(vc); const l1 = va.distanceTo(vb), l2 = vb.distanceTo(vc); vd.copy(ziel).sub(va); const l = klemm(vd.length(), Math.abs(l1 - l2) + .01, l1 + l2 - .004); vd.normalize(); const c = (l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), sn = Math.sqrt(Math.max(0, 1 - c * c)); ve.copy(pol).addScaledVector(vd, -pol.dot(vd)).normalize(); const kx = V().copy(va).addScaledVector(vd, l1 * c).addScaledVector(ve, l1 * sn), end = V().copy(va).addScaledVector(vd, l); dreh(o1, V().copy(vb).sub(va), V().copy(kx).sub(va), w); u.getWorldPosition(vb); h.getWorldPosition(vc); dreh(u, V().copy(vc).sub(vb), V().copy(end).sub(vb), w); }
    let gw = 0; const richt = V(0, 0, 1), M = new T.Matrix4(), rx = V(), ry = V();
    function bogenTakt(dt, v) {
      const kn = v && v.knochen; if (!kn || !kn.lefthand || !kn.righthand || !kn.spine2 || !kn.head) { bogen.visible = aufgelegt.visible = false; return; }
      if (K.bogenT > 0) K.bogenT -= dt; if (K.los > 0) K.los -= dt; const zielt = (K.zieht || K.meister || K.los > 0) && !K.flug && !p.attack; gw = klemm(gw + (zielt ? dt / .11 : -dt / .22), 0, 1); const w = gw * gw * (3 - 2 * gw);
      const inHand = K.bogenT > 0 || zielt || K.seil || p.attack && K.bogenT > -1;
      if (K.zielOrt) { kn.spine2.getWorldPosition(tmp); richt.lerp(tmp2.copy(K.zielOrt).sub(tmp).normalize(), 1 - Math.exp(-dt * 26)).normalize(); }
      if (w > 0 && K.zielOrt) { const f = V().copy(richt), quer = V().crossVectors(hoch, f).normalize(); kn.leftarm.getWorldPosition(tmp); const zl = V().copy(tmp).addScaledVector(f, .60).addScaledVector(hoch, .02); arm(kn, 'left', zl, V(quer.x * .4, -1, quer.z * .4), w); kn.head.getWorldPosition(tmp); const sp = K.los > 0 ? 1.25 : .25 + .75 * K.spann, kinn = V().copy(tmp).addScaledVector(hoch, .015).addScaledVector(quer, -.085).addScaledVector(f, .20 - .20 * sp); arm(kn, 'right', kinn, V().copy(quer).multiplyScalar(-1).add(tmp2.set(0, .25, 0)).addScaledVector(f, -.4), w); }
      bogen.visible = true;
      if (inHand) { kn.lefthand.getWorldPosition(bogen.position); const f = w > .02 ? V().copy(richt) : null; if (!f) { kn.leftforearm.getWorldPosition(tmp); const u = V().copy(bogen.position).sub(tmp).normalize(); ry.crossVectors(V(Math.cos(p.facing), 0, -Math.sin(p.facing)), u).normalize(); rx.crossVectors(ry, u).normalize(); M.makeBasis(rx, ry, u); bogen.position.addScaledVector(u, .05); } else { rx.crossVectors(hoch, f).normalize(); ry.crossVectors(f, rx).addScaledVector(rx, -.22).normalize(); rx.crossVectors(ry, f).normalize(); M.makeBasis(rx, ry, f); bogen.position.addScaledVector(f, .06); } qa.setFromRotationMatrix(M); if (K.bogenAlt) bogen.quaternion.slerp(qa, 1 - Math.exp(-dt * 22)); else bogen.quaternion.copy(qa); K.bogenAlt = true; }
      else { K.bogenAlt = false; kn.spine2.getWorldPosition(tmp); kn.hips.getWorldPosition(tmp2); const auf = V().copy(tmp).sub(tmp2).normalize(), l = kn.leftarm.getWorldPosition(V()), r = kn.rightarm.getWorldPosition(V()); l.sub(r).normalize(); const h = V().crossVectors(l, auf).normalize(); bogen.position.copy(tmp).addScaledVector(h, -.245).addScaledVector(auf, -.05).addScaledVector(l, .07); ry.copy(auf).addScaledVector(l, .55).normalize(); rx.crossVectors(ry, h).normalize(); M.makeBasis(rx, ry, V().crossVectors(rx, ry)); bogen.quaternion.setFromRotationMatrix(M); }
      const zug = inHand && w > .3 && !(K.los > 0) ? K.spann * .52 * w : 0; bogen.userData.sehne(zug); aufgelegt.visible = inHand && (K.zieht || !!K.meister) && w > .4; if (aufgelegt.visible) { aufgelegt.position.set(0, .012, -SEHNE_WEIT - zug + .72).applyQuaternion(bogen.quaternion).add(bogen.position); aufgelegt.quaternion.setFromUnitVectors(hoch, tmp.set(0, 0, 1).applyQuaternion(bogen.quaternion)); }
    }

    /* ======================= Je Bild ======================= */
    A.wach = () => pfeile.some((P) => P.z !== 'frei') || wolken.length || K.helfer || !!K.hagel;
    K.takt = function (dt, v) {
      const da = o.ist(); for (const n of ['seilCd', 'hagelCd', 'rauchCd']) if (K[n] > 0) K[n] = Math.max(0, K[n] - dt); if (fernCd > 0) fernCd -= dt; if (!da) { if (K.flug) ende(false); K.zieht = false; K.seil = null; K.salto = null; K.hagel = K.helfer ? K.hagel : null; K.meister = null; }
      if (da) { spannTakt(dt); meisterTakt(dt); seilTakt(dt); } else seilNetz.visible = spitze.visible = false; const sicht = A.takt(dt, da); if (!sicht) return; K.zielt = da && (K.zieht || !!K.meister);
      pfeilTakt(dt); wolkenTakt(dt); hagelTakt(dt); if (da) bogenTakt(dt, v); else bogen.visible = aufgelegt.visible = false;
    };
    K.aktion = function (n) {
      if (!o.ist() || p.dead) return false;
      switch (n) {
        case 'sprung': return K.flug; case 'schwung': p.keinHaltCd = Math.max(p.keinHaltCd || 0, .3); if (o.schwungKnopf() && !o.gesperrt()) seil(); return true;
        case 'netz': if (o.zu()) return true; if (!K.zieht && K.cd <= 0 && !K.meister && !K.flug) { K.zieht = true; K.spann = 0; K.taste = .05; klang.fang(); } else if (K.flug) { los(.35); } return true;
        case 'zug': return seil(); case 'symbiont': return o.zu() ? true : hagel(); case 'griff': return rauchSprung(); case 'welle': return rauchSprung();
        case 'katapult': return true; case 'haken': return false; case 'ausweichen': return K.flug; case 'gleiten': case 'klettern': return true;
      } return false;
    };
    K.anzeige = () => [{ k: 'Q', n: K.spreng > 0 ? 'Spreng ' + K.spreng : K.zieht ? 'Spannt' : 'Pfeil', v: K.zieht ? K.spann : 1, an: K.zieht || K.spreng > 0 }, { k: 'E', n: 'Seilpfeil', v: 1 - K.seilCd / W.seil.cd, zu: K.seilCd > 0 }, { k: 'G', n: 'Rauch', v: 1 - K.rauchCd / W.rauch.cd, zu: K.rauchCd > 0 }, { k: 'T', n: 'Hagel', v: 1 - K.hagelCd / W.hagel.cd, zu: K.hagelCd > 0 }];
    K.knoepfe = { tSchwung: 'Seil', tNetz: 'Pfeil', tZip: 'Seil', tWurf: 'Rauch', tSymbiont: 'Hagel', tKatapult: '–', tGleiten: '–' };
    K.hilfe = [['Q', 'Pfeil schießen, halten: Bogen voll spannen'], ['E / rechte Maustaste', 'Seilpfeil: dorthin ziehen, oder Gegner heran'], ['G', 'Tritt, Salto zurück und Rauch'], ['T', 'Pfeilhagel'], ['Klick', 'auf Abstand schnelle Pfeile, nah Schläge mit dem Bogen'], ['R', 'auf Abstand drei Pfeile auf einmal, nah ein Tritt'], ['1', 'Kräutersalbe: heilen (ein Fokus-Feld)'], ['2', 'Meisterschuss: geht durch alle'], ['3', 'drei Sprengköpfe (zwei Felder)'], ['Tipp', 'Wer dich nicht bemerkt hat, nimmt doppelten Schaden']];

    /* ======================= Kampfstil =======================
       Nah schlaegt sie mit dem Bogen und sticht mit dem Pfeil, der letzte
       Schlag ist ein Schuss aus naechster Naehe. Auf Abstand schiesst jeder
       Klick einen schnellen Pfeil, der Tritt drei auf einmal. */
    let fernCd = 0, imStil = false; const NAH = [{ art: 'hook', ziel: .30, arm: 'L', reich: 1.45, bogen: true }, { art: 'punch', ziel: .27, arm: 'R', stich: true }, { art: 'hook2', ziel: .33, arm: 'L', reich: 1.45, bogen: true }, { art: 'kick', ziel: .40, arm: 'R' }, { art: 'punch3', ziel: .42, arm: 'R', reich: 1.5, schuss: true, finisher: true }];
    const vorn = (e) => { const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z; return { x, z, l: Math.hypot(x, z) || 1 }; };
    function schnell(e, dmg, von) { const a = von || o.hand(V(), 'L'), m = A.mitte(e); K.bogenT = 1.8; K.los = .16; K.zielOrt = m.clone(); pfeil(a, m, { art: naechsterArt(), dmg, fall: 1.5, tempo: 82 }); K.zaehler.schuss++; klang.schuss(.35); }
    K.stil = {
      folge: NAH, kick: (s) => ({ art: 'kick', ziel: .42, arm: 'R', weg: true, finisher: s >= 4 }),
      fern(type) {
        if (o.zu() || p.attack || p.state === 'climb' || K.flug || K.zieht || K.meister) return false;
        for (const e of G) if (A.lebt(e) && Math.abs(e.pos.y - p.pos.y) < 1.5) { const d = vorn(e); if (d.l < 2.7 && d.x * Math.sin(p.facing) + d.z * Math.cos(p.facing) > -.5) return false; }
        const L = A.ziele(type === 'kick' ? 3 : 1, 38, .80).filter((q) => o.frei(p.pos.x, p.pos.y + 1.3, p.pos.z, q.pos.x, q.pos.y + 1.1, q.pos.z)); if (!L.length) return false;
        if (fernCd > 0) return true; const d = vorn(L[0]); p.facing = Math.atan2(d.x, d.z);
        if (type === 'kick') { fernCd = .75; for (let i = 0; i < 3; i++) schnell(L[i % L.length], 12); K.zaehler.dreifach = (K.zaehler.dreifach || 0) + 1; o.ruck(.05); }
        else { fernCd = .27; schnell(L[0], 13); K.zaehler.schnell = (K.zaehler.schnell || 0) + 1; }
        return true;
      }
    };
    K.trifft = function (e, art) {
      const a = p.attack; if (!o.ist() || A.eigen || imStil || !a || !a.stil || art !== 'punch' && art !== 'kick') return; const s = a.stil, m = A.mitte(e), d = vorn(e); imStil = true; K.bogenT = 1.6;
      try {
        if (s.bogen) { A.spritzer(m, 6, 6, .035); A.kugel(m, .7, .5); S.noise(.06, .14, 1200); e.staggerT = Math.max(e.staggerT || 0, .5); }
        else if (s.stich) { A.spritzer(m, 5, 4, .03); klang.steckt(); A.schaden(e, 5, 'punch'); }
        else if (s.schuss) { schnell(e, 24, V(p.pos.x + Math.sin(p.facing) * .4, p.pos.y + 1.35, p.pos.z + Math.cos(p.facing) * .4)); A.kugel(m, 1.4, .8); A.stosse(e, d.x / d.l, d.z / d.l, 11, 4.5); o.halt(.06); o.ruck(.16); K.zaehler.nahschuss = (K.zaehler.nahschuss || 0) + 1; }
        else if (s.weg) { A.stosse(e, d.x / d.l, d.z / d.l, 8.5, 3); A.spritzer(m, 6, 6, .035); if (s.finisher) schnell(e, 16); }
      } finally { imStil = false; }
    };

    /* ======================= Ausbau (koennen.js) ======================= */
    const W0 = JSON.parse(JSON.stringify(W));
    K.staerken = function (hat) {
      const s = 1 + .18 * hat('zug'); W.schuss.min = W0.schuss.min * s; W.schuss.max = W0.schuss.max * s; W.schuss.spann = W0.schuss.spann * (hat('ruhe') ? .66 : 1); K.doppel = !!hat('doppel'); W.meister.dmg = W0.meister.dmg * (hat('meister') ? 1.4 : 1);
      W.spreng.weit = W0.spreng.weit * (hat('ladung') ? 1.3 : 1); W.spreng.zahl = W0.spreng.zahl + (hat('ladung') ? 2 : 0); W.hagel.zahl = W0.hagel.zahl + 6 * hat('hagel'); W.hagel.cd = W0.hagel.cd - 2 * hat('hagel');
      W.leise = W0.leise + (hat('schatten') ? 1 : 0); W.rauch.dauer = W0.rauch.dauer + 1.4 * hat('nebel'); W.rauch.cd = W0.rauch.cd - 1 * hat('nebel'); W.seil.weit = W0.seil.weit * (hat('seil') ? 1.35 : 1); W.seil.tempo = W0.seil.tempo * (hat('seil') ? 1.2 : 1);
    };
    K.modul = function (id) {
      const spezial = (art, u) => { const z = A.ziel(64, .94), a = o.hand(V(), 'L'); K.bogenT = 2; K.los = .25; K.zielOrt = z.ort.clone(); p.facing = Math.atan2(z.ort.x - p.pos.x, z.ort.z - p.pos.z); pfeil(a, z.ort, { art, dmg: u || 8, fall: 6, tempo: 60 }); klang.schuss(.8); K.zaehler.spezial++; return true; };
      if (id === 'horch') { const z = A.ziel(40, .97), a = o.hand(V(), 'L'); K.bogenT = 2; K.los = .25; K.zielOrt = z.ort.clone(); pfeil(a, z.ort, { art: 'horch', dmg: 6 }); klang.schuss(.6); K.zaehler.spezial++; return true; } if (id === 'schock') return spezial('schock'); if (id === 'nebelpfeil') return spezial('rauch', 4); return false;
    };

    /* ======================= Als Helferin im Bosskampf (helfer.js) ======================= */
    K.helferin = {
      auftritt(ort) { wolkeSetzen(ort, 3.4, 1.6); A.welle(ort, 7, .8); A.kugel(V(ort.x, ort.y + 1, ort.z), 1.6, .7); for (let i = 0; i < 6; i++) { const w = i * 1.05; pfeil(V(ort.x + Math.cos(w) * 2, ort.y + 18, ort.z + Math.sin(w) * 2), V(ort.x + Math.cos(w) * 3.2, ort.y, ort.z + Math.sin(w) * 3.2), { art: 'hagel', dmg: 0, tempo: 60, fall: 0, treffer: () => {} }); } klang.schuss(1); },
      abgang(ort) { wolkeSetzen(ort, 3, 1.8); }, sprung(von, nach) { wolkeSetzen(V(von.x, von.y - 1, von.z), 1.8, .8); klang.seil(); },
      schuss(hand, e, dann, stark) { pfeil(hand, A.mitte(e), { art: stark ? 'meister' : 'normal', tempo: stark ? 120 : 66, fall: 0, treffer: (q, ort) => { A.kugel(ort, stark ? 2 : 1, .7); A.spritzer(ort, 9, 6); klang.treffer(30); if (q === e) dann(ort); } }); klang.schuss(stark ? 1 : .6); },
      finale(m, b) { for (let i = 0; i < 14; i++) { const w = Math.random() * 6.28, r = Math.random() * 2.2; pfeil(V(m.x + zu() * 5, m.y + 26 + Math.random() * 6, m.z + zu() * 5), V(m.x + Math.cos(w) * r, b.y, m.z + Math.sin(w) * r), { art: 'hagel', dmg: 0, tempo: 70, fall: 0, treffer: () => {} }); } A.kugel(m, 4, .9); A.welle(b, 9, .8); klang.knall(); }
    };
    return K;
  };
})();
