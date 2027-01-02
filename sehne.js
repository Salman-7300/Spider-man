/* ======================= SEHNE =======================
   Die Bogenschuetzin. Alles, was sie tut, tut sie mit Pfeil und Bogen:

     Klick  Schnellschuesse, jeder dritte doppelt. Dicht dran schlaegt sie mit
            dem Bogen, sticht mit dem Pfeil und schiesst aus naechster Naehe.
            In der Luft schiesst sie im Schweben.
     F      auf Abstand ein Faecher, dicht dran ein Absprungschuss: vom Gegner
            abstossen, Salto rueckwaerts, zwei Pfeile aus der Luft
     R      auf Abstand ein Fesselpfeil, dicht dran ein Steilschuss nach oben
     Q      Pfeil: antippen schnell, halten spannt den Bogen (voll = durchschlaegt)
     E      Seilpfeil: nach oben hinaufziehen, nach unten am Seil hinabrutschen,
            leichte Gegner heranholen, zu schweren hin
     T      Pfeilhagel auf eine Stelle
     G      Rauchsprung: Tritt, Salto zurueck, Rauch - Gegner verlieren dich
     Ahnungslose Gegner trifft sie doppelt so hart.

   Wie der Koerper den Bogen haelt und spannt, steht in bogen.js.             */
