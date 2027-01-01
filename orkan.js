/* ======================= ORKAN =======================
   Der Sturmheld: Blitzspeer, Wind und Gewitter.

     Q   Speer werfen, noch einmal: zurueckrufen. Trifft er, bleibt er im Gegner stecken
     E   Blitzsprung nach vorn. Ist der Speer unterwegs oder steckt er, springt
         Orkan als Blitz zu ihm: in der Luft, an der Wand oder in den Gegner
     T   Gewitter: Blitze suchen sich die Gegner in der Umgebung
     G   Donnerschlag, in der Luft von oben
     Leertaste in der Luft: Windstoss (dreimal), halten: auf dem Wind reiten
     Jeder dritte Schlag springt als Kettenblitz weiter.                    */
(function () {
  'use strict';
  const W = { speer: { dmg: 40, tempo: 66, weit: 62, zurueck: 74, dmgZurueck: 24, steckt: 9, entladen: { takt: .75, weit: 4.8, dmg: 11 } }, sprung: { weit: 15, cd: 1.8, dmg: 20 }, sturm: { dauer: 9, cd: 24, takt: .36, dmg: 21, weit: 20 }, donner: { dmg: 24, weit: 6.2, cd: 3.4 }, sturz: { dmg: 44, weit: 7.5 }, kette: { dmg: 12, weit: 6.5, sprung: 3 }, wind: { zahl: 3, hoch: 12.5, vor: 11 }, ritt: { tempo: 25, turbo: 33 }, teleport: { dmg: 46 }, himmel: { dmg: 88, rand: 36, weit: 6.5, vor: .75 }, hose: { dauer: 5.2, weit: 11, dmg: 6, ende: 34 } };

  window.CITY_ORKAN = function (T, o) {
    const p = o.player, G = o.enemies, A = window.CITY_KRAFT(T, o, { name: 'Orkan', hell: 0xc9b5ff, tief: 0x5a35ff, teilchen: 260 }), V = A.V, klemm = A.klemm, zu = A.zu, g = A.g, S = o.SFX;
    const K = { flug: false, A, speer: { wo: 'hand', t: 0 }, sprungCd: 0, sturm: 0, sturmCd: 0, donnerCd: 0, boeen: 0, schlag: 0, ein: 0, roll: 0, sturz: false, luftT: 0, zaehler: { wurf: 0, treffer: 0, ruf: 0, sprung: 0, sturm: 0, blitze: 0, donner: 0, kette: 0, ritt: 0, boe: 0, sturz: 0 } };
    const tmp = V(), tmp2 = V(), tmp3 = V(), hoch = V(0, 1, 0), an = () => o.ist() && !p.dead;

    /* ======================= Blitze ======================= */
    const SEG = 26, blitze = [], blitzMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { a: { value: 1 } }, vertexShader: 'attribute float q;varying float w;void main(){w=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float a;varying float w;void main(){float r=max(0.,1.-abs(w));vec3 c=mix(vec3(.38,.24,1.),vec3(1.,.97,1.),smoothstep(.45,.85,r));gl_FragColor=vec4(c*pow(max(0.,r),1.7)*a*1.45,1.);}' });
    for (let i = 0; i < 22; i++) { const b = new T.BufferGeometry(), po = new Float32Array((SEG + 1) * 6), q = new Float32Array((SEG + 1) * 2), ix = []; for (let k = 0; k <= SEG; k++) { q[k * 2] = -1; q[k * 2 + 1] = 1; if (k < SEG) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); }
      b.setAttribute('position', new T.BufferAttribute(po, 3).setUsage(T.DynamicDrawUsage)); b.setAttribute('q', new T.BufferAttribute(q, 1)); b.setIndex(ix); const m = new T.Mesh(b, blitzMat()); m.frustumCulled = false; m.visible = false; m.renderOrder = 7; g.add(m); blitze.push({ m, po, t: 9, d: .2, a: V(), b: V(), r: .1, z: .5 }); }
    function form(B) {
      /* grobe Zickzacklinie, darauf feine Zacken */
      const L = B.a.distanceTo(B.b), grob = []; for (let i = 0; i <= 7; i++) grob.push(V(zu(), zu(), zu())); const punkt = (k) => { const u = k / SEG, w = Math.sin(u * Math.PI) ** .6, x = u * 7, i = Math.min(6, Math.floor(x)); return tmp.copy(B.a).lerp(B.b, u).addScaledVector(tmp2.copy(grob[i]).lerp(grob[i + 1], x - i), L * B.z * .055 * w).add(tmp2.set(zu(), zu(), zu()).multiplyScalar(L * B.z * .014 * w)); }; const vor = V(), nach = V(), seit = V(), sicht = V(); const P = []; for (let k = 0; k <= SEG; k++) P.push(punkt(k).clone());
      for (let k = 0; k <= SEG; k++) { vor.copy(P[Math.max(0, k - 1)]); nach.copy(P[Math.min(SEG, k + 1)]); sicht.copy(o.kamera.position).sub(P[k]).normalize(); seit.copy(nach).sub(vor).cross(sicht).normalize().multiplyScalar(B.r * (k === SEG ? .35 : 1)); B.po[k * 6] = P[k].x - seit.x; B.po[k * 6 + 1] = P[k].y - seit.y; B.po[k * 6 + 2] = P[k].z - seit.z; B.po[k * 6 + 3] = P[k].x + seit.x; B.po[k * 6 + 4] = P[k].y + seit.y; B.po[k * 6 + 5] = P[k].z + seit.z; }
      B.m.geometry.attributes.position.needsUpdate = true; return P;
    }
    function blitz(a, b, r, d, aeste, z) { const B = blitze.find((q) => q.t >= 1) || blitze[0]; B.t = 0; B.d = d || .2; B.a.copy(a); B.b.copy(b); B.r = r || .09; B.z = z || 1; B.n = 0; const P = form(B); B.m.visible = true; for (let i = 0; i < (aeste || 0); i++) { const q = P[5 + Math.floor(Math.random() * (SEG - 9))], l = a.distanceTo(b) * .22; blitz(q, V(q.x + zu() * l, q.y - Math.random() * l, q.z + zu() * l), (r || .09) * .45, d, 0, 1.4); } }
    /* Autotuer: ein Blitz sprengt die Scharniere (auto.js). */
    K.tuerArt = 'blitz'; let tuerT = 0; K.tuer = function (ort, t, dt) { if (t < .36 || (tuerT -= dt) > 0) return; tuerT = .07; const h = V(); o.hand(h, 'R'); blitz(h, ort.clone(), .16, .16, 3, .8); if (t < .44) S.noise(.16, .14, 2600); };
    K.blitz = blitz;
    function vomHimmel(ort, dmg, wen) {
      const oben = V(ort.x + zu() * 9, ort.y + 46 + Math.random() * 12, ort.z + zu() * 9); blitz(oben, ort, .30, .26, 3, .8); blitz(oben, ort, .14, .18, 0, 1.1); A.kugel(ort, 1.9, .8); A.welle(V(ort.x, o.boden(ort.x, ort.z, ort.y + .5), ort.z), 2.6, .4); A.spritzer(ort, 9, 7); K.zaehler.blitze++; klang.donner(ort.distanceTo(o.kamera.position));
      if (wen && A.lebt(wen)) { o.brichAb(wen); A.schaden(wen, dmg, 'kick'); if (!wen.boss) A.stosse(wen, zu() * .5, zu() * .5, 6, 5.5); K.zaehler.treffer++; for (const e of G.slice()) if (e !== wen && A.lebt(e) && e.pos.distanceTo(wen.pos) < 2.4) A.schaden(e, dmg * .4, 'punch'); }
    }
    K.vomHimmel = vomHimmel;

    /* ======================= Der Speer ======================= */
    const kupfer = new T.MeshStandardMaterial({ color: 0xb9713a, roughness: .38, metalness: .1 }), dunkel = new T.MeshStandardMaterial({ color: 0x1b1830, roughness: .6, metalness: .1 }), licht = new T.MeshBasicMaterial({ color: 0xd9ccff, toneMapped: false });
    function speerBauen() {
      const s = new T.Group(), z = (m, r1, r2, l, y, n) => { const q = new T.Mesh(new T.CylinderGeometry(r1, r2, l, n || 10), m); q.position.y = y; q.castShadow = true; s.add(q); return q; }; z(dunkel, .017, .017, 1.45, -.10); z(kupfer, .024, .010, .16, -.88); for (let i = 0; i < 5; i++) z(kupfer, .027, .027, .022, .36 + i * .045, 14); for (let i = 0; i < 3; i++) z(kupfer, .024, .024, .03, -.35 + i * .16, 12);
      z(kupfer, .034, .026, .07, .62, 12); for (const x of [-1, 1]) { const q = new T.Mesh(new T.BoxGeometry(.020, .40, .030), kupfer); q.position.set(x * .040, .83, 0); q.rotation.z = x * -.035; q.castShadow = true; s.add(q); const e = new T.Mesh(new T.ConeGeometry(.018, .14, 6), kupfer); e.position.set(x * .032, 1.09, 0); s.add(e); } const k = new T.Mesh(new T.OctahedronGeometry(.030), licht); k.position.y = .80; k.scale.y = 3.2; s.add(k); const r = new T.Mesh(new T.CylinderGeometry(.0205, .0205, .10, 10), licht); r.position.y = .20; s.add(r);
      s.name='Orkan_Speer';
      for(const teil of s.children){teil.frustumCulled=false;teil.userData.immer=true;}
      return s;
    }
    const speer = speerBauen(); g.add(speer); K.speerBauen = speerBauen; const SP = K.speer; SP.pos = V(); SP.v = V(); SP.q = new T.Quaternion(); SP.getroffen = new Set();
    const handOrt = (h) => o.hand(V(), h || 'R');
    function werfen() {
      if (SP.wo === 'hand') { const z = A.ziel(W.speer.weit, .955), a = handOrt('R'); A.zeige(z.ort, 'R', .28); if (!p.flug) p.facing = Math.atan2(z.ort.x - p.pos.x, z.ort.z - p.pos.z); SP.wo = 'flug'; SP.t = 0; SP.wagen = false; SP.pos.copy(a); SP.v.copy(z.ort).sub(a).normalize().multiplyScalar(W.speer.tempo); SP.getroffen.clear(); SP.an = null; SP.zahl = 0; K.zaehler.wurf++; klang.wurf(); if (o.wurfBild) o.wurfBild(); }
      else if (SP.wo !== 'zurueck') { SP.wo = 'zurueck'; SP.t = 0; SP.getroffen.clear(); SP.an = null; K.zaehler.ruf++; klang.ruf(); A.zeige(SP.pos, 'R', .3); }
      return true;
    }
    function speerTrifft(e, dmg) { SP.getroffen.add(e); o.brichAb(e); A.schaden(e, dmg, 'kick'); const l = Math.hypot(SP.v.x, SP.v.z) || 1; A.stosse(e, SP.v.x / l, SP.v.z / l, 9, 4.2); const m = A.mitte(e); A.kugel(m, 1.2, .7); A.spritzer(m, 10, 7); klang.treffer(); o.halt(.045); o.ruck(.10); K.zaehler.treffer++; kette(e, 2, new Set([e])); }
    const vonHand = new T.Quaternion(), achse = V(); K.funkenAm = (ort) => blitz(ort, tmp.set(ort.x + zu() * .3, ort.y + zu() * .3, ort.z + zu() * .3).clone(), .012, .12, 0, 1.5);
    function speerTakt(dt, v) {
      SP.t += dt;
      if (SP.wo === 'flug') {
        const a = tmp3.copy(SP.pos), b = V().copy(SP.pos).addScaledVector(SP.v, dt); for (const e of G.slice()) { if (!A.lebt(e) || SP.getroffen.has(e)) continue; const m = A.mitte(e), ab = V().copy(b).sub(a), u = klemm(V().copy(m).sub(a).dot(ab) / (ab.lengthSq() || 1), 0, 1); if (m.distanceTo(ab.multiplyScalar(u).add(a)) < .95) { speerTrifft(e, W.speer.dmg * (SP.zahl ? .7 : 1)); SP.zahl++; if (!e.dead) { /* bleibt stecken und laehmt ihn */ SP.wo = 'steckt'; SP.t = 0; SP.an = e; SP.rel = V().copy(m).sub(e.pos).addScaledVector(tmp.copy(SP.v).normalize(), -.30); SP.pos.copy(m); SP.takt = .4; e.staggerT = Math.max(e.staggerT || 0, e.boss ? 1.1 : 2.6); if (!e.boss) e.betaeubtT = Math.max(e.betaeubtT || 0, 2.4); klang.steckt(); return; } if (SP.zahl >= 3) { SP.wo = 'zurueck'; SP.t = 0; return; } } }
        if (o.wagenTreffer && !SP.wagen && o.wagenTreffer(b, .7, 1,'speer')) { SP.wagen = true; A.kugel(b, 1.6, .8); A.spritzer(b, 16, 8); klang.treffer(); o.ruck(.18); SP.wo = 'zurueck'; SP.t = 0; return; }
        const f = o.trifft(a, b), y = o.boden(b.x, b.z, a.y + .5); if (f < 1 || b.y < y + .1) { SP.pos.copy(a).lerp(b, Math.min(1, f)); if (f < 1 && o.hausSchlag) o.hausSchlag(SP.pos, 'speer', 1); if (SP.pos.y < y + .1) SP.pos.y = y + .1; SP.pos.addScaledVector(tmp.copy(SP.v).normalize(), -.35); SP.wo = 'steckt'; SP.t = 0; SP.takt = .3; A.kugel(SP.pos, 1, .6); A.spritzer(SP.pos, 12, 6); A.welle(SP.pos, 2.4, .4); klang.steckt(); } else { SP.pos.copy(b); if (SP.t * W.speer.tempo > W.speer.weit + 8) { SP.wo = 'zurueck'; SP.t = 0; SP.getroffen.clear(); } } A.funke(SP.pos, tmp.set(zu(), zu(), zu()), .05, .3, null, false, 0);
      } else if (SP.wo === 'steckt') {
        if (SP.an) { if (SP.an.dead || G.indexOf(SP.an) < 0) SP.an = null; else SP.pos.copy(SP.an.pos).add(SP.rel); }
        if ((SP.takt -= dt) <= 0) { SP.takt = W.speer.entladen.takt; const e = A.nah(SP.pos, W.speer.entladen.weit); if (e) { blitz(SP.pos, A.mitte(e), .06, .18, 1); A.schaden(e, W.speer.entladen.dmg, 'punch'); e.staggerT = Math.max(e.staggerT || 0, .4); klang.knistern(); } else blitz(SP.pos, tmp.set(SP.pos.x + zu(), SP.pos.y + .6 + Math.random(), SP.pos.z + zu()).clone(), .025, .14, 0, 1.6); }
        if (SP.t > W.speer.steckt || SP.pos.distanceTo(p.pos) > 130) werfen();
      } else if (SP.wo === 'zurueck') {
        const h = handOrt('R'), d = tmp.copy(h).sub(SP.pos), l = d.length(), s = Math.min(l, (W.speer.zurueck + SP.t * 60) * dt); SP.v.copy(d).multiplyScalar(1 / (l || 1)).multiplyScalar(W.speer.zurueck); for (const e of G.slice()) if (A.lebt(e) && !SP.getroffen.has(e) && A.mitte(e).distanceTo(SP.pos) < 1.2) speerTrifft(e, W.speer.dmgZurueck); SP.pos.addScaledVector(SP.v, s / W.speer.zurueck); A.funke(SP.pos, tmp2.set(zu(), zu(), zu()), .05, .3, null, false, 0); if (l < 1.1 || SP.t > 3) { SP.wo = 'hand'; SP.t = 0; A.kugel(h, .6, .6); klang.fang(); }
      }
      if (K.dachSpeer) { if (SP.wo === 'hand' && (K.dachSpeer.t -= dt) > 0) { speer.visible = true; speer.position.copy(K.dachSpeer.pos); speer.quaternion.copy(K.dachSpeer.q); return; } K.dachSpeer = null; }
      if (SP.wo === 'hand' && fechten(dt, v)) return;
      if (SP.wo === 'hand') { /* auf dem Ruecken */
        const kn = v && v.knochen; if (!kn || !kn.spine2 || !kn.hips || !kn.leftarm) { speer.visible = false; return; } kn.spine2.getWorldPosition(tmp); kn.hips.getWorldPosition(tmp2); achse.copy(tmp).sub(tmp2).normalize(); const l = kn.leftarm.getWorldPosition(V()), r = kn.rightarm.getWorldPosition(V()); l.sub(r).normalize(); const h = V().crossVectors(l, achse).normalize(); /* vorn */
        speer.position.copy(tmp).addScaledVector(h, -.215).addScaledVector(achse, .02); speer.quaternion.setFromUnitVectors(hoch, V().copy(achse).addScaledVector(l, -.62).normalize()); speer.visible = true;
      } else { speer.visible = true; speer.position.copy(SP.pos); if (SP.wo !== 'steckt' || !SP.q.gesetzt) SP.q.setFromUnitVectors(hoch, tmp.copy(SP.v).normalize()); speer.quaternion.copy(SP.q); }
    }

    /* ---- Kettenblitz ---- */
    function kette(von, sprung, schon) { let a = von; for (let i = 0; i < sprung; i++) { const e = A.nah(a.pos, W.kette.weit, schon); if (!e) break; schon.add(e); blitz(A.mitte(a), A.mitte(e), .07, .22, 1); A.schaden(e, W.kette.dmg, 'punch'); e.staggerT = Math.max(e.staggerT || 0, .5); A.spritzer(A.mitte(e), 4, 4, .035); K.zaehler.kette++; a = e; } if (a !== von) klang.knistern(); }
    K.trifft = function (e, art, a) {
      // Nur ein bestätigter eigener Treffer darf eine Blitzkette starten.
      // Auch Autos, Begleiter und geblockte Schläge melden 'punch' oder 'kick'.
      if (!a || a!==p.attack || !o.ist() || A.eigen || p.flug || (art!=='punch' && art!=='kick')) return;
      if (a.stil && !imStil) stilTrifft(e, a);
      A.spritzer(A.mitte(e), 3, 4, .035);
      const stark=K.ladung>0;
      if (++K.schlag % 3 && !stark) return;
      K.ladung=0;
      if (stark) blitz(V(e.pos.x,e.pos.y+6,e.pos.z),A.mitte(e),.11,.26,2);
      kette(e, W.kette.sprung+(stark?2:0), new Set([e]));
    };

    /* ---- Blitzsprung ---- */
    function sprung() {
      const imFlug = SP.wo === 'flug' && SP.t > .06; if (K.sprungCd > 0 && SP.wo !== 'steckt' && !imFlug) { klang.leer(); return true; } const a = V(p.pos.x, p.pos.y + 1, p.pos.z); let ziel = null, zumSpeer = false; const opfer = SP.wo === 'steckt' && SP.an && !SP.an.dead ? SP.an : null;
      if (imFlug) { zumSpeer = true; ziel = SP.pos.clone().addScaledVector(tmp.copy(SP.v).normalize(), -.6); ziel.y -= 1; }
      else if (SP.wo === 'steckt') { zumSpeer = true; ziel = SP.pos.clone(); if (SP.an) { const d = V(p.pos.x - ziel.x, 0, p.pos.z - ziel.z).normalize(); ziel.addScaledVector(d, 1.3); ziel.y = SP.an.pos.y; } else { ziel.addScaledVector(tmp.copy(SP.v).setY(0).normalize(), -.7); ziel.y -= .9; } }
      else { const wg = o.wagenZiel && o.wagenZiel(W.sprung.weit + 12, .86), e = wg ? { pos: V(wg.ort.x, wg.ort.y - .5, wg.ort.z) } : A.ziele(1, W.sprung.weit + 8, .90)[0], bl = A.blickHolen(); const d = e ? V(e.pos.x - p.pos.x, e.pos.y - p.pos.y, e.pos.z - p.pos.z) : V(bl.x, p.onGround ? 0 : klemm(bl.y + .18, -.7, .7), bl.z).normalize().multiplyScalar(W.sprung.weit); if (e) d.multiplyScalar(Math.max(0, 1 - 1.3 / (d.length() || 1))); const f = o.trifft(a, V().copy(a).add(d)); ziel = V().copy(p.pos).addScaledVector(d, Math.max(0, Math.min(1, f) - .7 / (d.length() || 1))); }
      const y = o.boden(ziel.x, ziel.z, ziel.y + 1.2); if (ziel.y < y) ziel.y = y; K.sprungCd = zumSpeer ? .45 : W.sprung.cd; K.zaehler.sprung++; const hin = V(ziel.x - p.pos.x, 0, ziel.z - p.pos.z); if (hin.length() > .3) p.facing = Math.atan2(hin.x, hin.z);
      /* wer auf dem Weg steht, bekommt einen Schlag */
      const b = V(ziel.x, ziel.y + 1, ziel.z); for (const e of G.slice()) { if (!A.lebt(e)) continue; const m = A.mitte(e), ab = V().copy(b).sub(a), u = klemm(V().copy(m).sub(a).dot(ab) / (ab.lengthSq() || 1), 0, 1); if (m.distanceTo(ab.multiplyScalar(u).add(a)) < 1.6) { o.brichAb(e); A.schaden(e, W.sprung.dmg, 'kick'); A.stosse(e, zu(), zu(), 5, 4); K.zaehler.treffer++; } }
      blitz(a, b, .20, .30, 3, .9); blitz(a, b, .10, .22, 0, 1.3); A.kugel(a, 1.2, .6); A.kugel(b, 1.6, .7); A.spritzer(b, 14, 7); p.pos.copy(ziel); p.vel.multiplyScalar(.2); if (ziel.y > y + .3) { p.state = 'air'; p.onGround = false; p.vel.y = 4.5; } else { p.pos.y = y; p.state = 'ground'; p.onGround = true; A.welle(p.pos, 3, .4); } p.attack = null; p.iFrames = Math.max(p.iFrames || 0, .45); K.boeen = 0; klang.sprung(); o.ruck(.14); o.sprungKamera && o.sprungKamera();
      if (o.wagenTreffer) o.wagenTreffer(b, 2, 1, 'blitz');
      if (zumSpeer) {
        SP.wo = 'hand'; SP.t = 0; klang.fang(); K.zaehler.zumSpeer = (K.zaehler.zumSpeer || 0) + 1;
        if (imFlug) { /* mitten im Flug gefangen: der Schwung bleibt */ const s = tmp.copy(SP.v).normalize(); p.vel.set(s.x * 21, Math.max(6.5, s.y * 16 + 6), s.z * 21); p.state = 'air'; p.onGround = false; p.jumps = 1; K.luftT = 0; windA = 1.2; o.hieb('wandsprung', .5); }
        else if (opfer) einschlag(opfer); else A.flaeche(b, 4.2, 26, 10, 5);
      } return true;
    }
    /* Teleport-Angriff: als Blitz in den Gegner, Speer herausreissen */
    function einschlag(e) {
      const m = A.mitte(e), x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, l = Math.hypot(x, z) || 1; p.facing = Math.atan2(x, z); K.hieb = { t: 0, d: .55, art: 'stoss' }; o.hieb('punch3', .42); K.zaehler.teleport = (K.zaehler.teleport || 0) + 1;
      vomHimmel(m, 0, null); blitz(V(m.x + zu() * 6, m.y + 40, m.z + zu() * 6), m, .34, .40, 5, .75); A.kugel(m, 2.1, .9); A.welle(V(e.pos.x, e.pos.y, e.pos.z), 6, .6); o.staub(e.pos, 1.8); o.bruch(e.pos, .8); o.brichAb(e); imStil = true; A.schaden(e, W.teleport.dmg, 'kick'); imStil = false; A.stosse(e, x / l, z / l, 13, 6); K.zaehler.treffer++;
      for (const q of G.slice()) if (q !== e && A.lebt(q) && q.pos.distanceTo(e.pos) < 4.6) { blitz(m, A.mitte(q), .08, .24, 1); A.schaden(q, 18, 'punch'); const dx = q.pos.x - e.pos.x, dz = q.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1; A.stosse(q, dx / d, dz / d, 7, 4); }
      o.halt(.09); o.zeitlupe(.22); o.ruck(.30); p.iFrames = Math.max(p.iFrames || 0, .7); if (o.kombo) o.kombo(); o.popup('Blitzeinschlag!');
    }

    /* ======================= Kampfstil: Speerfechten =======================
       Mit dem Speer sticht und schwingt Orkan, jeder Treffer laesst Blitze
       springen. Ist der Speer geworfen, kommen sie aus den Faeusten. Auf
       Abstand schiesst er als Blitz in den Gegner hinein. */
    let imStil = false, hiebCd = 0, boltCd = 0, halteT = 0; const spitze = V(), spAlt = V(), SPN = 9, spurP = []; let spurA = 0;
    const spurG = new T.BufferGeometry(), spurF = new Float32Array(SPN * 6), spurQ = new Float32Array(SPN * 2); { const ix = []; for (let i = 0; i < SPN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); spurG.setAttribute('position', new T.BufferAttribute(spurF, 3).setUsage(T.DynamicDrawUsage)); for (let i = 0; i < SPN; i++) spurQ[i * 2] = spurQ[i * 2 + 1] = 1 - i / (SPN - 1); spurG.setAttribute('q', new T.BufferAttribute(spurQ, 1)); spurG.setIndex(ix); }
    const spurM = new T.Mesh(spurG, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { a: { value: 0 } }, vertexShader: 'attribute float q;varying float w;void main(){w=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying float w;void main(){gl_FragColor=vec4(mix(vec3(.34,.20,1.),vec3(.95,.90,1.),w*w)*w*w*a,1.);}' })); spurM.frustumCulled = false; spurM.visible = false; spurM.renderOrder = 7; g.add(spurM);
    function spurTakt(dt, an_, innen) {
      spurA = klemm(spurA + (an_ ? dt * 12 : -dt * 6), 0, 1); if (an_) { spurP.unshift([spitze.clone(), innen.clone()]); if (spurP.length > SPN) spurP.length = SPN; } else if (spurP.length) spurP.pop(); spurM.visible = spurA > .02 && spurP.length > 2; if (!spurM.visible) return;
      for (let i = 0; i < SPN; i++) { const s = spurP[Math.min(i, spurP.length - 1)]; spurF.set([s[0].x, s[0].y, s[0].z, s[1].x, s[1].y, s[1].z], i * 6); } spurG.attributes.position.needsUpdate = true; spurM.material.uniforms.a.value = spurA * .62;
    }
    /* Speer in der rechten Hand, solange gekaempft wird. */
    function fechten(dt, v) {
      const kn = v && v.knochen, s = p.attack && p.attack.stil; if (K.hieb) { K.hieb.t += dt; if (K.hieb.t > K.hieb.d) K.hieb = null; } if (s || K.hieb) halteT = 1.5; else halteT = Math.max(0, halteT - dt);
      if (!kn || !kn.righthand || !kn.rightforearm || halteT <= 0 || K.flug || p.state === 'climb') { spurTakt(dt, false, spitze); return false; }
      const h = kn.righthand.getWorldPosition(V()), el = kn.rightforearm.getWorldPosition(V()), r = V().copy(h).sub(el).normalize(), vor = V(Math.sin(p.facing), 0, Math.cos(p.facing)); const schwung = s && (s.schwung || p.attack.hebt), im = !!s || !!K.hieb, t = s ? p.attack.t : 1;
      if (im) { if (!schwung) r.lerp(vor, .62).normalize(); else r.lerp(vor, .15).normalize(); } else r.set(vor.x * .55, .80, vor.z * .55).normalize();                  // locker, Spitze oben
      if (!SP.hq) SP.hq = new T.Quaternion(); const zq = new T.Quaternion().setFromUnitVectors(hoch, r); SP.hq.slerp(zq, 1 - Math.exp(-dt * (im ? 30 : 9))); speer.visible = true; speer.quaternion.copy(SP.hq); const ax = tmp.set(0, 1, 0).applyQuaternion(SP.hq), vorschub = im && !schwung ? .30 : .05; speer.position.copy(h).addScaledVector(ax, vorschub);
      spitze.copy(speer.position).addScaledVector(ax, 1.12); spurTakt(dt, im && t < .8 && t > .08, V().copy(speer.position).addScaledVector(ax, .74)); if (im && Math.random() < .35) blitz(spitze, V(spitze.x + zu() * .35, spitze.y + zu() * .35, spitze.z + zu() * .35), .02, .10, 0, 1.6); return true;
    }
    const faust = (a) => handOrt(a);
    K.stil = {
      get folge() { return SP.wo === 'hand' ? MIT : OHNE; }, kick: (s) => ({ art: 'kick', ziel: .48, arm: 'R', wind: true, finisher: s >= 4 }),
      fern(type) {
        if (o.zu() || p.attack || p.state === 'climb') return false;
        /* Speer steckt im Gegner: jeder Schlag wird zum Teleport-Angriff */
        if (SP.wo === 'steckt' && SP.an && !SP.an.dead && SP.an.pos.distanceTo(p.pos) > 2.6 && SP.an.pos.distanceTo(p.pos) < 70) return sprung();
        if (type !== 'punch' || !p.onGround) return false; for (const e of G) if (A.lebt(e) && Math.abs(e.pos.y - p.pos.y) < 1.5 && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 3.4 && (e.pos.x - p.pos.x) * Math.sin(p.facing) + (e.pos.z - p.pos.z) * Math.cos(p.facing) > -.6) return false;
        const e = A.ziele(1, 17, .80).filter((q) => o.frei(p.pos.x, p.pos.y + 1.2, p.pos.z, q.pos.x, q.pos.y + 1.1, q.pos.z))[0]; if (!e) return false; const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, l = Math.hypot(x, z) || 1; p.facing = Math.atan2(x, z);
        if (hiebCd <= 0 && Math.abs(e.pos.y - p.pos.y) < .8) { hiebCd = 1.0; const a = V(p.pos.x, p.pos.y + 1, p.pos.z), s = l - 1.7, nx = p.pos.x + x / l * s, nz = p.pos.z + z / l * s, y = o.boden(nx, nz, p.pos.y + .8); if (Math.abs(y - p.pos.y) < .8) { p.pos.set(nx, y, nz); const b = V(nx, y + 1, nz); blitz(a, b, .15, .26, 2, .9); A.kugel(b, 1.1, .6); klang.sprung(); K.zaehler.blitzhieb = (K.zaehler.blitzhieb || 0) + 1; p.iFrames = Math.max(p.iFrames || 0, .25); return false; } }
        if (boltCd > 0) return true; boltCd = .30; bolt(e, 11); return true;
      }
    };
    function bolt(e, dmg) { const m = A.mitte(e), h = V(); K.links = !K.links; o.hand(h, K.links ? 'L' : 'R'); A.zeige(m, K.links ? 'L' : 'R', .24); blitz(h, m, .08, .20, 2, 1); A.kugel(m, .8, .7); A.spritzer(m, 6, 5); klang.knistern(); o.brichAb(e); imStil = true; A.schaden(e, dmg, 'punch'); imStil = false; e.staggerT = Math.max(e.staggerT || 0, .45); K.zaehler.treffer++; }
    const MIT = [{ art: 'punch', ziel: .33, arm: 'R', reich: 1.65, stoss: true }, { art: 'hook2', ziel: .38, arm: 'R', reich: 1.55, schwung: true }, { art: 'punch3', ziel: .38, arm: 'R', reich: 1.65, stoss: true }, { art: 'hook2', ziel: .40, arm: 'R', reich: 1.55, schwung: true }, { art: 'punch3', ziel: .44, arm: 'R', reich: 1.65, stoss: true, himmel: true, finisher: true }];
    const OHNE = [{ art: 'punch', ziel: .30, arm: 'R', bolz: true }, { art: 'hook', ziel: .34, arm: 'L', bolz: true }, { art: 'punch3', ziel: .37, arm: 'R', bolz: true }, { art: 'punch2', ziel: .33, arm: 'L', bolz: true }, { art: 'hook2', ziel: .40, arm: 'R', bolz: true, himmel: true, finisher: true }];
    function stilTrifft(e, a) {
      const s = a.stil, m = A.mitte(e), von = SP.wo === 'hand' && !s.wind ? spitze.clone() : s.wind ? V(p.pos.x, p.pos.y + .9, p.pos.z) : faust(s.arm), x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, l = Math.hypot(x, z) || 1; imStil = true;
      try {
        // Donnerkette. Nur verbundene Gegner in Sicht, jeder wird einmal getroffen.
        if (!a.donnerGez && (s.spezial || (a.stufe>=2 && !s.wind && !a.finisher))) {
          a.donnerGez=true;
          const gesehen=new Set([e]);let start=m;
          for(let n=0;n<(s.spezial?3:2);n++){
            let ziel=null,ab=6.7;
            for(const q of G){
              if(gesehen.has(q)||!A.lebt(q)||q.gehalten||q.unsichtbar)continue;
              const punkt=A.mitte(q),d=start.distanceTo(punkt);
              if(d>=ab||!o.frei(start.x,start.y,start.z,punkt.x,punkt.y,punkt.z))continue;
              ab=d;ziel=q;
            }
            if(!ziel)break;
            const punkt=A.mitte(ziel);gesehen.add(ziel);
            blitz(start,punkt,.075-n*.012,.26,n+1,1.4); A.kugel(punkt,.66,.42);
            A.schaden(ziel,Math.max(5,12-3*n),'punch');
            if(!ziel.boss)ziel.staggerT=Math.max(ziel.staggerT||0,.37);
            K.zaehler.kette=(K.zaehler.kette||0)+1; start=punkt;
          }
          if(gesehen.size>1)klang.donner(9);
        }
        if (s.wind) { A.welle(p.pos, 5, .4, 0xb8b0e8); klang.boe(); for (const q of G.slice()) { if (!A.lebt(q)) continue; const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 5.2 && (dx * Math.sin(p.facing) + dz * Math.cos(p.facing)) / d > .45) { if(q!==e||!a.wechsel196||a.finisher)A.stosse(q, dx / d, dz / d, 13 - d, 4); if (q !== e) A.schaden(q, 6, 'punch'); } } o.ruck(.10); }
        else { blitz(von, m, .10, .22, 2, 1.2); blitz(m, V(m.x + x / l * 1.6 + zu(), m.y + zu(), m.z + z / l * 1.6 + zu()), .05, .18, 1, 1.5); A.kugel(m, .9, .7); A.spritzer(m, 6, 5, .04); klang.knistern(); if (A.lebt(e)) A.schaden(e, 4, 'punch'); }
        if (s.schwung) for (const q of G.slice()) { if (q === e || !A.lebt(q)) continue; const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 3 && (dx * Math.sin(p.facing) + dz * Math.cos(p.facing)) / d > .1) { A.schaden(q, 10, 'punch'); q.staggerT = Math.max(q.staggerT || 0, .7); blitz(von, A.mitte(q), .06, .2, 1); } }
        if (s.himmel) { vomHimmel(m, 0, null); A.welle(e.pos, 5, .5); o.staub(e.pos, 1.3); A.flaeche(V(e.pos.x, e.pos.y + .8, e.pos.z), 3.4, 12, 9, 4.5); o.ruck(.2); o.halt(.06); }
        if (a.hebt) { blitz(V(e.pos.x + zu(), e.pos.y - .1, e.pos.z + zu()), V(m.x, m.y + 7, m.z), .16, .30, 3, .9); klang.donner(12); }
      } finally { imStil = false; }
    }
    K.stilTakt = (dt) => { if (hiebCd > 0) hiebCd -= dt; if (boltCd > 0) boltCd -= dt; };

    /* Zeichen am Speer: hierhin kannst du springen */
    const marke = new T.Group(); { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { z: A.uZ }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float z;varying vec2 u;void main(){float r=length(u);float k=smoothstep(.06,.0,abs(r-.78+.05*sin(z*7.)));vec2 a=abs(u);float e=0.;if(u.x>-.24&&u.x<-.08&&a.y<.38)e=1.;if(u.x>-.24&&u.x<.24&&(abs(u.y)<.07||abs(u.y-.31)<.07||abs(u.y+.31)<.07))e=1.;float f=smoothstep(.80,.74,r)*.55;vec3 c=mix(vec3(.10,.06,.30),vec3(.86,.80,1.),max(k,e));gl_FragColor=vec4(c,max(max(k,e),f));}' })); m.renderOrder = 28; m.frustumCulled = false; marke.add(m); marke.visible = false; g.add(marke); }
    K.markeTakt = () => { const da = SP.wo === 'steckt' && !p.dead, d = da ? SP.pos.distanceTo(p.pos) : 0; marke.visible = da && d > 2.6; if (!marke.visible) return; marke.position.set(SP.pos.x, SP.pos.y + (SP.an ? 1.35 : 1.0), SP.pos.z); marke.quaternion.copy(o.kamera.quaternion); marke.scale.setScalar(Math.max(.5, marke.position.distanceTo(o.kamera.position) * .042)); };

    /* ---- Gewitter ---- */
    const wolke = new T.Mesh(new T.CircleGeometry(46, 48), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { z: A.uZ, a: { value: 0 }, b: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=position.xy/46.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float z,a,b;varying vec2 q;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float r=length(q);float w=atan(q.y,q.x)+z*.35+3.*r;vec2 p=vec2(cos(w),sin(w))*r*5.;float f=n(p)*.55+n(p*2.3+z*.2)*.30+n(p*5.1)*.15;float d=smoothstep(1.,.35,r)*smoothstep(.22,.62,f+.25*(1.-r));vec3 c=mix(vec3(.06,.06,.11),vec3(.24,.22,.36),f)+vec3(.55,.45,1.)*b*pow(max(0.,f),2.)*1.4;gl_FragColor=vec4(c,d*a*.88);}' }));
    wolke.rotation.x = Math.PI / 2; wolke.visible = false; wolke.renderOrder = 5; g.add(wolke); let sturmTakt = 0, hellB = 0;
    function sturm() { if (K.sturm > 0) return true; if (K.sturmCd > 0) { klang.leer(); o.popup('Gewitter lädt noch ' + Math.ceil(K.sturmCd) + ' s'); return true; } K.sturm = W.sturm.dauer; K.sturmCd = W.sturm.cd; K.zaehler.sturm++; sturmTakt = .5; klang.grollen(); K.streck = .6; vomHimmel(V(p.pos.x, p.pos.y + 1.9, p.pos.z), 0, null); return true; }
    function sturmBild(dt) {
      if (K.sturm > 0) { K.sturm -= dt; if ((sturmTakt -= dt) <= 0) { sturmTakt = W.sturm.takt * (.7 + Math.random() * .6); const l = G.filter((e) => A.lebt(e) && e.pos.distanceTo(p.pos) < W.sturm.weit); if (l.length) { const e = l[Math.floor(Math.random() * l.length)]; vomHimmel(A.mitte(e), W.sturm.dmg, e); hellB = 1; } else if (Math.random() < .35) { const w = Math.random() * 6.28, r = 6 + Math.random() * 12, x = p.pos.x + Math.cos(w) * r, z = p.pos.z + Math.sin(w) * r; vomHimmel(V(x, o.boden(x, z, p.pos.y + 3), z), 0, null); hellB = 1; if (o.hausSchlag) o.hausSchlag(V(x, p.pos.y + 4 + Math.random() * 12, z), 'donner', .8); } } }
      hellB = Math.max(0, hellB - dt * 5); const u = wolke.material.uniforms, soll = K.sturm > 0 ? Math.min(1, K.sturm) : 0; u.a.value += (soll - u.a.value) * (1 - Math.exp(-dt * 2.2)); u.b.value = hellB; wolke.visible = u.a.value > .01; if (wolke.visible) wolke.position.set(p.pos.x, p.pos.y + 44, p.pos.z);
    }

    /* ---- Donnerschlag ---- */
    function donner(gross) {
      if (K.donnerCd > 0 && !gross) { klang.leer(); return true; } if (!p.onGround && !gross && p.pos.y - o.boden(p.pos.x, p.pos.z, p.pos.y) > 4) { K.donnerCd = W.donner.cd; if (!K.flug) ritt(); K.sturz = { t: 0 }; klang.wurf(); return true; }
      K.donnerCd = W.donner.cd; K.zaehler.donner++; const b = V(p.pos.x, p.pos.y, p.pos.z), w = W.donner.weit * (gross ? 1.4 : 1); vomHimmel(V(b.x, b.y + 1.6, b.z), 0, null); wucht(b, w, W.donner.dmg * (gross ? 1.6 : 1)); if (o.schlagBild) o.schlagBild(); K.streck = .35; return true;
    }
    function wucht(b, w, dmg) { A.welle(b, w * 1.2, .55); A.welle(b, w * .7, .4, 0xffffff); o.staub(b, 1.6); if (o.bruch) o.bruch(b, .9); const m = V(b.x, b.y + .7, b.z); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + Math.random(); blitz(m, V(b.x + Math.cos(a) * w * .8, b.y + .15, b.z + Math.sin(a) * w * .8), .07, .28, 1, 1.3); } const n = A.flaeche(m, w, dmg, 11, 5.4, (e) => { e.staggerT = Math.max(e.staggerT || 0, 1.8); }); K.zaehler.treffer += n; if (o.wagenTreffer) o.wagenTreffer(m, w * .8, .9, 'donner', true); klang.donner(3); o.ruck(.30); if (n) o.halt(.06); p.iFrames = Math.max(p.iFrames || 0, .35); }

    /* ======================= Wind ======================= */
    const windMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { z: A.uZ, a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;vec3 q=position;q.xz*=.55+.75*(1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
      fragmentShader: 'uniform float z,a;varying vec2 u;void main(){float s=fract(u.x*2.+u.y*1.6-z*2.6);float l=smoothstep(.0,.10,s)*smoothstep(.34,.10,s);float s2=fract(u.x*3.-u.y*1.1-z*3.7+.4);l+=.6*smoothstep(0.,.06,s2)*smoothstep(.18,.06,s2);float r=smoothstep(0.,.2,u.y)*smoothstep(1.,.55,u.y);gl_FragColor=vec4(vec3(.70,.66,.95)*l*r*a*.62,1.);}' });
    const wind = new T.Mesh(new T.CylinderGeometry(.62, .62, 1.5, 32, 8, true), windMat); wind.visible = false; wind.renderOrder = 6; g.add(wind); let windA = 0;
    function boe(kraft) { if (K.boeen >= W.wind.zahl) { klang.leer(); return true; } K.boeen++; K.zaehler.boe++; const d = o.eingabe(); p.vel.y = Math.max(p.vel.y * .3, 0) + W.wind.hoch * (kraft || 1); if (d) { p.vel.x += d.x * W.wind.vor; p.vel.z += d.z * W.wind.vor; const h = Math.hypot(p.vel.x, p.vel.z); if (h > 30) { p.vel.x *= 30 / h; p.vel.z *= 30 / h; } } p.state = 'air'; p.onGround = false; p.luftDreh = null; p.luftSalto = 0; p.sturz = null; windA = 1.4; A.welle(V(p.pos.x, p.pos.y - .1, p.pos.z), 2.4, .45, 0xb8b0e8); klang.boe(); return true; }
    function ritt() { if (K.flug || !an() || o.gesperrt()) return false; K.flug = true; K.boegen=0;K.aufwind=0; p.flug = true; p.state = 'air'; p.onGround = false; p.gleiten = false; p.attack = null; p.zip = null; p.luftDreh = null; p.luftSalto = 0; p.sturz = null; p.rollT = 0; p.jumps = 2; K.ein = 0; K.sturz = null; K.zaehler.ritt++; return true; }
    function ende(landen) { if (!K.flug) return; K.flug = false; p.flug = false; K.sturz = null; if (!landen) p.state = 'air'; }
    K.ende = ende; const Z = V();
    K.schritt = function (dt) {
      if (!K.flug) return false; if (!an() || o.gesperrt()) { ende(false); return false; } const haelt = o.tasten.Space || o.schwungKnopf();
      if (!haelt && !K.sturz) { ende(false); return false; }
      const d = o.eingabe(), kam = o.kam(), fx = -Math.sin(kam.gier), fz = -Math.cos(kam.gier), turbo = o.turbo(); let vor = d ? d.x * fx + d.z * fz : 0;
      if (K.sturz) { K.sturz.t += dt; p.vel.set(p.vel.x * .92, Math.max(-50, p.vel.y - 150 * dt), p.vel.z * .92); p.iFrames = Math.max(p.iFrames || 0, .2); if (K.sturz.t > 5) K.sturz = null; }
      else { const nick = klemm(kam.neig - .17, -1.1, 1.1), t = turbo ? W.ritt.turbo : W.ritt.tempo; Z.set(d ? d.x * t : 0, -1.7 - Math.max(0, Math.sin(nick) - .08) * t * 1.2 * Math.max(0, vor) + Math.max(0, -Math.sin(nick) - .12) * 5 * Math.max(0, vor), d ? d.z * t : 0); const k = 1 - Math.exp(-dt * (d ? 1.7 : 1.3)); p.vel.x += (Z.x - p.vel.x) * k; p.vel.z += (Z.z - p.vel.z) * k; p.vel.y += (Z.y - p.vel.y) * (1 - Math.exp(-dt * (p.vel.y > Z.y ? 1.5 : 3.4))); }
      const wuchtig = -p.vel.y; if (A.bewege(dt, false) === 'boden') { const st = !!K.sturz; ende(true); p.state = 'ground'; p.onGround = true; p.jumps = 0; p.vel.y = 0; K.boeen = 0; if (st) { K.zaehler.sturz++; vomHimmel(V(p.pos.x, p.pos.y + 1.4, p.pos.z), 0, null); wucht(V(p.pos.x, p.pos.y, p.pos.z), W.sturz.weit, W.sturz.dmg); p.vel.set(0, 0, 0); o.landeBild(); } else { p.vel.multiplyScalar(.7); klang.boe(); A.welle(p.pos, 2, .4, 0xb8b0e8); if (wuchtig > 9) o.landeBild(); } return false; }
      const hv = Math.hypot(p.vel.x, p.vel.z), zb = hv > 2 ? Math.atan2(p.vel.x, p.vel.z) : p.facing, dr = Math.atan2(Math.sin(zb - p.facing), Math.cos(zb - p.facing)); p.facing += dr * (1 - Math.exp(-dt * 6)); K.roll += (klemm(-dr * 1.3, -.6, .6) - K.roll) * (1 - Math.exp(-dt * 6)); K.ein = Math.min(1, K.ein + dt / .22); windA = Math.max(windA, .9); p.state = 'air'; p.anim = 'idle'; p.wallInfo = null; A.uhren(dt); return true;
    };
    const knie = window.CITY_KNIEND ? window.CITY_KNIEND(T, p) : null;
    const P = { b: 0 };
    K.pose = function (v,dt=1/60) {
      if (!v || !v.marionette || !v.knochen) return; const u = klemm(Math.hypot(p.vel.x, p.vel.z) / 24, 0, 1), s = Math.sin(A.zeit * 2.1), c = Math.cos(A.zeit * 1.7); P.b = K.sturz ? 1 : .0;
      if (K.sturz) Object.assign(P, { h: [0, 0, .95, .55, 0, 0], s: [.25, 0, 0], kopf: [.2, 0], hl: [.30, .20, 1.75], hr: [.28, -.18, 1.78], fl: [.12, .13, .35, .6], fr: [-.22, -.14, .30, 1.2] });
      else Object.assign(P, { h: [0, 0, .95 + .03 * s, .10 + .42 * u, 0, K.roll], s: [-.12, 0, 0], kopf: [-.12 - .30 * u, 0], hl: [-.10 - .22 * u, .62, 1.18 + .04 * c], hr: [-.12 - .24 * u, -.62, 1.14 - .04 * c], fl: [.10 - .30 * u, .13, .16 + .02 * s, .55 + .3 * u], fr: [-.28 - .22 * u, -.14, .46 - .02 * s, 1.1] });
      // Orkan reitet auf dem Aufwind. Erst dreht die Brust, dann folgt
      // der Speerarm. Beim Abstieg fächern beide Arme nach außen auf.
      if(!K.sturz){
        const b=klemm(K.roll,-.9,.9), wind=klemm(-p.vel.y/11,-1,1);
        // Freier Arm und angewinkeltes Bein folgen verzögert der Böe.
        K.boegen??=0;K.aufwind??=0;
        K.boegen+=(b-K.boegen)*(1-Math.exp(-dt*4.6));
        K.aufwind+=(-wind-K.aufwind)*(1-Math.exp(-dt*6.2));
        const boe=b-K.boegen, steigt=K.aufwind;
        P.h[5]-=.22*boe;P.h[3]+=.12*steigt;
        P.hl[1]+=.15*Math.abs(boe);P.hl[2]+=.27*steigt;
        P.hr[0]+=.23*boe;P.hr[2]+=.12*steigt;
        P.fl[2]+=.23*Math.max(0,steigt); P.fr[0]-=.24*steigt;
        P.s[1]=-.21*b+.11*c-.31*boe;P.kopf[1]=-.22*b-.074*c;
        P.hl[0]+=.16*c;P.hl[2]+=.22*b+.17*wind;
        P.hr[0]-=.12*c;P.hr[2]-=.23*b-.15*wind;
        P.fl[0]+=.19*wind;P.fr[2]+=.10*Math.sin(A.zeit*2.1-.72);
        P.hl[1]+=.14*Math.max(0,wind);P.hr[1]-=.14*Math.max(0,wind);
      }
      if (o.traegt && o.traegt()) { P.hl = [.40, .10, 1.28]; P.hr = [.38, -.12, 1.02]; }
      if (A.arm) { const y = p.facing, dx = A.arm.ort.x - p.pos.x, dy = A.arm.ort.y - p.pos.y - 1.42, dz = A.arm.ort.z - p.pos.z, l = Math.hypot(dx, dy, dz) || 1, w = klemm(A.arm.t / .1, 0, 1); P.hr = A.mische(P.hr, [(dx * Math.sin(y) + dz * Math.cos(y)) / l * .6, -.19 + (dx * Math.cos(y) - dz * Math.sin(y)) / l * .6, 1.4 + dy / l * .6], w); }
      A.haltung(v, P, K.ein);
    };

    /* ======================= Tasten 1, 2, 3 ======================= */
    /* 2 Himmelsspeer: ein Speer aus Licht faellt auf das Ziel */
    const riese = new T.Group(); { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { z: A.uZ }, vertexShader: 'varying vec3 n,v;varying float h;void main(){h=position.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float z;varying vec3 n,v;varying float h;void main(){float r=abs(dot(normalize(n),normalize(v)));float w=.75+.25*sin(h*9.-z*40.);gl_FragColor=vec4(mix(vec3(.42,.26,1.),vec3(1.),pow(max(0.,r),1.6))*(.35+pow(max(0.,r),1.3))*w,1.);}' });
      const s = new T.CylinderGeometry(.07, .07, 7, 10, 1, true); s.translate(0, 4.6, 0); const k = new T.ConeGeometry(.30, 1.5, 8, 1, true); k.rotateX(Math.PI); k.translate(0, .75, 0); const f = new T.ConeGeometry(.30, .5, 8, 1, true); f.translate(0, 1.74, 0); for (const q of [s, k, f]) { const x = new T.Mesh(q, m); x.frustumCulled = false; x.renderOrder = 7; riese.add(x); } riese.visible = false; g.add(riese); }
    function himmelZiel() { return A.ziele(1, 42, .45)[0] || A.nah(p.pos, 16); }
    function himmelStart() { const e = himmelZiel(), wg = o.wagenZiel && o.wagenZiel(50, .6), ort = wg ? wg.ort.clone() : A.mitte(e); K.himmel = { t: 0, e: wg ? null : e, wagen: wg && wg.c, ort }; K.zaehler.himmel = (K.zaehler.himmel || 0) + 1; p.iFrames = Math.max(p.iFrames || 0, .9); p.facing = Math.atan2(ort.x - p.pos.x, ort.z - p.pos.z); A.zeige(V(ort.x, ort.y + 14, ort.z), 'R', .5); klang.grollen(); klang.wurf(); }
    function himmelTakt(dt) {
      const H = K.himmel; if (!H) { riese.visible = false; return; } H.t += dt; if (H.wagen && H.wagen.mesh) H.ort.copy(H.wagen.mesh.position).setY(H.wagen.mesh.position.y + .8); else if (H.e && A.lebt(H.e)) { H.ort.copy(A.mitte(H.e)); o.brichAb(H.e); H.e.staggerT = Math.max(H.e.staggerT || 0, .3); }
      const u = klemm(H.t / W.himmel.vor, 0, 1), y = o.boden(H.ort.x, H.ort.z, H.ort.y + .5), hoeh = u < .55 ? 24 - u * 6 : 20.7 * Math.pow(1 - (u - .55) / .45, 1.6); riese.visible = true; riese.position.set(H.ort.x, y + hoeh, H.ort.z); riese.rotation.y += dt * 9; riese.scale.setScalar(.5 + .5 * klemm(u * 3, 0, 1));
      if (Math.random() < .5) { const w = Math.random() * 6.28; blitz(V(H.ort.x + Math.cos(w) * 2.6, y + .1, H.ort.z + Math.sin(w) * 2.6), V(H.ort.x, y + hoeh, H.ort.z), .04, .10, 0, 1.5); }
      if (u >= 1) { const m = V(H.ort.x, y + .8, H.ort.z); K.himmel = null; riese.visible = false; vomHimmel(m, 0, null); for (let i = 0; i < 6; i++) { const w = i * 1.047 + Math.random() * .4; blitz(m, V(m.x + Math.cos(w) * 5.5, y + .2, m.z + Math.sin(w) * 5.5), .10, .30, 1, 1.4); } A.kugel(m, 4.6, 1); A.welle(V(m.x, y, m.z), 8.5, .7); A.spritzer(m, 26, 11, .06); o.bruch(V(m.x, y, m.z), 1.2); o.staub(V(m.x, y, m.z), 2.2); o.ruck(.42); o.halt(.09);
        if (H.e && A.lebt(H.e)) A.schaden(H.e, W.himmel.dmg, 'kick'); A.flaeche(m, W.himmel.weit, W.himmel.rand, 11, 6.5); if (o.wagenTreffer) o.wagenTreffer(m, 3, 1, 'donner'); }
    }
    /* 3 Windhose: zieht alle heran, wirbelt sie hoch und wirft sie am Ende weg */
    const hoseMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { z: A.uZ, a: { value: 0 }, t: { value: 1 } }, vertexShader: 'uniform float z;varying vec2 u;varying float s;void main(){u=uv;vec3 q=position;float h=uv.y;q.x+=sin(z*2.1+h*4.)*.45*h;q.z+=cos(z*1.7+h*3.4)*.45*h;vec4 m=modelViewMatrix*vec4(q,1.);s=abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float z,a,t;varying vec2 u;varying float s;float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85);}float r2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}void main(){float w=mod(u.x*14.+u.y*9.-z*11.,14.);float n=r2(vec2(w,u.y*7.-z*3.2))*.6+r2(vec2(w*2.,u.y*17.-z*6.))*.4;float k=smoothstep(.34,.66,n)*smoothstep(0.,.06,u.y)*smoothstep(1.,.80,u.y)*(.45+.55*s);float glut=smoothstep(.70,.86,n);gl_FragColor=vec4(mix(vec3(.40,.34,.62),vec3(.90,.88,1.),n*n*1.5)*t+vec3(.42,.32,.9)*glut*.8,clamp(k*1.25,0.,1.)*a*.88);}' });
    const hose = new T.Group(); for (const [r1, r2, l] of [[3.4, .55, 10], [2.2, .40, 9], [1.2, .28, 7]]) { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, l, 26, 14, true).translate(0, l / 2, 0), hoseMat); m.frustumCulled = false; m.renderOrder = 6; hose.add(m); } hose.visible = false; g.add(hose);
    const hoseZiele = () => G.filter((e) => A.lebt(e) && !e.anWand && e.pos.distanceTo(p.pos) < 22);
    function hoseStart() { const l = hoseZiele(), m = V(0, 0, 0); for (const e of l) m.add(e.pos); m.multiplyScalar(1 / l.length); m.y = o.boden(m.x, m.z, p.pos.y + 1); K.hose = { t: 0, pos: m, takt: 0, blitz: .5 }; K.zaehler.hose = (K.zaehler.hose || 0) + 1; A.zeige(V(m.x, m.y + 5, m.z), 'R', .5); klang.grollen(); }
    function hoseTakt(dt) {
      const H = K.hose; if (!H) { const Q = K.hose310; hose.visible = !!Q; if (Q) { hose.position.set(Q.x, Q.y, Q.z); hose.scale.set(Q.s * (.55 + .45 * Q.a), 1.15 * (.4 + .6 * Q.a), Q.s * (.55 + .45 * Q.a)); hoseMat.uniforms.a.value = Q.a * .78; hoseMat.uniforms.t.value = o.hell ? .45 + .55 * o.hell() : 1; } return; } H.t += dt; const an_ = klemm(H.t / .5, 0, 1) * klemm((W.hose.dauer - H.t) / .4, 0, 1); hose.visible = true; hose.position.copy(H.pos); hose.scale.set(.6 + .4 * an_, .4 + .6 * an_, .6 + .4 * an_); hoseMat.uniforms.a.value = an_; hoseMat.uniforms.t.value = o.hell ? .45 + .55 * o.hell() : 1; if (Math.random() < .5) { const w = Math.random() * 6.28; A.funke(tmp.set(H.pos.x + Math.cos(w) * 1.2, H.pos.y + .2, H.pos.z + Math.sin(w) * 1.2), tmp2.set(Math.cos(w) * 3 - Math.sin(w) * 5, .8, Math.sin(w) * 3 + Math.cos(w) * 5), .8, .9, [.34, .32, .36], true); }
      const takt = (H.takt -= dt) <= 0; if (takt) H.takt = .45; const ende_ = H.t >= W.hose.dauer; let nah = null;
      for (const e of G.slice()) { if (!A.lebt(e) || e.anWand) continue; const dx = H.pos.x - e.pos.x, dz = H.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1; if (d > W.hose.weit || Math.abs(e.pos.y - H.pos.y) > 9) continue; nah = e; if (ende_) { A.schaden(e, W.hose.ende, 'kick'); A.stosse(e, -dx / d, -dz / d, 15, 8.5); continue; }
        o.brichAb(e); e.staggerT = Math.max(e.staggerT || 0, .6); if (e.boss) { e.vel.x += dx / d * 2 * dt; e.vel.z += dz / d * 2 * dt; } else { const zug = d > 1.9 ? 6.5 : -1.5, dreh = d < 4 ? 7.5 : 3; e.vel.x = dx / d * zug - dz / d * dreh; e.vel.z = dz / d * zug + dx / d * dreh; if (d < 3) { e.geworfen = Math.max(e.geworfen || 0, .3); e.vel.y = klemm((H.pos.y + 2.6 + Math.sin(H.t * 3 + d * 5) * .9 - e.pos.y) * 3, -6, 6); } } if (takt && d < 4.5) A.schaden(e, W.hose.dmg, 'punch'); }
      for (let i = 0; i < 2; i++) { const w = Math.random() * 6.28, h = Math.random() * 5, r = .6 + h * .35; A.funke(tmp.set(H.pos.x + Math.cos(w) * r, H.pos.y + h, H.pos.z + Math.sin(w) * r), tmp2.set(-Math.sin(w) * 7, 1.5, Math.cos(w) * 7), .05, .45, null, false, 0); }
      if ((H.blitz -= dt) <= 0) { H.blitz = .7 + Math.random() * .4; if (nah) { blitz(V(H.pos.x, H.pos.y + 6.5, H.pos.z), A.mitte(nah), .09, .2, 1, 1.3); A.schaden(nah, 12, 'punch'); klang.knistern(); } klang.boe(); }
      if (o.wagenTreffer) o.wagenTreffer(H.pos, 5, dt * .8, 'sturm'); if (ende_) { K.hose = null; hose.visible = false; A.welle(H.pos, 9, .6); A.kugel(V(H.pos.x, H.pos.y + 1.5, H.pos.z), 3, .8); klang.donner(0); o.ruck(.3); }
    }
    function atem() { o.heilen(); K.sprungCd = K.donnerCd = 0; K.boeen = 0; windA = 1.6; A.welle(p.pos, 2.6, .5); klang.boe(); for (let i = 0; i < 26; i++) { const w = i * .7; A.funke(tmp.set(p.pos.x + Math.cos(w) * .7, p.pos.y + i * .07, p.pos.z + Math.sin(w) * .7), tmp2.set(-Math.sin(w) * 2, 1.2, Math.cos(w) * 2), .05, .6, null, false, 0); } }
    K.fokus = [{ name: 'Sturmatem', kosten: 1, nein: () => o.voll(), tun: atem }, { name: 'Himmelsspeer', kurz: 'Speerfall', kosten: 1, nein: () => K.himmel ? 'Läuft schon' : himmelZiel() || o.wagenZiel && o.wagenZiel(50, .6) ? null : 'Kein Gegner in Reichweite', tun: himmelStart }, { name: 'Windhose', kosten: 2, nein: () => K.hose ? 'Läuft schon' : o.innen && o.innen() ? 'Dafür braucht es freien Himmel' : hoseZiele().length ? null : 'Kein Gegner in Reichweite', tun: hoseStart }];
    K.worte = [[/Stoppe es mit drei Treffern – Rammen zählt/, 'Drei Treffer mit Speer (Q) oder Blitzsprung (E)'], [/ein Netz \(Q\) hält ihn fest/, 'dein Speer (Q) stoppt ihn'], [/Netz oder Schlag/, 'Speer oder Schlag'], [/Netz \(Q\)/g, 'Speer (Q)'], [/^🕸️ /, '✋ '], [/an die Wand netzen/, 'mit dem Donnerschlag (G) umwerfen'], [/Flieg durch alle Ringe/, 'Reite auf dem Wind durch alle Ringe']];

    /* ======================= Klang ======================= */
    const klang = { donner(d) { const l = klemm(1.15 - (d || 0) / 70, .25, 1); if (S.ton) S.ton('donner', { v: .62 * l, bei: .03, streu: .12, lang: 3.4 }); S.noise(.09, .30 * l, 1800); S.noise(.9, .34 * l, 0, { tp: 420, bei: .02 }); S.tone(52, .8, 'sine', .28 * l, .55, { bei: .02 }); }, grollen() { S.noise(2, .26, 0, { tp: 260 }); S.tone(44, 1.6, 'sine', .22, .7); }, wurf() { S.noise(.22, .15, 1500); S.tone(520, .2, 'sawtooth', .06, .4); }, ruf() { S.tone(300, .3, 'triangle', .10, 2.2); S.noise(.2, .07, 2600); }, treffer() { S.noise(.08, .20, 2400); S.tone(150, .16, 'square', .11, .4); }, steckt() { S.tone(190, .25, 'triangle', .13, .55); S.noise(.1, .12, 1800); }, fang() { S.tone(660, .12, 'triangle', .09, 1.3); S.noise(.05, .08, 3000); }, knistern() { for (let i = 0; i < 4; i++) S.noise(.025, .09, 3600, { bei: i * .032 + Math.random() * .02 }); }, sprung() { S.noise(.12, .26, 1500); S.tone(900, .22, 'sawtooth', .07, .12); S.tone(70, .3, 'sine', .2, .6); }, boe() { S.noise(.45, .14, 0, { tp: 1100 }); S.noise(.3, .05, 1800); }, leer() { S.tone(140, .09, 'square', .04, .8); } };

    /* ======================= Je Bild ======================= */
    A.wach = () => !!K.himmel || !!K.hose || K.sturm > 0 || SP.wo !== 'hand' || K.helfer || blitze.some((b) => b.t < 1);
    K.takt = function (dt, v) {
      const da = o.ist(); for (const n of ['sprungCd', 'sturmCd', 'donnerCd', 'streck']) if (K[n] > 0) K[n] = Math.max(0, K[n] - dt);
      if (!da) { if (K.flug) ende(false); if (SP.wo !== 'hand') SP.wo = 'hand'; K.sturm = 0; } if (K.flug && p.dead) ende(false);
      if (p.onGround) { K.boeen = 0; K.luftT = 0; } else K.luftT += dt;
      if (an() && !K.flug && p.state === 'air' && !p.onGround && K.luftT > .30 && p.vel.y < 3.5 && (o.tasten.Space || o.schwungKnopf()) && !o.gesperrt()) ritt();
      const sicht = A.takt(dt, da); if (!sicht) return;
      for (const b of blitze) { if (b.t >= 1) { b.m.visible = false; continue; } b.t = Math.min(1, b.t + dt / b.d); if (++b.n % 3 === 0 && b.t < .7) form(b); b.m.material.uniforms.a.value = (1 - b.t) ** 1.2; }
      if (da && knie) knie(v, dt, A.arm, { an: !K.flug });
      K.zug193=Math.max(0,(K.zug193||0)-dt*.81);
      if (da) { K.ausbauTakt(dt, v); K.stilTakt(dt); speerTakt(dt, v); K.markeTakt(); } else { speer.visible = marke.visible = spurM.visible = false; } if (!da) { K.himmel = null; K.hose = null; K.zug=K.trichter=null; if(wirbel)wirbel.visible=false; K.ladung=0; } himmelTakt(dt); hoseTakt(dt); sturmBild(dt); K.zielt = da && !!A.arm;
      windA = Math.max(0, windA - dt * 2.4); wind.visible = da && windA > .02; if (wind.visible) { wind.position.set(p.pos.x, p.pos.y + .45, p.pos.z); windMat.uniforms.a.value = Math.min(1, windA); }
      if (da && Math.random() < .05 && v && v.knochen && v.knochen.leftarm) { v.knochen.leftarm.getWorldPosition(tmp); tmp.y += .1; blitz(tmp, V(tmp.x + zu() * .25, tmp.y + .22, tmp.z + zu() * .25), .014, .12, 0, 2); }
    };
    /* Fuer das Auge des Sturms (entfesselt310.js) */
    K.werk310 = { blitz, hose(x, y, z, a, s) { K.hose310 = a > .01 ? { x, y, z, a, s } : null; } };
    K.aktion = function (n) {
      if (!o.ist() || p.dead) return false;
      switch (n) {
        case 'sprung': if (K.flug) return true; if (!p.onGround && p.state === 'air' && !o.gesperrt()) return boe(); return false;
        case 'schwung': p.keinHaltCd = Math.max(p.keinHaltCd || 0, .3); if (p.onGround && o.schwungKnopf() && !o.gesperrt()) { K.boeen = 0; boe(1.25); } return true;
        case 'netz': return werfen(); case 'zug': return o.zu() ? true : sprung(); case 'symbiont': return o.gesperrt() ? true : sturm(); case 'griff': return donner(false); case 'welle': return donner(true);
        case 'katapult': if (p.onGround && !o.gesperrt()) { K.boeen = 0; boe(2); } return true;
        case 'angriff': case 'haken': return K.flug ? werfen() : false; case 'ausweichen': return K.flug; case 'gleiten': case 'klettern': return true;
      } return false;
    };
    K.anzeige = () => [{ k: 'Q', n: SP.wo === 'hand' ? 'Speer' : 'Zurück', v: 1, an: SP.wo !== 'hand' }, { k: 'E', n: SP.wo === 'steckt' && SP.an ? 'Einschlag' : SP.wo === 'steckt' || SP.wo === 'flug' ? 'Zum Speer' : 'Blitzsprung', v: SP.wo === 'steckt' || SP.wo === 'flug' ? 1 : 1 - K.sprungCd / W.sprung.cd, zu: K.sprungCd > 0 && SP.wo !== 'steckt' && SP.wo !== 'flug', an: SP.wo === 'steckt' || SP.wo === 'flug' }, { k: 'G', n: 'Donner', v: 1 - K.donnerCd / W.donner.cd, zu: K.donnerCd > 0 }, { k: 'T', n: K.sturm > 0 ? 'Sturm ' + Math.ceil(K.sturm) : 'Gewitter', v: K.sturm > 0 ? K.sturm / W.sturm.dauer : 1 - K.sturmCd / W.sturm.cd, zu: K.sturmCd > 0 && K.sturm <= 0, an: K.sturm > 0 }];
    K.hinweise = { deckung: ['Deckung brechen'], wand: null, netz: null, ramme: null, luftEnde: ['Luftabschluss', 'F', 'Y', 'Tritt'], salve: ['Speerstich', 'Klick', 'X', 'Schlag'], feger: ['Windtritt'], abschluss: ['Windtritt'], luft: ['Windtritt'], finale: ['Himmelsspeer'] };
    K.knoepfe = { tSchwung: 'Wind', tNetz: 'Speer', tZip: 'Blitz', tWurf: 'Donner', tSymbiont: 'Gewitter', tKatapult: 'Böe', tGleiten: 'Tempo' };
    K.hilfe = [['Q', 'Blitzspeer werfen, er bleibt stecken; nochmal: zurück'], ['E', 'Blitzsprung; ist der Speer weg: als Blitz zu ihm'], ['Speer im Gegner', 'E oder Klick: Teleport-Angriff'], ['T', 'Gewitter'], ['G', 'Donnerschlag, auch aus der Luft'], ['Leertaste in der Luft', 'Windstoß, bis zu dreimal'], ['Leertaste halten', 'auf dem Wind reiten'], ['Shift', 'schneller reiten'], ['V', 'Böensprung vom Boden'], ['Klick', 'Speerfechten, auf Abstand als Blitz hinein'], ['F / R', 'Windtritt / Haken mit Blitz'], ['1', 'Sturmatem: heilen (ein Fokus-Feld)'], ['2', 'Himmelsspeer aus der Wolke'], ['3', 'Windhose (zwei Felder)']];
    /* ======================= Ausbau (koennen.js) ======================= */
    const W0 = JSON.parse(JSON.stringify(W)); K.haut = 0; let regnet = 0, hautT = 0;
    K.staerken = function (hat) {
      const s = 1 + .10 * hat('speer'), g_ = hat('sturm'), e = hat('erdung'), d = 1 + .15 * hat('donner'), dw = 1 + .10 * hat('donner'), r = 1 + .08 * hat('ritt'), v = 1 + .10 * hat('spannung'), f = 1 + .10 * hat('wurf'), hi = 1 + .20 * hat('himmel'); regnet = hat('regen');
      W.speer.dmg = W0.speer.dmg * s; W.speer.dmgZurueck = W0.speer.dmgZurueck * s; W.speer.entladen.takt = W0.speer.entladen.takt * (e ? .62 : 1); W.speer.entladen.weit = W0.speer.entladen.weit * (e ? 1.4 : 1); W.kette.sprung = W0.kette.sprung + hat('kette'); W.kette.dmg = W0.kette.dmg * v; W.speer.tempo = W0.speer.tempo * f; W.speer.weit = W0.speer.weit * f; W.speer.zurueck = W0.speer.zurueck * f; W.himmel.dmg = W0.himmel.dmg * hi; W.himmel.rand = W0.himmel.rand * hi;
      W.sturm.dauer = W0.sturm.dauer + 2 * g_; W.sturm.dmg = W0.sturm.dmg * v; W.sturm.cd = W0.sturm.cd - 4 * hat('zorn'); W.donner.dmg = W0.donner.dmg * d; W.donner.weit = W0.donner.weit * dw; W.sturz.dmg = W0.sturz.dmg * d; W.sturz.weit = W0.sturz.weit * dw; W.wind.zahl = W0.wind.zahl + hat('boeen'); W.ritt.tempo = W0.ritt.tempo * r; W.ritt.turbo = W0.ritt.turbo * r;
    };
    // Acht sich nach innen ziehende Windbänder in einem dynamischen Mesh.
    // Innen bleibt die Sicht auf die Gegner für den Folgeangriff frei.
    let wirbel;
    function augeBild(ort,t) {
      if(!wirbel){
        const N=32, geo=new T.BufferGeometry(), ix=[];
        const a=new T.BufferAttribute(new Float32Array(8*(N+1)*6),3);
        const c=new T.BufferAttribute(new Float32Array(a.array.length),3);
        for(let i=0;i<8;i++)for(let j=0;j<=N;j++){
          const k=(i*(N+1)+j)*2, hell=(j/N)**1.55;
          c.setXYZ(k,hell*.22,hell*.49,hell*.86);
          c.setXYZ(k+1,hell*.62,hell*.30,hell*.98);
          if(j)ix.push(k-2,k-1,k,k,k-1,k+1);
        }
        geo.setAttribute('position',a);geo.setAttribute('color',c);geo.setIndex(ix);
        wirbel=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
          blending:T.AdditiveBlending,transparent:true,opacity:.75,depthWrite:false}));
        wirbel.frustumCulled=false;wirbel.name='Orkan · Auge des Sturms';g.add(wirbel);
      }
      wirbel.visible=true;wirbel.position.copy(ort);
      const u=klemm(t/.56,0,1), k=klemm((t-.54)/.29,0,1);
      const a=wirbel.geometry.attributes.position;
      wirbel.material.opacity=.93*Math.min(1,t/.09)*(1-k);
      for(let i=0;i<8;i++)for(let j=0;j<=32;j++){
        const s=j/32,b=(i*33+j)*2,w=i*2.4+s*4.4+t*(6.3+i*.42)+u*u*1.35;
        const r=.68+(1-u)*3.65+1.5*(1-s)+.37*Math.cos(w*2+i)+k*1.28;
        const x=Math.cos(w),z=Math.sin(w),y=.11+(i%4)*.26+(u+k)*s*(1+i%3)*.74+.095*Math.sin(3*w);
        const breite=(.03+.132*s)*(1-k);
        a.setXYZ(b,x*r,y,z*r);a.setXYZ(b+1,x*(r+breite),y+breite,z*(r+breite));
      }
      a.needsUpdate=true;
    }
    K.modul = function (id) {
      if (id === 'auge') {
        const a=p.pos, x=Math.sin(p.facing), z=Math.cos(p.facing);
        const q=V(a.x+x*2.7,a.y,a.z+z*2.7);
        const frei = (r,s) => o.frei(r.x,r.y+1.1,r.z,s.x,s.y+1.1,s.z);
        if (!frei(a,q)) { o.popup('Mehr Platz vor dir nötig'); return false; }
        const ziele=G.filter(e=>A.lebt(e) && !e.boss && !e.anWand && Math.abs(e.pos.y-q.y)<3 &&
          e.pos.distanceTo(a)<13 && (e.pos.x-a.x)*x+(e.pos.z-a.z)*z>0 && frei(a,e.pos) && frei(q,e.pos))
          .sort((a,b)=>a.pos.distanceToSquared(q)-b.pos.distanceToSquared(q)).slice(0,6);
        if (!ziele.length) { o.popup('Keine beweglichen Gegner vor dir'); return false; }
        K.zug={q,ziele,t:0}; K.trichter={q,t:0,impuls:0}; K.zug193=1;
        const kern=q.clone().add(V(0,1,0));
        for(const h of ['L','R'])blitz(handOrt(h),kern,.064,.24,1);
        windA=1.1; K.ladung=3; K.streck=.42;
        for (const e of ziele) { o.brichAb(e); e.staggerT=Math.max(e.staggerT||0,.86); }
        A.welle(q,4.2,.42,0x6799ee); klang.boe(); klang.knistern();
        return true;
      }
      if (id === 'haut') { K.haut = 8; K.zaehler.haut = (K.zaehler.haut || 0) + 1; A.kugel(V(p.pos.x, p.pos.y + 1, p.pos.z), 2, .7); klang.donner(20); return true; } return false;
    };
    /* Donnerhaut: wer zuschlaegt, bekommt einen Blitz zurueck. */
    K.gekontert = function (von) { if (!(K.haut > 0) || !von) return; const e = A.nah(V(von.x, von.y, von.z), 3); if (!e) return; blitz(V(p.pos.x, p.pos.y + 1.1, p.pos.z), A.mitte(e), .08, .2, 2); o.brichAb(e); A.schaden(e, 16, 'punch'); e.staggerT = Math.max(e.staggerT || 0, .8); klang.knistern(); };
    K.ausbauTakt = function (dt, v) {
      if(K.ladung>0){
        const f=Math.floor(K.ladung*6); K.ladung-=dt;
        if(!K.zug && v?.knochen && f!==Math.floor(K.ladung*6)){
          const seite=f%2?'left':'right',kn=v.knochen[seite+'forearm'];
          if(kn)blitz(kn.getWorldPosition(V()),handOrt(f%2?'L':'R'),.033,.135,1,1.1);
        }
      }
      if(K.trichter){
        const a=K.trichter,t=a.t+=dt;
        augeBild(a.q,t);
        // Der Wind läuft zwischen den Händen zusammen, dann öffnet sich die linke Hand.
        // Der Impuls folgt der vorhandenen Trefferzeit. Kein zusätzlicher Schaden.
        if(v?.handAn && !p.dead && !p.attack && !K.flug && !K.sturz && !o.traegt?.()){
          const phase=(a,b)=>{const u=klemm((t-a)/(b-a),0,1);return u*u*(3-2*u)};
          const w=phase(0,.14)*(1-phase(.58,.83)),sammeln=phase(.10,.39),stoss=phase(.39,.55);
          const f=V(Math.sin(p.facing),0,Math.cos(p.facing)), l=V(f.z,0,-f.x);
          for(const j of [1,-1]){
            const h=j>0?'L':'R';
            const hand=V(p.pos.x,p.pos.y+1.31+.35*sammeln-.22*stoss+.11*j,p.pos.z)
              .addScaledVector(l,j*(.58-.41*sammeln+.23*stoss))
              .addScaledVector(f,.09+.29*sammeln+.23*stoss);
            v.handAn(h,hand,w,.17+.36*sammeln);
            v.handForm?.(h,j<0?'locker':'offen',j<0?V(0,1,0):V(f.x*.89,.45,f.z*.89),j<0?l:V(-f.x*.45,.89,-f.z*.45),w);
          }
          if(t>.12&&t<.58&&Math.floor(t*13)>a.impuls){
            a.impuls=Math.floor(t*13);
            v.root.updateMatrixWorld(true);
            const kern=V(a.q.x,a.q.y+.88+.75*sammeln,a.q.z);
            for(const h of ['L','R'])blitz(handOrt(h),kern,.026+.025*stoss,.105,1);
          }
        }
        if(t>=.83){wirbel.visible=false;K.trichter=null;}
      }
      if (K.zug) {
        const {q,ziele}=K.zug, t=K.zug.t+=dt;
        for(const e of ziele) {
          if (!A.lebt(e) || e.anWand || !o.frei(q.x,q.y+1.1,q.z,e.pos.x,e.pos.y+1.1,e.pos.z)) continue;
          const x=q.x-e.pos.x, z=q.z-e.pos.z, d=Math.hypot(x,z)||1;
          const v=klemm((d-1.05)*5,0,23)/d;
          e.vel.x=x*v; e.vel.z=z*v;
          if (v>0) e.geworfen=Math.max(e.geworfen||0,.085);
          if(t>=.56) blitz(V(q.x,q.y+1.65,q.z),A.mitte(e),.045,.16,1);
        }
        for(let i=0;i<2;i++){
          const a=t*19+i*Math.PI, x=Math.cos(a), z=Math.sin(a), r=6.8-9*t;
          A.funke(V(q.x+x*r,q.y+.2+2*t,q.z+z*r),V(-9*x-4*z,1.3,-9*z+4*x),.07,.34,null,false,1);
        }
        // Die Gegenspieler bleiben am Ziel. Erst der nächste Treffer verbraucht die Ladung.
        if(t>.33 && !K.zug.krone){
          K.zug.krone=true;
          for(let i=0;i<4;i++){
            const a=i*Math.PI*.5, b=a+1.6;
            blitz(q.clone().add(V(2.5*Math.sin(a),.25,2.5*Math.cos(a))),
                  q.clone().add(V(1.4*Math.sin(b),2.6,1.4*Math.cos(b))),.056,.25,1);
          }
        }
        if(t>.18 && !K.zug.bogen){
          K.zug.bogen=true;
          for(const e of ziele)if(A.lebt(e))blitz(q.clone().add(V(0,1.35,0)),A.mitte(e),.062,.22,0);
        }
        if (t>=.56){
          const kern=q.clone().add(V(0,.35,0));
          if(o.frei(q.x,q.y+.7,q.z,q.x,q.y+15,q.z))vomHimmel(kern,0,null);
          else {blitz(V(q.x,q.y+2.6,q.z),kern,.22,.23,2);klang.donner(8);}
          // Die Entladung teilt sich von oben in drei rotierende Äste.
          const hoch=o.frei(q.x,q.y+.7,q.z,q.x,q.y+9,q.z) ? 8.5 : 2.6;
          const spitze=q.clone().add(V(0,hoch,0));
          for(let i=0;i<3;i++){
            const a=i*2.094+.3,ast=q.clone().add(V(1.45*Math.sin(a),.22,1.45*Math.cos(a)));
            if(o.frei(q.x,q.y+.7,q.z,ast.x,ast.y,ast.z)) blitz(spitze,ast,.089,.29,2);
          }
          A.welle(q,5,.36,0x68eaff); A.spritzer(kern,24,9,.056);
          o.ruck(.21); o.halt(.045); windA=.75; K.zug=null;
        }
      }
      if (K.haut > 0) { K.haut -= dt; if ((hautT -= dt) <= 0 && v && v.knochen) { hautT = .09; const n = ['leftarm', 'rightarm', 'spine2', 'hips', 'leftforearm', 'rightforearm', 'leftleg', 'rightleg'], a = v.knochen[n[Math.floor(Math.random() * n.length)]], b = v.knochen[n[Math.floor(Math.random() * n.length)]]; if (a && b && a !== b) blitz(a.getWorldPosition(V()), b.getWorldPosition(V()).add(tmp.set(zu() * .15, zu() * .15, zu() * .15)), .02, .14, 0, 1.6); } }
      if (regnet && !p.dead && p.hp < o.hpMax() && (K.sturm > 0 || o.regen() > .25)) p.hp = Math.min(o.hpMax(), p.hp + 3 * dt);
    };
    K.W = W; return K;
  };
})();
