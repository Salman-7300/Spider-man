/* ======================= Koennen =======================
   Jeder Held sammelt eigene Erfahrung: alles, was Punkte bringt, zaehlt
   fuer den, der gerade gespielt wird. Jedes Level gibt einen Punkt fuer
   seinen Baum (Taste K, auch in der Base). Beim Haupthelden zaehlen die
   Punkte aus dem Stadtrang mit.

   Module liegen auf den Tasten 4, 5 und 6. Was ein Modul tut, steht bei
   seinem Helden (kobalt.js, orkan.js) oder unten beim Haupthelden.
   Hier wohnen auch die Markierungen: wer markiert ist, bleibt durch
   Waende sichtbar und wird gezaehlt.

   window.CITY_KOENNEN(THREE, o) -> { ep, hat, level, frei, kaufe, taste, zeige, markiere, marken, takt, ... } */
(function () {
  'use strict';
  const BAUM = {
    kobalt: { start: 3, zweige: ['Aufklärung', 'Waffen', 'Rüstung'], teile: [
      { id: 'drohne', z: 0, name: 'Späherdrohne', taste: 4, text: 'Drohne mit Kamera. Selbst fliegen, Gegner im Bild werden markiert und gezählt, auch hinter Wänden. Raketen nehmen Markierte zuerst.' },
      { id: 'analyse', z: 0, name: 'Schwachstellen', braucht: 'drohne', text: 'Markierte Gegner nehmen 20 % mehr Schaden. Markierungen halten bis zum K.O.' },
      { id: 'geschuetz', z: 0, name: 'Begleitgeschütz', kosten: 2, braucht: 'drohne', text: 'Nach dem Spähflug bleibt die Drohne 30 Sekunden bei dir und schießt auf Gegner.' },
      { id: 'emp', z: 0, name: 'Störimpuls', taste: 5, text: 'Welle um dich herum: Gegner sind drei Sekunden außer Gefecht, Deckung bricht, Fluchtwagen bleiben stehen.' },
      { id: 'linse', z: 1, stufen: 2, name: 'Schärfere Linse', text: 'Energiestrahl: je Stufe 20 % mehr Schaden und 15 % weniger Hitze.' },
      { id: 'werfer', z: 1, name: 'Sechserwerfer', kosten: 2, braucht: 'linse', text: 'Zwei Werfer auf den Schultern: sechs statt vier Raketen, eine Sekunde schneller geladen.' },
      { id: 'faust', z: 1, name: 'Rückstoßfäuste', text: 'Schläge, Tritte und Impulse treffen 25 % härter.' },
      { id: 'kernstrahl', z: 1, name: 'Kernstrahl', kosten: 2, taste: 6, braucht: 'faust', text: 'Der Brustkern entlädt sich in einem breiten Strahl, der durch alle Gegner in der Linie geht.' },
      { id: 'panzer', z: 2, stufen: 2, name: 'Verbundplatten', text: 'Je Stufe 12 % weniger Schaden.' },
      { id: 'notfall', z: 2, name: 'Notreparatur', kosten: 2, braucht: 'panzer', text: 'Fällt die Energie unter 20 %, repariert sich die Rüstung einmal in 90 Sekunden selbst.' },
      { id: 'schild', z: 2, stufen: 2, name: 'Schildspeicher', text: 'Der Schild hält je Stufe zwei Sekunden länger und lädt zwei Sekunden schneller.' },
      { id: 'brenner', z: 2, name: 'Nachbrenner', braucht: 'schild', text: 'Flug und Turbo sind 15 % schneller.' }] },
    orkan: { start: 3, zweige: ['Sturm', 'Speer', 'Wind'], teile: [
      { id: 'auge', z: 0, name: 'Sturmauge', taste: 4, text: 'Der Himmel zeigt dir alle Gegner im Umkreis von 60 Metern, auch hinter Wänden.' },
      { id: 'kette', z: 0, name: 'Lange Kette', text: 'Der Kettenblitz springt zwei Gegner weiter.' },
      { id: 'sturm', z: 0, stufen: 2, name: 'Schweres Gewitter', braucht: 'kette', text: 'Je Stufe drei Sekunden länger und 15 % stärkere Blitze.' },
      { id: 'speer', z: 1, stufen: 2, name: 'Geschmiedete Spitze', text: 'Der Speer trifft je Stufe 20 % härter.' },
      { id: 'erdung', z: 1, name: 'Erdung', braucht: 'speer', text: 'Der steckende Speer entlädt sich schneller und weiter.' },
      { id: 'donner', z: 1, name: 'Schwerer Donner', text: 'Donnerschlag und Einschlag: 30 % mehr Schaden und Weite.' },
      { id: 'boeen', z: 2, name: 'Fünf Böen', text: 'Fünf statt drei Windstöße in der Luft.' },
      { id: 'ritt', z: 2, name: 'Rückenwind', braucht: 'boeen', text: 'Der Wind trägt dich 15 % schneller.' },
      { id: 'haut', z: 2, name: 'Donnerhaut', kosten: 2, taste: 5, text: 'Acht Sekunden lang halber Schaden, und wer dich schlägt, bekommt einen Blitz.' },
      { id: 'regen', z: 2, name: 'Kind des Regens', text: 'Bei Regen und im eigenen Gewitter heilst du ständig.' }] },
    sehne: { start: 3, zweige: ['Bogen', 'Köcher', 'Schatten'], teile: [
      { id: 'zug', z: 0, stufen: 2, name: 'Schwerer Zug', text: 'Alle Pfeile treffen je Stufe 18 % härter.' },
      { id: 'ruhe', z: 0, name: 'Ruhige Hand', text: 'Der Bogen ist in zwei Dritteln der Zeit voll gespannt.' },
      { id: 'doppel', z: 0, name: 'Zwei auf der Sehne', kosten: 2, braucht: 'zug', text: 'Ein voll gespannter Schuss schickt zwei Pfeile los, den zweiten auf das nächste Ziel.' },
      { id: 'meister', z: 0, name: 'Meisterin', braucht: 'ruhe', text: 'Der Meisterschuss trifft 40 % härter.' },
      { id: 'horch', z: 1, name: 'Horchpfeil', taste: 4, text: 'Steckt irgendwo und lauscht: alle Gegner im Umkreis von 58 Metern werden markiert, auch hinter Wänden.' },
      { id: 'schock', z: 1, name: 'Schockpfeil', taste: 5, text: 'Setzt alle im Umkreis von fünf Metern drei Sekunden außer Gefecht.' },
      { id: 'ladung', z: 1, name: 'Größere Ladung', text: 'Zwei Sprengköpfe mehr, und jeder wirkt 30 % weiter.' },
      { id: 'hagel', z: 1, stufen: 2, name: 'Dichter Hagel', braucht: 'ladung', text: 'Je Stufe sechs Pfeile mehr und zwei Sekunden schneller bereit.' },
      { id: 'schatten', z: 2, name: 'Aus dem Schatten', text: 'Ahnungslose Gegner trifft sie gut dreimal so hart.' },
      { id: 'nebel', z: 2, stufen: 2, name: 'Dichter Rauch', text: 'Der Rauch hält je Stufe länger und ist eine Sekunde schneller bereit.' },
      { id: 'nebelpfeil', z: 2, name: 'Rauchpfeil', taste: 6, braucht: 'nebel', text: 'Setzt eine Rauchwolke dorthin, wo du hinzielst.' },
      { id: 'seil', z: 2, name: 'Langes Seil', text: 'Der Seilpfeil reicht ein Drittel weiter und zieht schneller.' }] },
    haupt: { start: 0, zweige: ['Bewegung', 'Kampf', 'Held', 'Netzkunst'], teile: [
      { id: 'spuersinn', z: 3, name: 'Spürsinn', taste: 4, text: 'Kurz still sein und fühlen: alle Gegner im Umkreis von 45 Metern werden markiert.' },
      { id: 'falle', z: 3, name: 'Netzfallen', taste: 5, text: 'Drei Fallen am Boden. Wer hineintritt, ist eingewickelt.' },
      { id: 'zaeh', z: 3, stufen: 2, name: 'Zäher Stoff', text: 'Je Stufe 10 % weniger Schaden.' }] } };
  const HOECHST = 17, ALT_ZWEIG = { bewegung: 0, kampf: 1, held: 2 };

  window.CITY_KOENNEN = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, p = o.player, C = { BAUM, zaehler: { level: 0, gekauft: 0, markiert: 0, falle: 0, notfall: 0 } };
    const stand = (h) => { const s = o.prog().heldStand; return s[h] || (s[h] = { ep: 0, s: {} }); }, teil = (h, id) => (BAUM[h] ? BAUM[h].teile.find((t) => t.id === id) : null);
    const cd = {}; C.cd = cd;

    /* ================= Level ================= */
    /* Von Level n nach n+1 */
    const brauch = (n) => 250 + 150 * n; C.brauch = brauch;
    C.level = function (h) { let e = stand(h || o.jetzt()).ep, n = 1; while (n < HOECHST && e >= brauch(n)) { e -= brauch(n); n++; } return { n, rest: e, von: n < HOECHST ? brauch(n) : 0 }; };
    C.ausgegeben = (h) => { let n = 0; const s = stand(h).s; for (const t of BAUM[h].teile) n += (s[t.id] || 0) * (t.kosten || 1); return n; };
    C.punkte = (h) => { h = h || o.jetzt(); if (!BAUM[h]) return 0; return Math.max(0, BAUM[h].start + C.level(h).n - 1 - C.ausgegeben(h) + (h === 'haupt' ? o.prog().fertigkeitspunkte : 0)); };
    C.hat = (id, h) => { h = h || o.jetzt(); return (stand(h).s[id]) || 0; };
    C.ep = function (n) {
      const h = o.jetzt(); if (!BAUM[h] || n <= 0) return; const vor = C.level(h).n; stand(h).ep += Math.round(n * o.epFaktor()); const nach = C.level(h).n; o.merken();
      if (nach > vor) { C.zaehler.level++; o.klang('level'); banner(o.name(h) + ' · Level ' + nach, 'Ein Punkt für deinen Baum', 'K drücken und Fähigkeit wählen'); p.hp = Math.max(p.hp, o.hpMax()); }
    };
    C.darf = function (h, id) { const t = teil(h, id); if (!t) return 'gibt es nicht'; const s = stand(h).s, st = s[id] || 0; if (st >= (t.stufen || 1)) return 'voll'; if (t.braucht && !s[t.braucht]) return 'braucht ' + teil(h, t.braucht).name; if (C.punkte(h) < (t.kosten || 1)) return 'zu wenig Punkte'; return null; };
    C.kaufe = function (h, id) {
      if (C.darf(h, id)) return false; const t = teil(h, id), s = stand(h).s, k = t.kosten || 1;
      /* Beim Haupthelden zuerst die eigenen Levelpunkte, dann die aus dem Stadtrang. */
      if (h === 'haupt') { const eigen = BAUM.haupt.start + C.level('haupt').n - 1 - C.ausgegeben('haupt'); const fehlt = Math.max(0, k - Math.max(0, eigen)); if (fehlt) { o.prog().fertigkeitspunkte -= fehlt; geborgt(fehlt); } }
      s[id] = (s[id] || 0) + 1; C.zaehler.gekauft++; o.sofort(); C.anwenden(h); o.klang('kauf'); return true;
    };
    /* Aus dem Stadtrang bezahlte Punkte merken, sonst wuerden sie doppelt zaehlen. */
    function geborgt(n) { const s = stand('haupt').s; s.geborgt = Math.min(5, (s.geborgt || 0) + n); }
    { const alt = C.ausgegeben; C.ausgegeben = (h) => alt(h) - (h === 'haupt' ? stand('haupt').s.geborgt || 0 : 0); }
    /* Alte Fertigkeiten des Haupthelden: ein Punkt, egal woher. */
    C.kaufeAlt = function (id) { const P = o.prog(); if (P.fertigkeitspunkte > 0) { const ok = o.skillKaufen(id); if (ok) o.klang('kauf'); return ok; } if (C.punkte('haupt') < 1 || o.skillHat(id)) return false; P.fertigkeitspunkte++; const ok = o.skillKaufen(id); if (ok) { const s = stand('haupt').s; s.fuerskill = Math.min(5, (s.fuerskill || 0) + 1); o.sofort(); o.klang('kauf'); } else P.fertigkeitspunkte--; return ok; };
    { const alt = C.ausgegeben; C.ausgegeben = (h) => alt(h) + (h === 'haupt' ? stand('haupt').s.fuerskill || 0 : 0); }
    /* Werte an den Helden geben, Teile an die Figur bauen */
    C.anwenden = function (h) { h = h || o.jetzt(); const k = o.kraft(h); if (k && k.staerken) k.staerken((id) => C.hat(id, h)); if (o.umbau && h === o.jetzt()) o.umbau(h, (id) => C.hat(id, h)); };
    /* Schaden: hinein und hinaus */
    C.nimmt = function () { const h = o.jetzt(); let f = 1; if (h === 'kobalt') f -= .12 * C.hat('panzer', h); if (h === 'haupt') f -= .10 * C.hat('zaeh', h); const k = o.kraft(h); if (k && k.haut > 0) f *= .5; if (k && k.schwer) f *= .62; return f; };
    C.gibt = function (e, art) { const h = o.jetzt(); let f = 1; if (h === 'kobalt') { if (e.markiert > o.zeit() && C.hat('analyse', h)) f *= 1.2; if (C.hat('faust', h) && (art === 'punch' || art === 'kick') && p.attack) f *= 1.25; } return f; };
    /* Notreparatur */
    C.getroffen = function () { const h = o.jetzt(); if (h === 'kobalt' && C.hat('notfall', h) && p.hp > 0 && p.hp < o.hpMax() * .2 && !(cd.notfall > 0)) { cd.notfall = 90; p.hp = Math.min(o.hpMax(), p.hp + o.hpMax() * .4); p.iFrames = Math.max(p.iFrames || 0, 1.2); o.popup('Notreparatur!'); o.klang('kauf'); C.puls(p.pos, 5, 0x6fe0a0); C.zaehler.notfall++; } };

    /* ================= Tasten 4, 5, 6 ================= */
    const DAUER = { drohne: 6, emp: 20, kernstrahl: 26, auge: 22, haut: 28, spuersinn: 18, falle: 16 };
    C.module = (h) => (BAUM[h || o.jetzt()] || { teile: [] }).teile.filter((t) => t.taste);
    C.taste = function (n) {
      const h = o.jetzt(), t = C.module(h).find((q) => q.taste === n); if (!t) return false; if (!C.hat(t.id, h)) { o.popup(t.name + ': noch nicht freigeschaltet (Taste K)'); return true; }
      if (cd[t.id] > 0) { o.popup(t.name + ' lädt noch ' + Math.ceil(cd[t.id]) + ' s'); return true; } if (p.dead || o.gesperrt(t.id)) return true;
      const ok = EIGEN[t.id] ? EIGEN[t.id]() : o.kraft(h) && o.kraft(h).modul ? o.kraft(h).modul(t.id) : t.id === 'drohne'; if (ok) cd[t.id] = DAUER[t.id] || 10; return true;
    };
    C.anzeige = () => C.module().filter((t) => C.hat(t.id)).map((t) => ({ k: String(t.taste), n: ({ drohne: 'Drohne', emp: 'Störimpuls', kernstrahl: 'Kernstrahl', auge: 'Sturmauge', haut: 'Donnerhaut', spuersinn: 'Spürsinn', falle: 'Netzfallen' })[t.id] || t.name, v: 1 - (cd[t.id] || 0) / (DAUER[t.id] || 10), zu: cd[t.id] > 0, an: o.laeuft(t.id) }));

    /* ================= Welle, Markierung, Fallen ================= */
    const g = new T.Group(); g.name = 'Koennen'; o.szene.add(g); const ringe = [];
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 1 }, f: { value: new T.Color(1, 1, 1) } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;uniform vec3 f;varying vec2 u;void main(){float r=length(u);if(r>1.)discard;float a=exp(-pow((r-t)*22.,2.))+.35*exp(-pow((r-t*.86)*30.,2.))+.10*smoothstep(t-.35,t,r)*step(r,t);gl_FragColor=vec4(f*a*(1.-t)*1.5,1.);}' })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 6; g.add(m); ringe.push({ m, t: 1, d: 1 }); }
    C.puls = function (ort, weit, farbe, dauer) { const r = ringe.find((q) => q.t >= 1) || ringe[0]; r.t = 0; r.d = dauer || .9; r.m.position.set(ort.x, ort.y + .12, ort.z); r.m.scale.setScalar(weit); r.m.material.uniforms.f.value.setHex(farbe || 0x7fd8ff); r.m.visible = true; };
    /* Zeichen: Raute fuer Gewoehnliche, Dreieck fuer Starke, Krone fuer Bosse */
    const ART = { flink: ['Flinke', 'Flinker'], brecher: ['Brecher', 'Brecher'], waechter: ['Wächter', 'Wächter'], duellant: ['Duellanten', 'Duellant'], boss: ['Bosse', 'Boss'], sonst: ['Schläger', 'Schläger'] }, bilder = {};
    const artVon = (e) => e.boss ? 'boss' : ART[e.typ && e.typ.art] ? e.typ.art : 'sonst';
    function bild(art) {
      if (bilder[art]) return bilder[art]; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), f = { boss: '#c98bff', brecher: '#ff5a4a', waechter: '#ff8a3c', duellant: '#ff8a3c' }[art] || '#ffc23c'; x.translate(64, 64); x.strokeStyle = f; x.fillStyle = f; x.lineWidth = 7; x.lineJoin = 'round';
      for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2); x.beginPath(); x.moveTo(-52, -26); x.lineTo(-52, -52); x.lineTo(-26, -52); x.stroke(); x.restore(); }
      x.beginPath(); if (art === 'boss') { x.moveTo(-26, 16); x.lineTo(-30, -16); x.lineTo(-12, -2); x.lineTo(0, -24); x.lineTo(12, -2); x.lineTo(30, -16); x.lineTo(26, 16); } else if (art === 'brecher' || art === 'waechter') { x.moveTo(0, -24); x.lineTo(26, 20); x.lineTo(-26, 20); } else { x.moveTo(0, -22); x.lineTo(20, 0); x.lineTo(0, 22); x.lineTo(-20, 0); } x.closePath(); x.fill();
      return (bilder[art] = new T.SpriteMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthTest: false, depthWrite: false }));
    }
    const zeichen = []; C.markiere = function (e, sek) { if (!e || e.dead) return false; const neu = !(e.markiert > o.zeit()); e.markiert = Math.max(e.markiert || 0, o.zeit() + (C.hat('analyse') && o.jetzt() === 'kobalt' ? 1e6 : sek || 45)); if (neu) C.zaehler.markiert++; return neu; };
    C.marken = () => o.enemies.filter((e) => !e.dead && e.markiert > o.zeit());
    let tafel = null, tafelText = '';
    function markenTakt() {
      const l = C.marken(), k = o.kamera(); let n = 0; if (typeof document === 'undefined') return;
      for (const e of l) { if (n >= 24) break; let s = zeichen[n]; if (!s) { s = zeichen[n] = new T.Sprite(bild('sonst')); s.renderOrder = 27; g.add(s); } n++; s.material = bild(artVon(e)); s.visible = true; const y = e.pos.y + 1.05 * ((e.typ && e.typ.groesse) || 1); s.position.set(e.pos.x, y, e.pos.z); const d = s.position.distanceTo(k.position), gr = Math.max(1.5, d * .055); s.scale.set(gr, gr, 1); }
      for (; n < zeichen.length; n++) zeichen[n].visible = false;
      let t = ''; if (l.length) { const z = {}; for (const e of l) z[artVon(e)] = (z[artVon(e)] || 0) + 1; t = '<b>' + l.length + '</b> markiert<span>' + ['boss', 'brecher', 'waechter', 'duellant', 'flink', 'sonst'].filter((a) => z[a]).map((a) => z[a] + ' ' + ART[a][z[a] > 1 ? 0 : 1]).join(' · ') + '</span>'; }
      if (t === tafelText) return; tafelText = t; if (!tafel) { stil(); tafel = document.createElement('div'); tafel.id = 'marken'; (document.getElementById('hud') || document.body).appendChild(tafel); } tafel.innerHTML = t; tafel.style.display = t ? 'block' : 'none';
    }
    /* ---- Haupthelfer: Spuersinn und Netzfallen ---- */
    const fallen = []; let fallenMat = null;
    const EIGEN = {
      spuersinn() { let n = 0; for (const e of o.enemies) if (!e.dead && e.pos.distanceTo(p.pos) < 45) { if (C.markiere(e, 16)) n++; } C.puls(p.pos, 45, 0x35e6dc, 1.1); o.klang('puls'); o.popup(n ? n + (n > 1 ? ' Gegner gespürt' : ' Gegner gespürt') : 'Hier ist niemand'); return true; },
      falle() {
        if (!p.onGround) { o.popup('Fallen legst du am Boden'); return false; }
        if (!fallenMat) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.translate(128, 128); x.strokeStyle = 'rgba(240,250,255,.95)'; for (let i = 0; i < 12; i++) { const w = i * Math.PI / 6; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(w) * 122, Math.sin(w) * 122); x.stroke(); } for (let r = 18; r < 122; r += 17) { x.lineWidth = 2.2; x.beginPath(); for (let i = 0; i <= 12; i++) { const w = i * Math.PI / 6, a = w - Math.PI / 12; if (!i) x.moveTo(Math.cos(w) * r, Math.sin(w) * r); else x.quadraticCurveTo(Math.cos(a) * r * .86, Math.sin(a) * r * .86, Math.cos(w) * r, Math.sin(w) * r); } x.stroke(); } const t = new T.CanvasTexture(cv); t.anisotropy = 4; fallenMat = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); }
        for (let i = -1; i <= 1; i++) { const w = p.facing + i * .55, x = p.pos.x + Math.sin(w) * 3.4, z = p.pos.z + Math.cos(w) * 3.4, y = o.boden(x, z, p.pos.y + .6); if (Math.abs(y - p.pos.y) > 1.2) continue; const m = new T.Mesh(new T.PlaneGeometry(2.8, 2.8), fallenMat); m.rotation.set(-Math.PI / 2, 0, i * 1.3); m.position.set(x, y + .03, z); m.scale.setScalar(.05); g.add(m); fallen.push({ m, t: 60, auf: 0 }); }
        while (fallen.length > 6) { const f = fallen.shift(); g.remove(f.m); } o.klang('netz'); return true;
      } };
    function fallenTakt(dt) {
      for (let i = fallen.length - 1; i >= 0; i--) {
        const f = fallen[i]; f.t -= dt; f.auf = Math.min(1, f.auf + dt * 4); f.m.scale.setScalar(f.auf * (f.t < .5 ? f.t * 2 : 1)); if (f.t <= 0) { g.remove(f.m); fallen.splice(i, 1); continue; } if (f.auf < 1) continue;
        const e = o.enemies.find((q) => !q.dead && !q.gehalten && !q.anWand && !(q.webStufe >= 3) && Math.hypot(q.pos.x - f.m.position.x, q.pos.z - f.m.position.z) < 1.45 && Math.abs(q.pos.y - f.m.position.y) < 1); if (!e) continue;
        C.zaehler.falle++; for (let k = 0; k < (e.boss ? 1 : 3); k++) o.netzen(e); o.klang('netz'); C.puls(f.m.position, 2.4, 0xdff6ff, .5); f.t = .4; f.auf = 1.0001; f.weg = true;
      }
      for (const f of fallen) if (f.weg && f.t > .4) f.t = .4;
    }

    /* ================= Baum ================= */
    let feld = null, offen = false, wer = 'kobalt'; const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    let stilDa = false; function stil() {
      if (stilDa || typeof document === 'undefined') return; stilDa = true; const s = document.createElement('style'); s.textContent = `
      #koennen{position:fixed;inset:0;z-index:24;display:none;align-items:center;justify-content:center;background:rgba(5,8,14,.80);color:#eef3f8;font:500 14px/1.4 system-ui,sans-serif}
      #koennen .kasten{width:min(1120px,95vw);max-height:92vh;overflow:auto;padding:22px 26px 24px;border-radius:14px;background:#0d131d;border-top:3px solid var(--kf);box-shadow:0 20px 70px #000a;zoom:var(--hudm,1)}
      #koennen .wahl{display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap}#koennen .wahl button{border:0;border-radius:8px;padding:8px 15px;background:#1a2331;color:#b9c5d4;font:700 13px system-ui,sans-serif;letter-spacing:.05em;cursor:pointer}#koennen .wahl button.an{background:var(--kf);color:#0a0e14}#koennen .wahl button:disabled{opacity:.35;cursor:default}
      #koennen .kopf{display:flex;align-items:flex-end;gap:22px;margin-bottom:18px}#koennen .kopf h2{margin:0;font:800 30px/1 system-ui,sans-serif;letter-spacing:.04em;color:var(--kf)}#koennen .kopf .lv{flex:1}#koennen .kopf .lv div{height:8px;border-radius:4px;background:#1c2635;overflow:hidden;margin-top:6px}#koennen .kopf .lv i{display:block;height:100%;background:var(--kf)}
      #koennen .pkt{text-align:right}#koennen .pkt b{display:block;font:800 30px/1 system-ui,sans-serif;color:#fff}
      #koennen .zw{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:18px}#koennen .zw h3{margin:0 0 9px;font:700 14px system-ui,sans-serif;color:#a9b8ca}
      #koennen .t{position:relative;display:grid;grid-template-columns:1fr auto;gap:3px 10px;width:100%;text-align:left;margin-bottom:10px;padding:11px 13px;border-radius:10px;border:1px solid #243146;background:#121b28;color:inherit;font:inherit;cursor:pointer}#koennen .t:hover:not(.zu):not(.voll){border-color:var(--kf);background:#172233}
      #koennen .t b{font:700 15px/1.25 system-ui,sans-serif}#koennen .t p{grid-column:1/-1;margin:2px 0 0;font-size:12.5px;line-height:1.42;color:#a8b5c5}#koennen .t em{font:700 12px/1.5 system-ui,sans-serif;color:var(--kf);white-space:nowrap}
      #koennen .t kbd{display:inline-block;min-width:19px;padding:0 4px;margin-right:7px;border-radius:4px;background:#e9eef4;color:#0b1018;font:800 12px/18px system-ui,sans-serif;text-align:center}
      #koennen .t.zu{opacity:.5;cursor:default}#koennen .t.voll{border-color:var(--kf);background:color-mix(in srgb,var(--kf) 14%,#121b28);cursor:default}#koennen .t.nach{margin-left:18px;width:calc(100% - 18px)}#koennen .t.nach::before{content:'';position:absolute;left:-12px;top:-12px;width:11px;height:32px;border-left:2px solid #2d3c54;border-bottom:2px solid #2d3c54;border-radius:0 0 0 7px}
      #koennen .fuss{display:flex;justify-content:space-between;align-items:center;margin-top:12px;color:#8c9bae;font-size:13px}#koennen .fuss button{border:0;border-radius:8px;padding:10px 20px;background:#e9eef4;color:#0b1018;font:700 14px system-ui,sans-serif;cursor:pointer}
      #marken{position:fixed;left:50%;top:76px;transform:translateX(-50%);display:none;padding:7px 16px;border-radius:9px;background:rgba(8,12,19,.74);color:#e7edf5;font:600 14px/1.25 system-ui,sans-serif;text-align:center;zoom:var(--hudm,1)}#marken b{font-size:19px;color:#ffc23c}#marken span{display:block;font-weight:500;font-size:12.5px;color:#b8c4d3}
      #neuLevel{position:fixed;left:50%;top:15%;transform:translate(-50%,-12px);padding:14px 32px;border-radius:12px;background:rgba(8,12,19,.86);border-bottom:3px solid var(--held,#ffa63d);color:#eef3f8;text-align:center;opacity:0;transition:.35s;pointer-events:none;z-index:31;zoom:var(--hudm,1)}#neuLevel.da{opacity:1;transform:translate(-50%,0)}#neuLevel b{display:block;font:800 25px/1.2 system-ui,sans-serif}#neuLevel span{font-size:14px;color:#b8c4d3}`; document.head.appendChild(s);
    }
    let bn = null, bnT = 0; function banner(a, b, c) { if (typeof document === 'undefined') return; stil(); if (!bn) { bn = document.createElement('div'); bn.id = 'neuLevel'; (document.getElementById('hud') || document.body).appendChild(bn); } bn.innerHTML = '<b>' + esc(a) + '</b><span>' + esc(b) + ' · ' + esc(c) + '</span>'; bn.classList.add('da'); bnT = 4.5; }
    function karte(h, t) {
      const st = C.hat(t.id, h), max = t.stufen || 1, warum = C.darf(h, t.id), voll = st >= max, k = t.kosten || 1;
      return '<button class="t' + (voll ? ' voll' : warum ? ' zu' : '') + (t.braucht ? ' nach' : '') + '" data-t="' + t.id + '"' + (warum ? ' aria-disabled="true"' : '') + '><b>' + (t.taste ? '<kbd>' + t.taste + '</kbd>' : '') + esc(t.name) + '</b><em>' + (voll ? 'aktiv' : (max > 1 ? st + '/' + max + ' · ' : '') + k + (k > 1 ? ' Punkte' : ' Punkt')) + '</em><p>' + esc(t.text) + (warum && !voll && warum !== 'zu wenig Punkte' ? ' <i>(' + esc(warum) + ')</i>' : '') + '</p></button>';
    }
    function male() {
      if (!feld) return; const B = BAUM[wer], L = C.level(wer), farbe = o.farbe(wer); feld.style.setProperty('--kf', farbe); let h = '<div class="kasten" role="dialog" aria-modal="true" aria-label="Fähigkeiten"><div class="wahl">';
      for (const id of ['haupt', 'kobalt', 'orkan', 'sehne']) h += '<button data-h="' + id + '" class="' + (id === wer ? 'an' : '') + '"' + (o.offenHeld(id) ? '' : ' disabled') + '>' + esc(o.name(id)) + '</button>';
      h += '</div><div class="kopf"><h2>' + esc(o.name(wer)) + '</h2><div class="lv">Level ' + L.n + (L.von ? ' · noch ' + (L.von - L.rest) + ' Erfahrung bis Level ' + (L.n + 1) : ' · höchstes Level') + '<div><i style="width:' + (L.von ? L.rest / L.von * 100 : 100).toFixed(1) + '%"></i></div></div><div class="pkt"><b>' + C.punkte(wer) + '</b>' + (C.punkte(wer) === 1 ? 'Punkt' : 'Punkte') + ' frei</div></div><div class="zw">';
      B.zweige.forEach((n, i) => { h += '<div><h3>' + esc(n) + '</h3>'; if (wer === 'haupt') for (const a of o.alteSkills()) if (ALT_ZWEIG[a.zweig] === i) { const hat = o.skillHat(a.id), kann = !hat && C.punkte('haupt') > 0; h += '<button class="t' + (hat ? ' voll' : kann ? '' : ' zu') + '" data-a="' + a.id + '"><b>' + esc(a.name) + '</b><em>' + (hat ? 'aktiv' : '1 Punkt') + '</em><p>' + esc(a.text) + '</p></button>'; }
        for (const t of B.teile) if (t.z === i) h += karte(wer, t); h += '</div>'; });
      h += '</div><div class="fuss"><span>Erfahrung sammelst du mit allem, was Punkte bringt. Ein guter Ruf gibt mehr davon.</span><button data-zu>Weiterspielen (K)</button></div></div>'; feld.innerHTML = h;
    }
    C.zeige = function (an, h) {
      if (typeof document === 'undefined') return; stil(); if (!feld) { feld = document.createElement('div'); feld.id = 'koennen'; document.body.appendChild(feld);
        feld.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (!b) { if (e.target === feld) C.zeige(false); return; } if (b.dataset.zu !== undefined) return C.zeige(false); if (b.dataset.h) { wer = b.dataset.h; return male(); } const r = feld.firstChild.scrollTop; if (b.dataset.t && C.kaufe(wer, b.dataset.t) || b.dataset.a && C.kaufeAlt(b.dataset.a)) { male(); feld.firstChild.scrollTop = r; } else if (b.dataset.t || b.dataset.a) o.klang('nein'); });
        document.addEventListener('keydown', (e) => { if (!offen) return; if (e.code === 'KeyK' || e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); C.zeige(false); } }, true); }
      if (an === offen) return; offen = an; if (an) { wer = h || (BAUM[o.jetzt()] ? o.jetzt() : 'haupt'); male(); } feld.style.display = an ? 'flex' : 'none'; o.pause(an);
    };
    C.istOffen = () => offen;

    /* ================= Je Bild ================= */
    let heldAlt = null, hinweisT = 14;
    C.takt = function (dt) {
      for (const k in cd) if (cd[k] > 0) cd[k] = Math.max(0, cd[k] - dt); for (const r of ringe) { if (r.t >= 1) { r.m.visible = false; continue; } r.t = Math.min(1, r.t + dt / r.d); r.m.material.uniforms.t.value = r.t; }
      const h = o.jetzt(); if (h !== heldAlt) { heldAlt = h; C.anwenden(h); hinweisT = 9; } if (bnT > 0 && (bnT -= dt) <= 0 && bn) bn.classList.remove('da');
      /* Einmal je Heldenwechsel daran erinnern, dass Punkte offen sind. */
      if (hinweisT > 0 && (hinweisT -= dt) <= 0 && BAUM[h] && C.punkte(h) > 0 && !o.ruhig()) banner(C.punkte(h) + (C.punkte(h) > 1 ? ' Punkte' : ' Punkt') + ' frei', o.name(h), 'K öffnet den Baum');
      fallenTakt(dt); markenTakt();
    };
    return C;
  };
})();
