/* ======================= Gewissen der Stadt =======================
   1. Wer angefahren wird, faellt mit Koerperphysik (sturz.js), bleibt
      liegen und steht erst nach Hilfe wieder auf.
   2. Jeder Angefahrene kostet Ruf und hinterlaesst Schuld.
      Solange Schuld offen ist, erholt sich der Ruf nicht von selbst:
      man muss helfen. Die fuenf Rufstufen aendern, wie Leute reagieren,
      wie schnell der Held heilt und wie viel Erfahrung er sammelt.

   window.CITY_GEWISSEN(THREE, o) -> { anfahren, liegt, steht, geholfen, takt, stufe, schuld, ... } */
(function () {
  'use strict';
  const STUFEN = [
    { ab: 0, name: 'Gefürchtet', farbe: '#ff4b4b', heil: .35, ep: .5, text: 'Die Leute rennen vor dir weg. Du heilst langsam und sammelst halb so viel Erfahrung.' },
    { ab: 20, name: 'Umstritten', farbe: '#ff9a5c', heil: .65, ep: .75, text: 'Viele weichen dir aus. Heilung und Erfahrung sind gebremst.' },
    { ab: 40, name: 'Bekannt', farbe: '#ffd23c', heil: 1, ep: 1, text: 'Man kennt dich.' },
    { ab: 65, name: 'Beliebt', farbe: '#b4ea74', heil: 1.2, ep: 1.1, text: 'Die Leute winken dir zu und geben Hinweise.' },
    { ab: 85, name: 'Held der Stadt', farbe: '#6ff0a8', heil: 1.5, ep: 1.25, text: 'Die Stadt feiert dich. Du heilst schneller und sammelst mehr Erfahrung.' }];
  window.CITY_GEWISSEN = function (T, o) {
    const G = { zaehler: { angefahren: 0, geholfen: 0, aufgestanden: 0 }, STUFEN }, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x;
    const gl = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, misch = (a, b, u) => a.map((v, i) => v + ((b[i] === undefined ? v : b[i]) - v) * u);
    const mischP = (A, B, u) => { const P = { b: A.b + (B.b - A.b) * u }; for (const k of ['h', 's', 'k', 'kopf', 'hl', 'hr', 'fl', 'fr']) P[k] = misch(A[k], B[k], u); return P; };
    const P_ = o.prog;

    /* ================= Schuld und Ruf ================= */
    Object.defineProperty(G, 'schuld', { get: () => P_().schuld || 0, set: (v) => { P_().schuld = klemm(v, 0, 9); } });
    /* Wer selbst niemandem etwas getan hat, wird hoechstens "Bekannt" - auch
       wenn Banden in der Stadt den Ruf druecken. Gemieden wird nur, wer es verdient. */
    G.stufe = function () { const r = o.ruf(); let i = 0; for (let k = 0; k < STUFEN.length; k++) if (r >= STUFEN[k].ab) i = k; return G.schuld < .3 ? Math.max(2, i) : i; };
    G.name = () => STUFEN[G.stufe()].name; G.farbe = () => STUFEN[G.stufe()].farbe;
    /* So weit erholt sich der Ruf ohne Zutun. Offene Schuld drueckt die Grenze. */
    G.grenze = () => Math.max(0, 65 - 13 * G.schuld);
    G.heil = () => STUFEN[G.stufe()].heil; G.ep = () => STUFEN[G.stufe()].ep;
    /* Gute Taten tragen Schuld ab. */
    G.gut = function (menge) { if (G.schuld > 0 && menge >= 2) { const vor = Math.ceil(G.schuld); G.schuld = G.schuld - menge * .11; if (G.schuld < .05) G.schuld = 0; if (Math.ceil(G.schuld) < vor && !G.schuld) o.popupScreen('Die Stadt verzeiht dir'); } };

    /* ---- Der Tadel: rotes Band oben ---- */
    let band = null, bandT = 0, serie = 0, serieT = 0, letzteStufe = -1, stufenT = 0;
    const ZEILEN = ['„Der fährt ja wie ein Verrückter!“', '„Und so einer will uns beschützen?“', '„Ruft einen Krankenwagen!“', '„Das habe ich gefilmt!“', '„Pass doch auf!“'];
    function zeig(kopf, text, farbe, dauer) {
      if (typeof document === 'undefined') return;
      if (!band) {
        const s = document.createElement('style'); s.textContent = `#tadel{position:fixed;left:50%;top:14%;transform:translate(-50%,-10px);min-width:330px;padding:12px 26px 13px;border-radius:10px;background:rgba(16,6,8,.86);border-left:5px solid var(--tf);border-right:5px solid var(--tf);color:#f6eef0;text-align:center;opacity:0;transition:opacity .22s,transform .22s;pointer-events:none;z-index:32;zoom:var(--hudm,1)}
          #tadel.an{opacity:1;transform:translate(-50%,0)}#tadel b{display:block;font:800 21px/1.15 system-ui,sans-serif;letter-spacing:.05em;color:var(--tf)}#tadel span{display:block;margin-top:5px;font:500 14px/1.35 system-ui,sans-serif;white-space:pre-line}`;
        document.head.appendChild(s); band = document.createElement('div'); band.id = 'tadel'; band.innerHTML = '<b></b><span></span>'; (document.getElementById('hud') || document.body).appendChild(band);
      }
      band.style.setProperty('--tf', farbe); band.children[0].textContent = kopf; band.children[1].textContent = text; band.classList.add('an'); bandT = dauer || 3.2;
    }
    G.zeig = zeig;

    /* ================= Umreissen ================= */
    /* w: { vx, vz, tempo, seite } - seite: -1 oder 1, wohin der Koerper kippt */
    G.anfahren = function (c, w) {
      if (!c || c.state === 'hurt' || c.geisel || c.imWagen || c.mitfahrt || c.dachRettung || c.getragen || c.auf) return false;
      o.loesen(c); const l = Math.hypot(w.vx, w.vz) || 1, x = w.vx / l, z = w.vz / l, t = w.tempo;
      c.hp = 0; c.state = 'hurt'; c.hurtT = 75; c.hilfeBar = true; c.vomHeld = w.quelle!=='abriss'; c.vel.set(0, 0, 0); c.autoWeg = 0; c.gleitX = c.gleitZ = 0;
      const S = o.sturz();
      if (S && c.visual && c.visual.knochen && !c.visual.procedural) {
        const vorher = new Map(); for (const n in c.visual.knochen) { const b = c.visual.knochen[n]; if (b && b.quaternion) vorher.set(b, b.quaternion.clone()); } const hp = c.visual.knochen.hips.position.clone();
        const seit = w.seite || 1; /* Beine zuerst: der Koerper rollt ueber die Haube und fliegt schraeg nach vorn weg. */
        c.sturz = S.start(c.visual.knochen, c.visual.root, { blick: c.facing, vx: w.vx * .62 + z * seit * (1 + t * .07), vy: 1.4 + Math.min(4.6, t * .22), vz: w.vz * .62 - x * seit * (1 + t * .07), x, z, art: 'beine', stoss: 1.2 + Math.min(4, t * .22), hoch: 1.1, dreh: seit * (1.4 + t * .06), hochMax: 7.5 }); if (c.sturz) { c.sturz.vorher = vorher; c.sturz.hp = hp; }
      }
      o.rettung?.(c);
      if(w.quelle==='abriss'){
        o.zeugen?.(c.pos,'unfall',c);
        o.popup('Hilfe!',c.pos,'#ffd7bc');
        return true;
      }
      if(w.quelle==='kraft')G.zaehler.kraft=(G.zaehler.kraft||0)+1;
      else G.zaehler.angefahren++; const st = P_().statistik; if (st && !w.quelle) st.angefahren = (st.angefahren || 0) + 1;
      /* Die Strafe: je schneller, desto teurer. Mehrere kurz hintereinander zaehlen einzeln. */
      const schwer = t > 13, ab = schwer ? 11 : 8; serie = serieT > 0 ? serie + 1 : 1; serieT = 2.6; G.schuld = G.schuld + 1; const vor = G.stufe();
      o.setzeRuf(-ab); o.SFX.schrei && o.SFX.schrei(c.pos); o.klang(c.pos);
      zeig(w.quelle ? 'PASSANT DURCH FÄHIGKEIT VERLETZT' : serie > 1 ? serie + ' PASSANTEN ANGEFAHREN' : 'PASSANT ANGEFAHREN', 'Ruf −' + ab + '\nMit C Erste Hilfe leisten.', '#ff5a55', 4.2);
      if (G.stufe() < vor) stufenT = 4.4; o.popup(ZEILEN[(G.zaehler.angefahren * 7) % ZEILEN.length], { x: c.pos.x + 2.4, y: c.pos.y, z: c.pos.z + 1.6 }, '#ffb3ad');
      if (o.zeugen) o.zeugen(c.pos, 'unfall', c);
      return true;
    };

    /* ---- Liegt am Boden ---- */
    G.liegt = function (c, dt) {
      const S = c.sturz; if (!S) return false; const st = o.sturz(), auf = st.schritt(S, dt), h = S.p[0];
      if (auf) { const y = o.boden(h.x, h.z, h.y + .4); c.pos.set(h.x, y === null || y === undefined ? h.y : y, h.z); if (auf === 'auf') { o.staub(h, .7); if (o.SFX.koerper) o.SFX.koerper(.55); } }
      return true;
    };

    /* ---- Wieder hoch: aus der Lage heraus, in der er liegt ----
       Auf dem Ruecken: aufsetzen, Fuss unterziehen, hoch. Auf dem Bauch:
       erst auf alle viere. Die ersten Zehntel blenden aus der Sturzhaltung. */
    const STAND = { b: 0, h: [0, 0, .93, .03, 0, 0], s: [.04, 0, 0], k: [0, 0], kopf: [.05, 0], hl: [.06, .27, .84], hr: [.06, -.27, .84], fl: [.03, .11, .10, 0], fr: [-.03, -.11, .10, 0] };
    const KNIE = { b: 0, h: [-.04, 0, .52, .30, 0, 0], s: [.22, 0, 0], k: [0, 0], kopf: [.20, 0], hl: [.32, .16, .56], hr: [.22, -.34, .16], fl: [.30, .13, .10, 0], fr: [-.42, -.11, .13, 1.15] };
    const SITZ = { b: 0, h: [-.10, 0, .17, -.30, 0, 0], s: [.42, 0, 0], k: [0, 0], kopf: [.25, 0], hl: [-.36, .32, .07], hr: [-.34, -.32, .07], fl: [.52, .13, .10, -.1], fr: [.44, -.15, .10, -.1] };
    const VIER = { b: 0, h: [-.32, 0, .47, 1.22, 0, 0], s: [.10, 0, 0], k: [0, 0], kopf: [-.45, 0], hl: [.24, .21, .06], hr: [.24, -.21, .06], fl: [-.74, .13, .13, 1.35], fr: [-.74, -.13, .13, 1.35] };
    const BENOMMEN = Object.assign({}, STAND, { h: [-.03, 0, .90, .16, 0, .05], s: [.14, 0, .05], kopf: [.32, .10], hr: [.16, -.07, 1.47] });
    const Q = new T.Quaternion(), tmp = V();
    G.steht = function (c, dt) {
      const v = c.visual;
      if (c.sturz) {
        const S = c.sturz, p = S.p, k = v.knochen; c.sturz = null; if (!k || !v.marionette) return false;
        const hoch = V().subVectors(p[1], p[0]), quer = V().subVectors(p[13], p[10]), vorn = V().crossVectors(quer, hoch).normalize().multiplyScalar(S.vz || 1), rueck = vorn.y > -.1;
        const d = rueck ? V().subVectors(tmp.addVectors(p[12], p[15]).multiplyScalar(.5), p[1]) : V().subVectors(p[1], p[0]); if (d.x * d.x + d.z * d.z < .02) d.set(Math.sin(c.facing), 0, Math.cos(c.facing));
        const q = new Map(); for (const n in k) if (k[n] && k[n].quaternion) q.set(k[n], k[n].getWorldQuaternion(new T.Quaternion()));
        c.auf = { t: 0, rueck, q, vorher: S.vorher, hp: S.hp, h: k.hips.getWorldPosition(V()), blick: Math.atan2(d.x, d.z) }; c.facing = c.auf.blick; G.zaehler.aufgestanden++;
      }
      const A = c.auf; if (!A) return false; A.t += dt; const t = A.t, start = A.rueck ? SITZ : VIER;
      let P = mischP(start, KNIE, gl(.62, 1.15, t)); if (t > 1.15) P = mischP(KNIE, BENOMMEN, gl(1.2, 1.85, t)); if (t > 2.5) P = mischP(BENOMMEN, STAND, gl(2.5, 3.05, t));
      c.pos.y = o.boden(c.pos.x, c.pos.z, c.pos.y + .5) || c.pos.y; for (const [b, r] of A.vorher) b.quaternion.copy(r); v.knochen.hips.position.copy(A.hp); v.play('idle', { t: o.zeit() + (c.phase || 0), speed: 0, speed01: 0 }, dt); { const nat = v.knochen.hips.getWorldPosition(tmp).y - c.pos.y; P.natur = true; P.h[2] *= klemm(nat / .93, .8, 1.25); } v.marionette(P, c.pos, A.blick, 1); const e = 1 - gl(.05, .60, t);
      if (e > 0) {                                    // Weltdrehungen, damit die neue Blickrichtung der Wurzel nicht stoert
        const kn = v.knochen, hi = kn.hips; hi.parent.updateWorldMatrix(true, false); tmp.copy(A.h); hi.parent.worldToLocal(tmp); hi.position.lerp(tmp, e);
        const folge = [...A.q.keys()].sort((a, b) => tiefe(a) - tiefe(b));
        for (const b of folge) { b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(Q); Q.invert().multiply(A.q.get(b)); b.quaternion.slerp(Q, e); b.updateMatrixWorld(false); }
        v.root.updateMatrixWorld(true);
      }
      if (t > 3.05) { c.auf = null; c.state = 'walk'; c.hp = 20; return false; }
      return true;
    };
    function tiefe(b) { let n = 0; while (b.parent) { n++; b = b.parent; } return n; }

    /* Hilfe fuer jemanden, den man selbst angefahren hat, nimmt Schuld weg. */
    G.geholfen = function (c) { G.zaehler.geholfen++; if (!c.vomHeld) return; c.vomHeld = false; G.schuld = G.schuld < .55 ? 0 : G.schuld - .5; zeig('WIEDER GUTGEMACHT', G.schuld >= .5 ? 'Noch ' + Math.ceil(G.schuld) + ' offen. Hilf Leuten, dann steigt dein Ruf wieder.' : 'Die Stadt verzeiht dir.', '#7be39c', 2.8); };

    G.takt = function (dt) {
      serieT -= dt; if (bandT > 0 && (bandT -= dt) <= 0 && band) band.classList.remove('an');
      /* Neue Rufstufe ansagen, aber nie waehrend eine Strafe steht. */
      const s = G.stufe(); if (letzteStufe < 0) letzteStufe = s; if (s !== letzteStufe) { stufenT = stufenT > 0 ? stufenT : bandT > 0 ? bandT + .2 : .4; G.neu = s > letzteStufe ? 1 : -1; letzteStufe = s; }
      if (stufenT > 0 && (stufenT -= dt) <= 0) zeig('RUF: ' + STUFEN[s].name.toUpperCase(), STUFEN[s].text, STUFEN[s].farbe, 3.6);
    };
    return G;
  };
})();
