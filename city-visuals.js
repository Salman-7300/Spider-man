/* WEB HERO: native, offline 3D city assets. Geometry only; no gameplay state. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.WEB_HERO_VISUALS = factory(root.THREE);
})(typeof window === 'object' ? window : this, function (THREE) {
  'use strict';
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const blend = (rate, dt) => 1 - Math.exp(-rate * Math.max(0, dt));
  const enabled = typeof location === 'undefined' || !/[?&]classicVisuals=1(?:&|$)/.test(location.search);
  const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const plane = new THREE.PlaneGeometry(1, 1).toNonIndexed();
  const up = new THREE.Vector3(0, 1, 0);
  const materials = {
    stone: new THREE.MeshLambertMaterial({ vertexColors: true }),
    /* Deckkraft 0,23 liess die Scheiben aus der Naehe verschwinden: beim
       Klettern hing die Figur scheinbar in einem schwarzen Loch statt an
       einer Fensterfront - im hochgeladenen Spielvideo war das der
       staerkste unrealistische Eindruck. Mit 0,42 lesen sich die Scheiben
       als Glas, der Raum dahinter bleibt aber sichtbar (Moebel, Lampen,
       Jalousien); der Regressionstest prueft genau das weiter. */
    glass: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 95, specular: 0xb6ceda,
      transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
    /* Die Scheiben der Hochhaeuser. Bei 0,42 und hellen Scheibenfarben las
       sich das Glas aus der Naehe als offenes Loch: im Human-Video (problem-3,
       Blocker 1) hing die Figur scheinbar mitten in einer Fensteroeffnung,
       obwohl sie 0,15 m vor der Scheibe klettert. Jetzt eigene, getoente
       Scheiben (Farbe je Turmstil) mit 0,7 Deckkraft und kraeftigem
       Glanzlicht - der Raum dahinter bleibt sichtbar, aber gedaempft. */
    fassadenGlas: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 110, specular: 0xd8e6ee,
      transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }),
    trim: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 32, specular: 0x596370 }),
    /* Die Scheiben der Hochhaeuser seit CITY V2 Stufe 8A: die Geschosse
       zeigen ihren Raum im Glas (innenraumPatch, Modus 1), die Lobby ist
       klares Glas vor dem echten, eingerichteten Raum (Modus 3). Deckkraft
       0,42 gilt fuer das klare Glas; die Raumscheiben decken im Shader. */
    innenGlas: new THREE.MeshPhongMaterial({ color: 0x0a0c0e, shininess: 260, specular: 0x8a949c,
      transparent: true, opacity: 0.42, depthWrite: false, side: THREE.FrontSide }),
    windows: Object.assign(new THREE.MeshPhongMaterial({ color: 0x1b2730, transparent: true,
      opacity: 0.34, depthWrite: false, shininess: 160, specular: 0x9aa6b0 }), { defines: { GLANZ_GLAS: '' } }),
    light: new THREE.MeshBasicMaterial({ vertexColors: true }),
    /* Ausruestung an Figuren - Rucksaecke, Westen, Gurte. Bewusst ein
       eigenes Material: sobald stone eine Fassadentextur bekommt,
       haetten sonst alle Rucksaecke Mauerwerk.
       Phong statt Lambert, mit schwachem Glanz. Ein voellig mattes
       Material neben dem lackierten Anzug der Figuren las sich als
       Papier - das war der zweite Grund fuer den Karton-Eindruck. Ein
       Plattentraeger aus Ballistiknylon glaenzt schwach, nicht wie
       Metall; deshalb shininess 16 und ein dunkles Specular. */
    figur: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 13,
      specular: 0x232830 }),
    /* Schutzzeug der Gegner: gebrauchtes Metall und Kunststoff mit Kratzern (glanz.js) */
    ruest: Object.assign(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 46, specular: 0x3c434c, color: 0xc4c4c4 }), { defines: { GLANZ_METALL: '.150' } }),
  };

  /* Wie viele Meter eine Kachel der Oberflaechentextur abdeckt. Die UVs
     entstehen aus der Weltposition, nicht aus einer Auswicklung - fuer
     Mauerwerk ist das richtig so: zwei gleich hohe Haeuser bekommen
     dieselbe Steingroesse, und an keiner Kante entsteht eine Naht. */
  const TEXTUR_METER = 2.4;

  /* Kasten ohne Rueckseite (-z) und ohne Enden; nur Ecken, keine Geometrie,
     damit kein Zufallswert der Stadt verbraucht wird. */
  const leistenFormen = {};
  function leistenForm(senkrecht) {
    const k = senkrecht ? 1 : 0; if (leistenFormen[k]) return leistenFormen[k];
    const p = box.attributes.position, n = box.attributes.normal, P = [], N = [];
    for (let i = 0; i < p.count; i++) { const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); if (nz < -.5 || Math.abs(senkrecht ? ny : nx) > .5) continue; P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(nx, ny, nz); }
    return leistenFormen[k] = { attributes: { position: new THREE.BufferAttribute(new Float32Array(P), 3), normal: new THREE.BufferAttribute(new Float32Array(N), 3) } };
  }

  // One draw call per surface group, never one per window or brick.
  class Batch {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.oy = 0; }
    /* Dreifachprojektion: jeder Eckpunkt wird entlang seiner staerksten
       Normalenachse auf eine Ebene projiziert. Damit braucht keine der
       Aufrufstellen eigene Texturkoordinaten, und Boxen, Loft-Koerper und
       Polygone werden gleich behandelt. */
    uv(x, y, z, nx, ny, nz) {
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      let u, v2;
      if (ay >= ax && ay >= az) { u = x; v2 = z; }        // Boden und Dach
      else if (ax >= az) { u = z; v2 = y; }               // Seitenwaende
      else { u = x; v2 = y; }                             // Vorder- und Rueckwand
      this.u.push(u / TEXTUR_METER, v2 / TEXTUR_METER);
    }
    geometry(g, color, matrix) {
      const p = g.attributes.position, n = g.attributes.normal;
      const v = new THREE.Vector3(), nn = new THREE.Vector3();
      const normal = new THREE.Matrix3().getNormalMatrix(matrix);
      const c = new THREE.Color(color);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(matrix);
        nn.fromBufferAttribute(n, i).applyMatrix3(normal).normalize();
        v.y += this.oy;
        this.p.push(v.x, v.y, v.z); this.n.push(nn.x, nn.y, nn.z); this.c.push(c.r, c.g, c.b);
        this.uv(v.x, v.y, v.z, nn.x, nn.y, nn.z);
      }
    }
    box(w, h, d, x, y, z, color, ry = 0) {
      const q = new THREE.Quaternion().setFromAxisAngle(up, ry);
      if (this.fase && typeof window !== 'undefined' && window.CITY_FASENBOX) { const e = window.CITY_FASENBOX(THREE, w, h, d, this.fase), g = e.toNonIndexed(); this.geometry(g, color, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1))); return; }
      this.geometry(box, color, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, d)));
    }
    /* Leiste vor einer Wand: ohne Rueckseite und ohne die Enden, die in den
       Nachbarleisten stecken. Halb so viele Dreiecke, von aussen dasselbe Bild. */
    leiste(w, h, d, x, y, z, color, ry, senkrecht) {
      const q = new THREE.Quaternion().setFromAxisAngle(up, ry || 0);
      this.geometry(leistenForm(senkrecht), color, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, d)));
    }
    softBox(w, h, d, x, y, z, color) {
      if (this.fase && typeof window !== 'undefined' && window.CITY_FASENBOX) { this.box(w, h, d, x, y, z, color); return; }
      const b = new Batch();
      loft(b, [[-d / 2, w / 2, -h / 2, h / 2], [d / 2, w / 2, -h / 2, h / 2]], color);
      const geo = b.finish(); this.geometry(geo, color, new THREE.Matrix4().makeTranslation(x, y, z)); geo.dispose();
    }
    panel(w, h, x, y, z, color, ry = 0) {
      const q = new THREE.Quaternion().setFromAxisAngle(up, ry);
      this.geometry(plane, color, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, 1)));
    }
    quad(a, b, c, d, color) {
      this.polygon([a, b, c, d], color);
    }
    polygon(vertices, color) {
      const [a, b, c] = vertices;
      const n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a))
        .cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a))).normalize();
      const col = new THREE.Color(color);
      for (let i = 1; i < vertices.length - 1; i++) for (const v of [a, vertices[i], vertices[i + 1]]) {
          this.p.push(...v); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b);
          this.uv(v[0], v[1], v[2], n.x, n.y, n.z);
        }
    }
    beam(a, b, w, d, color) {
      const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), dir = end.clone().sub(start);
      this.geometry(box, color, new THREE.Matrix4().compose(start.add(end).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize()), new THREE.Vector3(w, dir.length(), d)));
    }
    finish() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
      g.computeBoundingBox(); g.computeBoundingSphere(); return g;
    }
    mesh(mat, name) {
      const m = new THREE.Mesh(this.finish(), mat); m.name = name;
      m.castShadow = mat !== materials.windows && mat !== materials.light;
      m.receiveShadow = true; return m;
    }
  }

  /* ---- Innenraum hinter dem Glas (CITY V2, Stufe 8A) ----
     Eine Scheibe zeigt einen Raum, ohne dass dafuer Geometrie entsteht:
     der Blickstrahl laeuft im Fragment durch einen Kasten (Breite und Hoehe
     der Scheibe, Tiefe D, Boden und Decke je Geschoss) und trifft Rueckwand,
     Seitenwand, Boden oder Decke; davor stehen Moebel als Ebenen in fester
     Tiefe (Schreibtischreihe, Theke, Regal, Sofa, Vorhang, Jalousie). Die
     Parallaxe stimmt also - der Raum hat Tiefe, aus jedem Blickwinkel.
     Je Scheibe ein Hash (Raumart, Licht an oder aus, Jalousie, Moebel),
     nichts aus dem Stadtzufall.
     Eckpunktdaten (je Scheibe gleich, nur aIrLokal laeuft ueber die Flaeche):
       aIrLokal  Ort auf der Scheibe in Metern (u nach rechts, von aussen
                 gesehen = cross(oben, Normale); v nach oben)
       aIrMass   Breite, Hoehe, Raumtiefe, Hash
       aIrRaum   Boden und Decke relativ zur Scheibenunterkante, Stil, Modus
       aIrLicht  Farbe des Raumlichts (Tuerfarbe bei der Nische)
     Modus: 1 Raum, 2 Eingangsnische, 3 klares Glas (echter Raum dahinter,
     nur Spiegelung), 0 keine Scheibe (Flaeche - das macht der Aufrufer).
     Stil (Raum): 0 Buero, 1 Lobby, 2 Laden, 3 Wohnung, 4 Cafe.
     Stil (Nische): Laibung 0 dunkler Granit, 1 heller Stein, 2 Klinker,
     3 Putz.
     uIrNacht 0 (Tag) bis 1 (Nacht), uIrHimmel die Himmelsfarbe - beides
     setzt das Spiel je Bild (setzeInnenraumLicht). */
  const IR_UNIFORMS = { uIrNacht: { value: 0 }, uIrHimmel: { value: new THREE.Color(0x9fc4e8) } };
  const IR_VERT_KOPF = [
    'attribute vec2 aIrLokal;', 'attribute vec4 aIrMass;', 'attribute vec4 aIrRaum;', 'attribute vec3 aIrLicht;',
    'varying vec2 vIrLokal;', 'varying vec4 vIrMass;', 'varying vec4 vIrRaum;', 'varying vec3 vIrLicht;', 'varying vec3 vIrStrahl;',
  ].join('\n') + '\n';
  const IR_VERT_RUMPF = `
  {
    vec4 irW = modelMatrix * vec4( transformed, 1.0 );
    vec3 irN = normalize( mat3( modelMatrix ) * objectNormal );
    vec3 irX = cross( vec3( 0.0, 1.0, 0.0 ), irN );
    vec3 irT = length( irX ) > 1e-4 ? normalize( irX ) : vec3( 1.0, 0.0, 0.0 );
    /* Kameraort aus der Ansichtsmatrix: three.js laedt cameraPosition nur
       fuer Phong/Standard - beim Lambert der Erdgeschosse stand dort ein
       alter Wert, und der Blick lief schief durch den Raum. */
    mat3 irR = mat3( viewMatrix );
    vec3 irKam = -vec3( dot( irR[ 0 ], viewMatrix[ 3 ].xyz ), dot( irR[ 1 ], viewMatrix[ 3 ].xyz ), dot( irR[ 2 ], viewMatrix[ 3 ].xyz ) );
    vec3 irV = irW.xyz - irKam;
    vIrStrahl = vec3( dot( irV, irT ), irV.y, -dot( irV, irN ) );
    vIrLokal = aIrLokal; vIrMass = aIrMass; vIrRaum = aIrRaum; vIrLicht = aIrLicht;
  }
`;
  const IR_FRAG_KOPF = `
uniform float uIrNacht;
uniform vec3 uIrHimmel;
varying vec2 vIrLokal;
varying vec4 vIrMass;
varying vec4 vIrRaum;
varying vec3 vIrLicht;
varying vec3 vIrStrahl;
float irH( float n ) { return fract( sin( mod( n, 1000.0 ) * 12.9898 + 4.1414 ) * 43758.5453 ); }
float irR( vec2 p, vec2 a, vec2 b, float w ) {
  vec2 s = smoothstep( a - w, a + w, p ) * ( 1.0 - smoothstep( b - w, b + w, p ) );
  return s.x * s.y;
}
float irK( vec2 p, vec2 c, float r, float w ) { return 1.0 - smoothstep( r - w, r + w, length( p - c ) ); }
float irKantenW() {
#if __VERSION__ >= 300
  return clamp( 0.7 * length( fwidth( vIrLokal ) ), 0.006, 0.25 );
#else
  return 0.015;
#endif
}
/* Spiegelung: Himmel oben, gegenueberliegende Haeuser als dunkles Band
   am Horizont, Strasse unten. */
vec3 irSpiegel( vec3 rn ) {
  vec3 himmel = uIrHimmel;
  vec3 zenit = himmel * vec3( 0.78, 0.88, 1.06 );
  vec3 haeuser = himmel * 0.32 + vec3( 0.035 );
  vec3 strasse = vec3( 0.14, 0.15, 0.16 ) * ( 1.0 - 0.75 * uIrNacht );
  float y = rn.y;
  /* gegenueber stehen Haeuser: eine gezackte Dachlinie mit Stockwerken */
  float sw = atan( rn.x, max( rn.z, 0.02 ) ) * 5.0, sn = floor( sw ), sf = sw - sn;
  float dach = 0.13 + 0.34 * irH( sn * 3.1 + 5.0 ) * ( 0.7 + 0.3 * step( 0.22, sf ) * step( sf, 0.8 ) );
  vec3 stock = haeuser * ( 0.80 + 0.45 * irH( sn * 7.7 ) ) * ( 0.80 + 0.35 * step( 0.45, fract( y * 34.0 ) ) );
  vec3 oben = mix( stock, mix( himmel, zenit, smoothstep( 0.3, 0.9, y ) ), smoothstep( dach - 0.012, dach + 0.012, y ) );
  vec3 unten = mix( haeuser, strasse, smoothstep( 0.0, 0.35, -y ) );
  return y > 0.0 ? oben : unten;
}
/* Ein Raum: Rueckgabe Farbe (schon mit Raumlicht), tief = Tiefe des Treffers */
vec3 irRaum( vec3 r, vec2 p, vec4 m, vec4 q, vec3 licht, float w ) {
  /* Hash ganzzahlig runden: interpoliert wackelt er um 1e-4, und sin()
     macht daraus sonst je Pixel einen anderen Raum (Rauschen). */
  float W = m.x, H = m.y, D = max( m.z, 0.3 ), s = floor( m.w + 0.5 );
  float yB = q.x, yD = q.y, stil = floor( q.z + 0.5 );
  float rz = max( r.z, 1e-4 );
  float quote = stil < 0.5 ? 0.64 : ( stil < 1.5 ? 1.0 : ( stil < 2.5 ? 0.93 : ( stil < 3.5 ? 0.6 : 0.88 ) ) );
  /* Negatives Licht heißt: In diesem Haus ist der Strom weg. */
  float ohneStrom = step( licht.r, -0.001 ); licht = abs( licht );
  float an = step( irH( s * 3.7 + 1.3 ), quote ) * ( 1.0 - ohneStrom );
  // Läden zuerst, dann Büros und Wohnungen. Die Zeit hängt am Raum und
  // bleibt beim Drehen der Kamera gleich.
  float start = stil > 1.5 && stil < 2.5 ? 0.02 : (stil < 1.5 ? 0.11 : 0.23);
  start += irH( s * 2.71 + 6.73 ) * 0.39;
  float schalter = smoothstep( start, start + 0.21, uIrNacht );
  float warm = irH( s * 1.39 + 0.23 );
  licht = mix( licht, mix( vec3(1.0,0.87,0.69),vec3(1.0,0.56,0.235),warm ),
               schalter * (stil < 0.5 ? 0.62 : 0.81) ) * ( 1.0 - 0.94 * ohneStrom );
  float tag = 1.0 - uIrNacht;
  /* Kasten */
  float tx = r.x > 1e-4 ? ( W - p.x ) / r.x : ( r.x < -1e-4 ? -p.x / r.x : 1e6 );
  float ty = r.y > 1e-4 ? ( yD - p.y ) / r.y : ( r.y < -1e-4 ? ( yB - p.y ) / r.y : 1e6 );
  float tz = D / rz;
  float t = min( tz, min( tx, ty ) );
  vec3 h = vec3( p, 0.0 ) + r * t;
  float hb = h.y - yB, RH = yD - yB;
  float tief = h.z / D;
  vec3 c = vec3( 0.7 );
  vec3 e = vec3( 0.0 );
  vec3 wand, boden, decke;
  if ( stil < 0.5 ) { wand = vec3( 0.70, 0.71, 0.72 ); boden = vec3( 0.20, 0.21, 0.23 ); decke = vec3( 0.80 ); }
  else if ( stil < 1.5 ) { wand = vec3( 0.74, 0.70, 0.63 ); boden = vec3( 0.52, 0.50, 0.47 ); decke = vec3( 0.86, 0.85, 0.83 ); }
  else if ( stil < 2.5 ) {
    /* Laeden: je Laden eine eigene Wand - warmgrau, dunkel oder hell */
    float lw = irH( s * 4.13 + 2.9 );
    wand = lw < 0.4 ? vec3( 0.62, 0.58, 0.53 ) : ( lw < 0.7 ? vec3( 0.30, 0.29, 0.28 ) : vec3( 0.74, 0.71, 0.66 ) );
    boden = vec3( 0.58, 0.47, 0.36 ); decke = vec3( 0.80, 0.79, 0.77 );
  }
  else if ( stil < 3.5 ) { wand = vec3( 0.80, 0.73, 0.62 ); boden = vec3( 0.44, 0.32, 0.23 ); decke = vec3( 0.88, 0.86, 0.82 ); }
  else { wand = vec3( 0.58, 0.46, 0.36 ); boden = vec3( 0.52, 0.48, 0.43 ); decke = vec3( 0.28, 0.25, 0.23 ); }
  float variante = irH( s * 1.91 + 7.0 );
  if ( tz <= tx && tz <= ty ) {
    /* Rueckwand */
    vec2 k = vec2( h.x, hb );
    c = wand;
    if ( stil < 0.5 ) {
      c *= 0.94 + 0.06 * step( 0.04, fract( k.x / 1.25 ) );
      float bild = irR( k, vec2( W * 0.3, 1.05 ), vec2( W * 0.7, 1.75 ), w );
      c = mix( c, variante < 0.5 ? vec3( 0.93, 0.94, 0.95 ) : vec3( 0.25, 0.32, 0.38 ), bild * step( 0.35, variante ) );
    } else if ( stil < 1.5 ) {
      c *= 0.92 + 0.08 * step( 0.03, fract( k.x / 1.5 ) );
      float feld = irR( k, vec2( W * 0.22, 0.6 ), vec2( W * 0.78, RH - 0.7 ), w );
      c = mix( c, vec3( 0.88, 0.83, 0.74 ), feld );
      e += feld * vec3( 1.0, 0.9, 0.75 ) * 0.35;
    } else if ( stil < 2.5 ) {
      for ( int i = 0; i < 5; i++ ) {
        float fy = 0.42 + float( i ) * 0.4;
        float brett = irR( k, vec2( 0.0, fy ), vec2( W, fy + 0.035 ), w );
        float zelle = floor( k.x / 0.26 );
        float hoch = 0.12 + 0.2 * irH( zelle * 3.1 + float( i ) * 7.7 + s );
        vec3 ware = mix( vec3( 0.72, 0.68, 0.6 ), vec3( 0.42, 0.47, 0.52 ), irH( zelle + float( i ) * 13.0 + s * 2.0 ) );
        ware = mix( ware, vec3( 0.55, 0.36, 0.3 ), step( 0.82, irH( zelle * 5.0 + float( i ) + s ) ) );
        float stueck = irR( vec2( fract( k.x / 0.26 ), k.y ), vec2( 0.12, fy + 0.035 ), vec2( 0.88, fy + 0.035 + hoch ), w / 0.26 );
        if ( k.y < 2.15 ) c = mix( mix( c, ware, stueck ), vec3( 0.3, 0.24, 0.19 ), brett );
      }
    } else if ( stil < 3.5 ) {
      float bild = irR( k, vec2( W * 0.35, 1.3 ), vec2( W * 0.65, 1.8 ), w );
      c = mix( c, vec3( 0.22, 0.2, 0.18 ), bild );
      c = mix( c, vec3( 0.62, 0.55, 0.46 ), irR( k, vec2( W * 0.38, 1.36 ), vec2( W * 0.62, 1.74 ), w ) );
    } else {
      c = mix( c, vec3( 0.38, 0.26, 0.18 ), step( k.y, 1.0 ) );
      float flaschen = step( 1.5, k.y ) * step( k.y, 2.1 ) * step( 0.55, fract( k.x / 0.12 ) );
      c = mix( c, vec3( 0.32, 0.4, 0.3 ), flaschen * step( 0.3, variante ) );
    }
  } else if ( tx <= ty ) {
    /* Seitenwand */
    c = wand * 0.86;
    if ( stil > 3.5 ) c = mix( c, vec3( 0.38, 0.26, 0.18 ), step( hb, 1.0 ) );
  } else if ( r.y < 0.0 ) {
    /* Boden */
    c = boden;
    vec2 f = vec2( h.x, h.z );
    if ( stil > 0.5 && stil < 1.5 ) c *= 0.9 + 0.1 * step( 0.03, fract( f.x / 1.2 ) ) * step( 0.03, fract( f.y / 1.2 ) );
    if ( stil > 1.5 && stil < 3.5 ) c *= 0.92 + 0.08 * step( 0.5, fract( f.x / 0.18 ) );
  } else {
    /* Decke mit Leuchten */
    c = decke;
    vec2 f = vec2( h.x, h.z );
    float lampe = 0.0;
    if ( stil < 0.5 ) lampe = irR( fract( f / vec2( 1.25, 1.2 ) ), vec2( 0.22, 0.25 ), vec2( 0.78, 0.75 ), w );
    else if ( stil < 1.5 ) lampe = irK( fract( f / 1.5 ), vec2( 0.5 ), 0.12, w / 1.5 );
    else if ( stil < 2.5 ) lampe = irK( fract( f / 0.9 ), vec2( 0.5 ), 0.08, w / 0.9 );
    else if ( stil < 3.5 ) lampe = irK( f, vec2( W * 0.5, D * 0.5 ), 0.22, w );
    else lampe = irK( fract( f / vec2( 1.3, 1.1 ) ), vec2( 0.5 ), 0.16, w / 1.2 );
    c = mix( c, vec3( 1.0 ), lampe );
    e += lampe * licht * ( 0.22 + 0.55 * an * ( 0.4 + 0.6 * uIrNacht ) );
  }
  /* Moebel: Ebenen von hinten nach vorn, weich ueberblendet.
     IR_EINFACH laesst sie weg: der Shader uebersetzt sich dann auf einer
     Intel-Grafik in 0,5 statt 3 Sekunden (gemessen), siehe tempo.js. */
  float zk;
#ifndef IR_EINFACH
  vec2 k; float a;
  if ( stil < 0.5 ) {
    bool besprechung = variante < 0.22;
    zk = clamp( D * 0.78, 1.2, D - 0.15 );
    if ( zk / rz < t ) {
      k = vec2( p.x + r.x * zk / rz, p.y + r.y * zk / rz - yB );
      float schrank = irR( k, vec2( W * irH( s + 2.0 ) * 0.4, 0.0 ), vec2( W * ( 0.55 + 0.4 * irH( s + 3.0 ) ), 1.05 ), w );
      float pflanze = irK( k, vec2( W * ( 0.15 + 0.7 * irH( s + 4.0 ) ), 1.25 ), 0.32, w );
      float topf = irR( k, vec2( W * ( 0.15 + 0.7 * irH( s + 4.0 ) ) - 0.18, 0.0 ), vec2( W * ( 0.15 + 0.7 * irH( s + 4.0 ) ) + 0.18, 0.5 ), w );
      c = mix( c, vec3( 0.62, 0.6, 0.57 ), schrank * step( 0.4, irH( s + 5.0 ) ) );
      c = mix( c, vec3( 0.25, 0.38, 0.24 ), clamp( pflanze, 0.0, 1.0 ) * step( 0.55, irH( s + 6.0 ) ) );
      c = mix( c, vec3( 0.2, 0.2, 0.21 ), topf * step( 0.55, irH( s + 6.0 ) ) );
    }
    zk = clamp( D * 0.42, 0.8, D - 0.6 );
    if ( zk / rz < t ) {
      k = vec2( p.x + r.x * zk / rz, p.y + r.y * zk / rz - yB );
      if ( besprechung ) {
        float tisch = irR( k, vec2( W * 0.12, 0.7 ), vec2( W * 0.88, 0.76 ), w );
        float bein = irR( k, vec2( W * 0.48, 0.0 ), vec2( W * 0.52, 0.72 ), w );
        c = mix( c, vec3( 0.36, 0.27, 0.2 ), max( tisch, bein ) );
      } else {
        float raster = 1.6, x0 = mod( k.x + raster * irH( s + 8.0 ), raster );
        float platte = irR( vec2( x0, k.y ), vec2( 0.08, 0.71 ), vec2( 1.48, 0.76 ), w );
        float wange = irR( vec2( x0, k.y ), vec2( 0.1, 0.0 ), vec2( 0.16, 0.71 ), w ) + irR( vec2( x0, k.y ), vec2( 1.4, 0.0 ), vec2( 1.46, 0.71 ), w );
        float schirm = irR( vec2( x0, k.y ), vec2( 0.52, 0.82 ), vec2( 1.04, 1.16 ), w );
        float fuss = irR( vec2( x0, k.y ), vec2( 0.76, 0.76 ), vec2( 0.8, 0.82 ), w );
        c = mix( c, vec3( 0.86, 0.85, 0.82 ), platte );
        c = mix( c, vec3( 0.3, 0.31, 0.33 ), clamp( wange + fuss, 0.0, 1.0 ) );
        c = mix( c, vec3( 0.06, 0.07, 0.08 ), schirm );
        e += schirm * vec3( 0.25, 0.35, 0.5 ) * ( 0.15 + 0.6 * an * uIrNacht );
      }
    }
    zk = max( 0.35, clamp( D * 0.42, 0.8, D - 0.6 ) - 0.5 );
    if ( zk / rz < t ) {
      k = vec2( p.x + r.x * zk / rz, p.y + r.y * zk / rz - yB );
      float raster = 1.6, x0 = mod( k.x + raster * irH( s + 8.0 ) + 0.18, raster );
      float lehne = irR( vec2( x0, k.y ), vec2( 0.62, 0.5 ), vec2( 1.06, 1.02 ), w );
      float sitz = irR( vec2( x0, k.y ), vec2( 0.6, 0.44 ), vec2( 1.08, 0.5 ), w );
      float bein = irR( vec2( x0, k.y ), vec2( 0.82, 0.05 ), vec2( 0.86, 0.44 ), w );
      c = mix( c, vec3( 0.11, 0.12, 0.13 ), clamp( lehne + sitz + bein, 0.0, 1.0 ) * step( 0.25, irH( s + 9.0 ) ) );
    }
  } else if ( stil < 1.5 ) {
    zk = D * 0.55;
    if ( zk / rz < t ) {
      k = vec2( p.x + r.x * zk / rz, p.y + r.y * zk / rz - yB );
      float theke = irR( k, vec2( W * 0.22, 0.0 ), vec2( W * 0.78, 1.08 ), w );
      float kante = irR( k, vec2( W * 0.21, 1.03 ), vec2( W * 0.79, 1.1 ), w );
      c = mix( c, vec3( 0.82, 0.79, 0.73 ), theke );
      c = mix( c, vec3( 0.95, 0.94, 0.9 ), kante );
      float topf = irR( k, vec2( W * 0.06, 0.0 ), vec2( W * 0.06 + 0.5, 0.55 ), w );
      float blatt = irK( k, vec2( W * 0.06 + 0.25, 1.15 ), 0.5, w );
      c = mix( c, vec3( 0.22, 0.34, 0.22 ), blatt * step( 0.3, variante ) );
      c = mix( c, vec3( 0.16, 0.16, 0.17 ), topf * step( 0.3, variante ) );
    }
    zk = D * 0.3;
    if ( zk / rz < t ) {
      k = vec2( p.x + r.x * zk / rz, p.y + r.y * zk / rz - yB );
      float pendel = irK( vec2( fract( k.x / 1.4 ) * 1.4, k.y ), vec2( 0.7, RH - 1.0 ), 0.13, w );
      c = mix( c, vec3( 1.0, 0.95, 0.85 ), pendel );
      e += pendel * licht * 1.4;
    }
  } else if ( stil < 2.5 ) {
    zk = D * 0.45;
    if ( zk / rz < t ) {
      k = vec2( p.x + r.x * zk / rz, p.y + r.y * zk / rz - yB );
      float art = irH( s + 11.0 );
      if ( art < 0.4 ) {
        float x0 = mod( k.x + 0.3, 1.1 );
        float rumpf = irK( vec2( x0, k.y * 0.55 ), vec2( 0.55, 1.22 * 0.55 ), 0.19, w );
        float kopf = irK( vec2( x0, k.y ), vec2( 0.55, 1.68 ), 0.1, w );
        float bein = irR( vec2( x0, k.y ), vec2( 0.47, 0.12 ), vec2( 0.63, 0.92 ), w );
        float sockel = irR( vec2( x0, k.y ), vec2( 0.35, 0.0 ), vec2( 0.75, 0.12 ), w );
        vec3 stoff = mix( vec3( 0.18, 0.2, 0.24 ), vec3( 0.62, 0.52, 0.42 ), irH( floor( ( k.x + 0.3 ) / 1.1 ) + s ) );
        c = mix( c, stoff, clamp( rumpf + bein, 0.0, 1.0 ) );
        c = mix( c, vec3( 0.88, 0.86, 0.82 ), max( kopf, sockel ) );
      } else if ( art < 0.75 ) {
        float stange = irR( k, vec2( 0.2, 1.48 ), vec2( W - 0.2, 1.52 ), w );
        float zelle = floor( k.x / 0.11 );
        float kleid = irR( k, vec2( 0.2, 0.62 + 0.25 * irH( zelle + s ) ), vec2( W - 0.2, 1.48 ), w ) * step( 0.25, fract( k.x / 0.11 ) );
        vec3 stoff = mix( vec3( 0.2, 0.22, 0.27 ), vec3( 0.7, 0.64, 0.56 ), irH( zelle * 1.7 + s ) );
        c = mix( mix( c, stoff, kleid ), vec3( 0.75 ), stange );
      } else {
        float podest = irR( k, vec2( W * 0.15, 0.0 ), vec2( W * 0.85, 0.8 ), w );
        float stueck = irR( vec2( fract( k.x / 0.45 ), k.y ), vec2( 0.25, 0.8 ), vec2( 0.75, 1.0 + 0.2 * irH( floor( k.x / 0.45 ) + s ) ), w / 0.45 ) * step( 0.8, k.y );
        c = mix( c, vec3( 0.9, 0.89, 0.86 ), podest );
        c = mix( c, vec3( 0.36, 0.3, 0.26 ), stueck * step( k.x, W * 0.85 ) * step( W * 0.15, k.x ) );
      }
    }
  } else if ( stil < 3.5 ) {
    zk = D * 0.55;
    if ( zk / rz < t ) {
      k = vec2( p.x + r.x * zk / rz, p.y + r.y * zk / rz - yB );
      float sofa = irR( k, vec2( W * 0.1, 0.0 ), vec2( W * 0.72, 0.82 ), w + 0.03 );
      float lampe = irR( k, vec2( W * 0.84 - 0.015, 0.0 ), vec2( W * 0.84 + 0.015, 1.4 ), w );
      float schirm = irR( k, vec2( W * 0.84 - 0.17, 1.38 ), vec2( W * 0.84 + 0.17, 1.66 ), w );
      vec3 stoff = mix( vec3( 0.36, 0.38, 0.34 ), vec3( 0.52, 0.36, 0.3 ), variante );
      c = mix( c, stoff, sofa );
      c = mix( c, vec3( 0.25 ), lampe );
      c = mix( c, vec3( 0.95, 0.88, 0.72 ), schirm );
      e += schirm * licht * ( 0.2 + 1.4 * an * uIrNacht );
    }
  } else {
    zk = D * 0.8;
    if ( zk / rz < t ) {
      k = vec2( p.x + r.x * zk / rz, p.y + r.y * zk / rz - yB );
      float theke = irR( k, vec2( 0.0, 0.0 ), vec2( W, 1.05 ), w );
      float maschine = irR( k, vec2( W * 0.6, 1.05 ), vec2( W * 0.6 + 0.55, 1.5 ), w );
      c = mix( c, vec3( 0.3, 0.2, 0.14 ), theke );
      c = mix( c, vec3( 0.62, 0.62, 0.6 ), maschine );
    }
    zk = D * 0.42;
    if ( zk / rz < t ) {
      k = vec2( p.x + r.x * zk / rz, p.y + r.y * zk / rz - yB );
      float x0 = mod( k.x + 0.2, 1.5 );
      float platte = irR( vec2( x0, k.y ), vec2( 0.4, 0.72 ), vec2( 1.1, 0.76 ), w );
      float fuss = irR( vec2( x0, k.y ), vec2( 0.73, 0.0 ), vec2( 0.77, 0.72 ), w );
      float stuhl = irR( vec2( x0, k.y ), vec2( 1.18, 0.0 ), vec2( 1.22, 0.9 ), w ) + irR( vec2( x0, k.y ), vec2( 1.1, 0.44 ), vec2( 1.42, 0.48 ), w );
      c = mix( c, vec3( 0.86, 0.84, 0.8 ), platte );
      c = mix( c, vec3( 0.18, 0.17, 0.16 ), clamp( fuss + stuhl, 0.0, 1.0 ) );
      float kugel = irK( vec2( fract( k.x / 1.5 ) * 1.5, k.y ), vec2( 0.75, RH - 0.75 ), 0.14, w );
      c = mix( c, vec3( 1.0, 0.9, 0.72 ), kugel );
      e += kugel * licht * 1.3;
    }
  }
#endif
  /* Licht im Raum: am Tag gedaempft gegen draussen, nachts an oder aus */
  float innenTag = stil > 1.5 && stil < 2.5 ? 0.72 : ( stil > 0.5 && stil < 1.5 ? 0.75 : ( stil > 3.5 ? 0.62 : 0.5 ) );
  /* Nicht jedes Fenster gleich hell: hinten im Buero brennt oft nur eine
     Lampe. Sonst sah ein Hochhaus nachts aus wie ein Schachbrett. */
  float daemmig = .40 + .64 * irH( s * 7.71 + 1.3 );
  float nachtL = mix(.065, ( .80 + .52*warm ) * daemmig, schalter);
  float L = mix( an * nachtL + ( 1.0 - an ) * 0.025, innenTag * ( 0.5 + 0.5 * an ), tag );
  /* hinten dunkler - am Tag gegen das Licht von draussen, nachts weg von den Deckenleuchten */
  L *= 1.0 - mix( 0.25, 0.3, tag ) * clamp( tief, 0.0, 1.0 );
  vec3 lf = mix( licht, vec3( 1.0 ), tag * 0.6 );
  vec3 farbe = c * L * lf + e * ( an + 0.25 * tag );
  /* Sichtschutz an der Scheibe: Jalousie (Buero) oder Vorhang (Wohnung) */
  zk = 0.05;
  float yWin = p.y + r.y * zk / rz;
  float xWin = p.x + r.x * zk / rz;
  if ( stil < 0.5 ) {
    float anteil = step( irH( s * 5.3 + 2.0 ), 0.34 ) * ( 0.15 + 0.45 * irH( s * 2.9 ) );
    float jal = smoothstep( H * ( 1.0 - anteil ) - w, H * ( 1.0 - anteil ) + w, yWin ) * step( 0.01, anteil );
    vec3 lamelle = vec3( 0.62, 0.61, 0.58 ) * ( 0.86 + 0.14 * step( 0.5, fract( yWin * 15.0 ) ) );
    farbe = mix( farbe, lamelle * mix( an * 0.9 + 0.06, 0.8, tag ), jal );
  } else if ( stil > 2.5 && stil < 3.5 ) {
    float links = W * ( 0.18 + 0.2 * irH( s * 4.1 ) ), rechts = W * ( 1.0 - 0.18 - 0.2 * irH( s * 6.7 ) );
    float bahn = max( 1.0 - smoothstep( links - w, links + w, xWin ), smoothstep( rechts - w, rechts + w, xWin ) );
    vec3 stoff = mix( vec3( 0.86, 0.82, 0.74 ), vec3( 0.55, 0.42, 0.36 ), step( 0.6, irH( s * 8.3 ) ) ) * ( 0.86 + 0.14 * sin( xWin * 26.0 ) );
    float glimm = an * uIrNacht;
    farbe = mix( farbe, stoff * mix( 0.06 + 0.9 * glimm, 0.82, tag ) + stoff * licht * glimm * 0.35, bahn );
    farbe = mix( farbe, vec3( 0.9, 0.88, 0.84 ) * mix( 0.05 + 0.8 * glimm, 0.85, tag ), 0.22 * step( 0.45, irH( s * 9.1 ) ) );
  }
  return farbe;
}
/* Eingangsnische: Laibung, Decke mit Downlight, Tuer mit Glas und Griff */
vec3 irNische( vec3 r, vec2 p, vec4 m, vec4 q, vec3 tuer, float w ) {
  float W = m.x, H = m.y, D = max( m.z, 0.15 );
  float stil = floor( q.z + 0.5 );
  float rz = max( r.z, 1e-4 );
  float tx = r.x > 1e-4 ? ( W - p.x ) / r.x : ( r.x < -1e-4 ? -p.x / r.x : 1e6 );
  float ty = r.y > 1e-4 ? ( H - p.y ) / r.y : ( r.y < -1e-4 ? -p.y / r.y : 1e6 );
  float tz = D / rz;
  float t = min( tz, min( tx, ty ) );
  vec3 h = vec3( p, 0.0 ) + r * t;
  vec3 laibung = stil < 0.5 ? vec3( 0.16, 0.165, 0.17 ) : ( stil < 1.5 ? vec3( 0.74, 0.71, 0.64 ) : ( stil < 2.5 ? vec3( 0.42, 0.26, 0.2 ) : vec3( 0.78, 0.74, 0.66 ) ) );
  float tag = 1.0 - uIrNacht;
  vec3 c; vec3 e = vec3( 0.0 );
  float licht = 0.0;
  if ( tz <= tx && tz <= ty ) {
    vec2 k = vec2( h.x, h.y );
    float th = min( H - 0.12, 2.36 );
    float blatt = irR( k, vec2( W * 0.06, 0.0 ), vec2( W * 0.94, th ), w );
    float glas = irR( k, vec2( W * 0.2, 0.95 ), vec2( W * 0.8, th - 0.2 ), w );
    float oben = irR( k, vec2( W * 0.06, th + 0.08 ), vec2( W * 0.94, H - 0.04 ), w );
    float griff = irR( k, vec2( W * 0.74, 0.9 ), vec2( W * 0.77, 1.3 ), w );
    float mitte = W > 1.6 ? irR( k, vec2( W * 0.495, 0.0 ), vec2( W * 0.505, th ), w ) : 0.0;
    c = laibung * 0.8;
    c = mix( c, tuer, blatt );
    vec3 drin = mix( vec3( 0.05, 0.06, 0.07 ), vec3( 1.0, 0.86, 0.62 ) * 0.9, uIrNacht * step( 0.3, irH( floor( m.w + 0.5 ) * 3.3 ) ) );
    vec3 gl = mix( drin, irSpiegel( normalize( r ) ), 0.35 * tag );
    c = mix( c, gl, max( glas, oben ) );
    c = mix( c, vec3( 0.75, 0.73, 0.68 ), max( griff, mitte * 0.7 ) );
    e += max( glas, oben ) * drin * uIrNacht * 0.6;
  } else if ( tx <= ty ) {
    c = laibung * ( 0.72 + 0.18 * ( 1.0 - h.z / D ) );
  } else if ( r.y < 0.0 ) {
    c = laibung * 0.9;
  } else {
    c = laibung * 0.62;
    float spot = irK( vec2( h.x, h.z ), vec2( W * 0.5, D * 0.5 ), 0.07, w );
    c = mix( c, vec3( 1.0 ), spot );
    e += spot * vec3( 1.0, 0.85, 0.62 ) * ( 0.3 + 1.5 * uIrNacht );
  }
  /* Lichtkegel des Downlights nachts auf Tuer und Laibung */
  float kegel = exp( -pow( ( h.y - H ) / ( H * 0.75 ), 2.0 ) ) * uIrNacht;
  float L = mix( 0.05 + 0.9 * kegel, 0.62, tag );
  return c * L * mix( vec3( 1.0, 0.82, 0.6 ), vec3( 1.0 ), tag ) + e;
}
/* Der Raum wird nur vorgemerkt und am Ende EINMAL gerechnet: irRaum ist
   gross, und jeder weitere Aufruf im Shader wuerde ihn verdoppeln. */
vec3 irGr, irGlicht, irGspiegel; vec2 irGp; vec4 irGm, irGq; float irGanteil, irGstark = 0.0;
void irAuftrag( vec3 r, vec2 p, vec4 m, vec4 q, vec3 licht, vec3 spiegel, float anteil, float stark ) {
  irGr = r; irGp = p; irGm = m; irGq = q; irGlicht = licht; irGspiegel = spiegel; irGanteil = anteil; irGstark = stark;
}
/* Eine Scheibe: setzt Deckkraft, liefert die Farbe als Eigenleuchten */
vec3 irScheibe( inout float alpha ) {
  vec3 r = vIrStrahl;
  vec3 rn = normalize( r );
  float w = irKantenW();
  float modus = floor( vIrRaum.w + 0.5 );
  float cosT = clamp( rn.z, 0.0, 1.0 );
  float fres = 0.04 + 0.62 * pow( 1.0 - cosT, 5.0 );
  vec3 spiegel = irSpiegel( rn );
  float tag = 1.0 - uIrNacht;
  if ( modus > 2.5 ) {
    alpha = clamp( 0.24 + fres * 1.1 + 0.08 * tag, 0.0, 0.92 );
    return spiegel * ( 0.55 + 0.45 * tag ) / max( alpha, 0.2 ) * ( fres + 0.1 * tag );
  }
  alpha = 1.0;
  if ( modus > 1.5 ) return irNische( r, vIrLokal, vIrMass, vIrRaum, vIrLicht, w );
  /* Stil 5: Milchglas (Oberlichter) - weich, nachts warm von innen */
  if ( floor( vIrRaum.z + 0.5 ) > 4.5 ) {
    float an = step( irH( floor( vIrMass.w + 0.5 ) * 2.3 + 0.7 ), 0.7 );
    /* dunkel getoent wie das Glas der Schaufenster, mit Schimmer von innen */
    vec3 milch = mix( vec3( 0.10, 0.105, 0.11 ), vec3( 0.17, 0.175, 0.18 ), vIrLokal.y / max( vIrMass.y, 0.1 ) );
    milch += an * vIrLicht * 0.05;
    vec3 tagFarbe = mix( milch, spiegel, 0.1 + 0.55 * fres );
    /* nachts ein gedaempfter Schein, kein Leuchtkasten */
    vec3 nachtFarbe = mix( vec3( 0.03 ), vIrLicht * 0.3, an );
    return mix( tagFarbe, nachtFarbe, uIrNacht );
  }
  irAuftrag( r, vIrLokal, vIrMass, vIrRaum, vIrLicht, spiegel, clamp( fres * ( 1.0 - 0.55 * uIrNacht ) + mix( 0.34, 0.10, uIrNacht ), 0.0, 0.92 ), 1.0 );
  return vec3( 0.0 );
}
`;
  /* Einem Material den Innenraum geben. extra.fragKopf (GLSL vor main)
     und extra.flaeche (GLSL fuer Modus 0, darf diffuseColor setzen) sind
     fuer das Spiel - die Flaechen der Erdgeschosse im selben Aufruf. */
  const IR_PATCH = { einfach: false, materialien: new Set() };
  /* Raeume mit oder ohne Moebel (Grafikstufe). Die Programme beider
     Fassungen bleiben je Material erhalten, siehe customProgramCacheKey. */
  function setzeInnenraumDetail(einfach) {
    if (IR_PATCH.einfach === !!einfach) return;
    IR_PATCH.einfach = !!einfach;
    for (const m of IR_PATCH.materialien) m.needsUpdate = true;
  }
  function innenraumPatch(material, key, extra) {
    const ex = extra || {};
    IR_PATCH.materialien.add(material);
    material.onBeforeCompile = (sh) => {
      sh.uniforms.uIrNacht = IR_UNIFORMS.uIrNacht;
      sh.uniforms.uIrHimmel = IR_UNIFORMS.uIrHimmel;
      sh.vertexShader = IR_VERT_KOPF + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + IR_VERT_RUMPF);
      sh.fragmentShader = (IR_PATCH.einfach ? '#define IR_EINFACH\n' : '') + IR_FRAG_KOPF + (ex.fragKopf || '') + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 irEmit = vec3( 0.0 );
  if ( vIrRaum.w > 0.5 ) {
    float irA = 1.0;
    irEmit = irScheibe( irA );
    diffuseColor.rgb = vec3( 0.025, 0.028, 0.03 );
    diffuseColor.a = irA;
  }` + (ex.flaeche ? ' else {\n' + ex.flaeche + '\n  }' : '') + `
  if ( irGstark > 0.0 ) irEmit += irGstark * mix( irRaum( irGr, irGp, irGm, irGq, irGlicht, irKantenW() ) * vec3( 0.92, 0.95, 0.97 ), irGspiegel, irGanteil );
`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += irEmit;');
    };
    material.customProgramCacheKey = () => 'innenraum-' + key + (IR_PATCH.einfach ? '-einfach' : '');
    material.userData.innenraum = true;
    return material;
  }
  /* Je Bild aus dem Spiel: nacht 0..1, himmel die Hintergrundfarbe. */
  function setzeInnenraumLicht(nacht, himmel) {
    IR_UNIFORMS.uIrNacht.value = nacht;
    if (himmel) IR_UNIFORMS.uIrHimmel.value.copy(himmel);
  }
  /* Eine Scheibe mit Raum in einen Stapel: Mittelpunkt (x, y, z), Drehung
     ry wie Batch.panel (Normale nach +z, gedreht), Breite b, Hoehe h.
     raum = { D, yB, yD, stil, modus, seed, licht: [r, g, b] }. */
  function fensterInStapel(f, b, h, x, y, z, ry, raum) {
    const nx = Math.sin(ry), nz = Math.cos(ry);
    const tx = nz, tz = -nx;                     // cross(oben, Normale)
    const ecken = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (const [a, c] of ecken) {
      const u = a * b, v = c * h;
      f.p.push(x + tx * (u - b / 2), y + (v - h / 2) + (f.oy || 0), z + tz * (u - b / 2));
      f.n.push(nx, 0, nz);
      f.lo.push(u, v);
      f.ma.push(b, h, raum.D, raum.seed);
      f.ra.push(raum.yB, raum.yD, raum.stil, raum.modus);
      const L = raum.licht || [1, 1, 1];
      f.li.push(L[0], L[1], L[2]);
    }
  }
  function fensterStapel() { return { p: [], n: [], lo: [], ma: [], ra: [], li: [] }; }
  function fensterGeometrie(f) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(f.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(f.n, 3));
    g.setAttribute('aIrLokal', new THREE.Float32BufferAttribute(f.lo, 2));
    g.setAttribute('aIrMass', new THREE.Float32BufferAttribute(f.ma, 4));
    g.setAttribute('aIrRaum', new THREE.Float32BufferAttribute(f.ra, 4));
    g.setAttribute('aIrLicht', new THREE.Float32BufferAttribute(f.li, 3));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  const TOWERS = [
    { name: 'Glasraster', wall: 0x233c48, trim: 0xa4b4bc, glass: [0x426876, 0x527f8d, 0x315967, 0x69929b] },
    { name: 'Kalkstein', wall: 0xb8b5a8, trim: 0xd8d3c5, glass: [0x294c5c, 0x365f6b, 0x254453, 0x526d72] },
    { name: 'Backstein & Kupfer', wall: 0x735449, trim: 0xb28561, glass: [0x365e65, 0x45717a, 0x254c57, 0x62858a] },
    { name: 'Silberband', wall: 0x526069, trim: 0xc8cdd0, glass: [0x46687f, 0x627f91, 0x365b73, 0x8199a4] },
  ];
  innenraumPatch(materials.innenGlas, 'turm');
  for (const k of ['innenGlas', 'fassadenGlas']) if (materials[k]) materials[k].defines = Object.assign(materials[k].defines || {}, { GLANZ_OHNE_UMGEBUNG: '' });
  /* Lobby-Pflanze: ein grober Busch ueber dem Topf (einmal erzeugt). */
  const busch = (() => {
    /* Lange Blaetter, die aus der Mitte aufsteigen und ueberhaengen */
    const P = [], g = new THREE.BufferGeometry(); let s = 11; const zf = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 17; i++) { const w = i * 2.4 + zf() * .5, hoch = .35 + zf() * .75, l = .52 + zf() * .30, b = .056 + zf() * .034, co = Math.cos(w), si = Math.sin(w), Q = [];
      for (let k = 0; k <= 2; k++) { const t = k / 2, r = .04 + l * t * (.55 + .45 * t) * (1.15 - hoch * .55), y = -.36 + hoch * 1.05 * t - .42 * t * t * t, br = b * Math.sin(Math.PI * Math.min(1, .22 + t * .78)) + .004; Q.push([co * r - si * br, y, si * r + co * br], [co * r + si * br, y, si * r - co * br]); }
      for (let k = 0; k < 2; k++) { const a = Q[k * 2], c = Q[k * 2 + 1], d = Q[k * 2 + 2], e = Q[k * 2 + 3]; for (const T of [[a, d, c], [c, d, e], [a, c, d], [c, e, d]]) for (const v of T) P.push(...v); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
  })();
  /* Rueckspruenge ueber einem Hochhaus im selben Stil: gleiche Scheiben mit
     Raeumen dahinter, gleiche Pfeiler und Baender, aber ohne Lobby.
     stufen: [{ w, h, d, y }], y ueber dem Fuss der Gruppe. */
  function createAufsatz(stufen, variant, seed) {
    const auf = { solid: new Batch(), glazing: fensterStapel(), lamps: new Batch() }, group = new THREE.Group();
    stufen.forEach((s, i) => createTower(s.w, s.h, s.d, variant, seed + i * 19, { auf, y: s.y }));
    const panes = new THREE.Mesh(fensterGeometrie(auf.glazing), materials.innenGlas); panes.name = 'Glazing'; panes.castShadow = false; panes.receiveShadow = true; panes.renderOrder = 2;
    group.add(auf.solid.mesh(materials.stone, 'Structure'), panes, auf.lamps.mesh(materials.light, 'OfficeLights')); group.name = 'WEB_HERO_Aufsatz';
    return group;
  }
  function createTower(w, h, d, variant = 0, seed = 0, opt = null) {
    const auf = opt && opt.auf;
    if (![w, h, d].every(Number.isFinite) || Math.min(w, h, d) <= 0) throw new Error('Invalid tower dimensions');
    const kind = ((variant % TOWERS.length) + TOWERS.length) % TOWERS.length, style = TOWERS[kind];
    const solid = auf ? auf.solid : new Batch(), glazing = auf ? auf.glazing : fensterStapel(), rooms = new Batch(), lamps = auf ? auf.lamps : new Batch();
    if (auf) solid.oy = glazing.oy = lamps.oy = opt.y;
    const group = new THREE.Group();
    const lobby = auf ? 0 : Math.min(4.2, h * 0.18), floors = Math.max(1, Math.floor((h - lobby) / 3.15));
    const rise = (h - lobby - 0.36) / floors;
    const roomDepth = Math.min(3.6, Math.min(w, d) * 0.28);
    // Real space behind the glass: the opaque core is recessed by several
    // metres. Collision remains the original closed building envelope.
    solid.box(w - roomDepth * 2, h - 0.12, d - roomDepth * 2, 0, (h - 0.12) / 2, 0, 0x696963);
    solid.box(w, 0.12, d, 0, 0.06, 0, 0x8c8b83);
    solid.box(w, 0.12, d, 0, h - 0.06, 0, 0x494b51); // exact walkable roof; no invisible crown
    for (let floor = 0; floor <= floors; floor++) {
      const y = lobby + floor * rise;
      solid.box(w - 0.08, 0.16, d - 0.08, 0, y + 0.08, 0, 0xa6a59c);
    }
    /* CITY V2 Stufe 8A: Sockel, Portal, Raumlicht und Lobby je Turmstil.
       Die Geschosse zeigen ihre Bueros im Glas (innenraumPatch) - jede
       Scheibe ein eigener Raum mit Licht an oder aus, Jalousie oder nicht.
       Die Lobby bleibt echter Raum hinter klarem Glas und ist eingerichtet. */
    const sockel = [0x2a2d31, 0x8a8478, 0x382e2a, 0x2c3236][kind];
    const portal = [0x1d2023, 0x4a463f, 0x2a211c, 0x23282c][kind];
    const wandStein = [0xcfc7b8, 0xe0d8c6, 0xc9b7a2, 0xd3d2cd][kind];
    const licht = [[0.92, 0.97, 1.06], [1.0, 0.96, 0.88], [1.0, 0.92, 0.8], [0.95, 0.98, 1.05]][kind];
    const turmHash = Math.floor(Math.abs(seed) * 0.6180339 + w * 1.37 + h * 0.71 + d * 2.03 + kind * 5.1) % 997;
    // Nachts bleibt die Krone lesbar. Ein gezeichneter Stapel für alle
    // Leuchtstreifen des Turms. Das begehbare Flachdach bleibt eben.
    const akzent = [0x73cddc,0xffd58f,0xeeae64,0xaac6ff][kind];
    const dunkel = [0x263e50,0x554539,0x40302d,0x273b4d][kind];
    const rahmen = [0x58808a,0xcab993,0xb68159,0x8c9da9][kind];
    const doorW = Math.min(2.25, Math.max(w, d) * 0.24);
    for (let face = 0; face < 4; face++) {
      const width = face % 2 ? d : w, depth = face % 2 ? w : d, ry = face * Math.PI / 2;
      const local = (x, z) => [Math.cos(ry) * x + Math.sin(ry) * z, -Math.sin(ry) * x + Math.cos(ry) * z];
      const bar = (bw, bh, bd, x, y, inset, color) => {
        const [px, pz] = local(x, depth / 2 - inset); solid.leiste(bw, bh, bd, px, y, pz, color, ry, bh > bw);
      };
      const scheibe = (bw, bh, x, y, raum) => {
        const [px, pz] = local(x, depth / 2 - 0.015); fensterInStapel(glazing, bw, bh, px, y, pz, ry, raum);
      };
      const inside = (batch, bw, bh, bd, x, y, inset, color) => {
        const [px, pz] = local(x, depth / 2 - inset); batch.box(bw, bh, bd, px, y, pz, color, ry);
      };
      const cols = Math.max(2, Math.floor((width - 0.5) / (kind === 1 ? 2.9 : 2.5)));
      const step = (width - 0.5) / cols;
      const column = [0.19, 0.9, 0.74, 0.32][kind];
      const band = [0.46, 0.98, 0.79, 1.06][kind];
      for (let col = 0; col < cols; col++) {
        const x = -width / 2 + 0.25 + (col + 0.5) * step;
        if (!auf) scheibe(step - column, lobby - 0.18, x, lobby / 2,
          { D: roomDepth, yB: -0.09, yD: lobby - 0.09, stil: 1, modus: 3, seed: (turmHash + face * 31 + col) % 997, licht });
        for (let floor = 0; floor < floors; floor++) {
          const base = lobby + floor * rise, y = base + rise / 2;
          scheibe(step - column, rise - band, x, y, {
            D: roomDepth - 0.08, yB: 0.16 - band / 2, yD: rise - band / 2 - 0.1, stil: 0, modus: 1,
            seed: (turmHash * 3 + floor * 11 + col * 7 + face * 3 + kind * 17) % 997, licht });
        }
      }
      // Profilierte Pfeiler, Glasbänder und gestaffelte Lichtkämme.
      // Rahmen enden 1 cm innerhalb der Hülle. Das Relief belegt
      // den freien Zentimeter und ragt nie in die Kletterbahn.
      const stein = kind===1 || kind===2;
      const fuss = lobby+.38;
      const kopf = h-.12;
      const rand = width/2-.25;
      /* Nur die Vorderseite: von den anderen fuenf Seiten der millimeterduennen
         Leisten sieht man nie etwas, sie kosteten aber zehn von zwoelf Dreiecken. */
      const blatt=(batch,b,l,x,y,tiefe,c)=>{const [px,pz]=local(x,depth/2-tiefe);batch.panel(b,l,px,y,pz,c,ry);};
      const leiste=(b,l,x,y,c)=>blatt(lamps,b,l,x,y,0,c);
      const feld=(b,l,x,y,c)=>blatt(solid,b,l,x,y,.002,c);
      for(let j=0;j<=cols;j++){
        const x=-rand+j*step, a=Math.abs(2*j/cols-1);
        const hoehe=Math.min(kopf-fuss,stein ? rise*(3.25-2.2*a) : rise*(1+(j%2)*.55));
        const streifen=j===0||j===cols?.36:stein?column*.73:column;
        if(stein)feld(.136,kopf-fuss-hoehe,x,(fuss+kopf-hoehe)/2,rahmen);
        feld(streifen,hoehe,x,kopf-hoehe/2,dunkel);
        leiste(stein?.092:.064,hoehe-.23,x,kopf-hoehe/2,akzent);
        if(stein && a<.99){
          for(let s of [-1,1])leiste(.045,hoehe*.69,x+s*.16,kopf-hoehe*.365,akzent);
        }
      }
      for(let i=1;i<floors;i++){
        const y=lobby+i*rise;
        if(!stein || i%4===0){
          feld(width-.52,stein?.09:kind===3?.30:.13,0,y,stein?dunkel:rahmen);
        }
      }
      if(!auf)leiste(width-.36,.085,0,lobby+.04,akzent);
      leiste(width-.28,.095,0,h-.23,akzent);
      // Columns and floor bands have depth, but stay inside the existing collision box.
      // Columns start on the plinth, so the two never share a plane.
      for (let col = 0; col <= cols; col++) {
        const x = -width / 2 + 0.25 + col * step;
        bar(col === 0 || col === cols ? Math.min(0.5, column) : column,
          auf ? h - 0.22 : h - 0.67, 0.18, x, auf ? (h - 0.22) / 2 : 0.45 + (h - 0.67) / 2, 0.106, stein ? style.wall : rahmen);
      }
      for (let floor = 0; floor <= floors; floor++) {
        const y = lobby + floor * rise;
        bar(width - 0.2, floor === floors ? Math.min(band, 0.45) : band,
          0.16, 0, y, 0.093, stein ? style.wall : dunkel);
      }
      bar(width, 0.16, 0.12, 0, h - 0.25, 0.073, style.trim);
      if (auf) continue;
      // Stone plinth instead of the thin base trim: the lobby stands on it.
      bar(width, 0.45, 0.12, 0, 0.225, 0.06, sockel);
      /* Lobby: beleuchtete Steinwand am Kern, Lichtbaender unter der
         Decke, Pflanzen; vorn Empfang und Portal, an den anderen Seiten
         Sitzgruppen. Alles innerhalb der Kiste, nichts beruehrt das Glas. */
      const kern = width - roomDepth * 2;
      if (kern > 1.2) {
        inside(rooms, kern * 0.72, lobby - 1.05, 0.05, 0, 0.12 + (lobby - 1.05) / 2 + 0.35, roomDepth - 0.025, wandStein);
        inside(lamps, kern * 0.72, 0.04, 0.03, 0, lobby - 0.42, roomDepth - 0.06, 0xfff0d6);
        /* Holzlamellen vor der Steinwand, dazwischen ein grosses Bild */
        const tafel = (bw, bh, x, y, inset, color) => { const [px, pz] = local(x, depth / 2 - inset); rooms.panel(bw, bh, px, y, pz, color, ry); };
        const wb = kern * .72, latten = Math.min(26, Math.max(8, Math.round(wb / .34))), bild = Math.min(wb * .34, 2.6), my = 0.12 + (lobby - 1.05) / 2 + 0.35, hy = lobby - 1.15;
        for (let i = 0; i < latten; i++) { const x = -wb / 2 + (i + .5) * wb / latten; if (Math.abs(x) < bild / 2 + .12) continue; tafel(.10, hy, x, my, roomDepth - .075, i % 3 ? 0x7a5236 : 0x6b4630); }
        tafel(bild, hy * .62, 0, my, roomDepth - .078, 0x20262b);
        const toene = [[0xc9723b, 0x2f5d73, 0xe4d3ae], [0x3f6f5a, 0xd9b04f, 0xe8e2d2], [0x8a3f4b, 0x25384f, 0xd8c3a0]][(kind + face) % 3];
        tafel(bild * .90, hy * .24, 0, my + hy * .17, roomDepth - .096, toene[0]); tafel(bild * .42, hy * .28, -bild * .24, my - hy * .12, roomDepth - .096, toene[1]); tafel(bild * .42, hy * .28, bild * .24, my - hy * .12, roomDepth - .096, toene[2]);
      }
      inside(lamps, width - 1.0, 0.02, 0.1, 0, lobby - 0.03, roomDepth * 0.45, 0xf6f2ea);
      for (const sx of [-1, 1]) {
        const px = sx * (width / 2 - 0.85);
        if (Math.abs(px) < 1.2) continue;
        inside(rooms, 0.55, 0.6, 0.55, px, 0.42, roomDepth * 0.5, 0x2b2e31);
        const [bx, bz] = local(px, depth / 2 - roomDepth * 0.5);
        rooms.geometry(busch, 0x47603e, new THREE.Matrix4().makeTranslation(bx, 1.2, bz));
      }
      if (face === 0) {
        inside(rooms, Math.min(3.2, width * 0.3), 1.0, 0.7, 0, 0.62, roomDepth * 0.58, 0xd6cec0);
        inside(rooms, Math.min(3.3, width * 0.31), 0.05, 0.76, 0, 1.145, roomDepth * 0.58, 0xf0ece4);
        // Portal: dark jambs and lintel around the door; the door is the lobby glass.
        // 4 mm behind the column face and below the floor band: no shared plane.
        const sturz = lobby - band / 2 - 0.18;
        for (const sx of [-1, 1]) bar(0.2, sturz - 0.16 - 0.45, 0.14, sx * (doorW / 2 + 0.1), 0.45 + (sturz - 0.16 - 0.45) / 2, 0.074, portal);
        bar(doorW + 0.4, 0.32, 0.14, 0, sturz, 0.074, portal);
        bar(0.05, sturz - 0.16 - 0.45, 0.038, 0, 0.45 + (sturz - 0.16 - 0.45) / 2, 0.031, portal);
      } else if (width > 5) {
        for (const sx of [-1, 1]) inside(rooms, Math.min(1.8, width * 0.18), 0.42, 0.7, sx * width * 0.2, 0.33, roomDepth * 0.55, 0x34383d);
        inside(rooms, 0.8, 0.36, 0.6, 0, 0.3, roomDepth * 0.55, 0x6b5a48);
      }
    }
    if (auf) return null;
    const interior = new THREE.LOD(); interior.name = 'OfficeDetails';
    interior.addLevel(rooms.mesh(materials.stone, 'OfficeFurniture'), 0);
    interior.addLevel(new THREE.Group(), 64);      // Empfang und Sitzgruppen hinter getoentem Glas
    const panes = new THREE.Mesh(fensterGeometrie(glazing), materials.innenGlas);
    panes.name = 'Glazing'; panes.castShadow = false; panes.receiveShadow = true; panes.renderOrder = 2;
    group.add(solid.mesh(materials.stone, 'Structure'), panes, lamps.mesh(materials.light, 'OfficeLights'), interior);
    group.name = 'WEB_HERO_Hochhaus_' + style.name;
    group.userData = { visualKind: 'tower', variant: kind, floors: floors + 1, roofHeight: h,
      footprint: { width: w, depth: d }, roomDepth, source: 'native-geometry' };
    return group;
  }

  function loft(batch, sections, color) {
    const rings = sections.map(([z, w, low, high]) => {
      const b = Math.min(0.065, (high - low) * 0.3, w * 0.13);
      return [[-w + b, low, z], [w - b, low, z], [w, low + b, z], [w, high - b, z],
        [w - b, high, z], [-w + b, high, z], [-w, high - b, z], [-w, low + b, z]];
    });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < 8; j++) {
      const next = (j + 1) % 8;
      batch.quad(rings[i][j], rings[i][next], rings[i + 1][next], rings[i + 1][j], color);
    }
    batch.polygon(rings[0].slice().reverse(), color);
    batch.polygon(rings[rings.length - 1], color);
  }
  let carSerial = 0;
  const carCache = new Map();
  let wheelGeometry;
  function wheel() {
    if (wheelGeometry) return wheelGeometry;
    const b = new Batch(), tire = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 20).toNonIndexed();
    b.geometry(tire, 0x181c23, new THREE.Matrix4().makeRotationZ(Math.PI / 2)); tire.dispose();
    for (const sx of [-1, 1]) {
      const rim = new THREE.CylinderGeometry(0.235, 0.235, 0.014, 16).toNonIndexed();
      const m = new THREE.Matrix4().makeRotationZ(Math.PI / 2); m.setPosition(sx * 0.127, 0, 0);
      b.geometry(rim, 0x3b444c, m); rim.dispose();
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5;
        b.beam([sx * 0.139, 0, 0], [sx * 0.139, Math.cos(angle) * 0.215, Math.sin(angle) * 0.215], 0.024, 0.045, 0xc1cbd0);
      }
    }
    wheelGeometry = b.finish(); return wheelGeometry;
  }
  // Three silhouettes in addition to the city fleet. Everything in metres,
  // +z is the nose. Cockpit, driver IK and collision use the same dimensions.
  const editions = [
    { name:'Aster GT', roof:1.62, hip:.655, belt:.96, nose:.75, a:.28, c:-.84, tail:-1.85, width:.715, leather:0x9b5438 },
    { name:'Regent', roof:1.72, hip:.74, belt:1.035, nose:.865, a:.43, c:-1.12, tail:-1.76, width:.752, leather:0xb49571 },
    { name:'Summit', roof:1.87, hip:.855, belt:1.115, nose:1.005, a:.58, c:-1.46, tail:-1.78, width:.785, leather:0x69423c }
  ];
  const enamel = Object.assign(new THREE.MeshPhongMaterial({vertexColors:true, shininess:74, specular:0x93a7bd}),{defines:{GLANZ_LACK:''}});
  function carSpec(kind) {
    const premium=editions[kind-3], sport=kind===3, suv=kind===5;
    const spec=premium || {name:['Fastback','Crossover','Sportkombi'][kind],
      roof:1.98,hip:.96,belt:1.13,nose:kind===1?.99:.91,a:.62,c:[-1,-1.23,-1.46][kind],
      tail:-1.65,width:.78,leather:0x3b4149};
    // Vorn ist +z, links also +x: dort sitzt der Fahrer.
    const seat={x:.44,y:spec.hip,z:premium?-.065:.12};
    const wheel={x:seat.x,y:seat.y+.276,z:seat.z+.437,r:.174,tilt:.32};
    return {...spec,premium:!!premium,sport,suv,seat,wheel};
  }

  function cabin(b, spec) {
    const {seat, wheel:w, leather, belt, roof, sport, premium}=spec;
    const h=seat.y, z=seat.z, dark=0x20242b, alloy=premium?0xbab4a8:0x65727c;
    // Innenraum folgt dem Sitz und der konkreten Frontscheibe. Der Transporter
    // hat z.B. eine um fast einen halben Meter vorgezogene Sitzgruppe.
    const classic=spec.art==='klassiker', two=spec.zweisitzer || spec.art==='pickup' || spec.art==='van';
    const panel=Math.min((spec.foot||1.05)-.06, Math.max(w.z+.28,z+.79));
    const accent=classic?0x874e30:sport?0xc95537:premium?0xd4b886:0x7696a2;
    const floor=spec.floor ?? .412;
    b.box(1.69,.035,panel-(two?z-.32:Math.max(spec.tail,-1.34)),0,floor-.018,
      (panel+(two?z-.32:Math.max(spec.tail,-1.34)))*.5,0x181e24);
    for (const x of [-.44,.44]) {
      b.box(.409,Math.max(.03,h-.212-floor),.39,x,(floor+h-.212)*.5,z+.073,0x191c20);
      b.box(.064,.078,.056,x-Math.sign(x)*.291,h-.058,z+.092,0xb63c2b);
      b.beam([x,h-.058,z-.105],[x,h+.35,z-.158],.306,.051,leather);
      b.box(.177,.018,.02,x,h+.268,z-.122,accent);
      b.softBox(.51,.124,.515,x,h-.163,z+.085,leather);
      b.beam([x,h-.11,z-.153],[x,h+.395,z-.216],.49,.117,leather);
      b.softBox(.276,.189,.112,x,h+.525,z-.23,leather);
      for (const s of [-1,1]) {
        b.beam([x+s*.204,h-.092,z-.104],[x+s*.179,h+.34,z-.166],.074,.12,dark);
        b.box(.017,.094,.017,x+s*.073,h+.423,z-.213,alloy);
      }
    }
    if(!two){
      const rear=Math.max(spec.tail+.22,Math.min(z-.77,-.88)), hh=sport?.306:.415;
      b.softBox(1.48,.126,.46,0,h-.158,rear+.08,leather);
      b.softBox(1.45,hh+.095,.14,0,h+.075,rear-.16,leather);
      for(const x of [-.444,.444])b.softBox(.289,.148,.135,x,h+hh,rear-.157,leather);
    }else{
      b.box(1.59,Math.max(.26,belt-.39),.063,0,(belt+.39)/2,z-.317,dark);
    }
    b.softBox(.262,.158,.917,0,h-.056,z+.35,dark);
    b.softBox(.226,.038,.31,0,h+.037,z+.178,leather);
    b.box(.151,.015,.152,0,h+.04,z+.469,alloy);
    b.beam([0,h+.04,z+.47],[0,h+.143,z+.443],.026,.03,alloy);
    b.box(.058,.046,.069,0,h+.141,z+.44,dark);
    const dash=belt-.03;
    b.softBox(1.69,.216,.302,0,dash-.099,panel,dark);
    b.box(1.58,.024,.021,0,dash-.074,panel-.153,accent);
    b.box(.346,.125,.11,w.x,w.y-.046,panel-.142,0x13181e);
    const sz=classic?.16:premium?.338:.258;
    b.box(sz+.032,.158,.065,0,dash-.012,panel-.176,0x101419);
    b.box(sz,.119,.012,0,dash-.009,panel-.212,classic?0x694634:0x194462);
    for(let i=0;i<3;i++)b.box(sz*(.42+.16*i),.009,.008,0,dash+.023-i*.03,panel-.222,i===0?0x91dcde:accent);
    for(const s of [-1,1]){
      b.box(.093,.053,.012,w.x+s*.078,w.y-.046,panel-.201,classic?0xe0d4ac:0x418fa2);
      b.box(.065,.012,.008,w.x+s*.078,w.y-.043,panel-.21,0xeaf0ec);
      b.box(.048,.347,two?1.12:1.88,s*.859,belt-.187,two?z+.16:-.244,dark);
      b.box(.058,.052,.53,s*.82,belt-.162,z,leather);
      b.box(.039,.021,.134,s*.817,belt-.081,z+.228,alloy);
      b.box(.123,.055,.022,s*.723,dash-.089,panel-.157,0x0d1016);
    }
    // Wheel plane tilted back toward the driver at its lower edge.
    const rim=new THREE.TorusGeometry(w.r,.018,6,24).toNonIndexed();
    const matrix=new THREE.Matrix4().makeRotationX(w.tilt);
    matrix.setPosition(w.x,w.y,w.z);
    b.geometry(rim,0x191c21,matrix);rim.dispose();
    b.beam([w.x,w.y,w.z],[w.x,belt-.09,panel],.069,.069,dark);
    b.softBox(.122,.091,.056,w.x,w.y,w.z,dark);
    for(const s of [-1,1]) {
      b.beam([w.x,w.y-.02,w.z],[w.x+s*w.r,w.y-.022,w.z-.006],.032,.037,alloy);
      b.beam([w.x,w.y-.014,w.z],[w.x+s*.047,w.y-.149,w.z-.049],.019,.022,alloy);
      b.box(.077,.037,.121,w.x+s*.104,floor+.022,z+.667,0x33373f);
    }
    if(!spec.offen)b.softBox(.194,.052,.04,0,roof-.167,spec.a+.052,dark);
  }

  function premiumWheel(kind) {
    if (rims.has(kind)) return rims.get(kind);
    const b=new Batch(), n=kind===4?12:kind===5?6:5;
    const cylinder=(r,width,x,c)=>{
      const geo=new THREE.CylinderGeometry(r,r,width,24).toNonIndexed();
      const m=new THREE.Matrix4().makeRotationZ(Math.PI/2);
      m.setPosition(x,0,0);b.geometry(geo,c,m);geo.dispose();
    };
    cylinder(.35,.235,0,0x11161d);
    for (const s of [-1,1]) {
      cylinder(.264,.014,s*.12,0xb5c2c9);cylinder(.243,.014,s*.129,0x232e39);
      cylinder(.18,.012,s*.137,0x515b62);cylinder(.059,.026,s*.153,0xb2c0c6);
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n;
        const p=(angle,r)=>[s*.149,Math.sin(angle)*r,Math.cos(angle)*r];
        b.beam(p(a,.04),p(a+.132,.247),.021,kind===4?.026:.038,0xd4e1e9);
        if(n<10)b.beam(p(a+.07,.11),p(a-.182,.246),.017,.02,0x929fa9);
      }
    }
    const geo=b.finish();rims.set(kind,geo);return geo;
  }
  const rims=new Map();
  function motorhaube(b,S,c) {
    // Smooth changes in curvature, crisp longitudinal ridges.
    const n=S.nose, h=S.belt;
    const rings=[[.946,.91,h-.041],[1.105,.939,h-.017],[1.36,.951,h-.03],
      [1.71,.935,h-.032-(h-n)*.34],[1.986,.911,n+.068],[2.143,.876,n+.032],
      [2.251,.82,n+.012],[2.284,.767,n]].map(([z,x,y])=>{
        const f=(z-.946)/1.338;
        const low=.268+.116*f*f*f;
        const a=[[x-.051,low,z],[x,low+.087,z],[x,y-.134,z],[x-.027,y-.067,z],
          [x-.09,y-.022,z],[x*.75,y+.006,z],[x*(.58-.18*f),y-.006,z],[x*.25,y+.009,z]];
        return [...a,[0,y+.014,z],...a.slice().reverse().map(([x,y,z])=>[-x,y,z])];
      });
    for(let i=1;i<rings.length;i++)for(let j=0;j<rings[i].length;j++){
      const p=rings[i-1],q=rings[i],k=(j+1)%p.length;
      b.quad(p[j],p[k],q[k],q[j],c);
    }
    b.polygon(rings[0].slice().reverse(),c);
    b.polygon(rings[rings.length-1],c);
  }
  function carParts(color, kind) {
    const key=color+':'+kind;
    if(carCache.has(key))return carCache.get(key);
    const open=new Batch(),trim=new Batch(),glass=new Batch(),lights=new Batch();
    const S=carSpec(kind),{premium,sport,suv,roof,belt,nose,width,tail}=S;
    const graphite=0x151e2a, chrome=sport?0x70818e:0xc2cbd1;
    const roofBase=roof-.079, foot=1.105, body=.942;
    // The thin sill leaves actual footwells below the dash.
    loft(open,[[-2.28,.738,.339,.43],[-1.91,.924,.25,.35],[1.82,.924,.25,.35],[2.28,.745,.339,.43]],color);
    loft(open,[[-2.28,.764,.383,belt-.176],[-2.074,.916,.279,belt-.067],
      [tail,.937,.265,belt+.016],[-1.42,.911,.27,belt-.013]],color);
    if(premium)motorhaube(open,S,color);
    else loft(open,[[.942,.91,.279,belt-.041],[1.12,.93,.267,belt-.017],
      [1.525,.941,.264,belt-.067],[2.042,.912,.303,nose+.04],[2.284,.767,.39,nose]],color);
    for(const s of [-1,1]){
      // Sculpted rocker, waist and shoulder crease between the wheel arches.
      const flank=[[-1.68,.928,belt-.012],[-1.36,.97,belt+.018],[-.52,.953,belt+.01],
        [.76,.949,belt-.021],[1.35,.968,belt-.035],[1.77,.929,belt-.127]];
      const slices=flank.map(([z,x,y])=>[[s*.852,.296,z],[s*(x-.026),.32,z],[s*(x-.011),.452,z],
        [s*x,y-.143,z],[s*(x+.006),y-.077,z],[s*(x-.053),y,z],[s*.843,y,z]]);
      for(let i=1;i<slices.length;i++)for(let j=0;j<6;j++){
        const P=slices[i-1],Q=slices[i];
        const q=[P[j],P[j+1],Q[j+1],Q[j]];
        open.quad(...(s>0?q:q.reverse()),color);
      }
      trim.beam([s*.955,.327,-.967],[s*.955,.327,.974],.038,.052,graphite);
      trim.beam([s*.958,.356,-.975],[s*.958,.356,.976],.017,.018,chrome);
      for(const z of [-1.36,1.36]){
        let prev;
        for(let i=0;i<=12;i++){
          const a=Math.PI*i/12;
          const p=[s*.982,.345+.383*Math.sin(a),z+.387*Math.cos(a)];
          if(prev)trim.beam(prev,p,suv?.044:.022,suv?.047:.024,suv?graphite:0x384553);
          prev=p;
        }
      }
      const A=[s*.889,belt-.018,foot], B=[s*width,roofBase,S.a],
            C=[s*width,roofBase,S.c], D=[s*.889,belt+.008,tail];
      trim.beam(A,B,.05,.058,graphite);open.beam(B,A,.054,.041,color);
      trim.beam(B,C,.052,.056,graphite);trim.beam(D,A,.03,.048,graphite);
      trim.beam([s*.898,belt+.013,tail],[s*.898,belt-.015,foot],.018,.021,chrome);
      open.beam(C,D,sport?.141:.109,.11,color);
      const post=sport?-.64:-.37;
      trim.beam([s*.879,belt,post],[s*width,roofBase,post-.082],.046,.094,graphite);
      if(s>0)glass.quad(D,C,B,A,0xffffff);else glass.quad(A,B,C,D,0xffffff);
      for(const z of (sport?[-.362]:[-.92,.025]))trim.softBox(.021,.027,.165,s*.961,belt-.113,z,chrome);
      trim.beam([s*.955,belt-.08,post],[s*.944,.391,post-.042],.009,.012,graphite);
      trim.beam([s*.865,belt,.674],[s*.99,belt+.077,.624],.027,.023,graphite);
      open.softBox(.151,.085,.187,s*.997,belt+.092,.598,color);
      trim.box(.117,.056,.013,s*.997,belt+.092,.5,0x72889a);
      if(suv)trim.beam([s*.64,roof-.012,-1.37],[s*.64,roof-.012,.444],.036,.025,chrome);
      // Blade lamps turn the corner into the fender.
      trim.softBox(.426,.129,.034,s*.553,nose-.068,2.284,graphite);
      lights.beam([s*.357,nose-.066,2.303],[s*.739,nose-.037,2.304],.021,.029,0xe3f6ff);
      lights.beam([s*.739,nose-.037,2.304],[s*.916,nose+.008,2.041],.022,.03,0xe3f6ff);
      lights.beam([s*.729,nose-.038,2.303],[s*(sport?.649:.726),nose-.119,2.303],.024,.018,0xe0f3ff);
      trim.softBox(.247,.105,.032,s*.588,.492,2.282,graphite);
      trim.softBox(.197,.066,.028,s*.571,.431,-2.283,chrome);
      trim.box(.167,.041,.018,s*.571,.431,-2.303,graphite);
    }
    glass.quad([-.889,belt-.018,foot],[.889,belt-.018,foot],[width,roofBase,S.a],[-width,roofBase,S.a],0xffffff);
    glass.quad([-.889,belt+.008,tail],[-width,roofBase,S.c],[width,roofBase,S.c],[.889,belt+.008,tail],0xffffff);
    loft(open,[[S.c-.084,width-.044,roofBase-.03,roof-.06],[S.c+.141,width+.021,roofBase,roof-.009],
      [S.a-.22,width+.018,roofBase,roof],[S.a+.06,width-.021,roofBase-.027,roof-.062]],color);
    if(premium){
      trim.softBox(width*1.63,.028,(S.a-S.c)*.68,0,roof-.012,(S.a+S.c)*.5,0x192837);
      trim.beam([-.66,roofBase-.014,S.a],[.66,roofBase-.014,S.a],.028,.052,graphite);
      for(const s of [-1,1]){
        // Side air intakes, lower doors, roof rail and c-pillar surround.
        trim.beam([s*.763,.44,2.273],[s*.38,.44,2.294],.028,.032,chrome);
        trim.beam([s*.678,.421,2.296],[s*.725,nose-.128,2.295],.036,.022,graphite);
        trim.beam([s*.962,.492,-.963],[s*.962,.418,.961],.012,.013,chrome);
        trim.beam([s*(width+.017),roofBase,S.a],[s*(width+.017),roofBase,S.c],.022,.025,chrome);
        if(sport){
          for(let j=0;j<3;j++)trim.beam([s*.966,.507,.734+j*.045],[s*.967,.747,.806+j*.045],.019,.032,graphite);
        }else if(suv){
          trim.beam([s*.889,belt,-1.07],[s*width,roofBase,-1.12],.052,.085,graphite);
          trim.softBox(.084,.082,1.861,s*.956,.289,0,graphite);
        }else trim.box(.017,.016,1.918,s*.964,belt-.132,.004,chrome);
      }
      if(sport){
        open.softBox(1.46,.052,.118,0,belt-.034,-2.16,color);
        trim.softBox(1.442,.035,.149,0,belt-.016,-2.214,graphite);
      }
    }
    trim.softBox(.727,nose-.46,.041,0,(nose+.406)/2,2.284,graphite);
    if(kind===4)for(let i=-9;i<=9;i++)trim.box(.009,.289,.014,i*.033,.64,2.309,chrome);
    else for(let j=0;j<4;j++)trim.box(.66,.011,.013,0,.473+(nose-.55)*j/3,2.309,0x697882);
    trim.softBox(.245,.082,.021,0,.539,2.309,0xc0c7ca);
    trim.softBox(1.491,.059,.046,0,.385,2.274,graphite);
    trim.softBox(1.483,.111,.038,0,belt-.251,-2.281,0x2a2029);
    trim.softBox(.311,.102,.016,0,belt-.399,-2.29,0xb3bfc9);
    if(premium)lights.box(1.39,.022,.021,0,belt-.222,-2.307,0xeb3236);
    cabin(trim,S);
    const result=[open.finish(),trim.finish(),glass.finish(),lights.finish()];
    carCache.set(key,result);return result;
  }
  const werkstatt = { get Batch() { return Batch; }, materials, enamel, loft, cabin, wheel, premiumWheel };
  let editionSerial=0;
  /* ---- Gewoelbte Karosserien aus karosse.js ----
     Je Bauart einmal gerechnet (weiss), der Lack kommt als Faerbung dazu. */
  const karossen=new Map(), lacke=new Map(), raeder=new Map(), KA=typeof window!=='undefined'&&window.CITY_KAROSSE&&!/[?&]karosse=alt/.test(window.location?window.location.search:'')?window.CITY_KAROSSE:null;
  function karosse(kind,S){
    if(!karossen.has(kind)){
      const k=KA.bauen(THREE,S,0xffffff,werkstatt,1), f=KA.bauen(THREE,S,0xffffff,werkstatt,.40);
      k.teile.forEach((g,i)=>{g.userData.fernForm=f.teile[i];}); k.brems.userData.fernForm=f.brems;  karossen.set(kind,k);
    }
    return karossen.get(kind);
  }
  function gelackt(kind,S,farbe){
    const key=kind+':'+farbe; if(lacke.has(key))return lacke.get(key);
    const c=new THREE.Color(farbe), g=karosse(kind,S).teile[0], h=faerbe(g,c); if(g.userData.fernForm)h.userData.fernForm=faerbe(g.userData.fernForm,c); lacke.set(key,h); return h;
  }
  function faerbe(g,c){
    const a=g.attributes.color.array, n=new Float32Array(a.length);
    /* grau = Blech, alles andere (zweite Dachfarbe) bleibt */
    for(let i=0;i<a.length;i+=3){ const b=Math.abs(a[i]-a[i+2])<.004; n[i]=a[i]*(b?c.r:1); n[i+1]=a[i+1]*(b?c.g:1); n[i+2]=a[i+2]*(b?c.b:1); }
    const h=new THREE.BufferGeometry(); for(const k in g.attributes)h.setAttribute(k,g.attributes[k]); h.setAttribute('color',new THREE.BufferAttribute(n,3)); h.setIndex(g.index); h.boundingSphere=g.boundingSphere; return h;
  }
  function radNeu(S){ const art=S.art||(S.sport?'sport':S.suv?'suv':S.premium?'limo':'stadt'), r=S.rad||.35, key=art+r; if(!raeder.has(key)){ const g=KA.rad(THREE,art,1), f=KA.rad(THREE,art,.4), k=r/.35; g.scale(art==='muscle'?1.16:1,k,k); f.scale(art==='muscle'?1.16:1,k,k); g.userData.fernForm=f; raeder.set(key,g); } return raeder.get(key); }
  Object.assign(werkstatt,{ka:KA,karosse,gelackt,radNeu});
  function createCar(color, variant, fleet) {
    // Weitere Bauarten (Pickup, Kleinbus, Cabrio ...) baut wagen.js.
    if (variant >= 6 && window.CITY_WAGEN) return window.CITY_WAGEN.baue(THREE, werkstatt, variant, color);
    // Separate sequences keep the variety of civilian cars independent of taxis.
    const kind = variant === undefined ? (fleet ? [3,0,4,1,5,2,4,3,5][editionSerial++ % 9] : carSerial++ % 3)
      : ((variant % 6) + 6) % 6;
    const spec=carSpec(kind);
    // Deeper lacquer tones leave headroom for specular highlights.
    if(spec.premium || KA)color=new THREE.Color(color).multiplyScalar(spec.sport?.66:.74).getHex();
    const neu = KA ? karosse(kind,spec) : null;
    const g = new THREE.Group(), parts = neu ? [gelackt(kind,spec,color),neu.teile[1],neu.teile[2],neu.teile[3]] : carParts(color, kind), wheels = [];
    const mats = [spec.premium || neu ? enamel : materials.trim, materials.trim, materials.windows, materials.light];
    parts.forEach((geo, i) => { const m = new THREE.Mesh(geo, mats[i]); m.name = ['Body', 'Trim', 'Windows', 'LED'][i]; m.castShadow = i < 2; m.receiveShadow = true; g.add(m); });
    for (const sx of [-1, 1]) for (const z of [1.36, -1.36]) {
      const steer = new THREE.Group(), roll = new THREE.Mesh(neu ? radNeu(spec) : spec.premium ? premiumWheel(kind) : wheel(), materials.trim);
      steer.position.set(sx * (neu ? 0.852 : 0.93), 0.35, z); steer.add(roll); g.add(steer);
      steer.name = (z > 0 ? 'Front' : 'Rear') + (sx < 0 ? 'Left' : 'Right');
      wheels.push({ steer, roll, front: z > 0 });
    }
    const brake = new THREE.MeshBasicMaterial({ color: 0x8d292b });
    const tail = new Batch();
    for (const sx of [-1, 1]) tail.box(0.415, 0.047, 0.022, sx * 0.51, spec.belt-.263, -2.308, 0xffffff);
    if (neu) { const m = new THREE.Mesh(neu.brems, brake); m.name = 'BrakeLights'; g.add(m); } else g.add(tail.mesh(brake, 'BrakeLights'));
    if (neu) g.userData.seite = neu.seite;
    g.name = 'WEB_HERO_' + spec.name;
    g.userData.cockpit = spec;
    g.userData.visualKind = 'modern-car'; g.userData.lack = color; g.userData.variant = kind; g.userData.roofHeight = spec.roof;
    g.userData.collisionHull = { halfWidth: 1.10, halfLength: 2.32, roof: spec.roof };
    g.userData.cityMotion = { wheels, brake, speed: 0, yaw: null, steering: 0 };
    return g;
  }
  /* Weisse Karosserie einer Bauart: geparkte Wagen werden instanziert und
     bekommen ihren Lack als Instanzfarbe (game.js, Parkstreifen). */
  function parkKarosserie(kind) { const k=((kind % 6) + 6) % 6; if(KA)return karosse(k,carSpec(k)).teile[0]; return carParts(0xffffff, ((kind % 6) + 6) % 6)[0]; }
  function updateCar(g, speed, dt) {
    const m = g.userData.cityMotion;
    if (!m || !Number.isFinite(speed) || !Number.isFinite(dt) || dt <= 0) return;
    const step = Math.min(dt, 0.1), yaw = g.rotation.y;
    const turn = m.yaw === null ? 0 : Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw));
    const target = Math.abs(turn) < 0.8 && speed > 0.3 ? clamp(Math.atan(2.72 * turn / step / Math.max(3, speed)), -0.45, 0.45) : 0;
    m.steering += (target - m.steering) * blend(10, step);
    for (const wheel of m.wheels) {
      wheel.roll.rotation.x = (wheel.roll.rotation.x + speed * step / (m.radius || 0.35)) % (Math.PI * 2);
      if (wheel.front) wheel.steer.rotation.y = m.steering;
    }
    m.brake.color.setHex(speed < 0.1 || (speed - m.speed) / step < -1.1 ? 0xff4038 : 0x8d292b);
    m.speed = speed; m.yaw = yaw;
  }

  let utilityWheelGeometry;
  // Truck and bus bodies already contain working interiors. Refine their shell
  // and animate the existing axles without replacing passenger or traffic data.
  function createTruck(type, color) {
    if (!KA) return null;
    const { g, wheels } = KA.laster(THREE, werkstatt, type, color);
    finishUtilityVehicle(g, type, color, wheels, true); return g;
  }
  function finishUtilityVehicle(g, type, color, wheels, fertig) {
    const L = type.laenge, B = type.breite, cargo = type.art !== 'bus';
    const detail = new Batch(), lights = new Batch(), tail = new Batch();
    if (fertig) {
      for (const sx of [-1, 1]) { tail.box(0.30, 0.10, 0.04, sx * (B / 2 - 0.24), 0.62, -L / 2 + 0.0, 0xffffff); tail.box(0.16, 0.035, 0.03, sx * (B / 2 - 0.2), 2.60, -L / 2 + 0.0, 0xffffff); }
      const brake = new THREE.MeshBasicMaterial({ color: 0x8d292b }); g.add(tail.mesh(brake, 'BrakeLights'));
      g.userData.cityMotion = { wheels, brake, speed: 0, yaw: null, steering: 0, radius: 0.46 };
      g.userData.visualKind = 'modern-truck'; g.userData.collisionHull = { halfWidth: B / 2 + 0.09, halfLength: L / 2 + 0.1, roof: 2.75 };
      return;
    }
    if (!utilityWheelGeometry) utilityWheelGeometry = wheel().clone().scale(1.25, 0.46 / 0.35, 0.46 / 0.35);
    const retiredWheelGeometry = new Set();
    for (const axle of wheels) {
      if (!axle.roll.userData.sharedFleetWheel) retiredWheelGeometry.add(axle.roll.geometry);
      axle.roll.geometry = utilityWheelGeometry; axle.roll.material = materials.trim;
      axle.roll.rotation.set(0, 0, 0);
    }
    for (const old of retiredWheelGeometry) if (old !== utilityWheelGeometry) old.dispose();
    const front = L / 2;
    detail.box(B - 0.2, 0.16, 0.11, 0, 0.43, front - 0.02, 0x24313a);
    detail.box(B * 0.53, 0.37, 0.035, 0, 0.91, front + 0.061, 0x26353f);
    for (let i = 0; i < 5; i++) detail.box(B * 0.46, 0.018, 0.02, 0, 0.77 + i * 0.065, front + 0.084, 0x87979e);
    for (const sx of [-1, 1]) {
      detail.box(0.14, 0.22, 0.2, sx * (B / 2 - 0.02), 1.82, front - 0.4, 0x29353d);
      detail.box(0.15, 0.06, 0.64, sx * (B / 2 - 0.03), 0.39, front - 1.1, 0x6e808b);
      lights.box(0.44, 0.055, 0.04, sx * (B / 2 - 0.41), 0.72, front + 0.075, 0xeaf5fa);
      tail.box(0.27, 0.09, 0.04, sx * (B / 2 - 0.3), 0.66, -L / 2 - 0.025, 0xffffff);
      if (cargo) {
        // Corrugated cargo panels, reflective safety stripe and rear loading door.
        for (let i = 0; i < 11; i++) detail.box(0.026, 1.9, 0.045, sx * (B / 2 + 0.065), 1.6,
          -L / 2 + 0.2 + i * (L - 3.0) / 10, 0xb0bac1);
        detail.box(0.026, 0.105, L - 2.8, sx * (B / 2 + 0.067), 0.59, -1.3, 0xdcbf68);
      } else {
        detail.box(0.025, 0.08, L - 0.6, sx * (B / 2 + 0.014), 1.37, 0, 0xc5d5db);
      }
    }
    if (cargo) {
      for (const x of [-B / 2 + 0.12, 0, B / 2 - 0.12]) detail.box(0.045, 2.04, 0.035, x, 1.6, -L / 2 - 0.07, 0x7c8b96);
      // Sloping fairing above the cab stays below the existing cargo roof.
      loft(detail, [[front - 2.22, B * 0.47, 2.34, 2.71], [front - 0.35, B * 0.4, 2.34, 2.4]], color);
    }
    g.add(detail.mesh(materials.trim, 'UtilityBodyDetails'), lights.mesh(materials.light, 'DaytimeLED'));
    const brake = new THREE.MeshBasicMaterial({ color: 0x8d292b });
    g.add(tail.mesh(brake, 'BrakeLights'));
    g.userData.cityMotion = { wheels, brake, speed: 0, yaw: null, steering: 0, radius: 0.46 };
    g.userData.visualKind = cargo ? 'modern-truck' : 'modern-bus';
    g.userData.collisionHull = { halfWidth: B / 2 + 0.09, halfLength: L / 2 + 0.1, roof: cargo ? 2.75 : 2.7 };
  }

  const fleetWheelCache = new Map();
  function fleetWheels(g, width, front, rear, radius) {
    if (!fleetWheelCache.has(radius)) fleetWheelCache.set(radius,
      wheel().clone().scale(1.15, radius / 0.35, radius / 0.35));
    const wheels = [];
    for (const z of [front, rear]) for (const side of [-1, 1]) {
      const steer = new THREE.Group(), roll = new THREE.Mesh(fleetWheelCache.get(radius), materials.trim);
      roll.userData.sharedFleetWheel = true;
      steer.position.set(side * (width / 2 - 0.12), radius, z);
      steer.add(roll); g.add(steer); wheels.push({ steer, roll, front: z === front });
    }
    return wheels;
  }
  const signCache = new Map();
  function fleetSign(g, text, w, h, x, y, z, ry = 0) {
    if (typeof document === 'undefined') return;
    if (!signCache.has(text)) {
      const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 96;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#172832'; ctx.fillRect(0, 0, 512, 96);
      ctx.fillStyle = '#e8f1e8'; ctx.font = 'bold 47px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(text, 256, 65, 495);
      const texture = new THREE.CanvasTexture(canvas);
      signCache.set(text, new THREE.MeshBasicMaterial({ map: texture }));
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signCache.get(text));
    m.name = 'FleetSign'; m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
  }
  function createAmbulance() {
    const g = new THREE.Group(), body = new Batch(), glass = new Batch(), trim = new Batch(), leds = new Batch(), tail = new Batch();
    const white = 0xdce2df, red = 0xc04b37, dark = 0x27333a;
    // A separate hollow cab and chamfered patient module, with a real sill.
    body.softBox(2.06, 1.87, 3.24, 0, 1.365, -0.85, white);
    loft(body, [[1.98, 0.94, 0.44, 1.17], [2.62, 0.88, 0.49, 1.02]], white);
    body.softBox(1.91, 0.12, 1.13, 0, 2.05, 1.30, white);
    body.box(1.9, 0.1, 1.85, 0, 0.58, 1.54, dark);
    for (const sx of [-1, 1]) {
      body.box(0.08, 0.59, 1.27, sx * 0.94, 0.915, 1.345, white);
      body.box(0.075, 0.91, 0.10, sx * 0.915, 1.6, 0.78, white);
      body.beam([sx * 0.91, 1.99, 1.86], [sx * 0.91, 1.17, 2.25], 0.075, 0.075, white);
      glass.quad([sx * 0.918, 1.22, 0.83], [sx * 0.918, 1.98, 0.83],
        [sx * 0.918, 1.98, 1.81], [sx * 0.918, 1.22, 2.16], 0xb7d6db);
      body.box(0.026, 0.26, 3.05, sx * 1.039, 1.14, -0.86, red);
      trim.box(0.027, 0.07, 4.72, sx * 1.04, 0.60, -0.02, 0xe6d187);
      trim.box(0.065, 0.29, 0.20, sx * 1.07, 1.71, 1.95, dark);
      trim.box(0.03, 0.08, 0.20, sx * 0.963, 1.17, 1.04, dark);
      leds.box(0.39, 0.11, 0.035, sx * 0.65, 0.97, 2.625, 0xe0edf2);
      tail.box(0.13, 0.30, 0.026, sx * 0.85, 0.93, -2.483, 0xffffff);
      // Six-arm emergency-service symbol, no third-party logo texture.
      for (const angle of [0, Math.PI / 3, -Math.PI / 3]) {
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle);
        trim.geometry(box, 0x2f6883, new THREE.Matrix4().compose(new THREE.Vector3(sx * 1.042, 1.72, -0.68), q,
          new THREE.Vector3(0.012, 0.53, 0.15)));
      }
      // Patient module rear doors and handles.
      trim.box(0.83, 0.55, 0.026, sx * 0.50, 1.88, -2.483, 0x526b73);
      trim.box(0.035, 0.25, 0.035, sx * 0.08, 1.31, -2.497, 0x92a5aa);
      fleetSign(g, 'RETTUNG 112', 1.35, 0.24, sx * 1.051, 2.11, -0.72, sx * Math.PI / 2);
    }
    glass.quad([-0.87, 1.23, 2.24], [0.87, 1.23, 2.24], [0.87, 1.99, 1.90], [-0.87, 1.99, 1.90], 0xa7c6cc);
    trim.box(0.035, 1.69, 0.025, 0, 1.34, -2.498, dark);
    trim.box(1.66, 0.18, 0.10, 0, 0.46, 2.64, dark);
    trim.box(0.86, 0.25, 0.03, 0, 0.90, 2.638, dark);
    for (let i = 0; i < 4; i++) trim.box(0.78, 0.014, 0.015, 0, 0.82 + i * 0.055, 2.659, 0x869a9f);
    // Die Kabine endet vor dem Patientenraum. Dieselben Anker bestimmen
    // das Lenkrad und beide Hände der Sanitäterin.
    const seat={x:.44,y:1.168,z:1.168,scale:.865};
    const wheel={x:seat.x,y:1.432,z:1.588,r:.159,tilt:.591};
    const ambulance={seat,wheel,roof:2.05,belt:1.384,zweisitzer:true,
      floor:.63,foot:2.058,a:1.861,leather:0x344352,name:'Rettung'};
    cabin(trim,ambulance);
    trim.box(.29,.10,.118,-.39,1.421,1.847,0x172129);
    trim.box(.198,.057,.009,-.39,1.427,1.783,0x58bee8);
    for(let i=0;i<4;i++)trim.box(.019,.017,.013,-.238+i*.037,1.391,1.771,i===0?0xc85645:0x4ca281);
    g.userData.cockpit=ambulance;
    g.add(body.mesh(materials.trim, 'AmbulanceBody'), trim.mesh(materials.trim, 'AmbulanceEquipment'),
      glass.mesh(materials.glass, 'AmbulanceCabGlass'), leds.mesh(materials.light, 'AmbulanceLED'));
    const beacons = new THREE.Group();
    for (const sx of [-1, 1]) {
      const b = new Batch();
      b.box(0.49, 0.13, 0.26, sx * 0.32, 2.39, 0.52, 0x458df2);
      b.box(0.10, 0.11, 0.21, sx * 0.98, 2.17, -2.10, 0x458df2);
      beacons.add(b.mesh(materials.light, 'BlueBeacon'));
    }
    g.add(beacons); g.userData.blaulicht = beacons;
    g.userData.fahrerSitz = seat;
    const brake = new THREE.MeshBasicMaterial({ color: 0x8d292b });
    g.add(tail.mesh(brake, 'BrakeLights'));
    g.userData.cityMotion = { wheels: fleetWheels(g, 2.1, 1.76, -1.64, 0.41), brake, speed: 0, yaw: null, steering: 0, radius: 0.41 };
    g.userData.collisionHull = { halfWidth: 1.12, halfLength: 2.72, roof: 2.46 };
    g.userData.visualKind = 'modern-ambulance';
    return g;
  }
  let busZahl = 0;
  function createBus(type, color) {
    const g = new THREE.Group(), body = new Batch(), interior = new Batch(), glass = new Batch(), light = new Batch(); if (KA) body.fase = .03;
    const L = type.laenge, B = type.breite, front = L / 2;
    const paint = new THREE.Color(color).lerp(new THREE.Color(0x34474b), 0.42).getHex();
    const floor = 0.57, seatY = 1.12, windowBottom = 1.16, windowTop = 2.43;
    // The aisle is hollow. No full body box through passengers' legs.
    body.softBox(B, 0.20, L, 0, 0.44, 0, 0x394750);
    body.softBox(B, 0.22, L, 0, 2.59, 0, 0xd3d9d5);
    interior.box(B - 0.17, 0.06, L - 0.20, 0, floor - 0.03, 0, 0x454e51);
    interior.box(0.68, 0.008, L - 1.7, 0, floor + 0.004, -0.45, 0x6b7370);
    body.box(B, 0.58, 0.08, 0, 0.86, -front + 0.04, paint);
    body.box(B - 0.08, 0.58, 0.10, 0, 0.86, front - 0.05, paint);
    body.box(B - 0.06, 1.32, 0.08, 0, 1.81, -front + 0.04, 0xd3d9d5);
    if (KA) { body.box(B - .5, .78, .03, 0, 1.98, -front - .008, 0x10161b); body.box(1.5, .20, 2.2, 0, 2.76, -front + 2.4, 0xb9c0bf); body.box(1.2, .16, 1.4, 0, 2.75, front - 2.6, 0xb9c0bf); for (const s of [-1, 1]) body.box(.06, 1.24, .06, s * (B / 2 - .05), 1.81, -front + .02, 0x9aa3a5); }
    for (const sx of [-1, 1]) {
      body.box(0.08, 0.59, L - 0.15, sx * (B / 2 - 0.04), 0.865, 0, paint);
      body.box(0.022, 0.09, L - 0.3, sx * (B / 2 + 0.011), 1.105, 0, 0x9aaeb0);
      glass.panel(L - 0.25, windowTop - windowBottom, sx * (B / 2 - 0.026),
        (windowTop + windowBottom) / 2, 0, 0xb7d1d6, sx * Math.PI / 2);
      for (let i = 0; i <= 6; i++) body.box(0.09, 1.29, 0.075,
        sx * (B / 2 - 0.044), 1.805, -front + 0.13 + i * (L - 0.26) / 6, 0x283b42);
      interior.box(0.036, 0.036, L - 1.25, sx * 0.43, 2.29, -0.12, 0xd6b650);
      light.box(0.065, 0.016, L - 1.1, sx * 0.69, 2.468, 0, 0xe4ebdb);
      for (const z of [-2.6, -0.1, 2.4]) interior.box(0.035, 1.72, 0.035, sx * 0.42, 1.43, z, 0xd6b650);
    }
    glass.panel(B - 0.17, 1.29, 0, 1.805, front - 0.018, 0xadc7d1);
    const seats = [];
    const addSeat = (x, z, driver = false) => {
      const shade = driver ? 0x29363e : 0x3a6672;
      interior.softBox(0.53, 0.10, 0.48, x, seatY - 0.06, z + 0.035, shade);
      interior.softBox(0.52, 0.56, 0.09, x, seatY + 0.23, z - 0.22, shade);
      interior.box(0.18, seatY - floor - 0.10, 0.17, x, (floor + seatY - 0.10) / 2, z, 0x9ba8a8);
      interior.box(0.42, 0.045, 0.10, x, seatY + 0.525, z - 0.22, 0xc4cccc);
      seats.push({ x, y: seatY + 0.06, z, ry: 0, fahrer: driver, scale: 0.94, floor });
    };
    addSeat(0.65, front - 1.25, true);
    // Interleave both sides so a bounded real-person pool fills the cabin evenly.
    for (const z of [-2.8, -1.55, -0.3, 0.95]) for (const sx of [-1, 1]) addSeat(sx * 0.75, z);
    interior.box(B - 0.26, 0.16, 0.45, 0, 1.43, front - 0.56, 0x27343c);
    interior.box(0.61, 0.74, 0.055, 0.65, 0.97, front - 1.57, 0xb7c3c0);
    interior.box(0.13, 0.20, 0.11, -0.55, 1.43, front - 1.28, 0x384c5b);
    const wheelRing = new THREE.TorusGeometry(0.2, 0.026, 6, 18).toNonIndexed();
    interior.geometry(wheelRing, 0x1e2b32, new THREE.Matrix4().makeRotationX(1.18).setPosition(0.65, 1.45, front - 0.846)); wheelRing.dispose();
    // Fahrpult mit Schaltern, Fahrkartenleser und Speichen.
    interior.box(.53,.19,.107,.65,1.525,front-.595,0x141d2a);
    interior.box(.28,.093,.017,.65,1.536,front-.657,0x5482a1);
    for(let i=0;i<4;i++)interior.box(.036,.024,.021,.325+i*.053,1.516,front-.683,i===0?0xe4674c:0x73c198);
    interior.box(.189,.145,.096,-.55,1.57,front-1.28,0x09131f);
    interior.box(.149,.098,.022,-.55,1.57,front-1.344,0x6abfe6);
    interior.box(.391,.029,.021,.65,1.45,front-.846,0x313345);
    interior.box(.13,.054,.107,.65,1.451,front-.846,0x171f26);
    interior.box(.41,.152,.093,.65,seatY+.641,front-1.47,0x263344);
    // Front and centre folding-door seams and contrasting step edges.
    for (const z of [front - 0.73, -0.35]) {
      for (const dz of [-0.48, 0, 0.48]) body.box(0.013, 1.78, 0.028, -B / 2 - 0.004, 1.42, z + dz, 0x28383f);
      interior.box(0.25, 0.012, 0.91, 0.20 - B / 2, floor + 0.006, z, 0xd8bd62);
    }
    g.add(body.mesh(materials.trim, 'BusShell'), interior.mesh(materials.stone, 'BusInterior'),
      glass.mesh(materials.glass, 'BusGlass'), light.mesh(materials.light, 'BusCeilingLights'));
    const wheels = fleetWheels(g, B, front - 1.3, -front + 1.6, 0.46);
    // Reuse the existing vehicle motion and conservative collision envelope.
    finishUtilityVehicle(g, type, paint, wheels);
    g.userData.sitzplaetze = seats; g.userData.floorHeight = floor;
    if (KA) { const n = busZahl++ % 3; for (const s of [-1, 1]) g.add(KA.tafel(THREE, 'b' + (n + (s > 0 ? 1 : 0)) % 3, 2.7, .50, s * (B / 2 + .014), .80, -1.0, s * Math.PI / 2)); g.add(KA.tafel(THREE, 'b' + (n + 2) % 3, B - .5, .50, 0, .92, -front - .012, Math.PI)); }
    fleetSign(g, 'M4  CENTRAL', 1.55, 0.19, 0, 2.573, front + 0.008);
    fleetSign(g, 'NÄCHSTER HALT · CENTRAL', 1.33, 0.17, 0, 2.30, front - 0.36, Math.PI);
    return g;
  }

  const treeCache = new Map();
  function createTree(variant = 0) {
    const kind = ((variant % 4) + 4) % 4;
    if (!treeCache.has(kind)) {
      const wood = new Batch(), leaves = new Batch();
      let seed = 171 + kind * 83;
      const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
      const branch = (a, b, r0, r1) => {
        const p = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(p);
        const geo = new THREE.CylinderGeometry(r1, r0, delta.length(), 8).toNonIndexed();
        wood.geometry(geo, 0x685743, new THREE.Matrix4().compose(p.add(end).multiplyScalar(0.5),
          new THREE.Quaternion().setFromUnitVectors(up, delta.normalize()), new THREE.Vector3(1, 1, 1))); geo.dispose();
      };
      const h = [6.4, 7.3, 5.8, 6.9][kind], spread = [2.25, 1.65, 2.45, 1.95][kind];
      branch([0, 0, 0], [0.09, h * 0.7, -0.07], 0.29, 0.085);
      for (let i = 0; i < 11; i++) {
        const angle = i * 2.39996 + kind, reach = spread * (0.48 + random() * 0.45);
        const y = h * (0.48 + random() * 0.27), x = Math.cos(angle) * reach, z = Math.sin(angle) * reach;
        branch([0.04, y - 0.85, 0], [x, y + 0.43, z], 0.105, 0.025);
        for (let j = 0; j < 3; j++) {
          const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position;
          // Uneven clusters and a porous silhouette instead of one smooth ball.
          for (let n = 0; n < p.count; n++) {
            const wobble = 0.93 + 0.22 * Math.sin(p.getX(n)*17 + p.getY(n)*9 + kind+i)
              + 0.10 * Math.cos(p.getZ(n)*13 - p.getY(n)*11 + j);
            p.setXYZ(n, p.getX(n) * wobble, p.getY(n) * wobble, p.getZ(n) * wobble);
          }
          // Normale der weichen Krone mit etwas Blattstruktur.
          const normal = geo.attributes.normal, v = new THREE.Vector3();
          for (let n = 0; n < p.count; n++) {
            v.fromBufferAttribute(p,n).normalize();
            v.y += .16 + .14 * Math.sin(v.x * 17 + v.z * 13 + i);
            v.normalize(); normal.setXYZ(n,v.x,v.y,v.z);
          }
          const scale = 0.55 + random() * 0.30;
          leaves.geometry(geo, [0x365844, 0x577243, 0x2d553f, 0x677a3f][(i + j + kind) % 4],
            new THREE.Matrix4().compose(new THREE.Vector3(x + (random() - 0.5) * 1.18,
              y + 0.49 + j * 0.41, z + (random() - 0.5) * 1.18),
              new THREE.Quaternion().setFromAxisAngle(up, random() * 6.28), new THREE.Vector3(scale * 1.29, scale * (kind===1 ? 1.18 : .86), scale * .94)));
          geo.dispose();
        }
      }
      // Licht an den oberen Blattspitzen, Schatten im Kroneninneren. Eine
      // gemeinsame Geometrie pro Baumart bleibt für alle Instanzen erhalten.
      const krone = leaves.finish(), pos = krone.attributes.position, col = krone.attributes.color;
      for (let i=0; i<pos.count; i++) {
        const y = pos.getY(i), tag = (y/h - .45) * .94;
        const licht = .54 + tag * 1.21 + .12*Math.sin(pos.getX(i)*8 + y*4 - pos.getZ(i)*9);
        col.setXYZ(i, col.getX(i)*licht, col.getY(i)*licht, col.getZ(i)*(.83 + tag*.45));
      }
      treeCache.set(kind, { wood: wood.finish(), leaves: krone, height: h });
    }
    const data = treeCache.get(kind), g = new THREE.Group();
    for (const [geo, name] of [[data.wood, 'TreeBranches'], [data.leaves, 'TreeFoliage']]) {
      const m = new THREE.Mesh(geo, materials.stone); m.name = name; m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    g.userData.trunk = { halfWidth: 0.34, height: data.height * 0.7 + 0.03 };
    return g;
  }
  function createPark(size, grassTexture, decoration = fn => fn()) {
    const g = new THREE.Group(), ground = new Batch(), detail = new Batch(), water = new Batch(), solids = [];
    const half = size / 2;
    ground.box(size, 0.012, size, 0, 0.002, 0, 0x547245);
    if (grassTexture) {
      const grass = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
        new THREE.MeshLambertMaterial({ map: grassTexture }));
      grass.rotation.x = -Math.PI / 2; grass.position.y = 0.010;
      grass.name = 'ParkGrass'; grass.receiveShadow = true; g.add(grass);
    }
    // The existing cross routes remain level and open, with a paved fountain plaza.
    for (const [w, d] of [[size, 3.2], [3.2, size]]) ground.box(w, 0.012, d, 0, 0.012, 0, 0xb6ac95);
    const plaza = new THREE.CylinderGeometry(5.25, 5.25, 0.014, 48).toNonIndexed();
    ground.geometry(plaza, 0xc5bba8, new THREE.Matrix4().makeTranslation(0, 0.014, 0)); plaza.dispose();
    for (const sx of [-1, 1]) {
      ground.box(size, 0.012, 0.12, 0, 0.021, sx * 1.6, 0x827e70);
      ground.box(0.12, 0.012, size, sx * 1.6, 0.021, 0, 0x827e70);
    }
    for (let v = -half + 0.7; v < half; v += 1.3) {
      ground.box(3.15, 0.004, 0.025, 0, 0.022, v, 0xa29882);
      ground.box(0.025, 0.004, 3.15, v, 0.022, 0, 0xa29882);
    }
    const ring = new THREE.TorusGeometry(3.03, 0.20, 8, 48).toNonIndexed();
    detail.geometry(ring, 0x999d91, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.50, 0)); ring.dispose();
    const basin = new THREE.CylinderGeometry(3.0, 3.2, 0.38, 48).toNonIndexed();
    detail.geometry(basin, 0x828f88, new THREE.Matrix4().makeTranslation(0, 0.22, 0)); basin.dispose();
    const surface = new THREE.CircleGeometry(2.87, 48).toNonIndexed();
    water.geometry(surface, 0x64959a, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 0.423, 0)); surface.dispose();
    for (const r of [1.3, 2.1, 2.65]) {
      const ripple = new THREE.TorusGeometry(r, 0.009, 3, 48).toNonIndexed();
      water.geometry(ripple, 0xa2c5c4, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.431, 0)); ripple.dispose();
    }
    solids.push({ x0: -3.25, x1: 3.25, z0: -3.25, z1: 3.25, h: 0.71 });
    for (let i = 0; i < 12; i++) {
      const angle = (i + 0.5) * Math.PI / 6;
      const radius = Math.min(half - 4.1, half * (.75 + .062*Math.cos(i*5)));
      // Alle ursprünglichen Stammplätze behalten ihre Nummer. Am Teich
      // die Gruppe an den Rand verschieben und die Ufermitte freihalten.
      const rand=[[-15.3,6.7],[-13.06,13.12],[-5.9,15.39]][i-3];
      const x=rand ? rand[0]*half/19 : Math.cos(angle)*radius;
      const z=rand ? rand[1]*half/19 : Math.sin(angle)*radius;
      if (Math.abs(x) < 3.2 || Math.abs(z) < 3.2) continue;
      const tree = createTree(i % 4); tree.position.set(x, 0, z); tree.rotation.y = i * 1.7;
      tree.scale.y = [.82, 1.32, .94, 1.13, .78][i%5];
      g.add(tree);
      solids.push({ x0: x - 0.34, x1: x + 0.34, z0: z - 0.34, z1: z + 0.34, h: tree.userData.trunk.height * tree.scale.y });
      const bed = new THREE.CylinderGeometry(0.94, 0.94, 0.012, 20).toNonIndexed();
      ground.geometry(bed, 0x675b44, new THREE.Matrix4().makeTranslation(x, 0.018, z)); bed.dispose();
    }
    if (half >= 14) decoration(() => {
      // Flacher, durchquerbarer Wassergarten mit Kieskante. Der geschwungene
      // Weg verbindet zwei freie Hauptwege ohne einen Absatz.
      const k = Math.min(1, half/18);
      const arc = new THREE.RingGeometry(13.45*k,15.25*k,36,1,Math.PI,Math.PI/2).toNonIndexed();
      ground.geometry(arc,0xb6a58b,new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(0,.026,0)); arc.dispose();
      for (const [r,y,col,batch] of [[1.12,.025,0x877761,ground],[1,.035,0x427b79,water],[.83,.038,0x356163,water]]) {
        const pool = new THREE.CircleGeometry(1,48).toNonIndexed(), p = pool.attributes.position;
        for (let i=0;i<p.count;i++) {
          const u=p.getX(i),v=p.getY(i), swell = 1+.17*Math.sin(5*u+v*1.6)+.09*v;
          p.setXYZ(i,4.2*r*u*swell*k,3.35*r*v*swell*k,0);
        }
        batch.geometry(pool,col,new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(-7.65*k,y,7.44*k)); pool.dispose();
      }
      for (let i=0;i<8;i++) {
        const x=(-10.5+i*.82)*k, z=(4.24+.52*Math.cos(1.4*i))*k, h=.21+.13*Math.cos(i*3.1);
        const rock=new THREE.DodecahedronGeometry(1,0); rock.scale(.67*k,h,.52*k);rock.rotateY(i);
        detail.geometry(rock,i%2 ? 0x716d63:0x848582,new THREE.Matrix4().makeTranslation(x,.03,z));rock.dispose();
      }
    });
    // Low planting sits away from paths; no decorative object blocks an entrance.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 14; i++) {
      const x = sx * (5.8 + (i % 7) * 0.55), z = sz * (half - 2.5 - Math.floor(i / 7) * 0.45);
      if (Math.abs(x) > half - 2) continue;
      const bush = new THREE.IcosahedronGeometry(0.27, 0);
      detail.geometry(bush, i % 3 ? 0x4c6650 : 0x988397,
        new THREE.Matrix4().makeScale(1.3, 0.68, 1).setPosition(x, 0.18, z)); bush.dispose();
    }
    g.add(ground.mesh(materials.stone, 'ParkGround'), detail.mesh(materials.stone, 'ParkPlantingAndBasin'),
      water.mesh(materials.trim, 'ParkWater'));
    g.userData.solids = solids; g.userData.pathHalfWidth = 1.6;
    return g;
  }

  function createHelicopterShell() {
    const g = new THREE.Group(), frame = new Batch(), glass = materials.windows.clone();
    glass.opacity = 0.3;
    const fuselage = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14),
      new THREE.MeshPhongMaterial({ color: 0x33485d, shininess: 45 }));
    fuselage.scale.set(1.03, 0.77, 1.85); fuselage.position.set(0, 0.2, -0.65);
    fuselage.castShadow = true; fuselage.name = 'StreamlinedFuselage'; g.add(fuselage);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), glass);
    canopy.scale.set(0.94, 0.8, 1.28); canopy.position.set(0, 0.25, 1.75); g.add(canopy);
    loft(frame, [[0.5, 0.8, -0.56, -0.27], [2.35, 0.71, -0.45, -0.18], [2.94, 0.21, -0.23, -0.13]], 0x33485d);
    frame.beam([0, -0.05, 2.95], [0, 0.99, 1.82], 0.055, 0.055, 0x243441);
    for (const sx of [-1, 1]) {
      frame.beam([sx * 0.9, -0.27, 1.3], [sx * 0.78, 0.89, 1.17], 0.06, 0.06, 0x243441);
      frame.box(0.035, 0.12, 1.6, sx * 0.994, 0.24, -0.46, 0xc5d4dc);
      frame.box(0.025, 0.035, 0.27, sx * 1.015, 0.1, -0.25, 0x92a7b4);
      // Door seam, hinge and ventilation grille follow the body envelope.
      frame.beam([sx * 0.95, -0.13, 0.28], [sx * 0.91, 0.63, 0.17], 0.022, 0.022, 0x20313e);
      for (let i = 0; i < 5; i++) frame.box(0.025, 0.018, 0.31,
        sx * 0.91, 0.44 + i * 0.04, -1.19, 0x1e2e38);
    }
    g.add(frame.mesh(materials.trim, 'CockpitFrame'));
    g.userData.visualKind = 'modern-helicopter'; return g;
  }

  let trainWheelGeometry;
  function trainDetails(count, length, gap, width, height, floor, color) {
    const metal = new Batch(), lamp = new Batch(), g = new THREE.Group();
    const positive = new Batch(), negative = new Batch();
    const wheelSpots = [];
    for (let w = 0; w < count; w++) {
      const x = (w - (count - 1) / 2) * (length + gap);
      // Ribbed roof housings stay within the existing roof height.
      for (const side of [-1, 1]) {
        metal.box(length - 0.3, 0.06, 0.09, x, floor + height - 0.23, side * (width / 2 + 0.015), 0xbecbd2);
        for (const px of [-2, 0, 2]) {
          metal.box(0.032, 1.82, 0.032, x + px, floor + 1.15, side * (width / 2 - 0.53), 0xd6b76b);
        }
      }
      for (const dx of [-length / 2 + 2.4, length / 2 - 2.4]) {
        for (const z of [-width / 2 + 0.2, width / 2 - 0.2]) {
          wheelSpots.push(new THREE.Vector3(x + dx, floor - 0.67, z));
        }
      }
      if (w === 0 || w === count - 1) {
        const sx = w === 0 ? -1 : 1, end = x + sx * (length / 2 + 0.075);
        metal.box(0.04, 0.12, width - 0.2, end, floor + 1.07, 0, color);
        for (const sz of [-1, 1]) (sx > 0 ? positive : negative).box(0.048, 0.065, 0.39,
          end, floor + 0.76, sz * 0.8, 0xffffff);
        metal.box(0.041, 0.19, 0.8, end, floor + 3.02, 0, 0x1c3039);
        lamp.box(0.047, 0.035, 0.53, end, floor + 3.02, 0, 0xf4d885);
      }
    }
    g.add(metal.mesh(materials.trim, 'TrainMetalwork'), lamp.mesh(materials.light, 'TrainLED'));
    const frontLights = new THREE.MeshBasicMaterial({ color: 0xe8f3f7 });
    const rearLights = new THREE.MeshBasicMaterial({ color: 0xd24632 });
    g.add(positive.mesh(frontLights, 'PositiveEndLights'), negative.mesh(rearLights, 'NegativeEndLights'));
    if (!trainWheelGeometry) trainWheelGeometry = wheel().clone().rotateY(Math.PI / 2).scale(0.37 / 0.35, 0.37 / 0.35, 0.37 / 0.35);
    const wheels = new THREE.InstancedMesh(trainWheelGeometry, materials.trim, wheelSpots.length);
    wheels.name = 'TrainWheels'; wheels.frustumCulled = false;
    const matrix = new THREE.Matrix4();
    wheelSpots.forEach((p, i) => { matrix.makeTranslation(p.x, p.y, p.z); wheels.setMatrixAt(i, matrix); });
    g.add(wheels); g.userData.trainMotion = { wheels, wheelSpots, phase: 0, matrix, frontLights, rearLights };
    return g;
  }
  function updateTrain(g, speed, dt, direction) {
    const m = g.userData.trainMotion;
    if (!m || !Number.isFinite(speed) || !Number.isFinite(dt) || dt <= 0) return;
    const sign = Number.isFinite(direction) && direction !== 0 ? Math.sign(direction) : Math.sign(speed);
    if (sign) { m.frontLights.color.setHex(sign > 0 ? 0xe8f3f7 : 0xd24632);
      m.rearLights.color.setHex(sign > 0 ? 0xd24632 : 0xe8f3f7); }
    if (speed === 0) return;
    m.phase = (m.phase - speed * Math.min(dt, 0.1) / 0.37) % (Math.PI * 2);
    m.wheelSpots.forEach((p, i) => {
      m.matrix.makeRotationZ(m.phase); m.matrix.setPosition(p); m.wheels.setMatrixAt(i, m.matrix);
    });
    m.wheels.instanceMatrix.needsUpdate = true;
  }

  const OUTFITS = [
    { name: 'Alltag', top: 0x93adaf, pants: 0x667384, accessory: 'backpack' },
    { name: 'Pendler', top: 0xc2b3a0, pants: 0x676b78, accessory: 'satchel' },
    { name: 'Sport', top: 0xb18184, pants: 0x777c87, accessory: 'none' },
    { name: 'Freizeit', top: 0x7e9c87, pants: 0x8c8173, accessory: 'backpack' },
    { name: 'Stadt', top: 0xc3b897, pants: 0x767d8f, accessory: 'satchel' },
    { name: 'Abend', top: 0x939bbb, pants: 0x737784, accessory: 'none' },
  ];
  let civilianSerial = 0;
  const accessoryCache = new Map();
  /* Die Akzentfarben waren Sandbraun und Beige (0xb69454, 0xe0a05b,
     0x947250) - die Farbe von Packpapier. Zusammen mit den flachen
     Kloetzen ergab das den Eindruck "Pappkarton". Jetzt eine
     Einsatzpalette: dunkle Traeger, gesaettigte Akzente je Rolle.
     Die Breiten sind kleiner; 0,50 m war breiter als die Schultern der
     Figur und verdeckte den ganzen Anzug. */
  /* Kein neutrales Grau. Im Bild las sich 0x2b3038 unter der Sonne als
     helles Pappgrau, waehrend der gleich dunkle, aber blau getoente
     Traeger des Waechters (0x232d3a) sofort nach Material aussah - ein
     Farbstich entscheidet hier mehr als die Helligkeit. Jede Rolle
     bekommt deshalb einen getoenten, dunklen Traeger. */
  const ENEMIES = {
    schlaeger: { color: 0xcc3b27, plate: 0x1e2028, width: 0.355 },
    brecher: { color: 0xf3a637, plate: 0x22201d, width: 0.40 },
    flink: { color: 0x4fd5fb, plate: 0x172429, width: 0.315 },
    waechter: { color: 0x78cd49, plate: 0x1a222e, width: 0.375 },
    werfer: { color: 0xc783fc, plate: 0x1f2229, width: 0.35 },
    duellant: { color: 0x25cabd, plate: 0x162328, width: 0.315 },
    stuermer: { color: 0xfb5132, plate: 0x261c1b, width: 0.345 },
    enforcer: { color: 0x8c2e23, plate: 0x191c22, width: 0.415 },
  };
  /* ---- Rollenausruestung ----
     Vorher war das je Rolle eine flache Platte von bis zu 0,5 m Breite
     vor der Brust, dazu zwei helle Bloecke neben dem Hals und beim
     Werfer ein beigefarbener Wuerfel am Ruecken. Im Bild sah das aus wie
     ein Paket, das der Figur umgeschnallt wurde - genau die Beschwerde
     ("Pappkartons"). Drei Gruende dafuer, alle behoben:
       - eine EINZELNE flache Scheibe: sie stand vor der Brust wie ein
         Schild und folgte dem Koerper nicht,
       - Beige und Sandbraun als Akzent - die Farbe von Packpapier,
       - kein Glanz (MeshLambert) neben einem glaenzenden Anzug: die
         Ausruestung sah aus wie Karton neben lackiertem Metall.
     Jetzt ist es ein Plattentraeger: eine dreiteilige Platte, die sich um
     den Brustkorb legt, ein Bauchgurt, Schultergurte ueber die Schulter
     nach hinten, Gurtband quer und Schnallen aus Metall. */
  const RIG_GURT = 0x14181d;        // Gurtband, fast schwarz
  const RIG_METALL = 0x666e79;      // Schnallen und Karabiner
  const RIG_NAHT = 0x0e1116;        // Fugen und Kanten
  /* Eine Platte, die sich um den Brustkorb legt: Mittelstueck plus zwei
     abgewinkelte Seitenteile. Eine einzelne Scheibe steht immer vor der
     Figur, egal wie duenn sie ist. */
  function rigPlatte(b, breite, hoch, y, z, farbe, tiefe) {
    const t = tiefe === undefined ? 0.045 : tiefe;
    const mb = breite * 0.54;
    b.box(mb, hoch, t, 0, y, z, farbe);
    for (const sx of [-1, 1]) {
      /* Die Seitenteile lagen bei z - 0,021 und lasen sich von vorn als
         eine einzige flache Flaeche. Mit 4,5 cm Versatz und mehr Winkel
         sieht man die Woelbung. */
      b.box(breite * 0.30, hoch * 0.93, t * 0.92,
            sx * (mb / 2 + breite * 0.125), y, z - 0.045, farbe, sx * 0.80);
    }
  }
  /* Gurtband quer ueber die Platte - das, was einen Plattentraeger als
     solchen lesbar macht. */
  function rigWebbing(b, breite, y0, y1, z, reihen) {
    const n = reihen === undefined ? 3 : reihen;
    for (let i = 0; i < n; i++) {
      const y = y0 + (y1 - y0) * (n === 1 ? 0.5 : i / (n - 1));
      b.box(breite * 0.50, 0.022, 0.014, 0, y, z, RIG_GURT);
    }
  }
  function rigSchnalle(b, x, y, z) {
    b.box(0.042, 0.052, 0.020, x, y, z, RIG_METALL);
    b.box(0.030, 0.014, 0.024, x, y, z, RIG_NAHT);
  }
  /* Eine Tasche mit Deckel - nicht ein Wuerfel, sondern etwas, das man
     oeffnen koennte. */
  function rigTasche(b, w, h, d, x, y, z, farbe) {
    b.softBox(w, h, d, x, y, z, farbe);
    b.box(w * 0.96, 0.026, d * 0.62, x, y + h / 2 - 0.008, z + d * 0.16, RIG_NAHT);
    b.box(w * 0.34, 0.018, 0.012, x, y + h / 2 - 0.03, z + d / 2, RIG_METALL);
  }
  function accessory(kind) {
    if (accessoryCache.has(kind)) return accessoryCache.get(kind);
    const b = new Batch(); b.fase = .02;
    if (kind === 'backpack') {
      b.softBox(0.29, 0.36, 0.14, 0, 1.3, -0.2, 0x334b54);
      b.softBox(0.25, 0.14, 0.04, 0, 1.19, -0.285, 0x54717a);
      for (const sx of [-1, 1]) b.beam([sx * 0.11, 1.51, -0.15], [sx * 0.12, 1.12, 0.145], 0.037, 0.022, 0x35434b);
    } else if (kind === 'satchel') {
      // Flach und hinter der linken Hüfte, außerhalb des Armschwungs.
      b.softBox(.112,.182,.194,.151,.93,-.123,0x443933);
      b.softBox(.117,.077,.198,.151,.984,-.122,0x674e41);
      b.softBox(.014,.036,.035,.212,.949,-.12,0xbc9768);
      /* ---- Der Gurt liegt auf der Schulter ----
         Vorher lief er von der Huefte schraeg ueber die Brust nach oben
         und endete FREI IN DER LUFT vor dem Kinn (0,14 m vor dem Koerper,
         auf 1,49 m - das Schultergelenk liegt bei 1,45). Im Bild war das
         ein Brett, das der Figur quer vor dem Gesicht steckt; wer dabei
         das Handy ans Ohr hielt, sah aus, als habe er einen zweiten,
         steifen Arm. Ein Umhaengegurt geht ueber das Schultergelenk und
         auf dem Ruecken wieder hinunter zur Tasche - dann ist er
         geschlossen und endet nirgends. Duenner ist er auch: 3,5 cm
         Halbmesser war ein Riemen so dick wie ein Dachlatte. */
      /* ---- Der Gurt lag IM Oberkoerper ----
         Nachgeschaut im Bild: vom Gurt war vorn nur ein kurzer Stummel an
         der Tasche zu sehen, der Rest verschwand in der Jacke. Gerechnet:
         die Vorderstrecke lief von (0.21, 1.02, 0.09) geradewegs zur
         Schulter (-0.16, 1.43, 0.015) - auf Brusthoehe (1,22) liegt diese
         Gerade bei z = 0.057, und dort ist der Brustkorb. Ein Gurt gehoert
         AUF die Jacke.
         Die Vorderstrecke ist deshalb geknickt und laeuft ueber die Brust
         bei z = 0.145 - derselbe Wert, mit dem der Rucksackgurt in
         dieser Datei seit jeher aussen aufliegt. */
      b.beam([0.172, 0.984, -0.033], [0.171, 1.043, 0.09], 0.022, 0.015, 0x574638);
      b.beam([0.171, 1.043, 0.09], [0.02, 1.22, 0.145], 0.026, 0.019, 0x574638);
      b.beam([0.02, 1.22, 0.145], [-0.15, 1.44, 0.02], 0.024, 0.017, 0x574638);
      b.beam([-0.15, 1.44, 0.02], [-0.06, 1.12, -0.135], 0.024, 0.016, 0x574638);
      b.beam([-0.06, 1.12, -0.135], [0.17, 0.98, -0.10], 0.022, 0.015, 0x574638);
    } else {
      const e = ENEMIES[kind];
      /* Schmaler als vorher. Die alte Platte war bis zu 0,50 m breit und
         damit breiter als die Schultern der Figur; sie verdeckte den
         ganzen Anzug. */
      const w = e.width, hoch = kind === 'flink' ? 0.20 : 0.265, y = 1.315;
      const zP = 0.122;                       // Vorderkante der Platte
      rigPlatte(b, w, hoch, y, zP, e.plate);
      /* Halsband oben, damit die Platte nicht als Brett endet. Schmal -
         ein breites Band unter dem Kinn sieht aus wie eine Halskrause. */
      b.box(w * 0.34, 0.026, 0.046, 0, y + hoch / 2 + 0.010, zP - 0.006, RIG_GURT);
      /* ---- Schultergurte ----
         Sie liefen zuerst bis y + hoch/2 + 0,20, also auf 1,65 - das ist
         Kopfhoehe, und im Bild standen links und rechts vom Kopf zwei
         dunkle Streben wie eine Kopfstuetze. Das Schultergelenk der Figur
         liegt bei x rund 0,19 und y 1,45 (an der Bindepose abgelesen).
         Der Gurt geht deshalb jetzt nach AUSSEN ueber die Schulter, nicht
         nach oben am Hals vorbei. */
      const schX = Math.max(w * 0.30, 0.100), schHoch = y + hoch / 2 + 0.055;
      for (const sx of [-1, 1]) {
        b.beam([sx * schX, y + hoch / 2 - 0.02, zP - 0.012],
               [sx * (schX + 0.055), schHoch, 0.020], 0.044, 0.024, RIG_GURT);
        b.beam([sx * (schX + 0.055), schHoch, 0.020],
               [sx * (schX - 0.005), y - 0.02, -0.112], 0.042, 0.022, RIG_GURT);
        rigSchnalle(b, sx * schX, y + hoch / 2 - 0.055, zP + 0.020);
      }
      /* Bauchgurt - er schliesst den Traeger nach unten ab. */
      rigPlatte(b, w * 0.94, 0.085, y - hoch / 2 - 0.052, zP - 0.006, RIG_GURT, 0.052);
      rigSchnalle(b, 0, y - hoch / 2 - 0.052, zP + 0.022);
      /* Gurtband quer ueber der Platte. */
      rigWebbing(b, w, y - hoch * 0.28, y + hoch * 0.30, zP + 0.026,
                 kind === 'flink' ? 2 : 3);
      /* Rueckenplatte - ohne sie endet der Traeger an den Seiten im Nichts. */
      rigPlatte(b, w * 0.92, hoch * 0.92, y, -0.118, e.plate, 0.038);

      // Erkennung aus der normalen Kampfentfernung, auch von hinten.
      // Die farbigen Flächen sind Teil des bereits vorhandenen Rumpfmeshs.
      if(kind==='waechter'||kind==='brecher'||kind==='stuermer'){
        for(const s of [-1,1]){
          b.softBox(.111,.186,.157,s*(w*.44),1.405,-.006,e.plate);
          b.softBox(.111,.061,.17,s*(w*.45),1.454,.002,e.color);
          b.beam([s*.152,1.426,.154],[s*.012,kind==='waechter'?1.326:1.381,.164],.045,.019,e.color);
          b.beam([s*.14,1.406,-.15],[s*.02,1.27,-.154],.041,.02,e.color);
        }
      } else if(kind==='flink'){
        for(const s of [-1,1]){
          b.beam([s*.148,1.46,.027],[s*.078,1.16,.148],.04,.028,e.color);
          b.beam([s*.152,1.45,-.03],[s*.042,1.19,-.172],.043,.03,e.color);
        }
      } else if(kind==='werfer'){
        for(const s of [-1,1]){
          b.softBox(.108,.32,.115,s*.077,1.349,-.179,e.plate);
          for(const y of [1.24,1.422])b.softBox(.113,.066,.12,s*.077,y,-.18,e.color);
          b.softBox(.065,.057,.073,s*.077,1.523,-.18,RIG_METALL);
        }
      } else if(kind==='schlaeger'){
        b.beam([.174,1.44,.107],[-.153,1.175,.17],.074,.039,e.color);
        b.beam([.17,1.46,-.08],[-.15,1.138,-.17],.083,.028,e.color);
      }
      if (kind === 'brecher' || kind === 'enforcer') {
        /* Schulterpanzer, der wirklich AUF der Schulter sitzt und ihrer
           Rundung folgt - vorher zwei freischwebende Wuerfel neben dem
           Hals. */
        /* Die Panzer sassen bei y + 0,235 (also 1,55) und reichten in x bis
           0,29. Die Schulter der Figur liegt bei rund y 1,50 und x 0,19:
           sie schwebten also ueber und neben ihr. Jetzt sitzen sie auf
           der Schulter und ragen nur wenig darueber hinaus. */
        for (const sx of [-1, 1]) {
          b.softBox(0.140, 0.068, 0.185, sx * 0.180, y + 0.172, 0.004, e.plate);
          b.softBox(0.120, 0.050, 0.158, sx * 0.205, y + 0.122, 0.004, e.color);
          b.box(0.026, 0.026, 0.026, sx * 0.180, y + 0.206, 0.004, RIG_METALL);
        }
        rigTasche(b, 0.115, 0.115, 0.075, 0, y - hoch / 2 - 0.13, zP - 0.006, e.color);
      }
      if (kind === 'waechter') {
        /* Drei Magazintaschen nebeneinander statt drei gemalter Striche. */
        for (const sx of [-1, 0, 1])
          rigTasche(b, 0.088, 0.135, 0.062, sx * 0.098, y - 0.030, zP + 0.032, e.color);
      }
      if (kind === 'schlaeger') {
        rigTasche(b, 0.10, 0.115, 0.066, -0.115, y - 0.045, zP + 0.030, e.color);
        b.box(0.030, 0.115, 0.030, 0.125, y - 0.040, zP + 0.030, RIG_METALL);
      }
      if (kind === 'flink') {
        /* Leichtes Rig: nur ein schmales Band und ein Funkgeraet. */
        b.box(0.062, 0.088, 0.042, -0.098, y + 0.012, zP + 0.026, e.color);
        b.box(0.014, 0.075, 0.014, -0.098, y + 0.088, zP + 0.026, RIG_METALL);
      }
      if (kind === 'duellant') {
        /* Schrägriemen quer ueber die Brust, dazu die Scheide am Ruecken. */
        b.beam([-w * 0.34, y + hoch / 2 + 0.03, zP + 0.030],
               [w * 0.36, y - hoch / 2 - 0.02, zP + 0.024], 0.058, 0.022, e.color);
        rigSchnalle(b, w * 0.10, y - 0.02, zP + 0.044);
        b.softBox(0.055, 0.42, 0.048, -0.145, y - 0.02, -0.155, e.plate);
        b.box(0.042, 0.055, 0.038, -0.145, y + 0.185, -0.155, RIG_METALL);
      }
      if (kind === 'stuermer') {
        /* Sturmrucksack mit Deckel und zwei Spanngurten - kein Kasten. */
        b.softBox(0.245, 0.285, 0.135, 0, y + 0.045, -0.205, e.plate);
        b.softBox(0.225, 0.075, 0.115, 0, y + 0.196, -0.205, e.color);
        for (const sx of [-1, 1])
          b.beam([sx * 0.085, y + 0.175, -0.272], [sx * 0.085, y - 0.085, -0.272], 0.030, 0.016, RIG_GURT);
        b.box(0.055, 0.030, 0.026, 0, y + 0.150, -0.276, RIG_METALL);
      }
      if (kind === 'werfer') {
        /* Bandolier mit Wurfkoerpern statt eines beigen Wuerfels am
           Ruecken - man soll sehen, WOMIT er wirft. */
        b.beam([-w * 0.36, y + hoch / 2 + 0.02, zP + 0.028],
               [w * 0.30, y - hoch / 2 - 0.06, zP + 0.020], 0.070, 0.024, e.color);
        for (let i = 0; i < 4; i++) {
          const t = i / 3;
          const x = -w * 0.30 + t * (w * 0.55), yy = y + hoch / 2 - 0.03 - t * (hoch + 0.03);
          b.softBox(0.045, 0.070, 0.045, x, yy, zP + 0.052, 0x3d4a35);
          b.box(0.020, 0.018, 0.020, x, yy + 0.043, zP + 0.052, RIG_METALL);
        }
        rigTasche(b, 0.115, 0.130, 0.085, 0.155, y - 0.155, -0.140, e.plate);
      }
    }
    const geo = b.finish(); accessoryCache.set(kind, geo); return geo;
  }
  // Der Kopfschutz folgt dem Kopfknochen. Bezugspunkt und Achsen
  // werden in der Bindepose ermittelt, unabhängig von Körpergröße,
  // Modell und der späteren Drehung beim Ausweichen oder Ausholen.
  const koepfe=new Map();
  function kopfschutz(rolle) {
    if(koepfe.has(rolle))return koepfe.get(rolle);
    const b=new Batch(), {plate:p,color:c}=ENEMIES[rolle]; b.fase=.018;
    const glas=0x112133,stahl=0xb2bfc8;
    // Ellipsoide und Teilkugeln halten die Kontur auch im Profil rund.
    function schale(x,y,z,rx,ry,rz,f,ende=Math.PI,start=0){
      const g=new THREE.SphereGeometry(1,14,7,0,Math.PI*2,start,ende-start);
      const h=g.index ? g.toNonIndexed():g;
      b.geometry(h,f,new THREE.Matrix4().makeScale(rx,ry,rz).setPosition(x,y,z));
      h.dispose(); if(h!==g)g.dispose();
    }
    function brille(y,farbe,hell){
      schale(0,y,.051,.115,.038,.105,farbe);
      for(const s of [-1,1]){
        b.beam([s*.007,y-.002,.158],[s*.077,y+.009,.135],.014,.012,hell);
        b.beam([s*.077,y+.009,.135],[s*.103,y+.007,.084],.012,.011,hell);
      }
    }
    if(rolle==='schlaeger'){
      // Kurze, gerippte Mütze mit umgeschlagenem Saum.
      schale(0,.132,.011,.123,.136,.14,0x782521,1.52);
      schale(0,.133,.011,.129,.117,.145,c,1.75,1.37);
      b.box(.034,.031,.011,.036,.136,.148,0xffd5a5);
    }else if(rolle==='flink'){
      // Offenes Visier und zwei nach hinten gezogene Schläfenbügel.
      brille(.112,glas,0x8bf6ff);
      for(const s of [-1,1]){
        schale(s*.106,.102,.016,.028,.052,.049,c);
        b.beam([s*.114,.119,.022],[s*.077,.174,-.135],.036,.022,c);
      }
    }else if(rolle==='duellant'){
      // Helle, spitz zulaufende Fechtmaske. Die Haare bleiben sichtbar.
      schale(0,.079,.081,.099,.108,.094,0xe9e5d3);
      for(const s of [-1,1]){
        b.beam([s*.006,.096,.178],[s*.081,.127,.144],.026,.018,glas);
        b.beam([s*.075,.079,.146],[s*.021,.014,.158],.021,.013,c);
      }
    }else if(rolle==='werfer'){
      // Halbschutz mit Doppelfilter und geteilten Gläsern.
      schale(0,.047,.084,.093,.069,.089,p);
      for(const s of [-1,1]){
        schale(s*.079,.032,.135,.041,.045,.045,c);
        schale(s*.079,.032,.161,.032,.034,.029,glas);
        schale(s*.052,.113,.113,.054,.041,.047,p);
        schale(s*.052,.113,.128,.045,.032,.041,0xe8a7ff);
      }
      b.box(.056,.041,.02,0,.063,.17,stahl);
    }else{
      const schild=rolle==='waechter',ramme=rolle==='stuermer';
      schale(0,.127,.014,ramme?.125:.143,ramme?.127:.141,.161,p,1.68);
      schale(0,.129,.016,ramme?.131:.146,.145,.165,c,1.59,ramme?.61:1.32);
      for(const s of [-1,1]){
        schale(s*.115,.075,.011,.034,.079,.064,p);
        schale(s*.134,.079,.02,.02,.046,.048,c);
      }
      if(schild){
        b.softBox(.255,.028,.115,0,.14,.136,p);
        schale(0,.082,.072,.121,.081,.107,glas);
        b.box(.16,.018,.012,0,.1,.17,c);
        b.box(.039,.10,.01,0,.053,.173,c);
      }else if(ramme){
        brille(.113,glas,0xffc28a);
        schale(0,.026,.097,.109,.055,.089,c);
        b.box(.072,.029,.015,0,.022,.18,glas);
      }else{
        brille(.107,glas,c);
        schale(0,.023,.091,.11,.06,.092,p);
        for(let i=-2;i<=2;i++)b.box(.012,.036,.014,i*.022,.028,.18-Math.abs(i)*.005,stahl);
        b.softBox(.059,.035,.16,0,.263,.015,c);
      }
    }
    const geo=b.finish();koepfe.set(rolle,geo);return geo;
  }
  function kopfMontieren(v,rolle) {
    const k=v.knochen?.head;
    if(!k)return;
    const geo=kopfschutz(rolle);
    if(v.kopfSchutz){v.kopfSchutz.geometry=geo;return;}
    v.root.updateMatrixWorld(true);
    const pos=v.root.worldToLocal(k.getWorldPosition(new THREE.Vector3()));
    const m=new THREE.Matrix4().copy(k.matrixWorld).invert().multiply(v.root.matrixWorld)
      .multiply(new THREE.Matrix4().makeTranslation(pos.x,pos.y,pos.z));
    const o=new THREE.Mesh(geo,materials.ruest);
    o.name='EnemyHeadGear';
    m.decompose(o.position,o.quaternion,o.scale);
    k.add(o);v.kopfSchutz=o;
  }
  function attachAtBind(v, geometry, label) {
    const bone = v.knochen && (v.knochen.spine1 || v.knochen.spine || v.knochen.hips);
    if (!bone) return null;
    v.root.updateMatrixWorld(true);
    const mesh = new THREE.Mesh(geometry, label === 'EnemyRoleGear' ? materials.ruest : materials.figur); mesh.name = label; mesh.castShadow = false;
    // Geometry is authored in character coordinates; transform once into the torso's bind space.
    const matrix = new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(v.root.matrixWorld);
    matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); bone.add(mesh); return mesh;
  }
  /* Stage 7A: with share = true, tinted copies are shared between all
     civilians wearing the same outfit over the same base material (keyed by
     material, region and outfit) instead of one or two new materials per
     passer-by; nothing mutates these copies afterwards. Without it the old
     per-figure copies stay - each new material draws a UUID from the game's
     seeded Math.random, and the street civilians spawned before the gangs
     must keep consuming exactly the same numbers. */
  const dressCopies = new Map();
  // One shared mesh per colour and style. Only hair gets a tint when
  // clothing and skin share a texture atlas.
  const streetWear=new Map();
  /* Nach Mass gebautes Zubehoer, siehe zubehoer.js */
  let ZUB = null; const zubehoer = () => ZUB || (ZUB = typeof window !== 'undefined' && window.CITY_ZUBEHOER ? window.CITY_ZUBEHOER(THREE) : { keins: true });
  function streetDetail(v,nr) {
    const k=v.knochen?.head;
    if(!k || !nr || nr%7<3)return;
    if(v.modell==='civilian8')return; // Lockenkopf: kein Hut passt darüber
    const style=nr%7===3?'cap':nr%7===4?'knit':'audio';
    const color=[0x243047,0xce7e46,0x732f42,0x315052,0xe0caa6][Math.floor(nr/3)%5];
    { const Z=zubehoer(); if(!Z.keins && (style==='audio' ? Z.kopfhoerer(v,color) : Z.hut(v,style==='cap'?'cap':'beanie',color,nr%2?0xd8d2c4:0x23262d)))return; }
    const key=style+color;
    if(!streetWear.has(key)){
      const b=new Batch();
      const oval=(x,y,z,rx,ry,rz,c,limit=Math.PI)=>{
        const geo=new THREE.SphereGeometry(1,14,7,0,Math.PI*2,0,limit).toNonIndexed();
        b.geometry(geo,c,new THREE.Matrix4().makeScale(rx,ry,rz).setPosition(x,y,z));geo.dispose();
      };
      if(style==='audio'){
        for(const s of [-1,1]){
          oval(s*.094,.051,-.017,.024,.049,.043,0x1e222b);
          oval(s*.113,.051,-.017,.012,.033,.031,color);
        }
        let p;
        for(let i=0;i<11;i++){
          const a=Math.PI*i/10, q=[.107*Math.cos(a),.068+.147*Math.sin(a),-.021];
          if(p)b.beam(p,q,.013,.031,0x222536);
          p=q;
        }
      }else{
        const knit=style==='knit';
        oval(0,.13,-.018,.12,knit?.147:.128,.137,color,Math.PI*.56);
        if(knit)oval(0,.13,-.018,.124,.036,.14,color);
        else oval(0,.129,.114,.101,.009,.092,color);
      }
      streetWear.set(key,b.finish());
    }
    v.root.updateMatrixWorld(true);
    const pos=v.root.worldToLocal(k.getWorldPosition(new THREE.Vector3()));
    const m=new THREE.Matrix4().copy(k.matrixWorld).invert().multiply(v.root.matrixWorld)
      .multiply(new THREE.Matrix4().makeTranslation(pos.x,pos.y,pos.z));
    const o=new THREE.Mesh(streetWear.get(key),materials.figur);
    o.name='Street_'+style;
    m.decompose(o.position,o.quaternion,o.scale);
    k.add(o);
  }
  function dressCivilian(v, variant, share, nr=0, ohneTasche=false) {
    if (!v || !v.root || v.procedural || v.root.userData.cityOutfit) return;
    const kind = variant === undefined ? civilianSerial++ % OUTFITS.length : ((variant % OUTFITS.length) + OUTFITS.length) % OUTFITS.length;
    const outfit = OUTFITS[kind], copies = share ? dressCopies : new Map();
    v.root.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const name = o.name || '';
      const original = Array.isArray(o.material) ? o.material : [o.material];
      const changed = original.map(mat => {
        // Never recolor a combined body/skin atlas, hair, eyes or a bare body mesh.
        const region = /^(Topmat)$/i.test(mat.name) || /cloth|shirt|tops/i.test(name) ? 'top'
          : /^(Bottommat)$/i.test(mat.name) || /pants|bottoms/i.test(name) ? 'pants' : null;
        if (!region && (!share || !/^Ch\d+_(body|hair)$/i.test(mat.name)))return mat;
        if(!mat.color)return mat;
        const hair=/_hair$/i.test(mat.name), shade=nr%4;
        const key=mat.uuid+':'+(region?region+outfit.name:hair?'haar'+shade:'stoff');
        if(!copies.has(key)){
          const copy=mat.clone();
          if(region){
            const accents=[0x88afae,0xe5ca84,0xeb7754,0x538881,0x4768a1,0xb7afc9];
            const ton=share && region==='top'?accents[kind]:outfit[region];
            copy.color.multiply(new THREE.Color(ton));
            if(copy.roughnessMap)copy.roughnessMap=null;
          }
          if(hair)copy.color.multiply(new THREE.Color([0xf1cda8,0x966652,0x524344,0xb7a58d][shade]));
          if(copy.roughness!==undefined){copy.roughness=.91;copy.metalness=0;copy.metalnessMap=null;}
          if(copy.specular){copy.specular.setHex(0x171b22);copy.shininess=9;}
          copies.set(key,copy);
        }
        return copies.get(key);
      });
      o.material = Array.isArray(o.material) ? changed : changed[0];
    });
    if (!ohneTasche && outfit.accessory !== 'none') { const Z=zubehoer(), RF=[[0x2f4a63,0x22364a],[0x5b3f33,0x402b22],[0x3e5b47,0x2b4233],[0x6b2f38,0x4b2028],[0x4a4d55,0x32353c],[0x8a6b3f,0x5e4829]], q=RF[Math.abs(nr*7+kind)%6]; v.gepaeck=!Z.keins && (outfit.accessory==='backpack'?Z.rucksack(v,q[0],q[1]):outfit.accessory==='satchel'?Z.umhaenge(v,q[0],nr%2?1:-1):null) || attachAtBind(v, accessory(outfit.accessory), 'CityAccessory'); }
    streetDetail(v,nr);
    v.root.userData.cityOutfit = outfit.name;
  }
  function dressEnemy(v, role) {
    if (!v || !v.root || v.procedural) return;
    const key = ENEMIES[role] ? role : 'schlaeger';
    if (v.root.userData.cityRole === key) return;
    if (!v.cityGear) v.cityGear = attachAtBind(v, accessory(key), 'EnemyRoleGear');
    else v.cityGear.geometry = accessory(key); // shared immutable geometry; no nodes accumulate on role changes
    kopfMontieren(v,key);
    v.root.userData.cityRole = key;
  }
  /* ---- Oberflaechentextur ----
     Die Batch-Geometrie traegt seit der UV-Erweiterung Texturkoordinaten
     aus der Weltposition. Eine graue Kachel wird hier MIT der vorhandenen
     Vertexfarbe multipliziert - die vier Fassadenstile bleiben also
     erhalten und bekommen nur Oberflaeche dazu. Ohne Aufruf sieht die
     Stadt genauso aus wie vorher; das Modul laedt selbst keine Datei und
     kennt keine Pfade. */
  function setzeFassadenTextur(tex) {
    if (!tex) return false;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    for (const name of ['stone', 'trim']) {
      const m = materials[name];
      if (!m) continue;
      m.map = tex;
      m.needsUpdate = true;
    }
    return true;
  }

  return { enabled, werkstatt, setzeFassadenTextur, createTower, createAufsatz, innenraumPatch, setzeInnenraumLicht, setzeInnenraumDetail, fensterStapel, fensterInStapel, fensterGeometrie, createCar, updateCar, parkKarosserie, finishUtilityVehicle, createAmbulance, createBus, createTruck, createTree, createPark, createHelicopterShell,
    trainDetails, updateTrain, zubehoer, dressCivilian, dressEnemy,
    towerStyles: TOWERS.map(t => t.name), carStyles: ['Fastback', 'Crossover', 'Sportkombi'],
    civilianStyles: OUTFITS.map(o => o.name), enemyStyles: Object.keys(ENEMIES) };
});
