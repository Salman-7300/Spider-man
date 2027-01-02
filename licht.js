/* ======================= Strassenlicht bei Nacht =======================
   Nachts lag die Strasse fast im Schwarzen: je Block eine Laterne, deren
   Lichtfleck als Flaeche ueber dem Asphalt schwebte und unter dem Gehweg
   verschwand. Figuren, Autos und Waende bekamen davon nichts ab.
   Hier liegt das Licht aller Laternen, Ampelmasten und Schaufenster in
   einer Karte von oben (0,8 m je Punkt). Jedes beleuchtete Material liest
   sie an seiner Stelle ab: ein Blick in eine Textur, egal wie viele Lampen.
   Laeuft vor allen anderen Modulen, damit jedes Material sie mitbekommt.
   window.CITY_LICHT -> { staerke, baue, mast, stand }   (?licht=alt) */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T || !T.ShaderLib || typeof document === 'undefined' || /[?&]licht=alt/.test(window.location ? window.location.search : '')) return;
  const X0 = -420, Z0 = -310, B = 880, H = 640, W = 1024, HP = 762;
  const bild = document.createElement('canvas'); bild.width = W * 2; bild.height = HP;
  const g = bild.getContext('2d'); if (!g) return;
  const karte = new T.CanvasTexture(bild); karte.generateMipmaps = false; karte.minFilter = karte.magFilter = T.LinearFilter; karte.flipY = false; karte.clone = () => karte;
  const staerke = new T.Vector2(0, 0); staerke.clone = () => staerke;      // eine Zahl fuer alle Materialien

  /* ---- In die drei Grundshader ---- */
  const zahl = (x) => x.toFixed(6);
  for (const n of ['lambert', 'phong', 'standard', 'physical', 'toon']) {
    const S = T.ShaderLib[n]; if (!S || !S.fragmentShader.includes('#include <emissivemap_fragment>') || !S.vertexShader.includes('#include <fog_vertex>')) continue;
    S.uniforms.lampenKarte = { value: karte }; S.uniforms.lampen = { value: staerke };
    S.vertexShader = 'varying vec3 vLampe; varying vec3 vLampeN;\n' + S.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n\tvLampe = ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix );\n\tvLampeN = transformedNormal * mat3( viewMatrix );');
    /* Links in der Karte steht die Farbe, rechts, woher das Licht kommt. Erst
       damit bekommen Gesichter und Kleider nachts eine helle und eine dunkle
       Seite. Vorher war jeder unter der Laterne rundum gleich hell und brannte
       zu einer flachen Flaeche aus. */
    S.fragmentShader = 'uniform sampler2D lampenKarte; uniform vec2 lampen; varying vec3 vLampe; varying vec3 vLampeN;\n' + S.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	if ( lampen.x > .002 && vLampe.y > -.9 && vLampe.y < 9.5 ) {
		vec2 lampeO = clamp( ( vLampe.xz - vec2( ${zahl(X0)}, ${zahl(Z0)} ) ) * vec2( ${zahl(1 / B)}, ${zahl(1 / H)} ), .0015, .9985 ) * vec2( .5, 1. );
		vec3 lampe = texture2D( lampenKarte, lampeO ).rgb, lampeV = texture2D( lampenKarte, lampeO + vec2( .5, 0. ) ).rgb * 2. - 1.;
		float lampeH = smoothstep( -.9, -.2, vLampe.y ) * ( 1. - smoothstep( 2.6, 9.4, vLampe.y ) ), lampeK = length( vLampeN );
		vec3 lampeN = lampeK > .01 ? vLampeN / lampeK : vec3( 0., 1., 0. );
		#ifdef DOUBLE_SIDED
			lampeN *= gl_FrontFacing ? 1. : -1.;
		#endif
		float lampeS = dot( lampeN, normalize( vec3( lampeV.x, .62, lampeV.y ) ) );
		lampeS = .20 + .86 * pow( clamp( ( lampeS + .42 ) / 1.42, 0., 1. ), 1.35 );
		vec3 lampeC = diffuseColor.rgb * lampe * ( lampeH * lampen.x * lampeS );
		float lampeM = max( lampeC.r, max( lampeC.g, lampeC.b ) ), lampeX = clamp( dot( lampe, vec3( .4, .5, .1 ) ) * lampen.x * lampeH, 0., 1. );
		/* Das Auge stellt sich auf die Laterne ein: wo sie hell scheint, zaehlt
		   das blaue Nachtlicht weniger. Bei Figuren deutlich, sonst brennen
		   helle Kleider und Gesichter aus. */
		#if defined( FIGUR_NAH ) || defined( GLANZ_FIGUR )
			#ifdef GLANZ_DA
			glanzH *= 1. - .66 * lampeX;
			#endif
			totalEmissiveRadiance += lampeC * .86 / ( 1. + .95 * lampeM );
		#else
			#ifdef GLANZ_DA
			glanzH *= 1. - .30 * lampeX;
			#endif
			totalEmissiveRadiance += lampeC / ( 1. + .70 * lampeM );
		#endif
	}`);
  }

  /* ---- Die Karte malen ---- */
  let stand = null; const aus = new Set();
  const px = (x) => (x - X0) / B * W, pz = (z) => (z - Z0) / H * HP;
  function fleck(x, z, r, h, farbe, k) {                                  // wie eine Lampe in Hoehe h
    const cx = px(x), cy = pz(z), rp = r / B * W, v = g.createRadialGradient(cx, cy, 0, cx, cy, rp);
    for (let i = 0; i <= 12; i++) { const u = i / 12, d = u * r, f = Math.pow(1 + d * d / (h * h), -1.5) * Math.pow(1 - u * u, 1.2) * k; v.addColorStop(u, `rgba(${farbe[0]},${farbe[1]},${farbe[2]},${f.toFixed(4)})`); }
    g.fillStyle = v; g.fillRect(cx - rp, cy - rp, rp * 2, rp * 2);
  }
  function malen() {
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, HP); g.globalCompositeOperation = 'lighter';
    const S = stand; if (!S) return;
    S.laternen.forEach((l, i) => { if (!aus.has('l' + i)) fleck(l[0], l[1], 20, 7.4, [255, 178, 96], .98); });
    S.masten.forEach((l, i) => { if (!aus.has('m' + i)) fleck(l[0], l[1], 25, 10.5, [255, 190, 116], .80); });
    for (const l of S.laeden) {
      const c = new T.Color(l.ton), f = [c.r, c.g, c.b].map((q) => Math.round(255 * (.35 + .65 * q))), n = Math.max(1, Math.round(l.ww / 3));
      for (let i = 0; i < n; i++) { const u = ((i + .5) / n - .5) * l.ww * .8; fleck(l.x + l.nx * 1.4 + l.nz * u, l.z + l.nz * 1.4 - l.nx * u, 8.5, 3.6, f, .40 / Math.sqrt(n)); }
    }
    for (const l of S.tafeln || []) fleck(l.x, l.z, l.r, l.r * .55, l.farbe, l.k);
    richtung(); karte.needsUpdate = true;
  }
  /* Woher kommt das Licht? Die Helligkeit steigt zur Lampe hin an; aus dem
     Anstieg folgt die Richtung. Steht in der rechten Haelfte der Karte. */
  function richtung() {
    const q = document.createElement('canvas'), w = q.width = W >> 1, h = q.height = HP >> 1, c = q.getContext('2d', { willReadFrequently: true }); c.imageSmoothingEnabled = true; c.drawImage(bild, 0, 0, W, HP, 0, 0, w, h);
    const e = c.getImageData(0, 0, w, h), d = e.data, L = new Float32Array(w * h); for (let i = 0, n = 0; i < L.length; i++, n += 4) L[i] = d[n] * .3 + d[n + 1] * .5 + d[n + 2] * .2;
    const m = B / w; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, x0 = Math.max(0, x - 2), x1 = Math.min(w - 1, x + 2), y0 = Math.max(0, y - 2) * w, y1 = Math.min(h - 1, y + 2) * w, k = 1 / ((L[i] + 5) * 4 * m);
      let a = (L[y * w + x1] - L[y * w + x0]) * k * 9, b = (L[y1 + x] - L[y0 + x]) * k * 9; const l = Math.hypot(a, b), f = l > 1 ? 1 / l : 1; d[i * 4] = 127.5 + a * f * 127.5; d[i * 4 + 1] = 127.5 + b * f * 127.5; d[i * 4 + 2] = 128; d[i * 4 + 3] = 255;
    }
    c.putImageData(e, 0, 0); g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true; g.drawImage(q, 0, 0, w, h, W, 0, W, HP);
  }

  /* ---- Leuchten an den Ampelmasten ----
     In New York traegt fast jeder Ampelmast auch eine Strassenleuchte. Hier
     sitzt sie auf einem Bogen ueber der Kreuzung. */
  let netz = null; const NULL = new T.Matrix4().makeScale(0, 0, 0), lagen = [];
  function leuchten(szene, masten) {
    const teile = [], rohr = (a, b, r) => { const d = new T.Vector3().subVectors(b, a), l = d.length(), q = new T.CylinderGeometry(r, r, l, 6, 1, true).toNonIndexed(); q.applyMatrix4(new T.Matrix4().compose(new T.Vector3().addVectors(a, b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1))); teile.push([q, [.115, .125, .14]]); };
    const p = [[0, -.4], [0, 1.55], [.22, 2.05], [.72, 2.34], [1.5, 2.45], [2.05, 2.42]].map(([x, y]) => new T.Vector3(x, y, 0)); for (let i = 0; i < p.length - 1; i++) rohr(p[i], p[i + 1], i ? .042 : .055);
    const kopf = new T.SphereGeometry(1, 10, 6).toNonIndexed(); kopf.scale(.36, .085, .15); kopf.translate(2.28, 2.42, 0); teile.push([kopf, [.15, .16, .18]]);
    const glas = new T.SphereGeometry(1, 10, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).toNonIndexed(); glas.scale(.25, .07, .115); glas.translate(2.30, 2.385, 0); teile.push([glas, [2.6, 2.25, 1.7]]);
    const P = [], N = [], C = []; for (const [q, c] of teile) { P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) C.push(...c); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    netz = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), masten.length); netz.name = 'Mastleuchten'; netz.castShadow = false; netz.frustumCulled = false;
    masten.forEach((m, i) => { const L = new T.Matrix4().makeRotationY(m.dreh).setPosition(m.x, m.y, m.z); lagen[i] = L; netz.setMatrixAt(i, L); }); szene.add(netz);
  }
  window.CITY_LICHT = {
    staerke, ARM: 2.28, HOCH: 2.38,
    /* laternen: [[x,z]] der Lampen, masten: [{x,y,z,dreh}] der Ampeln, laeden: [{x,z,nx,nz,ww,ton}] */
    baue(o) {
      stand = { laternen: o.laternen, masten: o.masten.map((m) => [m.x + Math.cos(m.dreh) * 2.9, m.z - Math.sin(m.dreh) * 2.9]), laeden: o.laeden || [], tafeln: o.tafeln || [] };
      leuchten(o.szene, o.masten); malen();
    },
    /* Laeden, die erst mit den Hausmodellen dazukommen (3.14) */
    mehr(laeden) { if (!stand || !laeden.length) return; stand.laeden = [...stand.laeden, ...laeden]; malen(); },
    /* Umgefahrene Laterne oder Ampel: ihr Licht geht aus. */
    schalte(art, i, an) { const k = art + i; if (an === !aus.has(k)) return; if (an) aus.delete(k); else aus.add(k); if (art === 'm' && netz && lagen[i]) { netz.setMatrixAt(i, an ? lagen[i] : NULL); netz.instanceMatrix.needsUpdate = true; } malen(); },
    stand: () => ({ laternen: stand ? stand.laternen.length : 0, masten: stand ? stand.masten.length : 0, laeden: stand ? stand.laeden.length : 0, aus: aus.size }), bild
  };
})();
