/* ======================= Koennen =======================
   Jeder Held sammelt eigene Erfahrung: alles, was Punkte bringt, zaehlt
   fuer den, der gerade gespielt wird. Jedes Level gibt einen Punkt fuer
   seinen Baum (Taste K, auch in der Base).

   Der Baum hat Zweige, und jeder Zweig hat vier Raenge. Ein Rang geht auf,
   wenn genug Punkte im Zweig stecken UND der Held das Level dafuer hat.
   Die Kraefte auf den Tasten 4, 5 und 6 liegen in Rang 3 und 4 und
   verlangen dazu eine Pruefung: Gegner besiegen, Auftraege schaffen,
   lange Kombos - gezaehlt je Held. So kommt erst das Handwerk, dann die
   grosse Kraft. Alle Punkte zusammen reichen erst ganz oben fuer fast alles;
   vorher muss man sich entscheiden. Umlernen geht jederzeit und kostet nichts.

   Module liegen auf den Tasten 4, 5 und 6. Was ein Modul tut, steht bei
   seinem Helden (kobalt.js, orkan.js) oder unten beim Haupthelden.
   Hier wohnen auch die Markierungen: wer markiert ist, bleibt durch
   Waende sichtbar und wird gezaehlt.

   window.CITY_KOENNEN(THREE, o) -> { ep, hat, level, frei, kaufe, taste, zeige, markiere, marken, takt, ... } */
