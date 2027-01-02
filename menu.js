/* Shared desktop/touch menu; independent of WebGL and game state. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.WEB_HERO_MENU = factory(document);
})(typeof window === 'object' ? window : this, function (doc) {
  'use strict';
  const ids = ['controls', 'settings', 'fortschritt', 'mitwirkende'].filter(id => doc.getElementById(id));
  const overlay = doc.getElementById('overlay');
  let hooks = {}, previousFocus = null;
  const active = () => ids.find(id => doc.getElementById(id).style.display === 'flex');
  function closeAll() {
    for (const id of ids) doc.getElementById(id).style.display = 'none';
    overlay.inert = false;
    if (previousFocus && previousFocus.focus) previousFocus.focus();
  }
  function open(id) {
    if (!ids.includes(id)) return;
    previousFocus = doc.activeElement;
    for (const name of ids) doc.getElementById(name).style.display = name === id ? 'flex' : 'none';
    overlay.inert = true;
    if (hooks.pause) hooks.pause();
    if (id === 'fortschritt' && hooks.progress) hooks.progress();
    const panel = doc.getElementById(id);
    const first = panel.querySelector('[aria-selected=true]') || panel.querySelector('button, input, select');
    if (first) first.focus({ preventScroll: true });
    const box = panel.querySelector('.box'); if (box) box.scrollTop = 0;      // lange Tafeln beginnen oben
  }
  for (const button of doc.querySelectorAll('[data-menu]')) {
    button.addEventListener('click', () => open(button.dataset.menu));
  }
  for (const button of doc.querySelectorAll('[data-close]')) button.addEventListener('click', closeAll);
  const tabs = Array.from(doc.querySelectorAll('[data-tab]'));
  function selectTab(selected) {
    for (const tab of tabs) {
      const on = tab === selected;
      tab.setAttribute('aria-selected', String(on)); tab.tabIndex = on ? 0 : -1;
      doc.getElementById('panel-' + tab.dataset.tab).hidden = !on;
    }
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => { selectTab(tab); tab.focus(); });
    tab.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation();
      const index = tabs.indexOf(tab);
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1
        : (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      selectTab(tabs[next]); tabs[next].focus();
    });
  }
  if (tabs.length) selectTab(tabs[0]);
  doc.addEventListener('keydown', e => {
    const id = active();
    if (!id) return;
    if (e.code === 'Escape' || (id === 'fortschritt' && e.code === 'KeyP')) {
      e.preventDefault(); e.stopImmediatePropagation(); closeAll(); return;
    }
    if (e.key !== 'Tab') return;
    const elements = Array.from(doc.getElementById(id).querySelectorAll('button, input, select, a[href], [tabindex="0"]'))
      .filter(el => !el.disabled && el.tabIndex >= 0 && !el.closest('[hidden]'));
    const first = elements[0], last = elements[elements.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }, true);
  return { open, closeAll, isBlocking: () => !!active(), setHooks: value => { hooks = value; } };
});

/* Held und Eingabegerät sind unabhängig. Die Beschriftung der Aktionsknöpfe
   kommt aus derselben Quelle wie die Touch-Oberfläche. */
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const box = document.getElementById('heldLeisteAn');
  if (box) {
    try { box.checked = localStorage.getItem('city.fertigkeiten') === 'an'; } catch (_) {}
    box.addEventListener('change', () => {
      try { localStorage.setItem('city.fertigkeiten',box.checked ? 'an' : 'aus'); } catch (_) {}
    });
  }
  function liste(id, werte) {
    const feld = document.getElementById(id);
    if (!feld) return;
    feld.textContent = '';
    for (const [taste, aktion] of werte) {
      const row = document.createElement('div'), t = document.createElement('dt'), a = document.createElement('dd');
      t.textContent = taste; a.textContent = aktion;
      row.append(t,a); feld.append(row);
    }
  }
  window.CITY_BEFEHLE = (id, name, hilfe, n, module) => {
    const salto = id === 'haupt', bewegung = [], kampf = [];
    const titel = document.getElementById('heldTitel');
    if (!titel) return;
    titel.textContent = name;
    document.querySelectorAll('[data-salto]').forEach(x=>x.hidden=!salto);
    const moves = {
      basalt:'Säulen aus dem Boden treiben', sehne:'Rückwärtssalto mit Pfeilschuss',
      orkan:'Kettenblitze weiterleiten', kobalt:'Düsentritt mit Schub'
    };
    for (const eintrag of hilfe) {
      const [taste] = eintrag;
      if (taste==='4 5 6') continue;
      (/^(Leertaste|Shift|V$|W A S D|An der Wand)/.test(taste) ? bewegung : kampf).push(eintrag);
    }
    kampf.unshift(['Klick → A oder D + Klick','Nach dem ersten Treffer seitlich drücken und erneut schlagen. Weiterklicken für deine Spezialfolge. Ein Gegner in dieser Richtung hat Vorrang.']);
    if (!salto) {
      kampf.push(['Strg','Ausweichen'],['2 × Klick → F',moves[id] || 'Kombination abschließen']);
    }
    for (const m of module) kampf.push([m.k,m.n+(m.aktiv?'':' (im Fähigkeitenbaum)')+' · '+m.text]);
    const vier=module.find(m=>m.k==='4');
    liste('flugBefehle',bewegung);
    liste('heldBefehle',kampf);
    const fokus = [n.tFokusHeil,n.tFokusEnde,n.tFokusWelle], gross = (window.CITY_ENTFESSELT310?.NAME || {})[id] || 'der große Moment deines Helden';
    const befehl = (key, fallback) => hilfe.find(([a])=>a===key || a.startsWith(key+' ') || a.endsWith('/ '+key))?.[1] || fallback;
    const faehigkeiten = [
      ['LB / L1',n.tNetz,befehl('Q','Netzschuss auf das Ziel')],
      ['RB / R1',n.tZip,befehl('E','Zum Ziel ziehen')],
      ['R3',n.tWurf,befehl('G','Packen und werfen')],
      ['RT / R2',n.tSchwung,{haupt:'Zum Schwingen halten, beim Loslassen die Drehung wählen',kobalt:'Triebwerke in der Luft zuschalten',sehne:'Mit dem Seil die Höhe wechseln',basalt:'Gedrückt halten und für den Riesensprung loslassen',orkan:'Auf dem Wind reiten'}[id]],
      ['Steuerkreuz ↓',n.tKatapult,befehl('V','Halten zum Spannen und loslassen zum Start')]
    ].filter(x=>x[1] && x[1]!=='–');
    liste('padBefehle',[
      ['Sticks','Links bewegen, rechts die Kamera drehen. L3 zum Sprinten.'],
      ['X / □ → seitlich + X / □','Nach dem ersten Treffer den linken Stick zur Seite neigen und weiterschlagen.'],
      ['A / ✕','Springen'],['B / ○','Ausweichen'],['X / □',befehl('Klick',befehl('Linksklick','Schlagen'))],
      ['Y / △',befehl('F','Im Kampf treten').split(' / ')[0]],
      ['LT / L2',befehl('R','Aufwärtshaken').split(' / ').pop()],
      ...faehigkeiten.map(([taste,bez,aktion])=>[taste,bez+' · '+aktion]),
      ...(vier?[['L3 halten + LB / L1',vier.n+' · '+vier.text]]:[]),
      ['Steuerkreuz ← ↑ →',fokus.join(' · ')],
      ['Steuerkreuz → bei drei vollen Feldern','Entfesseln · '+gross],
      ['Großkampf','Im Pausenmenü starten, am Platz angekommen geht es los'],
      ['View / Share','Tippen: handeln und Fahrzeuge benutzen'],
      ['View / Share halten','Schnellwahl: A wechselt den Helden, B startet den Duo-Angriff, X verwandelt, Y öffnet den Fähigkeitenbaum, das Steuerkreuz Foto, Auftrag, Hilfe und Großkampf'],
      ['In Menüs','Steuerkreuz oder linker Stick wählt, A bestätigt, B schließt, LB und RB blättern, links und rechts stellt Regler'],
      ['Im Auto','Linker Stick lenkt, RT gibt Gas, LT bremst. A zieht die Handbremse, X hupt und B steigt aus.'],
      ['Menü / Options','Einstellungen öffnen oder den Vorspann überspringen']
    ]);
    const handy = [
      ['Stick links','Zum Laufen ziehen. Für den Sprint ganz auslenken.'],
      ['Rechts wischen','Kamera drehen'],
      ['Sprung · Rolle','Abspringen oder ausweichen'],
      ['Seitliche Folge','Nach einem Treffer den Stick seitlich halten und erneut auf Schlag tippen.'],
      ['Schlag',befehl('Klick',befehl('Linksklick','Für eine Schlagfolge mehrmals tippen'))],
      ['Tritt',befehl('F','Im Kampf treten').split(' / ')[0]],
      ['Haken',befehl('R','Aufwärtshaken').split(' / ').pop()],
      ...faehigkeiten.map(([,bez,aktion])=>[bez,aktion]),
      [n.tSymbiont,befehl('T','Verwandlung bei voller Ladung')],
      ['Fokus',fokus.join(' · ') + '. Die Tasten erscheinen, sobald du genug Fokus hast.'],
      ['Entfesseln',gross+'. Erscheint, sobald alle drei Felder voll sind.'],
      ['Großkampf','Im Pausenmenü starten, am Platz angekommen geht es los'],
      ...(vier?[[vier.n,vier.text+(vier.aktiv?'':' Die Taste erscheint nach dem Freischalten.')]]:[]),
      ['Wechsel · Duo','Partner einwechseln oder bei vollem Balken zu zweit angreifen'],
      ['Handeln','In der Nähe ansprechen, einsteigen oder absteigen. Zum Fahren den Stick ziehen.']
    ];
    if (id==='basalt'||id==='kobalt') handy.push([id==='basalt'?'Berg':'Bollwerk',befehl('B','Form wechseln')]);
    liste('handyBefehle',handy);
    const kurz=document.getElementById('thilfeListe');
    if(kurz) {
      const dl=document.createElement('dl');dl.className='key-list';dl.id='kurzBefehle';kurz.replaceChildren(dl);
      liste('kurzBefehle',handy);
    }
  };
}

