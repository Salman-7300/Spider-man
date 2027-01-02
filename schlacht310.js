/* ======================= Grosskampf =======================
   Bisher standen drei bis fuenf Ganoven auf der Strasse. Ein Grosskampf ist
   eine ganze Kreuzung voll: bis zu 24 Gegner gleichzeitig, 24 bis 95 und
   mehr je Kampf. Sie kommen in Trupps, und jeder Trupp kommt anders:

     Meute      viele Mitlaeufer, wenig Leben, ein Anfuehrer treibt sie an
     Schildwall drei Waechter Schulter an Schulter, dahinter Werfer
     Seil       lassen sich von den Daechern ab
     Fenster    springen aus dem ersten Stock durch die Scheibe
     Koloss     ein Riese. Wirft mit seinen eigenen Leuten, faellt nur, wenn
                man andere Gegner oder Autos in ihn hineinschleudert - oder
                ihn lange genug bearbeitet

   Fuenf Stufen, danach geht es endlos weiter. Taste L sucht die naechste
   freie Kreuzung, im Funk kommt er auch von selbst.

   window.CITY_SCHLACHT310(THREE, o) -> { taste, starte, takt, fuehrt, plaetze, an, ... } */
(function () {
  'use strict';
  /* gesamt: so viele kommen, feld: so viele gleichzeitig (bei hoher Grafik) */
  const STUFEN = [{ gesamt: 24, feld: 14, koloss: 0, zaeh: 1, name: 'Straßenbande' }, { gesamt: 38, feld: 18, koloss: 1, zaeh: 1.1, name: 'Bandenkrieg' }, { gesamt: 54, feld: 20, koloss: 1, zaeh: 1.2, name: 'Belagerung' }, { gesamt: 72, feld: 22, koloss: 2, zaeh: 1.3, name: 'Aufstand' }, { gesamt: 95, feld: 24, koloss: 3, zaeh: 1.4, name: 'Die ganze Stadt' }];
  const stufeVon = (n) => n <= 5 ? STUFEN[Math.max(1, n) - 1] : { gesamt: 95 + 12 * (n - 5), feld: 24, koloss: 3 + Math.floor((n - 5) / 2), zaeh: 1.4 + .08 * (n - 5), name: 'Endlos ' + (n - 5) };
  /* Wer zusammen kommt. 'mit:' = Mitlaeufer mit dem Koerper dieser Rolle */
  const TRUPP = {
    meute: { wer: ['chef:schlaeger', 'mit:schlaeger', 'mit:flink', 'mit:werfer', 'mit:stuermer', 'mit:schlaeger', 'mit:flink'], ein: 'lauf', ruf: 'Die Meute kommt!' },
    schild: { wer: ['waechter', 'waechter', 'waechter', 'werfer', 'mit:schlaeger', 'mit:schlaeger'], ein: 'wall', ruf: 'Schildwall! Von der Seite oder von oben!' },
    seil: { wer: ['flink', 'mit:flink', 'mit:duellant', 'mit:flink'], ein: 'seil', ruf: 'Vom Dach! Sie seilen sich ab!' },
    fenster: { wer: ['stuermer', 'mit:schlaeger', 'mit:schlaeger', 'mit:flink'], ein: 'fenster', ruf: 'Da springen welche aus dem Fenster!' },
    schwer: { wer: ['brecher', 'brecher', 'werfer', 'mit:schlaeger', 'mit:stuermer'], ein: 'lauf', ruf: 'Zwei Brecher voraus!' },
    koloss: { wer: ['koloss', 'mit:schlaeger', 'mit:flink', 'mit:schlaeger'], ein: 'lauf', ruf: 'EIN KOLOSS! Schleuder andere in ihn hinein!' },
  };
  const FOLGE = ['meute', 'seil', 'schwer', 'meute', 'fenster', 'schild'];

  /* Der Plan eines Kampfes: Trupps, bis die Zahl erreicht ist. Kolosse verteilen sich auf die zweite Haelfte. */
  function plan(stufe) {
    const S = stufeVon(stufe), L = []; let n = 0, i = 0, k = S.koloss;
    while (n < S.gesamt) {
      const rest = S.gesamt - n; let art = FOLGE[i++ % FOLGE.length]; if (stufe === 1 && (art === 'schild' || art === 'schwer')) art = i % 2 ? 'meute' : 'fenster';
      if (k > 0 && n >= S.gesamt * (1 - .5 * k / S.koloss) - 4) { art = 'koloss'; k--; i--; }
      const wer = TRUPP[art].wer.slice(0, Math.max(1, rest)); L.push({ art, wer, ein: TRUPP[art].ein, ruf: TRUPP[art].ruf }); n += wer.length;
    }
    while (k-- > 0) { const l = L[L.length - 1]; l.wer.unshift('koloss'); l.wer.pop(); }
    return L;
  }

  window.CITY_SCHLACHT310 = function (T, o) {
    const P = o.player, G = o.enemies, H = Math.hypot, zf = Math.random, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, weich = (x) => { x = klemm(x, 0, 1); return x * x * (3 - 2 * x); };
    const S = { an: null, zaehler: { start: 0, sieg: 0, aus: 0, seil: 0, fenster: 0, wurf: 0 }, plan, stufeVon }, tmp = V(), tmp2 = V();
    const lebt = (e) => e && !e.dead && G.indexOf(e) >= 0;
    S.stufe = () => Math.max(1, (o.stand().stufe || 0) + 1);

    /* ================= Wo? ================= */
    S.ort = function (von) {
      const X = o.linien('x'), Z = o.linien('z'), L = []; for (const x of X) for (const z of Z) { const d = H(x - von.x, z - von.z); if (d > 260) continue; L.push([Math.abs(d - 45) + (d < 24 ? 30 : 0), x, z]); }
      L.sort((a, b) => a[0] - b[0]); for (const [, x, z] of L) { const y = o.boden(x, z, 2); if (!(Math.abs(y) < .6)) continue; let ok = 0; for (let a = 0; a < 8; a++) if (o.platz(x + Math.sin(a * .785) * 8, z + Math.cos(a * .785) * 8, .8)) ok++; if (ok >= 7) return { ort: V(x, y, z), name: o.name(x, z) }; } return null; };

    /* ================= Zeichen: roter Rauch und Lichtsaeule ================= */
    let zeichen = null; function zeichenBau() {
      const g = new T.Group(), f = 0xff5638, ring = new T.Mesh(new T.RingGeometry(9.2, 9.7, 72), new T.MeshBasicMaterial({ color: f, transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .06; g.add(ring);
      const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), v = x.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = v; x.fillRect(0, 0, 4, 128);
      const s = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 70, 20, 1, true), new T.MeshBasicMaterial({ color: f, map: new T.CanvasTexture(c), transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); s.position.y = 35; g.add(s); g.name = 'Grosskampf · Zeichen'; g.userData = { ring, s }; return g; }
    function zeigeZeichen(ort) { if (!zeichen) { zeichen = o.optik(zeichenBau); o.szene.add(zeichen); } zeichen.visible = !!ort; if (ort) zeichen.position.copy(ort); }

    /* ================= Anzeige ================= */
    let feld = null, altText = ''; function hud(an) {
      if (!feld) { if (!an) return; feld = document.createElement('div'); feld.id = 'schlacht310'; feld.innerHTML = '<b></b><div class="b"><i></i></div><span></span><em></em>'; const s = document.createElement('style');
        s.textContent = `#schlacht310{position:absolute;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(420px,58vw);text-align:center;pointer-events:none;color:#fff;text-shadow:0 1px 4px #000b;font-size:13px;letter-spacing:.3px}
          #schlacht310::before{content:'';position:absolute;inset:-7px -14px auto;height:62px;border-radius:9px;background:linear-gradient(90deg,#0a1220b8,#0a1220d6 20% 80%,#0a1220b8);z-index:-1}#schlacht310 b{display:block;font-size:15px;letter-spacing:2.2px;color:#ffc4b2}#schlacht310 .b{height:9px;margin:5px 0 4px;border-radius:3px;background:#0b1018c0;box-shadow:inset 0 0 0 1px #ffffff2a;overflow:hidden}
          #schlacht310 .b i{display:block;height:100%;width:100%;transform-origin:0 50%;background:linear-gradient(90deg,#ff3b2a,#ffb14a);transition:transform .25s}
          #schlacht310 span{display:block;font-variant-numeric:tabular-nums}#schlacht310 em{display:block;margin-top:5px;font-style:normal;font-weight:800;font-size:22px;letter-spacing:2px;color:#ffd23c;min-height:26px;margin-top:12px;transition:opacity .25s}
          body.schlacht310 #objective,body.schlacht310 #ziel{display:none!important}@media (max-width:700px){#schlacht310{width:46vw;font-size:11px}#schlacht310 b{font-size:12px;letter-spacing:1px}#schlacht310 em{font-size:16px}}@media (max-width:520px){#schlacht310{top:calc(122px + env(safe-area-inset-top,0px));width:72vw}}`; document.head.appendChild(s); o.hud().appendChild(feld); }
      feld.style.display = an ? 'block' : 'none'; document.body.classList.toggle('schlacht310', !!an); }
    function zeige() {
      const A = S.an; if (!A) return; const rest = A.gesamt - A.ko, t = A.ph === 'anmarsch' ? 'Geh zum roten Licht' : 'Noch ' + rest + ' von ' + A.gesamt, ser = A.serie.n >= 4 ? 'SERIE ×' + A.serie.n : '', s = A.ph + rest + ser; if (s === altText) return; altText = s;
      feld.children[0].textContent = 'GROSSKAMPF · STUFE ' + A.stufe + ' · ' + A.S.name.toUpperCase(); feld.children[1].firstChild.style.transform = 'scaleX(' + klemm(rest / A.gesamt, 0, 1).toFixed(3) + ')'; feld.children[2].textContent = t; feld.children[3].textContent = ser; }

    let karte = null; S.banner = function (kopf, unten, farbe) {
      if (!karte) { karte = document.createElement('div'); karte.id = 'schlachtBanner'; const s = document.createElement('style'); s.textContent = '#schlachtBanner{position:absolute;left:50%;top:35%;transform:translate(-50%,-50%) scale(.86);opacity:0;pointer-events:none;text-align:center;color:#fff;padding:16px 46px;background:linear-gradient(90deg,transparent,#0a0f1ad9 18%,#0a0f1ad9 82%,transparent);transition:opacity .28s,transform .28s}#schlachtBanner.an{opacity:1;transform:translate(-50%,-50%) scale(1)}#schlachtBanner b{display:block;font-size:clamp(24px,4.6vw,50px);letter-spacing:.13em;font-weight:900;color:var(--f);text-shadow:0 2px 14px #000c}#schlachtBanner span{display:block;margin-top:5px;font-size:clamp(13px,1.5vw,18px);letter-spacing:.05em}'; document.head.appendChild(s); o.hud().appendChild(karte); }
      karte.innerHTML = ''; const b = document.createElement('b'), t = document.createElement('span'); b.textContent = kopf; t.textContent = unten || ''; karte.append(b, t); karte.style.setProperty('--f', farbe || '#ffd23c'); karte.classList.add('an'); S.bannerT = 3.4; };

    /* ================= Ablauf ================= */
    S.taste = function () { if (S.an) { if (S.an.ph === 'anmarsch') S.ende('aus', 'Großkampf abgesagt'); else o.melde('Großkampf läuft: noch ' + (S.an.gesamt - S.an.ko)); return true; } const n = o.nein(); if (n) { o.melde(n); return true; } return S.ruf(); };
    S.ruf = function (stufe) {
      if (S.an) return false; const w = S.ort(P.pos); if (!w) { o.melde('Hier ist kein Platz für einen Großkampf'); return false; } stufe = stufe || S.stufe(); const D = stufeVon(stufe);
      S.an = { ph: 'anmarsch', stufe, S: D, ort: w.ort, name: w.name, gesamt: D.gesamt, ko: 0, t: 0, zeit: 0, plan: plan(stufe), trupp: 0, reihe: [], leute: [], serie: { n: 0, t: 0, best: 0 }, gang: { enemies: [], home: w.ort.clone(), cleared: true, quelle: 'schlacht' }, weg: 0, naechster: 0, hoechst: 0, uhr: 0 };
      S.zaehler.start++; o.begonnen(S.an); zeigeZeichen(w.ort); hud(true); altText = ''; zeige(); o.melde('⚔️ Großkampf: ' + w.name + ' · ' + D.gesamt + ' Gegner'); return true; };
    function los() { const A = S.an; A.ph = 'kampf'; A.t = 0; zeigeZeichen(null); o.los(A); S.banner('GROSSKAMPF', 'Stufe ' + A.stufe + ' · ' + A.S.name + ' · ' + A.gesamt + ' Gegner', '#ff6a4a'); naechsterTrupp(); if (A.gesamt > 20) naechsterTrupp(); }
    S.grenze = () => { const g = o.grafik(); return S.an ? Math.min(S.an.S.feld, g === 'hoch' ? 24 : g === 'mittel' ? 17 : 11) : 0; };
    function naechsterTrupp() {
      const A = S.an, t = A.plan[A.trupp++]; if (!t) return; if (A.trupp > 1) o.ruf(t.ruf); const w = einfall(t.ein, A); t.wer.forEach((rolle, i) => A.reihe.push({ rolle, ein: w.art, w, i, n: t.wer.length, warte: w.art === 'seil' ? i * .32 : w.art === 'fenster' ? .25 + i * .30 : i * .05 })); A.naechster = 5; }

    /* ---- Einfallstore ---- */
    function fassade(A, hmin, hmax, dmax) {      // eine Hauswand, die zum Kampf zeigt und unten frei ist
      const L = []; for (const c of o.haeuser(A.ort.x, A.ort.z, dmax)) { const h = c.h - Math.max(0, c.y0 || 0); if ((c.y0 || 0) > 1 || c.h < hmin || c.klein) continue; for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const fx = nx > 0 ? c.x1 : nx < 0 ? c.x0 : klemm(A.ort.x + (zf() - .5) * 16, c.x0 + 2.4, c.x1 - 2.4), fz = nz > 0 ? c.z1 : nz < 0 ? c.z0 : klemm(A.ort.z + (zf() - .5) * 16, c.z0 + 2.4, c.z1 - 2.4); if (nx ? c.z1 - c.z0 < 6 : c.x1 - c.x0 < 6) continue;
        const dx = A.ort.x - fx, dz = A.ort.z - fz, d = H(dx, dz); if (d > dmax || d < 5 || (dx * nx + dz * nz) / d < .35) continue; if (!o.platz(fx + nx * 1.3, fz + nz * 1.3, .7) || !o.platz(fx + nx * 2.6, fz + nz * 2.6, .7)) continue; L.push([d + zf() * 10 + H(fx - P.pos.x, fz - P.pos.z) * .2, { x: fx, z: fz, nx, nz, h: Math.min(c.h, hmax), dach: c.h }]); } }
      L.sort((a, b) => a[0] - b[0]); return L.length ? L[0][1] : null; }
    function einfall(art, A) {
      if (art === 'boden') return { art, x: A.ort.x, z: A.ort.z }; if (art === 'seil') { const f = fassade(A, 9, 26, 34); if (f) return { art, f }; } if (art === 'fenster') { const f = fassade(A, 7, 99, 34); if (f) return { art, f }; }
      /* aus einer Seitenstrasse, am liebsten nicht im Bild */
      let b = null, bw = 1e9; for (let i = 0; i < 28; i++) { const w = zf() * 6.283, r = 19 + zf() * 9, x = A.ort.x + Math.sin(w) * r, z = A.ort.z + Math.cos(w) * r; if (!o.platz(x, z, 1.1) || Math.abs(o.boden(x, z, 2) - A.ort.y) > .7) continue; const wert = (o.imBild(x, z) ? 14 : 0) + zf() * 8 + Math.max(0, 13 - H(x - P.pos.x, z - P.pos.z)) * 3; if (wert < bw) { bw = wert; b = { x, z }; } }
      if (!b) b = { x: A.ort.x + (zf() - .5) * 14, z: A.ort.z + (zf() - .5) * 14 }; return { art: art === 'wall' ? 'wall' : 'lauf', x: b.x, z: b.z }; }
    function hinein(Q, A) {
      const w = Q.w; let x, z; if (w.f) { const q = (Q.i - (Q.n - 1) / 2) * 1.35; x = w.f.x + w.f.nx * .55 + Math.abs(w.f.nz) * q; z = w.f.z + w.f.nz * .55 + Math.abs(w.f.nx) * q; } else { const zu = Math.atan2(A.ort.x - w.x, A.ort.z - w.z), wall = w.art === 'wall', reihe = wall ? (Q.i < 3 ? 1.2 : -1) : -Math.floor(Q.i / 3) * 1.1, quer = wall ? (Q.i < 3 ? Q.i - 1 : (Q.i - 3) - 1) * 1.25 : (Q.i % 3 - 1) * 1.3 + (zf() - .5) * .5; x = w.x + Math.sin(zu) * reihe + Math.cos(zu) * quer; z = w.z + Math.cos(zu) * reihe - Math.sin(zu) * quer; if (!o.platz(x, z, .45)) { x = w.x; z = w.z; } }
      const e = o.gegner(Q.rolle, x, z, A.gang); if (!e) return; e.schlacht = true; e.gang = A.gang; A.gang.enemies.push(e); A.leute.push(e); if (A.S && A.S.zaeh > 1 && !e.koloss && !(e.typ && e.typ.koloss)) { e.hpMax = Math.round(e.hpMax * A.S.zaeh); e.hp = e.hpMax; } e.state = 'chase'; e.target = 'player'; e.attackCd = .8 + zf() * 1.4; e.facing = Math.atan2(P.pos.x - x, P.pos.z - z); e.pos.y = o.boden(x, z, 2);
      if (Q.rolle === 'koloss') { e.kolossT = 4; e.koloss = true; }
      if (w.art === 'seil') { S.zaehler.seil++; const y = Math.min(w.f.dach - .4, 26); e.ein310 = { art: 'seil', t: 0, y, v: 0, x, z, f: w.f, b: Math.atan2(-w.f.nx, -w.f.nz), seil: seil(x + -w.f.nx * .28, w.f.dach + .4, z + -w.f.nz * .28) }; e.pos.y = y; o.ton('seil', e.pos); }
      if (w.art === 'boden') { const a = Q.i * 6.283 / Q.n + zf() * .5, q = 3.4 + (Q.i % 2) * 1.5, bx = P.pos.x + Math.sin(a) * q, bz = P.pos.z + Math.cos(a) * q, X = o.platz(bx, bz, .5) ? [bx, bz] : [x, z]; e.pos.set(X[0], o.boden(X[0], X[1], P.pos.y + 1), X[1]); e.facing = Math.atan2(P.pos.x - X[0], P.pos.z - X[1]); e.ein310 = { art: 'boden', t: 0, y0: e.pos.y, x: X[0], z: X[1] }; o.dunst(e.pos); }
      if (w.art === 'fenster') { S.zaehler.fenster++; const y = e.pos.y + 3.4 + (Q.i % 2) * .2; e.ein310 = { art: 'fenster', t: 0, y, x: x - w.f.nx * .5, z: z - w.f.nz * .5, vx: w.f.nx * (4.6 + zf() * 1.6), vz: w.f.nz * (4.6 + zf() * 1.6), vy: 2.6 + zf(), b: Math.atan2(w.f.nx, w.f.nz), dreh: zf() < .4 ? 1 : 0 }; e.pos.set(e.ein310.x, y, e.ein310.z); o.scheibe(tmp.set(x - w.f.nx * .55, y + .9, z - w.f.nz * .55), Q.i === 0); }
      if (e.ein310) { e.iFrames = .3; e.visual.root.position.copy(e.pos); } }
    /* ---- Seile: duenne Zylinder, wiederverwendet ---- */
    const seile = []; let seilG = null, seilM = null; function seil(x, y, z) { let s = seile.find((q) => !q.da); if (!s) { if (!seilG) { seilG = new T.CylinderGeometry(.018, .018, 1, 5, 1, true); seilG.translate(0, -.5, 0); seilM = o.optik(() => new T.MeshLambertMaterial({ color: 0x2a2622 })); } s = { m: new T.Mesh(seilG, seilM), da: false }; s.m.name = 'Grosskampf · Seil'; o.szene.add(s.m); seile.push(s); } s.da = true; s.rest = 3.5; s.m.visible = true; s.m.position.set(x, y, z); s.m.scale.y = Math.max(1, y - .3); return s; }

    /* Solange jemand am Seil haengt oder aus dem Fenster fliegt, fuehrt dieses Modul ihn. */
    const HAENGT = { h: [0, 0, .92, -.18, 0, 0], s: [.12, 0, 0], kopf: [.30, 0], hl: [.26, .05, 1.74, 0], hr: [.27, -.05, 1.42, 0], fl: [.42, .13, .40, -.5], fr: [.30, -.13, .16, -.3], b: 0 }, SPRINGT = { h: [0, 0, .86, .30, 0, 0], s: [.30, 0, 0], kopf: [-.35, 0], hl: [.42, .42, 1.18, 0], hr: [.40, -.42, 1.22, 0], fl: [.38, .14, .46, .3], fr: [-.22, -.13, .30, .9], b: 0 };
    S.fuehrt = function (e, dt) {
      const E = e.ein310; if (!E) return false; if (e.dead || e.webT > 0 || e.nieder || e.geworfen > 0 || e.gepackt || e.gehalten) { loslassen(e); return false; } E.t += dt; e.vel.set(0, 0, 0); const y0 = o.boden(E.x, E.z, 2);
      if (E.art === 'beute') { const k = E.von; if (!lebt(k) || k.beute310 !== e) { e.ein310 = null; return false; } e.visual.root.position.copy(e.pos); e.visual.root.rotation.set(-1.5 * E.u, e.facing, 0, 'YXZ'); e.visual.play('air', { t: E.t, speed: 0, speed01: 0, phase: 0 }, dt); if (e.warn) e.warn.visible = false; return true; }
      if (E.art === 'boden') { const u = weich(E.t / .75); e.pos.set(E.x, E.y0 - 1.95 * (1 - u), E.z); e.vel.set(0, 0, 0); e.iFrames = .1; e.hpBar.g.visible = false; if (e.warn) e.warn.visible = false; e.visual.root.visible = true; e.visual.root.position.copy(e.pos); e.visual.root.rotation.set(0, e.facing, 0); e.visual.play('idle', { t: E.t, speed: 0, speed01: 0, phase: 0 }, dt); if (e.visual.marionette) e.visual.marionette({ h: [.05, 0, .82, .35, 0, 0], s: [.35 * (1 - u), 0, 0], kopf: [.4 * (1 - u), 0], hl: [.30, .36, .7 + .5 * u, 0], hr: [.30, -.36, .7 + .5 * u, 0], fl: [.16, .14, .1, 0], fr: [-.14, -.14, .1, .2], b: 0 }, e.pos, e.facing, (e.typ && e.typ.groesse) || 1); if (u >= 1) { e.pos.y = E.y0; e.ein310 = null; return false; } return true; }
      if (E.art === 'seil') { E.v = Math.min(9.5, E.v + 16 * dt); if (e.pos.y - y0 < 3) E.v = Math.max(2.4, E.v - 34 * dt); E.y -= E.v * dt; const ab = .5 + .42 * Math.abs(Math.sin(E.t * 5.2)); e.pos.set(E.x + E.f.nx * (ab - .5), E.y, E.z + E.f.nz * (ab - .5)); e.facing = E.b; }
      else { E.vy -= 17 * dt; E.y += E.vy * dt; E.x += E.vx * dt; E.z += E.vz * dt; e.pos.set(E.x, E.y, E.z); e.facing = E.b; }
      const da = E.y <= y0 + .04 && (E.art === 'seil' || E.vy < 0); if (da) { e.pos.y = y0; const hart = E.art === 'fenster'; loslassen(e); o.staub(e.pos, hart ? 1.1 : .6); e.staggerT = hart ? .35 : .1; if (hart && E.vx) { e.vel.set(E.vx * .5, 0, E.vz * .5); o.ton('landung', e.pos); } return false; }
      e.staggerT = 0; e.warnT = 0; if (e.warn) e.warn.visible = false; e.hpBar.g.visible = false; e.visual.root.visible = true; e.visual.root.position.copy(e.pos); e.visual.root.rotation.set(0, e.facing, 0); e.visual.play('idle', { t: E.t, speed: 0, speed01: 0, phase: 0 }, dt);
      if (e.visual.marionette) e.visual.marionette(E.art === 'seil' ? HAENGT : SPRINGT, e.pos, e.facing, (e.typ && e.typ.groesse) || 1); return true; };
    function loslassen(e) { const E = e.ein310; if (E && E.seil) E.seil.frei = true; e.ein310 = null; }

    /* ================= Koloss: packt einen seiner Leute und wirft ihn ================= */
    /* u: 0 unten, 1 ueber dem Kopf - v: 0 haelt, 1 geworfen */
    const m3 = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u); function stemmt(u, v) { const hl = m3(m3([.46, .22, .62, 0], [.04, .24, 2.02, 0], u), [.70, .16, 1.22, 0], v), hr = m3(m3([.46, -.22, .62, 0], [.04, -.24, 2.02, 0], u), [.70, -.16, 1.22, 0], v); return { h: [.02 + .10 * v, 0, .80 + .08 * u - .05 * v, .30 - .42 * u + .55 * v, 0, 0], s: [.22 - .30 * u + .42 * v, 0, 0], kopf: [-.05 - .12 * u, 0], hl, hr, fl: [.20 + .16 * v, .24, .10, 0], fr: [-.20, -.24, .10, .1 + .4 * v], b: 0 }; }
    function koloss(e, dt) {
      if (e.dead || e.staggerT > 0 || e.attack || e.nieder) { if (e.beute310) lassFallen(e); e.haltung310 = null; e.kolossT = Math.max(e.kolossT, 1.5); return; }
      if (e.nachwurf310 > 0) { e.nachwurf310 -= dt; e.haltung310 = stemmt(1, weich((1 - e.nachwurf310 / .55) * 2.4)); if (e.nachwurf310 <= 0) e.haltung310 = null; } const d = H(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
      if (e.beute310) {
        const z = e.beute310; e.wurfT310 += dt; e.vel.x = e.vel.z = 0; e.attackCd = Math.max(e.attackCd, .6); e.facing = Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z); if (e.warn) { e.warn.visible = true; o.warnfarbe(e); }
        if (z.dead || !z.ein310) { lassFallen(e); e.kolossT = 3; return; } const u = weich(e.wurfT310 / .55), g = e.typ.groesse; z.ein310.u = u; e.haltung310 = stemmt(u, 0); z.facing = e.facing + 1.5; const lx = Math.sin(z.facing) * .95 * u, lz = Math.cos(z.facing) * .95 * u; z.pos.set(e.pos.x + Math.sin(e.facing) * .95 * (1 - u) + lx, e.pos.y + u * 2.06 * g, e.pos.z + Math.cos(e.facing) * .95 * (1 - u) + lz); z.vel.set(0, 0, 0);
        if (e.wurfT310 > 1.05) { S.zaehler.wurf++; z.ein310 = null; e.beute310 = null; e.nachwurf310 = .55; e.kolossT = 5 + zf() * 3; if (e.warn) e.warn.visible = false; const t = klemm(d / 15, .45, 1.0), vor = .35, x = P.pos.x + P.vel.x * t * vor - z.pos.x, h = P.pos.z + P.vel.z * t * vor - z.pos.z; o.wurf(z, x / t, (P.pos.y + .6 - z.pos.y) / t + 8.75 * t, h / t); z.geschoss310 = 1.4; o.ton('wurf', e.pos); } return; }
      e.kolossT -= dt; if (e.kolossT > 0 || d < 4.5 || d > 24) return; let b = null, bd = 3.6; for (const z of G) if (z !== e && lebt(z) && z.typ.klein && !z.nieder && !z.ein310 && !z.gehalten && !(z.webT > 0) && !z.attack) { const q = H(z.pos.x - e.pos.x, z.pos.z - e.pos.z); if (q < bd) { bd = q; b = z; } }
      if (b) { e.beute310 = b; b.ein310 = { art: 'beute', von: e, u: 0, t: 0 }; e.wurfT310 = 0; o.brichAb(b); o.ruf('„Hier, fang!“', e); } else e.kolossT = .4; }

    function lassFallen(e) { const z = e.beute310; e.beute310 = null; if (z) { z.ein310 = null; z.visual.root.rotation.set(0, z.facing, 0); } if (e.warn) e.warn.visible = false; }

    /* ================= Verstaerkung fuer einen Boss (bossarena310.js) ================= */
    const HORDEN = []; S.horden = HORDEN; S.verstaerkung = function (ort, wer, ein) {
      const g = o.grafik(), voll = G.reduce((n, e) => n + (lebt(e) && e.state === 'chase' ? 1 : 0), 0), platz = Math.max(0, (g === 'hoch' ? 18 : g === 'mittel' ? 13 : 9) - voll), l = wer.slice(0, platz); if (!l.length) return 0;
      const A = { ort: V(ort.x, ort.y, ort.z), leute: [], reihe: [], gang: { enemies: [], home: V(ort.x, 0, ort.z), cleared: true, quelle: 'schlacht' }, uhr: 1 }, w = einfall(ein, A); l.forEach((rolle, i) => A.reihe.push({ rolle, w, i, n: l.length, warte: w.art === 'seil' ? i * .32 : w.art === 'fenster' ? .2 + i * .3 : i * .08 })); HORDEN.push(A); return l.length; };
    /* Ihr Boss liegt am Boden: wer noch steht, macht sich davon */
    S.hordenWeg = function () { let n = 0; for (const A of HORDEN) { A.reihe.length = 0; const l = A.leute.filter(lebt); n += l.length; for (const e of l) { o.brichAb(e); e.attackCd = 9; e.flieht = true; } o.raeume(l); } HORDEN.length = 0; if (n) o.ruf('Ohne ihren Boss rennen sie weg!'); return n; };
    function hordenTakt(dt) {
      for (let i = HORDEN.length - 1; i >= 0; i--) { const A = HORDEN[i]; for (const Q of A.reihe) Q.warte -= dt; const k = A.reihe.findIndex((Q) => Q.warte <= 0); if (k >= 0) hinein(A.reihe.splice(k, 1)[0], A); if ((A.uhr -= dt) > 0) continue; A.uhr = .5; let da = A.reihe.length; for (const e of A.leute) if (lebt(e)) { da++; faden(e); } const weit = H(P.pos.x - A.ort.x, P.pos.z - A.ort.z) > 90; if (!da || weit || P.dead) { if (da) o.raeume(A.leute); HORDEN.splice(i, 1); } } }
    /* Wer den Faden verliert, kommt zurueck */
    function faden(e) { if (e.ein310 || e.gehalten || e.nieder) return; if (e.mut < .42) e.mut = .42; e.flieht = false; if (e.state !== 'chase' || e.target !== 'player') { e.state = 'chase'; e.target = 'player'; e.sichtVerlorenT = 0; } e.vergeblichT = 0; e.hochT = 0; if (e.attackCd > .5 && !(e.staggerT > 0) && (e.typ.art === 'werfer' || H(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 6)) e.attackCd *= .55; }

    /* ================= Je Bild ================= */
    S.plaetze = (n) => S.an && S.an.ph === 'kampf' ? klemm(Math.floor((n - 3) / 4) + 1, 0, 3) : n >= 8 ? 1 : 0;
    S.nein = () => o.nein();
    /* Einmal je Spielstand: dass es das gibt */
    let tipp = 0; const sagAn = (dt) => { if (S.an || tipp < 0) return; if (o.stand().tipp || S.stufe() > 1) { tipp = -1; return; } if (!o.nein() && (tipp += dt) > 75) { tipp = -1; o.stand().tipp = 1; o.melde('Neu: Großkampf. Taste L oder im Pausenmenü'); } };
    /* 3.13: Gegen Blitz und Bogen kam kaum ein Gegner zum Schlag, weil ihn jeder Treffer aus der Ferne neu
       unterbrach (gemessen: SEHNE steckte 5 Punkte ein, SALTO 45). Jetzt wirft ihn so ein Treffer einmal aus dem
       Tritt, danach kaempft er sich gut zwei Sekunden durch. Der Schaden zaehlt weiter voll, Wuerfe auch. */
    const FERN = 3.3, DURCH = 2.3;
    S.haeltStand = (e) => !!(S.an && e && e.durch313 > 0 && !e.boss && !e.nieder && !e.ein310);
    function standhaft(dt) {
      for (const e of S.an.leute) {
        if (e.dead || e.boss || !e.pos) continue; const d = Math.hypot(e.pos.x - o.player.pos.x, e.pos.z - o.player.pos.z), jetzt = e.staggerT || 0;
        if (e.durch313 > 0) { e.durch313 -= dt; if (d > FERN && !e.nieder && !e.ein310 && jetzt > .10) e.staggerT = .10; }
        else if (d > FERN && jetzt > .15 && jetzt > (e.stand313 || 0) + .05) e.durch313 = DURCH + Math.min(.5, jetzt);
        /* Der erste Treffer darf wirken, aber nicht ewig */ if (e.durch313 > DURCH && jetzt > .5 && d > FERN && !e.nieder) e.staggerT = .5;
        e.stand313 = e.staggerT || 0;
      }
    }
    S.standhaft = standhaft;
    /* Endspurt: Sind nur noch wenige da und kommt niemand nach, laeuft kein Werfer mehr auf zwoelf Meter Abstand
       von Deckung zu Deckung. Er steckt sein Zeug weg und kommt. Vorher zog sich das Kampfende so eine Minute hin. */
    function endspurt(e) { if (!e.typ || e.typ.art !== 'werfer' || e.boss || e.attack || e.warnT > 0) return false; if (o.deckungWeg) o.deckungWeg(e); e.wurfGeplant = false; const t = Object.assign({}, e.typ, { art: 'schlaeger', ringNah: 2.8, tempo: Math.max(5.6, e.typ.tempo || 0), kombo: 2 }); delete t.fern; e.typ = t; e.rolle = null; e.endspurt313 = true; return true; }
    S.endspurt = endspurt;
    S.takt = function (dt) {
      if (S.an) standhaft(dt);
      sagAn(dt);
      if (S.bannerT > 0 && (S.bannerT -= dt) <= 0) karte.classList.remove('an');
      hordenTakt(dt); for (const e of G) if (e.dead && e.typ && e.typ.geist) { if (!e.weg310) { e.weg310 = true; o.dunst(e.pos); } e.deadT = Math.min(e.deadT, .5); }
      for (const s of seile) if (s.da && s.frei && (s.rest -= dt) <= 0) { s.da = s.frei = false; s.m.visible = false; }
      for (const e of G) { if (e.koloss) koloss(e, dt); if (e.geschoss310 > 0) { e.geschoss310 -= dt; const q = e.nieder && e.nieder.S.p[0]; if (!q || e.nieder.ph > 0) e.geschoss310 = 0; else if (!P.dead && H(q.x - P.pos.x, q.z - P.pos.z) < 1.0 && q.y > P.pos.y - .1 && q.y < P.pos.y + 1.9) { e.geschoss310 = 0; o.trifftHeld(16, e.pos); } } }
      const A = S.an; if (!A) return; A.t += dt; A.zeit += dt; const d = H(P.pos.x - A.ort.x, P.pos.z - A.ort.z);
      if (A.ph === 'anmarsch') { const k = zeichen.userData; k.ring.scale.setScalar(1 + .03 * Math.sin(A.t * 4)); k.s.material.opacity = .38 + .14 * Math.sin(A.t * 3); if (d < 17 && P.pos.y - A.ort.y < 14 && !P.dead) los(); else if (A.t > 240) S.ende('aus', 'Der Großkampf ist ohne dich gelaufen'); zeige(); return; }
      if (P.dead) { S.ende('tot'); return; }
      A.weg = d > 75 || P.pos.y < A.ort.y - 3.5 ? A.weg + dt : 0; if (A.weg > 1 && !A.gewarnt) { A.gewarnt = true; o.melde('Zurück zum Großkampf!'); } else if (!A.weg) A.gewarnt = false; if (A.weg > 14) { S.ende('aus', 'Großkampf verlassen'); return; }
      /* Wer kommt gerade? Hoechstens einer je Bild. */
      let feldZahl = 0; for (const e of A.leute) if (lebt(e)) feldZahl++; A.hoechst = Math.max(A.hoechst, feldZahl); const grenze = S.grenze(); if (A.reihe.length) { for (const Q of A.reihe) Q.warte -= dt; const i = A.reihe.findIndex((Q) => Q.warte <= 0); if (i >= 0 && feldZahl < grenze + 1) hinein(A.reihe.splice(i, 1)[0], A); }
      A.naechster -= dt; if (A.trupp < A.plan.length && !A.reihe.length) { const n = A.plan[A.trupp].wer.length; if (feldZahl + n <= grenze + 1 && (A.naechster <= 0 || feldZahl <= Math.max(4, grenze * .78))) naechsterTrupp(); }
      /* Wer den Faden verliert, kommt zurueck. Niemand laeuft aus dem Grosskampf davon. */
      if ((A.uhr -= dt) <= 0) { A.uhr = .4; const letzte = feldZahl <= 3 && !A.reihe.length && A.trupp >= A.plan.length; for (const e of A.leute) { if (!lebt(e) || e.ein310) continue; faden(e); if (letzte) endspurt(e);
        const q = H(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (q > 42 && !o.imBild(e.pos.x, e.pos.z)) { const w = einfall('lauf', A); e.pos.set(w.x, o.boden(w.x, w.z, 2), w.z); } } }
      let ko = 0; for (const e of A.leute) if (!lebt(e)) ko++; if (ko > A.ko) { const n = ko - A.ko; A.ko = ko; A.serie.n += n; A.serie.t = 3.2; A.serie.best = Math.max(A.serie.best, A.serie.n); if (A.serie.n >= 5 && Math.floor(A.serie.n / 5) > Math.floor((A.serie.n - n) / 5)) o.serie(A.serie.n); }
      if (A.serie.t > 0 && (A.serie.t -= dt) <= 0) A.serie.n = 0; zeige();
      if (A.ko >= A.gesamt || A.trupp >= A.plan.length && !A.reihe.length && !feldZahl) sieg(); };
    function sieg() { const A = S.an; S.zaehler.sieg++; const st = o.stand(), neu = A.stufe > (st.stufe || 0); if (neu) st.stufe = A.stufe; st.siege = (st.siege || 0) + 1; st.ko = (st.ko || 0) + A.gesamt; const z = st.zeit || (st.zeit = {}); const best = !z[A.stufe] || A.zeit < z[A.stufe]; if (best) z[A.stufe] = Math.round(A.zeit * 10) / 10; const m = Math.floor(A.zeit / 60), r = Math.round(A.zeit % 60); S.banner('SIEG', A.gesamt + ' Gegner in ' + m + ':' + (r < 10 ? '0' : '') + r + ' · beste Serie ×' + A.serie.best + (neu ? ' · Stufe ' + (A.stufe + 1) + ' ist offen' : best ? ' · neue Bestzeit' : ''), '#ffd23c'); weg(); o.gewonnen(A, neu, best); }
    S.ende = function (art, text) { if (!S.an) return; S.zaehler.aus++; const A = S.an; weg(); o.verloren(A, art, text); };
    function weg() { const A = S.an; S.an = null; zeigeZeichen(null); hud(false); for (const e of A.leute) { e.schlacht = false; if (e.beute310) lassFallen(e); if (e.ein310) loslassen(e); } o.raeume(A.leute); }
    S.platz = () => S.an ? S.an.ort : null; return S;
  };
  window.CITY_SCHLACHT310.plan = plan; window.CITY_SCHLACHT310.STUFEN = STUFEN; window.CITY_SCHLACHT310.TRUPP = TRUPP; window.CITY_SCHLACHT310.stufeVon = stufeVon;
})();
