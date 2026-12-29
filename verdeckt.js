/* ======================= Verdecktes gar nicht erst zeichnen =======================
   Zwischen Hochhaeusern sieht man nur die eigene Strasse. Gezeichnet wurde
   trotzdem alles, was in Blickrichtung liegt, auch drei Bloecke weiter
   hinter fuenf Haeusern: mehr als die Haelfte der Dreiecke.

   Haeuser stehen senkrecht auf dem Boden. Es reicht deshalb eine Tafel
   rund um die Kamera: je halbes Grad Blickrichtung und je Entfernung
   steht darin, bis zu welcher Hoehe dort alles verdeckt ist. Ein Ding ist
   unsichtbar, wenn es in allen Richtungen, die es einnimmt, darunter
   bleibt. Die Haeuser zaehlen dabei 1,5 m kleiner als sie sind; so gilt
   die Tafel weiter, bis sich die Kamera um mehr als 80 cm bewegt hat.

   window.CITY_VERDECKT(THREE, { kasten:[{x0,x1,z0,z1,h,rand}] }) -> { takt, kugel, kasten, nr } */
(function () {
  'use strict';
  window.CITY_VERDECKT = function (T, o) {
    const NB = 720, NS = 25, W = Math.PI * 2 / NB, D0 = 6, F = 1.2, LF = Math.log(F), D = new Float64Array(NS), tafel = new Float32Array(NB * NS), B = o.kasten;
    for (let i = 0; i < NS; i++) D[i] = D0 * Math.pow(F, i);
    const S = { nr: 0, an: true, aktiv: false, ms: 0, geprueft: 0, weg: 0, haeuser: B.length, gilt: false }; let cx = 1e9, cy = 0, cz = 0;
    const strahl = (b, c, s) => { /* Ein- und Austritt eines Strahls in Richtung (c, s) */
      let a0 = -1e9, a1 = 1e9; if (Math.abs(c) > 1e-9) { const u = (b.x0 - cx) / c, v = (b.x1 - cx) / c; a0 = Math.min(u, v); a1 = Math.max(u, v); } else if (cx < b.x0 || cx > b.x1) return false;
      if (Math.abs(s) > 1e-9) { const u = (b.z0 - cz) / s, v = (b.z1 - cz) / s; a0 = Math.max(a0, Math.min(u, v)); a1 = Math.min(a1, Math.max(u, v)); } else if (cz < b.z0 || cz > b.z1) return false;
      if (a1 < a0 || a0 < .1) return false; ein = a0; aus = a1; return true; };
    let ein = 0, aus = 0; const norm = (a) => a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a, C = new Float64Array(NB), Si = new Float64Array(NB); for (let i = 0; i < NB; i++) { C[i] = Math.cos(i * W); Si[i] = Math.sin(i * W); }
    /* Steckt die Kamera selbst in einem Haus, gilt nichts davon. */
    const drin = () => { for (let q = 0; q < B.length; q++) { const b = B[q], r = b.rand; if (cx > b.x0 - r && cx < b.x1 + r && cz > b.z0 - r && cz < b.z1 + r && cy < b.h + 1) return true; } return false; };
    function baue() {
      tafel.fill(-1e9); if (drin()) { S.gilt = false; S.innen = true; return; } S.innen = false;
      for (let q = 0; q < B.length; q++) {
        const b = B[q], dx = Math.max(b.x0 - cx, 0, cx - b.x1), dz = Math.max(b.z0 - cz, 0, cz - b.z1), d = dx * dx + dz * dz; if (d > 78400 || d < .25) continue;
        const m = Math.atan2((b.z0 + b.z1) / 2 - cz, (b.x0 + b.x1) / 2 - cx); let u = 9, v = -9; for (let k = 0; k < 4; k++) { const a = norm(Math.atan2((k & 1 ? b.z1 : b.z0) - cz, (k & 2 ? b.x1 : b.x0) - cx) - m); if (a < u) u = a; if (a > v) v = a; }
        const k0 = Math.ceil((m + u) / W), k1 = Math.floor((m + v) / W); if (k1 - k0 < 1) continue; let pe = 0, pa = 0, da = false;
        for (let k = k0; k <= k1; k++) { const i = ((k % NB) + NB) % NB; if (!strahl(b, C[i], Si[i])) { da = false; continue; } const e = ein, a = aus; if (da) { const te = Math.max(e, pe), ta = Math.max(a, pa) + 1.2, t = b.h > cy ? (b.h - cy) / te : (b.h - cy) / ta; let s = ta <= D0 ? 0 : Math.ceil(Math.log(ta / D0) / LF); if (s < NS) { const p = (((k - 1) % NB) + NB) % NB * NS + s; if (t > tafel[p]) tafel[p] = t; } } pe = e; pa = a; da = true; }
      }
      for (let i = 0; i < NB; i++) { const p = i * NS; for (let s = 1; s < NS; s++) if (tafel[p + s - 1] > tafel[p + s]) tafel[p + s] = tafel[p + s - 1]; }
    }
    S.oeffne224=c=>{
      const i=B.findIndex(b=>b.quelle===c);
      if(i>=0){B.splice(i,1);cx=1e9;S.nr++}
    };
    S.takt = function (p) { S.gilt = S.an && p.y > .4 && !(S.innen && Math.abs(p.x - cx) + Math.abs(p.y - cy) + Math.abs(p.z - cz) < .3); if (!S.gilt) { if (cx !== 1e9 && !S.innen) { cx = 1e9; S.nr++; } return; } const a = p.x - cx, b = p.y - cy, c = p.z - cz; if (a * a + b * b + c * c < .64 && !S.innen) return; const t = performance.now(); cx = p.x; cy = p.y; cz = p.z; baue(); S.nr++; S.ms = S.ms * .9 + (performance.now() - t) * .1; };
    const pruefe = (a0, a1, dmin, t) => { let s = Math.floor(Math.log(dmin / D0) / LF); if (s < 0) return false; if (s >= NS) s = NS - 1; const k0 = Math.floor(a0 / W), k1 = Math.floor(a1 / W); if (k1 - k0 > 300) return false; for (let k = k0; k <= k1; k++) if (tafel[(((k % NB) + NB) % NB) * NS + s] < t) return false; S.weg++; return true; };
    /* true = sicher unsichtbar */
    S.kugel = function (x, y, z, r) { if (!S.gilt || y + r < .5) return false; S.geprueft++; const dx = x - cx, dz = z - cz, d = Math.sqrt(dx * dx + dz * dz), m = d - r; if (m < Math.max(D0,18)) return false; const h = y + r - cy + .1, a = Math.atan2(dz, dx), w = Math.asin(r / d); return pruefe(a - w, a + w, m, h > 0 ? h / m : h / (d + r)); };
    S.kasten = function (b) { const p = b.min, q = b.max; if (!S.gilt || q.y < .5) return false; S.geprueft++; const dx = Math.max(p.x - cx, 0, cx - q.x), dz = Math.max(p.z - cz, 0, cz - q.z), m = Math.sqrt(dx * dx + dz * dz); if (m < Math.max(D0,18)) return false;
      const a = Math.atan2((p.z + q.z) / 2 - cz, (p.x + q.x) / 2 - cx); let u = 9, v = -9, f = 0; for (let k = 0; k < 4; k++) { const ex = (k & 2 ? q.x : p.x) - cx, ez = (k & 1 ? q.z : p.z) - cz, w = norm(Math.atan2(ez, ex) - a); if (w < u) u = w; if (w > v) v = w; f = Math.max(f, ex * ex + ez * ez); } const h = q.y - cy + .1; return pruefe(a + u, a + v, m, h > 0 ? h / m : h / Math.sqrt(f)); };
    /* three.js fragt fuer jedes Netz einmal, ob es im Blickfeld liegt */
    const alt = T.Frustum.prototype.intersectsObject, K = new T.Sphere();
    T.Frustum.prototype.intersectsObject = function (ob) { if (!alt.call(this, ob)) return false; if (!S.aktiv || !S.gilt) return true; const m = ob.material; if (m && m.depthTest === false || ob.userData.immer) return true; K.copy(ob.geometry.boundingSphere).applyMatrix4(ob.matrixWorld); return !(K.radius < 60 && S.kugel(K.center.x, K.center.y, K.center.z, K.radius)); };
    return S;
  };
})();
