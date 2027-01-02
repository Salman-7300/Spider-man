/* ======================= Retten: jeder Held auf seine Art =======================
   Jemand haengt an der Dachkante. Bisher stand er in der Luft und jubelte,
   und jeder Held hielt ihn am selben Netz. Jetzt haengt er wirklich mit
   beiden Haenden an der Kante, rutscht ab, strampelt - und gerettet wird er so:
     SALTO   zieht ihn am Netz herauf und nimmt ihn auf den Ruecken
     KOBALT  fliegt hin, nimmt ihn auf beide Arme und traegt ihn hinunter
     ORKAN   ruft eine Windsaeule, die ihn sanft auf die Strasse stellt
     SEHNE   schiesst einen Seilpfeil in die Kante, er rutscht am Seil hinab
   Die Person bleibt ein Passant der Stadt; den Ablauf (Zeit, Punkte, Ende)
   fuehrt weiter evAblaufDach in game.js.
   window.CITY_RETTUNG(THREE, o) -> { text, weite, greife, bild, nach, tragend } */
(function () {
  'use strict';
  window.CITY_RETTUNG = function (T, o) {
    const p = o.player, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, gl = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    const ART = { haupt: 'netz', kobalt: 'arme', orkan: 'wind', sehne: 'seil', basalt: 'arme' }, art = () => ART[o.held()] || 'arme';
    const TEXT = { netz: 'Am Netz heraufziehen', arme: 'Auf die Arme nehmen', wind: 'Mit dem Wind auffangen', seil: 'Seilpfeil schießen' }, WEIT = { netz: 6, arme: 3.4, wind: 26, seil: 30 }, FANG = { netz: 9, arme: 5.5, wind: 14, seil: 11 };
    const S = { zaehler: { netz: 0, arme: 0, wind: 0, seil: 0, unten: 0 }, wer: null };
    S.text = () => TEXT[art()]; S.weite = () => WEIT[art()]; S.fangWeite = () => FANG[art()]; S.art = art;
    S.ansage = (imFall) => ({ netz: '🕸️ ' + (imFall ? 'Gefangen' : 'Er hat dich') + '! Bring ihn auf die Straße', arme: '💪 ' + (imFall ? 'Aufgefangen' : 'Du hast ihn') + '! Flieg ihn hinunter', wind: '🌪️ Der Wind trägt ihn hinunter', seil: '🏹 Er rutscht am Seil hinunter' })[art()];
    S.ziel = () => ({ netz: 'Person sicher auf die Straße bringen', arme: 'Person sicher auf die Straße bringen', wind: 'Der Wind setzt ihn ab …', seil: 'Er rutscht am Seil hinunter …' })[art()];

    /* ================= Haltungen: [vor, links, hoch] von den Fuessen aus ================= */
    const zu = (l, r) => ({ l: ['halten', ...(l || [[1, 0, .05], [0, 0, -1]])], r: ['halten', ...(r || l || [[1, 0, .05], [0, 0, -1]])] }), Q_ = {};
    const HAENGT = { b: 0, fest: true, h: [.06, 0, .95, .05, 0, 0], s: [-.10, 0, 0], k: [0, 0], kopf: [-.42, 0], hl: [.40, .20, 2.05], hr: [.40, -.20, 2.05], fl: [-.04, .10, .15, .95], fr: [.05, -.10, .22, .95], hand: zu() };
    const FAELLT = { b: 0, fest: true, h: [0, 0, .95, .25, 0, .1], s: [-.15, .1, 0], k: [0, 0], kopf: [-.2, .2], hl: [.20, .62, 1.62], hr: [.05, -.66, 1.70], fl: [.25, .20, .26, .6], fr: [-.26, -.22, .32, .9], hand: { l: ['offen', [.2, 1, .3], [0, .3, -1]], r: ['offen', [.2, -1, .3], [0, -.3, -1]] } };
    const RUECKEN = { b: 0, fest: true, h: [0, 0, .95, .10, 0, 0], s: [.10, 0, 0], k: [0, 0], kopf: [.02, .34], hl: [.33, .05, 1.36], hr: [.33, -.05, 1.30], fl: [.20, .27, .46, .55], fr: [.20, -.27, .44, .55], hand: { l: ['locker', [.4, -1, -.1], [-.9, 0, -.2]], r: ['locker', [.4, 1, -.1], [-.9, 0, -.2]] } };
    const LIEGT = { b: 0, fest: true, h: [0, 0, .95, 0, 0, 0], s: [.22, 0, 0], k: [0, 0], kopf: [.10, .42], hl: [.36, .40, 1.40], hr: [.25, .04, 1.10], fl: [.60, .10, .62, .75], fr: [.55, -.08, .55, .80], hand: { l: ['locker', [.3, .8, .2], [0, 0, -1]], r: ['locker', [.2, .9, 0], [-1, 0, 0]] } };
    const SCHWEBT = { b: 0, fest: true, h: [0, 0, .95, .12, 0, 0], s: [-.12, 0, 0], k: [0, 0], kopf: [.10, 0], hl: [.18, .60, 1.26], hr: [.12, -.62, 1.32], fl: [.12, .16, .20, .75], fr: [-.16, -.15, .27, .85], hand: { l: ['offen', [.3, 1, .1], [0, 0, -1]], r: ['offen', [.3, -1, .1], [0, 0, -1]] } };
    const SEIL = { b: 0, fest: true, h: [-.14, 0, .95, .06, 0, 0], s: [.04, 0, 0], k: [0, 0], kopf: [-.10, .25], hl: [.17, .03, 1.86], hr: [.17, -.02, 1.62], fl: [.17, .07, .36, .7], fr: [.19, -.06, .30, .7], hand: { l: ['faust', [.1, -.2, 1], [-1, 0, 0]], r: ['faust', [.1, .2, 1], [-1, 0, 0]] } };
    const misch = (a, b, u) => a.map((x, i) => x + ((b[i] || 0) - x) * u);
    function blende(A, B, u) { if (u <= 0) return A; if (u >= 1) return B; const Q = { b: 0, fest: true, hand: u < .5 ? A.hand : B.hand }; for (const k of ['h', 's', 'k', 'kopf', 'hl', 'hr', 'fl', 'fr']) Q[k] = misch(A[k], B[k], u); return Q; }

    /* Was in den Haenden oder unterm Arm klemmt, bleibt solange weg. */
    function leer(c, r) { if (r.weg) return; r.weg = (c.visual.traegt || []).concat(c.visual.nurStehend || []).filter((q) => q && q.visible); if (c.handy) c.handy.visible = false; if (c.schirm && c.schirm.visible) r.weg.push(c.schirm); }
    function haendeLeer(c, r) { leer(c, r); for (const q of r.weg) q.visible = false; if (c.handy) c.handy.visible = false; }
    S.wieder = function (c, r) { if (r && r.weg) { for (const q of r.weg) q.visible = true; r.weg = null; } if (S.wer === c) S.wer = null; };

    /* ================= Darstellung ================= */
    const _a = V(), _b = V(), _c = V(), _L = V(), _U = V(), _F = V(), _m = new T.Matrix4(), _q = new T.Quaternion(), _g = V();
    function pose(c, Q, dt, takt) { const v = c.visual; v.root.position.copy(c.pos); v.root.rotation.set(0, c.facing, 0); v.root.visible = true; v.play('warten', { phase: c.phase, speed01: 0, speed: 0, t: takt }, dt); if (v.bodenRuhig) v.bodenRuhig(1); v.root.updateMatrixWorld(true); o.lege(v, Q, c.pos, c.facing, 1); }

    /* Haengt an der Kante: beide Haende oben, die Beine strampeln, ab und zu rutscht eine Hand ab */
    S.haenge = function (c, r, D, rest, dt, zeit) {
      haendeLeer(c, r); const w = r.t, eng = klemm(1 - rest / 7, 0, 1), zyk = 3.6 - 1.2 * eng, u = (w % zyk) / zyk, li = Math.floor(w / zyk) % 2, los = w > 1.2 ? Math.sin(Math.PI * gl(.52, 1, u)) ** 2 * (.55 + .45 * eng) : 0, st = w * (5.2 + 2.4 * eng), kick = .16 + .08 * eng;
      c.facing = Math.atan2(-D.nx, -D.nz); const sw = Math.sin(w * 2.1) * .035; if (r.hoch === undefined) r.hoch = 2.02; c.pos.set(D.hx + D.nz * sw, D.dachY - r.hoch, D.hz - D.nx * sw);
      const Q = Object.assign(Q_, HAENGT); Q.fl = [-.04 + kick * Math.sin(st), .10, .15 + .10 * Math.max(0, Math.sin(st)), .95]; Q.fr = [.05 - kick * Math.sin(st + .5), -.10, .20 + .10 * Math.max(0, -Math.sin(st + .5)), .95]; Q.h = [.06, sw + (li ? .05 : -.05) * los, .95, .05, .22 * los * (li ? 1 : -1), .10 * los * (li ? -1 : 1)];
      const da = Math.hypot(p.pos.x - c.pos.x, p.pos.z - c.pos.z); let dreh = Math.atan2(p.pos.x - c.pos.x, p.pos.z - c.pos.z) - c.facing; dreh = Math.atan2(Math.sin(dreh), Math.cos(dreh)); Q.kopf = [-.42, da < 40 ? klemm(dreh, -.8, .8) * .8 : Math.sin(w * .8) * .3];
      const h = [.40, .20, 2.05], ab = (s) => [h[0] - .14 * los, s * (.20 + .22 * los), 2.05 - .62 * los]; Q.hl = li ? ab(1) : [h[0], .20, h[2]]; Q.hr = li ? [h[0], -.20, h[2]] : ab(-1); pose(c, Q, dt, zeit);
      /* Jeder ist anders gross: gemessen wird die Hand, die haelt; sie liegt auf der Kante. */
      const H = c.visual.knochen && c.visual.knochen[li ? 'righthand' : 'lefthand']; if (H) { H.getWorldPosition(_a); r.hoch += klemm(_a.y - (D.dachY + .045), -.3, .3) * Math.min(1, dt * 10 + (r.t < .1 ? 1 : 0)); }
    };
    S.falle = function (c, r, dt, zeit) { haendeLeer(c, r); const Q = Object.assign(Q_, FAELLT), s = r.t * 9; Q.hl = [.20 + .16 * Math.sin(s), .62, 1.55 + .22 * Math.cos(s)]; Q.hr = [.05 + .16 * Math.cos(s * 1.1), -.66, 1.6 + .22 * Math.sin(s * 1.1)]; Q.fl = [.25 * Math.sin(s * .8), .18, .26, .8]; Q.fr = [-.25 * Math.sin(s * .8), -.18, .30, .8]; pose(c, Q, dt, zeit); };

    /* ================= Zugreifen ================= */
    let seil = null, wind = null;
    S.greife = function (c, r, D) {
      r.art = art(); r.g = 0; r.von = c.pos.clone(); r.vonRy = c.facing; r.D = D; r.imFall = r.zustand === 'faellt'; r.t = 0; r.bodenT = 0; r.vx = r.vy = r.vz = 0; S.zaehler[r.art]++; S.wer = c;
      if (r.art === 'netz') { o.wurf(V(c.pos.x, c.pos.y + 1.5, c.pos.z)); r.zustand = 'getragen'; return; }
      if (r.art === 'arme') { r.zustand = 'getragen'; return; }
      p.facing = Math.atan2(c.pos.x - p.pos.x, c.pos.z - p.pos.z); r.zustand = 'schwebt'; const n = r.art === 'wind' ? 2.6 : .62; r.ab = c.pos.clone(); r.boden = V(D.hx + D.nx * n, 0, D.hz + D.nz * n); r.boden.y = o.boden(r.boden.x, r.boden.z, 1.5); r.los = 0;
      if (r.art === 'seil') { r.z = 'schuss'; const fl = () => { r.z = 'fliegt'; r.fT = 0; r.von2 = o.hand(V(), 'L'); if (o.SFX.ton) o.SFX.ton('wusch', { v: .5 }); }; if (!o.schuss || !o.schuss(V(D.hx - D.nx * .3, D.dachY, D.hz - D.nz * .3), fl)) fl(); }
      else { r.z = 'wind'; if (o.windRuf) o.windRuf(c.pos); }
    };

    /* ================= Hinunter: Wind und Seil (Zustand 'schwebt') ================= */
    S.schwebe = function (c, r, dt, zeit) {
      haendeLeer(c, r); const D = r.D; r.los += dt; let fertig = false;
      if (r.art === 'wind') {
        const H = Math.max(1, r.ab.y - r.boden.y), dauer = 1.1 + H / 7.5, u = klemm(r.los / dauer, 0, 1), k = gl(0, 1, u), aus = gl(0, .22, u), y = r.ab.y + .55 * Math.sin(Math.PI * klemm(u / .24, 0, 1)) * (r.imFall ? 0 : 1) - (r.ab.y - r.boden.y) * (u < .12 ? 0 : (u - .12) / .88 * (.35 + .65 * k)), a = u * 7.5, rr = .55 * Math.sin(Math.PI * u);
        c.pos.set(r.ab.x + (r.boden.x - r.ab.x) * aus + Math.cos(a) * rr, Math.max(r.boden.y, y), r.ab.z + (r.boden.z - r.ab.z) * aus + Math.sin(a) * rr); c.facing = r.vonRy + 4.4 * k; const st = 1 - gl(.93, 1, u), Q = Object.assign({}, blende(HAENGT, SCHWEBT, gl(0, .10, u))); Q.fl = [Q.fl[0], Q.fl[1], .10 + (Q.fl[2] - .10) * st, Q.fl[3] * st]; Q.fr = [Q.fr[0] * st, Q.fr[1], .10 + (Q.fr[2] - .10) * st, Q.fr[3] * st];
        const q = Q; q.hl = [Q.hl[0], Q.hl[1], Q.hl[2] + .10 * Math.sin(zeit * 4)]; q.hr = [Q.hr[0], Q.hr[1], Q.hr[2] + .10 * Math.sin(zeit * 4 + 1.7)]; pose(c, q, dt, zeit); windBild(c, r, u, dt); fertig = u >= 1;
      } else {
        if (r.z === 'schuss') { r.los = 0; if (r.t > 1.6) { r.z = 'fliegt'; r.fT = 0; r.von2 = o.hand(V(), 'L'); } S.haenge(c, r, D, 9, dt, zeit); seilBild(null); return false; }
        const an = _b.set(D.hx - D.nx * .16, D.dachY + .05, D.hz - D.nz * .16); if (r.imFall) an.set(D.hx, D.dachY + .05, D.hz);
        if (r.z === 'fliegt') { r.fT += dt; r.los = 0; const w = r.von2.distanceTo(an) / 62; const u = klemm(r.fT / Math.max(.05, w), 0, 1); if (r.imFall) S.falle(c, r, dt, zeit); else S.haenge(c, r, D, 9, dt, zeit); r.spitze = r.von2.clone().lerp(an, u); seilBild(r, dt); if (u >= 1) { r.z = 'seil'; r.ab = c.pos.clone(); if (o.SFX.crash) o.SFX.crash(.08, 0); o.funken(an.clone(), .8, 0xd8c79a); } return false; }
        r.spitze = an.clone(); const H = Math.max(1, r.ab.y - r.boden.y), greif_ = gl(0, .45, r.los), t2 = Math.max(0, r.los - .45), dauer = H / 6.2 + .5, u = klemm(t2 / dauer, 0, 1), k = u < .12 ? u * u / .24 : (u - .06) / .94, rutsch = klemm(k, 0, 1);
        const sx = D.hx + D.nx * .62, sz = D.hz + D.nz * .62, zieh = greif_, pendel = Math.sin(r.los * 2.4) * .07 * (1 - u); c.pos.set(r.ab.x + (sx + D.nz * pendel - r.ab.x) * zieh, r.ab.y + (r.boden.y - r.ab.y) * rutsch, r.ab.z + (sz - D.nx * pendel - r.ab.z) * zieh); c.facing = r.vonRy + Math.sin(r.los * 1.7) * .25 * (1 - u);
        const st = gl(.94, 1, u), Q = Object.assign({}, blende(HAENGT, SEIL, greif_)); if (st > 0) { Q.fl = misch(Q.fl, [.05, .11, .10, 0], st); Q.fr = misch(Q.fr, [-.04, -.11, .10, 0], st); } pose(c, Q, dt, zeit); seilBild(r, dt); fertig = u >= 1;
      }
      if (fertig) { c.pos.y = o.boden(c.pos.x, c.pos.z, c.pos.y + 1); S.zaehler.unten++; r.nachT = 1.4; S.nachlauf = r; return true; }
      return false;
    };
    /* Seil vom Pfeil in der Kante bis zur Strasse */
    function seilBauen() { o.optik(() => { seil = new T.Group(); seil.name = 'Rettungsseil'; const m = new T.MeshPhongMaterial({ color: 0xc9b58a, shininess: 12 }), N = 26, geo = new T.CylinderGeometry(.016, .016, 1, 7, N); const s = new T.Mesh(geo, m); s.frustumCulled = false; s.castShadow = true; seil.add(s); seil.userData = { s, basis: geo.attributes.position.array.slice(), N }; const pf = o.pfeil ? o.pfeil() : new T.Mesh(new T.CylinderGeometry(.008, .008, .8, 6).rotateX(Math.PI / 2), m); seil.add(pf); seil.userData.pf = pf; const rolle = new T.Mesh(new T.TorusGeometry(.20, .035, 6, 18), m); rolle.rotation.x = Math.PI / 2; seil.add(rolle); seil.userData.rolle = rolle; seil.visible = false; o.szene.add(seil); }); }
    function seilBild(r, dt) {
      if (!r || !r.spitze) { if (seil) seil.visible = false; return; } if (!seil) seilBauen(); const U = seil.userData, D = r.D, an = r.spitze, flug = r.z === 'fliegt', lang = flug ? 0 : klemm((r.seilL = (r.seilL || 0) + (dt || 0) * 34), 0, an.y - r.boden.y - .06), a = U.s.geometry.attributes.position, B = U.basis; seil.visible = true;
      /* Im Flug zieht der Pfeil das Seil hinter sich her, danach faellt es an der Wand hinunter */
      const von = flug ? r.von2 : an, zuP = flug ? an : _c.set(D.hx + D.nx * .60, an.y - lang, D.hz + D.nz * .60), kante = flug ? null : _a.set(D.hx + D.nx * .42, an.y + .02, D.hz + D.nz * .42), w = r.los || 0;
      for (let i = 0; i < a.count; i++) { const t = .5 - B[i * 3 + 1]; let x, y, z; if (flug) { x = von.x + (zuP.x - von.x) * t; y = von.y + (zuP.y - von.y) * t - Math.sin(Math.PI * t) * .5; z = von.z + (zuP.z - von.z) * t; a.setXYZ(i, x + B[i * 3], y + B[i * 3 + 2], z); } else { if (t < .10) { const q = t / .10; x = an.x + (kante.x - an.x) * q; y = an.y + .03 * Math.sin(Math.PI * q); z = an.z + (kante.z - an.z) * q; } else { const q = (t - .10) / .90; x = kante.x + (zuP.x - kante.x) * Math.min(1, q * 6); z = kante.z + (zuP.z - kante.z) * Math.min(1, q * 6); y = kante.y + (zuP.y - kante.y) * q; const s = Math.sin(q * 6 - w * 5) * .05 * q * (1 - gl(1, 4, w)); x += D.nz * s; z -= D.nx * s; } a.setXYZ(i, x + B[i * 3], y, z + B[i * 3 + 2]); } }
      a.needsUpdate = true; if (dt) U.s.geometry.computeVertexNormals(); U.pf.position.copy(an); if (flug) { _g.copy(an).sub(r.von2); U.pf.lookAt(an.x + _g.x, an.y + _g.y, an.z + _g.z); } else { U.pf.lookAt(an.x - D.nx, an.y - 1.1, an.z - D.nz); } U.rolle.visible = !flug && lang > an.y - r.boden.y - .1; U.rolle.position.set(D.hx + D.nx * .62, r.boden.y + .04, D.hz + D.nz * .62);
    }
    /* Windsaeule: drei gedrehte Baender und Blaetter, die um ihn kreisen */
    function windBauen() {
      o.optik(() => {
        wind = new T.Group(); wind.name = 'Windsaeule'; const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { z: { value: 0 }, a: { value: 0 }, h: { value: 1 } }, vertexShader: 'uniform float z;varying vec2 u;varying float s;void main(){u=uv;vec3 q=position;q.x+=sin(z*2.3+uv.y*5.)*.22;q.z+=cos(z*1.9+uv.y*4.)*.22;vec4 m=modelViewMatrix*vec4(q,1.);s=abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',
          fragmentShader: 'uniform float z,a,h;varying vec2 u;varying float s;float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85);}float r2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}void main(){float w=mod(u.x*9.+u.y*3.*h-z*5.5,9.);float n=r2(vec2(w,u.y*2.2*h-z*2.4))*.62+r2(vec2(w*2.,u.y*5.*h-z*4.))*.38;float k=smoothstep(.42,.72,n)*smoothstep(0.,.10,u.y)*smoothstep(1.,.86,u.y)*(.35+.65*s);gl_FragColor=vec4(mix(vec3(.62,.66,.86),vec3(.95,.97,1.),n),clamp(k,0.,1.)*a*.55);}' });
        for (const [r1, r2] of [[1.9, 1.35], [1.25, .85]]) { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, 1, 24, 18, true).translate(0, .5, 0), mat); m.frustumCulled = false; m.renderOrder = 6; wind.add(m); } const b = new T.InstancedMesh(new T.PlaneGeometry(.09, .05), new T.MeshLambertMaterial({ color: 0x8a9a4a, side: T.DoubleSide }), 34); b.frustumCulled = false; wind.userData = { mat, b }; o.szene.add(b); wind.visible = b.visible = false; o.szene.add(wind);
      });
    }
    function windBild(c, r, u, dt) {
      if (!wind) windBauen(); const W = wind.userData, an = gl(0, .08, u) * (1 - gl(.9, 1, u)) * (r.nachT === undefined ? 1 : klemm(r.nachT, 0, 1)), oben = c.pos.y + 2.4, H = Math.max(2, oben - r.boden.y); wind.visible = W.b.visible = an > .01; r.wU = (r.wU || 0) + dt; W.mat.uniforms.z.value = r.wU; W.mat.uniforms.a.value = an * (o.hell ? .5 + .5 * o.hell() : 1); W.mat.uniforms.h.value = H / 6; wind.position.set((c.pos.x + r.boden.x) / 2, r.boden.y, (c.pos.z + r.boden.z) / 2); wind.scale.set(1, H, 1);
      for (let i = 0; i < 34; i++) { const s = (i * .618) % 1, y = (s + r.wU * (.16 + .1 * ((i * 7) % 5) / 5)) % 1, a = r.wU * (3.2 + (i % 4)) + i * 2.4, R = 1.0 + .7 * ((i * 13) % 7) / 7; _m.makeRotationFromEuler(new T.Euler(a, a * 1.3, i)); _m.setPosition(wind.position.x + Math.cos(a) * R, r.boden.y + y * H, wind.position.z + Math.sin(a) * R); W.b.setMatrixAt(i, _m); } W.b.instanceMatrix.needsUpdate = true;
    }

    /* ================= Tragen: nach der Pose des Helden ================= */
    /* Starr an den Koerper des Helden gehaengt: Haltung im Ursprung legen, dann die ganze Figur mitdrehen */
    S.traegt = () => S.tragend(S.wer);
    S.tragend = (c) => !!(c && c.dachRettung && c.dachRettung.zustand === 'getragen');
    S.nach = function (hv, dt, zeit) {
      if (S.nachlauf) { const r = S.nachlauf; r.nachT -= dt; if (r.nachT <= 0) { S.nachlauf = null; if (seil) seil.visible = false; if (wind) wind.visible = wind.userData.b.visible = false; } else if (r.art === 'seil') { r.los += dt; seilBild(r, dt); } else windBild({ pos: r.boden }, r, .89, dt); }
      const c = S.wer; if (!S.tragend(c) || !hv || !hv.knochen) return false; const r = c.dachRettung, K = hv.knochen, v = c.visual; if (!K.hips || !K.neck || !K.leftarm) return false; haendeLeer(c, r); r.g = Math.min(1, (r.g || 0) + dt / (r.art === 'netz' ? .62 : .42)); const g = gl(0, 1, r.g); hv.root.updateMatrixWorld(true);
      K.hips.getWorldPosition(_a); K.neck.getWorldPosition(_b); K.leftarm.getWorldPosition(_L); K.rightarm.getWorldPosition(_c); _L.sub(_c).normalize(); _U.copy(_b).sub(_a).normalize(); _F.crossVectors(_L, _U).normalize(); _L.crossVectors(_U, _F).normalize(); const hoch = v.knochen.hips.userData.ruheOrt ? v.knochen.hips.userData.ruheOrt.y : .95; let Q, X, Y, Z, O = _g;
      if (r.art === 'netz') { Q = blende(HAENGT, RUECKEN, g); X = _L; Y = _U; Z = _F; O.copy(_a).addScaledVector(_F, -.235).addScaledVector(_U, .06 - hoch); }
      else {
        /* Quer vor der Brust: Kopf rechts vom Helden, Knie links, Gesicht nach oben */
        const F = V(_F.x, _F.y * .6, _F.z).normalize(), L = V(_L.x, 0, _L.z).normalize(); Y = V().addScaledVector(L, -.80).add(V(0, .60, 0)).normalize(); Z = V(0, .80, 0).addScaledVector(L, .60).addScaledVector(F, .10); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X = V().crossVectors(Y, Z); Q = Object.assign({}, blende(HAENGT, LIEGT, g)); const st = Math.sin(zeit * 1.3) * .015; O.copy(_b).lerp(_a, .52).addScaledVector(F, o.dick && o.dick() ? .50 : .40).addScaledVector(L, .05); O.y += st; O.addScaledVector(Y, -hoch);
        /* Sein linker Arm liegt um den Nacken des Helden */
        const n = V().copy(_b).addScaledVector(_F, -.10).addScaledVector(_L, .08).sub(O); Q.hl = misch(Q.hl, [n.dot(Z), n.dot(X), n.dot(Y)], g);
      }
      c.pos.set(0, 0, 0); const ry = c.facing; v.root.position.set(0, 0, 0); v.root.rotation.set(0, 0, 0); v.root.quaternion.identity(); v.root.visible = true; v.play('warten', { phase: c.phase, speed01: 0, speed: 0, t: zeit }, dt); if (v.bodenRuhig) v.bodenRuhig(1); v.root.updateMatrixWorld(true); o.lege(v, Q, c.pos, 0, 1);
      _q.setFromRotationMatrix(_m.makeBasis(X, Y, Z)); if (g < 1) { const q0 = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), r.vonRy); q0.slerp(_q, g); _q.copy(q0); const bg = Math.sin(Math.PI * g) * .5; O.set(r.von.x + (O.x - r.von.x) * g, r.von.y + (O.y - r.von.y) * g + bg, r.von.z + (O.z - r.von.z) * g); }
      v.root.quaternion.copy(_q); v.root.position.copy(O); v.root.updateMatrixWorld(true); c.pos.copy(O); c.facing = p.facing; r.sitz = O.clone();
      if (r.art === 'netz') { if (g < .9) o.faden(o.hand(V(), 'R'), V(O.x, O.y + 1.3, O.z)); else o.faden(null); }
      else if (hv.greif && g > .15) { const B = v.knochen, k = gl(.15, .8, g); B.spine1.getWorldPosition(_c); _c.addScaledVector(Z, -.13); hv.greif('right', _c.clone(), k); B.leftleg.getWorldPosition(_a); B.rightleg.getWorldPosition(_b); _a.lerp(_b, .5).addScaledVector(Z, -.10).addScaledVector(Y, -.02); hv.greif('left', _a.clone(), k); hv.root.updateMatrixWorld(true); }
      return true;
    };
    /* Abgesetzt: wieder aufrecht hinstellen */
    S.absetzen = function (c, r) { if (r.art === 'netz') o.faden(null); const v = c.visual; if (v.gelegt && o.zurueck) o.zurueck(v); v.root.rotation.set(0, c.facing, 0); S.wieder(c, r); S.zaehler.unten++; };
    return S;
  };
})();
