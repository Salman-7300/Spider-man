/* ======================= Niedergeschlagen und wieder aufstehen =======================
   Wer weit genug fliegt, landete bisher in der Hocke und stand sofort wieder
   da. Jetzt uebernimmt beim Aufprall die Koerperphysik aus sturz.js: der
   Koerper schlaegt auf, rutscht und bleibt liegen, wie es gerade kommt.
   Danach rappelt er sich aus genau dieser Lage wieder auf (Bewegung g_auf).

   Am Boden ist er kurz nicht zu treffen und auch kein Ziel, sonst schluegen
   die Helden ueber ihm in die Luft.
   window.CITY_NIEDER(THREE, o) -> { start(e, vx, vy, vz), schritt(e, dt), nach(e, dt), liegt(e) } */
(function () {
  'use strict';
  window.CITY_NIEDER = function (T, o) {
    const V = () => new T.Vector3(), Q = () => new T.Quaternion(), weich = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }, S = { zahl: 0, abgebrochen: 0 };
    /* Weg der Huefte beim Aufstehen, in Huefthoehen: hoch und vor */
    const HOCH = [.048, .045, .038, .03, .033, .1, .21, .312, .362, .39, .434, .529, .653, .781, .887, .95, 1], VOR = [-.2, -.2, -.201, -.203, -.206, -.205, -.193, -.175, -.146, -.11, -.077, -.055, -.046, -.039, -.035, -.033, 0];
    const auf = (L, u) => { const x = Math.max(0, Math.min(.9999, u)) * (L.length - 1), i = Math.floor(x); return L[i] + (L[i + 1] - L[i]) * (x - i); };
    const DAUER = { flink: 1.0, duellant: 1.15, brecher: 1.75, waechter: 1.5 }, LIEGT = { flink: .12, duellant: .2, brecher: .55 };
    const a = V(), b = V(), q = Q(), q2 = Q();
    S.liegt = (e) => !!e.nieder && !(e.nieder.ph === 2 && e.nieder.t > .62 * e.nieder.dauer);
    S.start = function (e, vx, vy, vz, profil, flug) {
      const v = e.visual, k = v && v.knochen; if (!k || !k.hips || e.nieder || !v.probe || !v.hatClip('g_auf')) return false;
      v.root.position.copy(e.pos); v.root.updateMatrixWorld(true); const l = Math.hypot(vx, vz) || 1, ruhe = k.hips.userData.ruheOrt || k.hips.position, hoch = a.copy(ruhe).applyMatrix4(k.hips.parent.matrixWorld).y - v.root.position.y;
      const P = flug ? o.sturz().start(k, v.root, { ko244: !!(o.platz && o.platz()), aktiv246: true, blick: e.facing, vx, vy, vz, x: vx / l, z: vz / l, art: 'alle', stoss: .5, hoch: .2, dreh: flug.dreh, hochMax: 30 })
        : o.sturz().start(k, v.root, { ko244:true, aktiv246:true, blick: e.facing, vx: vx * .85, vy: Math.max(vy, -5) * .4, vz: vz * .85, x: vx / l, z: vz / l, art: profil?.[0]||'brust', stoss: .9*(profil?.[1]||1), hoch: .5*(profil?.[2]||1), dreh: (Math.random() - .5) * 2.4*(profil?.[3]||1), hochMax: 2.2 }); if (!P) return false;
      const art = e.typ && e.typ.art; e.nieder = { S: P, ph: 0, t: 0, hoch: hoch > .3 ? hoch : .98, liegt: (LIEGT[art] === undefined ? .3 : LIEGT[art]) + Math.random() * .3, dauer: DAUER[art] || 1.3, bild: null, frei: !!flug };
      if (flug) e.nieder.liegt = flug.lang || e.nieder.liegt + .15 + Math.random() * .7; e.geworfen = 0; e.ein = null; e.wegflug = null; e.kippT = 0; o.brichAb(e); S.zahl++; return true;
    };
    function ende(e) { e.nieder?.S.rig244?.ende(); const h = e.visual.knochen.hips; if (h.userData.ruheOrt) h.position.copy(h.userData.ruheOrt); e.nieder = null; }
    S.ende = function (e) { if (e.nieder) ende(e); };
    S.schritt = function (e, dt) {
      const N = e.nieder; if (!N) return false; const v = e.visual, k = v.knochen;
      if (e.dead || e.webT > 0 && e.webStufe >= 3 || e.gehalten || e.gepackt || e.anWand || e.finish || e.film) { N.S.rig244?.ende(); S.abgebrochen++; if (e.dead) e.nieder = null; else ende(e); return false; }
      N.t += dt; v.root.visible = true; e.staggerT = Math.max(e.staggerT, .12); e.vel.set(0, 0, 0); if (S.liegt(e)) e.iFrames = Math.max(e.iFrames || 0, .06);
      if (e.warn) e.warn.visible = false; e.hpBar.g.visible = e.hp < (e.hpMax || 1e9);
      if (N.ph === 0) {
        const r = o.sturz().schritt(N.S, dt), h = N.S.p[0], y = o.boden(h.x, h.z, h.y + .5); e.pos.set(h.x, y === null || y === undefined ? e.pos.y : y, h.z);
        if (r === 'auf') { N.auf = N.t; o.staub(h, .9); o.ton(.55); }
        // Rapier hält den Beckenschwerpunkt über der Oberfläche. Erst nach
        // stabiler Bodenlage von Becken UND Brust in die Erholung wechseln.
        if(N.S.aktiv246 && Number.isFinite(y)){
          const flach=h.y-y<.43 && N.S.p[1].y-y<.58;
          N.ruhe246=flach && N.S.v[0].length()<.83 ? (N.ruhe246||0)+dt : 0;
        }
        if (N.ruhe246>.12 || N.S.still || N.auf !== undefined && N.t > N.auf + .30 && Math.hypot(N.S.v[0].x, N.S.v[0].z) < .5 || N.t > (N.frei ? N.auf === undefined ? 5 : N.auf + 1.5 : 1.9)) { N.S.rig244?.ende(); N.S.rig244=null; N.ph = 1; N.t = 0; } if (h.y < -20) { ende(e); return false; } return true;
      }
      if (N.ph === 1) {
        if (N.t < N.liegt) return true;
        /* Lage merken: von hier aus steht er auf. Fuesse zeigen nach vorn. */
        const P = N.S.p, f = b.addVectors(P[12], P[15]).multiplyScalar(.5).sub(P[3]); N.blick = Math.atan2(f.x, f.z); N.hp = k.hips.getWorldPosition(V()); N.hq = k.hips.getWorldQuaternion(Q()); N.bild = []; for (const n in k) if (n !== 'hips' && k[n].isBone) N.bild.push([k[n], k[n].quaternion.clone()]);
        // Niedrigere Schulter bestimmt die Stützseite. Auf dem Bauch
        // erst über die Seite drehen, dann in die Aufstehpose überblenden.
        const quer=V().subVectors(P[7],P[4]).normalize(),hoch=V().subVectors(P[2],P[0]).normalize();
        N.seite=quer.y<0?1:-1;
        N.bauch=V().crossVectors(quer,hoch).y<-.32;
        N.stuetz=Math.min(1,Math.abs(quer.y)+.22);
        const hand=P[N.seite>0?9:6],sol=o.boden(hand.x,hand.z,hand.y+.25);
        N.stuetz=Number.isFinite(sol)?Math.max(N.stuetz,1-Math.max(0,hand.y-sol)*2):N.stuetz;
        if(N.bauch)N.dauer*=1.13;
        N.ph = 2; N.t = 0; e.facing = N.blick; const g = N.hoch, x = N.hp.x - Math.sin(N.blick) * auf(VOR, 0) * g, z = N.hp.z - Math.cos(N.blick) * auf(VOR, 0) * g; N.ort = V().set(x, o.boden(x, z, N.hp.y + .5), z);
      }
      const u = N.t / N.dauer, w = weich(N.t / (N.bauch?.52:.39)); e.pos.copy(N.ort); o.koll(e); v.root.position.copy(e.pos); v.root.rotation.set(0, N.blick, 0); v.root.updateMatrixWorld(true); v.probe('g_auf', Math.min(.999, u)); const hip = k.hips, g = N.hoch;
      a.set(e.pos.x + Math.sin(N.blick) * auf(VOR, u) * g, e.pos.y + auf(HOCH, u) * g + .05 * (1 - weich(u * 2.2)), e.pos.z + Math.cos(N.blick) * auf(VOR, u) * g);
      hip.getWorldQuaternion(q); hip.position.copy(hip.parent.worldToLocal(b.copy(N.hp).lerp(a, w))); hip.parent.getWorldQuaternion(q2).invert(); hip.quaternion.copy(q2.multiply(q.copy(N.hq).slerp(hip.getWorldQuaternion(Q()), w)));
      if (w < 1) for (const [c, alt] of N.bild) { const ziel = q.copy(c.quaternion); c.quaternion.copy(alt).slerp(ziel, w); }
      const kraft=Math.sin(Math.PI*Math.min(1,u/.68))**2;
      if(kraft>0){
        const arm=N.seite>0?k.rightarm:k.leftarm;
        if(arm)arm.rotateZ(-N.seite*.21*kraft*N.stuetz);
        if(k.spine2)k.spine2.rotateZ(N.seite*kraft*(N.bauch?.24:.12));
        const ell=N.seite>0?k.rightforearm:k.leftforearm;
        if(ell)ell.rotateY(N.seite*.42*kraft*N.stuetz);
        const bein=N.seite>0?k.leftupleg:k.rightupleg;
        if(bein)bein.rotateX(-.26*kraft);
        if(k.head)k.head.rotateX(-.11*kraft);
      }
      if (u >= 1) { const B = []; for (const n in k) if (k[n].isBone) B.push([k[n], k[n].quaternion.clone()]); ende(e); e.staggerT = .05; e.nachPose = { t: 0, B }; e.attackCd = Math.max(e.attackCd || 0, .7); if (e.fuss) e.fuss.aus = true; e.fussW = 0; }
      return true;
    };
    /* Nach dem Aufstehen weich in die Kampfhaltung */
    S.nach = function (e, dt, lage) { const N = e.nachPose; if (!N) return; N.t += dt; const w = 1 - weich(N.t / .24); if (w <= .01) { e.nachPose = null; return; } for (const [c, alt] of N.B) { lage.merke(c); c.quaternion.slerp(alt, w); } };
    return S;
  };
})();