(function () {
  'use strict';
  /* Rang -> Punkte im Zweig, Level des Helden */
  const RANG = { 1: { p: 0, l: 1 }, 2: { p: 4, l: 4 }, 3: { p: 6, l: 8 }, 4: { p: 9, l: 16 } };
  const PRUEFUNG = { 4: { art: 'ko', n: 30, text: 'Gegner besiegen' }, 5: { art: 'auf', n: 5, text: 'Aufträge schaffen' }, 6: { art: 'kombo', n: 12, text: 'Kombos ab 10 Treffern' } };
  const BAUM = {
    kobalt: { start: 1, zweige: ['Aufklärung', 'Waffen', 'Rüstung'], teile: [
      { id: 'sensoren', z: 0, r: 1, stufen: 3, name: 'Weitsicht-Sensoren', text: 'Energiestrahl und Raketen reichen je Stufe 8 % weiter.' },
      { id: 'kuehlung', z: 0, r: 1, stufen: 3, name: 'Kühlkreislauf', text: 'Der Strahl kühlt je Stufe 18 % schneller ab.' },
      { id: 'ladung', z: 0, r: 2, stufen: 2, name: 'Schnelllader', text: 'Raketen sind je Stufe 0,8 Sekunden schneller bereit.' },
      { id: 'drohne', z: 0, r: 3, lv: 8, kosten: 2, name: 'Späherdrohne', taste: 4, text: 'Drohne mit Kamera. Selbst fliegen, Gegner im Bild werden markiert und gezählt, auch hinter Wänden. Raketen nehmen Markierte zuerst.' },
      { id: 'analyse', z: 0, r: 3, name: 'Schwachstellen', braucht: 'drohne', text: 'Markierte Gegner nehmen 20 % mehr Schaden. Markierungen halten bis zum K.O.' },
      { id: 'emp', z: 0, r: 3, lv: 14, kosten: 2, name: 'Störimpuls', taste: 5, text: 'Welle um dich herum: Gegner sind drei Sekunden außer Gefecht, Deckung bricht, Fluchtwagen bleiben stehen.' },
      { id: 'geschuetz', z: 0, r: 4, name: 'Begleitgeschütz', kosten: 2, braucht: 'drohne', text: 'Nach dem Spähflug bleibt die Drohne 30 Sekunden bei dir und schießt auf Gegner.' },
      { id: 'linse', z: 1, r: 1, stufen: 4, name: 'Schärfere Linse', text: 'Der Energiestrahl trifft je Stufe 10 % härter und wird etwas weniger heiß.' },
      { id: 'faust', z: 1, r: 1, stufen: 3, name: 'Rückstoßfäuste', text: 'Schläge, Tritte und Impulse treffen je Stufe 8 % härter.' },
      { id: 'werfer', z: 1, r: 2, name: 'Sechserwerfer', kosten: 2, braucht: 'linse', text: 'Zwei Werfer auf den Schultern: sechs statt vier Raketen.' },
      { id: 'kernstrahl', z: 1, r: 4, lv: 20, name: 'Kernstrahl', kosten: 3, taste: 6, braucht: 'faust', text: 'Der Brustkern entlädt sich in einem breiten Strahl, der durch alle Gegner in der Linie geht.' },
      { id: 'panzer', z: 2, r: 1, stufen: 4, name: 'Verbundplatten', text: 'Je Stufe 6 % weniger Schaden.' },
      { id: 'schild', z: 2, r: 1, stufen: 3, name: 'Schildspeicher', text: 'Der Schild hält je Stufe 1,3 Sekunden länger und lädt 1,3 Sekunden schneller.' },
      { id: 'brenner', z: 2, r: 2, stufen: 2, name: 'Nachbrenner', text: 'Flug und Turbo sind je Stufe 8 % schneller.' },
      { id: 'wucht', z: 2, r: 3, stufen: 2, name: 'Schwere Stoßwelle', braucht: 'schild', text: 'Stoßwelle und Einschlag: je Stufe 15 % mehr Schaden und 10 % mehr Weite.' },
      { id: 'notfall', z: 2, r: 4, lv: 22, name: 'Notreparatur', kosten: 3, braucht: 'panzer', text: 'Fällt die Energie unter 20 %, repariert sich die Rüstung einmal in 90 Sekunden selbst.' }] },
    orkan: { start: 1, zweige: ['Sturm', 'Speer', 'Wind'], teile: [
      { id: 'kette', z: 0, r: 1, stufen: 3, name: 'Lange Kette', text: 'Der Kettenblitz springt je Stufe einen Gegner weiter.' },
      { id: 'spannung', z: 0, r: 1, stufen: 3, name: 'Hohe Spannung', text: 'Alle Blitze treffen je Stufe 10 % härter.' },
      { id: 'sturm', z: 0, r: 2, stufen: 3, name: 'Schweres Gewitter', braucht: 'kette', text: 'Das Gewitter hält je Stufe zwei Sekunden länger.' },
      { id: 'auge', z: 0, r: 3, lv: 8, kosten: 2, name: 'Sturmzug', taste: 4, text: 'Zieht bis zu sechs Gegner vor dir zusammen. Dein nächster Nahkampftreffer löst innerhalb von drei Sekunden einen verstärkten Kettenblitz aus.' },
      { id: 'zorn', z: 0, r: 4, stufen: 2, name: 'Zorn des Himmels', braucht: 'sturm', text: 'Das Gewitter ist je Stufe vier Sekunden schneller wieder da.' },
      { id: 'speer', z: 1, r: 1, stufen: 4, name: 'Geschmiedete Spitze', text: 'Der Speer trifft je Stufe 10 % härter.' },
      { id: 'wurf', z: 1, r: 1, stufen: 3, name: 'Weiter Wurf', text: 'Der Speer fliegt je Stufe 10 % weiter und schneller.' },
      { id: 'donner', z: 1, r: 2, stufen: 2, name: 'Schwerer Donner', text: 'Donnerschlag und Einschlag: je Stufe 15 % mehr Schaden und 10 % mehr Weite.' },
      { id: 'erdung', z: 1, r: 3, kosten: 2, name: 'Erdung', braucht: 'speer', text: 'Der steckende Speer entlädt sich schneller und weiter.' },
      { id: 'himmel', z: 1, r: 4, stufen: 2, name: 'Speer der Götter', text: 'Der Himmelsspeer (Taste 2) trifft je Stufe 20 % härter.' },
      { id: 'boeen', z: 2, r: 1, stufen: 2, name: 'Mehr Böen', text: 'Je Stufe ein Windstoß mehr in der Luft.' },
      { id: 'haerte', z: 2, r: 1, stufen: 4, name: 'Sturmfest', text: 'Je Stufe 5 % weniger Schaden.' },
      { id: 'ritt', z: 2, r: 2, stufen: 2, name: 'Rückenwind', braucht: 'boeen', text: 'Der Wind trägt dich je Stufe 8 % schneller.' },
      { id: 'haut', z: 2, r: 3, lv: 14, name: 'Donnerhaut', kosten: 3, taste: 5, text: 'Acht Sekunden lang halber Schaden, und wer dich schlägt, bekommt einen Blitz.' },
      { id: 'regen', z: 2, r: 4, lv: 20, kosten: 2, name: 'Kind des Regens', text: 'Bei Regen und im eigenen Gewitter heilst du ständig.' }] },
    sehne: { start: 1, zweige: ['Bogen', 'Köcher', 'Schatten'], teile: [
      { id: 'zug', z: 0, r: 1, stufen: 4, name: 'Schwerer Zug', text: 'Alle Pfeile treffen je Stufe 9 % härter.' },
      { id: 'ruhe', z: 0, r: 1, stufen: 3, name: 'Ruhige Hand', text: 'Der Bogen ist je Stufe 12 % schneller voll gespannt.' },
      { id: 'weite', z: 0, r: 2, stufen: 2, name: 'Schlanke Pfeile', text: 'Pfeile fliegen je Stufe 10 % schneller und weiter.' },
      { id: 'doppel', z: 0, r: 3, lv: 12, name: 'Zwei auf der Sehne', kosten: 3, braucht: 'zug', text: 'Ein voll gespannter Schuss schickt zwei Pfeile los, den zweiten auf das nächste Ziel.' },
      { id: 'meister', z: 0, r: 4, stufen: 2, name: 'Meisterin', braucht: 'ruhe', text: 'Der Meisterschuss trifft je Stufe 20 % härter.' },
      { id: 'ladung', z: 1, r: 1, stufen: 3, name: 'Größere Ladung', text: 'Je Stufe ein Sprengkopf mehr, und jeder wirkt 10 % weiter.' },
      { id: 'hagel', z: 1, r: 1, stufen: 3, name: 'Dichter Hagel', text: 'Je Stufe vier Pfeile mehr und 1,3 Sekunden schneller bereit.' },
      { id: 'bola', z: 1, r: 2, stufen: 2, name: 'Flinke Bola', text: 'Die Bola ist je Stufe 1,2 Sekunden schneller bereit und hält länger fest.' },
      { id: 'horch', z: 1, r: 3, lv: 8, kosten: 2, name: 'Horchpfeil', taste: 4, text: 'Steckt irgendwo und lauscht: alle Gegner im Umkreis von 58 Metern werden markiert, auch hinter Wänden.' },
      { id: 'schock', z: 1, r: 3, lv: 14, kosten: 2, name: 'Schockpfeil', taste: 5, text: 'Setzt alle im Umkreis von fünf Metern drei Sekunden außer Gefecht.' },
      { id: 'schatten', z: 2, r: 1, stufen: 3, name: 'Aus dem Schatten', text: 'Ahnungslose Gegner trifft sie je Stufe deutlich härter.' },
      { id: 'nebel', z: 2, r: 1, stufen: 3, name: 'Dichter Rauch', text: 'Der Rauch hält je Stufe eine Sekunde länger und ist 0,7 Sekunden schneller bereit.' },
      { id: 'seil', z: 2, r: 2, stufen: 2, name: 'Langes Seil', text: 'Der Seilpfeil reicht je Stufe 17 % weiter und zieht schneller.' },
      { id: 'leder', z: 2, r: 2, stufen: 3, name: 'Leichtes Leder', text: 'Je Stufe 5 % weniger Schaden.' },
      { id: 'nebelpfeil', z: 2, r: 4, lv: 20, kosten: 2, name: 'Rauchpfeil', taste: 6, braucht: 'nebel', text: 'Setzt eine Rauchwolke dorthin, wo du hinzielst.' }] },
    basalt: { start: 1, zweige: ['Faust', 'Wurf', 'Fels'], teile: [
      { id: 'faust', z: 0, r: 1, stufen: 4, name: 'Schwere Hand', text: 'Schulterstoß und Bodenschlag treffen je Stufe 10 % härter.' },
      { id: 'reihe', z: 0, r: 1, stufen: 3, name: 'Lange Reihe', text: 'Der Bodenschlag stößt je Stufe zwei Säulen mehr hervor und ist schneller wieder da.' },
      { id: 'beben', z: 0, r: 2, stufen: 3, name: 'Tiefes Beben', braucht: 'reihe', text: 'Das Erdbeben trifft je Stufe 12 % härter und ist drei Sekunden schneller bereit.' },
      { id: 'horcht', z: 0, r: 3, lv: 8, kosten: 2, name: 'Felswall', taste: 4, text: 'Errichte am Boden einen Felswall für fünf Sekunden. Der Wall fängt Wurfgeschosse und Drohnenschüsse ab.' },
      { id: 'berg', z: 0, r: 4, stufen: 2, name: 'Der ganze Berg', braucht: 'beben', text: 'Säulenfaust und Bergsturz treffen je Stufe 20 % härter.' },
      { id: 'wurf', z: 1, r: 1, stufen: 4, name: 'Guter Wurfarm', text: 'Steine, Blöcke, Gegner und Autos treffen je Stufe 12 % härter, Autos dazu 8 % weiter.' },
      { id: 'griffig', z: 1, r: 1, stufen: 3, name: 'Griffig', text: 'Der große Stein ist je Stufe 15 % schneller bereit, der Felsblock 25 %.' },
      { id: 'aufprall', z: 1, r: 2, stufen: 3, name: 'Harter Aufprall', text: 'Landungen und der Einschlag von oben treffen je Stufe 15 % härter und weiter.' },
      { id: 'beine', z: 2, r: 1, stufen: 3, name: 'Starke Beine', text: 'Der Riesensprung geht je Stufe 9 % weiter und lädt schneller.' },
      { id: 'dicht', z: 2, r: 1, stufen: 4, name: 'Dichter Stein', text: 'Je Stufe 6 % weniger Schaden.' },
      { id: 'haut', z: 2, r: 3, lv: 14, kosten: 3, name: 'Steinhaut', taste: 5, text: 'Acht Sekunden lang halber Schaden, und wer dich schlägt, tut sich selbst weh.' },
      { id: 'erde', z: 2, r: 4, lv: 20, kosten: 2, name: 'Fester Stand', text: 'Wer still auf dem Boden steht, heilt langsam.' }] },
    haupt: { start: 1, zweige: ['Bewegung', 'Kampf', 'Held', 'Netzkunst'], teile: [
      { id: 'schwungweite', z: 0, r: 1, alt: true, stufen: 2, name: 'Weiter Schwung', text: 'Der Anker für den Schwung darf je Stufe 7 bis 8 % weiter weg liegen.' },
      { id: 'zipweite', z: 0, r: 1, alt: true, stufen: 2, name: 'Langer Netz-Zug', text: 'Der Netz-Zug findet je Stufe auf 10 % größerer Entfernung Halt.' },
      { id: 'windschnitt', z: 0, r: 1, stufen: 3, name: 'Windschnittig', text: 'Du schwingst je Stufe 4 % schneller.' },
      { id: 'schwungkunst', z: 0, r: 2, alt: true, stufen: 2, name: 'Schwungkunst', text: 'Perfekte Absprünge, Katapultstarts und saubere Ketten geben je Stufe 25 % mehr Punkte.' },
      { id: 'schlag', z: 1, r: 1, stufen: 4, name: 'Harte Fäuste', text: 'Schläge und Tritte treffen je Stufe 5 % härter.' },
      { id: 'deckungsbrecher', z: 1, r: 1, alt: true, stufen: 2, name: 'Deckungsbrecher', text: 'Schläge nehmen die Deckung je Stufe gut 12 % schneller herunter.' },
      { id: 'abschluss', z: 1, r: 2, alt: true, stufen: 2, name: 'Sauberer Abschluss', text: 'Abschlussschläge treffen je Stufe gut 7 % härter, auch an der Wand und in der Luft.' },
      { id: 'kombogespuer', z: 1, r: 2, alt: true, stufen: 2, name: 'Kombogespür', text: 'Lange Ketten geben je Stufe 20 % mehr Punkte.' },
      { id: 'letzter', z: 1, r: 4, kosten: 2, name: 'Letzter Schlag', text: 'Wer weniger als ein Drittel Energie hat, nimmt 25 % mehr Schaden.' },
      { id: 'zaeh', z: 2, r: 1, stufen: 4, name: 'Zäher Stoff', text: 'Je Stufe 5 % weniger Schaden.' },
      { id: 'helferhand', z: 2, r: 1, alt: true, stufen: 2, name: 'Helferhand', text: 'Erste Hilfe wirkt je Stufe aus 30 % größerer Entfernung.' },
      { id: 'entdeckerblick', z: 2, r: 1, alt: true, stufen: 2, name: 'Entdeckerblick', text: 'Vom Hocken aus fällt dir je Stufe Entfernteres auf.' },
      { id: 'atem', z: 2, r: 2, stufen: 3, name: 'Tiefer Atem', text: 'Außerhalb des Kampfes heilst du je Stufe 30 % schneller.' },
      { id: 'dankbarkeit', z: 2, r: 2, alt: true, stufen: 2, name: 'Dankbarkeit', text: 'Gerettete Passanten bringen dir je Stufe 25 % mehr Ansehen.' },
      { id: 'zweiteluft', z: 2, r: 4, lv: 20, kosten: 3, name: 'Zweite Luft', braucht: 'atem', text: 'Fällt die Energie unter 20 %, reißt du dich einmal in zwei Minuten zusammen: 35 % Energie zurück.' },
      { id: 'netz', z: 3, r: 1, stufen: 3, name: 'Schwere Netze', text: 'Netztreffer richten je Stufe 15 % mehr Schaden an.' },
      { id: 'fest', z: 3, r: 1, stufen: 3, name: 'Reißfest', text: 'Eingewickelte Gegner bleiben je Stufe 15 % länger gefangen.' },
      { id: 'spuersinn', z: 3, r: 3, lv: 8, kosten: 2, name: 'Spürsinn', taste: 4, text: 'Kurz still sein und fühlen: alle Gegner im Umkreis von 45 Metern werden markiert.' },
      { id: 'falle', z: 3, r: 3, lv: 14, kosten: 2, name: 'Netzfallen', taste: 5, text: 'Drei Fallen am Boden. Wer hineintritt, ist eingewickelt.' },
      { id: 'fallen2', z: 3, r: 4, kosten: 2, name: 'Fallensteller', braucht: 'falle', text: 'Fünf Fallen statt drei.' }] } };
  const HOECHST = 40;

  window.CITY_KOENNEN = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, p = o.player, C = { BAUM, zaehler: { level: 0, gekauft: 0, markiert: 0, falle: 0, notfall: 0 } };
    const stand = (h) => { const s = o.prog().heldStand; const e = s[h] || (s[h] = { ep: 0, s: {}, v: 2 }); if (!e.pr) e.pr = { ko: 0, auf: 0, kombo: 0 }; return e; }, teil = (h, id) => (BAUM[h] ? BAUM[h].teile.find((t) => t.id === id) : null);
    const cd = {}; C.cd = cd; C.RANG = RANG; C.PRUEFUNG = PRUEFUNG;

    /* ================= Umstieg =================
       Bis 1.34 kostete ein Level kaum etwas, und die Kraefte auf 4 bis 6
       waren sofort zu haben. Beim ersten Start mit dem neuen Baum bleibt die
       Erfahrung, alle Punkte kommen zurueck und werden neu verteilt. Der
       alte Stand liegt gesichert daneben (heldStandAlt). */
    C.umgestiegen = false;
    (function umstieg() {
      const P = o.prog(), alt = {}; let da = false; for (const h in BAUM) { const e = P.heldStand[h]; if (!e || e.v >= 2) continue; alt[h] = { ep: e.ep, s: Object.assign({}, e.s) }; da = da || e.ep > 0 || Object.keys(e.s).length > 0; e.s = {}; e.v = 2; }
      if (!P.heldStand.haupt || !P.baumV) { if (Object.keys(P.skills || {}).length) { alt.skills = Object.assign({}, P.skills); da = true; } P.skills = {}; P.fertigkeitspunkte = 0; P.baumV = 2; stand('haupt'); }
      if (da) { P.heldStandAlt = P.heldStandAlt || alt; C.umgestiegen = true; o.sofort(); }
    })();

    /* ================= Level ================= */
    /* Von Level n nach n+1: das erste nach wenigen Minuten, spaetere brauchen immer mehr. */
    const brauch = (n) => 400 + 200 * (n - 1) + 9 * (n - 1) * (n - 1); C.brauch = brauch; C.HOECHST = HOECHST;
    C.level = function (h) { let e = stand(h || o.jetzt()).ep, n = 1; while (n < HOECHST && e >= brauch(n)) { e -= brauch(n); n++; } return { n, rest: e, von: n < HOECHST ? brauch(n) : 0 }; };
    C.ausgegeben = (h, z) => { let n = 0; const s = stand(h).s; for (const t of BAUM[h].teile) if (z === undefined || t.z === z) n += (s[t.id] || 0) * (t.kosten || 1); return n; };
    /* Der Hauptheld bekommt zusaetzlich einen Punkt je Stufe der Stadt. */
    C.punkte = (h) => { h = h || o.jetzt(); if (!BAUM[h]) return 0; return Math.max(0, BAUM[h].start + C.level(h).n - 1 + (h === 'haupt' ? o.rang() : 0) - C.ausgegeben(h)); };
    C.hat = (id, h) => { h = h || o.jetzt(); return (stand(h).s[id]) || 0; };
    C.ep = function (n) {
      const h = o.jetzt(); if (!BAUM[h] || n <= 0) return; const vor = C.level(h).n; stand(h).ep += Math.round(n * o.epFaktor()); const nach = C.level(h).n; o.merken();
      if (nach > vor) { C.zaehler.level++; o.klang('level'); const neu = BAUM[h].teile.find((t) => t.taste && (t.lv || 1) > vor && (t.lv || 1) <= nach); banner(o.name(h) + ' · Level ' + nach, neu ? neu.name + ' ist jetzt erreichbar' : 'Ein Punkt für deinen Baum', 'K drücken'); p.hp = Math.max(p.hp, o.hpMax()); }
    };
    /* ---- Pruefungen: je Held gezaehlt ---- */
    C.pruefung = (h, t) => { const q = t.taste && PRUEFUNG[t.taste]; return q ? { text: q.text, n: q.n, ist: Math.min(q.n, stand(h).pr[q.art] || 0) } : null; };
    function zaehle(art) {
      const h = o.jetzt(); if (!BAUM[h]) return; const s = stand(h).pr; s[art] = Math.min(1e6, (s[art] || 0) + 1); o.merken();
      for (const t of BAUM[h].teile) { const q = t.taste && PRUEFUNG[t.taste]; if (q && q.art === art && s[art] === q.n && !C.hat(t.id, h)) { banner('Prüfung geschafft', q.n + ' ' + q.text, t.name + (C.level(h).n >= (t.lv || 1) ? ' ist bereit' : ' ab Level ' + t.lv)); o.klang('level'); } }
    }
    C.ko = () => zaehle('ko'); C.auftrag = () => zaehle('auf');
    /* ---- Was fehlt noch? null = kaufbar ---- */
    C.darf = function (h, id) {
      const t = teil(h, id); if (!t) return 'gibt es nicht'; const s = stand(h).s, st = s[id] || 0; if (st >= (t.stufen || 1)) return 'voll'; const R = RANG[t.r || 1], lv = Math.max(R.l, t.lv || 1), drin = C.ausgegeben(h, t.z);
      if (drin < R.p) return 'erst ' + R.p + ' Punkte in ' + BAUM[h].zweige[t.z]; if (C.level(h).n < lv) return 'ab Level ' + lv; if (t.braucht && !s[t.braucht]) return 'braucht ' + teil(h, t.braucht).name;
      const q = C.pruefung(h, t); if (q && q.ist < q.n) return 'Prüfung läuft'; if (C.punkte(h) < (t.kosten || 1)) return 'zu wenig Punkte'; return null;
    };
    C.kaufe = function (h, id) { if (C.darf(h, id)) return false; const s = stand(h).s; s[id] = (s[id] || 0) + 1; C.zaehler.gekauft++; o.sofort(); C.anwenden(h); o.klang('kauf'); return true; };
    C.umlernen = function (h) { if (!C.ausgegeben(h)) return false; stand(h).s = {}; o.sofort(); C.anwenden(h); o.klang('kauf'); return true; };
    /* Werte an den Helden geben, Teile an die Figur bauen */
    C.anwenden = function (h) { h = h || o.jetzt(); const k = o.kraft(h); { const P = o.prog(), s = stand('haupt').s; P.skills = {}; for (const t of BAUM.haupt.teile) if (t.alt && s[t.id]) P.skills[t.id] = s[t.id]; } if (k && k.staerken) k.staerken((id) => C.hat(id, h)); if (o.umbau && h === o.jetzt()) o.umbau(h, (id) => C.hat(id, h)); };
    /* Schaden: hinein und hinaus */
    C.nimmt = function () { const h = o.jetzt(), je = { kobalt: ['panzer', .06], orkan: ['haerte', .05], sehne: ['leder', .05], basalt: ['dicht', .06], haupt: ['zaeh', .05] }[h]; let f = je ? 1 - je[1] * C.hat(je[0], h) : 1; const k = o.kraft(h); if (k && k.haut > 0) f *= .5; if (k && k.schwer) f *= .62; return f; };
    C.gibt = function (e, art) {
      const h = o.jetzt(), nah = (art === 'punch' || art === 'kick') && p.attack; let f = 1; if (h === 'kobalt') { if (e.markiert > o.zeit() && C.hat('analyse', h)) f *= 1.2; if (nah) f *= 1 + .08 * C.hat('faust', h); }
      else if (h === 'haupt') { if (nah) f *= 1 + .05 * C.hat('schlag', h); if (art === 'web') f *= 1 + .15 * C.hat('netz', h); if (C.hat('letzter', h) && e.hp < (e.hpMax || 100) * .33) f *= 1.25; } return f;
    };
    C.heil = () => (o.jetzt() === 'haupt' ? 1 + .3 * C.hat('atem', 'haupt') : 1);
    C.schwung = () => (o.jetzt() === 'haupt' ? 1 + .04 * C.hat('windschnitt', 'haupt') : 1);
    C.netzzeit = () => (o.jetzt() === 'haupt' ? 1 + .15 * C.hat('fest', 'haupt') : 1);
    /* Notreparatur */
    C.getroffen = function () { const h = o.jetzt(); if (h === 'kobalt' && C.hat('notfall', h) && p.hp > 0 && p.hp < o.hpMax() * .2 && !(cd.notfall > 0)) { cd.notfall = 90; p.hp = Math.min(o.hpMax(), p.hp + o.hpMax() * .4); p.iFrames = Math.max(p.iFrames || 0, 1.2); o.popup('Notreparatur!'); o.klang('kauf'); C.puls(p.pos, 5, 0x6fe0a0); C.zaehler.notfall++; }
      if (h === 'haupt' && C.hat('zweiteluft', h) && p.hp > 0 && p.hp < o.hpMax() * .2 && !(cd.zweiteluft > 0)) { cd.zweiteluft = 120; p.hp = Math.min(o.hpMax(), p.hp + o.hpMax() * .35); p.iFrames = Math.max(p.iFrames || 0, 1.0); o.popup('Zweite Luft!'); o.klang('kauf'); C.puls(p.pos, 5, 0x35e6dc); C.zaehler.notfall++; } };

    /* ================= Tasten 4, 5, 6 ================= */
    const DAUER = { drohne: 6, emp: 20, kernstrahl: 26, auge: 14, horcht: 16, haut: 28, spuersinn: 18, falle: 16 };
    C.module = (h) => (BAUM[h || o.jetzt()] || { teile: [] }).teile.filter((t) => t.taste);
    C.taste = function (n) {
      const h = o.jetzt(), t = C.module(h).find((q) => q.taste === n); if (!t) return false; if (!C.hat(t.id, h)) { const w = C.darf(h, t.id), q = C.pruefung(h, t); o.popup(t.name + ': ' + (!w ? 'freischalten mit K' : w === 'Prüfung läuft' ? q.text + ' ' + q.ist + '/' + q.n : w)); return true; }
      if (cd[t.id] > 0) { o.popup(t.name + ' lädt noch ' + Math.ceil(cd[t.id]) + ' s'); return true; } if (p.dead || o.gesperrt(t.id)) return true;
      const ok = EIGEN[t.id] ? EIGEN[t.id]() : o.kraft(h) && o.kraft(h).modul ? o.kraft(h).modul(t.id) : t.id === 'drohne'; if (ok) { cd[t.id] = DAUER[t.id] || 10; if (o.sag) o.sag(t.id); } return true;
    };
    /* Kleine Levelanzeige links unten: 0..1 bis zum naechsten Level */
    C.stufe = () => { const h = o.jetzt(); if (!BAUM[h]) return null; const L = C.level(h); return { n: L.n, v: L.von ? L.rest / L.von : 1, frei: C.punkte(h) }; };
    C.anzeige = () => C.module().filter((t) => C.hat(t.id)).map((t) => ({ k: String(t.taste), n: ({ drohne: 'Drohne', emp: 'Störimpuls', kernstrahl: 'Kernstrahl', auge: 'Sturmzug', haut: 'Donnerhaut', spuersinn: 'Spürsinn', falle: 'Netzfallen' })[t.id] || t.name, v: 1 - (cd[t.id] || 0) / (DAUER[t.id] || 10), zu: cd[t.id] > 0, an: o.laeuft(t.id) }));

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
        const je = C.hat('fallen2', 'haupt') ? 2 : 1; for (let i = -je; i <= je; i++) { const w = p.facing + i * .55, x = p.pos.x + Math.sin(w) * 3.4, z = p.pos.z + Math.cos(w) * 3.4, y = o.boden(x, z, p.pos.y + .6); if (Math.abs(y - p.pos.y) > 1.2) continue; const m = new T.Mesh(new T.PlaneGeometry(2.8, 2.8), fallenMat); m.rotation.set(-Math.PI / 2, 0, i * 1.3); m.position.set(x, y + .03, z); m.scale.setScalar(.05); g.add(m); fallen.push({ m, t: 60, auf: 0 }); }
        while (fallen.length > 6 * je) { const f = fallen.shift(); g.remove(f.m); } o.klang('netz'); return true;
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
      #koennen .zw{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:18px}#koennen .zw h3{display:flex;justify-content:space-between;margin:0 0 9px;font:700 15px system-ui,sans-serif;color:#dbe5f0}#koennen .zw h3 span{font-weight:600;font-size:12.5px;color:#8c9bae}
      #koennen .rang{margin:16px 0 8px;padding-top:8px;border-top:1px solid #243146;font:700 12px system-ui,sans-serif;color:#7d8da2}#koennen .rang.auf{color:var(--kf)}
      #koennen .t u{grid-column:1/-1;display:flex;gap:4px;text-decoration:none;margin:3px 0 1px}#koennen .t u i{width:22px;height:5px;border-radius:3px;background:#2a384e}#koennen .t u i.an{background:var(--kf)}
      #koennen .t s{grid-column:1/-1;text-decoration:none;font-size:12px;font-weight:600;color:#e7c27a;margin-top:3px}#koennen .t .pr{grid-column:1/-1;display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;margin-top:6px;font-size:12px;font-weight:600;color:#dbe5f0}#koennen .t .pr div{flex-basis:100%;height:5px;border-radius:3px;background:#2a384e;overflow:hidden}#koennen .t .pr i{display:block;height:100%;background:#e7c27a}#koennen .t .pr.ok i{background:var(--kf)}#koennen .t.kraft{border-left:3px solid var(--kf)}
      #koennen .fuss .kn{display:flex;gap:10px}#koennen .fuss button.leise{background:#1a2331;color:#c7d2df}
      #koennen .t{position:relative;display:grid;grid-template-columns:1fr auto;gap:3px 10px;width:100%;text-align:left;margin-bottom:10px;padding:11px 13px;border-radius:10px;border:1px solid #243146;background:#121b28;color:inherit;font:inherit;cursor:pointer}#koennen .t:hover:not(.zu):not(.voll){border-color:var(--kf);background:#172233}
      #koennen .t b{font:700 15px/1.25 system-ui,sans-serif}#koennen .t p{grid-column:1/-1;margin:2px 0 0;font-size:12.5px;line-height:1.42;color:#a8b5c5}#koennen .t em{font:700 12px/1.5 system-ui,sans-serif;color:var(--kf);white-space:nowrap}
      #koennen .t kbd{display:inline-block;min-width:19px;padding:0 4px;margin-right:7px;border-radius:4px;background:#e9eef4;color:#0b1018;font:800 12px/18px system-ui,sans-serif;text-align:center}
      #koennen .t.zu{cursor:default}#koennen .t.zu>:is(b,p,em,u){opacity:.55}#koennen .t.voll{border-color:var(--kf);background:color-mix(in srgb,var(--kf) 14%,#121b28);cursor:default}
      #koennen .fuss{position:sticky;bottom:-24px;background:#0d131d;padding:12px 0 14px;display:flex;justify-content:space-between;align-items:center;margin-top:6px;color:#8c9bae;font-size:13px}#koennen .fuss button{border:0;border-radius:8px;padding:10px 20px;background:#e9eef4;color:#0b1018;font:700 14px system-ui,sans-serif;cursor:pointer}
      #marken{position:fixed;left:50%;top:76px;transform:translateX(-50%);display:none;padding:7px 16px;border-radius:9px;background:rgba(8,12,19,.74);color:#e7edf5;font:600 14px/1.25 system-ui,sans-serif;text-align:center;zoom:var(--hudm,1)}#marken b{font-size:19px;color:#ffc23c}#marken span{display:block;font-weight:500;font-size:12.5px;color:#b8c4d3}
      #neuLevel{position:fixed;left:50%;top:15%;transform:translate(-50%,-12px);padding:14px 32px;border-radius:12px;background:rgba(8,12,19,.86);border-bottom:3px solid var(--held,#ffa63d);color:#eef3f8;text-align:center;opacity:0;transition:.35s;pointer-events:none;z-index:31;zoom:var(--hudm,1)}#neuLevel.da{opacity:1;transform:translate(-50%,0)}#neuLevel b{display:block;font:800 25px/1.2 system-ui,sans-serif}#neuLevel span{font-size:14px;color:#b8c4d3}`; document.head.appendChild(s);
    }
    let bn = null, bnT = 0; function banner(a, b, c) { if (o.meldung && o.meldung(a, b, c)) return; if (typeof document === 'undefined') return; stil(); if (!bn) { bn = document.createElement('div'); bn.id = 'neuLevel'; (document.getElementById('hud') || document.body).appendChild(bn); } bn.innerHTML = '<b>' + esc(a) + '</b><span>' + esc(b) + ' · ' + esc(c) + '</span>'; bn.classList.add('da'); bnT = 4.5; }
    function karte(h, t) {
      const st = C.hat(t.id, h), max = t.stufen || 1, warum = C.darf(h, t.id), voll = st >= max, k = t.kosten || 1, q = !voll && C.pruefung(h, t), hinweis = warum && !voll && warum !== 'zu wenig Punkte' && warum !== 'Prüfung läuft' ? warum : '';
      let punkte = ''; if (max > 1) { punkte = '<u>'; for (let i = 0; i < max; i++) punkte += '<i' + (i < st ? ' class="an"' : '') + '></i>'; punkte += '</u>'; }
      return '<button class="t' + (voll ? ' voll' : warum ? ' zu' : '') + (t.taste ? ' kraft' : '') + (t.braucht ? ' nach' : '') + '" data-t="' + t.id + '"' + (warum ? ' aria-disabled="true"' : '') + '><b>' + (t.taste ? '<kbd>' + t.taste + '</kbd>' : '') + esc(t.name) + '</b><em>' + (voll ? 'aktiv' : k + (k > 1 ? ' Punkte' : ' Punkt')) + '</em>' + punkte + '<p>' + esc(t.text) + '</p>' +
        (q ? '<div class="pr' + (q.ist >= q.n ? ' ok' : '') + '"><span>Prüfung: ' + q.n + ' ' + esc(q.text) + '</span><span>' + (q.ist >= q.n ? 'geschafft' : q.ist + '/' + q.n) + '</span><div><i style="width:' + (q.ist / q.n * 100).toFixed(0) + '%"></i></div></div>' : '') + (hinweis ? '<s>' + esc(hinweis) + '</s>' : '') + '</button>';
    }
    let sicher = 0;
    function male() {
      if (!feld) return; const B = BAUM[wer], L = C.level(wer), farbe = o.farbe(wer), frei = C.punkte(wer); feld.style.setProperty('--kf', farbe); let h = '<div class="kasten" role="dialog" aria-modal="true" aria-label="Fähigkeiten"><div class="wahl">';
      for (const id of ['haupt', 'kobalt', 'orkan', 'sehne', 'basalt']) h += '<button data-h="' + id + '" class="' + (id === wer ? 'an' : '') + '"' + (o.offenHeld(id) ? '' : ' disabled') + '>' + esc(o.name(id)) + ' · ' + C.level(id).n + '</button>';
      h += '</div><div class="kopf"><h2>' + esc(o.name(wer)) + '</h2><div class="lv">Level ' + L.n + ' von ' + HOECHST + (L.von ? ' · noch ' + (L.von - L.rest).toLocaleString('de-DE') + ' Erfahrung bis Level ' + (L.n + 1) : ' · höchstes Level') + '<div><i style="width:' + (L.von ? L.rest / L.von * 100 : 100).toFixed(1) + '%"></i></div></div><div class="pkt"><b>' + frei + '</b>' + (frei === 1 ? 'Punkt' : 'Punkte') + ' frei</div></div><div class="zw">';
      B.zweige.forEach((n, i) => {
        const drin = C.ausgegeben(wer, i); h += '<div><h3>' + esc(n) + '<span>' + drin + (drin === 1 ? ' Punkt' : ' Punkte') + '</span></h3>';
        for (let r = 1; r <= 4; r++) { const l = B.teile.filter((t) => t.z === i && (t.r || 1) === r); if (!l.length) continue; const R = RANG[r], auf = drin >= R.p && L.n >= R.l; if (r > 1) h += '<div class="rang' + (auf ? ' auf' : '') + '">Rang ' + r + (auf ? '' : ' · ' + [drin < R.p ? drin + '/' + R.p + ' Punkte' : '', L.n < R.l ? 'Level ' + R.l : ''].filter(Boolean).join(' · ')) + '</div>'; for (const t of l) h += karte(wer, t); }
        h += '</div>'; });
      h += '</div><div class="fuss"><span>Erfahrung gibt alles, was Punkte bringt. Ein guter Ruf gibt mehr davon.</span><span class="kn">' + (C.ausgegeben(wer) ? '<button class="leise" data-um>' + (sicher > 0 ? 'Wirklich alle Punkte zurück?' : 'Punkte neu verteilen') + '</button>' : '') + '<button data-zu>Weiterspielen (K)</button></span></div></div>'; feld.innerHTML = h;
    }
    C.zeige = function (an, h) {
      if (typeof document === 'undefined') return; stil(); if (!feld) { feld = document.createElement('div'); feld.id = 'koennen'; document.body.appendChild(feld);
        feld.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (!b) { if (e.target === feld) C.zeige(false); return; } if (b.dataset.zu !== undefined) return C.zeige(false); if (b.dataset.h) { wer = b.dataset.h; sicher = 0; return male(); } const r = feld.firstChild.scrollTop, neu = () => { male(); feld.firstChild.scrollTop = r; }; if (b.dataset.um !== undefined) { if (sicher > 0) { sicher = 0; C.umlernen(wer); } else sicher = 1; return neu(); } sicher = 0; if (b.dataset.t && C.kaufe(wer, b.dataset.t)) neu(); else if (b.dataset.t) o.klang('nein'); });
        document.addEventListener('keydown', (e) => { if (!offen) return; if (e.code === 'KeyK' || e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); C.zeige(false); } }, true); }
      if (an === offen) return; offen = an; if (an) { wer = h || (BAUM[o.jetzt()] ? o.jetzt() : 'haupt'); male(); } feld.style.display = an ? 'flex' : 'none'; o.pause(an);
    };
    C.istOffen = () => offen;

    /* ================= Je Bild ================= */
    let heldAlt = null, hinweisT = 14, kombo = 0, umT = 5;
    C.takt = function (dt) {
      for (const k in cd) if (cd[k] > 0) cd[k] = Math.max(0, cd[k] - dt); for (const r of ringe) { if (r.t >= 1) { r.m.visible = false; continue; } r.t = Math.min(1, r.t + dt / r.d); r.m.material.uniforms.t.value = r.t; }
      { const k = p.combo || 0; if (k >= 10 && kombo < 10) zaehle('kombo'); kombo = k; }
      if (C.umgestiegen && !o.ruhig() && (umT -= dt) <= 0) { C.umgestiegen = false; banner('Neuer Fähigkeitenbaum', 'Deine Erfahrung bleibt, alle Punkte sind zurück', 'K drücken und neu verteilen'); bnT = 9; hinweisT = 0; }
      const h = o.jetzt(); if (h !== heldAlt) { heldAlt = h; C.anwenden(h); hinweisT = 9; } if (bnT > 0 && (bnT -= dt) <= 0 && bn) bn.classList.remove('da');
      /* Einmal je Heldenwechsel daran erinnern, dass Punkte offen sind. */
      if (hinweisT > 0 && (hinweisT -= dt) <= 0 && BAUM[h] && C.punkte(h) > 0 && !o.ruhig()) banner(C.punkte(h) + (C.punkte(h) > 1 ? ' Punkte' : ' Punkt') + ' frei', o.name(h), 'K öffnet den Baum');
      fallenTakt(dt); markenTakt();
    };
    return C;
  };
})();
