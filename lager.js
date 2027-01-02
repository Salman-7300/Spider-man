/* ======================= Gang-Lager =======================
   Container, Kisten, Zelt und Wachen, die ihre Runden gehen. Erst
   ausspaehen (ansehen oder mit der Drohne), dann leise oder laut raeumen.

   Wachen sehen in einem Kegel, der am Boden zu sehen ist. Verdacht waechst
   mit Naehe und Zeit; geduckt sehen sie einen spaeter, im Rauch gar nicht.
   Wer von hinten kommt, schaltet sie mit einem Schlag oder C lautlos aus.
   Ein Alarm holt Verstaerkung.
   window.CITY_LAGER(THREE, o) -> { baue, weg, takt, wache, getroffen, laerm, kandidat, an } */
(function () {
  'use strict';
  window.CITY_LAGER = function (T, o) {
    const P = o.player, G = o.enemies, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => v < a ? a : v > b ? b : v, H = Math.hypot, zf = o.zufall;
    const S = { an: null, zaehler: { lager: 0, markiert: 0, lautlos: 0, alarm: 0, beute: 0 } }, SICHT = 15, KEGEL = Math.cos(.92), tmp = V(), tmp2 = V();
    const lebt = (e) => e && !e.dead && G.indexOf(e) >= 0;

    /* ---- Aufbau ---- */
    const kiste = new T.BoxGeometry(1, 1, 1), stoffe = {};
    const stoff = (typ, farbe) => stoffe[typ + '|' + farbe] || (stoffe[typ + '|' + farbe] = o.optik(() => { const m = new T.MeshLambertMaterial({ color: farbe }); m.defines = typ ? { GLANZ_INNEN: typ, GLANZ_DRAUSSEN: '' } : { GLANZ_ROH: '' }; return m; }));
    function kasten(C, m, x, y, z, w, h, d, ry, fest) {
      const q = new T.Mesh(kiste, m); q.position.set(C.ort.x + x, C.ort.y + y + h / 2, C.ort.z + z); q.scale.set(w, h, d); q.rotation.y = ry || 0; q.castShadow = q.receiveShadow = true; C.g.add(q);
      if (fest) { const c = Math.abs(Math.cos(ry || 0)), s = Math.abs(Math.sin(ry || 0)), a = (w * c + d * s) / 2, b = (w * s + d * c) / 2; const k = { x0: C.ort.x + x - a, x1: C.ort.x + x + a, z0: C.ort.z + z - b, z1: C.ort.z + z + b, h: C.ort.y + y + h, klein: h < 1.6, lager: true }; o.kollRein(k); C.koll.push(k); }
      return q;
    }
    function bauen(C) {
      const w0 = zf() * 6.28, um = (w, r) => [Math.cos(w0 + w) * r, Math.sin(w0 + w) * r], frei = (x, z, r) => o.platz(C.ort.x + x, C.ort.z + z, r), rechts = () => Math.round(zf() * 3) * Math.PI / 2;
      /* zwei Container */
      [[0, 0x3f6d72], [2.3, 0x7c4632]].forEach(([w, f], i) => { for (let n = 0; n < 8; n++) { const [x, z] = um(w + n * .3, 7.4), quer = i ? 0 : Math.PI / 2; if (!frei(x, z, 2.2)) continue; kasten(C, stoff(3, f), x, 0, z, 5.4, 2.5, 2.3, quer, true); if (i === 0) kasten(C, stoff(3, 0x8a7a3a), x, 2.5, z, 5.4, 2.4, 2.3, quer, true); break; } });
      /* Kistenstapel */
      for (let i = 0; i < 6; i++) { const [x, z] = um(1.1 + i * 1.02, 4.6 + zf() * 3.6); if (!frei(x, z, 1.1)) continue; const g = .95 + zf() * .35, r = zf() * .5 - .25; kasten(C, stoff(2, 0x86643f), x, 0, z, g * 1.25, g, g, r, true); if (zf() < .6) kasten(C, stoff(2, 0x9a784e), x + .1, g, z - .05, .8, .62, .7, r + .5, false); if (zf() < .5) kasten(C, stoff(5, 0x4f5a4a), x + 1.0, 0, z + .3, .62, .5, .42, r - .3, false); }
      /* Tisch mit dem Koffer in der Mitte */
      kasten(C, stoff(2, 0x6f5236), 0, .72, 0, 1.9, .08, 1.0, .2); for (const [a, b] of [[-.82, -.4], [.82, -.4], [-.82, .4], [.82, .4]]) kasten(C, stoff(5, 0x3c4046), a * Math.cos(.2) + b * Math.sin(.2), 0, b * Math.cos(.2) - a * Math.sin(.2), .07, .74, .07, .2); { const k = { x0: C.ort.x - .95, x1: C.ort.x + .95, z0: C.ort.z - .55, z1: C.ort.z + .55, h: C.ort.y + .8, klein: true, lager: true }; o.kollRein(k); C.koll.push(k); }
      C.koffer = kasten(C, stoff(5, 0x23262b), .15, .80, .05, .62, .20, .42, .5); C.griff = kasten(C, stoff(0, 0xd8b25a), .15, 1.0, .05, .16, .03, .05, .5);
      /* Zelt: vier Pfosten und ein Dach */
      for (let n = 0; n < 8; n++) { const [x, z] = um(4.1 + n * .3, 6.6); if (!frei(x, z, 1.9)) continue; for (const [a, b] of [[-1.5, -1.3], [1.5, -1.3], [-1.5, 1.3], [1.5, 1.3]]) kasten(C, stoff(5, 0x5a6068), x + a, 0, z + b, .07, 2.2, .07); const d = new T.Mesh(new T.ConeGeometry(2.45, .85, 4, 1, true), o.optik(() => { const m = new T.MeshLambertMaterial({ color: 0x59664a, side: T.DoubleSide }); m.defines = { GLANZ_ROH: '' }; return m; })); d.position.set(C.ort.x + x, C.ort.y + 2.6, C.ort.z + z); d.rotation.y = Math.PI / 4; d.castShadow = true; C.g.add(d); kasten(C, stoff(2, 0x7d6040), x, 0, z, 1.4, .45, .6, .1); kasten(C, stoff(5, 0x2c3036), x + .2, .45, z, .5, .34, .3, .3); break; }
      /* Strahler auf Staendern */
      for (let i = 0, n = 0; n < 12 && i < 2; n++) { const [x, z] = um(.9 + n * 1.7, 8.8); if (!frei(x, z, .6)) continue; i++; kasten(C, stoff(5, 0x3a3e45), x, 0, z, .08, 3.0, .08); kasten(C, stoff(5, 0xc89a2c), x, 2.9, z, .9, .34, .2, -Math.atan2(z, x) + Math.PI / 2); const s = new T.Mesh(new T.PlaneGeometry(.8, .26), new T.MeshBasicMaterial({ color: 0xfff0cc, toneMapped: false })); s.position.set(C.ort.x + x, C.ort.y + 3.07, C.ort.z + z); s.lookAt(C.ort.x, C.ort.y + 1.6, C.ort.z); s.translateZ(.12); C.g.add(s); C.lampen.push([C.ort.x + x, C.ort.y + 3.0, C.ort.z + z]); }
      /* Lichtfleck am Boden */
      const l = new T.Mesh(new T.CircleGeometry(8.5, 40), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 u;void main(){float r=1.-min(1.,length(u));gl_FragColor=vec4(vec3(1.,.82,.52)*r*r*k,1.);}' })); l.rotation.x = -Math.PI / 2; l.position.set(C.ort.x, C.ort.y + .045, C.ort.z); l.renderOrder = 1; C.g.add(l); C.licht = l;
    }

    /* ---- Zeichen ueber dem Kopf und Sichtkegel ---- */
    const KM = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { f: { value: new T.Color(1, 1, 1) }, a: { value: 1 } }, vertexShader: 'varying float r;void main(){r=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 f;uniform float a;varying float r;void main(){float k=(1.-r)*.34+smoothstep(.965,.985,r)*.5*step(r,.998);gl_FragColor=vec4(f,k*a);}' });
    const faecher = new T.CircleGeometry(1, 26, Math.PI / 2 - .92, 1.84);
    function zeichen(e, W) {
      const c = document.createElement('canvas'); c.width = c.height = 96; const t = new T.CanvasTexture(c); W.bild = { c, t, stand: -1 }; W.schild = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); W.schild.scale.set(.5, .5, 1); W.schild.renderOrder = 15; W.schild.visible = false; S.an.g.add(W.schild);
      W.kegel = new T.Mesh(faecher, KM()); W.kegel.rotation.order = 'YXZ'; W.kegel.renderOrder = 2; W.kegel.frustumCulled = false; S.an.g.add(W.kegel);
    }
    function male(W, v, auf) { const n = auf ? 200 : Math.round(v * 24); if (W.bild.stand === n) return; W.bild.stand = n; const g = W.bild.c.getContext('2d'); g.clearRect(0, 0, 96, 96); g.fillStyle = 'rgba(8,12,22,.72)'; g.beginPath(); g.arc(48, 48, 42, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(48, 48, 36, 0, 7); g.stroke(); const f = auf ? '#ff4030' : v > .5 ? '#ff9a2e' : '#ffe07a'; g.strokeStyle = f; g.beginPath(); g.arc(48, 48, 36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (auf ? 1 : v)); g.stroke(); g.fillStyle = f; g.font = 'bold 50px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(auf ? '!' : '?', 48, 51); W.bild.t.needsUpdate = true; }

    /* ---- Lager aufstellen ---- w: { ort, rollen, story, gang } */
    S.baue = function (w) {
      if (S.an) S.weg(); const C = S.an = { ort: V(w.ort.x, w.ort.y === undefined ? o.boden(w.ort.x, w.ort.z, 2) : w.ort.y, w.ort.z), g: new T.Group(), koll: [], lampen: [], wachen: [], alarm: false, alarmT: 0, entdeckt: false, nachschub: false, offen: false, t: 0, w, leichen: [], schau: null, schauT: 0 };
      C.g.name = 'Lager'; o.szene.add(C.g); bauen(C); S.zaehler.lager++;
      const rollen = w.rollen || ['schlaeger', 'flink', 'schlaeger', 'waechter', 'schlaeger'], gang = (w.gang || o.gang)(C.ort.x, C.ort.z, rollen.length, rollen); C.gang = gang;
      gang.enemies.forEach((e, i) => {
        const punkte = []; if (i > 0) for (let n = 0; n < 40 && punkte.length < 3; n++) { const a = i * 6.28 / (rollen.length - 1) + (zf() - .5) * 2.2, r = 4.2 + zf() * 7.5, x = C.ort.x + Math.cos(a) * r, z = C.ort.z + Math.sin(a) * r; if (!o.platz(x, z, .8) || Math.abs(o.boden(x, z, 2) - C.ort.y) > .12) continue; const v = punkte[punkte.length - 1]; if (v && (H(v.x - x, v.z - z) < 3 || !o.frei(v.x, C.ort.y + .7, v.z, x, C.ort.y + .7, z))) continue; punkte.push({ x, z }); }
        if (!punkte.length) { const a = i * 1.3; for (let n = 0; n < 20 && !punkte.length; n++) { const x = C.ort.x + Math.cos(a + n * .5) * (1.9 + n * .15), z = C.ort.z + Math.sin(a + n * .5) * (1.9 + n * .15); if (o.platz(x, z, .5)) punkte.push({ x, z }); } if (!punkte.length) punkte.push({ x: C.ort.x + 2, z: C.ort.z }); }
        const W = e.wache = { punkte, i: 0, rueck: 1, warte: zf() * 2, verdacht: 0, ziel: null, zielT: 0, blick: zf() * 6.28, kreis: 0 }; e.pos.set(punkte[0].x, o.boden(punkte[0].x, punkte[0].z, 2), punkte[0].z); e.facing = W.blick; e.state = 'patrol'; e.target = null; e.mut = 1; zeichen(e, W); e.lagerW = W; if (w.story) e.storyGegner = true; C.wachen.push(e);
      });
      return C;
    };
    S.weg = function () { const C = S.an; if (!C) return; S.an = null; for (const e of C.wachen) { e.wache = null; e.lagerW = null; } for (const k of C.koll) o.kollRaus(k); o.szene.remove(C.g); C.g.traverse((m) => { if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); };
    S.lebend = () => S.an ? S.an.wachen.filter((e) => lebt(e) && !e.policeCustody).length : 0;
    S.offenMarken = () => S.an ? S.an.wachen.filter((e) => lebt(e) && !e.lagerMarke).length : 0;
    S.naechste = function (nurOffen) { let b = null, d = 1e9; if (S.an) for (const e of S.an.wachen) if (lebt(e) && !(nurOffen && e.lagerMarke)) { const q = e.pos.distanceTo(P.pos); if (q < d) { d = q; b = e; } } return b; };

    /* ---- Alarm ---- */
    S.alarm = function (grund, e) {
      const C = S.an; if (!C || C.alarm) return; C.alarm = true; C.entdeckt = true; C.alarmT = 0; S.zaehler.alarm++; for (const q of C.wachen) { const W = q.wache || q.lagerW; q.wache = null; if (!lebt(q)) continue; if (W) { male(W, 1, true); W.schild.visible = true; W.rufT = 1.6; } q.state = 'chase'; q.target = 'player'; q.attackCd = Math.max(q.attackCd || 0, .5 + zf() * .8); }
      o.klang('alarm'); o.popup('🚨 Alarm! ' + (grund || 'Sie haben dich gesehen') + ' – Verstärkung ist unterwegs'); if (C.w.alarm) C.w.alarm();
    };
    S.laerm = function (ort, weit) { const C = S.an; if (!C || C.alarm) return; for (const e of C.wachen) { const W = e.wache; if (!W || !lebt(e)) continue; const d = H(e.pos.x - ort.x, e.pos.z - ort.z); if (d > weit) continue; W.verdacht = Math.min(1, W.verdacht + (d < weit * .5 ? .8 : .45)); W.ziel = { x: ort.x, z: ort.z }; W.zielT = 4; } };
    /* Vor jedem Schaden: eine ahnungslose Wache faellt lautlos. */
    S.getroffen = function (e, dmg, art) {
      const C = S.an, W = e.wache; if (!C || !W) return dmg; const nah = H(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 3.4 && Math.abs(e.pos.y - P.pos.y) < 2.5; dmg = nah ? Math.max(dmg * 3, e.typ && e.typ.standfest ? e.hpMax * .7 : e.hp + 1) : dmg * 1.7;
      if (e.hp - dmg <= 0) { S.zaehler.lautlos++; C.lautlos = (C.lautlos || 0) + 1; o.popupWelt('Lautlos!', e.pos, '#b6ff5a'); o.punkte(70, e.pos); C.leichen.push({ x: e.pos.x, z: e.pos.z, t: 0, e }); for (const q of C.wachen) if (q !== e && q.wache && lebt(q) && q.pos.distanceTo(e.pos) < 4.5 && o.frei(q.pos.x, q.pos.y + 1.4, q.pos.z, e.pos.x, e.pos.y + 1.2, e.pos.z)) { q.wache.verdacht = Math.min(1, q.wache.verdacht + .65); q.wache.ziel = { x: e.pos.x, z: e.pos.z }; q.wache.zielT = 3; } }
      else { W.ruf = .55; W.verdacht = 1; }
      return dmg;
    };

    /* ---- Eine Wache, je Bild (aus updateEnemies) ---- */
    S.wache = function (e, dt, dp, dpy) {
      const W = e.wache, C = S.an; if (!C || C.alarm) { e.wache = null; return false; }
      if (W.ruf !== undefined && (W.ruf -= dt) <= 0) { S.alarm('Ein Getroffener hat gerufen', e); return false; }
      /* sehen: Kegel, Abstand, Sichtlinie, Rauch, Ducken */
      const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, weit = SICHT * (P.duckt ? .55 : 1) * (dpy > 4.5 ? .62 : 1) * (1 - .18 * o.nacht()), fx = Math.sin(e.facing), fz = Math.cos(e.facing), cos = (dx * fx + dz * fz) / (dp || 1); let sieht = false;
      if (!P.dead && dpy < 11 && dp < weit && (cos > KEGEL || dp < 1.7)) { if ((W.takt = (W.takt || 0) - dt) <= 0) { W.takt = .12; W.frei = !o.rauch(P.pos.x, P.pos.y, P.pos.z) && !o.rauch(e.pos.x, e.pos.y, e.pos.z) && o.frei(e.pos.x, e.pos.y + 1.55, e.pos.z, P.pos.x, P.pos.y + (P.duckt ? .7 : 1.2), P.pos.z); } sieht = W.frei; } else W.takt = 0;
      const hs = H(P.vel.x, P.vel.z), hoert = !sieht && dp < 5.5 && dpy < 2 && hs > 5 && !P.duckt;
      if (sieht) { W.verdacht += dt * (dp < 3.2 ? 3.2 : .55 + 1.5 * (1 - dp / weit)); W.ziel = { x: P.pos.x, z: P.pos.z }; W.zielT = 3; } else if (hoert) { W.verdacht = Math.min(.8, W.verdacht + dt * .9); W.ziel = { x: P.pos.x, z: P.pos.z }; W.zielT = 2.5; } else if ((W.zielT -= dt) <= 0) W.verdacht = Math.max(0, W.verdacht - dt * .30);
      for (const l of C.leichen) if (l.e !== e && l.t < 25 && G.indexOf(l.e) >= 0 && !W.fand) { const lx = l.x - e.pos.x, lz = l.z - e.pos.z, d = H(lx, lz); if (d < 8.5 && (lx * fx + lz * fz) / (d || 1) > KEGEL && o.frei(e.pos.x, e.pos.y + 1.5, e.pos.z, l.x, e.pos.y + .5, l.z)) { W.fand = l; W.verdacht = Math.max(W.verdacht, .55); W.fandT = 2.4; W.ziel = { x: l.x, z: l.z }; W.zielT = 5; o.popupWelt('Was ist mit dem los?', e.pos, '#ffd0a8'); } }
      if (W.fand && (W.fandT -= dt) <= 0) { S.alarm('Sie haben jemanden am Boden gefunden', e); return false; } if (W.verdacht >= 1 && W.ruf === undefined) { if (sieht || W.fand) { S.alarm('', e); return false; } W.verdacht = .95; } if (W.verdacht > .5 && !W.rief) { W.rief = true; o.klang('frage'); } else if (W.verdacht < .2) W.rief = false;
      /* bewegen: Runde gehen, anhalten, sich umsehen; bei Verdacht hingehen */
      let ziel = null, tempo = 1.25, anim = 'idle', blick = W.blick;
      if (W.verdacht > .28 && W.ziel) { blick = Math.atan2(W.ziel.x - e.pos.x, W.ziel.z - e.pos.z); if (W.verdacht > .5 && !sieht && H(W.ziel.x - e.pos.x, W.ziel.z - e.pos.z) > 2.2) { ziel = W.ziel; tempo = 1.9; } }
      else if (W.punkte.length > 1) { const q = W.punkte[W.i], d = H(q.x - e.pos.x, q.z - e.pos.z); if (d < .5) { W.warte -= dt; W.umT = (W.umT || 0) + dt; blick = W.blick + Math.sin(W.umT * 1.1) * .95; if (W.warte <= 0) { W.warte = 1.8 + zf() * 2.6; W.umT = 0; W.i += W.rueck; if (W.i >= W.punkte.length || W.i < 0) { W.rueck = -W.rueck; W.i += W.rueck * 2; W.i = klemm(W.i, 0, W.punkte.length - 1); } } } else ziel = q; }
      else { W.umT = (W.umT || 0) + dt; blick = W.blick + Math.sin(W.umT * .45) * 1.5; }
      if (ziel) { const x = ziel.x - e.pos.x, z = ziel.z - e.pos.z, l = H(x, z) || 1; blick = Math.atan2(x, z); W.blick = blick; e.vel.set(x / l * tempo, 0, z / l * tempo); e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; anim = 'walk'; const ax = e.pos.x, az = e.pos.z; o.koerper(e); if (H(e.pos.x - ax, e.pos.z - az) > .004) W.kreis += dt; else W.kreis = Math.max(0, W.kreis - dt); if (W.kreis > 1.2) { W.kreis = 0; if (W.punkte.length > 1) { W.i = (W.i + 1) % W.punkte.length; } W.zielT = 0; W.verdacht *= .6; } } else e.vel.set(0, 0, 0);
      e.facing += Math.atan2(Math.sin(blick - e.facing), Math.cos(blick - e.facing)) * (1 - Math.exp(-dt * (sieht ? 7 : 3.4))); e.pos.y = o.boden(e.pos.x, e.pos.z, e.pos.y + .5); e.state = 'patrol'; e.target = null; e.attack = null; e.warnT = 0; if (e.warn) e.warn.visible = false; e.hpBar.g.visible = false;
      e.visual.root.position.copy(e.pos); e.visual.root.rotation.set(0, e.facing, 0); e.visual.play(anim, { t: o.zeit(), speed: anim === 'walk' ? tempo : 0, speed01: anim === 'walk' ? .22 : 0, phase: e.phase }, dt); return true;
    };

    /* ---- Taste C ---- */
    S.kandidat = function () {
      const C = S.an; if (!C || P.dead) return null;
      if (P.onGround || P.state === 'ground') for (const e of C.wachen) if (e.wache && lebt(e)) { const x = P.pos.x - e.pos.x, z = P.pos.z - e.pos.z, l = H(x, z); if (l < 2.5 && Math.abs(P.pos.y - e.pos.y) < 1.4 && (x * Math.sin(e.facing) + z * Math.cos(e.facing)) / (l || 1) < .25) return { text: 'Lautlos ausschalten', tun: () => leise(e) }; }
      if (!C.offen && C.bereit && P.pos.distanceTo(tmp.set(C.ort.x, C.ort.y, C.ort.z)) < 2.8) return { text: C.w.beute || 'Beute sichern', tun: () => { C.offen = true; S.zaehler.beute++; C.koffer.visible = C.griff.visible = false; o.klang('beute'); return true; } };
      return null;
    };
    function leise(e) { const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, l = H(x, z) || 1; P.facing = Math.atan2(x, z); P.vel.set(0, 0, 0); if (l > 1.1) { P.pos.x += x / l * (l - 1.0); P.pos.z += z / l * (l - 1.0); } o.hieb('hook2', .55); S.griff = { e, t: .20 }; return true; }

    /* ---- Je Bild ---- */
    S.takt = function (dt) {
      const C = S.an; if (!C) return; C.t += dt; for (const l of C.leichen) l.t += dt; const n = o.nacht(); C.licht.material.uniforms.k.value = .10 + .30 * n;
      if (S.griff && (S.griff.t -= dt) <= 0) { const e = S.griff.e; S.griff = null; if (lebt(e)) { o.brichAb(e); o.schaden(e, e.hp + 1, 'punch'); } }
      /* Ausspaehen: wer im Bild nah an der Mitte ist, wird markiert */
      const k = o.kamera(); k.getWorldDirection(tmp2); let best = null, bw = Math.cos(.055);
      for (const e of C.wachen) { if (!lebt(e) || e.lagerMarke) continue; tmp.set(e.pos.x, e.pos.y + 1.1, e.pos.z).sub(k.position); const d = tmp.length(); if (d > 85) continue; const c = tmp.dot(tmp2) / d, br = Math.cos(Math.max(.055, 1.1 / d)); if (c > Math.min(bw, br) && c > (best ? best.c : 0) && o.frei(k.position.x, k.position.y, k.position.z, e.pos.x, e.pos.y + 1.2, e.pos.z)) best = { e, c }; }
      if (best && best.e === C.schau) { C.schauT += dt; if (C.schauT > .35) S.markiere(best.e); } else { C.schau = best && best.e; C.schauT = 0; }
      for (const e of C.wachen) if (lebt(e) && !e.lagerMarke && e.markiert > o.zeit()) S.markiere(e, true);
      for (const e of C.wachen) {
        const W = e.lagerW; if (!W) continue; const da = lebt(e) && !!e.wache, nah = e.pos.distanceTo(P.pos) < 60; W.kegel.visible = da && nah; if (W.rufT > 0) W.rufT -= dt; W.schild.visible = lebt(e) && nah && (da ? W.verdacht > .04 : W.rufT > 0);
        if (W.kegel.visible) { const v = W.verdacht, s = SICHT * (P.duckt ? .55 : 1) * (1 - .18 * n); W.weit = (W.weit || s) + (s - (W.weit || s)) * Math.min(1, dt * 6); W.kegel.position.set(e.pos.x, e.pos.y + .07, e.pos.z); W.kegel.rotation.set(-Math.PI / 2, 0, 0); W.kegel.rotation.y = e.facing + Math.PI; W.kegel.scale.set(W.weit, W.weit, 1); W.kegel.material.uniforms.f.value.setRGB(1, 1 - .72 * klemm(v * 1.4 - .1, 0, 1), .75 - .70 * klemm(v * 2, 0, 1)); W.kegel.material.uniforms.a.value = .55 + .35 * v; }
        if (W.schild.visible) { if (da) male(W, W.verdacht, false); W.schild.position.set(e.pos.x, e.pos.y + 2.25 * ((e.typ && e.typ.groesse) || 1), e.pos.z); const d = k.position.distanceTo(W.schild.position); W.schild.scale.setScalar(klemm(d * .052, .34, 1.5)); }
      }
      if (C.alarm) { C.alarmT += dt; if (!C.nachschub && C.alarmT > 5) { C.nachschub = true; const w = Math.random() * 6.28; for (let i = 0; i < 16; i++) { const a = w + i * .7, r = 17 + i * .5, x = C.ort.x + Math.cos(a) * r, z = C.ort.z + Math.sin(a) * r; if (!o.platz(x, z, 1.4) || o.imBild(x, z) && i < 12) continue; const g = (C.w.gang || o.gang)(x, z, 3, ['flink', 'schlaeger', 'brecher']); for (const e of g.enemies) { e.state = 'chase'; e.target = 'player'; if (C.w.story) e.storyGegner = true; C.wachen.push(e); } o.popup('Die Verstärkung ist da'); break; } } }
      if (!S.lebend() && (!C.alarm || C.nachschub)) C.bereit = true;
    };
    S.markiere = function (e, schon) { if (e.lagerMarke) return; e.lagerMarke = true; S.zaehler.markiert++; if (!schon) o.markiere(e, 300); o.klang('marke'); };
    return S;
  };
})();
