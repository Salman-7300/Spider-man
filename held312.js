/* ======================= Heldenanzuege 3.12 =======================
   Die Anzuege wurden bisher am Ende des Bildes mit mehreren Schichten
   Licht uebermalt: alles leuchtete, nichts sah nach Material aus. Hier
   aendert der Shader die Oberflaeche VOR der Lichtrechnung:

     Panzer   lackierter Verbund mit Kratzern, blanken Kanten, Schmutz in
              den Fugen; Rauheit und Farbe schwanken
     Stoff    gewebt, matt, Falten bleiben lesbar
     Leuchten am Tag gedaempft, nachts kraeftig
     Kampf    je weniger Leben, desto mehr Russ, Schrammen, Risse, offene
              Stellen im Stoff und flackernde Leuchtlinien; heilt mit

   Lage: Ruhehaltung der Figur (vAnzug), die Spuren haften also am Koerper.
   window.CITY_HELD312(THREE) -> { stoff(sh, m, film, glas), takt(dt, leben, nacht, nass), U }
   ?held=alt schaltet auf die alte Bemalung zurueck. */
(function () {
  'use strict';
  window.CITY_HELD312 = function (T) {
    if (/[?&]held=alt(?:&|$)/.test(window.location ? window.location.search : '')) return null;
    const leer = new T.DataTexture(new Uint8Array([128, 0, 0, 255]), 1, 1, T.RGBAFormat); leer.needsUpdate = true;
    const U = { karte: { value: leer }, stand: { value: new T.Vector4(0, 1, 0, 0) }, film: { value: new T.Vector4(0, 1, .46, 0) }, gegner: { value: new T.Vector4(.16, 1, 0, 0) } };   // Schaden, Flackern, Nacht, Naesse
    if (typeof Image !== 'undefined') new T.TextureLoader().load('assets/held312.webp?v=31200', (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; U.karte.value = t; }, undefined, () => { /* ohne Karte: nur ohne Spuren */ });

    const KOPF = 'uniform sampler2D spurKarte; uniform vec4 heldStand;\n';
    /* ---- Lage, Masken und Relief, direkt nach der Normalenkarte ---- */
    const RELIEF = `#include <normal_fragment_maps>
      float h3Pa = 0., h3Nah = 0., h3Kante = 0., h3Kerbe = 0., h3Kr = 0., h3Riss = 0., h3Russ = 0., h3Loch = 0., h3Web = 0., h3W = .5, h3W2 = .5;
      {
        vec3 rp = vAnzug, rn = normalize( cross( dFdx( rp ), dFdy( rp ) ) + vec3( 1e-9 ) ), ra = abs( rn );
        vec2 q = ra.z >= max( ra.x, ra.y ) ? rp.xy : ( ra.x >= ra.y ? rp.zy + vec2( .37, .0 ) : rp.xz + vec2( .11, .63 ) );
        float S = heldStand.x, weit = length( vViewPosition ), me = clamp( metalnessFactor * 10., 0., 1. );
        h3Nah = 1. - smoothstep( 3.5, 11., weit );
        h3Pa = clamp( max( smoothstep( .20, .55, me ), 1. - smoothstep( .34, .62, roughnessFactor ) ), 0., 1. );
        vec3 k1 = texture2D( spurKarte, q * 1.15 ).rgb, k2 = texture2D( spurKarte, q.yx * 2.9 + .41 ).rgb;
        h3W = k1.r; h3W2 = k2.r;
        /* Kruemmung aus Nachbarpunkten: aussen blank, innen schmutzig */
        vec3 vx = dFdx( - vViewPosition ), vy = dFdy( - vViewPosition ), nx = dFdx( normal ), ny = dFdy( normal );
        float mass = dot( vx, vx ) + dot( vy, vy ), kr = ( dot( nx, vx ) + dot( ny, vy ) ) / max( mass, 1e-9 );
        float ruhig = 1. - smoothstep( .003, .011, sqrt( mass ) );
        h3Kante = smoothstep( 16., 75., kr ) * ruhig; h3Kerbe = smoothstep( 14., 70., - kr ) * ruhig;
        #if defined( USE_NORMALMAP ) && defined( TANGENTSPACE_NORMALMAP )
        h3Kerbe = max( h3Kerbe, ( 1. - smoothstep( .55, .93, mapN.z ) ) * .55 );
        #endif
        /* Kampfspuren: erst Schrammen, dann Russ, dann Risse und offener Stoff */
        float tiefe = mix( .97, .22, pow( S, .85 ) );
        h3Kr = max( smoothstep( tiefe, tiefe + .10, k1.g ), smoothstep( tiefe + .10, tiefe + .22, k2.g ) * .7 );
        h3Russ = smoothstep( .74 - .30 * S, 1.08 - .28 * S, k1.r * .72 + k2.r * .34 ) * smoothstep( .15, .60, S );
        float stelle = smoothstep( .84 - .34 * S, .92 - .34 * S, texture2D( spurKarte, q * .43 + .27 ).r );
        h3Riss = smoothstep( .55, .92, k1.b ) * stelle * smoothstep( .40, .80, S ) * h3Pa;
        h3Loch = smoothstep( .86 - .30 * S, .875 - .30 * S, k2.r * .55 + texture2D( spurKarte, q * .61 + .73 ).r * .55 ) * smoothstep( .55, .80, S ) * ( 1. - h3Pa );
        /* Gewebe: Fischgrat aus zwei Fadenrichtungen, blendet vor der Pixelgrenze aus */
        vec2 f = q * vec2( 150., 132. ); float fein = 1. - smoothstep( .25, .75, max( fwidth( f.x ), fwidth( f.y ) ) );
        float reihe = mod( floor( f.x * .5 ), 2. ) * 2. - 1.; h3Web = sin( ( f.y + reihe * f.x ) * 3.1416 ) * fein * ( 1. - h3Pa );
        /* Relief */
        float hoehe = h3Web * .00022 + ( h3W2 - .5 ) * h3Pa * .0006 - h3Kr * .0009 - h3Riss * .0028 - h3Loch * .0022;
        vec3 r1 = cross( vy, normal ), r2 = cross( normal, vx ); float de = dot( vx, r1 ); vec2 dh = clamp( vec2( dFdx( hoehe ), dFdy( hoehe ) ), -.004, .004 ) * h3Nah;
        if ( abs( de ) > 1e-12 ) normal = normalize( abs( de ) * normal - sign( de ) * ( dh.x * r1 + dh.y * r2 ) );
      }`;
    /* ---- Farbe, Rauheit und Leuchten, vor dem Licht ---- */
    const FARBE = `#include <emissivemap_fragment>
      {
        float S = heldStand.x, nachtH = heldStand.z; vec3 c = diffuseColor.rgb; float l = dot( c, vec3( .3, .59, .11 ) );
        /* Lack statt Leuchtfarbe: etwas weniger Saettigung, lebendige Flaeche */
        c = mix( vec3( l ), c, mix( .84, .76, h3Pa ) ) * ( .96 + .18 * ( h3W - .35 ) + .10 * ( h3W2 - .5 ) );
        /* ganz schwarzer Stoff verschluckt jede Form: ein Hauch Grundhelligkeit */
        c = max( c, vec3( 0. ) ) + vec3( .030, .033, .039 ) * ( 1. - smoothstep( .0, .20, l ) ); c *= 1.14;
        /* Stoff */
        c *= 1. + ( 1. - h3Pa ) * h3Web * .11 * h3Nah;
        roughnessFactor = mix( clamp( roughnessFactor * 1.05 + .08, .62, .96 ), clamp( roughnessFactor * ( .88 + .26 * h3W2 ), .22, .74 ), h3Pa );
        /* Kanten blank, Fugen dunkel: getragen, nicht frisch aus der Form */
        float blank = h3Kante * smoothstep( .42 - .22 * S, .66 - .22 * S, h3W2 ) * h3Pa * ( .55 + .45 * S ) * h3Nah;
        float schmutz = h3Kerbe * ( .42 + .30 * S );
        c *= 1. - schmutz * .62; c = mix( c, vec3( .47, .48, .50 ), blank );
        /* Schrammen: blankes Metall mit dunklem Rand; im Stoff helle Fasern */
        c = mix( c, mix( c * 1.45 + .035, vec3( .52, .52, .53 ), h3Pa ), h3Kr * mix( .55, .88, h3Pa ) );
        roughnessFactor = mix( roughnessFactor, .38, max( blank, h3Kr * h3Pa ) ); metalnessFactor = mix( metalnessFactor, .09, max( blank, h3Kr * h3Pa ) * .8 );
        /* Russ, Risse, offene Stellen */
        c = mix( c, vec3( .040, .036, .033 ) + c * .14, h3Russ * .74 ); roughnessFactor = mix( roughnessFactor, .95, h3Russ );
        c *= 1. - .90 * h3Riss; roughnessFactor = mix( roughnessFactor, .95, h3Riss );
        c = mix( c, vec3( .060, .056, .058 ) * ( .8 + .5 * h3W2 ), h3Loch * .92 );
        /* Regen: nasser Stoff dunkler, Panzer glatter */
        c *= 1. - .22 * heldStand.w * ( 1. - h3Pa * .6 ); roughnessFactor *= 1. - .35 * heldStand.w * h3Pa;
        diffuseColor.rgb = c;
        /* Leuchten: Lampen unter Glas. Am Tag sieht man vor allem die Farbe der Scheibe. */
        vec3 glut = totalEmissiveRadiance; float staerke = max( glut.r, max( glut.g, glut.b ) );
        vec3 kern = glut / ( 1. + .55 * staerke );
        float tot = step( .62, h3W ) * smoothstep( .45, .80, S ), an = mix( 1., heldStand.y, tot ) * ( 1. - .85 * h3Russ ) * ( 1. - h3Riss );
        totalEmissiveRadiance = kern * mix( .46, .66, nachtH ) * an;
        diffuseColor.rgb = mix( diffuseColor.rgb, glut / max( staerke, .001 ) * .34, smoothstep( .10, .55, staerke ) * .55 );
      }`;
    function stoff(sh, m, film, glas) {
      const film_ = !!film; sh.uniforms.spurKarte = U.karte; sh.uniforms.heldStand = film_ ? U.film : U.stand;
      if (glas) {      // Augen und Visier: eine dunkle Scheibe, hinter der es leuchtet
        sh.fragmentShader = KOPF + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float s = max( totalEmissiveRadiance.r, max( totalEmissiveRadiance.g, totalEmissiveRadiance.b ) ); totalEmissiveRadiance = totalEmissiveRadiance / ( 1. + .45 * s ) * mix( .80, 1., heldStand.z ) * mix( 1., heldStand.y, smoothstep( .6, .9, heldStand.x ) ); roughnessFactor = .12; }`);
        return;
      }
      sh.fragmentShader = KOPF + sh.fragmentShader.replace('#include <normal_fragment_maps>', RELIEF).replace('#include <emissivemap_fragment>', FARBE);
    }
    /* Anbauteile von SALTO (werkstatt193.js): eigenes Netz ohne Bilder, gleiche Oberflaeche */
    function teil(m) {
      const alt = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = function (sh, r) {
        alt.call(this, sh, r); stoff(sh, m, false, false);
        sh.fragmentShader = '#define vAnzug p193\n' + sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = .095 * metall193;')
          .replace('gl_FragColor.rgb=mix(grund193,glimmen193,stufe193);', 'gl_FragColor.rgb=mix(urbild312+diffuseColor.rgb*.05,glimmen193*mix(1.,heldStand.y,smoothstep(.55,.85,heldStand.x)),stufe193);').replace('vec3 grund193=gl_FragColor.rgb;', 'vec3 urbild312=gl_FragColor.rgb; vec3 grund193=gl_FragColor.rgb;');
      };
      m.customProgramCacheKey = () => key + '|held312'; m.needsUpdate = true;
    }
    /* Gegner und Bosse mit gebackenem Koerper: gleiche Oberflaeche, gleichmaessig gebraucht */
    const gesehen = new WeakSet();
    function gegner(m) {
      if (!m || !m.isMeshStandardMaterial || gesehen.has(m)) return; gesehen.add(m); const alt = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = function (sh, r) {
        alt.call(this, sh, r); if (/varying vec3 vAnzug/.test(sh.vertexShader)) return;
        sh.uniforms.spurKarte = U.karte; sh.uniforms.heldStand = U.gegner;
        sh.vertexShader = 'varying vec3 vAnzug;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAnzug = vec3( position.x, - position.z, position.y );');
        sh.fragmentShader = 'varying vec3 vAnzug;\n' + KOPF + sh.fragmentShader.replace('#include <normal_fragment_maps>', RELIEF).replace('#include <emissivemap_fragment>', FARBE);
      };
      m.customProgramCacheKey = () => key + '|held312g'; m.needsUpdate = true;
    }
    let s = 0, t = 0;
    function takt(dt, leben, nacht, nass) {
      const ziel = Math.max(0, Math.min(1, (.93 - leben) / .80)), v = U.stand.value; t += dt;
      s += (ziel - s) * Math.min(1, dt * (ziel > s ? 5 : .55)); if (Math.abs(ziel - s) < .002) s = ziel;
      v.x = s; v.z = nacht || 0; v.w = Math.max(0, Math.min(1, nass || 0)); U.gegner.value.z = v.z; U.gegner.value.w = v.w;
      /* unruhige Lampe: meist an, kurze Aussetzer */
      const f = Math.sin(t * 23.1) * Math.sin(t * 7.3 + 1.7) * Math.sin(t * 3.1); v.y = f > .18 ? .12 : f > .05 ? .55 : 1;
    }
    return { stoff, teil, gegner, takt, U, stand: () => s, setze: (x) => { s = x; U.stand.value.x = x; } };
  };
})();
