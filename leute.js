/* ======================= Leute mit eigenem Willen =======================
   Jeder Passant hat ein Wesen (eilig, Bummler, Tourist, sportlich, hilfs-
   bereit, schuechtern) und nimmt sich danach etwas vor: in einen Laden
   gehen und mit Tuete herauskommen, am Stand etwas kaufen und im Gehen
   essen, ein Foto machen, auf die Uhr schauen und losrennen, den Schuh
   binden, sich vor Regen unterstellen, bei einem Unfall helfen.

   Dazu alles, was der Held mit ihnen tun kann (Taste C): gruessen,
   abklatschen, Selfie, Autogramm, nach Hinweisen fragen, beruhigen, sich
   entschuldigen - und kleine Gefallen: Ballon einfangen, Katze retten.
   Wie sie reagieren, haengt am Ruf (gewissen.js).

   window.CITY_LEUTE(THREE, o) -> { takt, fuehrt, haltung, drin, kandidat, zeugen, heldFuehrt, heldPose, kamera, punkte } */
(function () {
  'use strict';
  window.CITY_LEUTE = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, zf = Math.random, wahl = (l) => l[Math.floor(zf() * l.length)], P = o.player;
    const gl = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, misch = (a, b, u) => a.map((v, i) => v + ((b[i] === undefined ? v : b[i]) - v) * u), nah = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const L = { zaehler: { laden: 0, imbiss: 0, foto: 0, uhr: 0, schuh: 0, regen: 0, helfer: 0, zeuge: 0, meiden: 0, fan: 0, gruss: 0, abklatschen: 0, selfie: 0, autogramm: 0, hinweis: 0, beruhigt: 0, entschuldigt: 0, gefallen: 0, erfuellt: 0 }, gefallen: null };
    const stufe = () => o.rufStufe(), HD = window.CITY_HAENDE ? window.CITY_HAENDE(T, o) : null; L.haende = HD;

    /* ================= Haltungen ================= */
    const STAND = { b: 0, h: [0, 0, .93, .03, 0, 0], s: [.04, 0, 0], k: [0, 0], kopf: [.05, 0], hl: [.06, .27, .84], hr: [.06, -.27, .84], fl: [.03, .11, .10, 0], fr: [-.03, -.11, .10, 0] };
    const H = (q) => Object.assign({}, STAND, q);
    const HALT = {
      foto: H({ h: [-.03, 0, .92, -.04, 0, 0], kopf: [-.08, 0], hl: [.36, .07, 1.44], hr: [.36, -.05, 1.44] }),
      uhr: H({ kopf: [.50, .12], hl: [.24, .04, 1.20], s: [.10, .06, 0] }),
      schuh: H({ h: [-.06, 0, .50, .52, 0, 0], s: [.46, 0, 0], kopf: [.30, 0], hl: [.34, .17, .16], hr: [.32, .05, .16], fl: [.28, .12, .10, 0], fr: [-.40, -.11, .13, 1.15] }),
      knien: H({ h: [-.05, 0, .47, .42, 0, 0], s: [.40, 0, 0], kopf: [.36, 0], hl: [.52, .16, .30], hr: [.52, -.14, .30], fl: [.24, .13, .10, 0], fr: [-.42, -.11, .13, 1.15] }),
      kaufen: H({ h: [.02, 0, .92, .06, 0, 0], kopf: [.12, 0], hr: [.42, -.12, 1.12] }),
      warm: H({ s: [.14, 0, 0], kopf: [.16, 0], hl: [.25, .030, 1.14], hr: [.25, -.030, 1.12] }),
      schau: H({ h: [.03, 0, .92, .08, 0, 0], kopf: [.14, .12], hl: [.10, .22, 1.0], hr: [.10, -.24, .86] }),
      entsetzt: H({ h: [-.05, 0, .92, -.08, 0, 0], s: [.10, 0, 0], kopf: [.10, 0], hl: [.17, .09, 1.44], hr: [.17, -.09, 1.44] }),
      telefon: H({ kopf: [.10, -.16], hr: [.09, -.165, 1.385], hl: [.16, .20, 1.02] }),
      winken: H({ kopf: [-.04, 0], hr: [.14, -.42, 1.72], hl: [.06, .27, .84] }),
      hoch: H({ h: [.03, 0, .93, .04, 0, 0], kopf: [-.05, 0], hr: [.36, -.12, 1.58] }),
      geben: H({ h: [.02, 0, .92, .05, 0, 0], kopf: [.14, 0], hr: [.42, -.08, 1.16], hl: [.36, .10, 1.12] }),
      selfie: H({ h: [0, 0, .93, -.02, 0, .04], kopf: [-.06, 0], hr: [.52, -.20, 1.58], hl: [.08, .27, .90] }),
      daumen: H({ kopf: [-.03, 0], hl: [.24, .24, 1.28], hr: [.06, -.27, .84] }),
      abwinken: H({ h: [-.03, 0, .93, -.04, .25, 0], kopf: [.02, .35], hr: [.30, -.30, 1.30] }),
      schimpfen: H({ h: [.06, 0, .93, .12, 0, 0], s: [.08, 0, 0], hr: [.34, -.20, 1.52], kopf: [.02, 0] }),
      bitte: H({ h: [.05, 0, .92, .10, 0, 0], kopf: [-.12, 0], hl: [.32, .12, 1.18], hr: [.32, -.12, 1.18] }),
      zeigen: H({ h: [.02, 0, .93, .03, 0, 0], kopf: [-.05, 0], hr: [.62, -.20, 1.42] }),
      /* wartet auf ein Autogramm: Block links, Stift rechts */
      block: H({ h: [.02, 0, .92, .05, 0, 0], kopf: [.04, 0], hl: [.28, .10, 1.10], hr: [.27, -.17, 1.20] }),
      zeigHandy: H({ kopf: [-.03, 0], hr: [.27, -.20, 1.33], hl: [.12, .42, 1.62] }),
      kopfschutz: null };
    if (HD) for (const n in HALT) if (HALT[n] && HD.FORM[n]) HALT[n].hand = HD.FORM[n];
    const _A = new Map(), _hp = V(), _w = V();
    /* Haltung ueber die laufende Bewegung blenden, g = 0..1 */
    const BEINE = ['leftupleg', 'leftleg', 'leftfoot', 'rightupleg', 'rightleg', 'rightfoot', 'hips'];
    /* Aus Spargruenden wird die Grundbewegung nicht in jedem Bild neu
       gerechnet. Dann steckt in den Knochen noch die Haltung vom letzten
       Mal, und eine zweite obendrauf liesse die Huefte Bild fuer Bild
       weiter sinken - bis die Leute halb im Gehweg steckten. Deshalb wird
       zuerst zurueckgenommen, was von uns stammt. */
    const gleich = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) + Math.abs((a.w || 0) - (b.w || 0)) < 1e-6;
    function nimmZurueck(v) { const G = v.gelegt; if (!G) return; v.gelegt = null; for (const [b, m] of G.k) if (gleich(b.quaternion, m[1])) b.quaternion.copy(m[0]); const h = v.knochen.hips; if (h.userData.ruheOrt) h.position.copy(h.userData.ruheOrt); else if (gleich(h.position, G.nach)) h.position.copy(G.vor); }
    L.nimmZurueck = nimmZurueck;
    function lege(v, Q, ort, blick, g, skala, nach) {
      if (v.gelegt) { nimmZurueck(v); v.root.updateMatrixWorld(true); } if (g < .01 || !v.marionette || !v.knochen || v.procedural) return; const k = v.knochen; _A.clear(); for (const n in k) { const b = k[n]; if (b && b.quaternion) _A.set(b, b.quaternion.clone()); } _hp.copy(k.hips.position);
      /* Jede Figur ist anders gross: die Huefthoehe kommt aus ihrer eigenen
         Standhaltung. Im Stehen bleiben die Beine ganz, wie sie sind. */
      /* Gemessen wird nur nach oben. Haengt in den Knochen noch die Sitzhaltung vom letzten Bild, waere die Huefte sonst jedes Mal
         ein Stueck tiefer: So versank bis 3.13 die Trommlerin in ihrer Kiste. */
      const nat = v.standHoehe314 = Math.max(v.standHoehe314 || 0, Math.min(1.12, k.hips.getWorldPosition(_w).y - ort.y)), steht = !Q.fest && Q.h[2] > .88 && Math.abs(Q.fl[0]) < .05; Q = Object.assign({}, Q, { natur: true, h: steht ? [0, 0, nat, 0, 0, 0] : [Q.h[0], Q.h[1], Q.sitz ? Q.sitz : Q.h[2] * nat / .93, Q.h[3], Q.h[4], Q.h[5]] }, steht ? { s: [Q.s[0] + Q.h[3], Q.s[1] + Q.h[4], Q.s[2]] } : null);
      /* Arme an die Groesse anpassen, sonst telefonieren kleine Leute ueber dem Kopf. */
      if (Q.hand && k.rightarm && !Q.sitz) { const sh = klemm((k.rightarm.getWorldPosition(_w).y - ort.y) / 1.43, .82, 1.08), an_ = (z) => [z[0], z[1], z[2] * sh]; Q.hl = an_(Q.hl); Q.hr = an_(Q.hr); }
      if (!v.marionette(Q, ort, blick, skala || 1)) return;
      if (steht) { for (const n of BEINE) if (k[n]) k[n].quaternion.copy(_A.get(k[n])); k.hips.position.copy(_hp); v.root.updateMatrixWorld(true); }
      if (HD && Q.hand) HD.forme(v, Q.hand, blick); if (nach) nach(v); if (HD && (Q.hand || nach)) v.root.updateMatrixWorld(true);
      if (g < .995) { for (const [b, q] of _A) { const z = b.quaternion.clone(); b.quaternion.copy(q).slerp(z, g); } _w.copy(k.hips.position); k.hips.position.copy(_hp).lerp(_w, g); v.root.updateMatrixWorld(true); }
      const G = new Map(); for (const [b, q] of _A) G.set(b, [q, b.quaternion.clone()]); v.gelegt = { k: G, vor: _hp.clone(), nach: k.hips.position.clone() };
    }

    /* ================= Dinge in der Hand und im Bild ================= */
    const teile = {}; const mat = (f, q) => new T.MeshLambertMaterial(Object.assign({ color: f }, q || {}));
    function ding(art) {
      if (!teile[art]) teile[art] = o.optik(() => {
        const g = new T.Group(), m = (geo, f, x, y, z, rx, rz) => { const q = new T.Mesh(geo, typeof f === 'number' ? mat(f) : f); q.position.set(x || 0, y || 0, z || 0); if (rx) q.rotation.x = rx; if (rz) q.rotation.z = rz; g.add(q); return q; };
        if (art === 'hotdog') { m(new T.CylinderGeometry(.026, .026, .14, 9), 0xd9a560, 0, 0, 0, 0, Math.PI / 2); m(new T.CylinderGeometry(.013, .013, .18, 7), 0xa63f2b, 0, .017, 0, 0, Math.PI / 2); m(new T.CylinderGeometry(.004, .004, .14, 5), 0xf0c330, 0, .031, 0, 0, Math.PI / 2); }
        else if (art === 'becher') { m(new T.CylinderGeometry(.036, .027, .105, 12), 0xf1ece2, 0, .02, 0); m(new T.CylinderGeometry(.0385, .0385, .013, 12), 0x3b2a20, 0, .078, 0); m(new T.CylinderGeometry(.0345, .031, .04, 12), 0x9b6a42, 0, .02, 0); }
        else if (art === 'tuete') { m(new T.BoxGeometry(.24, .27, .11), wahl([0xd96a55, 0x5fa39a, 0xe8d9b5, 0x7d6cb0]), 0, -.24, 0); for (const s of [-1, 1]) { const r = m(new T.TorusGeometry(.05, .005, 5, 10, Math.PI), 0xf3efe6, 0, -.105, s * .035); r.rotation.y = 0; } }
        else if (art === 'zettel') { m(new T.BoxGeometry(.13, .002, .17), 0xffffff); }
        else if (art === 'ballon') { const b = m(new T.SphereGeometry(.21, 16, 12), new T.MeshPhongMaterial({ color: wahl([0xe2443f, 0x3f8fe2, 0xf2b530, 0x57b45c]), shininess: 90, specular: 0x888888 }), 0, 0, 0); b.scale.y = 1.18; m(new T.ConeGeometry(.03, .045, 8), b.material, 0, -.265, 0); m(new T.CylinderGeometry(.0035, .0035, .95, 4), 0xf4f4f4, 0, -.75, 0); }
        else if (art === 'katze') {
          const f = wahl([0x2c2a2d, 0xc98642, 0x8b8a88, 0xe8e2d6]), b = m(new T.SphereGeometry(.095, 12, 9), f, 0, .13, 0); b.scale.set(.85, .95, 1.55); m(new T.SphereGeometry(.068, 12, 9), f, 0, .235, .15); for (const s of [-1, 1]) { m(new T.ConeGeometry(.024, .05, 5), f, s * .036, .30, .145); m(new T.SphereGeometry(.009, 6, 5), 0xd8e36a, s * .025, .245, .21); for (const z of [.09, -.09]) m(new T.CylinderGeometry(.018, .014, .12, 6), f, s * .042, .06, z); }
          const sw = m(new T.CylinderGeometry(.015, .010, .24, 6), f, 0, .22, -.20, -.55); g.userData.schwanz = sw;
        }
        g.traverse((q) => { if (q.isMesh) q.castShadow = art === 'ballon' || art === 'katze' || art === 'tuete'; }); return g;
      });
      const k = teile[art].clone(); if (art === 'katze') k.userData = { schwanz: k.children[k.children.length - 1] }; return k;
    }
    L.ding = ding;
    function gibHand(c, art, seite) { nimmHand(c); const m = ding(art); if (!c.visual.inDieHand) return; const lage = art === 'tuete' ? V(0, .05, .02) : art === 'zettel' ? V(0, .10, .04) : V(0, .085, .035); c.visual.inDieHand(seite || 'R', m, lage); c.ding = { m, art, seite: seite || 'R' }; }
    function nimmHand(c) { if (c.ding) { if (c.ding.stift && c.ding.stift.parent) c.ding.stift.parent.remove(c.ding.stift); if (c.ding.m.parent) c.ding.m.parent.remove(c.ding.m); c.ding = null; } }
    /* Zeichen ueber dem Kopf */
    const zMat = {}; function zeichen(c, text, farbe) {
      if (!text) { if (c.zeichen) c.zeichen.visible = false; return; }
      if (typeof document === 'undefined') return; const k = text + farbe;
      if (!zMat[k]) { const cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d'); g.fillStyle = farbe; g.beginPath(); g.arc(48, 42, 34, 0, 7); g.fill(); g.beginPath(); g.moveTo(36, 70); g.lineTo(48, 92); g.lineTo(60, 70); g.fill(); g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(48, 42, 34, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = '800 46px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 48, 45); zMat[k] = new T.SpriteMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthTest: false }); }
      if (!c.zeichen) { c.zeichen = new T.Sprite(zMat[k]); c.zeichen.renderOrder = 21; o.szene.add(c.zeichen); } c.zeichen.material = zMat[k]; c.zeichen.visible = true;
    }

    /* ================= Wesen ================= */
    const WESEN = ['eilig', 'eilig', 'bummler', 'bummler', 'bummler', 'tourist', 'sportlich', 'hilfsbereit', 'hilfsbereit', 'scheu'];
    const wesen = (c) => { if (!c.wesen) { c.wesen = wahl(WESEN); c.willCd = 3 + zf() * 26; if (c.wesen === 'sportlich' && (!c.visual.passant || c.visual.passant.rock < 0) && zf() < .5) c.jogger = true; } return c.wesen; };
    /* Mitten auf der Strasse oder auf dem Zebrastreifen faengt niemand etwas an. */
    const frei = (c) => c.state === 'walk' && !c.vorhaben && !c.strasse && c.gehZustand !== 'queren' && !c.geisel && !c.getragen && !c.saAnker && !c.metro && !c.dachRettung && !c.imWagen && !c.megaHeim && !c.eventId && !c.mitfahrt && !c.sturz && !c.auf && !c.sozialPartner && c.bahnsteig === undefined && !(c.eingestiegen > 0) && !(c.autoWeg > 0) && c.visual && c.visual.knochen && !c.visual.procedural && c.pos.y > -1 && c.pos.y < 3;
    function beginne(c, art, q) { c.vorhaben = Object.assign({ art, t: 0, phase: 0, g: 0 }, q || {}); L.zaehler[art] !== undefined && L.zaehler[art]++; return c.vorhaben; }
    function ende(c, cd) { const w = c.vorhaben; c.vorhaben = null; c.willCd = cd === undefined ? 18 + zf() * 40 : cd; c.rest = w ? { pose: w.pose, g: w.g, blick: c.facing } : null; if (c.zeichen) c.zeichen.visible = false; if (c.ausser) { c.ausser = false; c.visual.root.visible = true; } if (c.route) o.neuerKnoten(c); }
    L.brichAb = (c) => { if (c.vorhaben) { if (c.vorhaben.art === 'gefallen' && L.gefallen && L.gefallen.c === c) return; ende(c, 6); } };

    /* ================= Vorhaben waehlen ================= */
    const belegt = new Map(); let wahlCd = 1, gefallenCd = 25, fanCd = 9;
    function nimmVor(c) {
      const w = wesen(c), d = nah(c.pos, P.pos), regen = o.regen() > .25, s = stufe();
      if (regen && !(c.schirmTyp) && !c.trocken) { const t = naheTuer(c, 20, false); c.trocken = 1; if (t && zf() < .55) return beginne(c, 'regen', { zu: t, warte: 9 + zf() * 14 }); }
      if (!regen) c.trocken = 0;
      const r = zf();
      if (d > 11 && r < .34) { const t = naheTuer(c, 16, true); if (t) { belegt.set(t, o.zeit() + 9); return beginne(c, 'laden', { zu: t, drin: 6 + zf() * 11, kauft: zf() < .7 }); } }
      if (r < .58 && !c.ding) { const t = naherStand(c, 22); if (t) return beginne(c, 'imbiss', { zu: t, ware: t.art === 'Kiosk' ? 'becher' : wahl(['hotdog', 'hotdog', 'becher']) }); }
      if (w === 'eilig' && r < .85) return beginne(c, 'uhr', {});
      if ((w === 'tourist' || w === 'bummler') && r > .55) return beginne(c, 'foto', { blick: w === 'tourist' && d < 26 && s >= 2 && zf() < .5 ? 'held' : c.facing + (zf() - .5) * 1.8, dauer: 2.4 + zf() * 2.2 });
      if (r > .90) return beginne(c, 'schuh', { dauer: 2.6 + zf() * 1.2 });
      c.willCd = 6 + zf() * 14; return null;
    }
    function naheTuer(c, weit, rein) { let b = null, bd = weit; for (const t of o.tueren()) { if (Math.abs(t.x - c.pos.x) > weit || Math.abs(t.z - c.pos.z) > weit || rein && (belegt.get(t) || 0) > o.zeit()) continue; const vx = t.x + t.nx * .85, vz = t.z + t.nz * .85, d = Math.hypot(vx - c.pos.x, vz - c.pos.z); if (d < bd && (vx - c.pos.x) * -t.nx + (vz - c.pos.z) * -t.nz > -.4 && o.wegFrei(c.pos.x, c.pos.z, vx, vz)) { bd = d; b = t; } } return b; }
    /* Verkauft wird zum Gehweg hin. Manche Wagen stehen mit der Theke zur
       Strasse, dort stand die Schlange auf der Fahrbahn. */
    function vorn(t) {
      if (t.kunden !== undefined) return t.kunden; t.kunden = t.dreh; if (!o.gehweg) return t.dreh;
      for (const k of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) { const a = t.dreh + k, s = Math.sin(a), c = Math.cos(a); let gut = true; for (const q of [1.28, 2.2, 3.2]) { const x = t.x + s * q, z = t.z + c * q, g = o.gehweg(x, z); if (g.x !== x || g.z !== z || !o.platz(x, z, .3)) gut = false; } if (gut) { t.kunden = a; break; } }
      return t.kunden;
    }
    function naherStand(c, weit) { let b = null, bd = weit; for (const t of o.staende()) { if (Math.abs(t.x - c.pos.x) > weit || Math.abs(t.z - c.pos.z) > weit) continue; let n = 0; for (const q of o.leute) if (q !== c && q.vorhaben && q.vorhaben.zu === t) n++; if (n > 2) continue; const d = nah(t, c.pos); if (d < bd && o.wegFrei(c.pos.x, c.pos.z, t.x + Math.sin(vorn(t)) * 1.5, t.z + Math.cos(vorn(t)) * 1.5)) { bd = d; b = t; } } return b; }

    /* ================= Bewegung waehrend des Vorhabens =================
       Schreibt die Richtung nach c.wG. false = das Vorhaben ist vorbei. */
    const G = (c, x, z, v) => { c.wG = c.wG || {}; c.wG.dirX = x; c.wG.dirZ = z; c.wG.speed = v; return true; };
    function gehZu(c, x, z, v, halt) { if (o.gehweg && (c.vorhaben.art !== 'helfer')) { const q = o.gehweg(x, z); x = q.x; z = q.z; } const dx = x - c.pos.x, dz = z - c.pos.z, d = Math.hypot(dx, dz); c.zielNah = d < 2.6; if (d < (halt || .35)) { G(c, 0, 0, 0); return true; } G(c, dx / d, dz / d, Math.min(v, .5 + d * 2.2)); const w = c.vorhaben; w.weg = (w.weg || 0) + 1; return false; }
    const dreh = (c, z, dt, k) => { c.facing += Math.atan2(Math.sin(z - c.facing), Math.cos(z - c.facing)) * (1 - Math.exp(-dt * (k || 8))); };
    L.fuehrt = function (c, dt) {
      const w = c.vorhaben; if (!w) return false; w.t += dt; w.pT = (w.pT || 0) + dt; const weiter = (p) => { w.phase = p; w.pT = 0; }; w.pose = null; w.an = false; const zeig = (p) => { w.pose = p; w.an = true; };
      /* Kommt er nicht hin, laesst er es. */
      if (w.phase === 0 && w.t > 16 && !w.mit && w.art !== 'gefallen' && w.art !== 'aussteigen' && w.art !== 'rad' && w.art !== 'bus') { ende(c); return false; }
      switch (w.art) {
        case 'laden': {
          const t = w.zu, x = t.x + t.nx * .62, z = t.z + t.nz * .62;
          if (w.phase === 0) { if (gehZu(c, x, z, c.speed || 1.5, .22)) weiter(1); return true; }
          G(c, 0, 0, 0);
          if (w.phase === 1) { dreh(c, Math.atan2(-t.nx, -t.nz), dt, 9); zeig('kaufen'); if (w.pT > .75) { if (nah(c.pos, o.kamera()) < 9 && w.pT < 4) return true; c.ausser = true; c.visual.root.visible = false; weiter(2); } return true; }
          if (w.phase === 2) { if (w.pT > w.drin && (nah(c.pos, o.kamera()) > 9 || w.pT > w.drin + 20)) { c.ausser = false; c.visual.root.visible = true; c.facing = Math.atan2(t.nx, t.nz); if (w.kauft) gibHand(c, 'tuete', 'L'); ende(c, 45 + zf() * 60); return false; } return true; }
          return true;
        }
        case 'imbiss': {
          const t = w.zu; if (w.platz === undefined) { w.platz = 0; for (const q of o.leute) if (q !== c && q.vorhaben && q.vorhaben.zu === t) w.platz = Math.max(w.platz, q.vorhaben.platz + 1); }
          if (w.platz > 0) { let vorn = false; for (const q of o.leute) if (q !== c && q.vorhaben && q.vorhaben.zu === t && q.vorhaben.platz === w.platz - 1) vorn = true; if (!vorn) w.platz--; }
          const s = Math.sin(vorn(t)), co = Math.cos(vorn(t)), a = 1.28 + w.platz * .95, x = t.x + s * a, z = t.z + co * a; if (w.phase === 0) { if (gehZu(c, x, z, c.speed || 1.5, .25)) weiter(1); return true; }
          if (nah(c.pos, { x, z }) > .45) { gehZu(c, x, z, 1, .25); w.pT = 0; return true; } G(c, 0, 0, 0); dreh(c, Math.atan2(-s, -co), dt); if (w.platz > 0) { w.pT = 0; return true; }
          if (w.pT > .5) zeig(w.pT < 1.6 ? 'geben' : 'kaufen'); if (w.pT > 2.3 && !c.ding) gibHand(c, w.ware, 'R'); if (w.pT > 2.8) { c.isst = 22 + zf() * 18; ende(c, 40 + zf() * 50); return false; } return true;
        }
        case 'foto': { G(c, 0, 0, 0); if (w.blick === 'held') dreh(c, Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z), dt); else dreh(c, w.blick, dt); if (w.t > .4) { zeig('foto'); w.handy = true; } if (w.t > w.dauer) { ende(c); return false; } return true; }
        case 'uhr': { if (w.t < 1.5) { G(c, 0, 0, 0); if (w.t > .15) zeig('uhr'); return true; } c.eile = 9 + zf() * 9; ende(c); return false; }
        case 'schuh': { G(c, 0, 0, 0); zeig('schuh'); if (w.t > w.dauer) { ende(c, 90); return false; } return true; }
        case 'regen': {
          const t = w.zu, x = t.x + t.nx * .75 + t.nz * (w.sx || (w.sx = .9 * (zf() < .5 ? -1 : 1))), z = t.z + t.nz * .75 - t.nx * w.sx; if (w.phase === 0) { if (gehZu(c, x, z, 3.7, .3)) weiter(1); return true; }
          G(c, 0, 0, 0); dreh(c, Math.atan2(t.nx, t.nz), dt); zeig('warm'); if (o.regen() < .12 || w.pT > w.warte) { ende(c); return false; } return true;
        }
        case 'helfer': {
          const q = w.opfer; if (!q || q.state !== 'hurt' && !q.auf) { ende(c); return false; } const a = w.winkel === undefined ? (w.winkel = Math.atan2(c.pos.x - q.pos.x, c.pos.z - q.pos.z)) : w.winkel, x = q.pos.x + Math.sin(a) * .78, z = q.pos.z + Math.cos(a) * .78;
          if (w.phase === 0) { if (gehZu(c, x, z, 4.2, .3)) { weiter(1); o.popup(wahl(['„Ganz ruhig, ich helfe dir.“', '„Bleib liegen, Hilfe kommt!“', '„Kannst du mich hören?“']), c.pos, '#d8f0ff'); } return true; }
          G(c, 0, 0, 0); dreh(c, Math.atan2(q.pos.x - c.pos.x, q.pos.z - c.pos.z), dt); zeig('knien'); if (w.pT > 22 && q.hilfeBar) { q.hilfeBar = false; q.hurtT = 0; } return true;
        }
        case 'zeuge': {
          const q = w.ort, d = nah(c.pos, q), a = Math.atan2(q.x - c.pos.x, q.z - c.pos.z); if (w.phase === 0) { if (w.t < w.schreck) { G(c, 0, 0, 0); dreh(c, a, dt, 11); zeig('entsetzt'); return true; } if (d > w.weit + .5) { gehZu(c, q.x - Math.sin(a) * w.weit, q.z - Math.cos(a) * w.weit, 2.4, .4); if (w.t > 7) weiter(1); return true; } weiter(1); }
          G(c, 0, 0, 0); dreh(c, a, dt); zeig(w.tut); w.handy = w.tut === 'foto' || w.tut === 'telefon'; if (w.pT > w.dauer) { ende(c); return false; } return true;
        }
        case 'meiden': { const dx = c.pos.x - P.pos.x, dz = c.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1; if (w.t < w.schreck) { G(c, 0, 0, 0); dreh(c, Math.atan2(-dx, -dz), dt, 12); zeig('entsetzt'); return true; } G(c, dx / d, dz / d, w.tempo); if (w.t > w.dauer) { ende(c, 8); return false; } return true; }
        case 'buh': { G(c, 0, 0, 0); dreh(c, Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z), dt); zeig('schimpfen'); if (w.t > 2.4) { ende(c, 14); return false; } return true; }
        case 'fan': {
          const d = nah(c.pos, P.pos); if (d > 16 || Math.abs(P.pos.y - c.pos.y) > 4 || w.t > 15) { ende(c, 25); return false; } dreh(c, Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z), dt);
          if (d > 1.9) { gehZu(c, P.pos.x, P.pos.z, 2.6, 1.8); return true; } G(c, 0, 0, 0); zeig({ selfie: 'zeigHandy', autogramm: 'block', abklatschen: 'hoch' }[w.wunsch]); w.handy = w.wunsch === 'selfie'; if (w.wunsch === 'autogramm' && HD && (!c.ding || c.ding.art !== 'block') && c.visual.legeInHand) { nimmHand(c); c.ding = { m: HD.block(), stift: HD.stift(), art: 'block', seite: 'L' }; } zeichen(c, { selfie: '◉', autogramm: '✎', abklatschen: '✋' }[w.wunsch], '#2f8f6b'); return true;
        }
        case 'mit': {                                          // gemeinsame Szene mit dem Helden
          G(c, 0, 0, 0); const S = L.szene; if (!S || S.c !== c) { ende(c, 40); return false; } w.handy = S.art === 'selfie' && !S.bildAn; w.handySeite = S.arm; if (S.pose) zeig(S.pose); if (S.blickC !== undefined) dreh(c, S.blickC, dt, 14); return true;
        }
        case 'gefallen': { G(c, 0, 0, 0); dreh(c, Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z), dt, 4); zeig(Math.floor(w.t / 3.2) % 2 ? 'zeigen' : 'bitte'); if (w.pose === 'zeigen' && L.gefallen && L.gefallen.p) c.facing = Math.atan2(L.gefallen.p.x - c.pos.x, L.gefallen.p.z - c.pos.z); return true; }
      }
      if (L.gang) { const r = L.gang.fuehrt(c, w, dt, zeig); if (r !== undefined) return r; }
      if (L.rad) { const r = L.rad.fuehrt(c, w); if (r !== undefined) return r; }
      if (L.bus) { const r = L.bus.fuehrt(c, w, dt, zeig, weiter); if (r !== undefined) return r; }
      if (L.taxi) { const r = L.taxi.fuehrt(c, w, dt, zeig, weiter); if (r !== undefined) return r; }
      if (L.strasse) { const r = L.strasse.fuehrt(c, w, dt, zeig, weiter); if (r !== undefined) return r; }
      ende(c); return false;
    };
    /* Laeufer und Leute in Eile brauchen kein Vorhaben, nur ein anderes Tempo. */
    L.tempo = function (c, v, dt) { if (v < .3) return v; if (c.eile > 0) { c.eile -= dt; return Math.max(v, 3.0); } if (c.jogger && o.regen() < .3) return Math.max(v, 3.35); return v; };
    L.drin = (c) => !!c.ausser;

    /* Einkaufstuete und Aktentasche haengen am Handknochen und drehten sich mit
       ihm: bei gebeugtem Arm stand die Tuete waagerecht ab. Jetzt haengt sie. */
    const _d = V(), _qw = new T.Quaternion(), _qp = new T.Quaternion(), _qa = new T.Quaternion(), RUNTER = V(0, -1, 0);
    function haenge(v, phase, tempo, nahe) {
      if (v.traegt === undefined) { v.traegt = (v.nurStehend || []).filter((b) => /Tuete|Aktentasche|Schirm/.test(b.name)); for (const b of v.traegt) { b.geometry.computeBoundingBox(); b.userData.zieht = b.geometry.boundingBox.getCenter(V()).normalize(); b.userData.q0 = b.quaternion.clone(); b.userData.p0 = b.position.clone(); } }
      if (nahe && v.tragen) for (const b of v.traegt) if (b.visible && !b.userData.steht) v.tragen(/left/i.test(b.parent.name) ? 'left' : 'right', phase || 0, tempo || 0);
      for (const b of v.traegt) { if (!b.visible || b.userData.steht) continue; b.quaternion.copy(b.userData.q0); b.position.copy(b.userData.p0); b.updateWorldMatrix(true, false); b.getWorldQuaternion(_qw); _d.copy(b.userData.zieht).applyQuaternion(_qw); _qa.setFromUnitVectors(_d, RUNTER); _qw.premultiply(_qa); b.parent.getWorldQuaternion(_qp); _qp.invert(); b.quaternion.copy(_qp).multiply(_qw); if (nahe !== undefined && !/Schirm/.test(b.name)) { _d.set(0, .036, 0).applyQuaternion(_qp).divideScalar(Math.max(1e-4, _w.setFromMatrixScale(b.parent.matrixWorld).x)); b.position.add(_d); } }
    }
    /* ================= Haltung am Ende des Figurenschritts ================= */
    L.posiert = (c) => !!(c.vorhaben && c.vorhaben.an) || c.isst > 0;
    /* Wer sitzt, kniet oder beide Haende braucht, stellt die Tuete ab. */
    const BEIDE = new Set(['foto', 'schuh', 'knien', 'warm', 'bitte', 'block', 'geben', 'zeigHandy', 'selfie', 'entsetzt', 'daumen']), sitzt = (c) => !!c.saAnker && c.saArt === 'sitzen' && (c.saPhase === 'da' || c.saPhase === 'setzen' && c.saW > .15 || c.saPhase === 'auf' && c.saW > .30);
    L.haltung = function (c, dt, dRaum, tempo) {
      const w = c.vorhaben; if (HD && dRaum < 70) HD.taschen(c, sitzt(c) ? 2 : w && w.an && w.t > .15 && BEIDE.has(w.pose) ? 1 : 0, dt);
      if (c.visual.gelegt) nimmZurueck(c.visual); if (dRaum > (w && w.art === 'rad' ? 78 : 42)) { if (w) w.g = w.an ? 1 : 0; c.rest = null; return; }
      if (w) {
        /* 3.14: War er gerade nicht im Bild, hat er seine Haltung schon. Sonst stand der Trommler kurz auf der Kiste
           und setzte sich erst, wenn man hinsah. */
        const soll = w.an ? 1 : 0, jetzt = o.zeit(), neuImBild = w.sah === undefined ? (w.t || 0) > .6 : jetzt - w.sah > .35; w.sah = jetzt; if (neuImBild) { w.g = soll; w.alt = w.pose || w.alt; w.von = null; w.uT = 1; }
        if (w.pose && w.pose !== w.alt) { if (w.alt && w.g > .3) { w.von = w.alt; w.uT = 0; } w.alt = w.pose; } w.uT = Math.min(1, (w.uT === undefined ? 1 : w.uT) + dt * 3.6);
        w.g = klemm(w.g + (soll - w.g) * Math.min(1, dt * 9), 0, 1); const p = w.alt && HALT[w.alt];
        if (p && w.g > .02) { let Q = p; if (w.von && w.uT < 1) { const u = gl(0, 1, w.uT), A = HALT[w.von]; Q = { b: 0 }; for (const k of ['h', 's', 'k', 'kopf', 'hl', 'hr', 'fl', 'fr']) Q[k] = misch(A[k], p[k], u); Q.hand = p.hand; } if (w.alt === 'winken' || w.alt === 'schimpfen') { Q = Object.assign({}, Q); const z = o.zeit() * (w.alt === 'winken' ? 9 : 12) + c.phase; Q.hr = [Q.hr[0], Q.hr[1] + Math.sin(z) * .11, Q.hr[2] - (w.alt === 'schimpfen' ? Math.abs(Math.sin(z)) * .10 : 0)]; }
          if (w.alt === 'knien') { Q = Object.assign({}, Q); const z = Math.sin(o.zeit() * 2.4 + c.phase) * .03; Q.hl = [Q.hl[0], Q.hl[1], Q.hl[2] + z]; Q.hr = [Q.hr[0], Q.hr[1], Q.hr[2] - z]; } if (L.strasse) Q = L.strasse.pose(c, w, Q); if (L.rad) Q = L.rad.pose(c, w, Q); { const b = HD && w.pose !== 'uhr' && c.visual.traegt && c.visual.traegt.find((q) => q.visible && !q.userData.steht), d_ = c.ding && c.ding.art === 'tuete' && !(HD && HD.steht(c.ding.m)); if (b || d_ && HD) { const li = b ? /left/i.test(b.parent.name) : c.ding.seite === 'L', z = li ? 1 : -1; Q = Object.assign({}, Q, { hand: Object.assign({}, Q.hand, li ? { l: ['faust', [.08, 0, -1], [0, -1, 0]] } : { r: ['faust', [.08, 0, -1], [0, 1, 0]] }) }); Q[li ? 'hl' : 'hr'] = [.03, .25 * z, .80]; if (w.alt === 'daumen' && li) { Q.hr = [.24, -.24, 1.28]; Q.hand.r = ['daumen', [1, .15, .05], [0, 1, 0]]; } } }
          if (w.alt === 'winken' && HD) { const z = Math.sin(o.zeit() * 9 + c.phase); Q.hand = Object.assign({}, Q.hand, { r: ['flach', [.05, -.10 + z * .30, 1], [1, 0, 0]] }); }
          const S = L.szene, mit = HD && w.art === 'mit' && S && S.c === c && S.H; if (mit && S.art === 'selfie') Q = Object.assign({}, Q, { kopf: S.t < 2.8 ? [-.05, -.12 * (S.aussen || 1)] : [.22, .10 * (S.aussen || 1)], s: [.02, 0, .04 * (S.aussen || 1)] }); lege(c.visual, Q, c.pos, c.facing, w.g, 1, mit ? (v) => HD.arme(S, 'C', v) : null); }
        if (c.handy) { if (w.handy && w.g > .4) { c.handy.visible = true; if (c.visual.legeInHand && HD) { c.visual.legeInHand(w.handySeite || 'R', c.handy, .128, .024, 0, .10); c.handyInHand = !w.handySeite || w.handySeite === 'R'; } else if (c.visual.haltAusgerichtet) c.visual.haltAusgerichtet(c.handy, c.facing + Math.PI, w.pose === 'telefon' ? 1.2 : .06, _w.set(0, .07, 0)); } else if (w.an) c.handy.visible = false; }
        if (c.ding && c.ding.art === 'block') { const da = w.g > .35; c.ding.m.visible = c.ding.stift.visible = da; c.visual.legeInHand('L', c.ding.m, .118, .016, 0, 0, .55); c.visual.legeInHand('R', c.ding.stift, .125, .035, .0, -1.25); }
        if (c.schirm && w.an) c.schirm.visible = false;
      } else if (c.ding && c.ding.art === 'block') nimmHand(c); if (w) {} else if (c.rest) { const r = c.rest; r.g -= dt * 4; if (r.g > .02 && r.pose && tempo < 2.5) lege(c.visual, HALT[r.pose] || STAND, c.pos, c.facing, r.g); else c.rest = null; }
      /* Essen und Trinken im Gehen: die Hand geht alle paar Sekunden zum Mund. */
      if (c.isst > 0) {
        c.isst -= dt; if (!c.ding) c.isst = 0; else if (!w && c.visual.greif) { const z = (o.zeit() + c.phase) % 4.4, m = gl(0, .5, z) * (1 - gl(1.1, 1.6, z)), s = Math.sin(c.facing), k = Math.cos(c.facing), vor = .24 - .10 * m, li = -.20 + .13 * m; _w.set(c.pos.x + s * vor + k * li, c.pos.y + 1.10 + .34 * m, c.pos.z + k * vor - s * li); c.visual.greif('right', _w, .95); if (c.visual.haltAusgerichtet) c.visual.haltAusgerichtet(c.ding.m, c.facing, c.ding.art === 'becher' ? -.7 * m : .1, _w.set(0, .03, 0)); }
        if (c.isst <= 0) { nimmHand(c); }
      } else if (c.ding && c.ding.art === 'tuete' && !(HD && HD.steht(c.ding.m)) && c.visual.haltAusgerichtet) c.visual.haltAusgerichtet(c.ding.m, c.facing + 1.57, Math.sin(o.zeit() * 5 + c.phase) * .06 * Math.min(1, tempo), _w.set(0, -.02, 0));
      if (c.jogger && !w && tempo > 3 && c.visual.greif && dRaum < 26) { const z = c.phase * 1.0, s = Math.sin(c.facing), k = Math.cos(c.facing); for (const q of [1, -1]) { const v = .16 + .16 * Math.sin(z) * q; _w.set(c.pos.x + s * v + k * .20 * q, c.pos.y + 1.10 + .05 * Math.sin(z) * q, c.pos.z + k * v - s * .20 * q); c.visual.greif(q > 0 ? 'left' : 'right', _w, .7); } }
      if (dRaum < 34) haenge(c.visual, c.phase, tempo, dRaum < 20 && !w && !(c.isst > 0) && !(c.schirm && c.schirm.visible));
      /* Wer den Schirm aufgespannt hat, traegt nicht noch einen geschlossenen. */
      { const v = c.visual, auf = !!(c.schirm && c.schirm.visible); if (v.zuSchirm === undefined) v.zuSchirm = (v.nurStehend || []).filter((b) => /Schirm/.test(b.name)); if (auf !== !!v.schirmAuf && v.zuSchirm.length) { v.schirmAuf = auf; for (const b of v.zuSchirm) b.visible = !auf; } }
      if (c.zeichen && c.zeichen.visible) { const n = nah(c.pos, P.pos), g = klemm(n / 14, .45, 2.2); c.zeichen.scale.set(g, g, 1); c.zeichen.position.set(c.pos.x, c.pos.y + 2.05 + g * .45 + Math.sin(o.zeit() * 3.2) * .05, c.pos.z); }
      if (c.nass && tempo > 2.6 && c.visual.greif) { _w.set(c.pos.x + Math.sin(c.facing) * .10, c.pos.y + 1.80, c.pos.z + Math.cos(c.facing) * .10); c.visual.greif('right', _w, .9); }
      c.nass = !!(w && w.art === 'regen' && w.phase === 0); if (c.hund && L.strasse) L.strasse.nach(c, dRaum); if (c.musiker && L.strasse && L.strasse.instrument) L.strasse.instrument(c);
    };

    /* ================= Unfall: Helfer und Zeugen ================= */
    L.zeugen = function (ort, art, opfer) {
      const l = o.leute.filter((c) => c !== opfer && (frei(c) || c.vorhaben && !['helfer', 'gefallen', 'mit', 'laden'].includes(c.vorhaben.art) && !c.ausser) && nah(c.pos, ort) < 24 && Math.abs(c.pos.y - ort.y) < 3).sort((a, b) => nah(a.pos, ort) - nah(b.pos, ort)); let helfer = 0, n = 0;
      for (const c of l) {
        const w = wesen(c); if (c.vorhaben) ende(c, 0); const q = { ort: { x: ort.x, y: ort.y, z: ort.z }, schreck: .5 + zf() * .6, weit: 2.9 + zf() * 1.6, dauer: 9 + zf() * 7 };
        if (opfer && helfer < 1 && w !== 'scheu' && nah(c.pos, ort) > 1.4) { helfer++; beginne(c, 'helfer', { opfer }); }
        else if (n < 6) { n++; beginne(c, 'zeuge', Object.assign(q, { tut: n === 1 ? 'telefon' : wahl(['foto', 'entsetzt', 'schimpfen', 'foto']) })); if (n === 2) o.popup(wahl(['„Oh mein Gott!“', '„Ruft einen Krankenwagen!“', '„Hat das jemand gesehen?“']), c.pos, '#ffd9d2'); } else break;
      }
    };

    /* ================= Umgebung beobachten ================= */
    let heldSah = 0, redenCd = 4;
    function reagiere(dt) {
      if ((heldSah -= dt) > 0) return; heldSah = .35; const s = stufe(), v = Math.hypot(P.vel.x, P.vel.z); if (P.dead || o.beschaeftigt()) return;
      for (const c of o.leute) {
        if (!frei(c) || (c.heldCd || 0) > o.zeit()) continue; const d = nah(c.pos, P.pos); if (d > 13 || Math.abs(c.pos.y - P.pos.y) > 4) continue; const w = wesen(c);
        if (s === 0 && d < 12) { c.heldCd = o.zeit() + 7; beginne(c, 'meiden', { schreck: .25 + zf() * .5, tempo: 4.6, dauer: 3 + zf() * 1.6 }); if (zf() < .4) o.popup(wahl(['„Das ist er! Lauft!“', '„Hilfe!“', '„Bleib weg von mir!“']), c.pos, '#ffb3ad'); }
        else if (s === 1 && d < 7) { c.heldCd = o.zeit() + 16; if (w === 'scheu' || zf() < .45) beginne(c, 'meiden', { schreck: .2, tempo: 2.9, dauer: 1.8 }); else { beginne(c, 'buh'); if (zf() < .7) o.popup(wahl(['„Schäm dich!“', '„Buh!“', '„So einen brauchen wir nicht!“', '„Verschwinde!“']), c.pos, '#ffc6a8'); } }
      }
      /* Nach einer Schlagzeile reden die Leute darueber */
      const F = o.schlagzeile && o.schlagzeile(); if (F && s >= 1 && v < 7 && (redenCd -= .35) <= 0) { const m = o.leute.filter((c) => frei(c) && !c.redetNews && nah(c.pos, P.pos) < 8 && Math.abs(c.pos.y - P.pos.y) < 1.8); redenCd = m.length ? 11 + zf() * 8 : 1.5; if (m.length && zf() < .75) { const c = wahl(m); c.redetNews = true; o.popup(wahl(F.gut && s >= 2 ? ['„Du warst gerade auf dem großen Bildschirm!“', '„Ich hab dich in den Nachrichten gesehen!“', '„Das warst doch du vorhin, oder?“', '„Das ganze Viertel redet von dir.“', '„Meine Kinder spielen nur noch dich.“'] : ['„Dich haben sie in den Nachrichten gezeigt. Schäm dich!“', '„Ich habe genug von dir gehört.“']), c.pos, F.gut && s >= 2 ? '#c9f5d9' : '#ffc6a8'); } }
      /* Fans kommen von selbst, einer nach dem anderen */
      if (s >= 2 && P.onGround && v < 2 && (fanCd -= .35) <= 0) { fanCd = s === 2 ? 9 : 6; const l = o.leute.filter((c) => frei(c) && !c.fanWar && wesen(c) !== 'scheu' && nah(c.pos, P.pos) < 12 && nah(c.pos, P.pos) > 2 && Math.abs(c.pos.y - P.pos.y) < 1.5 && o.wegFrei(c.pos.x, c.pos.z, P.pos.x, P.pos.z, true)); if (l.length && zf() < (s === 4 ? .85 : s === 3 ? .7 : .55)) { const c = wahl(l); c.fanWar = true; beginne(c, 'fan', { wunsch: wahl(['selfie', 'selfie', 'autogramm', 'abklatschen', 'abklatschen']) }); o.popup(wahl(['„Hey! Hast du kurz Zeit?“', '„Das glaubt mir keiner!“', '„Du bist mein Held!“']), c.pos, '#c9f5d9'); } }
    }

    /* ================= Kleine Gefallen ================= */
    function neuerGefallen() {
      const l = o.leute.filter((c) => frei(c) && !c.gefallenWar && nah(c.pos, P.pos) < 34 && nah(c.pos, P.pos) > 8 && Math.abs(c.pos.y - P.pos.y) < 9); if (!l.length) return; const c = wahl(l), art = zf() < .5 ? 'ballon' : 'katze'; let p = null;
      if (art === 'katze') { p = o.sims(c.pos.x, c.pos.z); if (!p) return L.starte(c, 'ballon'); } L.starte(c, art, p);
    }
    L.starte = function (c, art, p) {
      if (L.gefallen) return false; c.gefallenWar = true; if (c.vorhaben) ende(c, 0); beginne(c, 'gefallen'); const F = L.gefallen = { c, art, t: 0, hat: false, m: ding(art), p: p ? V(p.x, p.y, p.z) : V(c.pos.x, c.pos.y + 2.4, c.pos.z), v: art === 'ballon' ? 1.05 : 0, start: c.pos.y };
      F.m.position.copy(F.p); o.szene.add(F.m); zeichen(c, '!', '#2f7fd8'); o.popup(art === 'ballon' ? '„Mein Ballon! Kannst du ihn holen?“' : '„Meine Katze kommt da oben nicht mehr runter!“', c.pos, '#cfe6ff'); return true;
    };
    function gefallenTakt(dt) {
      const F = L.gefallen; if (!F) { if ((gefallenCd -= dt) <= 0) { gefallenCd = 20; if (!o.beschaeftigt() && !P.dead && stufe() >= 1 && o.gefallenAn()) { neuerGefallen(); if (L.gefallen) gefallenCd = 70 + zf() * 50; } } return; }
      F.t += dt; const c = F.c, weg = nah(c.pos, P.pos); if (!F.hat) {
        if (F.art === 'ballon') { F.v = F.p.y - F.start > 30 ? .12 : 1.05; F.p.y += F.v * dt; F.p.x += Math.sin(o.zeit() * .5) * .35 * dt + .16 * dt; F.p.z += Math.cos(o.zeit() * .4) * .3 * dt; F.m.position.copy(F.p); F.m.rotation.z = Math.sin(o.zeit() * 1.3) * .08; }
        else { F.m.position.copy(F.p); F.m.rotation.y = Math.atan2(P.pos.x - F.p.x, P.pos.z - F.p.z); if (F.m.userData.schwanz) F.m.userData.schwanz.rotation.z = Math.sin(o.zeit() * 2.2) * .35; if ((F.miau = (F.miau || 3) - dt) <= 0) { F.miau = 5; if (P.pos.distanceTo(F.p) < 30) o.popup('Miau!', { x: F.p.x, y: F.p.y - 1.6, z: F.p.z }, '#fff3c9'); } }
        const d = Math.hypot(P.pos.x - F.p.x, P.pos.z - F.p.z), dy = F.p.y - P.pos.y; if (F.art === 'ballon' ? d < 1.7 && dy > -1.4 && dy < 3.2 : d < 1.6 && Math.abs(dy) < 2.2) { F.hat = true; o.klang('greifen'); o.popupScreen(F.art === 'ballon' ? 'Ballon gefangen. Bring ihn zurück.' : 'Du hast die Katze. Bring sie zurück.'); }
        if (F.t > 150 || weg > 190 || c.state !== 'walk') schluss(false);
      } else {
        const v = o.heldFigur(), h = v && v.knochen && v.knochen.lefthand; if (F.art === 'ballon') { if (h) { h.getWorldPosition(_w); F.p.lerp(_w.setY(_w.y + 1.25).addScaledVector(P.vel, -.035), Math.min(1, dt * 11)); F.m.position.copy(F.p); F.m.rotation.set(klemm(P.vel.z * -.03, -.5, .5), 0, klemm(P.vel.x * .03, -.5, .5)); } }
        else { const s = v && v.knochen && (v.knochen.spine2 || v.knochen.spine1); if (s) { s.getWorldPosition(_w); F.m.position.set(_w.x - Math.cos(P.facing) * -.17, _w.y + .16, _w.z + Math.sin(P.facing) * -.17); F.m.rotation.set(0, P.facing, 0); } }
        if (c.state === 'hurt' || weg > 320) schluss(false);
      }
    }
    function schluss(gut) { const F = L.gefallen; if (!F) return; o.szene.remove(F.m); L.gefallen = null; if (F.c.vorhaben && F.c.vorhaben.art === 'gefallen') ende(F.c, 60); if (gut) { L.zaehler.erfuellt++; } }
    /* Ziel fuer das Wegzeichen am Bildschirm */
    const _ziel = V(); L.ziel = function () { const F = L.gefallen; if (F && F.gefragt) return F.hat ? { p: _ziel.set(F.c.pos.x, F.c.pos.y + 1.9, F.c.pos.z), name: 'Zurückbringen' } : { p: _ziel.copy(F.p), name: F.art === 'ballon' ? 'Ballon' : 'Katze' }; if (L.tipp && L.tipp.t > 0) return { p: _ziel.set(L.tipp.x, P.pos.y + 1, L.tipp.z), name: 'Hinweis', farbe: '#ffd23c' }; return L.strasse ? L.strasse.ziel() : null; };
    /* Punkte fuer die Minikarte */
    L.punkte = function () { const a = []; const F = L.gefallen; if (F) { a.push([F.c.pos.x, F.c.pos.z, '#4aa3ff', 4]); if (!F.hat) a.push([F.p.x, F.p.z, '#ffffff', 3]); } if (L.tipp && L.tipp.t > 0) a.push([L.tipp.x, L.tipp.z, Math.floor(o.zeit() * 3) % 2 ? '#ffd23c' : '#ff7b3c', 5]); if (L.strasse) L.strasse.punkte(a); return a; };

    /* ================= Was der Held tun kann (Taste C) ================= */
    const steht = () => P.onGround && !P.dead && !P.attack && Math.hypot(P.vel.x, P.vel.z) < 3.2;
    function naechster(weit) { let b = null, bw = 1e9; const fx = Math.sin(P.facing), fz = Math.cos(P.facing); for (const c of o.leute) { if (c.ausser || c.state !== 'walk' || c.sturz || c.auf || c.geisel || c.metro || c.imWagen || c.mitfahrt || c.dachRettung || c.getragen || c.eventId || c.bahnsteig !== undefined || !c.visual.knochen || c.visual.procedural || c.musiker || c.vorhaben && ['laden', 'helfer', 'meiden', 'mit', 'bestohlen', 'hundwartet'].includes(c.vorhaben.art)) continue; const dx = c.pos.x - P.pos.x, dz = c.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d > weit || Math.abs(c.pos.y - P.pos.y) > 1.2) continue; const w = d - .9 * (dx * fx + dz * fz) / (d || 1) - (c.vorhaben && (c.vorhaben.art === 'fan' || c.vorhaben.art === 'gefallen') ? 2 : 0); if (w < bw) { bw = w; b = c; } } return b; }
    L.kandidat = function (nurWunsch) {
      if (L.szene || !steht()) return null; const F = L.gefallen;
      /* Wer ein Ausrufezeichen traegt, laesst sich immer ansprechen - auch
         mitten in einem Auftrag. Vorher stand man davor und nichts ging. */
      if (o.beschaeftigt() && !(F && !o.fest() && nah(F.c.pos, P.pos) < 3.4)) return null; if (L.strasse && !nurWunsch && !o.beschaeftigt()) { const k = L.strasse.kandidat(); if (k) return k; } const c = o.beschaeftigt() ? F.c : naechster(nurWunsch ? 3.0 : 2.3); if (!c) return null; const w = c.vorhaben;
      if (F && F.c === c) return !F.gefragt ? { text: 'Fragen, was los ist', tun: () => szene(c, 'fragen') } : F.hat ? { text: F.art === 'ballon' ? 'Ballon zurückgeben' : 'Katze zurückgeben', tun: () => szene(c, 'zurueck') } : { text: F.art === 'ballon' ? 'Wo ist der Ballon?' : 'Wo ist die Katze?', tun: () => szene(c, 'fragen') };
      if (w && w.art === 'fan') return { text: { selfie: 'Selfie machen', autogramm: 'Autogramm geben', abklatschen: 'Abklatschen' }[w.wunsch], tun: () => szene(c, w.wunsch) };
      if (nurWunsch) return null; const s = stufe();
      if (s < 2) return c.entschuldigt ? null : { text: 'Sich entschuldigen', tun: () => szene(c, 'entschuldigen') };
      if (c.erschrocken > o.zeit()) return { text: 'Beruhigen', tun: () => szene(c, 'beruhigen') };
      if ((c.grussBis || 0) > o.zeit()) return null;
      if (c.wunsch === undefined || c.wunschBis < o.zeit()) { /* Selfie und Autogramm gab es nur bei Fans mit hohem Ruf - wer "bekannt" war, bekam nie eins zu sehen. */
        const w = wesen(c), r = zf(), hin = zf() < .20 && o.tipp(c.pos); c.wunsch = hin ? 'hinweis' : w === 'scheu' ? (r < .7 ? 'gruss' : 'autogramm') : w === 'tourist' ? (r < .62 ? 'selfie' : r < .85 ? 'autogramm' : 'abklatschen') : r < .30 ? 'selfie' : r < .54 ? 'autogramm' : r < .80 ? 'abklatschen' : 'gruss'; c.wunschBis = o.zeit() + 30; }
      return { text: { hinweis: 'Nach Hinweisen fragen', abklatschen: 'Abklatschen', gruss: 'Grüßen', selfie: 'Selfie machen', autogramm: 'Autogramm geben' }[c.wunsch], tun: () => szene(c, c.wunsch) };
    };
    /* ---- Eine kurze gemeinsame Szene ---- */
    const DAUER = { fragen: 1.7, selfie: 3.6, autogramm: 3.7, abklatschen: 1.45, gruss: 1.6, hinweis: 2.0, beruhigen: 1.9, entschuldigen: 1.9, zurueck: 1.9, helfen: 1.5 };
    function szene(c, art) {
      if (o.sag) o.sag(art, { bei: art === 'abklatschen' ? .1 : .35 });
      if (c.vorhaben) ende(c, 0); beginne(c, 'mit'); const S = L.szene = { c, art, t: 0, d: DAUER[art], pose: null }, dx = c.pos.x - P.pos.x, dz = c.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1; S.nx = dx / d; S.nz = dz / d; P.vel.set(0, 0, 0); S.blickP = Math.atan2(dx, dz); S.blickC = Math.atan2(-dx, -dz); S.von = P.pos.clone();
      if (c.ding && c.ding.art === 'block') nimmHand(c); S.t1 = .62; if (art === 'abklatschen' && zf() < .4) { S.faust = true; S.t2 = 1.22; S.d = 1.95; }
      const soll = art === 'abklatschen' ? (HD ? HD.abstand(c) : .84) : art === 'selfie' ? .56 : art === 'autogramm' ? .92 : 1.15; S.zu = V(c.pos.x - S.nx * soll, P.pos.y, c.pos.z - S.nz * soll); if (!o.wegFrei(P.pos.x, P.pos.z, S.zu.x, S.zu.z, true)) S.zu.copy(P.pos);
      /* Beim Selfie drehen sich beide zur Handykamera. */
      if (art === 'selfie') { const a = Math.atan2(S.nz, -S.nx); let best = a, bw = -1; for (const q of [a, a + Math.PI]) { const w = o.sicht(c.pos.x, c.pos.y + 1.5, c.pos.z, c.pos.x + Math.sin(q) * 2.6, c.pos.y + 1.6, c.pos.z + Math.cos(q) * 2.6); if (w > bw) { bw = w; best = q; } } S.blickP = S.blickC = best; }
      if (HD) HD.ende(L.letzte); L.letzte = S; if (L.zaehler[art] !== undefined) L.zaehler[art]++; o.klang('an');
    }
    L.szeneMit = szene;
    L.heldHilft = function (c) { if (L.szene || !P.onGround) return; const dx = c.pos.x - P.pos.x, dz = c.pos.z - P.pos.z; L.szene = { c: null, art: 'helfen', t: 0, d: DAUER.helfen, blickP: Math.atan2(dx, dz), von: P.pos.clone(), zu: P.pos.clone() }; };
    const lohn = (c, ruf, punkte, text) => { o.setzeRuf(ruf, 'Ruf +' + ruf, c.pos); if (punkte) o.punkte(punkte, text, c.pos); };
    function pointe(S) {                                       // der Moment in der Mitte
      const c = S.c; if (!c) return; c.grussBis = o.zeit() + 95;
      if (S.art === 'abklatschen') { o.klang('klatsch'); o.funken(S.treff ? S.treff.clone() : V((P.pos.x + c.pos.x) / 2, P.pos.y + 1.5, (P.pos.z + c.pos.z) / 2)); lohn(c, 1, 15); o.popup(wahl(['„Jaaa!“', '„Beste Stadt der Welt!“', '„Danke für alles!“']), c.pos, '#c9f5d9'); }
      else if (S.art === 'gruss') { lohn(c, 1, 10); o.popup(wahl(['„Schön, dich zu sehen!“', '„Pass auf dich auf!“', '„Hallo, Held!“']), c.pos, '#e8f3ff'); }
      else if (S.art === 'selfie') { o.klang('foto'); blitzBild(); lohn(c, 2, 25, 'Selfie'); }
      else if (S.art === 'autogramm') { lohn(c, 2, 25, 'Autogramm'); o.popup('„Das hänge ich mir an die Wand!“', c.pos, '#c9f5d9'); }
      else if (S.art === 'beruhigen') { c.erschrocken = 0; lohn(c, 2, 20, 'Beruhigt'); o.popup(wahl(['„Danke. Jetzt geht es wieder.“', '„Puh. Gut, dass du da bist.“']), c.pos, '#c9f5d9'); L.zaehler.beruhigt++; }
      else if (S.art === 'entschuldigen') { c.entschuldigt = true; L.zaehler.entschuldigt++; const ja = zf() < .7; S.pose = ja ? 'daumen' : 'abwinken'; if (ja) { o.setzeRuf(1.5, 'Ruf +1,5', c.pos); o.tilge(.34); } o.popup(ja ? wahl(['„Na gut. Mach es besser.“', '„Jeder verdient eine zweite Chance.“']) : wahl(['„Spar dir das.“', '„Taten zählen, keine Worte.“']), c.pos, ja ? '#c9f5d9' : '#ffc6a8'); }
      else if (S.art === 'zurueck') { const F = L.gefallen; if (F) { const katze = F.art === 'katze'; schluss(true); lohn(c, 6, katze ? 180 : 140, katze ? 'Katze gerettet' : 'Ballon zurückgebracht'); if (!katze) gibHand(c, 'zettel', 'R'), nimmHand(c); o.popup(katze ? '„Du bist ein Schatz! Komm, Mimi.“' : '„Danke! Danke! Danke!“', c.pos, '#c9f5d9'); } }
      else if (S.art === 'fragen') { const F = L.gefallen; if (F) { F.gefragt = true; F.t = Math.min(F.t, 20); c.grussBis = 0; S.blickC = Math.atan2(F.p.x - c.pos.x, F.p.z - c.pos.z); o.popup(F.art === 'ballon' ? '„Da oben fliegt er! Bitte hol ihn!“' : '„Mimi sitzt da oben auf dem Dach!“', c.pos, '#cfe6ff'); o.popupScreen(F.art === 'ballon' ? 'Fang den Ballon und bring ihn zurück' : 'Hol die Katze vom Dach und bring sie zurück'); } }
      else if (S.art === 'hinweis') { const t = o.tipp(c.pos); if (t) { L.tipp = { x: t.x, z: t.z, t: 28 }; S.blickC = Math.atan2(t.x - c.pos.x, t.z - c.pos.z); S.pose = 'zeigen'; o.popup(t.text, c.pos, '#ffe9a8'); o.popupScreen('Hinweis auf der Karte markiert'); } else o.popup('„Hier ist alles ruhig. Zum Glück.“', c.pos, '#e8f3ff'); }
    }
    let blitz = null; function blitzBild() { if (typeof document === 'undefined') return; if (!blitz) { blitz = document.createElement('div'); blitz.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:40;transition:opacity .35s'; document.body.appendChild(blitz); } blitz.style.transition = 'none'; blitz.style.opacity = .85; setTimeout(() => { blitz.style.transition = 'opacity .4s'; blitz.style.opacity = 0; }, 60); }
    /* Der Held bleibt waehrend der Szene stehen. */
    L.heldFuehrt = function (dt) {
      const S = L.szene; if (!S) return false; S.t += dt; const u = gl(0, .3, S.t), t = S.t; if (P.dead || (P.hurtCd || 0) > .2 && S.t > .3 || S.c && S.c.state !== 'walk') { if (HD) HD.ende(S); L.szene = null; return false; }
      P.pos.x = S.von.x + (S.zu.x - S.von.x) * u; P.pos.z = S.von.z + (S.zu.z - S.von.z) * u; P.vel.set(0, 0, 0); P.anim = 'idle'; P.facing += Math.atan2(Math.sin(S.blickP - P.facing), Math.cos(S.blickP - P.facing)) * (1 - Math.exp(-dt * 13)); P.ziel = null; if (HD && S.c) HD.rechne(S);
      const a = S.art; if (S.c && !S.fertig) S.pose = a === 'abklatschen' ? 'hoch' : a === 'gruss' ? 'winken' : a === 'selfie' ? 'selfie' : a === 'autogramm' ? 'block' : a === 'hinweis' ? 'geben' : a === 'fragen' ? 'zeigen' : a === 'zurueck' ? 'geben' : a === 'beruhigen' ? 'warm' : 'schau';
      const punkt = { fragen: .7, abklatschen: S.t1, gruss: .55, selfie: 1.72, autogramm: 2.95, hinweis: .8, beruhigen: 1.1, entschuldigen: .9, zurueck: .75, helfen: 9 }[a]; if (!S.fertig && t > punkt) { S.fertig = true; if (a === 'abklatschen') S.pose = 'hoch'; pointe(S); }
      if (S.faust && !S.zwei && t > S.t2) { S.zwei = true; o.klang('klatsch'); o.funken(S.treff.clone()); }
      if (S.c && t > S.d - .30 && a !== 'hinweis') S.pose = null; if (S.fertig && t > 3 && t < S.d - .35 && o.eingabe && o.eingabe()) S.d = t + .33;
      if (t >= S.d) { if (HD) HD.ende(S); L.szene = null; return false; }
      return true;
    };
    const HELD = { fragen: 'schau', abklatschen: 'hoch', gruss: 'winken', selfie: 'schau', autogramm: 'schau', hinweis: 'schau', beruhigen: 'geben', entschuldigen: 'bitte', zurueck: 'geben', helfen: 'knien', streicheln: 'knien', muenze: 'geben' };
    L.heldPose = function (v) {
      const S = L.szene; if (!S || !v || v.procedural) return; const g = gl(0, S.art === 'abklatschen' ? .26 : .38, S.t) * (1 - gl(S.d - .32, S.d, S.t)); let Q = HALT[HELD[S.art]]; Q = Object.assign({}, Q);
      if (S.art === 'gruss') { const z = Math.sin(S.t * 13); Q.hr = [Q.hr[0], Q.hr[1] + z * .10, Q.hr[2]]; Q.hand = { r: ['flach', [.05, -.10 + z * .30, 1], [1, 0, 0]], l: ['locker'] }; } if (S.art === 'autogramm') { const n = gl(.6, 1.1, S.t) * (1 - gl(2.5, 2.9, S.t)); Q.kopf = [.08 + .30 * n, 0]; Q.s = [.04 + .10 * n, 0, 0]; } if (S.art === 'selfie') { Q.kopf = [-.05, .24 * (S.aussen || 1)]; Q.s = [.02, 0, .05 * -(S.aussen || 1)]; }
      if (S.art === 'entschuldigen') { Q.kopf = [.34 * (1 - gl(1, 1.5, S.t)), 0]; Q.s = [.16, 0, 0]; } if (S.art === 'beruhigen') { Q.hr = [.62, -.10, 1.34]; Q.hl = [.12, .25, .90]; }
      if (S.art === 'streicheln') { const z = Math.sin(S.t * 7); Q.hr = [.60 + z * .07, -.06, .56 + z * .03]; Q.hl = [.34, .22, .44]; }
      if (S.art === 'abklatschen') { const z = gl(.30, S.t1, S.t) * (1 - gl(S.t1 + .2, S.t1 + .5, S.t)); Q.s = [.05 + .05 * z, .22 * z - .12 * (1 - z), 0]; }
      lege(v, Q, P.pos, P.facing, g, 1, HD && S.H ? (q) => HD.arme(S, 'P', q) : null);
    };
    /* Selfie aus Sicht des Handys */
    const M = new T.Matrix4(), q1 = new T.Quaternion(), kp = V(), kz = V(); let kg = 0, kf = 50, kn = 1;
    L.kamera = function (cam, dt) {
      const S = L.szene; if (HD) { HD.dinge(S); const K = HD.kamera(S); kg = klemm(kg + (K ? dt / .32 : -dt / .40), 0, 1); if (K) { kp.copy(K.pos); kz.copy(K.ziel); kf = K.fov; kn = K.g; } if (kg <= 0) return; const g = kg * kg * (3 - 2 * kg) * kn; cam.position.lerp(kp, g); M.lookAt(kp, kz, V(0, 1, 0)); q1.setFromRotationMatrix(M); cam.quaternion.slerp(q1, g); cam.fov += (kf - cam.fov) * g; cam.updateProjectionMatrix(); return; }
      const an = !!(S && S.art === 'selfie' && S.t > .35 && S.t < S.d - .25); kg = klemm(kg + (an ? dt / .35 : -dt / .35), 0, 1); if (kg <= 0) return;
      if (S && S.art === 'selfie') { const a = S.blickP, mx = (P.pos.x + S.c.pos.x) / 2, mz = (P.pos.z + S.c.pos.z) / 2, y = P.pos.y; kp.set(mx + Math.sin(a) * 1.75, y + 1.74, mz + Math.cos(a) * 1.75); kz.set(mx, y + 1.36, mz); }
      const g = kg * kg * (3 - 2 * kg); cam.position.lerp(kp, g); M.lookAt(kp, kz, V(0, 1, 0)); q1.setFromRotationMatrix(M); cam.quaternion.slerp(q1, g); cam.fov += (58 - cam.fov) * g; cam.updateProjectionMatrix();
    };

    /* ================= Je Bild ================= */
    L.takt = function (dt) {
      if (HD) HD.fege(dt); if (L.tipp && (L.tipp.t -= dt) <= 0) L.tipp = null; reagiere(dt); gefallenTakt(dt); if (L.strasse) L.strasse.takt(dt); if (L.taxi) L.taxi.takt(dt); if (L.rad) L.rad.takt(dt); if (L.bus) L.bus.takt(dt);
      if ((wahlCd -= dt) > 0) return; wahlCd = .4; let n = 0; const l = [];
      for (const c of o.leute) { if (c.vorhaben) { if (!c.vorhaben.mit) n++; continue; } if (!frei(c)) continue; wesen(c); if (c.state === 'flee') continue; c.willCd -= .4; if (c.willCd > 0) continue; const d = nah(c.pos, P.pos); if (d < 60 && d > 4) l.push(c); else c.willCd = 4 + zf() * 8; }
      if (n < 14 && l.length) nimmVor(wahl(l)); if (belegt.size > 60) for (const [k, t] of belegt) if (t < o.zeit()) belegt.delete(k);
    };
    L.o = o; L.lege = lege; L.frei = frei; L.HALT = HALT; L.beginne = beginne; L.ende = ende; L.kaffee = (c) => { if (c.ding) return; gibHand(c, 'becher', 'R'); c.isst = 40 + zf() * 30; }; L.weiter = (c) => { ende(c, 20 + zf() * 30); if (o.neuerWeg) o.neuerWeg(c); }; L.ding = ding;
    if (window.CITY_STRASSE) L.strasse = window.CITY_STRASSE(T, o, { HALT, STAND, beginne, ende, frei, wesen, gehZu, dreh, nimmHand, szene: () => L.szene, starteSzene: (S) => { L.szene = S; } });
    return L;
  };
})();
