/* Mitschnitt echter Spielszenen fuer den Vorspann. Laeuft nur in der Werkstatt:
   AUF.start({ name: () => visual }), nach jedem Spielschritt AUF.tick(), AUF.ende() -> { kopf, roh }
   Gespeichert werden je Figur Ort, Drehung, Huefte und alle Gelenke, die sich bewegen,
   dazu das Netz in der Hand und alles, was window.__SP meldet (Funken, Staub, Klang). */
window.AUF = (() => {
  const A = {}; let L = null, n = 0;
  A.start = (figs) => { n = 0; L = { figs: {}, ev: [], strang: [], n: 0 }; for (const [k, f] of Object.entries(figs)) { const v = f(), B = []; v.root.traverse((b) => { if (b.isBone) B.push(b); }); L.figs[k] = { v, B, hip: v.knochen.hips, ort: [], dreh: [], huefte: [], q: B.map(() => []), da: [], skala: v.root.scale.x }; } };
  window.__SP = (was, a) => { if (!L) return; const w = Array.from(a).map((x) => x && x.isVector3 ? { v: [x.x, x.y, x.z].map((q) => +q.toFixed(3)) } : typeof x === 'number' ? +x.toFixed(4) : typeof x === 'object' && x ? (JSON.stringify(x).length < 200 ? JSON.parse(JSON.stringify(x)) : null) : typeof x === 'function' ? null : x); L.ev.push([+(n / 60).toFixed(3), was, w]); };
  A.merk = (name, wert) => { if (L) L.ev.push([+(n / 60).toFixed(3), name, wert]); };
  A.tick = () => {
    if (!L) return; if (n % 2 === 0) { L.n++; for (const f of Object.values(L.figs)) { const r = f.v.root; r.updateMatrixWorld(true); f.ort.push(r.position.x, r.position.y, r.position.z); f.dreh.push(r.quaternion.x, r.quaternion.y, r.quaternion.z, r.quaternion.w); f.huefte.push(f.hip.position.x, f.hip.position.y, f.hip.position.z); f.da.push(r.visible ? 1 : 0); for (let i = 0; i < f.B.length; i++) { const q = f.B[i].quaternion; f.q[i].push(q.x, q.y, q.z, q.w); } }
      const p = __dbg.player, s = p.state === 'swing' && p.swing; L.strang.push(s ? [p.swing.griff && p.swing.griff.oben || p.fadenHand || 'R', +s.anchor.x.toFixed(2), +s.anchor.y.toFixed(2), +s.anchor.z.toFixed(2), +Math.min(1, s.t / .1).toFixed(2)] : 0); }
    n++;
  };
  A.ende = () => {
    const teile = []; let len = 0; const leg = (arr) => { const o = len, u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); teile.push(u); len += u.length; if (len % 4) { const z = new Uint8Array(4 - len % 4); teile.push(z); len += z.length; } return o; };
    const K = { fps: 30, n: L.n, figs: {}, strang: L.strang.some(Boolean) ? L.strang : 0, ev: L.ev };
    for (const [k, f] of Object.entries(L.figs)) {
      const F = K.figs[k] = { skala: +f.skala.toFixed(4), ort: leg(new Float32Array(f.ort)), dreh: 0, huefte: 0, fest: {}, q: [], qo: 0, da: f.da.every(Boolean) ? 0 : f.da.join('') }; const i16 = (a) => { let v = [0, 0, 0, 1]; const o = new Int16Array(a.length); for (let i = 0; i < a.length; i += 4) { const s = v[0] * a[i] + v[1] * a[i + 1] + v[2] * a[i + 2] + v[3] * a[i + 3] < 0 ? -1 : 1; v = [a[i] * s, a[i + 1] * s, a[i + 2] * s, a[i + 3] * s]; for (let j = 0; j < 4; j++) o[i + j] = Math.round(v[j] * 32767); } return o; };
      F.dreh = leg(i16(f.dreh)); F.huefte = leg(new Float32Array(f.huefte));
      f.B.forEach((b, i) => { const a = f.q[i]; let d = 0; for (let j = 4; j < a.length; j += 4) d = Math.max(d, 1 - Math.abs(a[0] * a[j] + a[1] * a[j + 1] + a[2] * a[j + 2] + a[3] * a[j + 3])); if (d < 1e-5) F.fest[b.name] = [0, 1, 2, 3].map((j) => +a[j].toFixed(4)); else F.q.push([b.name, leg(i16(a))]); });
    }
    const roh = new Uint8Array(len); let o = 0; for (const t of teile) { roh.set(t, o); o += t.length; } L = null; let s = ''; for (let i = 0; i < roh.length; i += 32768) s += String.fromCharCode.apply(null, roh.subarray(i, i + 32768)); return { kopf: K, roh: btoa(s) };
  };
  return A;
})();
