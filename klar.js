/* ======================= Klare Sicht =======================
   Was im Video vom 23.12. gestoert hat: Zeichen ueber den Gegnern sahen aus
   wie rote Kloetze und wurden nah an der Kamera riesig, Leute standen
   zwischen Kamera und Held, die Anzeige war auf dem breiten Bildschirm
   winzig, und die Auftragssaeule wirkte wie eine rote Wand.
   Laeuft vor den Stadtmodulen, damit jedes Material die Zeile kennt.
   window.CITY_KLAR -> { figur, zeichen, ... }   (?klar=alt schaltet ab) */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T || !T.ShaderLib || typeof document === 'undefined' || /[?&]klar=alt/.test(window.location ? window.location.search : '')) return;

  /* ---- Wer vor dem Helden steht, wird durchscheinend ----
     nahHeld: Brust des Helden im Bild (x, y in Bildpunkten), Abstand zur
     Kamera, Bildpunkte je Meter dort. w < 0 schaltet alles ab. Geprueft wird
     je Bildpunkt, das kostet keine Rechnung je Figur und keinen Aufruf. */
  const held = new T.Vector4(0, 0, 0, -1); held.clone = () => held;
  const LOCH = `
	#ifdef FIGUR_NAH
	if ( nahHeld.w > .5 ) {
		float nahT = 1. / gl_FragCoord.w;
		vec2 nahD = ( gl_FragCoord.xy - nahHeld.xy ) / nahHeld.w;
		float nahS = 1. - .86 * ( 1. - smoothstep( .80, 1.45, length( nahD / vec2( .34, .70 ) ) ) ) * smoothstep( 1.0, 1.9, nahHeld.z - nahT );
		// Nahe Figuren bleiben außerhalb der Sichtlinie vollständig erhalten.
		nahS = max( nahS, .82 );
		if ( nahS < .985 && nahS <= fract( 52.982 * fract( dot( gl_FragCoord.xy, vec2( .06711, .005837 ) ) ) ) ) discard;
	}
	#endif
	#ifdef WAGEN_NAH
	/* Steht ein Wagen zwischen Kamera und Held, wird er dort gerastert durchsichtig (3.14). Im Kampf sah man sonst nur Blech. */
	if ( nahHeld.w > .5 && wagenNah.x > .01 ) {
		float nahT = 1. / gl_FragCoord.w; vec2 nahD = ( gl_FragCoord.xy - nahHeld.xy ) / nahHeld.w;
		nahD.y += .25; float nahS = 1. - .92 * wagenNah.x * ( 1. - smoothstep( .86, 1.5, length( nahD / vec2( 1.35, 1.55 ) ) ) ) * smoothstep( .15, .75, nahHeld.z - nahT );
		if ( nahS < .985 && nahS <= fract( 52.982 * fract( dot( gl_FragCoord.xy, vec2( .06711, .005837 ) ) ) ) ) discard;
	}
	#endif
`;
  /* clone gibt sich selbst zurueck: So zeigen alle Programme auf denselben Wert, wie bei held */
  const blech = new T.Vector2(0, 0); blech.clone = () => blech;
  for (const n of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon']) {
    const S = T.ShaderLib[n]; if (!S || !S.fragmentShader.includes('#include <clipping_planes_fragment>')) continue;
    S.uniforms.nahHeld = { value: held }; S.uniforms.wagenNah = { value: blech };
    S.fragmentShader = '#if defined( FIGUR_NAH ) || defined( WAGEN_NAH )\nuniform vec4 nahHeld; uniform vec2 wagenNah;\n#endif\n' + S.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + LOCH);
  }
  /* Einmal je Figur: ihre Materialien bekommen die Zeile oben. */
  function figur(wurzel) {
    if (!wurzel) return;
    wurzel.traverse((m) => { if (!m.isMesh || !m.material) return; for (const q of Array.isArray(m.material) ? m.material : [m.material]) { if (!q.defines) q.defines = {}; if (q.defines.FIGUR_NAH === undefined) { q.defines.FIGUR_NAH = ''; q.needsUpdate = true; } } });
    if (window.CITY_GLANZ && window.CITY_GLANZ.fein) window.CITY_GLANZ.fein(wurzel);
  }
  function wagen(wurzel) {
    if (!wurzel) return;
    wurzel.traverse((m) => { if (!m.isMesh || !m.material) return; for (const q of Array.isArray(m.material) ? m.material : [m.material]) { if (q.isShaderMaterial) continue; if (!q.defines) q.defines = {}; if (q.defines.WAGEN_NAH === undefined) { q.defines.WAGEN_NAH = ''; q.needsUpdate = true; } } });
  }
  const _p = new T.Vector3(), _g = new T.Vector2();
  function vorBild(kamera, zeichner, p, an, blechZiel) {
    blech.x += ((an && blechZiel ? 1 : 0) - blech.x) * .18; if (blech.x < .004) blech.x = 0;
    uhr.value = performance.now() / 1000 % 1000;
    if (!an) { held.w = -1; return; }
    _p.set(p.x, p.y + 1.02, p.z).applyMatrix4(kamera.matrixWorldInverse); const tief = -_p.z; if (tief < .8) { held.w = -1; return; }
    _p.applyMatrix4(kamera.projectionMatrix); zeichner.getDrawingBufferSize(_g);
    held.set((_p.x * .5 + .5) * _g.x, (_p.y * .5 + .5) * _g.y, tief, _g.y * .5 * kamera.projectionMatrix.elements[5] / tief);
  }

  /* ---- Zeichen ueber den Koepfen ---- */
  const blatt = (malen) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); malen(g); const t = new T.CanvasTexture(c); t.anisotropy = 2; return t; };
  let bilder = null;
  function hol() {
    if (bilder) return bilder;
    bilder = {
      scheibe: blatt((g) => { g.fillStyle = 'rgba(8,12,24,.55)'; g.beginPath(); g.arc(64, 66, 56, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 49, 0, 7); g.fill(); }),
      ruf: blatt((g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(53, 27); g.lineTo(75, 27); g.lineTo(70, 77); g.lineTo(58, 77); g.closePath(); g.fill(); g.beginPath(); g.arc(64, 93, 9, 0, 7); g.fill(); }),
      raute: blatt((g) => { const r = (s, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(64, 64 - s); g.lineTo(64 + s, 64); g.lineTo(64, 64 + s); g.lineTo(64 - s, 64); g.closePath(); g.fill(); }; r(62, 'rgba(10,14,28,.92)'); r(50, '#ffb648'); r(29, '#fff0c9'); }),
    };
    return bilder;
  }
  const schild = (bild, farbe, masz, rang) => { const s = new T.Sprite(new T.SpriteMaterial({ map: bild, color: farbe, transparent: true, depthWrite: false })); s.scale.set(masz, masz, 1); s.userData.masz = masz; s.renderOrder = rang; return s; };
  /* Ausrufezeichen: children[0] traegt die Farbe, wie vorher der Balken */
  function warnzeichen() { const g = new T.Group(), b = hol(), a = schild(b.scheibe, 0xff3b30, .40, 13), r = schild(b.ruf, 0xffffff, .40, 14); a.center.y = r.center.y = -.10; g.add(a, r); g.position.y = 2.12; g.visible = false; return g; }
  function rautenzeichen() { const g = new T.Group(); g.add(schild(hol().raute, 0xffffff, .19, 13)); g.position.y = 2.03; return g; }
  /* Je Bild: im Bild nie groesser als aus gut sieben Metern, weit weg noch
     zu lesen. Die Raute rutscht neben den Lebensbalken, wenn der zu sehen ist. */
  function zeichen(e, kamera) {
    const h = e.hpBar && e.hpBar.g, w = e.warn, r = e.eliteZeichen; if (!(h && h.visible) && !(w && w.visible) && !(r && r.visible)) return;
    const d = kamera.position.distanceTo(e.pos), s = d < 7.4 ? Math.max(.22, d / 7.4) : d > 15 ? Math.min(1.7, d / 15) : 1;
    if (h && h.visible) h.scale.setScalar(s);
    if (w && w.visible) for (const c of w.children) { const m = (c.userData.masz || .4) * s; c.scale.set(m, m, 1); }
    if (r && r.visible && r.children[0]) { const c = r.children[0], m = c.userData.masz * s; c.scale.set(m, m, 1); c.center.x = h && h.visible ? .5 + .66 / c.userData.masz : .5; }
  }

  /* ---- Lichtsaeule ---- Leuchtet, statt wie eine Wand dazustehen: weich
     zum Rand, nach oben ausklingend, dicht davor kaum noch zu sehen. */
  function saeule(geo, farbe, o) {
    const a = Object.assign({ oben: 1, nah: 26, kraft: 1 }, o), u = { f: { value: new T.Color(farbe) }, k: { value: .3 }, nah: { value: a.nah }, kraft: { value: a.kraft } };
    const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: 'varying vec3 n, b; varying float h; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; b = -p.xyz; h = uv.y; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform vec3 f; uniform float k, nah, kraft; varying vec3 n, b; varying float h; void main(){ float r = abs(dot(normalize(vec3(n.x, 0., n.z)), normalize(vec3(b.x, 0., b.z)))); float d = length(b); float a = k * kraft * pow(r, 2.2) * ${a.oben ? 'pow(1. - h, 1.5)' : 'mix(1., .10, h)'} * smoothstep(nah * .16, nah, d); gl_FragColor = vec4(f * a, a); }` });
    m.color = u.f.value; const s = new T.Mesh(geo, m); s.renderOrder = 4; s.onBeforeRender = () => { u.k.value = m.opacity; }; return s;
  }

  /* ---- Der Teich im Park ---- war eine glatte tuerkise Scheibe, die nachts
     leuchtete. Jetzt Wellenringe, Himmel im Streiflicht, Kies am Rand. */
  const uhr = { value: 0 };
  function teich(o) {
    return new T.ShaderMaterial({ uniforms: { t: uhr, nacht: o.nacht, nebelF: { value: o.nebel.color }, nn: { value: o.nebel.near }, nf: { value: o.nebel.far } },
      vertexShader: 'attribute vec3 color; varying vec3 w, f; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; f = color; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `varying vec3 w, f; uniform float t, nacht, nn, nf; uniform vec3 nebelF;
        float h1(vec2 p){ return fract(sin(dot(mod(p, 211.), vec2(127.1, 311.7))) * 43758.5453); }
        float rau(vec2 p){ vec2 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q); return mix(mix(h1(i), h1(i + vec2(1., 0.)), q.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), q.x), q.y); }
        float ringe(vec2 p){ float s = 0.; for (int k = 0; k < 3; k++) { float n = float(k), z = t * .32 + n * .37, r = fract(z); vec2 m = (vec2(h1(vec2(floor(z), n)), h1(vec2(floor(z), n + 7.))) - .5) * 7.; vec2 q = mod(p + 9., 18.) - 9. - m; float d = length(q) - r * 2.4; s += sin(d * 14.) * exp(-d * d * 7.) * (1. - r); } return s; }
        float welle(vec2 p){ return rau(p * 1.3 + vec2(t * .22, -t * .16)) * .7 + rau(p * 3.7 + vec2(-t * .4, t * .3)) * .3 + .30 * ringe(p); }
        void main(){ vec3 b = cameraPosition - w; float d = length(b); vec3 v = b / d; float h = welle(w.xz); vec2 g = (vec2(welle(w.xz + vec2(.05, 0.)), welle(w.xz + vec2(0., .05))) - h) / .05 * (1. - smoothstep(20., 90., d) * .8);
          vec3 n = normalize(vec3(-g.x * .13, 1., -g.y * .13)); float fr = .04 + .96 * pow(1. - max(0., dot(n, v)), 5.); vec3 r = reflect(-v, n);
          float tief = smoothstep(.62, .40, f.g / max(.01, f.g + f.r * .6)) , kies = rau(w.xz * 5.) * .5 + rau(w.xz * 13.) * .5;
          vec3 grund = mix(vec3(.105, .165, .155), vec3(.045, .105, .115), tief) * (.80 + .45 * kies) * (1. + .5 * pow(max(0., 1. - abs(h - .5) * 5.), 3.));
          grund *= mix(1., .26, nacht);
          vec3 himmel = mix(mix(vec3(.62, .74, .86), vec3(.30, .48, .74), smoothstep(0., .8, r.y)), mix(vec3(.13, .15, .24), vec3(.04, .055, .11), smoothstep(0., .7, r.y)), nacht);
          vec3 c = mix(grund, himmel, clamp(fr * 1.05 + .05, 0., 1.));
          c += mix(vec3(1., .95, .85) * .55, vec3(1., .72, .40) * .55, nacht) * pow(max(0., dot(r, normalize(mix(vec3(.5, .8, .3), vec3(-.55, .42, .62), nacht)))), 90.);
          gl_FragColor = vec4(mix(c, nebelF, smoothstep(nn, nf, d)), 1.);
          #include <tonemapping_fragment>
        }` });
  }

  /* ---- Anzeige waechst mit dem Bildschirm ----
     Alles war in festen Bildpunkten gebaut und auf 3440 x 1440 winzig. */
  const st = document.createElement('style');
  st.textContent = `#topleft,#minimap,#viertel,#combo,#fluss,#objective,#hint,#help,#kampfHinweis,#uebung,#zugHud,#transit,#crosshair{zoom:var(--hz,1)} .popup{font-size:calc(20px*var(--hz,1))!important}`;
  document.head.appendChild(st);
  let wahl = 'auto';
  function anzeige(neu) {
    if (neu) wahl = neu; const b = window.innerWidth, h = window.innerHeight, auto = Math.max(1, Math.min(2.2, Math.min(h / 880, b / 1560)));
    const z = document.body && document.body.classList.contains('touch') ? 1 : Math.max(.85, auto * (wahl === 'gross' ? 1.25 : wahl === 'klein' ? .8 : 1));
    document.documentElement.style.setProperty('--hz', z.toFixed(3)); return z;
  }
  window.addEventListener('resize', () => anzeige()); anzeige();

  window.CITY_KLAR = { held, figur, wagen, blech, vorBild, warnzeichen, rautenzeichen, zeichen, saeule, teich, anzeige };
})();
