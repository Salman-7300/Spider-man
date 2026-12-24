/* ======================= Was ein Wagen umfaehrt =======================
   Laternen, Ampeln, Poller, Muelleimer, Baenke, Kuebel und lose Tonnen.
   Die festen Moebel stehen als Instanzen in Feldern (game.js,
   MOEBEL_FELDER). Trifft sie ein Wagen, verschwindet die eine Instanz und
   an ihrer Stelle kippt oder fliegt ein eigener Koerper. Ist der Held weit
   weg, steht alles wieder.
   window.CITY_KIPPEN(THREE, o) -> { fahre, takt, liste } */
(function () {
  'use strict';
  window.CITY_KIPPEN = function (T, o) {
    const klemm = (x, a, b) => x < a ? a : x > b ? b : x, Z = 8, gitter = new Map(), liegt = []; let felderN = 0;
    const NEIN = /Baum|Laub|Staemme|scheibe|Radbuegel|Kiosk|Imbiss|Park|Saecke/i;
    const key = (x, z) => Math.floor(x / Z) + ',' + Math.floor(z / Z);
    /* Felder kommen erst nach und nach an (Modelle laden): bei Bedarf neu. */
    function sammeln() {
      if (felderN === o.felder.length) return;
      for (let n = felderN; n < o.felder.length; n++) {
        const f = o.felder[n], m = f.netz, g = m.geometry; if (NEIN.test(m.name) || m.material.type === 'ShaderMaterial' || m.parent && /U-?Bahn|Metro/i.test(m.parent.name)) continue;
        if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, h = b.max.y - b.min.y, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); if (h < .35 || h > 5 || w > 2.6) continue;
        /* Mast mit Ausleger: getroffen wird nur der Fuss, nicht der Arm. */
        const r = h > 2 ? .16 : Math.min(.55, w / 2), art = h > 2 ? 'mast' : h > .8 && w < .35 ? 'poller' : 'stueck';
        f.orte.forEach((p, i) => { if (p.y < -.5 || p.y > 3) return; const e = { f, i, x: p.x, y: p.y, z: p.z, r, h, w, art, um: false }, k = key(p.x, p.z); if (!gitter.has(k)) gitter.set(k, []); gitter.get(k).push(e); });
      }
      felderN = o.felder.length;
    }
    const hilf = new T.Vector3();
    function umwerfen(e, vx, vz, v, seit) {
      const f = e.f, i = e.i; e.um = true; e.ort = f.orte[i]; f.orte[i] = { x: 1e7, y: 0, z: 1e7 }; o.neuzeichnen();
      const g = new T.Group(), m = new T.Mesh(f.netz.geometry, f.netz.material); m.castShadow = true; m.receiveShadow = true;
      f.alle[i].decompose(g.position, g.quaternion, g.scale); g.add(m); o.szene.add(g);
      e.koll = []; for (const c of o.nahe(e.x, e.z)) { if (!c.klein || c.parkAuto || c.metro) continue; const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, weit = e.art === 'mast' ? 2.4 : .5; if (Math.hypot(cx - e.x, cz - e.z) < weit && c.x1 - c.x0 < 2.6 && c.z1 - c.z0 < 2.6 && (e.art !== 'mast' || c.keinKlettern || Math.hypot(cx - e.x, cz - e.z) < .4)) { e.koll.push([c, c.h, c.y0]); c.h = -50; c.y0 = -60; } }
      const l = Math.hypot(vx, vz) || 1, b = { e, g, t: 0, q0: g.quaternion.clone(), achse: new T.Vector3(vz / l, 0, -vx / l), w: 0, wv: 0, v: new T.Vector3(), r: new T.Vector3(), ruhig: false };
      if (e.art === 'mast') { b.wv = klemm(v * .16, .5, 2.6); b.v.set(vx / l * Math.min(3.4, v * .16), 0, vz / l * Math.min(3.4, v * .16)); }
      else { b.v.set(vx * (.75 + .35 * Math.random()) + seit * vz / l * 2.2, 2.2 + v * .24, vz * (.75 + .35 * Math.random()) - seit * vx / l * 2.2); b.r.set((Math.random() - .5) * 12, (Math.random() - .5) * 8, (Math.random() - .5) * 12); }
      liegt.push(b); o.licht(e, false); hilf.set(e.x, e.y + .35, e.z); o.funken(hilf, e.art === 'mast' ? 1.3 : .7, 0xffd9a0); o.klang(e.art, v); return b;
    }
    /* Was liegt unter der Schnauze? Liefert den Tempoverlust (0..1). */
    function fahre(c, hb, hl, fx, fz, dt) {
      const v = Math.hypot(c.vx, c.vz); if (v < 2.6) return 0; sammeln(); const p = c.mesh.position; let verlust = 0;
      const treff = (x, z, r) => { const dx = x - p.x, dz = z - p.z, l = dx * fx + dz * fz, q = dx * fz - dz * fx, vor = .12 + v * dt; return Math.abs(l) < hl + r + vor && Math.abs(q) < hb + r ? Math.sign(q) || 1 : 0; };
      const i0 = Math.floor((p.x - hl - 1) / Z), i1 = Math.floor((p.x + hl + 1) / Z), j0 = Math.floor((p.z - hl - 1) / Z), j1 = Math.floor((p.z + hl + 1) / Z);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = gitter.get(i + ',' + j); if (l) for (const e of l) { if (e.um || Math.abs(e.y - p.y) > .8) continue; const s = treff(e.x, e.z, e.r); if (!s) continue; if (e.art === 'mast' && v < 5) continue; umwerfen(e, c.vx, c.vz, v, s); verlust += e.art === 'mast' ? 1.7 / v : e.art === 'poller' ? .35 / v : .5 / v; } }
      for (const z of o.lose) { if (z.zustand !== 'ruht') continue; const q = z.mesh.position; if (Math.abs(q.x - p.x) > 7 || Math.abs(q.z - p.z) > 7 || Math.abs(q.y - p.y) > 1.6) continue; const s = treff(q.x, q.z, .3); if (!s) continue; z.zustand = 'weg'; z.t = 0; z.getroffen = null; z.zielGegner = null; z.vel.set(c.vx * 1.05 + s * fz * 2.5, 3 + v * .22, c.vz * 1.05 - s * fx * 2.5); o.klang('stueck', v); verlust += .8 / v; if (z.hydrant) o.fontaene(z.heim); }
      return klemm(verlust, 0, .45);
    }
    const q1 = new T.Quaternion();
    function takt(dt) {
      for (let n = liegt.length - 1; n >= 0; n--) {
        const b = liegt[n], e = b.e, g = b.g; b.t += dt;
        if (!b.ruhig) {
          if (e.art === 'mast') { b.wv += (1.2 + 9.5 * Math.sin(Math.min(b.w, 1.5))) * dt; b.w += b.wv * dt; g.position.addScaledVector(b.v, dt); b.v.multiplyScalar(Math.exp(-dt * 2.4)); if (b.w > 1.50) { b.w = 1.50; if (b.wv > .9) { b.wv *= -.22; o.klang('fall', b.wv); o.staub(hilf.set(g.position.x + b.achse.z * -e.h * .5, e.y, g.position.z + b.achse.x * e.h * .5)); } else b.ruhig = true; } g.quaternion.copy(q1.setFromAxisAngle(b.achse, b.w)).multiply(b.q0); }
          else { b.v.y -= 21 * dt; g.position.addScaledVector(b.v, dt); g.rotation.x += b.r.x * dt; g.rotation.y += b.r.y * dt; g.rotation.z += b.r.z * dt; const h = o.boden(g.position.x, g.position.z, g.position.y + .6) + Math.min(.2, e.w * .2); if (g.position.y < h && b.v.y < 0) { g.position.y = h; b.n = (b.n || 0) + 1; if (b.v.y < -2) o.klang('fall', b.v.y); b.v.y *= -.34; b.v.x *= .6; b.v.z *= .6; b.r.multiplyScalar(.55); if (b.n > 3 || Math.abs(b.v.y) < .9) { b.ruhig = true; b.ziel = Math.round((g.rotation.z - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; } } }
        } else if (b.ziel !== undefined) { const k = Math.min(1, dt * 8); g.rotation.x += (Math.round(g.rotation.x / Math.PI) * Math.PI - g.rotation.x) * k; g.rotation.z += (b.ziel - g.rotation.z) * k; }
        const s = o.spieler; if (b.t > 20 && Math.hypot(s.x - e.x, s.z - e.z) > 105 && Math.hypot(s.x - g.position.x, s.z - g.position.z) > 95) { o.szene.remove(g); e.f.orte[e.i] = e.ort; e.um = false; for (const [c, h, y] of e.koll) { c.h = h; c.y0 = y; } o.licht(e, true); o.neuzeichnen(); liegt.splice(n, 1); }
      }
    }
    return { fahre, takt, liste: liegt, gitter, sammeln, umwerfen };
  };
})();
