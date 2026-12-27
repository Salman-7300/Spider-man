/* ======================= Ueberladung: der Kampf gegen den ENFORCER =======================
   Der ENFORCER ist eine Maschine am Stromnetz der Stadt. Alle paar Sekunden
   bleibt er stehen und saugt sich voll: Blitze laufen aus der Strasse in
   seine Faeuste. Vier Treffer in dieser Zeit, und er bekommt einen
   Kurzschluss - dann steht er offen. Sonst haemmert er beide Faeuste in den
   Boden, und Stromringe laufen ueber die Strasse: drueberspringen.

   Ist ORKAN dabei, zieht er ihm die Ladung weg. Danach steckt der Blitz
   einige Sekunden in den Schlaegen des Helden.

   window.CITY_LADUNG(THREE, o) -> { beginne, fuehrt, faktor, getroffen, takt, geladen } */
(function () {
  'use strict';
  window.CITY_LADUNG = function (T, o) {
    const p = o.player, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, glatt = (u) => { u = klemm(u, 0, 1); return u * u * (3 - 2 * u); }, zu = () => Math.random() * 2 - 1, kreis = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const W = { pause: [7.6, 6.9, 5.9], laden: [2.3, 2.1, 1.9], ringe: [2, 3, 4], tempo: [8.2, 9.2, 10.2], schaden: 14, weit: 17, treffer: 4, kurz: 2.7, geladen: 7 };
    const S = { an: null, geladen: 0, W, zaehler: { laden: 0, kurz: 0, ringe: 0, getroffen: 0, orkan: 0 }, hinweis: {}, ringe: [] };
    const sage = (k, t) => { if (S.hinweis[k]) return; S.hinweis[k] = 1; o.popup(t); };

    /* ---- Stromring: flacher Kranz, Zacken laufen im Shader ---- */
    const RN = 7, netze = []; { const q = new T.RingGeometry(.86, 1.0, 96, 1).rotateX(-Math.PI / 2), h = new T.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, .5, 0); for (let i = 0; i < RN; i++) { const u = { u: { value: 0 }, r: { value: 1 }, a: { value: 1 } }, kopf = 'varying vec3 q;varying vec2 w;void main(){q=position;w=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', m = (f) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: u, vertexShader: kopf, fragmentShader: 'uniform float u,r,a;varying vec3 q;varying vec2 w;float h(float x){return fract(sin(x*91.7)*4375.5);}float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}void main(){float g=atan(q.z,q.x)*r;' + f + '}' });
      const a = new T.Mesh(h, m('float z=.18+.55*n(g*2.3+u*31.)*n(g*5.1-u*47.)+.25*step(.86,h(floor(g*1.7)+floor(u*22.)));float k=1.-smoothstep(z-.10,z,w.y);float l=smoothstep(.09,.0,abs(w.y-z*.82));gl_FragColor=vec4((vec3(.30,.55,1.)*k*.55+vec3(.92,.96,1.)*l*1.4+vec3(.5,.7,1.)*smoothstep(.12,.0,w.y))*a,1.);')), b = new T.Mesh(q, m('float d=length(q.xz);float k=smoothstep(.86,.985,d);gl_FragColor=vec4((vec3(.35,.60,1.)*k*k+vec3(1.)*smoothstep(.96,.995,d)*.7)*a,1.);')); a.scale.y = 1.05; b.position.y = .04; const g = new T.Group(); g.add(a, b); g.visible = false; for (const x of [a, b]) { x.frustumCulled = false; x.renderOrder = 6; } o.szene.add(g); netze.push({ g, a, u }); } }
    function ring(m, tempo) { const n = netze.find((q) => !q.g.visible); if (!n) return; n.g.visible = true; n.g.position.copy(m); S.ringe.push({ n, m: m.clone(), r: .8, tempo, hat: false, uhr: Math.random() * 9 }); S.zaehler.ringe++; o.klang('ring', m); }
    function ringTakt(dt) {
      for (let i = S.ringe.length - 1; i >= 0; i--) {
        const q = S.ringe[i]; q.uhr += dt; q.r += q.tempo * dt; const u = q.r / W.weit, aus = klemm((1 - u) / .18, 0, 1); q.n.g.scale.set(q.r, 1, q.r); q.n.u.r.value = q.r; q.n.u.u.value = q.uhr; q.n.u.a.value = aus; if (u >= 1 || S.stopp) { q.n.g.visible = false; S.ringe.splice(i, 1); continue; }
        const d = Math.hypot(p.pos.x - q.m.x, p.pos.z - q.m.z); if (!q.hat && Math.abs(d - q.r) < .42 + q.tempo * dt && aus > .4) { q.hat = true; if (p.pos.y - q.m.y < .62 && p.pos.y > q.m.y - 1.5) { S.zaehler.getroffen++; o.verletze(W.schaden, q.m); o.blitz(V(q.m.x + (p.pos.x - q.m.x) * .9, q.m.y + .1, q.m.z + (p.pos.z - q.m.z) * .9), V(p.pos.x, p.pos.y + 1.2, p.pos.z), .06, .3, 2, 1); } else if (p.pos.y - q.m.y < 3) o.geschafft(); }
      } S.stopp = false;
    }

    /* ---- Haltungen ---- */
    const N = { h: [0, 0, .90, .04, 0, 0], s: [.06, 0, 0], k: [-.05, 0], hl: [.18, .42, .95], hr: [.18, -.42, .95], fl: [.12, .20, .1, 0], fr: [-.10, -.20, .1, .1], b: 0 }, Q = (w) => { const r = Object.assign({}, N, w); r.kopf = r.k; return r; };
    const H = { steht: Q({}), saugt: Q({ h: [0, 0, .86, -.10, 0, 0], s: [-.18, 0, 0], k: [-.30, 0], hl: [.10, .66, 1.50], hr: [.10, -.66, 1.50], fl: [.24, .28, .1, 0], fr: [-.26, -.29, .1, .1] }), voll: Q({ h: [-.04, 0, .92, -.20, 0, 0], s: [-.30, 0, 0], k: [-.35, 0], hl: [.02, .26, 2.05], hr: [.02, -.26, 2.05], fl: [.28, .26, .1, 0], fr: [-.28, -.27, .11, .2] }), runter: Q({ h: [.12, 0, .56, .62, 0, 0], s: [.50, 0, 0], k: [-.4, 0], hl: [.60, .24, .14], hr: [.60, -.24, .14], fl: [.34, .28, .1, 0], fr: [-.38, -.28, .13, .7] }), kurz: Q({ h: [-.06, 0, .72, .18, .1, .08], s: [.30, .1, .1], k: [.38, .2], hl: [.26, .50, .62], hr: [.34, -.44, .52], fl: [.28, .22, .1, 0], fr: [-.28, -.24, .12, .4] }) };
    const alt = new Map(); function pose(e, P, w) { const v = e.visual; if (!v.marionette || !v.knochen) return; const K = v.knochen, weich = w < .999; if (weich) { alt.clear(); for (const n in K) if (K[n] && K[n].quaternion) alt.set(K[n], K[n].quaternion.clone()); } const hp = K.hips && K.hips.position.clone(); v.marionette(P, e.pos, e.facing, v.root.scale.x); if (weich) { const u = glatt(w); for (const [b, q] of alt) b.quaternion.copy(q.slerp(b.quaternion, u)); if (hp) K.hips.position.lerpVectors(hp, K.hips.position, u); v.root.updateMatrixWorld(true); } }
    const mix = (a, b, u) => { const P = {}; u = klemm(u, 0, 1); for (const n of ['h', 's', 'k', 'hl', 'hr', 'fl', 'fr']) P[n] = a[n].map((x, i) => x + (b[n][i] - x) * u); P.kopf = P.k; P.b = 0; return P; };
    const kn = (e, n) => { const b = e.visual.knochen && e.visual.knochen[n]; return b ? b.getWorldPosition(V()) : V(e.pos.x, e.pos.y + 1.6, e.pos.z); };

    S.beginne = function (e) { e.strom = { z: 'steht', t: 0, uhr: 0, cd: 4, zahl: 0, treffer: 0 }; S.an = e; S.hinweis = {}; S.geladen = 0; };
    S.ende = function () { S.an = null; S.geladen = 0; for (const q of S.ringe) q.n.g.visible = false; S.ringe.length = 0; };
    S.faktor = (e) => { const R = e.strom; return !R ? 1 : (R.z === 'kurz' ? 1.35 : 1) * (S.geladen > 0 ? 1.25 : 1); };
    S.getroffen = function (e) { const R = e.strom; if (!R) return; if (R.z === 'laedt') R.treffer++; if (S.geladen > 0 && o.zeit() - (S.letzt || 0) > .12) { S.letzt = o.zeit(); const a = V(p.pos.x, p.pos.y + 1.2, p.pos.z), b = kn(e, 'spine2'); for (let i = 0; i < 3; i++) o.blitz(a, b.clone().add(V(zu() * .4, zu() * .5, zu() * .4)), .06, .22, 2, 1.1); o.funken(b, 1.2, 0xcfe4ff); o.klang('schlag', b); } };
    function neu(e, z, w) { Object.assign(e.strom, { z, t: 0, gemacht: 0 }, w || {}); }
    function kurz(e, wer) { const m = kn(e, 'spine2'); S.zaehler.kurz++; neu(e, 'kurz', { dauer: wer ? W.kurz + .6 : W.kurz }); e.strom.cd = W.pause[klemm(e.bossPhase || 0, 0, 2)]; o.klang('kurz', m); o.funken(m, 2.6, 0xcfe4ff); o.ruck(.35); o.zeitlupe(.16); o.popupWelt(wer ? 'ORKAN zieht den Strom ab!' : 'Kurzschluss!', e.pos, '#bfe0ff'); }

    /* Liefert true, solange er lädt, entlädt oder im Kurzschluss steht */
    S.fuehrt = function (e, dt) {
      const R = e.strom; if (!R || e !== S.an || e.dead) return false; R.uhr += dt; R.t += dt; const ph = klemm(e.bossPhase || 0, 0, 2), dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1;
      if (R.z === 'steht') { if (p.dead) return false; R.cd -= dt; if (R.cd > 0 || e.attack || e.warnT > 0 || e.staggerT > 0 || d > 15 || !e.onGround) return false; o.brichAb(e); e.attack = null; e.bossAngriff = null; e.warnT = 0; neu(e, 'laedt', { treffer: 0, zahl: R.zahl + 1 }); S.zaehler.laden++; o.klang('laedt', e.pos); sage('laedt', 'Er lädt sich auf! Schlag zu, bevor er entlädt!'); }
      o.leiste(e, dt); if (e.iFrames > 0) e.iFrames -= dt; e.vel.set(0, 0, 0); e.staggerT = 0; if (e.warn) e.warn.visible = false; e.facing += kreis(Math.atan2(dx, dz) - e.facing) * (1 - Math.exp(-dt * (R.z === 'laedt' ? 5 : 0))); let P = H.steht, w = klemm(R.t / .16, 0, 1);
      if (R.z === 'laedt') {
        const u = R.t / W.laden[ph]; P = u < .8 ? mix(H.steht, H.saugt, glatt(u * 2.5)) : mix(H.saugt, H.voll, glatt((u - .8) / .2)); P.h = P.h.slice(); P.h[1] += .012 * Math.sin(R.uhr * 60) * u;
        if (Math.random() < .35 + .4 * u) { const a = Math.random() * 6.283, r = 3 + Math.random() * 4.5, x = e.pos.x + Math.cos(a) * r, z = e.pos.z + Math.sin(a) * r; o.blitz(V(x, o.boden(x, z, e.pos.y + 1) + .05, z), kn(e, Math.random() < .5 ? 'lefthand' : 'righthand'), .035 + .035 * u, .16, 2, 1); } if (Math.random() < dt * 14) o.funken(kn(e, Math.random() < .5 ? 'lefthand' : 'righthand'), .5 + u, 0xbfe0ff); if (R.takt !== Math.floor(R.t / .45)) { R.takt = Math.floor(R.t / .45); o.klang('summt', e.pos, u); }
        const h = o.orkan(); if (h && R.zahl % 2 === 1 && u > .36) { const a = h.hand(), b = kn(e, 'spine2'); for (let i = 0; i < 5; i++) o.blitz(b.clone().add(V(zu() * .4, zu() * .5, zu() * .4)), a, .08, .5, 4, 1); for (let i = 0; i < 4; i++) o.blitz(a, V(p.pos.x + zu() * .3, p.pos.y + .6 + Math.random(), p.pos.z + zu() * .3), .06, .45, 3, 1); S.geladen = W.geladen; S.zaehler.orkan++; kurz(e, 'orkan'); sage('geladen', 'Der Blitz steckt in deinen Schlägen. Drauf!'); }
        else if (R.treffer >= W.treffer) kurz(e); else if (u >= 1) neu(e, 'entlaedt');
      } else if (R.z === 'entlaedt') {
        P = mix(H.voll, H.runter, glatt(R.t / .15)); w = 1; const n = W.ringe[ph], m = V(e.pos.x + Math.sin(e.facing) * .8, o.boden(e.pos.x, e.pos.z, e.pos.y + 1), e.pos.z + Math.cos(e.facing) * .8); while (R.gemacht < n && R.t > .15 + R.gemacht * .55) { R.gemacht++; // Erst ein breiter langsamer Ring, dann ein schneller Nachschlag.
          ring(m, W.tempo[ph] * (R.gemacht%2===0 ? 1.09 : .94)); o.einschlag(m, R.gemacht === 1 ? 1.2 : .6); o.ruck(R.gemacht === 1 ? .45 : .22); if (R.gemacht === 1) sage('ring', 'Spring über die Stromringe!'); for (let i = 0; i < 4; i++) o.blitz(m, V(m.x + zu() * 3, m.y + .1, m.z + zu() * 3), .06, .2, 2, 1); }
        if (R.gemacht > 1 && R.t > .15 + (R.gemacht - 1) * .55 - .2) { const u = (R.t - .15) % .55; P = u > .30 ? mix(H.runter, H.saugt, glatt((u - .30) / .22) * .7) : H.runter; } if (R.t > .55 + n * .55) { neu(e, 'steht'); R.cd = W.pause[ph]; }
      } else if (R.z === 'kurz') { const s = Math.sin(R.uhr * 31) * Math.exp(-R.t * 1.2); P = mix(H.saugt, H.kurz, glatt(R.t / .3)); P.h = P.h.slice(); P.h[5] += .10 * s; P.h[1] += .03 * s; if (Math.random() < dt * 12) { const l = ['head', 'lefthand', 'righthand', 'spine2', 'hips'], a = kn(e, l[Math.random() * 5 | 0]); o.blitz(a, kn(e, l[Math.random() * 5 | 0]), .035, .12, 1, 1); } if (Math.random() < dt * 6) o.wolke(kn(e, 'spine2').add(V(zu() * .3, .5, zu() * .3)), .4); if (R.t > R.dauer) { neu(e, 'steht'); R.cd = W.pause[ph]; } }
      const v = e.visual; v.play('idle', { t: o.zeit(), speed: 0, speed01: 0, phase: e.phase || 0 }, dt); v.root.position.copy(e.pos); v.root.rotation.set(0, e.facing, 0); v.root.visible = true; pose(e, P, w); if (e.hpBar && e.hpBar.g) e.hpBar.g.visible = false; if (e.eliteZeichen) e.eliteZeichen.visible = true; return true;
    };
    S.takt = function (dt) {
      const e = S.an, f = o.film() && o.film().an; if (f) { S.stopp = true; if (e && e.strom && e.strom.z !== 'steht') { neu(e, 'steht'); e.strom.cd = 5; } } ringTakt(dt); if (!e) return; if (e.dead || !o.lebt(e)) { S.ende(); return; }
      if (S.geladen > 0) { S.geladen -= dt; if (!f && Math.random() < dt * 16) { const a = o.held(Math.random() < .5 ? 'lefthand' : 'righthand'); if (a) o.blitz(a, a.clone().add(V(zu() * .5, zu() * .5, zu() * .5)), .03, .14, 0, 1.3); } }
    };
    return S;
  };
})();