(function () {
  'use strict';
  const W = { schuss: { min: 20, max: 52, tempo: 74, weit: 78, cd: .26, spann: .72 }, kopf: 1.35, leise: 2.2, seil: { weit: 66, tief: 135, tempo: 40, cd: .45, gegner: 26 }, bola: { cd: 5.5, dauer: 2.8 }, hagel: { zahl: 40, dmg: 16, weit: 7.4, cd: 14, dauer: 2.1 }, rauch: { cd: 6.5, weit: 5.2, dauer: 4.2, dmg: 24 }, meister: { dmg: 125, weit: 90 }, spreng: { zahl: 4, dmg: 40, weit: 5.4 }, schock: { weit: 5.5, dauer: 3.2, dmg: 12 }, horch: { weit: 58 } };

  window.CITY_SEHNE = function (T, o) {
    const p = o.player, G = o.enemies, A = window.CITY_KRAFT(T, o, { name: 'Sehne', hell: 0xb6ff5a, tief: 0x3f8f1e, teilchen: 240 }), V = A.V, klemm = A.klemm, zu = A.zu, g = A.g, S = o.SFX;
    const K = { flug: false, A, W, zieht: false, spann: 0, cd: 0, seil: null, seilCd: 0, hagel: null, hagelCd: 0, rauchCd: 0, spreng: 0, naechster: null, bogenT: 0, zaehler: { schuss: 0, treffer: 0, voll: 0, leise: 0, seil: 0, zug: 0, hagel: 0, rauch: 0, spezial: 0 } };
    const tmp = V(), tmp2 = V(), tmp3 = V(), hoch = V(0, 1, 0), an = () => o.ist() && !p.dead;

    /* ======================= Bogen ======================= */
    const B = window.CITY_BOGEN(T), S1 = B.schuetze(g), S2 = B.schuetze(g), leucht = B.M.licht; K.schuetze = S1; K.schuetze2 = S2; K.bogenBauen = B.bogen; const pfeilBauen = K.pfeilBauen = B.pfeil;
    /* Wo der Pfeil losfliegt: die Bogenhand */
    const griff = (z) => S1.zh > .8 && S1.bogen.visible ? z.copy(S1.griff) : o.hand(z, 'L');

    /* ======================= Pfeile ======================= */
    const SPUR = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { f: { value: new T.Color(0xb6ff5a) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 f;varying vec2 u;void main(){float r=1.-abs(u.x*2.-1.);gl_FragColor=vec4(mix(f,vec3(1.),r*r*.6)*pow(max(0.,r),1.5)*pow(max(0.,u.y),1.6)*.85,1.);}' });
    const pfeile = []; for (let i = 0; i < 46; i++) { const q = pfeilBauen(); q.visible = false; const s = new T.Group(); for (const w of [0, Math.PI / 2]) { const m = new T.Mesh(new T.PlaneGeometry(.085, 3.2), SPUR); m.position.y = -1.8; m.rotation.y = w; m.renderOrder = 6; s.add(m); } q.add(s); g.add(q); pfeile.push({ q, s, z: 'frei', t: 0, pos: V(), v: V() }); }
    let nr = 0; const frei = () => pfeile.find((x) => x.z === 'frei') || pfeile.filter((x) => x.z === 'steckt').sort((a, b) => b.t - a.t)[0] || pfeile[nr++ % pfeile.length];
    /* art: 'normal' | 'spreng' | 'rauch' | 'schock' | 'horch' | 'hagel' | 'meister' | 'seil'; von: eigener Helfer statt Spieler */
    function pfeil(a, ziel, w) { const P = frei(); Object.assign(P, { z: 'flug', t: 0, art: 'normal', dmg: 20, durch: 0, fall: 5, tempo: W.schuss.tempo, treffer: null, an: null, wer: null }, w); P.schon = new Set(); P.pos.copy(a); P.v.copy(ziel).sub(a); const l = P.v.length() || 1; P.v.multiplyScalar(P.tempo / l); if (P.fall) P.v.y += P.fall * l / P.tempo * .5; P.q.visible = true; P.s.visible = true; P.q.scale.setScalar(P.art === 'meister' ? 1.5 : 1); return P; }
    K.pfeil = pfeil;
    const ahnungslos = (e) => !e.boss && e.target !== 'player' && e.state !== 'chase';
    function trifft(P, e, ort) {
      P.schon.add(e); if (P.treffer) { P.treffer(e, ort); return; } let d = P.dmg; const still = ahnungslos(e), kopf = ort.y > e.pos.y + 1.5 * ((e.typ && e.typ.groesse) || 1); if (still) { d *= W.leise; K.zaehler.leise++; } if (kopf) d *= W.kopf;
      o.brichAb(e); A.schaden(e, d, 'kick'); const l = Math.hypot(P.v.x, P.v.z) || 1; if (P.dmg > 34 || e.dead) A.stosse(e, P.v.x / l, P.v.z / l, P.art === 'meister' ? 15 : 10, P.art === 'meister' ? 5.5 : 4.2); else e.staggerT = Math.max(e.staggerT || 0, .45); A.kugel(ort, .55 + P.dmg * .012, .6); A.spritzer(ort, 6, 5, .035); klang.treffer(P.dmg); K.zaehler.treffer++; if (o.ist() && o.kombo) o.kombo(); if (P.dmg > 34) { o.halt(.04); o.ruck(.07); }
      if (still && e.dead) o.popup('Lautlos ausgeschaltet');
    }
    function wirkung(P, ort) {
      const y = o.boden(ort.x, ort.z, ort.y + .6), am = V(ort.x, y, ort.z);
      if (P.art === 'spreng') { A.kugel(ort, 3.4, 1); A.welle(am, 6, .5); A.spritzer(ort, 22, 9, .06); A.flaeche(ort, W.spreng.weit, W.spreng.dmg, 11, 6); o.staub(am, 1.6); o.bruch(am, .7); o.ruck(.24); klang.knall(); if (o.wagenTreffer) o.wagenTreffer(ort, 2.4, 1, 'spreng'); }
      else if (P.art === 'funke') { A.kugel(ort, 1.9, .9); A.welle(am, 3.2, .4); A.spritzer(ort, 9, 7, .05); A.flaeche(ort, 2.7, 15, 10, 6); if (Math.random() < .5) o.staub(am, .9); klang.knall && klang.treffer(40); o.ruck(.07); }      // jeder vierte Pfeil des Hagels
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
        if (o.wagenTreffer && !P.wagen && (P.art === 'normal' || P.art === 'meister') && o.wagenTreffer(b, .5, P.dmg > 34 ? 1 : .34, 'pfeil')) { P.wagen = true; A.spritzer(b, 8, 6); klang.steckt(); P.z = 'frei'; P.q.visible = false; continue; }
        const f = o.trifft(a, b), y = o.boden(b.x, b.z, a.y + .5);
        if (f < 1 || b.y < y + .02) { P.pos.copy(a).lerp(b, Math.min(1, f)); if (f < 1 && o.hausSchlag && P.art !== 'rauch' && P.art !== 'horch') o.hausSchlag(P.pos, 'pfeil', P.art === 'meister' ? 5 : P.dmg > 34 ? 2.5 : 1); if (P.pos.y < y + .02) P.pos.y = y + .02; if (P.art === 'normal' || P.art === 'hagel' || P.art === 'meister' || P.art === 'horch') { P.z = 'steckt'; P.t = 0; P.s.visible = false; if (P.art !== 'hagel' || Math.random() < .4) klang.steckt(); A.spritzer(P.pos, 4, 3, .03); } else { P.z = 'frei'; P.q.visible = false; } if (P.art !== 'normal' && P.art !== 'meister' && P.art !== 'hagel') wirkung(P, P.pos.clone()); P.q.position.copy(P.pos); continue; }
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

    /* ======================= Schiessen =======================
       Jeder Schuss laeuft ueber die Schuetzin (bogen.js): der Pfeil geht erst,
       wenn er auf der Sehne liegt und sie ihn loslaesst. */
    const naechsterArt = () => { if (K.spreng > 0) { K.spreng--; return 'spreng'; } return 'normal'; }, vorn = (e) => { const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z; return { x, z, l: Math.hypot(x, z) || 1 }; };
    const wendeZu = (m) => { if (!K.flug || K.salto) p.facing = Math.atan2(m.x - p.pos.x, m.z - p.pos.z); }, nimmZiel = (e, ort) => { K.zielE = e || null; K.zielOrt = (e ? A.mitte(e) : ort).clone(); K.bogenT = Math.max(K.bogenT, 3.2); };
    const sichtbar = (e) => o.frei(p.pos.x, p.pos.y + 1.3, p.pos.z, e.pos.x, e.pos.y + 1.1, e.pos.z);
    function los(kraft) {
      const z = A.ziel(W.schuss.weit, .955), voll = kraft > .97, u = klemm(kraft, 0, 1); K.cd = W.schuss.cd; nimmZiel(z.e, z.ort); wendeZu(z.ort);
      const tun = (a) => { const art = naechsterArt(); K.zaehler.schuss++; if (voll) K.zaehler.voll++; const zahl = K.doppel && voll ? 2 : 1; for (let i = 0; i < zahl; i++) { const ort = (z.e && A.lebt(z.e) ? A.mitte(z.e) : z.ort).clone(); if (i) { const e2 = A.ziele(4, W.schuss.weit, .90).find((e) => e !== z.e); if (e2) ort.copy(A.mitte(e2)); else ort.x += .8; } pfeil(a, ort, { art, dmg: W.schuss.min + (W.schuss.max - W.schuss.min) * u * u, durch: voll ? 2 : 0, fall: 7 - 6 * u, tempo: W.schuss.tempo * (.72 + .28 * u) }); } klang.schuss(u); if (voll) { o.ruck(.07); A.kugel(a, .5, .6); } };
      if (S1.los()) tun(griff(V())); else S1.schuss({ d: .07, eile: 1.7, fn: tun });
    }
    function spannTakt(dt) {
      if (K.cd > 0) K.cd -= dt; const haelt = o.tasten.KeyQ || K.taste > 0; if (K.taste > 0 && !o.tasten.KeyQ) K.taste -= dt;
      if (K.zieht) { if (!an() || o.zu()) { K.zieht = false; K.spann = 0; return; } const war = K.spann; if (S1.bereit()) K.spann = Math.min(1, K.spann + dt / W.schuss.spann); if (war < 1 && K.spann >= 1) klang.voll(); const z = A.ziel(W.schuss.weit, .955); nimmZiel(z.e, z.ort); if (!K.flug) { const d = Math.atan2(z.ort.x - p.pos.x, z.ort.z - p.pos.z) - p.facing; p.facing += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 14)); }
        /* Voll gespannt in der Luft: ein Moment Ruhe zum Zielen */ if (K.spann >= 1 && !p.onGround && !K.flug && p.vel.y < 0 && K.schwebe > 0) { K.schwebe -= dt; p.vel.y = Math.max(p.vel.y, -1.6); } if (!haelt) { K.zieht = false; los(K.spann); K.spann = 0; } }
      if (p.onGround) { K.schwebe = 1.6; K.luftZahl = 0; }
    }

    /* ======================= Seilpfeil =======================
       Nach oben zieht er sie hinauf, vom Dach nach unten rutscht sie am Seil
       hinab, leichte Gegner holt er heran, zu schweren und zu Gegnern in der
       Luft zieht er sie hin. Trifft der Blick nichts, sucht er ringsum. */
    const SN = 20, SK = 5, seilGeo = new T.BufferGeometry(), seilP = new Float32Array((SN + 1) * SK * 3), seilF = new Float32Array((SN + 1) * SK * 3), seilI = []; for (let i = 0; i < SN; i++) for (let j = 0; j < SK; j++) { const a = i * SK + j, b = i * SK + (j + 1) % SK; seilI.push(a, a + SK, b, b, a + SK, b + SK); } for (let i = 0; i <= SN; i++) for (let j = 0; j < SK; j++) { const h = (i + j) % 2 ? 1 : .62, k = (i * SK + j) * 3; seilF[k] = .82 * h; seilF[k + 1] = .90 * h; seilF[k + 2] = .62 * h; }
    seilGeo.setAttribute('position', new T.BufferAttribute(seilP, 3).setUsage(T.DynamicDrawUsage)); seilGeo.setAttribute('color', new T.BufferAttribute(seilF, 3)); seilGeo.setIndex(seilI); const seilNetz = new T.Mesh(seilGeo, new T.MeshBasicMaterial({ vertexColors: true })); seilNetz.visible = false; seilNetz.frustumCulled = false; g.add(seilNetz); const spitze = pfeilBauen(); spitze.visible = false; g.add(spitze);
    const stab = new T.Group(); { const a = new T.Mesh(new T.CylinderGeometry(.018, .024, 2.3, 8), B.M.schaft); a.position.y = 1.15; const k = new T.Mesh(new T.CylinderGeometry(.034, .034, .05, 10), leucht); k.position.y = 2.28; stab.add(a, k); for (let i = 0; i < 3; i++) { const f = new T.Mesh(new T.CylinderGeometry(.010, .012, .62, 6), B.M.stahl); const w = i * 2.094; f.position.set(Math.cos(w) * .16, .24, Math.sin(w) * .16); f.rotation.set(Math.sin(w) * .62, 0, -Math.cos(w) * -.62); stab.add(f); } stab.visible = false; g.add(stab); }
    const marke = new T.Mesh(new T.RingGeometry(.80, 1, 4, 1, Math.PI / 4), new T.MeshBasicMaterial({ color: 0xb6ff5a, transparent: true, opacity: .75, depthTest: false, depthWrite: false, toneMapped: false })); marke.visible = false; marke.renderOrder = 9; g.add(marke);
    const s1 = V(), s2 = V(), s3 = V(), sd = V();
    /* Ein Seil von a nach b: haengt um durch Meter durch, welle: Ausschlag, der hinausfliegt */
    function seilForm(a, b, durch, welle, zeit) {
      sd.copy(b).sub(a); const l = sd.length(); seilNetz.visible = l > .1; if (l <= .1) return; sd.multiplyScalar(1 / l); s1.crossVectors(sd, Math.abs(sd.y) > .95 ? s3.set(1, 0, 0) : hoch).normalize(); s2.crossVectors(s1, sd);
      for (let i = 0; i <= SN; i++) { const u = i / SN, w = Math.sin(u * Math.PI), y = Math.sin(u * 17 - zeit * 34) * welle * w, x = Math.cos(u * 13 - zeit * 29) * welle * .6 * w; for (let j = 0; j < SK; j++) { const k = (i * SK + j) * 3, q = j / SK * 6.283, c = Math.cos(q) * .0115 + x, s = Math.sin(q) * .0115 + y; seilP[k] = a.x + sd.x * l * u + s1.x * c + s2.x * s; seilP[k + 1] = a.y + sd.y * l * u + s1.y * c + s2.y * s - w * durch; seilP[k + 2] = a.z + sd.z * l * u + s1.z * c + s2.z * s; } } seilGeo.attributes.position.needsUpdate = true;
    }
    const zieleKaputt = () => { klang.leer(); return true; };
    function seilOrt(nurMitte) {
      A.blickHolen(); const von = o.kamera.position.clone(), b = A.blick.clone(), nah = Math.max(0, tmp.copy(p.pos).sub(von).dot(b)); von.addScaledVector(b, nah + .6); const q = V().crossVectors(b, hoch).normalize(), u = V().crossVectors(q, b);
      const pruef = (x, y) => { const d = b.clone().addScaledVector(q, x).addScaledVector(u, y).normalize(), e = von.clone().addScaledVector(d, d.y < -.10 ? W.seil.tief : W.seil.weit), f = o.trifft(von, e); if (f >= 1) return null; const z = von.clone().lerp(e, f); return z.distanceTo(p.pos) < 4 ? null : { ziel: z, b: d }; };
      let z = pruef(0, 0); if (!nurMitte) for (const r of [.05, .10, .17, .25]) { if (z) break; for (let i = 0; i < 10; i++) { const w = i * .628, k = pruef(Math.cos(w) * r, Math.sin(w) * r); if (k && (!z || k.ziel.y > z.ziel.y)) z = k; } } return z;
    }
    const schwerE = (e) => e.boss || e.typ && (e.typ.standfest || 0) > .5;
    function seil() {
      if (K.seil || K.rutsch || K.seilCd > 0 || K.salto) return true; if (o.gesperrt()) return true; let L = null;
      const e = A.ziele(1, W.seil.gegner, .965)[0]; if (e && sichtbar(e) && e.pos.distanceTo(p.pos) > 3.2) { L = { e, ziel: A.mitte(e), hinzu: schwerE(e) || !p.onGround }; K.zaehler.zug++; nimmZiel(e); }
      else { const z = seilOrt(); if (!z) { o.popup('Hier hält kein Seilpfeil'); return zieleKaputt(); } const ziel = z.ziel, b = z.b, auf = o.boden(ziel.x, ziel.z, ziel.y + .5), haus = o.dach ? o.dach(ziel.x + b.x * .7, ziel.z + b.z * .7) : null, amBoden = ziel.y < auf + .35 || haus !== null && ziel.y > haus - .3; if (amBoden && ziel.distanceTo(p.pos) < 7) return zieleKaputt();
        /* An einer Wand sucht sich der Pfeil die Dachkante darueber, wenn das Seil so weit reicht */
        let dach = null; if (!amBoden && haus !== null && haus > p.pos.y + .5 && V(ziel.x, haus, ziel.z).distanceTo(p.pos) < W.seil.weit * 1.1) { dach = haus; ziel.y = haus - .35; } L = { ziel, dach, amBoden, n: V(-b.x, 0, -b.z).normalize() };
        /* Vom Dach hinunter: Stab setzen und am Seil hinabrutschen */
        const dx = ziel.x - p.pos.x, dz = ziel.z - p.pos.z, w = Math.hypot(dx, dz), tief = p.pos.y - ziel.y; if (p.onGround && tief > 7 && w > 9 && tief / w < 2.6) { const P0 = V(p.pos.x, p.pos.y + 2.3, p.pos.z), P1 = V(ziel.x - dx / w * .4, ziel.y + (amBoden ? 1.9 : .6), ziel.z - dz / w * .4); if (o.trifft(V(P0.x, P0.y - 1.2, P0.z), V(P1.x, P1.y - .6, P1.z).lerp(P0, .03)) > .97 && o.trifft(P0, V().copy(P1).lerp(P0, .03)) > .97) L.rutsch = { P0, P1 }; }
        K.zaehler.seil++; nimmZiel(null, ziel); }
      K.seil = Object.assign(L, { t: 0, z: 'zielt', pos: V() }); K.seilCd = W.seil.cd; wendeZu(L.ziel); S1.schuss({ d: .06, eile: 3.2, halt: .18, fn: (h) => { if (K.seil !== L) return; L.z = 'hin'; L.t = 0; L.pos.copy(h); klang.seil(); klang.schuss(.5); } }); return true;
    }
    function flugAb() { K.flug = true; p.flug = true; p.state = 'air'; p.onGround = false; p.gleiten = false; p.attack = null; p.zip = null; p.luftDreh = null; p.luftSalto = 0; p.sturz = null; p.rollT = 0; p.jumps = 1; K.ein = 0; }
    function ende(land) { if (!K.flug) return; K.flug = false; p.flug = false; if (!land) p.state = 'air'; }
    K.ende = (l) => { K.seil = null; K.rutsch = null; K.salto = null; K.zieht = false; K.spann = 0; ende(l); };
    const handR = (z) => o.hand(z, 'R');
    function seilTakt(dt) {
      stab.visible = !!K.rutsch; const L = K.seil; if (K.rutsch) { const R = K.rutsch; stab.position.set(R.P0.x, R.P0.y - 2.3, R.P0.z); seilForm(R.P0, R.P1, R.l * .012 * Math.sin(Math.PI * klemm(R.s / R.l, .05, .95)), .02 * Math.max(0, 1 - R.t * 2), A.zeit); spitze.visible = true; spitze.position.copy(R.P1).addScaledVector(R.d, .1); spitze.quaternion.setFromUnitVectors(hoch, R.d); return; }
      if (!L) { seilNetz.visible = spitze.visible = false; return; } L.t += dt; if (L.e) { if (!A.lebt(L.e)) { if (K.flug) ende(false); K.seil = null; return; } L.ziel.copy(A.mitte(L.e)); }
      if (L.z === 'zielt') { seilNetz.visible = spitze.visible = false; if (L.t > .7) { L.z = 'hin'; L.t = 0; griff(L.pos); klang.seil(); } return; }
      const h = L.z === 'hin' && L.t < .1 ? griff(V()) : handR(V());
      if (L.z === 'hin') { const d = tmp.copy(L.ziel).sub(L.pos), l = d.length(), s = 120 * dt; if (l <= s) { L.pos.copy(L.ziel); L.z = 'zieht'; L.t = 0; klang.steckt(); A.spritzer(L.pos, 6, 4, .03); if (L.rutsch) { rutschAb(L); return; } if (L.e) { o.brichAb(L.e); L.e.betaeubtT = Math.max(L.e.betaeubtT || 0, L.e.boss ? .5 : 1.1); } if (!L.e || L.hinzu) { flugAb(); p.vel.lerp(tmp.copy(L.ziel).sub(p.pos).normalize().multiplyScalar(14), .7); if (p.vel.y < 3 && L.ziel.y > p.pos.y - 1) p.vel.y = 3; } } else L.pos.addScaledVector(d, s / l); }
      else if (L.e && !L.hinzu) { const e = L.e, d = vorn(e); if (d.l < 2.1 || L.t > 1.3) { e.vel.set(0, 0, 0); e.staggerT = Math.max(e.staggerT || 0, 1.3); K.seil = null; klang.fang(); return; } const k = 23; e.vel.x = -d.x / d.l * k; e.vel.z = -d.z / d.l * k; if (L.t < .1) e.vel.y = 3.2; e.staggerT = Math.max(e.staggerT || 0, .4); L.pos.copy(A.mitte(e)); }
      else { if (L.e) L.pos.copy(L.ziel); if (L.t > 4 || !K.flug) { K.seil = null; if (K.flug) ende(false); return; } }
      const l = h.distanceTo(L.pos); seilForm(h, L.pos, L.z === 'hin' ? l * .05 : 0, L.z === 'hin' ? .16 : .10 * Math.max(0, 1 - L.t * 5), A.zeit); spitze.visible = l > .1; spitze.position.copy(L.pos).addScaledVector(sd, .1); spitze.quaternion.setFromUnitVectors(hoch, sd);
    }
    /* ---- Am Seil hinab ---- */
    function rutschAb(L) { const { P0, P1 } = L.rutsch, d = V().copy(P1).sub(P0), l = d.length(); d.multiplyScalar(1 / l); K.seil = null; K.rutsch = { P0, P1, d, l, s: .3, v: 5, t: 0, steil: -d.y }; K.zaehler.rutsch = (K.zaehler.rutsch || 0) + 1; flugAb(); p.facing = Math.atan2(d.x, d.z); klang.fang(); }
    function rutschSchritt(dt) {
      const R = K.rutsch; R.t += dt; R.v = Math.min(31, R.v + (7 + 20 * R.steil) * dt); const br = (R.l - R.s) < 9 ? klemm((R.l - R.s) / 9, .32, 1) : 1; R.s += R.v * br * dt; const u = klemm(R.s / R.l, 0, 1), z = tmp.copy(R.P0).addScaledVector(R.d, R.s); z.y -= 2.18 + R.l * .012 * Math.sin(Math.PI * u); const vor = p.pos.clone(); p.vel.copy(z).sub(p.pos).multiplyScalar(1 / Math.max(dt, .001)); if (p.vel.length() > 46) p.vel.setLength(46); A.bewege(dt, R.t < .3);
      if (Math.random() < .6) { const h = handR(V()); A.funke(h.add(tmp2.set(0, .12, 0)), tmp2.set(-R.d.x * 4 + zu(), 1.2, -R.d.z * 4 + zu()), .035, .3, [1, .85, .5]); } if ((R.takt = (R.takt || 0) - dt) <= 0) { R.takt = .14; S.noise(.16, .035, 2600 + R.v * 40); }
      if (u >= 1 || p.onGround && R.t > .35 || R.t > 9 || R.t > .4 && p.pos.distanceTo(vor) < .02) { K.rutsch = null; const v = Math.min(R.v * br, 13), boden = p.onGround; ende(boden); p.vel.set(R.d.x * v, boden ? 0 : 2.6, R.d.z * v); if (boden) { p.state = 'ground'; o.landeBild(); } p.jumps = 0; return false; }
      p.facing = Math.atan2(R.d.x, R.d.z); p.state = 'air'; p.anim = 'idle'; A.uhren(dt); return true;
    }
    K.schritt = function (dt) {
      if (!K.flug) return false; if (!an() || o.gesperrt()) { K.ende(false); return false; } K.ein = Math.min(1, K.ein + dt / .12); if (K.rutsch) return rutschSchritt(dt);
      if (K.salto && K.salto.hin > 0) { const s = K.salto, d = vorn(s.e); s.hin -= dt; const v = klemm((d.l - .95) / Math.max(.03, s.hin), 0, 26); p.vel.set(d.x / d.l * v, .6, d.z / d.l * v); A.bewege(dt, true); p.facing = Math.atan2(d.x, d.z); if (d.l < 1.2 || s.hin <= 0) abstoss(s.e); p.state = 'air'; p.anim = 'idle'; A.uhren(dt); return true; }
      if (K.salto) { const s = K.salto; s.t += dt; const ab = s.art === 'absprung'; p.vel.y -= (ab && s.t > .30 && s.t < .95 ? 10 : 22) * dt; const r = A.bewege(dt, true); p.iFrames = Math.max(p.iFrames || 0, .12);
        if (ab && s.n < (s.salve?3:2) && s.t > .30 + s.n*.145 && !S1.auftrag && A.lebt(s.e)) { s.n++; nimmZiel(s.e); S1.zwinge(); S1.schuss({ d: s.n > 1 ? .14 : .07, eile: 3, kant: s.n > 1 ? -.5 : .5, fn: (h) => { if (!A.lebt(s.e)) return; pfeil(h, A.mitte(s.e), { art: naechsterArt(), dmg: s.salve ? 17 : 19, fall: 0, tempo: 84 }); K.zaehler.schuss++; klang.schuss(.5); } }); }
        if (s.t > .12 && r === 'boden' || s.t > 1.9) { K.salto = null; ende(r === 'boden'); if (r === 'boden') { p.state = 'ground'; p.onGround = true; p.vel.multiplyScalar(.25); p.vel.y = 0; o.landeBild(); } return false; } p.state = 'air'; p.anim = 'idle'; A.uhren(dt); return true; }
      const L = K.seil; if (!L || L.z !== 'zieht' || L.e && !L.hinzu) { if (!L) ende(false); return K.flug; }
      const ziel = tmp.copy(L.ziel), auf = L.dach !== null && L.dach !== undefined; if (L.e) { ziel.y -= .5; } else { ziel.addScaledVector(L.n, L.aus || .55); ziel.y = auf ? L.dach + .9 : L.amBoden ? L.ziel.y + .5 : L.ziel.y - .9; } const d = ziel.sub(p.pos), l = d.length(), t = W.seil.tempo * klemm(L.t / .22 + .30, .35, 1) * (L.amBoden ? klemm(l / 9, .4, 1) : 1); d.multiplyScalar(1 / (l || 1)); p.vel.lerp(tmp2.copy(d).multiplyScalar(t), 1 - Math.exp(-dt * 13)); p.facing = Math.atan2(L.ziel.x - p.pos.x, L.ziel.z - p.pos.z); L.pos.copy(L.ziel);
      const vor = p.pos.distanceTo(L.ziel); A.bewege(dt, true); if (L.e && p.pos.distanceTo(L.e.pos) < 2.3) { const e = L.e; K.seil = null; K.salto = { t: 0, art: 'absprung', e, n: 0, salve: p.comboTimer>0 && p.combo>=2, hin: 0 }; abstoss(e); return true; }
      L.stau = p.pos.distanceTo(L.ziel) > vor - .02 ? (L.stau || 0) + dt : 0; if (L.stau > .05 && auf) L.aus = Math.min(2.4, (L.aus || .55) + dt * 9); if (L.stau > .45 && l >= 3.5) { K.seil = null; ende(false); p.vel.set(L.n ? L.n.x * 3 : 0, 8.5, L.n ? L.n.z * 3 : 0); p.jumps = 0; return false; }
      if (l < 1.5 || auf && p.pos.y > L.dach + .25 || L.t > .4 && L.stau > .12 && l < 3.5) { K.seil = null; const am = p.onGround; ende(am && L.amBoden); if (L.amBoden) { p.vel.set(d.x * 8, am ? 0 : 1, d.z * 8); if (am) { p.state = 'ground'; o.landeBild(); } } else if (auf) { p.vel.set(-L.n.x * 7, 6.4, -L.n.z * 7); if (p.pos.y < L.dach) p.pos.y = L.dach + .05; o.hieb('frontflip', .62); } else p.vel.set(L.n.x * 2, 7.5, L.n.z * 2); p.jumps = 0; klang.fang(); return false; }
      p.state = 'air'; p.anim = 'idle'; p.wallInfo = null; A.uhren(dt); return true;
    };
    /* Leertaste am Seil: loslassen und den Schwung mitnehmen */
    function abspringen() { if (!K.flug || !(K.seil || K.rutsch)) return; const R = K.rutsch; K.seil = null; K.rutsch = null; ende(false); if (R) p.vel.copy(R.d).multiplyScalar(Math.min(R.v, 24)); p.vel.y = Math.max(p.vel.y * .45, 0) + 8.2; p.jumps = 0; klang.fang(); K.zaehler.absprung = (K.zaehler.absprung || 0) + 1; }
    const P0 = {};
    K.pose = function (v) {
      if (!v || !v.marionette || !v.knochen) return; const s = Math.sin(A.zeit * 3);
      if (K.rutsch) { const n = -.35 * klemm(K.rutsch.v / 26, 0, 1); Object.assign(P0, { h: [.04, 0, .95, n, 0, 0], s: [.05, 0, 0], kopf: [-.12, 0], hl: [.05, .23, 2.12], hr: [.05, -.23, 2.12], fl: [.34, .10, .34 + .03 * s, .6], fr: [.14, -.11, .24, 1.1], b: .8 }); }
      else if (K.salto && K.salto.hin > 0) Object.assign(P0, { h: [0, 0, .92, -.75, 0, 0], s: [.35, 0, 0], kopf: [.3, 0], hl: [-.10, .42, 1.30], hr: [-.05, -.44, 1.25], fl: [.56, .09, .62, -.3], fr: [.56, -.09, .56, -.3], b: 1 });
      else if (K.salto) { const ab = K.salto.art === 'absprung', T_ = ab ? .42 : .62, u = klemm(K.salto.t / T_, 0, 1), e = Math.sin(u * Math.PI); if (u >= 1 && ab) Object.assign(P0, { h: [0, 0, .98, -.10, 0, 0], s: [0, 0, 0], kopf: [.1, 0], hl: [.40, .20, 1.35], hr: [.10, -.30, 1.25], fl: [.30, .12, .40, .6], fr: [-.16, -.14, .22, 1.2], b: 1 }); else Object.assign(P0, { h: [0, .05 * e, .95, -u * Math.PI * 2 * (u < 1 ? 1 : 0), 0, 0], s: [.35 * e, 0, 0], kopf: [.2 * e, 0], hl: [.36, .22, 1.05 + .2 * e], hr: [.34, -.22, 1.05 + .2 * e], fl: [.18 * e, .12, .10 + .42 * e, .8], fr: [.10 * e, -.12, .08 + .44 * e, .9], b: 1 }); }
      else { const L = K.seil, d = L ? tmp.copy(L.ziel).sub(p.pos).normalize() : tmp.set(0, 1, 0), w = Math.hypot(d.x, d.z); Object.assign(P0, { h: [0, 0, .95, .15 + .55 * w, -.25, 0], s: [-.10, -.10, 0], kopf: [-.25 * Math.max(0, d.y) - .1, .2], hl: [-.24, .38, .98], hr: [.12 + .62 * w, -.10, 1.42 + .62 * d.y], fl: [-.18, .11, .22 + .02 * s, .9], fr: [-.46, -.10, .42, 1.5], b: .4 }); }
      A.haltung(v, P0, K.ein);
    };

    /* ======================= Pfeilhagel ======================= */
    function hagel() {
      if (K.hagel) return true; if (K.hagelCd > 0) { klang.leer(); o.popup('Pfeilhagel lädt noch ' + Math.ceil(K.hagelCd) + ' s'); return true; }
      if (o.innen && o.innen()) { o.popup('Dafür braucht es freien Himmel'); return true; } const z = A.ziel(48, .93), y = o.boden(z.ort.x, z.ort.z, z.ort.y + .6); K.hagel = { t: 0, n: 0, ort: V(z.ort.x, y, z.ort.z) }; K.hagelCd = W.hagel.cd; K.zaehler.hagel++;
      /* Drei Garben schraeg in den Himmel */
      const oben = V(p.pos.x + (z.ort.x - p.pos.x) * .3, p.pos.y + 14, p.pos.z + (z.ort.z - p.pos.z) * .3); wendeZu(z.ort); let n = 0; const garbe = () => { nimmZiel(null, oben); S1.schuss({ d: n ? .09 : .16, eile: 2.1, kant: .15, halt: .4, fn: (a) => { for (let i = 0; i < 4; i++) pfeil(a, tmp.copy(oben).add(tmp2.set(zu() * 1.6, zu(), zu() * 1.6)).clone(), { art: 'hagel', dmg: 0, tempo: 60, treffer: () => {} }); klang.schuss(1); if (++n < 3) garbe(); } }); }; garbe(); return true;
    }
    function hagelTakt(dt) {
      const H = K.hagel; if (!H) return; H.t += dt; if (H.t < .95) { if (Math.random() < .3) A.welle(H.ort, W.hagel.weit * 1.9, .5); return; } const soll = Math.min(W.hagel.zahl, Math.floor((H.t - .95) / W.hagel.dauer * W.hagel.zahl) + 1);
      while (H.n < soll) { H.n++; const l = G.filter((e) => A.lebt(e) && Math.hypot(e.pos.x - H.ort.x, e.pos.z - H.ort.z) < W.hagel.weit), e = l.length && Math.random() < .62 ? l[Math.floor(Math.random() * l.length)] : null, w = Math.random() * 6.28, r = Math.sqrt(Math.random()) * W.hagel.weit, x = e ? e.pos.x : H.ort.x + Math.cos(w) * r, z = e ? e.pos.z : H.ort.z + Math.sin(w) * r; pfeil(V(x - 3 + zu(), H.ort.y + 24, z + 2 + zu()), V(x, H.ort.y + .8, z), { art: H.n % 4 ? 'hagel' : 'funke', dmg: W.hagel.dmg, tempo: 58, fall: 0 }); if (H.n % 3 === 0) klang.sirr(); } if (H.t > W.hagel.dauer + 1.2) K.hagel = null;
    }

    /* ======================= Rauchsprung ======================= */
    function rauchSprung() {
      if (o.zu()) return true; if (K.rauchCd > 0 || K.flug) { klang.leer(); return true; } K.rauchCd = W.rauch.cd; const b = V(p.pos.x, p.pos.y, p.pos.z), n = A.flaeche(V(b.x, b.y + .8, b.z), 4.6, W.rauch.dmg, 12, 5.5); if (n) { klang.tritt(); o.ruck(.12); o.halt(.04); K.zaehler.treffer += n; }
      wolkeSetzen(b, W.rauch.weit, W.rauch.dauer); const d = o.eingabe(), x = d ? d.x : -Math.sin(p.facing), z = d ? d.z : -Math.cos(p.facing); if (d) p.facing = Math.atan2(-d.x, -d.z); p.iFrames = Math.max(p.iFrames || 0, .8); if (o.gesperrt()) { /* drinnen: ein weiter Satz zurueck statt des Saltos */ p.vel.set(x * 9, 5.5, z * 9); p.state = 'air'; p.onGround = false; return true; } flugAb(); K.salto = { t: 0 }; p.vel.set(x * 10.5, 7.2, z * 10.5); p.iFrames = Math.max(p.iFrames || 0, .8); return true;
    }

    /* ======================= Kampf =======================
       Kein Faustschlag: alles geht vom Bogen aus. angriff() entscheidet nach
       Abstand; dicht dran laeuft die gewohnte Schlagfolge mit eigenen Bildern. */
    let fernCd = 0, luftCd = 0, puffer = 0, kette = 0, ketteT = 0, sprungCd = 0, imStil = false; K.bolaCd = 0; K.luftZahl = 0; K.schwebe = 1.6;
    const nahZiel = (weit) => { let b = null, bd = weit; const ei = o.eingabe(), kb = A.blickHolen(), kl = Math.hypot(kb.x, kb.z) || 1, fx = ei ? ei.x : Math.sin(p.facing), fz = ei ? ei.z : Math.cos(p.facing); for (const e of G) { if (!A.lebt(e) || e.anWand || Math.abs(e.pos.y - p.pos.y) > 1.5) continue; const d = vorn(e), v = Math.max((d.x * fx + d.z * fz) / d.l, ei ? -1 : (d.x * kb.x + d.z * kb.z) / d.l / kl); if (d.l > weit || v < (d.l < 1.5 ? -.9 : -.1)) continue; const w = d.l - v * .4; if (w < bd) { bd = w; b = e; } } return b; };
    /* Ein schneller Schuss auf ein oder mehrere Ziele */
    function schnell(l, w) {
      const e = l[0] || null, z = e ? null : A.ziel(W.schuss.weit, .955); nimmZiel(e, z && z.ort); wendeZu(K.zielOrt); const fest = K.zielOrt.clone();
      S1.schuss({ d: w.d || .08, kant: w.kant, halt: .36, eile: w.eile || 1.5, fn: (a) => { const n = w.n || 1, art = naechsterArt(); for (let i = 0; i < n; i++) { const q = l[i % Math.max(1, l.length)], m = q && A.lebt(q) ? A.mitte(q) : fest.clone(); if (i >= l.length) { const s = (i - (n - 1) / 2) * (w.streu || .5), r = tmp.copy(m).sub(a); m.x += -r.z / (r.length() || 1) * s; m.z += r.x / (r.length() || 1) * s; } pfeil(a, m, Object.assign({ art: i ? 'normal' : art, dmg: 15, fall: 1.2, tempo: 86 }, w.p)); K.zaehler.schuss++; } klang.schuss(w.laut || .4); if (w.ruck) o.ruck(w.ruck); if (w.dann) w.dann(a); } });
    }
    const imBlick = (n, weit, min) => A.ziele(n, weit, min).filter(sichtbar);
    function fern() {
      if (fernCd > 0) { if (fernCd < .24) puffer = .26; return true; } puffer = 0; if (ketteT <= 0) kette = 0; const s = kette % 3, l = imBlick(2, 46, .80); kette++; ketteT = 1.25; K.zaehler.schnell = (K.zaehler.schnell || 0) + 1;
      if (s < 2) { fernCd = .33; schnell(l.slice(0, 1), { d: .07, kant: s ? -.42 : .25 }); } else { fernCd = .52; K.zaehler.doppel = (K.zaehler.doppel || 0) + 1; schnell(l, { d: .16, n: 2, kant: .95, laut: .8, ruck: .05, p: { dmg: 18 } }); } return true;
    }
    function faecher() { if (fernCd > 0) return true; const l = imBlick(3, 40, .72); fernCd = .78; K.zaehler.dreifach = (K.zaehler.dreifach || 0) + 1; schnell(l, { d: .20, n: 3, kant: 1.38, streu: 1.5, laut: 1, ruck: .07, p: { dmg: 15 } }); return true; }
    /* In der Luft: schweben und schiessen; gegen einen hochgeworfenen Gegner eine Luftkombo aus Pfeilen */
    function luftschuss(type) {
      if (luftCd > 0) return true; const d = p.duell, e = d && A.lebt(d.e) ? d.e : null, l = e ? [e] : imBlick(1, 46, .72); if (!l.length && p.vel.y < -14) return true; luftCd = .27; K.luftZahl++; if (K.luftZahl < 6 || e) p.vel.y = Math.max(p.vel.y, e ? 3.6 : 2.2); K.zaehler.luft = (K.zaehler.luft || 0) + 1;
      if (e) { d.rest = Math.max(d.rest, .9); d.n = (d.n || 0) + 1; e.staggerT = Math.max(e.staggerT || 0, 1); e.inDerLuft = Math.max(e.inDerLuft || 0, .9); const hart = type === 'kick' || d.n >= 4; schnell(l, { d: hart ? .13 : .05, eile: 3, kant: d.n % 2 ? .5 : -.5, laut: hart ? 1 : .4, p: hart ? { dmg: 34, fall: 0, treffer: (q, ort) => { A.schaden(q, 34, 'kick'); A.kugel(ort, 1.6, .9); A.spritzer(ort, 14, 8); o.kombo(); o.halt(.06); o.ruck(.2); klang.treffer(40); q.vel.set(0, -24, 0); q.inDerLuft = 0; if (p.duell) p.duell.rest = .05; } } : { dmg: 13, fall: 0, treffer: (q, ort) => { A.schaden(q, 13, 'punch'); A.kugel(ort, .8, .6); A.spritzer(ort, 7, 5); o.kombo(); klang.treffer(15); q.vel.y = Math.max(q.vel.y, 4.6); } } }); return true; }
      schnell(l, { d: .06, eile: 2.8, kant: K.luftZahl % 2 ? .35 : -.35, p: { dmg: 16, fall: 0 } }); return true;
    }
    /* Vom Gegner abstossen, Salto, nach zwei Treffern kommt ein dritter Pfeil */
    function absprung(e) {
      if (sprungCd > 0 || o.gesperrt()) return false; sprungCd = .9; const d = vorn(e); p.facing = Math.atan2(d.x, d.z); nimmZiel(e); flugAb(); K.salto = { t: 0, art: 'absprung', e, n: 0, salve: p.comboTimer>0 && p.combo>=2, hin: d.l > 1.3 ? .15 : 0 }; p.iFrames = Math.max(p.iFrames || 0, .8); klang.wusch(); K.zaehler.absprungschuss = (K.zaehler.absprungschuss || 0) + 1; if (!K.salto.hin) abstoss(e); return true;
    }
    function abstoss(e) {
      const d = vorn(e), x = d.x / d.l, z = d.z / d.l, s = K.salto; if (s) { s.hin = 0; s.t = 0; K.ein = 1; } p.facing = Math.atan2(x, z); if (A.lebt(e) && d.l < 2.2) { o.brichAb(e); A.schaden(e, 16, 'kick'); if (!e.dead) A.stosse(e, x, z, 7.5, 2.4); e.staggerT = Math.max(e.staggerT || 0, e.boss ? .7 : 1.1); const m = A.mitte(e); A.kugel(m, 1, .7); A.spritzer(m, 9, 6); klang.tritt(); o.halt(.055); o.ruck(.16); o.kombo(); } p.vel.set(-x * 7.6, 8.4, -z * 7.6);
    }
    /* ---- Fesselpfeil: ein Seil wickelt sich um den Gegner ---- */
    const fesseln = []; for (let i = 0; i < 4; i++) { const q = new T.Group(); for (let k = 0; k < 3; k++) { const m = new T.Mesh(new T.TorusGeometry(.33, .017, 5, 22), new T.MeshBasicMaterial({ color: 0xc8dca0 })); m.rotation.set(Math.PI / 2 + (k - 1) * .16, (k - 1) * .12, 0); m.position.y = (k - 1) * .17; q.add(m); } const k = new T.Mesh(new T.SphereGeometry(.05, 8, 6), leucht); k.position.set(.33, .02, 0); q.add(k); q.visible = false; g.add(q); fesseln.push({ q, e: null, t: 0 }); }
    function fessle(e, ort) { if (!A.lebt(e)) return; const f = fesseln.find((q) => !q.e) || fesseln[0]; o.brichAb(e); f.e = e; f.t = f.d = e.boss ? 1.1 : W.bola.dauer; e.betaeubtT = Math.max(e.betaeubtT || 0, f.d); e.staggerT = Math.max(e.staggerT || 0, e.boss ? .7 : 1); e.vel.set(0, 0, 0); A.kugel(ort, 1.1, .7); A.schaden(e, 9, 'punch'); klang.fang(); klang.steckt(); K.zaehler.fessel = (K.zaehler.fessel || 0) + 1; }
    function fesselTakt(dt) { for (const f of fesseln) { if (!f.e) { f.q.visible = false; continue; } f.t -= dt; if (f.t <= 0 || !A.lebt(f.e) || G.indexOf(f.e) < 0) { f.e = null; f.q.visible = false; continue; } const gr = (f.e.typ && f.e.typ.groesse) || 1, u = klemm((f.d - f.t) / .22, 0, 1); f.q.visible = !!(f.e.visual && f.e.visual.root.visible); f.q.position.set(f.e.pos.x, f.e.pos.y + 1.12 * gr, f.e.pos.z); f.q.scale.setScalar(gr * (2.2 - 1.2 * u)); f.q.rotation.y += dt * (16 * (1 - u) + .3); if (!f.e.boss && f.t > .2) { f.e.vel.x *= .8; f.e.vel.z *= .8; } } }
    function bola() { if (K.bolaCd > 0) { klang.leer(); return true; } const e = imBlick(1, 42, .80)[0]; if (!e) { o.popup('Kein Ziel für den Fesselpfeil'); return zieleKaputt(); } K.bolaCd = W.bola.cd; fernCd = Math.max(fernCd, .3); schnell([e], { d: .14, kant: .65, laut: .7, p: { art: 'normal', dmg: 0, fall: 1, tempo: 66, treffer: (q, ort) => fessle(q, ort) } }); return true; }
    /* Nach dem Ausweichen: aus der Drehung in den Gegner */
    function konter(e) { p.konterT = 0; p.konterZiel = null; p.iFrames = Math.max(p.iFrames || 0, .5); fernCd = .4; S1.zwinge(); o.zeitlupe(.28); o.popup('Konterschuss!'); K.zaehler.konter = (K.zaehler.konter || 0) + 1; schnell([e], { d: .09, eile: 3, kant: .7, laut: 1, ruck: .14, p: { dmg: 46, fall: 0, durch: 1, tempo: 95 } }); return true; }
    function angriff(type) {
      if (o.zu() || p.haeltGegner || p.state === 'climb' || p.dead) return false; if (K.meister) return true; if (K.flug) { if (K.salto && K.salto.art !== 'absprung') luftschuss(type); return true; } if (p.attack && p.attack.stil && !(type==='kick' && p.attack.hitDone)) return false;
      if (p.konterT > 0 && A.lebt(p.konterZiel) && p.konterZiel.pos.distanceTo(p.pos) < 5 && p.onGround) return konter(p.konterZiel); if (!p.onGround) return luftschuss(type);
      const e = nahZiel(type === 'uppercut' ? 3.1 : 3.3); if (type === 'kick') { if (!e) return faecher(); return absprung(e); } if (type === 'uppercut') return e ? false : bola(); if (e) return false; return fern();
    }

    /* ---- Dicht dran: eigene Bilder fuer jeden Schlag ----
       Haltungen wie in film.js: [vor, links, hoch], b: 1 heisst am Koerper gemessen.
       t laeuft von 0 bis 1 durch den Schlag, 'treff' in game.js sagt, wann er sitzt. */
    const ST = { h: [0, 0, .86, .04, -.35, 0], s: [.08, -.2, 0], kopf: [0, .35], hl: [.42, .12, 1.16], hr: [.16, -.24, 1.12], fl: [.25, .14, .1, 0], fr: [-.27, -.17, .11, .25], b: 0, d: 0 }, H_ = (w) => Object.assign({}, ST, w), PI = Math.PI;
    const BILD = {
      hieb: [[0, ST], [.22, H_({ h: [-.05, 0, .84, .06, -.75, 0], s: [.10, -.50, 0], kopf: [0, .85], hl: [.16, -.34, 1.10], hr: [-.30, -.34, 1.00] })], [.47, H_({ h: [.12, 0, .79, .16, .20, 0], s: [.14, .25, 0], kopf: [0, -.25], hl: [.68, .06, 1.36], hr: [-.34, -.34, .98], fl: [.42, .15, .1, 0], fr: [-.34, -.18, .13, .55] }), 'in'], [.64, H_({ h: [.12, 0, .81, .12, .60, 0], s: [.10, .55, 0], kopf: [0, -.7], hl: [.26, .70, 1.34], hr: [-.22, -.38, 1.00], fl: [.42, .15, .1, 0], fr: [-.34, -.18, .13, .5] }), 'aus'], [1, H_({ hl: [.36, .34, 1.16] })]],
      rueckhand: [[0, H_({ hl: [.30, .50, 1.25] })], [.20, H_({ h: [-.03, 0, .82, .05, .60, 0], s: [.05, .50, 0], kopf: [0, -.7], hl: [.04, .66, 1.52], hr: [.24, -.18, 1.14] })], [.47, H_({ h: [.12, 0, .78, .18, -.25, 0], s: [.16, -.25, 0], kopf: [0, .3], hl: [.68, -.04, 1.28], hr: [-.10, -.42, 1.04], fl: [.40, .15, .1, 0], fr: [-.34, -.18, .13, .55] }), 'in'], [.62, H_({ h: [.10, 0, .78, .16, -.70, 0], s: [.14, -.55, 0], kopf: [0, .8], hl: [.30, -.44, 1.02], hr: [-.28, -.42, 1.00], fl: [.40, .15, .1, 0], fr: [-.34, -.18, .13, .5] }), 'aus'], [1, ST]],
      stich: [[0, ST], [.26, H_({ h: [-.04, 0, .90, -.08, -.55, 0], s: [-.10, -.40, 0], kopf: [.05, .6], hl: [.46, .24, 1.18], hr: [-.02, -.32, 1.78], fl: [.18, .14, .1, 0] })], [.56, H_({ h: [.16, 0, .77, .30, .30, 0], s: [.32, .35, 0], kopf: [-.1, -.3], hl: [.04, .50, 1.00], hr: [.64, .02, 1.20], fl: [.44, .15, .1, 0], fr: [-.36, -.18, .14, .65] }), 'in'], [.72, H_({ h: [.14, 0, .79, .24, .25, 0], s: [.25, .30, 0], hl: [.06, .48, 1.02], hr: [.50, -.10, 1.14], fl: [.42, .15, .1, 0], fr: [-.34, -.18, .13, .5] })], [1, ST]],
      kern: [[0, ST], [.24, H_({ h: [-.05, 0, .77, .02, -.40, 0], s: [.05, -.2, 0], fl: [.36, .15, .1, 0], fr: [-.36, -.18, .11, .2] })], [.68, H_({ h: [-.02, 0, .76, .03, -.40, 0], s: [.05, -.2, 0], fl: [.38, .15, .1, 0], fr: [-.36, -.18, .11, .2] })], [.80, H_({ h: [-.16, 0, .78, -.06, -.40, 0], s: [-.05, -.2, 0], fl: [.34, .15, .1, 0], fr: [-.40, -.18, .11, .1] }), 'aus'], [1, ST]],
      steil: [[0, ST], [.18, H_({ h: [.04, 0, .58, .05, -.40, 0], s: [.05, -.2, 0], fl: [.38, .17, .1, 0], fr: [-.36, -.20, .13, .8] })], [.40, H_({ h: [.02, 0, .60, -.02, -.40, 0], s: [-.05, -.2, 0], fl: [.38, .17, .1, 0], fr: [-.36, -.20, .13, .8] })], [1, H_({ h: [0, 0, .80, 0, -.35, 0] })]],
      dreh: [[0, ST], [.18, H_({ d: -.9, h: [0, 0, .74, .10, -.4, 0], s: [.10, -.4, 0], kopf: [0, .6], hl: [.20, -.30, 1.05], hr: [-.20, -.34, 1.00] })], [.50, H_({ d: PI * .95, h: [0, 0, .70, .10, .2, 0], s: [.08, .2, 0], kopf: [0, 0], hl: [.12, .78, 1.10], hr: [-.10, -.60, 1.05], fl: [.24, .26, .1, 0], fr: [-.22, -.26, .11, .2] }), 'gerade'], [.80, H_({ d: PI * 2, h: [0, 0, .74, .06, .2, 0], hl: [.36, .52, 1.12], hr: [-.05, -.40, 1.02] }), 'aus'], [1, H_({ d: PI * 2 })]]
    };
    const NAH = [{ art: 'hook', ziel: .30, arm: 'L', reich: 1.08, bogen: true, bild: 'hieb' }, { art: 'hook2', ziel: .30, arm: 'L', reich: 1.08, bogen: true, bild: 'rueckhand' }, { art: 'punch', ziel: .30, arm: 'R', reich: 1.0, stich: true, bild: 'stich' }, { art: 'punch3', ziel: .52, arm: 'R', reich: 1.62, schuss: true, finisher: true, bild: 'kern' }];
    const ZU = { hook: 'hieb', hook2: 'rueckhand', punch: 'stich', punch2: 'hieb', punch3: 'kern', spin_l: 'dreh', kick: 'dreh', uppercut: 'steil' };
    K.stil = { folge: NAH, kick: () => NAH[1] };
    const kurve = { in: (u) => u ** 2.1, aus: (u) => 1 - (1 - u) ** 3, gerade: (u) => u }; const lang = (w) => w * w * (3 - 2 * w);
    function haltungBei(L, t) { let i = 0; while (i < L.length - 2 && t >= L[i + 1][0]) i++; const a = L[i], b = L[i + 1], u = klemm((t - a[0]) / (b[0] - a[0]), 0, 1), k = (kurve[b[2]] || lang)(u), P = {}; for (const n of ['h', 's', 'kopf', 'hl', 'hr', 'fl', 'fr']) P[n] = a[1][n].map((x, j) => x + ((b[1][n][j] || 0) - x) * k); P.b = 0; P.d = a[1].d + (b[1].d - a[1].d) * k; P.k = P.kopf; return P; }
    let bildEin = 0, bildP = null, bildA = null;
    /* Legt das eigene Bild ueber den laufenden Schlag; sagt, was der Bogen dabei tut */
    function nahBild(dt, v) {
      const a = p.attack, zaehlt = a && a.amBoden !== false && !a.duell && p.onGround && !(a.tritt && a.tritt.vorlauf > 0) && !K.flug, n = zaehlt ? a.stil && a.stil.bild && a.art === a.stil.art ? a.stil.bild : ZU[a.art] : null;
      if (n) { if (bildA !== a) { bildA = a; a.bildN = n; if (n === 'kern' || n === 'steil') { S1.zwinge(); const e = a.tritt && a.tritt.ziel || p.ziel; if (e) nimmZiel(e); else nimmZiel(null, V(p.pos.x + Math.sin(p.facing) * 6, p.pos.y + 1.3, p.pos.z + Math.cos(p.facing) * 6)); a.geschossen = false; } else klang.wusch(); } bildP = haltungBei(BILD[n], a.t); bildEin = Math.min(1, bildEin + dt / .07); }
      else { bildEin = p.onGround && !K.flug && !(a && a.tritt) ? Math.max(0, bildEin - dt / .13) : 0; bildA = null; } if (bildEin <= 0 || !bildP || !v.marionette) return null; A.haltung(v, bildP, bildEin, p.facing + (n ? bildP.d : 0)); if (!n) return { frei: true };
      if (n === 'kern' || n === 'steil') { const tr = n === 'kern' ? .66 : .34; if (n === 'steil' && K.zielOrt) K.zielOrt.y = p.pos.y + 3.4; if (a.t >= tr && !a.geschossen) { a.geschossen = true; if (S1.los()) { klang.schuss(1); const h = griff(V()); A.kugel(h, 1.1, .8); if (!a.tritt || !a.tritt.ziel) pfeil(h, K.zielOrt, { dmg: 22, fall: 0 }); } } return { zielt: a.t < tr, spann: klemm((a.t - .04) / (tr - .12), 0, 1), beine: false, kant: n === 'steil' ? .1 : .55 }; }
      return { frei: true, dolch: n === 'stich' && a.t > .05 && a.t < .56 && !a.hitDone };
    }
    /* Ein Pfeil bleibt im Gegner stecken */
    function steckt(e, ort) { const P = frei(); Object.assign(P, { z: 'steckt', t: 0, an: e, art: 'normal', treffer: null }); P.pos.copy(ort); P.rel = ort.clone().sub(e.pos); P.v.copy(tmp.copy(ort).sub(p.pos)); P.v.y = -.5; P.q.visible = true; P.s.visible = false; P.q.scale.setScalar(1); P.q.position.copy(ort); P.q.quaternion.setFromUnitVectors(hoch, tmp.copy(P.v).normalize()); }
    K.trifft = function (e, art) {
      const a = p.attack; if (!o.ist() || A.eigen || imStil || !a || art !== 'punch' && art !== 'kick') return; const n = a.bildN || ZU[a.art], m = A.mitte(e), d = vorn(e); imStil = true; K.bogenT = 3;
      try {
        if (n === 'hieb' || n === 'rueckhand' || n === 'dreh') { A.spritzer(m, 8, 6, .035); A.kugel(m, .8, .55); klang.bogenschlag(); e.staggerT = Math.max(e.staggerT || 0, .55); o.ruck(.06); }
        else if (n === 'stich') { A.spritzer(m, 6, 4, .03); klang.steckt(); A.schaden(e, 6, 'punch'); steckt(e, tmp3.copy(m).addScaledVector(tmp2.set(d.x / d.l, 0, d.z / d.l), -.16).setY(m.y + .12)); }
        else if (n === 'kern') { a.geschossen = true; S1.los(); klang.schuss(1); klang.knall(.35); A.schaden(e, 24, 'kick'); A.kugel(m, 1.7, .9); A.spritzer(m, 16, 9, .05); A.stosse(e, d.x / d.l, d.z / d.l, 12.5, 4.5); if (!e.dead) steckt(e, tmp3.copy(m)); o.halt(.075); o.ruck(.2); K.zaehler.nahschuss = (K.zaehler.nahschuss || 0) + 1; }
        else if (n === 'steil') { a.geschossen = true; S1.los(); klang.schuss(1); A.kugel(m, 1.4, .8); A.spritzer(m, 12, 8, .05); steckt(e, tmp3.copy(m)); o.ruck(.14); }
      } finally { imStil = false; }
    };

    /* ======================= Tasten 1, 2, 3 ======================= */
    function salbe() { o.heilen(); K.rauchCd = K.seilCd = 0; for (let i = 0; i < 22; i++) { const w = i * .8; A.funke(tmp.set(p.pos.x + Math.cos(w) * .6, p.pos.y + i * .08, p.pos.z + Math.sin(w) * .6), tmp2.set(-Math.sin(w), 1, Math.cos(w)), .05, .7, null, false, 0); } }
    const meisterZiel = () => A.ziele(1, W.meister.weit, .80)[0] || o.wagenZiel && o.wagenZiel(60, .7);
    function meister() { const z = A.ziele(1, W.meister.weit, .80)[0], wg = !z && o.wagenZiel && o.wagenZiel(60, .7), ort = z ? A.mitte(z) : wg.ort.clone(); K.meister = { t: 0, e: z, wagen: wg && wg.c, ort }; K.zielOrt = ort.clone(); p.facing = Math.atan2(ort.x - p.pos.x, ort.z - p.pos.z); p.iFrames = Math.max(p.iFrames || 0, .8); klang.voll(); K.zaehler.spezial++; }
    function meisterTakt(dt) { const M = K.meister; if (!M) return; M.t += dt; if (S1.bereit()) M.u = (M.u || 0) + dt; K.bogenT = 2; if (M.e && A.lebt(M.e)) M.ort.copy(A.mitte(M.e)); else if (M.wagen && M.wagen.mesh) M.ort.copy(M.wagen.mesh.position).setY(M.wagen.mesh.position.y + .8); K.zielE = null; K.zielOrt.copy(M.ort); if ((M.u || 0) >= .42 || M.t > 1.4) { K.meister = null; K.spann = 0; const h = griff(V()); S1.los(); pfeil(h, M.ort, { art: 'meister', dmg: W.meister.dmg, durch: 9, tempo: 130, fall: 0 }); klang.schuss(1); klang.knall(.5); A.kugel(h, 1.1, .8); o.ruck(.2); o.halt(.05); } }
    K.fokus = [{ name: 'Kräutersalbe', kurz: 'Salbe', kosten: 1, nein: () => o.voll(), tun: salbe }, { name: 'Meisterschuss', kosten: 1, nein: () => K.meister ? 'Läuft schon' : meisterZiel() ? null : 'Kein Ziel im Blick', tun: meister }, { name: 'Sprengköpfe', kosten: 2, nein: () => K.spreng > 0 ? 'Noch ' + K.spreng + ' im Köcher' : null, tun: () => { K.spreng = W.spreng.zahl; K.zaehler.spezial++; o.popup('Die nächsten ' + K.spreng + ' Pfeile explodieren'); klang.voll(); } }];
    K.worte = [[/Stoppe es mit drei Treffern – Rammen zählt/, 'Drei Treffer mit Pfeilen (Q)'], [/ein Netz \(Q\) hält ihn fest/, 'ein voll gespannter Pfeil (Q halten) stoppt ihn'], [/Netz oder Schlag/, 'Pfeil oder Schlag'], [/Netz \(Q\)/g, 'Pfeil (Q)'], [/^🕸️ /, '🏹 '], [/an die Wand netzen/, 'mit dem Seilpfeil (E) heranziehen'], [/Flieg durch alle Ringe/, 'Zieh dich mit dem Seilpfeil (E) durch alle Ringe']];

    /* ======================= Klang ======================= */
    const klang = { schuss(u) { S.noise(.05, .10 + .10 * u, 2600); S.tone(180 + 90 * u, .13, 'triangle', .13, .35); S.noise(.18, .06, 0, { tp: 5200, bei: .03 }); }, treffer(d) { S.noise(.05, .16, 1700); S.tone(120, .12, 'square', .06 + d * .001, .5); }, steckt() { S.tone(230, .11, 'triangle', .07, .6); S.noise(.04, .06, 2200); }, voll() { S.tone(620, .09, 'sine', .05, 1.4); }, wusch() { S.noise(.16, .09, 900); }, bogenschlag() { S.noise(.05, .20, 1100); S.tone(210, .12, 'triangle', .12, .5); S.tone(96, .12, 'square', .08, .6); }, leer() { S.tone(140, .09, 'square', .04, .8); }, seil() { S.noise(.35, .08, 0, { tp: 3800 }); S.tone(260, .3, 'triangle', .06, 1.9); }, fang() { S.noise(.07, .09, 1900); }, rauch() { S.noise(.9, .16, 0, { tp: 900 }); S.noise(.08, .12, 1400); }, knall(l) { l = l || 1; if (S.ton && S.ton('knall', { v: .62 * l, rate: 1.12 })) return; S.noise(.07, .28 * l, 1300); S.noise(.6, .26 * l, 0, { tp: 420, bei: .01 }); S.tone(60, .5, 'sine', .24 * l, .5); }, schock() { S.tone(900, .25, 'sawtooth', .06, .2); S.noise(.2, .12, 3000); }, horch() { S.tone(480, .5, 'sine', .09, 1.6); S.tone(720, .6, 'sine', .05, 1.5, { bei: .12 }); }, sirr() { S.noise(.12, .05, 4200); }, tritt() { S.noise(.07, .2, 900); S.tone(90, .15, 'square', .12, .5); } };

    /* ======================= Der Bogen in der Hand =======================
       Sagt der Schuetzin (bogen.js), was sie gerade tut. */
    let gefahrT = 0; const C1 = {};
    function bogenTakt(dt, v) {
      if (K.bogenT > 0) K.bogenT -= dt; if (K.zielE) { if (A.lebt(K.zielE)) (K.zielOrt || (K.zielOrt = V())).copy(A.mitte(K.zielE)); else K.zielE = null; }
      if ((gefahrT -= dt) <= 0) { gefahrT = .3; K.gefahr = G.some((e) => A.lebt(e) && (e.state === 'chase' || e.target === 'player') && e.pos.distanceTo(p.pos) < 17); } if (K.gefahr && K.bogenT < 1.2) K.bogenT = 1.2; /* Im Kraeftemessen mit einem Boss braucht sie beide Haende: der Bogen bleibt auf dem Ruecken */ if (o.ringt && o.ringt()) { K.bogenT = 0; K.zieht = false; }
      const film = o.film && o.film(); if (film && film.an) { const C = film.bogen && film.bogen('held', dt, v); if (C) S1.bild(dt * (film.an.tempo || 1), v, C); else S1.aus(); return; }
      /* Hundert Pfeile (entfesselt310.js) fuehrt den Bogen selbst */
      if (K.fremd && v && v.knochen && v.root.visible) { const C = K.fremd, alt = S1.eile; S1.eile = C.schnell ? 6.5 : 1; if (C.los) S1.los(); S1.bild(C.dt, v, C); S1.eile = alt; K.bogenT = Math.max(K.bogenT, .6); return; }
      if (!v || !v.knochen || !v.root || !v.root.visible || o.zu()) { S1.aus(); return; } const nah = nahBild(dt, v); o.flussNach?.(v, dt); const schwebt = K.flug && !S1.auftrag && S1.halt <= .05, kletter = p.state === 'climb' || !!p.wandlauf, zielt = K.zieht || !!K.meister;
      for (const k in C1) delete C1[k]; Object.assign(C1, { yaw: p.facing, pos: p.pos, boden: p.onGround && !K.flug, bodenY: (x, z, y) => o.boden(x, z, y + .5), tempo: Math.hypot(p.vel.x, p.vel.z), ziel: K.zielOrt, zielt, spann: K.meister ? 1 : K.spann, kampf: K.bogenT > 0 && !kletter && !K.flug, inHand: K.bogenT > 0 && !kletter || K.flug, frei: schwebt, quer: !!K.rutsch, kant: K.meister ? .10 : undefined }); if (K.dachHalt > 0) { K.dachHalt -= dt; Object.assign(C1, { inHand: true, kampf: false, frei: true }); } if (nah) Object.assign(C1, nah, { inHand: true, kampf: false });
      if (K.flug && !schwebt) { C1.beine = false; }
      /* Laeuft sie quer zum Ziel, dreht sie sich weit genug mit */
      if ((zielt || S1.auftrag || S1.halt > .1) && K.zielOrt && !nah && (!K.flug || K.salto)) { const w = Math.atan2(K.zielOrt.x - p.pos.x, K.zielOrt.z - p.pos.z), d = Math.atan2(Math.sin(w - p.facing), Math.cos(w - p.facing)), g_ = 1.15; if (Math.abs(d) > g_) p.facing += (d - Math.sign(d) * g_) * (1 - Math.exp(-dt * 22)); }
      S1.bild(dt, v, C1); if (K.meister && S1.bogen.visible) { const h = S1.griff; if (Math.random() < .7) A.funke(tmp.copy(h).add(tmp2.set(zu() * .5, zu() * .6, zu() * .5)), tmp3.set(0, .5, 0), .05, .4, null, false, 0); }
    }
    K.vorher = () => { S1.vorher(); S2.vorher(); o.flussVor?.(); };
    /* Zielzeichen des Seilpfeils: nur wenn man ihn gerade brauchen koennte */
    let markeT = 0, markeZ = null; function markeTakt(dt) {
      if ((markeT -= dt) <= 0) { markeT = .12; markeZ = null; if (!K.seil && !K.rutsch && !K.salto && K.seilCd <= 0 && !K.gefahr && !o.gesperrt() && !p.dead && (!p.onGround || o.kam().neig < .02 || p.pos.y > 6)) { const z = seilOrt(true); if (z && z.ziel.distanceTo(p.pos) > 9 && z.ziel.y > .6) markeZ = z.ziel; } } marke.visible = !!markeZ; if (markeZ) { marke.position.copy(markeZ); marke.quaternion.copy(o.kamera.quaternion); marke.scale.setScalar(.011 * marke.position.distanceTo(o.kamera.position) + .03); }
    }

    /* ======================= Je Bild ======================= */
    A.wach = () => pfeile.some((P) => P.z !== 'frei') || wolken.length || K.helfer || !!K.hagel;
    K.takt = function (dt, v) {
      const da = o.ist(); for (const n of ['seilCd', 'hagelCd', 'rauchCd', 'bolaCd']) if (K[n] > 0) K[n] = Math.max(0, K[n] - dt); if (fernCd > 0) fernCd -= dt; if (luftCd > 0) luftCd -= dt; if (sprungCd > 0) sprungCd -= dt; if (ketteT > 0) ketteT -= dt; if (puffer > 0) { puffer -= dt; if (da && fernCd <= 0 && !o.zu() && p.onGround && !p.attack && !K.flug && an()) angriff('punch'); }
      if (!da) { if (K.flug) ende(false); K.zieht = false; K.seil = null; K.rutsch = null; K.salto = null; K.hagel = K.helfer ? K.hagel : null; K.meister = null; S1.aus(); }
      if (da) { spannTakt(dt); meisterTakt(dt); seilTakt(dt); markeTakt(dt); } else seilNetz.visible = spitze.visible = stab.visible = marke.visible = false; const sicht = A.takt(dt, da); if (!K.s2frisch) S2.aus(); K.s2frisch = false; if (!sicht) return; K.zielt = da && (K.zieht || !!K.meister);
      pfeilTakt(dt); wolkenTakt(dt); hagelTakt(dt); fesselTakt(dt); if (da) bogenTakt(dt, v);
    };
    K.aktion = function (n, a) {
      if (!o.ist() || p.dead) return false;
      switch (n) {
        case 'angriff': return angriff(a); case 'sprung': if (K.seil && K.flug || K.rutsch) { abspringen(); return true; } return K.flug; case 'schwung': p.keinHaltCd = Math.max(p.keinHaltCd || 0, .3); if (o.schwungKnopf() && !o.gesperrt()) seil(); return true;
        case 'netz': if (o.zu()) return true; if (!K.zieht && K.cd <= 0 && !K.meister && !K.flug) { K.zieht = true; K.spann = 0; K.taste = .05; klang.fang(); } else if (K.flug) luftschuss('punch'); return true;
        case 'zug': return seil(); case 'symbiont': return o.zu() ? true : hagel(); case 'griff': return rauchSprung(); case 'welle': return rauchSprung();
        case 'katapult': return true; case 'haken': if (o.zu() || p.state === 'climb') return false; if (!p.onGround) return luftschuss('punch'); return nahZiel(3.1) ? false : bola(); case 'ausweichen': return K.flug; case 'gleiten': case 'klettern': return true;
      } return false;
    };
    K.anzeige = () => [{ k: 'Q', n: K.spreng > 0 ? 'Spreng ' + K.spreng : K.zieht ? 'Spannt' : 'Pfeil', v: K.zieht ? K.spann : 1, an: K.zieht || K.spreng > 0 }, { k: 'E', n: 'Seilpfeil', v: 1 - K.seilCd / W.seil.cd, zu: K.seilCd > 0 }, { k: 'R', n: 'Fessel', v: 1 - K.bolaCd / W.bola.cd, zu: K.bolaCd > 0 }, { k: 'G', n: 'Rauch', v: 1 - K.rauchCd / W.rauch.cd, zu: K.rauchCd > 0 }, { k: 'T', n: 'Hagel', v: 1 - K.hagelCd / W.hagel.cd, zu: K.hagelCd > 0 }];
    K.knoepfe = { tSchwung: 'Seil', tNetz: 'Pfeil', tZip: 'Seilpfeil', tWurf: 'Rauch', tSymbiont: 'Hagel', tKatapult: '–', tGleiten: '–' };
    K.hilfe = [['Klick', 'Schnellschüsse, jeder dritte doppelt. Dicht dran: Bogenhiebe, Pfeilstich, Schuss aus nächster Nähe'], ['F', 'auf Abstand drei Pfeile als Fächer, dicht dran Absprungschuss'], ['R', 'auf Abstand Fesselpfeil, dicht dran Steilschuss nach oben'], ['Klick in der Luft', 'schweben und schießen'], ['Q', 'Pfeil, halten: Bogen voll spannen'], ['E / rechte Maustaste', 'Seilpfeil: hinauf, vom Dach am Seil hinab, Gegner heran'], ['Leertaste am Seil', 'abspringen und Schwung mitnehmen'], ['G', 'Tritt, Salto zurück und Rauch'], ['T', 'Pfeilhagel'], ['1', 'Kräutersalbe: heilen (ein Fokus-Feld)'], ['2', 'Meisterschuss: geht durch alle'], ['3', 'drei Sprengköpfe (zwei Felder)'], ['Tipp', 'Wer dich nicht bemerkt hat, nimmt doppelten Schaden']];
    /* Hinweise im Kampf mit den eigenen Schlaegen (kampfAnzeige in game.js) */
    K.hinweise = { konter: ['Konterschuss'], deckung: ['Deckung brechen: Absprungschuss'], abschluss: ['Kernschuss', 'Klick', 'X', 'Schlag'], salve: ['Pfeilstich', 'Klick', 'X', 'Schlag'], feger: ['Absprungschuss'], luft: ['Schuss nach unten'], luftStart: ['Pfeile in der Luft'], luftPlus: ['Weiter schießen', 'Klick', 'X', 'Schlag'], luftEnde: ['Schuss nach unten', 'F', 'Y', 'Tritt'], finale: ['Meisterschuss'], wand: null };

    /* ======================= Ausbau (koennen.js) ======================= */
    const W0 = JSON.parse(JSON.stringify(W));
    K.staerken = function (hat) {
      const s = 1 + .09 * hat('zug'), wt = 1 + .10 * hat('weite'), l_ = hat('ladung'); W.schuss.tempo = W0.schuss.tempo * wt; W.schuss.weit = W0.schuss.weit * wt; W.bola.cd = W0.bola.cd - 1.2 * hat('bola'); W.bola.dauer = W0.bola.dauer + .5 * hat('bola'); W.schuss.min = W0.schuss.min * s; W.schuss.max = W0.schuss.max * s; W.schuss.spann = W0.schuss.spann * (1 - .12 * hat('ruhe')); K.doppel = !!hat('doppel'); W.meister.dmg = W0.meister.dmg * (1 + .20 * hat('meister'));
      W.spreng.weit = W0.spreng.weit * (1 + .10 * l_); W.spreng.zahl = W0.spreng.zahl + l_; W.hagel.zahl = W0.hagel.zahl + 4 * hat('hagel'); W.hagel.cd = W0.hagel.cd - 1.3 * hat('hagel');
      W.leise = W0.leise + .35 * hat('schatten'); W.rauch.dauer = W0.rauch.dauer + hat('nebel'); W.rauch.cd = W0.rauch.cd - .7 * hat('nebel'); W.seil.weit = W0.seil.weit * (1 + .17 * hat('seil')); W.seil.tempo = W0.seil.tempo * (1 + .10 * hat('seil'));
    };
    K.modul = function (id) {
      const spezial = (art, u) => { const z = A.ziel(64, .94); nimmZiel(z.e, z.ort); wendeZu(z.ort); S1.schuss({ d: .14, eile: 1.8, kant: .2, fn: (a) => { pfeil(a, z.e && A.lebt(z.e) ? A.mitte(z.e) : z.ort, { art, dmg: u || 8, fall: 6, tempo: 60 }); klang.schuss(.8); } }); K.zaehler.spezial++; return true; };
      if (id === 'horch') { const z = A.ziel(40, .97); nimmZiel(null, z.ort); wendeZu(z.ort); S1.schuss({ d: .10, eile: 1.8, kant: .2, fn: (a) => { pfeil(a, z.ort, { art: 'horch', dmg: 6 }); klang.schuss(.6); } }); K.zaehler.spezial++; return true; } if (id === 'schock') return spezial('schock'); if (id === 'nebelpfeil') return spezial('rauch', 4); return false;
    };

    /* ======================= Als Helferin im Bosskampf (helfer.js) ======================= */
    K.helferin = {
      schuetze: S2,
      /* C: yaw, pos, ziel, zielt, spann, kampf, inHand, frei ... wie in bogen.js */
      bild(dt, v, C) { K.s2frisch = true; K.helfer = true; S2.bild(dt, v, C); },
      auftritt(ort) { wolkeSetzen(ort, 3.4, 1.6); A.welle(ort, 7, .8); A.kugel(V(ort.x, ort.y + 1, ort.z), 1.6, .7); },
      abgang(ort) { wolkeSetzen(ort, 3, 1.8); }, sprung(von, nach) { wolkeSetzen(V(von.x, von.y - 1, von.z), 1.8, .8); klang.seil(); },
      schuss(hand, e, dann, stark) { pfeil(hand, A.mitte(e), { art: stark ? 'meister' : 'normal', tempo: stark ? 120 : 70, fall: 0, treffer: (q, ort) => { A.kugel(ort, stark ? 2 : 1, .7); A.spritzer(ort, 9, 6); klang.treffer(30); if (q === e) dann(ort); } }); klang.schuss(stark ? 1 : .6); },
      /* sie selbst zieht, spannt und schiesst; der Pfeil kommt vom Bogen */
      zielSchuss(e, dann, stark, d) { S2.schuss({ d: d || (stark ? .34 : .12), eile: 1.6, kant: stark ? .12 : .3, halt: .4, fn: (h) => K.helferin.schuss(h, e, dann, stark) }); },
      klang, pfeil, steckt,
      finale(m, b) { for (let i = 0; i < 6; i++) { const w = i * 1.047; pfeil(V(m.x + zu() * 3, m.y + 26 + Math.random() * 6, m.z + zu() * 3), V(m.x + Math.cos(w) * 2.6, b.y, m.z + Math.sin(w) * 2.6), { art: 'hagel', dmg: 0, tempo: 74, fall: 0, treffer: () => {} }); } A.kugel(m, 4, .9); A.welle(b, 9, .8); klang.knall(); }
    };
    return K;
  };
})();
