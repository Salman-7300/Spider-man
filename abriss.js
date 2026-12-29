/* ======================= ABRISS =======================
   Der Bosskampf aus Kapitel 3. Ein Mann in einem umgebauten Baggergestell,
   an seiner rechten Winde haengt eine Abrissbirne.

     Phase 1  Die Birne       Ueberkopfschlag auf die Stelle, an der der Held
                              steht. Danach steckt die Kugel im Asphalt.
              Der Kreisel     die Kugel fliegt im Kreis: drueberspringen
     Phase 2  Auf Ketten      er kniet auf seinen Ketten und faehrt los. Wer
                              ihn gegen eine Wand lockt, wuergt den Motor ab
     Phase 3  Alles fällt     zwei Schlaege hintereinander, laengerer Kreisel

   Regel, die der Spieler lernt: Das Gestell schluckt fast alles, solange er
   sich bewegt. Steckt die Kugel oder steht der Motor, ist er offen.

   Die Kugel ist ein eigener Koerper an einer Kette. Sie haengt auch dann an
   seiner Hand, wenn game.js oder ein Film ihn fuehrt.                       */
(function () {
  'use strict';
  window.CITY_ABRISS = function (T, o) {
    const p = o.player, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => Math.max(a, Math.min(b, v)), glatt = (u) => { u = klemm(u, 0, 1); return u * u * (3 - 2 * u); }, zu = () => Math.random() * 2 - 1, kreis = (a) => Math.atan2(Math.sin(a), Math.cos(a)), HOCH = V(0, 1, 0);
    const W = { pause: [2.52, 1.98, 1.48], warn: [1.20, 1.05, .90], steckt: [3.4, 3.1, 2.9], birne: 23, welle: 9, kreisel: 17, wurf: 18, fahrt: 21, drehung: [5.0, 5.7, 6.4], runden: [2.4, 3.0, 3.8], tempo: 14, weit: [5.0, 5.5, 5.9] };
    const S = { an: null, zaehler: { birne: 0, kreisel: 0, wurf: 0, fahrt: 0, steckt: 0, abgewuergt: 0, getroffen: 0 }, hinweis: {}, W };
    const sage = (k, t) => { if (S.hinweis[k]) return; S.hinweis[k] = 1; o.popup(t); };

    /* ======================= Kugel und Kette ======================= */
    const R0 = .62, g = new T.Group(); g.visible = false; g.name = 'Abrissbirne'; o.szene.add(g);
    const roh = (m) => { m.defines = Object.assign(m.defines || {}, { GLANZ_ROH: '' }); return m; };
    const kugel = (() => {
      const k = new T.Group(), q = new T.SphereGeometry(R0, 30, 20), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = 1 - .022 * Math.max(0, Math.sin(x * 9.3 + z * 5.1) * Math.sin(y * 8.7 - x * 3.3)) - .012 * Math.max(0, Math.sin(z * 19 + y * 13)); P.setXYZ(i, x * d, y * d, z * d); } q.computeVertexNormals();
      const stahl = roh(new T.MeshStandardMaterial({ color: 0x2e3136, roughness: .46, metalness: .35 })), gelb = roh(new T.MeshStandardMaterial({ color: 0xd99a14, roughness: .52, metalness: .08 })), blank = roh(new T.MeshStandardMaterial({ color: 0x8a8c90, roughness: .36, metalness: .4 }));
      const a = new T.Mesh(q, stahl); a.castShadow = true; k.add(a); const b = new T.Mesh(new T.TorusGeometry(R0 * .985, .050, 8, 34), gelb); b.rotation.x = Math.PI / 2; k.add(b); for (let i = 0; i < 8; i++) { const n = new T.Mesh(new T.CylinderGeometry(.045, .05, .05, 8), blank), w = i / 8 * 6.283; n.position.set(Math.cos(w) * R0 * 1.05, 0, Math.sin(w) * R0 * 1.05); n.rotation.set(0, -w, Math.PI / 2, 'YXZ'); k.add(n); }
      const h = new T.Mesh(new T.CylinderGeometry(.13, .20, .20, 14), blank); h.position.y = R0 + .06; k.add(h); const r = new T.Mesh(new T.TorusGeometry(.10, .030, 8, 16), blank); r.position.y = R0 + .22; k.add(r); g.add(k); return k;
    })();
    const NK = 34, kette = new T.InstancedMesh(new T.TorusGeometry(.078, .021, 6, 12).scale(1, 1.42, 1), roh(new T.MeshStandardMaterial({ color: 0x6c6f74, roughness: .42, metalness: .4 })), NK); kette.castShadow = true; kette.frustumCulled = false; g.add(kette);
    const B = S.birne = { pos: V(), v: V(), m: 'schleift', t: 0, w: 0, r: 2.3, von: V(), ziel: V(), d: .2, laenge: 2.35, neu: true };
    const M4 = new T.Matrix4(), Qa = new T.Quaternion(), Qb = new T.Quaternion(), E1 = V(1, 1, 1), t1 = V(), t2 = V(), t3 = V(), roll = new T.Quaternion();
    const handOrt = (e) => { const v = e.visual, k = v && v.knochen && v.knochen.righthand; if (!k) return t1.set(e.pos.x, e.pos.y + 1.3, e.pos.z).clone(); const u = v.knochen.rightforearm, a = k.getWorldPosition(V()), b = u ? u.getWorldPosition(V()) : a.clone(); return a.addScaledVector(t1.copy(a).sub(b).normalize(), .26); };
    function setz(m, w) { B.m = m; B.t = 0; B.von.copy(B.pos); Object.assign(B, w || {}); }
    /* Ein Boden, der auch im Film stimmt */
    const boden = (x, z, y) => o.boden(x, z, y + .9);
    function birneTakt(e, dt) {
      const h = handOrt(e), gr = e.visual.root.scale.x; B.t += dt; const y0 = boden(B.pos.x, B.pos.z, e.pos.y) + R0 * .96; if (B.neu || B.pos.distanceTo(h) > 26) { B.neu = false; B.pos.set(h.x - Math.sin(e.facing) * 1.1, y0, h.z - Math.cos(e.facing) * 1.1); B.v.set(0, 0, 0); }
      const alt = t3.copy(B.pos).clone();
      if (B.m === 'schleift') { B.v.y -= 16 * dt; B.v.x *= Math.max(0, 1 - 4 * dt); B.v.z *= Math.max(0, 1 - 4 * dt); B.pos.addScaledVector(B.v, dt); const d = t1.copy(B.pos).sub(h), l = d.length(), L = B.laenge * gr * .72; if (l > L) { const zug = (l - L); d.multiplyScalar(1 / l); B.pos.addScaledVector(d, -zug * Math.min(1, dt * 16)); const vr = B.v.dot(d); if (vr > 0) B.v.addScaledVector(d, -vr); if (zug > .4) B.v.addScaledVector(d, -zug * 6 * dt); } if (B.pos.y < y0) { B.pos.y = y0; if (B.v.y < -3) { o.staub(V(B.pos.x, y0 - R0, B.pos.z), .8); o.klang('aufsetzen'); } B.v.y = Math.max(0, B.v.y); } }
      else if (B.m === 'kreist') { const c = B.mitte || h, a = t1.set(c.x + Math.sin(B.w) * B.r, c.y + (B.hoehe || 0), c.z + Math.cos(B.w) * B.r); const u = klemm(B.t / .3, 0, 1); B.pos.lerpVectors(B.von, a, u >= 1 ? 1 : glatt(u)); }
      else if (B.m === 'hoch') { /* ueber den Kopf nach hinten ausholen */ const u = glatt(B.t / (B.d || .7)), f = t1.set(Math.sin(e.facing), 0, Math.cos(e.facing)), z = t2.set(h.x - f.x * .9 * gr, h.y + 1.75 * gr, h.z - f.z * .9 * gr); z.y += .06 * Math.sin(B.t * 22); B.pos.lerpVectors(B.von, z, u); B.pos.y += Math.sin(u * Math.PI) * .6; B.pos.x -= f.x * Math.sin(u * Math.PI) * .9; B.pos.z -= f.z * Math.sin(u * Math.PI) * .9; }
      else if (B.m === 'faellt') { const u = klemm(B.t / B.d, 0, 1), k = u * u; B.pos.lerpVectors(B.von, B.ziel, k); B.pos.y += Math.sin(Math.PI * u) * 1.1 * (1 - u); if (u >= 1) setz('steckt'); }
      else if (B.m === 'folgt') { const q = B.fn && B.fn(); if (q) B.pos.lerpVectors(B.von, q, klemm(B.t / .10, 0, 1)); }
      else if (B.m === 'wurf') { const u = klemm(B.t / B.d, 0, 1); B.pos.lerpVectors(B.von, B.ziel, u); }
      else if (B.m === 'zurueck') { const u = klemm(B.t / B.d, 0, 1); t1.set(h.x - Math.sin(e.facing) * .6, h.y - .3, h.z - Math.cos(e.facing) * .6); B.pos.lerpVectors(B.von, t1, u * u); B.pos.y += Math.sin(u * Math.PI) * .7; if (u >= 1) { setz('schleift'); B.v.set(0, 0, 0); } }
      else if (B.m === 'steckt') { B.pos.copy(B.ziel); if (B.zittern > 0) { B.pos.x += zu() * .035 * B.zittern; B.pos.z += zu() * .035 * B.zittern; B.pos.y += Math.random() * .05 * B.zittern; } }
      /* Kugel: rollt mit dem Weg, die Oese zeigt zur Kette, wenn sie fliegt */
      const weg = t1.copy(B.pos).sub(alt), am = B.m === 'schleift' && B.pos.y < y0 + .05; if (am && weg.lengthSq() > 1e-7) { const l = weg.length(); t2.set(weg.z, 0, -weg.x).normalize(); kugel.quaternion.premultiply(roll.setFromAxisAngle(t2, l / R0)); } else if (!am) { Qa.setFromUnitVectors(HOCH, t2.copy(h).sub(B.pos).normalize()); kugel.quaternion.slerp(Qa, 1 - Math.exp(-dt * 14)); }
      kugel.position.copy(B.pos); ketteLegen(h, B.pos, am ? 1 : B.m === 'steckt' ? .4 : 0);
      B.tempo = weg.length() / Math.max(dt, .001);
    }
    function ketteLegen(a, b, durch) {
      t2.copy(a).sub(b); const l = t2.length(), am = t2.clone().normalize().multiplyScalar(R0 + .25).add(b), d = t1.copy(a).sub(am), L = Math.max(.01, d.length()), n = Math.min(NK, Math.max(3, Math.ceil(L / .178))), haengt = durch * klemm(1.2 - L * .16, 0, .75); let vor = am.clone();
      for (let i = 0; i < n; i++) { const u = (i + 1) / n, q = t3.copy(am).addScaledVector(d, u); q.y -= Math.sin(u * Math.PI) * haengt; const r = t2.copy(q).sub(vor), s = r.length() || .01; r.multiplyScalar(1 / s); Qa.setFromUnitVectors(HOCH, r); if (i % 2) Qa.multiply(Qb.setFromAxisAngle(HOCH, Math.PI / 2)); M4.compose(vor.clone().addScaledVector(r, s * .5), Qa, E1.set(1, klemm(s / .178, .8, 1.6), 1)); kette.setMatrixAt(i, M4); vor = q.clone(); }
      kette.count = n; kette.instanceMatrix.needsUpdate = true; void l;
    }

    /* ---- Zeichen am Boden: wo die Kugel einschlaegt, wohin er faehrt ---- */
    const zeichen = (frag) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { u: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: frag }), z = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m); z.visible = false; z.renderOrder = 5; z.frustumCulled = false; o.szene.add(z); return z; };
    const ziel = zeichen('uniform float u,a;varying vec2 q;void main(){float r=length(q);if(r>1.)discard;float ring=smoothstep(.055,.0,abs(r-.95));float fuell=step(r,u*.95)*.42;float w=atan(q.y,q.x);float str=step(.5,fract(w*2.546+.25))*smoothstep(.70,.72,r)*smoothstep(.90,.88,r);vec3 c=mix(vec3(1.,.62,.05),vec3(1.,.16,.05),u);gl_FragColor=vec4(c,(ring+fuell+str*.55)*a);}');
    const bahn = zeichen('uniform float u,a;varying vec2 q;void main(){float r=smoothstep(1.,.90,abs(q.x));float k=step(.5,fract(q.y*4.+abs(q.x)*.8-u*3.));float rand=smoothstep(.10,.0,abs(abs(q.x)-.93));vec3 c=mix(vec3(1.,.62,.05),vec3(1.,.16,.05),u);gl_FragColor=vec4(c,(k*.30*r+rand*.8)*a*smoothstep(1.,.7,abs(q.y)));}');
    S.zeichen = { ziel, bahn };

    /* ======================= Haltungen ======================= */
    const N = { h: [0, 0, .90, .04, 0, 0], s: [.06, 0, 0], k: [-.05, 0], hl: [.18, .42, .95], hr: [.18, -.42, .95], fl: [.12, .20, .1, 0], fr: [-.10, -.20, .1, .1], b: 0 }, Q = (w) => { const r = Object.assign({}, N, w); r.kopf = r.k; return r; };
    const H = S.H = {
      steht: Q({}), hoch: Q({ h: [-.06, 0, .88, -.16, -.25, 0], s: [-.28, -.15, 0], k: [.20, .2], hl: [.40, .30, 1.30], hr: [-.10, -.22, 2.02], fl: [.32, .20, .1, 0], fr: [-.30, -.22, .11, .2] }), runter: Q({ h: [.12, 0, .72, .52, .2, 0], s: [.60, .1, 0], k: [-.5, 0], hl: [.20, .52, .80], hr: [.72, -.06, .52], fl: [.36, .22, .1, 0], fr: [-.36, -.24, .12, .4] }),
      zieht1: Q({ h: [-.14, 0, .78, -.24, 0, 0], s: [-.12, 0, 0], k: [-.1, 0], hl: [.46, .06, 1.02], hr: [.50, -.12, .98], fl: [.42, .18, .1, 0], fr: [-.18, -.22, .1, .1] }), zieht2: Q({ h: [-.30, 0, .68, -.42, 0, 0], s: [-.26, 0, 0], k: [-.2, 0], hl: [.34, .08, .98], hr: [.38, -.12, .94], fl: [.44, .18, .1, 0], fr: [-.24, -.22, .1, .1] }),
      kreis0: Q({ h: [0, 0, .86, .05, -.6, 0], s: [.10, -.4, 0], k: [0, .4], hl: [.36, .30, 1.15], hr: [-.40, -.56, 1.30], fl: [.26, .22, .1, 0], fr: [-.26, -.24, .1, .2] }), kreis: Q({ h: [0, 0, .82, -.06, 0, 0], s: [-.10, .1, 0], k: [-.05, 0], hl: [-.10, .62, 1.18], hr: [.62, -.12, 1.30], fl: [.10, .30, .1, 0], fr: [-.10, -.30, .1, 0] }),
      schwindel: Q({ h: [-.04, .05, .74, .20, .2, .12], s: [.30, .2, .12], k: [.35, .3], hl: [.22, .52, .72], hr: [.34, -.40, .60], fl: [.26, .22, .1, 0], fr: [-.24, -.26, .12, .3] }), offen: Q({ h: [0, 0, .60, .34, 0, 0], s: [.46, 0, 0], k: [.35, 0], hl: [.34, .30, .52], hr: [.40, -.28, .28], fl: [.34, .20, .1, 0], fr: [-.34, -.22, .13, .8] }),
      ausholt: Q({ h: [-.05, 0, .84, .02, -.6, 0], s: [.05, -.45, 0], k: [0, .6], hl: [.46, .20, 1.24], hr: [-.42, -.40, 1.36], fl: [.28, .18, .1, 0], fr: [-.28, -.20, .1, .2] }), wirft: Q({ h: [.12, 0, .78, .28, .45, 0], s: [.24, .4, 0], k: [-.15, -.3], hl: [-.10, .52, 1.05], hr: [.80, .02, 1.26], fl: [.44, .18, .1, 0], fr: [-.40, -.20, .14, .6] }),
      kniet: Q({ h: [-.10, 0, .52, .30, 0, 0], s: [.20, 0, 0], k: [-.45, 0], hl: [.52, .34, .86], hr: [-.20, -.52, .80], fl: [-.34, .20, .13, 1.25], fr: [-.34, -.20, .13, 1.25] })
    };
    const alt = new Map();
    function pose(e, P, w) { const v = e.visual; if (!v.marionette || !v.knochen) return; const K = v.knochen, weich = w < .999; if (weich) { alt.clear(); for (const n in K) if (K[n] && K[n].quaternion) alt.set(K[n], K[n].quaternion.clone()); } const hp = K.hips && K.hips.position.clone(); v.marionette(P, e.pos, e.facing, v.root.scale.x); if (weich) { const u = glatt(w); for (const [b, q] of alt) b.quaternion.copy(q.slerp(b.quaternion, u)); if (hp) K.hips.position.lerpVectors(hp, K.hips.position, u); v.root.updateMatrixWorld(true); } }
    const mix = (a, b, u) => { const P = {}; u = klemm(u, 0, 1); for (const n of ['h', 's', 'k', 'hl', 'hr', 'fl', 'fr']) P[n] = a[n].map((x, i) => x + (b[n][i] - x) * u); P.kopf = P.k; P.b = a.b + (b.b - a.b) * u; return P; };

    /* ======================= Anfang und Ende ======================= */
    S.beginne = function (e) { e.kran = { z: 'steht', t: 0, letzte: '', phase: 0, dreh: Math.random() < .5 ? 1 : -1, uhr: 0, satt: 0, geholt: 0 }; S.an = e; S.hinweis = {}; S.haus = 1; S.schrott = false; S.hilfe = null; S.wand = null; B.neu = true; B.m = 'schleift'; };
    /* ---- Nach dem Film: eine Hauswand hat ihn getroffen, das Gestell ist offen ---- */
    S.begrabe = function (e) { S.schrott = true; S.haus = 0; if (e && e.kran && e.kran.z !== 'steht') neu(e, 'steht'); };
    /* ---- Das naechste Haus: sechzehn Strahlen in Fensterhoehe ---- */
    function hauswand(e) { let best = null, bd = 1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, dx_ = Math.sin(a), dz_ = Math.cos(a), q = o.trifft(t1.set(e.pos.x, e.pos.y + 2.6, e.pos.z), t2.set(e.pos.x + dx_ * 20, e.pos.y + 2.6, e.pos.z + dz_ * 20)); if (q >= .99) continue; const l = q * 20, hx = e.pos.x + dx_ * (l + .5), hz = e.pos.z + dz_ * (l + .5); if (!o.haus || !o.haus(hx, hz) || l < 1.6 || l >= bd) continue; const s = Math.max(0, l - 4.6), x = e.pos.x + dx_ * s, z = e.pos.z + dz_ * s; if (!frei(x, z, e.pos.y)) continue; bd = l; best = { x: e.pos.x + dx_ * l, z: e.pos.z + dz_ * l, y: e.pos.y + 2.7, sx: x, sz: z, a }; } return best; }
    const amHaus = (R) => R.z === 'zumHaus' || R.z === 'hausHolt' || R.z === 'hausSchlag';
    S.amHaus = () => !!(S.an && S.an.kran && amHaus(S.an.kran));
    S.ende = function () { ziel.visible = bahn.visible = false; S.an = null; };
    const offen = (R) => R.z === 'steckt' || R.z === 'schwindel' || R.z === 'abgewuergt';
    /* Schaden: im Betrieb wenig, offen mehr. Ein Fenster reicht nie fuer den ganzen Kampf. */
    S.faktor = function (e, dmg) { const R = e.kran; if (!R) return 1; if (offen(R)) { R.satt += dmg * 1.3 / (e.hpMax || 1); return 1.3; } if (S.schrott) return .95; if (amHaus(R)) { R.stoer = (R.stoer || 0) + 1; return .85; } sage('huelle', 'Das Gestell schluckt fast alles. Warte, bis die Kugel feststeckt!'); return .52; };
    S.getroffen = function (e) { const R = e.kran; if (R) { R.geholt = .2; if (offen(R)) S.zaehler.getroffen++; } };
    /* Netz, Pfeil, Stein: haelt die Kugel laenger fest */
    S.netz = function (e) { const R = e.kran; if (!R || R.z !== 'steckt' || R.fest) return false; R.fest = true; R.beben = null; R.dauer += 1.3; o.popupWelt('Kugel klebt fest!', B.pos, '#ffe0a0'); return true; };

    /* ======================= Entscheiden ======================= */
    function neu(e, z, w) { const R = e.kran; R.z = z; R.t = 0; R.gemacht = false; Object.assign(R, w || {}); if (offen(R)) { R.satt = 0; R.fest = false; } }
    const frei = (x, z, y) => o.platz(x, z, y);
    function waehle(e) {
      if (S.haus > .4 && !S.schrott && e.kran.uhr > 9 && e.kran.uhr - (e.kran.hausT ?? -10) > 17) { const q = hauswand(e); e.kran.hausT = e.kran.uhr; if (q) { S.wand = q; o.brichAb(e); e.warnT = 0; e.attack = null; e.bossAngriff = null; neu(e, 'zumHaus', { stoer: 0, noch: 3, schlag259:0, warn259:false }); S.zaehler.haus = (S.zaehler.haus || 0) + 1; o.klang('motor'); sage('haus', 'Er geht auf das Haus los! Schlag auf ihn ein, bis er ablässt!'); return; } }
      const R = e.kran, d = e.pos.distanceTo(p.pos);
      // Später Wechsel der Distanz. Ein ausgewichener Wurf eröffnet eine Konterchance.
      if(R.phase>0 && R.letzte==='wurf' && !R.hat && d>5 && d<15 && !S.schrott){
        R.letzte='fahrt';o.brichAb(e);S.los(e,'fahrt');return;
      }
      const L = [['birne', d < 11.5 ? 1.25 : 0], ['kreisel', d < 6.5 ? (p.combo>1?2.1:1.04) : 0], ['wurf', d > 5.5 && d < 22 ? 1.28 : 0], ['fahrt', d>18 ? 2 : R.phase >= 1 && d > 4 ? 1.2 : 0]].map(([n, g_]) => [n, n === R.letzte ? g_ * .25 : g_]); let s = 0; for (const q of L) s += q[1]; if (s <= 0) return; let r = Math.random() * s, w = 'birne'; for (const q of L) { r -= q[1]; if (r <= 0) { w = q[0]; break; } } R.letzte = w; o.brichAb(e); e.warnT = 0; e.attack = null; e.bossAngriff = null; S.los(e, w);
    }
    S.los = function (e, w) {
      const R = e.kran; if (w === 'birne') { S.zaehler.birne++; R.noch = R.phase >= 2 ? 1 : 0; holt(e, 1); sage('birne', 'Lauf aus dem Kreis! Danach steckt die Kugel fest.'); } else if (w === 'kreisel') { S.zaehler.kreisel++; neu(e, 'dreht'); R.w0 = e.facing; o.klang('kette'); sage('kreisel', 'Spring über die Kugel, wenn sie vorbeikommt!'); } else if (w === 'wurf') { S.zaehler.wurf++; neu(e, 'zielt'); o.klang('kette'); } else { S.zaehler.fahrt++; neu(e, 'kniet'); o.klang('motor'); sage('fahrt', 'Er fährt los. Lock ihn gegen eine Wand!'); }
    };
    function holt(e, k) { const R = e.kran; neu(e, 'holt', { warn: W.warn[R.phase] * k, ort: V(p.pos.x + klemm(p.vel.x * .21,-1.7,1.7)*R.phase*.5,0,p.pos.z + klemm(p.vel.z*.21,-1.7,1.7)*R.phase*.5) }); setz('hoch', { d: R.warn * .62 }); o.klang('kette'); }
    const trifftHeld = (ort, r, dmg, stoss) => { const d = Math.hypot(p.pos.x - ort.x, p.pos.z - ort.z); if (d > r || Math.abs(p.pos.y + .9 - ort.y) > 1.7) return false; o.verletze(dmg, ort, stoss || 0); return true; };

    /* ======================= Je Bild =======================
       Liefert true, wenn er diesen Boss ganz selbst fuehrt. */
    const _d = V();
    S.fuehrt = function (e, dt) {
      const R = e.kran; if (!R || e !== S.an) return false; if (e.dead) { ziel.visible = bahn.visible = false; return false; }
      if(R.beben && (R.beben.t-=dt)<=0){
        const {ort,r}=R.beben;R.beben=null;
        o.ring(ort,r,0xffba57);o.klang('wucht');o.ruck(.17);
        const d=Math.hypot(p.pos.x-ort.x,p.pos.z-ort.z);
        if(d>2.4 && d<r && p.onGround && Math.abs(p.pos.y-ort.y)<.8 &&
           o.trifft(ort.clone().add(V(0,.5,0)),p.pos.clone().add(V(0,.5,0)))>.98)
          o.verletze(W.welle,ort,6);
      }
      R.uhr += dt; R.t += dt; if (R.geholt > 0) R.geholt -= dt; const ph = klemm(e.bossPhase || 0, 0, 2); if (ph !== R.phase) {R.phase=ph;if(ph>0)o.popup('Nachbeben – spring über den zweiten Ring!')} const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, zum = Math.atan2(dx, dz);
      if (R.z === 'steht') { ziel.visible = bahn.visible = false; if (R.hilf) R.hilf = false; if (p.dead) return false; if (R.t > W.pause[R.phase] && !e.attack && !(e.warnT > 0) && !(e.staggerT > 0) && Math.abs(p.pos.y - e.pos.y) < 7 && d < 42) { waehle(e); if (R.z === 'steht') R.t = 0; } if (R.z === 'steht') return false; }
      o.leiste(e, dt); if (e.iFrames > 0) e.iFrames -= dt; e.vel.set(0, 0, 0); e.staggerT = Math.max(0, (e.staggerT || 0) - dt); if (e.warn) e.warn.visible = false; const v = e.visual, gr = v.root.scale.x, dreh = (z, k) => { e.facing += kreis(z - e.facing) * (1 - Math.exp(-dt * k)); }; let P = H.steht, w = klemm(R.t / .16, 0, 1), fuss = 0, gang = 0; hilfeTakt(e, dt);
      const vor = _d.set(Math.sin(e.facing), 0, Math.cos(e.facing));
      switch (R.z) {
        case 'holt': {
          const u = R.t / R.warn; dreh(Math.atan2(R.ort.x - e.pos.x, R.ort.z - e.pos.z), 9); if (u < .68) { R.ort.x += (p.pos.x + p.vel.x * .12 - R.ort.x) * Math.min(1, dt * 7); R.ort.z += (p.pos.z + p.vel.z * .12 - R.ort.z) * Math.min(1, dt * 7); const ax = R.ort.x - e.pos.x, az = R.ort.z - e.pos.z, l = Math.hypot(ax, az) || 1, s = klemm(l, 2.4, 11.5) / l; R.ort.x = e.pos.x + ax * s; R.ort.z = e.pos.z + az * s; }
          R.ort.y = o.boden(R.ort.x, R.ort.z, e.pos.y + 1); ziel.visible = true; ziel.position.set(R.ort.x, R.ort.y + .05, R.ort.z); ziel.scale.setScalar(2.5); ziel.material.uniforms.u.value = klemm(u, 0, 1); ziel.material.uniforms.a.value = .9; P = mix(H.steht, H.hoch, glatt(u * 1.5)); if (u >= 1) { neu(e, 'schlaegt'); setz('faellt', { d: .19 }); B.ziel.set(R.ort.x, R.ort.y + R0 * .42, R.ort.z); o.klang('sausen'); } break; }
        case 'schlaegt': { P = mix(H.hoch, H.runter, glatt(R.t / .16)); if (!R.gemacht && B.m === 'steckt') { R.gemacht = true; ziel.visible = false; einschlag(e, R.ort); } if (R.t > .42) { if (R.noch > 0) { R.noch--; setz('zurueck', { d: .22 }); holt(e, .62); } else { neu(e, 'steckt', { dauer: W.steckt[R.phase] }); S.zaehler.steckt++; o.popupWelt('Die Kugel steckt!', B.pos, '#ffe0a0'); sage('steckt', 'Jetzt! Schlag zu, solange er zieht.'); } } break; }
        case 'steckt': { dreh(Math.atan2(B.pos.x - e.pos.x, B.pos.z - e.pos.z), 7); const z = R.t % 1.05 / 1.05, s = z < .55 ? glatt(z / .55) : 1 - glatt((z - .55) / .45); P = mix(H.zieht1, H.zieht2, s); B.zittern = s; const l = Math.hypot(B.pos.x - e.pos.x, B.pos.z - e.pos.z); if (l > 5.2 * gr * .72) { e.pos.x += vor.x * 3 * dt; e.pos.z += vor.z * 3 * dt; } if (z < .08 && R.zug !== Math.floor(R.t / 1.05)) { R.zug = Math.floor(R.t / 1.05); o.klang('zerrt'); } if (Math.random() < dt * 6) o.wolke(t1.set(e.pos.x - vor.x * .6, e.pos.y + 1.9 * gr, e.pos.z - vor.z * .6), 'dampf', .3); if (R.t > R.dauer || R.satt > .17) losreissen(e); break; }
        case 'reisst': { P = mix(H.zieht2, H.steht, glatt(R.t / .5)); if (R.t > .5) neu(e, 'steht'); break; }
        /* ---- Er geht auf das Haus los: hingehen, ausholen, Wand treffen ---- */
        case 'zumHaus': { const q = S.wand, ax = q.sx - e.pos.x, az = q.sz - e.pos.z, l = Math.hypot(ax, az); dreh(l > .5 ? Math.atan2(ax, az) : q.a, 8); if (l > .35 && R.t < 6) { const s = Math.min(l, 4.4 * dt); e.pos.x += ax / l * s; e.pos.z += az / l * s; e.pos.y = o.boden(e.pos.x, e.pos.z, e.pos.y + .8); gang = 4.4; } else { neu(e, 'hausHolt', { stoer: R.stoer, noch: R.noch }); setz('hoch', { d: .9 }); o.klang('kette'); } if (gestoert(e)) break; break; }
        case 'hausHolt': { dreh(S.wand.a, 9); const final259=R.noch===1;
          const u = R.t / (final259?2.45:1.85-.18*R.phase);
          if(final259 && !R.warn259){R.warn259=true;o.ring(V(S.wand.x,e.pos.y+.1,S.wand.z),4.6,0xff682f,1.3)}
           P = mix(H.steht, H.ausholt, glatt(u * 1.4)); if (gestoert(e)) break; if (u >= 1) { neu(e, 'hausSchlag', { stoer: R.stoer, noch: R.noch - 1, hat: false }); setz('wurf', { d: .24 }); B.ziel.set(S.wand.x, S.wand.y, S.wand.z); o.klang('sausen'); } break; }
        case 'hausSchlag': { P = mix(H.ausholt, H.wirft, glatt(R.t / .16)); if (!R.hat && B.m === 'wurf' && B.t >= B.d) { R.hat = true; S.haus = Math.max(0, Math.round((S.haus - .2)*10)/10); o.klang('krach'); o.klang('wucht'); o.ruck(.45); o.funken(B.pos, 2, 0xffd9a0); R.schlag259=(R.schlag259||0)+1;
          o.hausTreffer(B.pos.clone(), V(-Math.sin(S.wand.a), 0, -Math.cos(S.wand.a)),R.schlag259===2?2:1);
          if(R.schlag259===2)o.popupWelt('Stützen brechen! Jetzt unterbrechen!',e.pos,'#ffb452');
           o.popupWelt('Haus ' + Math.round(S.haus * 100) + ' %', B.pos, S.haus > .5 ? '#ffd0a0' : '#ff8a7a'); setz('zurueck', { d: .7 }); } if (gestoert(e)) break; if (R.t > 1.15) { if (R.noch > 0 && S.haus > .4) { neu(e, 'hausHolt', { stoer: R.stoer, noch: R.noch }); setz('hoch', { d: .9 }); o.klang('kette'); } else neu(e, 'steht'); } break; }
        case 'dreht': { const u = R.t / .75; P = mix(H.steht, H.kreis0, glatt(u * 1.6)); dreh(zum, 5); if (u >= 1) { neu(e, 'kreisel', { runde: 0, hieb: 0 }); setz('kreist', { w: e.facing - 1.9, r: 2.2, mitte: V(), hoehe: 0 }); } break; }
        case 'kreisel': {
          const ges = W.runden[R.phase] * 6.283, u = klemm(R.runde / ges, 0, 1), s = W.drehung[R.phase] * klemm(R.t / .5, .35, 1) * (1 - .55 * klemm((u - .88) / .12, 0, 1)); B.w += s * dt; R.runde += s * dt; e.facing = B.w; const ruhe = 1.6 * dt; if (d > 2.4 && frei(e.pos.x + dx / d * ruhe, e.pos.z + dz / d * ruhe, e.pos.y)) { e.pos.x += dx / d * ruhe; e.pos.z += dz / d * ruhe; }
          e.pos.y = o.boden(e.pos.x, e.pos.z, e.pos.y + .8); B.r = 2.2 + (W.weit[R.phase] - 2.2) * Math.sin(Math.PI * klemm(u * 1.06, 0, 1)) ** .7; B.mitte.set(e.pos.x, e.pos.y + .92, e.pos.z); P = H.kreis; w = klemm(R.t / .2, 0, 1); if ((R.hieb -= dt) <= 0 && Math.hypot(p.pos.x - B.pos.x, p.pos.z - B.pos.z) < R0 + .55 && p.pos.y - e.pos.y < 1.15 && p.pos.y > e.pos.y - 1.5) { R.hieb = .7; o.verletze(W.kreisel, B.pos, 8); }
          if ((R.saus = (R.saus || 0) - dt) <= 0) { R.saus = 6.283 / s * .5; o.klang('sausen'); } if (Math.random() < dt * 22) o.staub(V(B.pos.x, e.pos.y, B.pos.z), .5); const q = o.trifft(t1.set(e.pos.x, e.pos.y + 1, e.pos.z), t2.copy(B.pos)); if (q < .97 && R.t > .5) { o.bruch224?.(t1.clone().lerp(t2,q),1); o.funken(B.pos, 1.6, 0xffd080); o.klang('stahl'); o.ruck(.2); R.runde = ges; }
          if (R.runde >= ges) { neu(e, 'schwindel', { dauer: 2.2 }); setz('schleift'); B.v.set(Math.cos(B.w) * 4, 2, -Math.sin(B.w) * 4); o.klang('aufsetzen'); o.popupWelt('Ihm ist schwindlig!', e.pos, '#ffe0a0'); } break; }
        case 'schwindel': { const a = Math.sin(R.uhr * 5.2) * .10; P = mix(H.kreis, H.schwindel, glatt(R.t / .35)); P = Object.assign({}, P); P.h = P.h.slice(); P.h[1] += a; P.h[5] = (P.h[5] || 0) + a; if (R.t > R.dauer || R.satt > .14) neu(e, 'steht'); break; }
        case 'zielt': { const u = R.t / .85; dreh(zum, u < .75 ? 8 : 0); P = mix(H.steht, H.ausholt, glatt(u * 1.7)); bahnZeig(e, 17, .85, u); if (u >= 1) { neu(e, 'wirft'); bahn.visible = false; const h = handOrt(e), l = 17, f = klemm(o.trifft(t1.set(e.pos.x, e.pos.y + 1.1, e.pos.z), t2.set(e.pos.x + vor.x * l, e.pos.y + 1.1, e.pos.z + vor.z * l)), 0, 1); setz('wurf', { d: .42 * Math.max(.25, f) }); B.von.copy(h); B.pos.copy(h); B.ziel.set(e.pos.x + vor.x * (l * f - R0 * .6), e.pos.y + 1.0, e.pos.z + vor.z * (l * f - R0 * .6)); R.wand = f < .98; R.hat = false; o.klang('sausen'); } break; }
        case 'wirft': { P = mix(H.ausholt, H.wirft, glatt(R.t / .14)); if (!R.hat && Math.hypot(p.pos.x - B.pos.x, p.pos.z - B.pos.z) < R0 + .5 && Math.abs(p.pos.y + .9 - B.pos.y) < 1.35) { R.hat = true; o.verletze(W.wurf, B.pos, 9); } if (B.m === 'wurf' && B.t >= B.d) { if (R.wand) { o.bruch224?.(B.pos,1); o.funken(B.pos, 2, 0xffd080); o.klang('stahl'); o.ruck(.25); o.staub(V(B.pos.x, B.pos.y - .8, B.pos.z), 1.6); } setz('zurueck', { d: .75 }); } if (B.m === 'schleift' && R.t > .5) neu(e, 'steht'); if (R.t > 2) { setz('schleift'); neu(e, 'steht'); } break; }
        case 'kniet': { const u = R.t / .95; dreh(zum, u < .8 ? 7 : 1); P = mix(H.steht, H.kniet, glatt(u * 1.8)); bahnZeig(e, 15, 1.35, u); if (Math.random() < dt * 24) o.staub(V(e.pos.x - vor.x * .8 + zu() * .5, e.pos.y, e.pos.z - vor.z * .8 + zu() * .5), .7); o.ruck(.03); if (u >= 1) { neu(e, 'faehrt', { hat: false, dir: vor.clone() }); bahn.visible = false; o.klang('motor'); } break; }
        case 'faehrt': {
          P = H.kniet; w = 1; const s = W.tempo * klemm(R.t / .25, .3, 1), soll = kreis(zum - Math.atan2(R.dir.x, R.dir.z)); if (!R.hat && Math.abs(soll) < 1.1) { const a = Math.atan2(R.dir.x, R.dir.z) + klemm(soll, -.55 * dt, .55 * dt); R.dir.set(Math.sin(a), 0, Math.cos(a)); } e.facing = Math.atan2(R.dir.x, R.dir.z); const nx = e.pos.x + R.dir.x * s * dt, nz = e.pos.z + R.dir.z * s * dt, wand = o.trifft(t1.set(e.pos.x, e.pos.y + .9, e.pos.z), t2.set(e.pos.x + R.dir.x * (s * dt + 1.0), e.pos.y + .9, e.pos.z + R.dir.z * (s * dt + 1.0))) < 1;
          if (wand) {
            o.bruch224?.(V(nx+R.dir.x,e.pos.y+1.3,nz+R.dir.z),R.phase===2?2:1);
            S.zaehler.abgewuergt++; neu(e, 'abgewuergt', { dauer: 3.3 }); const m = V(e.pos.x + R.dir.x * .9, e.pos.y, e.pos.z + R.dir.z * .9); o.einschlag(m, 1.2); o.funken(V(m.x, m.y + 1.2, m.z), 2.6, 0xffc070); o.klang('krach'); o.ruck(.5); o.zeitlupe(.22); o.popupWelt('Motor abgewürgt!', e.pos, '#ffe0a0'); break; }
          if (!frei(nx, nz, e.pos.y) && R.t > .2) { neu(e, 'bremst'); break; } e.pos.x = nx; e.pos.z = nz; e.pos.y = o.boden(nx, nz, e.pos.y + .8); if (Math.random() < .8) o.staub(V(e.pos.x - R.dir.x * .9 + zu() * .5, e.pos.y, e.pos.z - R.dir.z * .9 + zu() * .5), .8); if (Math.random() < .5) o.funken(V(e.pos.x - R.dir.x * .6 + zu() * .5, e.pos.y + .1, e.pos.z - R.dir.z * .6), .4, 0xffb050);
          if (!R.hat && d < 1.55 && Math.abs(p.pos.y - e.pos.y) < 1.3) { R.hat = true; o.verletze(W.fahrt, e.pos, 11); } if (R.t > 1.55) neu(e, 'bremst'); break; }
        case 'bremst': { P = mix(H.kniet, H.steht, glatt(R.t / .5)); w = 1; const s = 7 * (1 - R.t / .5); if (s > 0 && R.dir && frei(e.pos.x + R.dir.x * s * dt, e.pos.z + R.dir.z * s * dt, e.pos.y)) { e.pos.x += R.dir.x * s * dt; e.pos.z += R.dir.z * s * dt; o.staub(V(e.pos.x, e.pos.y, e.pos.z), .5); } if (R.t > .55) neu(e, 'steht'); break; }
        case 'abgewuergt': { P = mix(H.kniet, H.offen, glatt(R.t / .3)); P = Object.assign({}, P); P.h = P.h.slice(); P.h[2] += .012 * Math.sin(R.uhr * 4); w = 1; if (Math.random() < dt * 14) o.wolke(t1.set(e.pos.x + zu() * .3, e.pos.y + 1.5 * gr, e.pos.z + zu() * .3), 'dunkel', .42); if (R.t > R.dauer || R.satt > .19) { o.klang('motor'); neu(e, 'steht'); } break; }
      }
      if (S.schrott && Math.random() < dt * 5) { o.wolke(t1.set(e.pos.x + zu() * .4, e.pos.y + 1.7 * gr, e.pos.z + zu() * .4), 'dunkel', .34); if (Math.random() < .4) o.funken(t1, .5, 0xffc070); }
      if (gang) w = 0;
      if (R.geholt > 0 && offen(R)) { P = Object.assign({}, P); P.s = P.s.slice(); P.s[0] -= .22 * R.geholt / .2; }
      v.play(gang ? 'walk' : 'idle', { t: o.zeit(), speed: gang, speed01: gang / 7, phase: e.phase || 0 }, dt); v.root.position.copy(e.pos); v.root.rotation.set(0, e.facing, 0); v.root.visible = true; pose(e, P, w); void fuss; e.warnT = 0; if (e.hpBar && e.hpBar.g) e.hpBar.g.visible = false; if (e.eliteZeichen) e.eliteZeichen.visible = true; return true;
    };
    function bahnZeig(e, l, b, u) { bahn.visible = true; const f = Math.sin(e.facing), c = Math.cos(e.facing); bahn.position.set(e.pos.x + f * (l / 2 + .8), e.pos.y + .06, e.pos.z + c * (l / 2 + .8)); bahn.rotation.set(0, e.facing, 0); bahn.scale.set(b, 1, l / 2); bahn.material.uniforms.u.value = klemm(u, 0, 1); bahn.material.uniforms.a.value = .8; }
    /* Vier Treffer, und er laesst vom Haus ab */
    function gestoert(e) { const R = e.kran; if ((R.stoer || 0) < 4) return false; S.zaehler.gestoert = (S.zaehler.gestoert || 0) + 1; o.popupWelt('Vom Haus weg!', e.pos, '#9bffb1'); o.klang('stahl'); o.ruck(.25); setz('schleift'); B.v.set(zu() * 3, 1, zu() * 3); neu(e, 'schwindel', { dauer: 2.6 }); return true; }
    /* ---- BASALT hilft: eine Saeule waechst der Kugel oder dem Fahrgestell in den Weg ---- */
    function hilfeTakt(e, dt) {
      const R = e.kran, h = o.helfer && o.helfer(); if (!h) { S.hilfe = null; return; } void dt;
      if (R.z === 'kreisel' && !R.hilf && R.t > .75) { R.hilf = true; const w = B.w + 1.5, r = 3.6; S.hilfe = { w, x: e.pos.x + Math.sin(w) * r, z: e.pos.z + Math.cos(w) * r }; h.saeule(S.hilfe.x, S.hilfe.z, 2.5, 1.0); S.zaehler.hilfe = (S.zaehler.hilfe || 0) + 1; }
      if (R.z === 'kreisel' && S.hilfe && R.hilf && B.w >= S.hilfe.w - .12) { const m = V(S.hilfe.x, e.pos.y + 1, S.hilfe.z); S.hilfe = null; B.pos.copy(m); o.funken(m, 2.4, 0xffc070); o.klang('stahl'); o.klang('krach'); o.ruck(.4); o.zeitlupe(.18); neu(e, 'schwindel', { dauer: 3.0 }); setz('schleift'); B.v.set(-Math.cos(B.w) * 3, 2, Math.sin(B.w) * 3); o.popupWelt('BASALT stoppt die Kugel!', m, '#ffb07a'); }
      if (R.z === 'faehrt' && !R.hilf && R.t > .22 && R.t < 1.2 && R.dir) { R.hilf = true; const x = e.pos.x + R.dir.x * 4.6, z = e.pos.z + R.dir.z * 4.6; h.saeule(x, z, 2.2, 1.1); S.hilfe = { fahrt: true, x, z }; S.zaehler.hilfe = (S.zaehler.hilfe || 0) + 1; }
      if (R.z === 'faehrt' && S.hilfe && S.hilfe.fahrt && Math.hypot(S.hilfe.x - e.pos.x, S.hilfe.z - e.pos.z) < 1.5) { const m = V(S.hilfe.x, e.pos.y, S.hilfe.z); S.hilfe = null; S.zaehler.abgewuergt++; o.einschlag(m, 1.1); o.funken(V(m.x, m.y + 1.1, m.z), 2.6, 0xffc070); o.klang('krach'); o.ruck(.5); o.zeitlupe(.2); neu(e, 'abgewuergt', { dauer: 3.3 }); o.popupWelt('Gegen den Stein gefahren!', m, '#ffb07a'); }
      if (R.z !== 'kreisel' && R.z !== 'faehrt') S.hilfe = null;
    }
    function einschlag(e, ort) {
      o.druck224?.(ort,3.8);
      if(e.kran.phase>0){
        // Der orange Ring kündigt ein überspringbares Nachbeben an.
        e.kran.beben={ort:ort.clone(),t:.72,r:e.kran.phase===2?7.2:5.8};
        o.ring(ort,e.kran.beben.r,0xff7840);
      }
      o.einschlag(ort, 1.5); o.ruck(.5); o.klang('wucht'); o.staub(ort, 2.6); o.ring(ort, 7, 0xffc070); o.funken(V(ort.x, ort.y + .3, ort.z), 1.6, 0xffc070); if (!trifftHeld(V(ort.x, ort.y + .9, ort.z), 2.4, W.birne, 9)) { const d = Math.hypot(p.pos.x - ort.x, p.pos.z - ort.z); if (d < 5 && p.onGround && Math.abs(p.pos.y - ort.y) < 1) o.verletze(W.welle, ort, 5); }
    }
    function losreissen(e) { neu(e, 'reisst'); B.zittern = 0; setz('zurueck', { d: .42 }); o.klang('reisst'); o.einschlag(B.ziel.clone(), .5); o.staub(B.ziel, 1.4); o.ruck(.2); }

    /* ---- Im Film: die Kugel macht, was das Drehbuch sagt ---- */
    S.film = function (art, w) { const e = S.an; if (!e) return; w = w || {}; if (art === 'kreist') { setz('kreist', { w: B.w, r: w.r || 1.5, mitte: null, hoehe: w.hoch || .8 }); S.filmDreh = w.tempo || 7; } else if (art === 'hoch') setz('hoch', { d: w.d || .4 }); else if (art === 'faellt') { setz('faellt', { d: w.d || .2 }); B.ziel.copy(w.ort); B.ziel.y += R0 * .5; } else if (art === 'wurf') { setz('wurf', { d: w.d || .25 }); B.ziel.copy(w.ort); } else if (art === 'folgt') { setz('folgt'); B.fn = w.fn; } else if (art === 'liegt') setz('zurueck', { d: .4 }); else setz(art); };
    S.takt = function (dt) {
      const e = S.an; g.visible = !!(e && e.visual && e.visual.root.visible && e.visual.eigenerKoerper === 'ABRISS' && !(e.dead && e.dieT > 2.5)); if (!e) return; if (o.lebt && !o.lebt(e)) { S.ende(); g.visible = false; return; }
      { const f = o.film() && o.film().an, R = e.kran; if (!f && !e.dead && R && R.z === 'steht' && B.m !== 'schleift' && B.m !== 'zurueck') setz('zurueck', { d: .4 }); }
      if (!g.visible) return; if (B.m === 'kreist' && o.film() && o.film().an) B.w += (S.filmDreh || 7) * dt; if (e.dead && B.m !== 'schleift') setz('schleift'); if (e.dead) { ziel.visible = bahn.visible = false; } birneTakt(e, dt);
    };
    return S;
  };
})();
