/* ======================= Vorspann =======================
   Nur der Absprung und der Schwung stammen aus der Spielaufnahme.
   Regie und Figuren folgen danach derselben Uhr wie das Bahnsteig-Set.
   Eingabesperre, Balken und Untertitel kommen von film.js.
   window.CITY_INTRO(THREE, o) -> { laden(), bereit(), start(fertig), an, ... }
   Das Drehbuch steht in introbuch.js. */
(function () {
  'use strict';
  window.CITY_INTRO = function (T, o) {
    const S = { an: null, zaehler: { gezeigt: 0, uebersprungen: 0 } }, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, weich = (x) => { x = klemm(x, 0, 1); return x * x * (3 - 2 * x); }, zu = () => Math.random() * 2 - 1, X = o.SFX;

    /* ---------- Mitschnitte ---------- */
    let paket = null, laedt = null, geladen = false;
    S.lese = function (buf) {
      const n = new DataView(buf).getUint32(0, true), K = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), ab = 4 + n + (4 - (4 + n) % 4) % 4; for (const N of Object.values(K.nimm)) for (const f of Object.values(N.figs)) {
        const b = ab + N.ab; f.O = new Float32Array(buf, b + f.ort, N.n * 3); f.D = new Int16Array(buf, b + f.dreh, N.n * 4); f.H = new Float32Array(buf, b + f.huefte, N.n * 3); f.Q = f.q.map(([name, p]) => [name, new Int16Array(buf, b + p, N.n * 4)]);
      } return paket = K;
    };
    S.laden = () => laedt || (laedt = Promise.all([fetch(o.datei).then((r) => { if (!r.ok) throw new Error('intro ' + r.status); return r.arrayBuffer(); }).then(S.lese), Promise.resolve(o.figurenLaden()),o.filmTon?.()]).then(() => geladen=true).catch((e) => { console.warn('Vorspann nicht geladen', e && e.message); laedt = null; return false; }));
    S.bereit = () => geladen && !!paket && o.figurenDa(); S.paket = () => paket;
    const at = (a, i, k, n) => a[klemm(i, 0, n - 1) * k], qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion();
    /* Ort einer Figur im Mitschnitt, tief = nur der Punkt am Boden */
    function ort(N, f, t, v) { const x = klemm(t * N.fps, 0, N.n - 1.001), i = Math.floor(x), u = x - i, O = f.O; return v.set(O[i * 3] + (O[i * 3 + 3] - O[i * 3]) * u, O[i * 3 + 1] + (O[i * 3 + 4] - O[i * 3 + 1]) * u, O[i * 3 + 2] + (O[i * 3 + 5] - O[i * 3 + 2]) * u); }
    const ruhig = V(), w_ = V(); function ruhigerOrt(N, f, t, breit, v) { v.set(0, 0, 0); for (let i = -4; i <= 4; i++) v.add(ort(N, f, t + i / 4 * breit, w_)); return v.multiplyScalar(1 / 9); }
    /* Haltung einer Figur zur Zeit t setzen */
    function setze(v, N, f, t) {
      const x = klemm(t * N.fps, 0, N.n - 1.001), i = Math.floor(x), u = x - i, r = v.root, m = v.introKn || (v.introKn = new Map()); if (!m.size) r.traverse((b) => { if (b.isBone && !m.has(b.name)) m.set(b.name, b); });
      const lies = (D, q) => { const a = i * 4; qa.set(D[a], D[a + 1], D[a + 2], D[a + 3]).normalize(); qb.set(D[a + 4], D[a + 5], D[a + 6], D[a + 7]).normalize(); if (f === N.figs.salto && i>0 && i+2<N.n) {
          // Der Nachbarfilter bleibt an Bildgrenzen stetig und behält die Trefferzeit.
          qc.fromArray(D,a-4).normalize().slerp(qb,.5);
          q.copy(qa).slerp(qc,.22);
          qc.fromArray(D,a+8).normalize().slerp(qa,.5);
          q.slerp(qb.slerp(qc,.22),u);
        } else q.copy(qa).slerp(qb, u); };
      ort(N, f, t, r.position); lies(f.D, r.quaternion); const h = v.knochen.hips, H = f.H, a = i * 3; h.position.set(H[a] + (H[a + 3] - H[a]) * u, H[a + 1] + (H[a + 4] - H[a + 1]) * u, H[a + 2] + (H[a + 5] - H[a + 2]) * u);
      if (v.introFest !== f) { v.introFest = f; for (const [n, q] of Object.entries(f.fest)) { const b = m.get(n); if (b) b.quaternion.set(q[0], q[1], q[2], q[3]); } } for (const [n, D] of f.Q) { const b = m.get(n); if (b) lies(D, b.quaternion); }
      r.visible = !f.da || f.da[Math.min(N.n - 1, Math.round(x))] === '1'; r.updateMatrixWorld(true);
    }

    /* ---------- Feuer, Licht und Faeden, die nur der Film braucht ---------- */
    const g = new T.Group(); g.name = 'Vorspann'; let flammen = null, strahlen = [], faeden = [];
    function feuerBauen() {
      if (flammen) return; const geo = new T.CylinderGeometry(.035, 1, 1, 12, 6, true); geo.translate(0, .5, 0); const P = geo.attributes.position, C = new Float32Array(P.count * 3), c = new T.Color(); for (let i = 0; i < P.count; i++) { const u = klemm(P.getY(i), 0, 1); c.setRGB(.86 - .76*u, .97 - .5*u, 1).multiplyScalar(Math.pow(1 - u, 1.3)); C.set([c.r, c.g, c.b], i * 3); } geo.setAttribute('color', new T.BufferAttribute(C, 3));
      const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }); flammen = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; g.add(m); flammen.push(m); }
      const zyl = new T.CylinderGeometry(1, 1, 1, 7, 1, true); for (let i = 0; i < 6; i++) { const m = new T.Mesh(zyl, new T.MeshBasicMaterial({ color: 0xffb45c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; g.add(m); strahlen.push({ m, t: 0 }); }
      const fm = new T.MeshBasicMaterial({ color: 0xe9f2ff, transparent: true, opacity: .92 }); for (let i = 0; i < 4; i++) { const m = new T.Mesh(zyl, fm); m.frustumCulled = false; m.visible = false; g.add(m); faeden.push({ m, t: 0, gewebe:window.CITY_GEFLECHT?.(T,g) }); }
    }
    const hoch = V(0, 1, 0), d_ = V(), e_ = V(), f_ = V(); function legStab(m, a, b, dick) { d_.subVectors(b, a); const l = d_.length() || .01; m.position.copy(a).addScaledVector(d_, .5); m.quaternion.setFromUnitVectors(hoch, d_.multiplyScalar(1 / l)); m.scale.set(dick, l, dick); }
    const kn = (v, n) => v.knochen[n].getWorldPosition(V());
    function brennt(v, s, zeit, boden) {
      const K=v.knochen;
      for(let j=0;j<6;j++){
        const m=flammen[j], seite=j%2?'right':'left', hand=j>=4, kern=j>=2 && !hand;
        const b=K[seite+(hand?'hand':'foot')];
        m.visible=false; if(!b || !v.root.visible || s<.03 || (hand && s<.7)) continue;
        b.getWorldPosition(m.position);
        if (!hand && K[seite+'toebase']) m.position.lerp(K[seite+'toebase'].getWorldPosition(e_),.32);
        m.position.y-=hand?.02:.065;
        const f=hand?.28:kern?.58:1, puls=.95+.05*Math.sin(zeit*47+j%2*2);
        const len=Math.min(f*s*puls,Math.max(0,m.position.y-boden-.035));
        if(len<.02)continue;
        d_.set((j%2?-1:1)*(hand?.21:.045),-1,-.09).normalize();
        m.quaternion.setFromUnitVectors(hoch,d_);
        const rad=(hand?.034:kern?.047:.099)*Math.min(1,s*1.6);
        m.scale.set(rad,len,rad);m.visible=true;
      }
    }
    S.strahl = (a, b, dick) => { const q = strahlen.find((s) => s.t <= 0) || strahlen[0]; legStab(q.m, a, b, dick); q.d = dick; q.t = .15; q.m.visible = true; };

    /* ---------- Ablauf ---------- */
    const FIG = ['salto', 'kobalt', 'orkan', 'sehne', 'basalt', 'mira'];
    S.moeglich = () => S.bereit() && !S.an && o.film() && !o.film().an;
    // Der Mitschnitt kennt nur die Stadt bei der Aufnahme. Den Dachabschluss
    // auf den entsprechenden Turm der aktuellen Stadt setzen, bei jedem Start.
    function dachBauen(x, z, y, start) {
      const haus = o.dach(x, z, y);
      if (!haus) return null;
      const g = new T.Group(), box = new T.BoxGeometry(1,1,1), mats = new Map();
      const breite = haus.w, tiefe = haus.d, rand = tiefe/2;
      function teil(px,py,pz,w,h,d,f) {
        if (!mats.has(f)) mats.set(f, new T.MeshStandardMaterial({color:f,roughness:.72}));
        const m = new T.Mesh(box,mats.get(f)); m.scale.set(w,h,d); m.position.set(px,py,pz); g.add(m);
      }
      teil(0,-haus.hub/2-.05,0,breite,haus.hub-.06,tiefe,0x354153);   // unter der Dachplatte, sonst flimmern beide ineinander
      teil(0,-.21,0,breite+.1,.32,tiefe+.1,0x1b2535);
      teil(0,-.05,0,breite+.24,.10,tiefe+.24,0x5b6876);
      for (let j=-rand+1.6;j<rand-.35;j+=1.6) teil(0,.001,j,breite,.003,.018,0x48515f);
      teil(0,-.2,rand+.054,breite,.038,.014,0xd18c45);
      teil(0,.006,rand-.23,breite,.012,.055,0xe7be73);
      for(let j=0;j<4;j++) teil(-breite/2+.24,.12+j*.14,0,.16,.08,tiefe,0x344256);
      // Kleiner weicher Kontaktschatten unter den Schuhen, auch ohne Schattenkarte.
      const flaeche=document.createElement('canvas');flaeche.width=flaeche.height=96;
      const ctx=flaeche.getContext('2d'),verlauf=ctx.createRadialGradient(48,48,3,48,48,47);
      verlauf.addColorStop(0,'rgba(4,8,18,.82)');verlauf.addColorStop(.42,'rgba(6,11,26,.42)');verlauf.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=verlauf;ctx.fillRect(0,0,96,96);
      const textur=new T.CanvasTexture(flaeche),plane=new T.PlaneGeometry(1.48,.95);
      const schwarz=new T.MeshBasicMaterial({map:textur,transparent:true,depthWrite:false}),flecke=[];
      for(let j=0;j<5;j++){const m=new T.Mesh(plane,schwarz);m.rotation.x=-Math.PI/2;m.visible=false;g.add(m);flecke.push(m)}
      g.position.set(haus.x,haus.y,haus.z); o.szene.add(g); g.visible=false;
      return {g, flecke, verschiebung: V(haus.x-x,haus.y-y,haus.z-z+(start ? rand-1.72 : 0)),
        weg(){textur.dispose();plane.dispose();schwarz.dispose();o.szene.remove(g);box.dispose();for(const m of mats.values())m.dispose()}};
    }
    function filmDach(A,Z) {
      const s=Z.spuren && Z.spuren[0], a=Z.bahn ? null : Z.stellt, team=a && a.orkan && Z.stadt && Z.stadt[1]>40;
      const start=a && a.salto && Z.stadt && Z.stadt[1]>40 && !team;
      const sprung=s && s.nimm==='T1', bogen=a && a.sehne && !team && Z.stadt && Z.stadt[1]>20;
      const d=team || start || sprung ? A.turm : bogen ? A.wache : null;
      if (A.turm) A.turm.g.visible=d===A.turm;
      if (A.wache) A.wache.g.visible=d===A.wache;
      A.delta.set(0,0,0); if (!d) return;
      A.delta.copy(d.verschiebung);
      if(team) A.delta.add(A.reihe);
      if(sprung) A.delta.multiplyScalar(1-weich((nimmZeit(A,Z,s)-5.33)/2.85));
      A.boden = d.g.position.y;
    }
    function fusspunkt(v,y,anteil) {
      const B=v.knochen;let tief=Infinity;
      for(const s of ['left','right']){
        if(B[s+'foot']) tief=Math.min(tief,B[s+'foot'].getWorldPosition(d_).y-.096);
        if(B[s+'toebase']) tief=Math.min(tief,B[s+'toebase'].getWorldPosition(d_).y-.029);
      }
      if(Number.isFinite(tief)){v.root.position.y+=(y-tief)*anteil;v.root.updateMatrixWorld(true)}
    }
    S.start = function (fertig) {
      if (!S.moeglich()) return false; feuerBauen(); const B = window.CITY_INTROBUCH(T, { V, klemm, weich, zu, paket }), F_ = S.an = { I: S, B, t: 0, i: -1, figs: {}, extra: {}, war: o.merke(), fertig, takt: 0, evZeiger: new Map(), ei: 0, kp: V(), kz: V(), fov: 50, dunkel: 1 };
      F_.turm=dachBauen(-140.95,-88,54.41,true);
      F_.set=B.aufbau(o);
      for(const f of faeden) f.t=0; F_.delta=V();
      F_.reihe=F_.turm ? F_.turm.g.position.clone().sub(V(-143,54.41,-97)).sub(F_.turm.verschiebung) : V();
      for (const n of FIG) { const v = o.figur(n); if (v) F_.figs[n] = v; } for (const [n, art] of Object.entries(B.ganoven)) { const v = o.ganove(art); if (v) F_.figs[n] = v; } o.szene.add(g); o.zeit(B.uhr); o.buehne(true); S.zaehler.gezeigt++;
      const ok = o.film().fremd({ dauer: B.dauer, weich: false, text: B.text, titel: B.titel || [], schritt, pose(v) { v.root.visible = false; }, takt, kamera, ende }); if (!ok) { raeum(); return false; } return true;
    };
    const jetzt = () => { const B = S.an.B; let i = Math.max(0, S.an.i); while (i < B.szenen.length - 1 && S.an.t >= B.szenen[i + 1].ab) i++; return i; };
    // Die Filmkulisse ist unabhängig von der laufenden U-Bahn.
    function schritt(dt, F) { const A = S.an; if (!A) return; A.t = F.t; const i = jetzt(), Z = A.B.szenen[i]; if (i !== A.i) { A.i = i; A.Z = Z; A.schnitt = true; A.evZeiger.clear(); } filmDach(A,Z);
      const u = subjekt(A, Z); if (u) o.spielerNach(u.add(A.delta)); if (A.B.uhrTakt) o.zeit(A.B.uhrTakt(A.t)); }
    /* Woran sich die Stadt orientiert (Nahbereich, Verkehr): der Held der Einstellung */
    function subjekt(A, Z) { if (Z.stadt) return ruhig.set(Z.stadt[0], Z.stadt[1], Z.stadt[2]); for (const s of Z.spuren || []) { const N = paket.nimm[s.nimm], n = s.fig[0]; if (N && N.figs[n]) return ort(N, N.figs[n], nimmZeit(A, Z, s), ruhig); } return null; }
    const nimmZeit = (A, Z, s) => { const t = A.t - Z.ab; let z = s.von + t * (s.rate || 1); if (s.tempo) { z = s.von; for (let i = 0; i < s.tempo.length; i++) { const [a, r] = s.tempo[i], b = i + 1 < s.tempo.length ? s.tempo[i + 1][0] : 1e9; if (t > a) z += (Math.min(t, b) - a) * r; } } return z; };
    function takt(dt, F, leute, wagen) {
      const A = S.an; if (!A || !A.Z) return; const Z = A.Z, zeigt = new Set(); A.netz=null; A.takt += dt; for (const n of FIG) if (!A.figs[n]) { const v = o.figur(n); if (v) A.figs[n] = v; } for (const v of Object.values(A.figs)) v.brennt = 0;
      for (const s of Z.spuren || []) {
        const N = paket.nimm[s.nimm]; if (!N) continue; const t = nimmZeit(A, Z, s); for (const n of s.fig) { const v = A.figs[(s.als && s.als[n]) || n], f = N.figs[n]; if (!v || !f) continue; setze(v, N, f, t); if (s.versatz) { v.root.position.add(d_.set(...s.versatz)); v.root.updateMatrixWorld(true); } 
        if (s.nimm==='T1') {
          v.root.position.add(A.delta); v.root.updateMatrixWorld(true);
          if(A.turm && t<5.4)fusspunkt(v,A.boden,1-weich((t-5.22)/.18));
        } zeigt.add(v); }
        /* Funken, Staub und Klang aus dem Mitschnitt */
        const alt = A.evZeiger.has(s) ? A.evZeiger.get(s) : t - .001; A.evZeiger.set(s, t); if (!s.stumm) for (const e of N.ev) if (e[0] > alt && e[0] <= t) geschieht(e, s);
        const st = N.strang && N.strang[klemm(Math.round(t * N.fps), 0, N.n - 1)]; if (st && s.fig.includes('salto')) { A.figs.salto.handForm?.(st[0],'seil',null,null,.96); const v=A.figs.salto; v.root.updateMatrixWorld(true);
          const h = kn(v, st[0] === 'L' ? 'lefthand' : 'righthand');
          if(v.netzGriff) h.lerp(v.netzGriff(st[0],V()),weich(klemm((st[4]-.74)/.26,0,1))); A.netz = [h, h.clone().lerp(e_.set(st[1], st[2], st[3]), st[4])]; }
      }
      for (const [n, h] of Object.entries(Z.stellt || {})) { const v = A.figs[n]; if (!v) continue; h(v, A.t - Z.ab, A);
        if(A.delta.lengthSq()>0){v.root.position.add(A.delta);v.root.updateMatrixWorld(true);fusspunkt(v,A.boden,1)}
        zeigt.add(v); }
      A.set.bild(A,zeigt);
      const deck = A.turm?.g.visible ? A.turm : A.wache?.g.visible ? A.wache : null;
      if(deck){
        let j=0;
        for(const m of deck.flecke)m.visible=false;
        for(const v of zeigt){
          if(!v.root.visible||j>=deck.flecke.length||!v.knochen.hips)continue;
          const m=deck.flecke[j++], ort=v.knochen.hips.getWorldPosition(d_);
          m.position.copy(ort).sub(deck.g.position);
          m.visible=m.position.y>0 && m.position.y<1.6 && Math.abs(m.position.z)<deck.g.children[0].scale.z/2-.4;
          m.position.y=.008;
        }
      }
      if (o.held) { o.held.speer(Z.speer && zeigt.has(A.figs.orkan) ? A.figs.orkan : null, A.t - Z.ab); o.held.bogen(dt, A.figs.sehne, Z.bogen && zeigt.has(A.figs.sehne) ? Z.bogen(A.t - Z.ab) : null); }
      for (const v of Object.values(A.figs)) if (!zeigt.has(v)) v.root.visible = false;
      A.set.nachPose(A);
      const q0 = A.alt === undefined ? -1 : A.alt; A.alt = A.t; for (const e of A.B.ereignis) if (e[0] > q0 && e[0] <= A.t) e[1](S, A, o, X);
      const fl = A.figs.kobalt, br = Z.brennt === undefined ? 0 : typeof Z.brennt === 'function' ? Z.brennt(A.t - Z.ab) : Z.brennt; if (fl) brennt(fl, zeigt.has(fl) ? br : 0, A.takt,Z.bahn?A.B.hoehe:0);
      for (const q of strahlen) if (q.t > 0) { q.t -= dt; const u = Math.max(0, q.t / .15); q.m.material.opacity = u; q.m.scale.x = q.m.scale.z = q.d * (.4 + .6 * u); if (q.t <= 0) q.m.visible = false; }
      for (let i=0;i<faeden.length;i++) {
        const q=faeden[i], enden=i ? ((q.t-=dt)>0 && q.f ? q.f() : null) : A.netz;
        q.m.visible=!!enden;
        if(enden){legStab(q.m,enden[0],enden[1],.008); q.gewebe?.stelle(...enden);}
        else if(q.gewebe) q.gewebe.m.visible=false;
      }
      if (Z.platz !== 0 && leute) { const c0 = Z.platz || A.B.platz, r = Z.radius || A.B.radius; for (const c of leute) if (c.visual && c.visual.root.visible && Math.hypot(c.pos.x - c0[0], c.pos.z - c0[2]) < r) { c.visual.root.visible = false; if (c.zeichen) c.zeichen.visible = false; } for (const c of wagen || []) if (c.mesh && c.mesh.visible && Math.hypot(c.mesh.position.x - c0[0], c.mesh.position.z - c0[2]) < r + 3) c.mesh.visible = false; }
      if (A.B.blende) o.dunkel(Math.max(A.B.blende(A.t),weich(1-(A.B.dauer-A.t)/.26))); if (o.logo) o.logo(A.t - A.B.logoAb, A.B.dauer - A.t);
    }
    /* Ein Faden zwischen zwei Punkten, der eine Weile haelt */
    S.faden = (f, t) => { const q = faeden.slice(1).find((x) => x.t <= 0) || faeden[1]; q.f = f; q.t = t; q.m.visible = true; };
    function geschieht(e, s) {
      const [, was, a] = e, w = (x) => { if (x && x.v) { const v = V(x.v[0], x.v[1], x.v[2]); if (s.versatz) v.add(d_.set(...s.versatz)); return v; } return x === null ? undefined : x; };
      if (was.startsWith('sfx.')) { const n = was.slice(4); if (typeof X[n] === 'function' && !/schritt|musik|init/i.test(n)) X[n](...a.map(w)); return; }
      const f = o.wirkung[was]; if (f) f(...a.map(w));
    }

    /* ---------- Kamera ---------- */
    const M = new T.Matrix4(), kp = V(), kz = V(), vor = V(), quer = V(), m1 = V(), m2 = V();
    const misch = (a, b, u) => a.map((x, i) => x + ((b || a)[i] - x) * u);
    function kamera(cam, begrenze, dt, F) {
      const A = S.an; if (!A || !A.Z) return; const Z = A.Z, K = Z.kamera, bis = Z.bis, u0 = klemm((A.t - Z.ab) / (bis - Z.ab), 0, 1), u = K.linear || K.fahrt190==='zug' ? u0 :
        K.fahrt190==='ruhe' ? u0*(.22+.78*u0*(3-2*u0)) :
        K.fahrt190==='impuls' ? u0*(1.16-.16*u0)+.16*u0*(1-u0)*(2*u0-1) :
        u0 * (2 - u0) * .55 + u0 * .45;
      if (K.art === 'fest') { kp.set(...misch(K.von, K.bis, u)); kz.set(...misch(K.auf, K.aufBis, u)); }
      else if (K.art === 'folgt' || K.art === 'schaut') {
        const s = Z.spuren[K.spur || 0], N = paket.nimm[s.nimm], f = N.figs[K.fig || s.fig[0]], t = nimmZeit(A, Z, s), br = K.breit || .28; ruhigerOrt(N, f, t, br, m1); if (s.versatz) m1.add(d_.set(...s.versatz));
        if (K.richtung !== undefined) vor.set(Math.sin(K.richtung), 0, Math.cos(K.richtung)); else { ruhigerOrt(N, f, t + .5, .5, m2); vor.copy(m2); ruhigerOrt(N, f, t - .5, .5, m2); vor.sub(m2).setY(0); if (vor.lengthSq() < .01) vor.set(0, 0, 1); vor.normalize(); } quer.set(vor.z, 0, -vor.x);
        const q = K.ab ? misch(K.ab, K.abBis, u) : null, z = misch(K.auf || [0, 0, 1.1], K.aufBis || K.auf, u); if (K.art === 'folgt') kp.copy(m1).addScaledVector(vor, q[0]).addScaledVector(quer, q[1]).setY(m1.y + q[2]); else kp.set(...misch(K.von, K.bis, u)); kz.copy(m1).addScaledVector(vor, z[0]).addScaledVector(quer, z[1]); kz.y = m1.y + z[2];
      } else if (K.art === 'dreht') { const c = misch(K.um, K.umBis, u), w = K.w[0] + (K.w[1] - K.w[0]) * u, r = K.r[0] + (K.r[1] - K.r[0]) * u, h = K.h[0] + (K.h[1] - K.h[0]) * u; kp.set(c[0] + Math.sin(w) * r, c[1] + h, c[2] + Math.cos(w) * r); const z = misch(K.auf || [0, 0, 0], K.aufBis || K.auf, u); kz.set(c[0] + z[0], c[1] + z[1], c[2] + z[2]); }
      if(Z.bahn){
        const b=K.bogenfahrt;
        if(b)kp.addScaledVector(quer.set(...b),Math.sin(Math.PI*u));
        // Ease into the driver's reaction, swing around the spear and settle at the reunion.
        const arc=Math.sin(Math.PI*u)**2;
        if(Z.ab===5.1){
          // Vom Bremshebel zu den Augen. Endwerte bleiben am Schnitt stabil.
          kp.lerp(kz,.122*arc);kp.z+=.104*arc;
          kz.y+=.048*arc;kz.x-=.046*arc;
        }
        if(Z.ab===1.26){kp.y+=.39*arc;kp.z+=.79*arc;kz.y+=.09*arc}
        if(Z.ab===0){kp.y+=4.2*arc;kp.z-=3.4*arc;kp.x+=3.1*arc}
        if(Z.ab===22.44){kp.x+=.37*arc;kp.z-=.44*arc}
        if(Z.ab===34.11){kp.z+=1.63*arc;kp.y-=1.04*arc;kp.x+=.51*arc}
        if(Z.ab===43.34){kp.y-=.31*arc;kp.z+=.58*arc}
        if(Z.ab===61.91){kp.z+=.32*arc;kp.x-=.37*arc}
        if(Z.ab===29){kp.z-=.09*arc;kz.y+=.075*arc}
        if(Z.ab===35.77){kp.z+=.51*arc;kp.y-=.24*arc}
        if(Z.ab===56.53){kp.lerp(kz,.083*arc);kz.y+=.035*arc}
        if(K.pfeil && A.set.pfeil.visible){
          kp.add(A.set.pfeil.position);kz.add(A.set.pfeil.position);
        }
        kp.y+=A.B.hoehe;kz.y+=A.B.hoehe;
      }
      // Kamera und Blickpunkt fahren mit demselben Wagen mit.
      if(Z.fahrt){const [x,z]=Z.fahrt(A.t);kp.x+=x;kz.x+=x;kp.z+=z;kz.z+=z;}
      kp.add(A.delta); kz.add(A.delta);
      if(Z.bahn && A.set.kino) A.set.kino.fokus.copy(kz);
      if (K.eng) begrenze(kz.clone(), kp);
      if (!Z.zug && kp.y < 4 && o.boden) { const y = o.boden(kp.x, kp.z, 2) + .22; if (kp.y < y) kp.y = y; }
      const ha = (K.hand === undefined ? .4 : K.hand) * .016 * (o.impuls?.()??1), hz = kp.distanceTo(kz); A.uhr = (A.uhr || 0) + Math.min(dt, .1); const q = A.uhr; kz.x += (Math.sin(q * 2.3) + .6 * Math.sin(q * 5.1 + 1)) * ha * hz * .35; kz.y += (Math.sin(q * 2.9 + 2) + .6 * Math.sin(q * 6.3)) * ha * hz * .35; kz.z += (Math.sin(q * 2.1 + 4) + .6 * Math.sin(q * 4.7 + 2)) * ha * hz * .35;
      const s = o.wackeln()*(o.impuls?.()??1); if (Z.bahn && o.impuls?.()!==0) {
        // Kurzer Rückstoß mit gedämpfter Rückkehr. Gleiche Bahn bei jeder Bildrate.
        for(const hit of [21.105,23.41,35.86,38.17,45.03,47.87,52.53]){
          const d=A.t-hit;
          if(d>=0&&d<.48) {
            const a=(o.impuls?.()??1)*Math.sin(25*d)*Math.exp(-9*d);
            const kraft=K.fahrt190==='ruhe'?.18:1;
            kp.addScaledVector(m1.subVectors(kp,kz).clampLength(0,4.5),.091*a*kraft);kp.y+=.058*a*kraft;
          }
        }
      } else if (s > 0) { kp.x += zu() * s * .2; kp.y += zu() * s * .2; kp.z += zu() * s * .2; }
      cam.position.copy(kp); M.lookAt(kp, kz, hoch); cam.quaternion.setFromRotationMatrix(M); A.fov = K.fov[0] + ((K.fov[1] === undefined ? K.fov[0] : K.fov[1]) - K.fov[0]) * u; // Die beiden Zugspitzen müssen auch auf 16:9 gleichzeitig sichtbar sein.
      if(K.breite && cam.aspect>0){
        const winkel=Math.tan(A.fov*Math.PI/360)*Math.max(1,K.breite/cam.aspect);
        A.fov=Math.min(101,360/Math.PI*Math.atan(winkel));
      }
      cam.fov = A.fov; if (K.roll) cam.rotateZ((K.roll[0] + (K.roll[1] - K.roll[0]) * u)*(o.impuls?.()??1)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      if (A.schnitt) { A.schnitt = false; A.neu = true; o.film().lichtWahl(F, Z.licht || null, kp.clone(), kz.clone()); }
      const L = o.linse; if (L) { const b = K.bl === undefined ? 0 : K.bl; L.an = b > 0 ? 1 : 0; if (b > 0) { let d = hz; if (K.fokus) { const v = A.figs[K.fokus]; if (v) { f_.set(0, 0, -1).applyQuaternion(cam.quaternion); d = kn(v, 'head').sub(cam.position).dot(f_); } } d = Math.max(.4, d); L.fokus = A.neu ? d : L.fokus + (d - L.fokus) * .3; L.staerke = 1.3; L.rand = .10 + .10 * (1 - b); L.blende = .0055 + .0095 * b; } else L.staerke = 0; A.neu = false; }
    }
    function raeum() { const A = S.an; if (!A) return; A.set?.weg(); A.turm?.weg(); A.wache?.weg(); for (const [n, v] of Object.entries(A.figs)) { v.introFest = null; if (FIG.includes(n)) { v.root.visible = false; o.figurFrei(n, v); } else o.ganoveWeg(v); } for (const m of flammen || []) m.visible = false; for (const q of strahlen) { q.t = 0; q.m.visible = false; } for (const q of faeden) { q.t = 0; q.m.visible = false; if(q.gewebe) q.gewebe.m.visible=false; } if (g.parent) g.parent.remove(g); if (o.dunkel) o.dunkel(0); if (o.logo) o.logo(-1, 9); if (o.held) { o.held.speer(null); o.held.bogen(.016, A.figs.sehne, null); } o.buehne(false); S.an = null; }
    function ende(frueh) { const A = S.an; if (!A) return; if (frueh) S.zaehler.uebersprungen++; o.film().aus=null; const w = A.war, f = A.fertig; raeum(); if (f) f({ frueh, war: w }); }
    return S;
  };
})();
