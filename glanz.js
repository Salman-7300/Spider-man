/* ======================= Stadtlicht: Schatten, Himmelslicht, Naesse =======================
   Drei Dinge, die ein Bild erst raeumlich machen, fuer JEDE Grafikstufe:

   1. Himmelslicht. Wie viel Himmel ein Punkt sieht, steht in einer Karte von
      oben, fuer vier Hoehen (0, 8, 25, 60 m). In Strassenschluchten, unter
      Vordaechern und am Fuss der Haeuser wird es dunkler, auf Plaetzen und
      Daechern bleibt es hell. Einmal ausgerechnet, danach ein Blick in ein Bild.
   2. Sonnenschatten der ganzen Stadt. Die Haeuser werfen Schatten aus ihren
      Kollisionskaesten: ein einziger Zeichenaufruf alle paar Sekunden. Zwei
      Karten (jetziger und naechster Sonnenstand) werden weich ueberblendet,
      dadurch wandern die Schatten, ohne zu springen. Bewegtes (Figuren,
      Autos) zeichnet weiter die normale Schattenkarte, aber nur noch das.
   3. Naesse. Auf nassem Boden spiegeln sich Himmel, Laternen und Schaufenster.

   Dazu eine Farbkurve fuer die Stufen ohne eigene Bildaufbereitung.
   Laeuft nach licht.js und vor allen Modulen, die Materialien anlegen.
   window.CITY_GLANZ   (?glanz=alt schaltet ab) */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T || !T.ShaderLib || !window.CITY_LICHT || typeof document === 'undefined' || /[?&]glanz=alt/.test(window.location ? window.location.search : '')) return;
  const X0 = -420, Z0 = -310, B = 880, H = 640, KW = 512, KH = 372, HOEHEN = [0.4, 8, 25, 60];
  const W = { ao: .80, schatten: .92, schattenNacht: .55, schritt: 1.1 * Math.PI / 180, karte: 4096, kurve: 1.0 };
  const teilen = (o) => { o.clone = () => o; return o; };

  /* ---- Gemeinsame Werte ---- */
  const rechnung = teilen(new T.Vector4(0, 1.42, .62, 0));                   // Lichtrechnung 3.12: Anteil, Sonne, Himmel, Glanzlicht
  const staerke = teilen(new T.Vector4(0, 0, 0, 0));                      // Himmelslicht, Schatten, Naesse, Blende A->B
  const himmelF = teilen(new T.Color(.6, .7, .8)), zenitF = teilen(new T.Color(.3, .5, .8)), uhr = teilen(new T.Vector2());
  /* Eigener Kameraort: Lambert-Materialien bekommen cameraPosition von three nie gesetzt */
  const kam = teilen(new T.Vector3()), lampenI = []; for (let i = 0; i < 10; i++) lampenI.push(teilen(new T.Vector4(0, -99, 0, 0)));
  const daten = new Uint8Array(KW * KH * 4).fill(255), himmel = new T.DataTexture(daten, KW, KH, T.RGBAFormat, T.UnsignedByteType); himmel.minFilter = himmel.magFilter = T.LinearFilter; himmel.generateMipmaps = false; himmel.needsUpdate = true; teilen(himmel);
  const leer = () => { const t = new T.Texture(); return teilen(t); }, karteA = leer(), karteB = leer(), mA = teilen(new T.Matrix4()), mB = teilen(new T.Matrix4());
  /* Feinzeichnung: R Putz und Beton mit Rissen, G Rinde, B Stoffalten mit Koeper. */
  const fein = teilen(new T.Texture()); { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillStyle = 'rgb(141,114,124)'; g.fillRect(0, 0, 2, 2); fein.image = c; fein.wrapS = fein.wrapT = T.RepeatWrapping; fein.needsUpdate = true; const b = new Image(); b.onload = () => { fein.image = b; fein.anisotropy = 4; fein.needsUpdate = true; }; b.src = 'assets/texturen/fein.webp?v=1'; }
  const U = { feinKarte: { value: fein }, himmelKarte: { value: himmel }, glanz: { value: staerke }, rechnung: { value: rechnung }, sonneA: { value: karteA }, sonneB: { value: karteB }, sonneMA: { value: mA }, sonneMB: { value: mB }, glanzHimmel: { value: himmelF }, glanzZenit: { value: zenitF }, glanzZeit: { value: uhr }, glanzKam: { value: kam }, innenLampen: { value: lampenI } };

  const licht = { karte: null, daten: null }; licht.warten = typeof fetch === 'function' && location.protocol !== 'file:' ? fetch('assets/figurenlicht.bin?v=2').then((r) => r.ok ? r.arrayBuffer() : Promise.reject()).then((b) => { const n = new DataView(b).getUint32(0, true); licht.karte = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); licht.daten = new Uint8Array(b, 4 + n); }).catch(() => {}) : Promise.resolve();

  /* ---- Shader ---- */
  const z = (x) => x.toFixed(6);
  const KOPF = `
#if __VERSION__ >= 300
#define GLANZ
uniform sampler2D feinKarte, himmelKarte; uniform vec4 glanz, rechnung; uniform highp sampler2DShadow sonneA, sonneB; uniform mat4 sonneMA, sonneMB; uniform vec3 glanzHimmel, glanzZenit; uniform vec2 glanzZeit; uniform vec3 glanzKam;
#ifdef GLANZ_INNEN
uniform vec4 innenLampen[10]; varying vec3 vLokal, vGroesse, vMitte;
#endif
vec2 feinEbene( vec3 p, vec3 n ) { vec3 a = abs( n ); return a.y > max( a.x, a.z ) ? p.xz : a.x > a.z ? p.zy : p.xy; }
float glanzRau( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); vec4 h = fract( sin( vec4( dot( i, vec2( 12.99, 78.23 ) ), dot( i + vec2( 1., 0. ), vec2( 12.99, 78.23 ) ), dot( i + vec2( 0., 1. ), vec2( 12.99, 78.23 ) ), dot( i + 1., vec2( 12.99, 78.23 ) ) ) ) * 43758.5453 ); return mix( mix( h.x, h.y, f.x ), mix( h.z, h.w, f.x ), f.y ); }
/* Anteil des Himmels, den der Punkt sieht */
float himmelSicht( vec3 w ) {
	if ( w.y < -1.2 ) return 1.;
	vec4 t = texture2D( himmelKarte, ( w.xz - vec2( ${z(X0)}, ${z(Z0)} ) ) * vec2( ${z(1 / B)}, ${z(1 / H)} ) );
	float y = w.y; if ( y < 8. ) return mix( t.r, t.g, clamp( y * .125, 0., 1. ) ); if ( y < 25. ) return mix( t.g, t.b, ( y - 8. ) * .0588 ); if ( y < 60. ) return mix( t.b, t.a, ( y - 25. ) * .02857 ); return mix( t.a, 1., clamp( ( y - 60. ) * .02, 0., 1. ) );
}
float sonnenBlick( highp sampler2DShadow k, vec3 p ) {
	if ( p.x < .002 || p.y < .002 || p.x > .998 || p.y > .998 || p.z > .999 ) return 1.;
	return texture( k, p );
}
float sonnenSchatten( vec3 w, vec3 n ) {
	if ( glanz.y < .01 ) return 1.;
	/* Treppenschaechte: mit jedem Meter unter dem Gehweg weniger Sonne */
	float tief = 1. - smoothstep( -2.6, -.5, w.y ); if ( w.y < -.8 ) return 1. - glanz.y * tief;
	vec3 p = w + n * .16;
	float a = sonnenBlick( sonneA, ( sonneMA * vec4( p, 1. ) ).xyz ), b = sonnenBlick( sonneB, ( sonneMB * vec4( p, 1. ) ).xyz );
	return 1. - glanz.y * ( 1. - mix( a, b, glanz.w ) * ( 1. - tief ) );
}
/* Was sich in Lack, Glas und Ruestung spiegelt: Himmel, eine Haeuserzeile, die Strasse */
vec3 glanzUmgebung( vec3 r, float rau, float frei ) {
	float b = .04 + rau * .5, a = atan( r.z, r.x ) * 4.2, k = floor( a ), kf = smoothstep( .5 - .30 - rau, .5 + .30 + rau, fract( a ) ), h = .16 + .30 * mix( fract( sin( k * 12.99 ) * 43758.5 ), fract( sin( ( k + 1. ) * 12.99 ) * 43758.5 ), kf ) * ( 1. - rau );
	vec3 himmelB = mix( glanzHimmel * 1.12, glanzZenit, smoothstep( .05, .9, r.y ) ), haus = glanzHimmel * ( .24 + .16 * mix( fract( sin( k * 78.2 ) * 9731.3 ), fract( sin( ( k + 1. ) * 78.2 ) * 9731.3 ), kf ) ) + .02, strasse = glanzHimmel * .13 + .025;
	haus = mix( haus, himmelB, frei * .25 );
	return mix( mix( strasse, haus, smoothstep( -b, b * .6, r.y ) ), himmelB, smoothstep( h - b, h + b, r.y ) );
}
/* Nasser Boden: Himmel zwischen den Haeusern, Laternen und Schaufenster als Streifen */
vec3 glanzNass( vec3 w, vec3 n, float sicht, vec2 lampenK ) {
	vec3 v = glanzKam - w; float d = length( v ); v /= d; if ( d > 130. ) return vec3( 0. );
	float pf = smoothstep( .42, .66, glanzRau( w.xz * .23 ) * .62 + glanzRau( w.xz * .91 ) * .38 );
	vec2 kr = ( vec2( glanzRau( w.xz * 9. + glanzZeit.x * 3.1 ), glanzRau( w.xz * 9. + 37. - glanzZeit.x * 2.7 ) ) - .5 ) * mix( .16, .045, pf );
	vec3 r = reflect( -v, normalize( n + vec3( kr.x, 0., kr.y ) ) ); r.y = max( r.y, .03 );
	float f = ( .035 + .93 * pow( 1. - clamp( v.y, 0., 1. ), 4. ) ) * mix( .34, 1., pf ), weit = min( 26., 6.4 / r.y );
	float frei = himmelSicht( vec3( w.x + r.x * 16., 14., w.z + r.z * 16. ) );
	vec3 c = mix( glanzHimmel, glanzZenit, smoothstep( .05, .7, r.y ) ) * mix( .12, 1., frei * frei );
	vec3 l = texture2D( lampenKarte, clamp( ( w.xz + r.xz * weit - vec2( ${z(X0)}, ${z(Z0)} ) ) * vec2( ${z(1 / B)}, ${z(1 / H)} ), .0015, .9985 ) * vec2( .5, 1. ) ).rgb;
	/* Laternen als weicher Streifen, nie als weisse Pfuetze */
	vec3 lg = l * l * lampen.x * 1.2; c += lg / ( 1. + 1.5 * max( lg.r, max( lg.g, lg.b ) ) );
	float band=.5+.5*sin(w.x*2.4+w.z*3.1+kr.x*7.);
    c+=lg*mix(.08,.38,pf)*(.66+.34*band)/(1.+dot(lg,vec3(.4)));
    return c*f*(1.-smoothstep(70.,130.,d));
}
#endif
`;
  const VOR = `#include <emissivemap_fragment>
	#define GLANZ_DA
	float glanzS = 1., glanzH = 1.;
	#ifdef GLANZ_AO
	/* Achseln, Kinn, Kragen, unter Rock und Guertel kommt wenig Licht hin */
	{ float o = clamp( vLicht, 0., 1. ); vec3 a = mix( vec3( 1. ), vec3( .33, .28, .28 ), smoothstep( .06, .95, o ) ); diffuseColor.rgb *= a; totalEmissiveRadiance *= a; }
	#endif
	#ifdef GLANZ
	{
		vec3 gn = normalize( cross( dFdx( vLampe ), dFdy( vLampe ) ) + vec3( 1e-7 ) );
		glanzS = sonnenSchatten( vLampe, gn );
		float gh = himmelSicht( vLampe + gn * 1.1 ); glanzH = 1. - glanz.x * ( 1. - gh );
		#ifdef GLANZ_FORM
		{
			vec3 wn = inverseTransformDirection( normal, viewMatrix ), wv = normalize( glanzKam - vLampe ); float nv = clamp( dot( wn, wv ), 0., 1. );
			#if defined( FIGUR_NAH ) || defined( GLANZ_FIGUR )
			/* Figuren behalten auch im Schatten Form: weiches Licht von schraeg oben, Himmel an den Kanten */
			#ifdef GLANZ_FEIN
			float fl = dot( normal, vec3( -.42, .62, .66 ) );
			glanzH *= .60 + .74 * smoothstep( -.62, .92, fl );
			/* Falten und Naehte aus der Normalenkarte werden dunkler, Kanten heller */
			diffuseColor.rgb *= mix( .50, 1.04, falz );
			#if GLANZ_FEIN == 7
			/* Haare mit eigenem Straehnenbild: nur das weiche Band vom Himmel */
			{ float bd = dot( normal, normalize( vec3( -.25, .88, .40 ) ) ); totalEmissiveRadiance += ( diffuseColor.rgb * 1.2 + .012 ) * glanzHimmel * pow( clamp( bd, 0., 1. ), 7. ) * .42 * gh; }
			#elif GLANZ_FEIN != 3
			/* Stoff: Fasern im Streiflicht. Haut: warmer Uebergang in den Schatten, feine Poren */
			{ float t = smoothstep( -.45, .05, fl ) * ( 1. - smoothstep( .05, .60, fl ) );
			diffuseColor.rgb *= mix( vec3( .90 + .20 * smoothstep( .28, .70, feinH ) ), mix( vec3( 1. ), vec3( 1.05, .965, .94 ), t ) * ( .96 + .08 * feinH ), feinHaut );
			totalEmissiveRadiance += diffuseColor.rgb * glanzHimmel * pow( 1. - nv, 2.2 ) * .16 * gh * ( 1. - feinHaut ); }
			#else
			/* Haare: Straehnen und ein Glanzband quer dazu */
			{ float s = feinH; diffuseColor.rgb *= .58 + .74 * s; float bd = dot( normal, normalize( vec3( -.25, .88, .40 ) ) ); totalEmissiveRadiance += ( diffuseColor.rgb * 1.6 + .02 ) * glanzHimmel * pow( clamp( bd, 0., 1. ), 9. ) * smoothstep( .35, .85, s ) * .75 * gh; }
			#endif
			#else
			#ifdef GLANZ_KARTE
			glanzH *= .56 + .80 * smoothstep( -.60, .92, dot( normal, vec3( -.42, .62, .66 ) ) );
			#else
			glanzH *= .74 + .52 * smoothstep( -.55, .95, dot( normal, vec3( -.36, .62, .70 ) ) );
			#endif
			#endif
			totalEmissiveRadiance += diffuseColor.rgb * glanzHimmel * ( pow( 1. - nv, 3. ) * ( .25 + .75 * clamp( wn.y * .5 + .5, 0., 1. ) ) * .55 * gh );
			#endif
			#ifndef GLANZ_OHNE_UMGEBUNG
			#if defined( STANDARD )
			float gr = clamp( roughness, .08, 1. );
			#else
			float gr = clamp( 1.9 - .29 * log2( max( shininess, 1. ) ), .08, 1. );
			#endif
			float g0 = .045; vec3 gt = vec3( 1. );
			#ifdef GLANZ_KARTE
			/* Ruestung mit eigener Karte: Rauheit und Metall je Bildpunkt */
			{ float me = clamp( metalnessFactor * 10., 0., 1. ); gr = clamp( roughnessFactor, .10, 1. ); g0 = mix( .06, .95, me ); gt = mix( vec3( 1. ), diffuseColor.rgb * 1.7 + .16, me ); diffuseColor.rgb *= 1. - .36 * me; }
			#endif
			#ifdef GLANZ_METALL
			/* Ruestung: Metall unter Lack, mit feinen Kratzern und abgestossenen Stellen */
			{ float fleck = glanzRau( vRuhe.xy * 21. + vRuhe.z * 13. ), k1 = glanzRau( vec2( vRuhe.x * 34. + vRuhe.y * 11., vRuhe.y * 420. - vRuhe.x * 130. + vRuhe.z * 60. ) ), kr = smoothstep( .80, .95, k1 ) * smoothstep( .42, .74, fleck );
			gr = clamp( gr * ( .74 + .62 * fleck ) + kr * .25, .10, 1. ); g0 = GLANZ_METALL * ( 1. + kr * .9 ); gt = mix( vec3( 1. ), diffuseColor.rgb * 1.9 + .06, .55 ); diffuseColor.rgb = mix( diffuseColor.rgb * ( .90 + .16 * fleck ), vec3( .56, .58, .62 ), kr * .55 ); }
			#endif
			#ifdef GLANZ_LACK
			/* Autolack: glatte Klarschicht ueber der Farbe */
			gr = .08; g0 = .17;
			#endif
			float gf = ( g0 + .75 * pow( 1. - nv, 5. ) * ( 1. - gr * .7 ) ) * ( 1. - gr ) * ( 1. - gr ) * 1.55;
			#ifdef GLANZ_GLAS
			/* Autoscheiben: spiegeln schraeg stark, gerade wenig; die Deckkraft geht mit */
			{ float ga = clamp( .15 + .80 * pow( 1. - nv, 2.6 ), 0., .90 ), al = diffuseColor.a; diffuseColor.a = al + ( 1. - al ) * ga; totalEmissiveRadiance += min( glanzUmgebung( reflect( -wv, wn ), .06, gh ), vec3( 1.35 ) ) * mix( .35, 1., gh ) * ga / diffuseColor.a; gf = 0.; }
			#endif
			if ( gf > .004 ) totalEmissiveRadiance += glanzUmgebung( reflect( -wv, wn ), gr, gh ) * gt * gf * mix( .35, 1., gh );
			#endif
		}
		#endif
		#ifdef GLANZ_RINDE
		/* Rinde: senkrechte Furchen, nur auf braunem Holz, nicht auf Laub */
		if ( diffuseColor.r > diffuseColor.g * 1.015 ) { vec2 q = vec2( abs( gn.x ) > abs( gn.z ) ? vLampe.z : vLampe.x, vLampe.y ) * .92; float r1 = texture2D( feinKarte, q ).g, r2 = texture2D( feinKarte, q + vec2( .004, .0055 ) ).g, r3 = texture2D( feinKarte, q * .11 ).r, d = length( glanzKam - vLampe );
			r1 = mix( r1, .45, smoothstep( 14., 46., d ) ); float em = ( r1 - r2 ) * ( 1. - smoothstep( 6., 20., d ) );
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( .333 ) ) ), .30 ) * ( .40 + 1.05 * r1 ) * ( 1. + .55 * em ) * ( .55 + .85 * r3 ); }
		#endif
		#if ! defined( GLANZ_FORM ) && ! defined( FIGUR_NAH ) && ! defined( GLANZ_RINDE ) && ! defined( GLANZ_ROH ) && ( ! defined( GLANZ_INNEN ) || GLANZ_INNEN == 1 )
		/* Fassaden altern: Wolken im Putz, Korn und Haarrisse von nah, Laufspuren vom Regen, Spritzwasser am Sockel */
		if ( abs( gn.y ) < .35 && vLampe.y > -.5 && ( glanz.x > .3 || vLampe.x > 700. ) ) { float u = abs( gn.x ) > abs( gn.z ) ? vLampe.z : vLampe.x, fd = length( glanzKam - vLampe ), fn = 1. - smoothstep( 9., 42., fd );
			vec2 fq = vec2( u, vLampe.y ); float wo = ( texture2D( feinKarte, fq * vec2( .037, .029 ) + .31 ).r - .553 ) * 4.2 + .5, la = smoothstep( .54, .80, texture2D( feinKarte, vec2( u * .33, vLampe.y * .021 ) ).b ) * smoothstep( .40, .62, texture2D( feinKarte, vec2( u * .045 + .7, vLampe.y * .012 ) ).r );
			float st = 1.;
			#ifndef USE_MAP
			st = .62;
			#endif
			diffuseColor.rgb *= mix( 1., ( .84 + .32 * wo ) * ( 1. - .18 * la ) * ( 1. - .32 * ( 1. - smoothstep( .05, .9 + 1.3 * wo, vLampe.y ) ) ), st );
			if ( fn > .01 ) { float k1 = texture2D( feinKarte, fq * .27 ).r, k2 = texture2D( feinKarte, fq * .27 + vec2( .0021, .0029 ) ).r; diffuseColor.rgb *= 1. + fn * st * ( ( k1 - .553 ) * .62 + ( k1 - k2 ) * 1.25 ); }
		}
		#endif
		if ( gn.y > .86 && vLampe.y > -.4 && vLampe.y < .42 && glanz.x > .3 ) {
			/* Boden: grosse Flecken gegen die Kachel, abgefahrene Farbe */
			float gr = ( texture2D( feinKarte, vLampe.xz * .041 + .17 ).r - .553 ) * 4.2 + .5, bd = length( glanzKam - vLampe ), bn = 1. - smoothstep( 7., 34., bd ), b1 = texture2D( feinKarte, vLampe.xz * .31 ).r; diffuseColor.rgb *= ( .88 + .28 * gr ) * ( vLampe.y > .05 ? 1.16 : 1. );
			if ( vLampe.y > .012 && vLampe.y < .047 ) { float ab = smoothstep( .10, -.09, ( b1 - .553 ) * 1.1 + ( texture2D( feinKarte, vLampe.xz * 1.37 ).r - .553 ) * .75 + ( texture2D( feinKarte, vLampe.xz * .13 ).b - .486 ) * .35 + .062 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .17, .17, .18 ), ab * .74 ); }
			else if ( bn > .01 ) { float b2 = texture2D( feinKarte, vLampe.xz * .31 + vec2( .0021, .0029 ) ).r; diffuseColor.rgb *= 1. + bn * ( ( b1 - .553 ) * .85 + ( b1 - b2 ) * 1.6 ); }
		}
		#ifdef GLANZ_INNEN
		{
			/* Innenraeume: Beton mit Schalungsfugen, Kistenholz, Wellblech, Rost, Blech; dazu Lichtkegel je Bildpunkt */
			vec3 lp = vLokal * vGroesse, kd = .5 * vGroesse - abs( lp ), an = abs( gn ), al = abs( normalize( cross( dFdx( lp ), dFdy( lp ) ) + vec3( 1e-9 ) ) ); vec2 fq = ( al.y > .7 ? lp.xz : al.x > .7 ? lp.zy : lp.xy ) + vMitte.xz * .37 + vMitte.y, gk = al.y > .7 ? kd.xz : al.x > .7 ? kd.zy : kd.xy, gg = al.y > .7 ? vGroesse.xz : al.x > .7 ? vGroesse.zy : vGroesse.xy;
			float kante = min( gk.x, gk.y ), id = length( glanzKam - vLampe ), nah2 = 1. - smoothstep( 8., 26., id ); if ( kante < 0. ) kante = 1.;
			#if GLANZ_INNEN == 1
			{ vec2 pl = an.y > .7 ? vec2( 4., 4. ) : vec2( 2.4, 1.5 ), pf = abs( fract( fq / pl + .5 ) - .5 ) * pl; float fu = 1. - smoothstep( .006, .018, min( pf.x, pf.y ) ), hx2 = texture2D( feinKarte, floor( fq / pl ) * .137 + .05 ).r; diffuseColor.rgb *= ( 1. - .50 * fu * nah2 ) * ( .90 + .36 * ( hx2 - .45 ) );
			if ( an.y > .7 ) { float k1 = texture2D( feinKarte, fq * .21 ).r, gl = texture2D( feinKarte, fq * .047 ).b; diffuseColor.rgb *= ( .84 + .34 * smoothstep( .28, .74, gl ) ) * ( .72 + .50 * k1 ); }
			else { vec2 an2 = fract( fq / vec2( 1.2, .75 ) ) - .5; diffuseColor.rgb *= 1. - .45 * ( 1. - smoothstep( .018, .026, length( an2 * vec2( 1.2, .75 ) ) ) ) * nah2; diffuseColor.rgb *= .62 + .38 * smoothstep( .0, 1.3 + hx2, vLampe.y ); } }
			#elif GLANZ_INNEN == 2
			{ bool quer = gg.x < gg.y; vec2 q = quer ? fq.yx : fq, k2 = quer ? gk.yx : gk; float rahmen = step( kante, .10 ); if ( rahmen > .5 && k2.x < k2.y ) q = q.yx;
			float br = floor( q.y / .165 ), bf = abs( fract( q.y / .165 ) - .5 ) * .165, mas = texture2D( feinKarte, vec2( q.y * 1.7 + br * .37, q.x * .23 + br * .61 ) ).g, ton = texture2D( feinKarte, vec2( br * .173 + .3, br * .091 + rahmen * .5 ) ).r;
			float fu = rahmen > .5 ? 0. : smoothstep( .076, .081, bf ); fu = max( fu, 1. - smoothstep( .004, .012, abs( kante - .10 ) ) );
			diffuseColor.rgb *= ( .58 + .62 * mas ) * ( .72 + .52 * ton ) * ( 1. - .72 * fu ) * ( rahmen > .5 ? 1.12 : 1. ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( .333 ) ) ) * vec3( 1.10, .98, .82 ), .42 );
			vec2 na = min( k2, vec2( 9. ) ); if ( length( na - .05 ) < .011 ) diffuseColor.rgb *= .35; }
			#elif GLANZ_INNEN == 3
			{ float rs = texture2D( feinKarte, fq * .19 ).r, rg = texture2D( feinKarte, fq * vec2( .31, .023 ) ).b, w = fract( fq.x / .26 ), we = smoothstep( .04, .16, w ) - smoothstep( .54, .66, w ), sch = ( smoothstep( .02, .10, w ) - smoothstep( .10, .20, w ) ) - ( smoothstep( .52, .60, w ) - smoothstep( .60, .70, w ) );
			if ( kante < .11 || an.y > .7 ) { we = 1.; sch = 0.; } diffuseColor.rgb *= ( .74 + .28 * we ) * ( 1. + .55 * sch * nah2 ) * ( .80 + .36 * rs ) * ( 1. - .5 * ( 1. - smoothstep( .004, .012, abs( kante - .11 ) ) ) );
			#ifdef GLANZ_DRAUSSEN
			rg -= .22;
			#endif
			float ro = smoothstep( .60, .80, rg * .62 + ( 1. - rs ) * .55 + .24 * exp( -vLampe.y * 2.6 ) + .16 * exp( -kante * 16. ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .23, .115, .060 ) * ( .55 + .9 * rs ), ro * .85 ); }
			#elif GLANZ_INNEN == 4
			{ float rs = texture2D( feinKarte, fq * .33 ).r, rg = texture2D( feinKarte, fq * vec2( .41, .06 ) + .4 ).b; diffuseColor.rgb *= ( .55 + .75 * rs ) * ( .70 + .60 * rg ); }
			#else
			{ float rs = texture2D( feinKarte, fq * vec2( 1.9, .11 ) ).g, fl = texture2D( feinKarte, fq * .23 ).r; diffuseColor.rgb *= ( .91 + .15 * rs ) * ( .66 + .62 * fl ) * ( .84 + .16 * smoothstep( .0, 1.6, vLampe.y ) ); if ( gg.x > 1.8 && gg.y > 1.2 ) { float pf = abs( fract( fq.x / 1.25 + .5 ) - .5 ) * 1.25; vec2 ni = vec2( pf - .055, abs( fract( fq.y / .22 ) - .5 ) * .22 ); diffuseColor.rgb *= ( 1. - .62 * ( 1. - smoothstep( .003, .011, pf ) ) ) * ( 1. - .38 * ( 1. - smoothstep( .008, .013, length( ni ) ) ) * nah2 ); }
			diffuseColor.rgb += .10 * ( 1. - smoothstep( .004, .022, kante ) ) * step( .42, fl ); }
			#endif
			/* abgestossene Kanten, Schatten am Fuss */
			diffuseColor.rgb *= 1. + .30 * ( 1. - smoothstep( .003, .020, kante ) ) * nah2; if ( an.y < .7 ) diffuseColor.rgb *= 1. - .52 * exp( -max( vLampe.y, 0. ) * 3.4 );
			#ifndef GLANZ_DRAUSSEN
			vec3 li = vec3( 0. ); for ( int i = 0; i < 10; i ++ ) { vec3 ld = innenLampen[ i ].xyz - vLampe; float l2 = dot( ld, ld ); li += innenLampen[ i ].w * ( .18 + .82 * max( dot( ld, gn ), 0. ) / sqrt( l2 + .01 ) ) / ( 1. + l2 * .115 ); }
			totalEmissiveRadiance += diffuseColor.rgb * vec3( 1., .80, .54 ) * li; glanzH *= .60;
			#endif
		}
		#endif
		#ifndef GLANZ_TROCKEN
		if ( glanz.z > .01 && gn.y > .86 && vLampe.y > -.4 && vLampe.y < .6 ) { diffuseColor.rgb *= 1. - .34 * glanz.z; totalEmissiveRadiance += glanzNass( vLampe, gn, gh, vec2( 0. ) ) * glanz.z; }
		#endif
	}
	#endif`;
  const AO = `#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= glanzH * mix( vec3( 1.04, .99, .93 ), vec3( 1. ), glanzH );`;
  /* Kleidung, Haut und Haare bekommen eigene kleine Falten und Poren (Lage im
     Ruhezustand der Figur, sie wandern also mit). Dazu schaerfere Texturen. */
  const FEINN = `#include <normal_fragment_maps>
	float falz = 1., feinH = .5, feinHaut = 0.;
	#ifdef GLANZ_FEIN
	{
		#if defined( USE_NORMALMAP ) && defined( TANGENTSPACE_NORMALMAP )
		falz = smoothstep( .45, .985, mapN.z );
		#endif
		vec3 fp = vRuhe * GLANZ_MASS, fk = normalize( cross( dFdx( fp ), dFdy( fp ) ) + vec3( 1e-9 ) ); vec2 fq = feinEbene( fp, fk );
		#if GLANZ_FEIN == 1
		feinH = texture2D( feinKarte, fq * 2.1 ).b; float fa = .0042;
		#elif GLANZ_FEIN == 2
		feinHaut = 1.; feinH = texture2D( feinKarte, fq * 7.3 ).r; float fa = .0011;
		#elif GLANZ_FEIN == 4
		/* Haut und Kleidung in einem Bild: warme Toene sind Haut */
		#ifdef USE_MAP
		{ vec3 t = texelColor.rgb; float mx = max( t.r, max( t.g, t.b ) ), mn = min( t.r, min( t.g, t.b ) ); feinHaut = step( mn, t.b + .001 ) * smoothstep( .02, .06, mx - mn ) * step( t.g, t.r ) * step( t.b, t.g ); }
		#endif
		feinH = mix( texture2D( feinKarte, fq * 2.1 ).b, texture2D( feinKarte, fq * 7.3 ).r, feinHaut ); float fa = mix( .0042, .0011, feinHaut );
		#elif GLANZ_FEIN == 6
		/* Kleidung mit gerechneten Falten: nur noch feines Gewebe, keine zweiten Knitter */
		feinH = mix( .5, texture2D( feinKarte, fq * 11. ).r, .16 ); float fa = .00022;
		#elif GLANZ_FEIN == 7
		feinH = .5; float fa = 0.;
		#elif GLANZ_FEIN == 5
		/* mittlere Stufe (figuren.js): nur das Licht, die Fasern sieht man dort nicht */
		feinHaut = figHaut; float fa = 0.;
		#else
		feinH = texture2D( feinKarte, fq * vec2( 9., 1.5 ) ).g; float fa = .0016;
		#endif
		float fw = 1. - smoothstep( 9., 24., vViewPosition.z );
		vec2 fd = vec2( dFdx( feinH ), dFdy( feinH ) ) * fa * fw; vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float de = dot( sx, r1 );
		if ( abs( de ) > 1e-12 ) normal = normalize( abs( de ) * normal - sign( de ) * ( fd.x * r1 + fd.y * r2 ) ); /* sonst 0/0: schwarze Punkte mit weissem Hof */
	}
	#endif`;
  /* Einzelne Ecken in den Modellen haben eine Normale der Laenge null. Daraus
     wird beim Normieren 0/0: schwarze Punkte mit weissem Hof auf den Figuren. */
  T.ShaderChunk.beginnormal_vertex = T.ShaderChunk.beginnormal_vertex.replace('vec3 objectNormal = vec3( normal );', 'vec3 objectNormal = dot( normal, normal ) > 1e-4 ? vec3( normal ) : vec3( 0., 1., 0. );');
  T.ShaderChunk.normal_fragment_begin = T.ShaderChunk.normal_fragment_begin.replace('vec3 normal = normalize( vNormal );', 'vec3 normal = dot( vNormal, vNormal ) > 1e-8 ? normalize( vNormal ) : vec3( 0., 0., 1. );');
  T.ShaderChunk.map_fragment = '#ifndef FEIN_BIAS\n#define FEIN_BIAS 0.\n#endif\n' + T.ShaderChunk.map_fragment.replace('texture2D( map, vUv )', 'texture2D( map, vUv, FEIN_BIAS )');
  for (const n of ['lambert', 'phong', 'standard', 'physical', 'toon']) {
    const S = T.ShaderLib[n]; if (!S || !S.uniforms.lampenKarte || !S.fragmentShader.includes('#include <emissivemap_fragment>')) continue;
    Object.assign(S.uniforms, U);
    let f = S.fragmentShader.replace('uniform sampler2D lampenKarte; uniform vec2 lampen; varying vec3 vLampe;', 'uniform sampler2D lampenKarte; uniform vec2 lampen; varying vec3 vLampe;' + KOPF)
      .replace('#include <emissivemap_fragment>', VOR).replace('#include <aomap_fragment>', AO);
    /* Lichtrechnung 3.12. Bisher wurden Sonne und Himmel in Bildwerten addiert:
       schraeg beschienene Waende fielen sofort ins Graue, Schatten wurden
       schwarz. Jetzt wird im Linearen gerechnet und erst dann ins Bild: der
       Himmel hellt Schatten bläulich auf, die Sonne faerbt warm, die
       Abstufung wird weich wie auf einem Foto. */
    f = f.replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse', `#ifdef GLANZ
	if ( rechnung.x > .001 && vLampe.y > -1.2 ) {
		vec3 lf = max( diffuseColor.rgb, vec3( .004 ) ), ls = reflectedLight.directDiffuse / lf, lh = reflectedLight.indirectDiffuse / lf; float lw = 1. - .8 * glanz.z;
		vec3 ll = ls * rechnung.y * mix( vec3( 1. ), vec3( 1.10, 1., .80 ), lw ) + lh * rechnung.z * mix( vec3( 1. ), vec3( .84, .98, 1.20 ), lw );
		float lk = rechnung.x; reflectedLight.directDiffuse = mix( reflectedLight.directDiffuse, lf * pow( ll, vec3( .4545 ) ), lk ); reflectedLight.indirectDiffuse *= 1. - lk;
	}
	#endif
	#ifndef LAMBERT_312
	#if defined( GLANZ_LACK ) || defined( GLANZ_GLAS )
	/* Die Sonne spiegelt sich in Lack und Scheiben als kleiner heller Punkt, nicht als weisse Flaeche ueber der halben Haube */
	{
		#ifdef GLANZ_LACK
		const float sHoch = 8.; const vec2 sArt = vec2( 3., 1.7 );
		#else
		const float sHoch = 17.; const vec2 sArt = vec2( 2., 1.9 );
		#endif
		float sM = max( reflectedLight.directSpecular.r, max( reflectedLight.directSpecular.g, reflectedLight.directSpecular.b ) ), sK = min( sM / sHoch, 1. );
		reflectedLight.directSpecular *= sM > 1e-4 ? ( sArt.y * pow( sK, sArt.x ) + .10 * sK ) / sM : 0.;
	}
	#endif
	reflectedLight.directSpecular *= rechnung.w;
	#endif
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse`);
    if (n === 'lambert') f = '#define LAMBERT_312\n' + f.replace('* getShadowMask();', '* getShadowMask() * glanzS;');
    else f = f.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );', 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight ); directLight.color *= glanzS;'));
    S.vertexShader = '#ifdef GLANZ_INNEN\nvarying vec3 vLokal, vGroesse, vMitte;\n#endif\n' + S.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef GLANZ_INNEN\nvLokal = position; vMitte = modelMatrix[ 3 ].xyz; vGroesse = vec3( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ), length( modelMatrix[ 2 ].xyz ) );\n#endif');
    if (n === 'phong' || n === 'standard' || n === 'physical') { f = '#define GLANZ_FORM\n#ifdef GLANZ_AO\nvarying float vLicht;\n#endif\n#if defined( GLANZ_METALL ) || defined( GLANZ_FEIN )\nvarying vec3 vRuhe;\n#endif\n#ifdef GLANZ_FEIN\n#define FEIN_BIAS -.75\n#endif\n' + f.replace('#include <normal_fragment_maps>', FEINN); S.vertexShader = '#ifdef GLANZ_AO\nattribute float figLicht; varying float vLicht;\n#endif\n#if defined( GLANZ_METALL ) || defined( GLANZ_FEIN )\nvarying vec3 vRuhe;\n#endif\n' + S.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef GLANZ_AO\nvLicht = figLicht;\n#endif\n#if defined( GLANZ_METALL ) || defined( GLANZ_FEIN )\nvRuhe = position;\n#endif'); }
    S.fragmentShader = f;
  }
  /* Farbkurve: satte Tiefen, weiche Lichter. Negativer Wert = aus. */
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
	if ( toneMappingExposure < 0. ) return color;
	vec3 x = max( color * toneMappingExposure, 0. ); float l = dot( x, vec3( .299, .587, .114 ) );
	// Kühle Halbtöne, warme Spitzlichter. Schwarz bleibt schwarz.
  float schatten = 1. - smoothstep(.015,.23,l);
  float licht = smoothstep(.29,.92,l);
  x = mix( vec3( l ), x, 1.105 );
  x *= vec3(1.,1.048,1.121)*schatten + vec3(1.047,1.005,.971)*licht + (1.-licht-schatten);
  x += min(l,.036)*schatten*vec3(.092,.10,.118);
	vec3 k = min( x, 1. ); k = k * k * ( 3. - 2. * k ); x = mix( x, mix( k, x, smoothstep( .75, 1.4, x ) ), .20 );
	float s = max( x.r, max( x.g, x.b ) ); if ( s > .80 ) x *= ( .80 + .20 * ( 1. - exp( -( s - .80 ) / .20 ) ) ) / s;
	return max( x, 0. );
}`);

  /* ---- Himmelslicht ausrechnen ----
     Aus den Kaesten wird ein Hoehenbild (1,7 m je Punkt), darin wird in
     16 Richtungen nach dem hoechsten Horizont gesucht. */
  let hoehe = null, zeile = 0, fertig = false; const RI = [], STR = [1.2, 2.6, 4.4, 7, 11, 16, 23, 33, 47, 66, 92];
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * Math.PI * 2; RI.push(STR.map((s) => [Math.round(Math.cos(a) * s / B * KW), Math.round(Math.sin(a) * s / H * KH), s])); }
  function hoehenbild(kasten) {
    hoehe = new Float32Array(KW * KH);
    for (const c of kasten) {
      if (c.h < 1.6 || (c.y0 || 0) > 3.4 && !c.krone && !c.attika && !c.dachProp) continue;                       // Vordaecher und Bruecken lassen Licht darunter
      if ((c.x1 - c.x0) < .7 || (c.z1 - c.z0) < .7) continue;
      const a = Math.max(0, Math.round((c.x0 - X0) / B * KW)), b = Math.min(KW, Math.round((c.x1 - X0) / B * KW)), d = Math.max(0, Math.round((c.z0 - Z0) / H * KH)), e = Math.min(KH, Math.round((c.z1 - Z0) / H * KH));
      for (let j = d; j < e; j++) for (let i = a; i < b; i++) { const k = j * KW + i; if (hoehe[k] < c.h) hoehe[k] = c.h; }
    }
  }
  const offen = new Uint8Array(KW * KH);
  function rechneZeile(j) {
    for (let i = 0; i < KW; i++) {
      const k = j * KW + i, selbst = hoehe[k]; let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
      for (let r = 0; r < 16; r++) {
        const L = RI[r]; let t0 = 0, t1 = 0, t2 = 0, t3 = 0;
        for (let q = 0; q < 11; q++) { const p = L[q], x = i + p[0], y = j + p[1]; if (x < 0 || y < 0 || x >= KW || y >= KH) break; const h = hoehe[y * KW + x]; if (h < 1) continue; const d = 1 / p[2]; let v = (h - .4) * d; if (v > t0) t0 = v; v = (h - 8) * d; if (v > t1) t1 = v; v = (h - 25) * d; if (v > t2) t2 = v; v = (h - 60) * d; if (v > t3) t3 = v; }
        /* cos^2-Gewicht: waagerechte Flaeche unter dem Horizontwinkel */
        s0 += 1 / (1 + t0 * t0); s1 += 1 / (1 + t1 * t1); s2 += 1 / (1 + t2 * t2); s3 += 1 / (1 + t3 * t3);
      }
      const o = k * 4; offen[k] = (selbst > .4 ? 1 : 0) | (selbst > 8 ? 2 : 0) | (selbst > 25 ? 4 : 0) | (selbst > 60 ? 8 : 0);
      daten[o] = s0 * 15.93; daten[o + 1] = s1 * 15.93; daten[o + 2] = s2 * 15.93; daten[o + 3] = s3 * 15.93;
    }
  }
  /* In den Haeusern stehen die Werte der Wand davor, sonst zoege das
     Haus einen dunklen Rand nach draussen. */
  function abschluss() {
    for (let c = 0; c < 4; c++) { const bit = 1 << c, A = new Float32Array(KW * KH), M = new Uint8Array(KW * KH);
      for (let k = 0; k < A.length; k++) { M[k] = offen[k] & bit ? 0 : 1; A[k] = daten[k * 4 + c]; }
      for (let g = 0; g < 4; g++) { const N = M.slice(); for (let j = 1; j < KH - 1; j++) for (let i = 1; i < KW - 1; i++) { const k = j * KW + i; if (M[k]) continue; let s = 0, n = 0; for (const q of [k - 1, k + 1, k - KW, k + KW, k - KW - 1, k - KW + 1, k + KW - 1, k + KW + 1]) if (M[q]) { s += A[q]; n++; } if (n) { A[k] = s / n; N[k] = 1; } } M.set(N); }
      /* weich */
      for (let j = 1; j < KH - 1; j++) for (let i = 1; i < KW - 1; i++) { const k = j * KW + i; daten[k * 4 + c] = M[k] ? Math.min(255, (A[k] * 4 + (A[k - 1] + A[k + 1] + A[k - KW] + A[k + KW]) * 2 + A[k - KW - 1] + A[k - KW + 1] + A[k + KW - 1] + A[k + KW + 1]) / 16) : 150; } }
    himmel.needsUpdate = true; fertig = true; hoehe = null;
  }
  function himmelWeiter(ms) { if (!hoehe || fertig) return; const t = performance.now(); while (zeile < KH && performance.now() - t < ms) rechneZeile(zeile++); if (zeile >= KH) abschluss(); }

  /* ---- Schattenkarten: eigenes kleines Zeichenprogramm ----
     Tiefe allein, 16 Bit, Vergleich in der Grafikkarte (weiche Kante frei Haus). */
  let gl = null, R = null, prog = null, vao = null, uM = null, uArt = null, zahlK = 0, zahlL = 0, vaoL = null, eckL = 0, ziele = null, geht = false, stand = null;
  const dir = new T.Vector3(0, 0, 0), vRe = new T.Vector3(), vHo = new T.Vector3(), nk = new T.Vector3(), M = new T.Matrix4();
  function shader(art, q) { const s = gl.createShader(art); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function schattenAnlegen(kasten, kronen) {
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, `#version 300 es
      layout(location=0) in vec3 p; layout(location=1) in vec3 a; layout(location=2) in vec3 b; uniform mat4 m; void main(){ gl_Position = m * vec4( mix( a, b, p ), 1. ); }`));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision mediump float; void main(){}`)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); uM = gl.getUniformLocation(prog, 'm');
    const wuerfel = new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0, 0,0,1,1,0,1,1,1,1,0,1,1]), ind = new Uint16Array([0,2,1,0,3,2, 4,5,6,4,6,7, 0,1,5,0,5,4, 3,6,2,3,7,6, 0,4,7,0,7,3, 1,2,6,1,6,5]);
    const puffer = (ziel, d) => { const q = gl.createBuffer(); gl.bindBuffer(ziel, q); gl.bufferData(ziel, d, gl.STATIC_DRAW); return q; };
    const inst = (L) => { const d = new Float32Array(L.length * 6); L.forEach((c, i) => d.set(c, i * 6)); return d; };
    const feld = (eck, idx, L) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); puffer(gl.ARRAY_BUFFER, eck); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); if (idx) puffer(gl.ELEMENT_ARRAY_BUFFER, idx); puffer(gl.ARRAY_BUFFER, inst(L)); for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, (k - 1) * 12); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null); return v; };
    const K = []; for (const c of kasten) { if (c.innen || c.parkAuto || c.metro || c.strassenDetail || c.h < .9 || c.typ === 'gelaender') continue; const y0 = c.y0 === undefined ? -1 : c.y0, d = c.h - y0; if (d < .12) continue; const s = Math.max(c.x1 - c.x0, c.z1 - c.z0); if (s < .5 && d < 1.2) continue; K.push([c.x0, y0, c.z0, c.x1, c.h, c.z1]); }
    zahlK = K.length; vao = feld(wuerfel, ind, K);
    /* Baumkronen: lauter kleine Blattflaechen, das gibt gesprenkelten Schatten */
    if (kronen && kronen.length) { const P = []; let s = 7; const zf = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 74; i++) { const a = zf() * 6.283, h = zf() * 2 - 1, r = Math.sqrt(1 - h * h) * (.5 + .5 * zf()), x = .5 + Math.cos(a) * r * .5, y = .5 + h * .46, w = .5 + Math.sin(a) * r * .5, g = .055 + zf() * .06, q = zf() * 3.14, c = Math.cos(q) * g, d = Math.sin(q) * g, e = (zf() - .5) * .12; const E = [[x - c, y - e, w - d], [x + d, y + e, w - c], [x + c, y + e, w + d], [x - d, y - e, w + c]]; P.push(...E[0], ...E[1], ...E[2], ...E[0], ...E[2], ...E[3]); } eckL = P.length / 3; zahlL = kronen.length; vaoL = feld(new Float32Array(P), null, kronen); }
    ziele = [karteA, karteB].map((t) => { const x = gl.createTexture(), n = Math.min(W.karte, gl.getParameter(gl.MAX_TEXTURE_SIZE)); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, n, n);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, x, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Schattenkarte'); const p = R.properties.get(t); p.__webglTexture = x; p.__webglInit = true; return { f, n, t }; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); R.resetState();
  }
  const GRENZ = { x0: -352, x1: 330, z0: -300, z1: 285, y0: -1, y1: 150 };
  /* Blick aus der Sonne auf die ganze Stadt */
  function blick(d, ziel) {
    vRe.set(-d.z, 0, d.x).normalize(); vHo.crossVectors(d, vRe).normalize(); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, c0 = 1e9, c1 = -1e9;
    for (let i = 0; i < 8; i++) { nk.set(i & 1 ? GRENZ.x1 : GRENZ.x0, i & 2 ? GRENZ.y1 : GRENZ.y0, i & 4 ? GRENZ.z1 : GRENZ.z0); const a = nk.dot(vRe), b = nk.dot(vHo), c = -nk.dot(d); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    const sa = 1 / (a1 - a0), sb = 1 / (b1 - b0), sc = 1 / (c1 - c0);
    ziel.set(vRe.x * sa, vRe.y * sa, vRe.z * sa, -a0 * sa, vHo.x * sb, vHo.y * sb, vHo.z * sb, -b0 * sb, -d.x * sc, -d.y * sc, -d.z * sc, -c0 * sc, 0, 0, 0, 1); return ziel;
  }
  const NDC = new T.Matrix4().set(2, 0, 0, -1, 0, 2, 0, -1, 0, 0, 2, -1, 0, 0, 0, 1);
  function zeichneKarte(q, d, ziel) {
    blick(d, ziel); M.multiplyMatrices(NDC, ziel); const alt = R.getRenderTarget();
    gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, q.n, q.n); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog); gl.uniformMatrix4fv(uM, false, M.elements);
    /* Rueckseiten: beleuchtete Waende koennen sich so nicht selbst beschatten */
    gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW); gl.cullFace(gl.FRONT); gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, zahlK);
    if (vaoL) { gl.disable(gl.CULL_FACE); gl.bindVertexArray(vaoL); gl.drawArraysInstanced(gl.TRIANGLES, 0, eckL, zahlL); }
    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); R.resetState(); R.setRenderTarget(alt); G.zaehler++;
  }

  const winkel = (a, b) => Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
  const gesehen = new WeakSet(); let vorige = null, merk = null; const nun = new T.Vector3(), dA = new T.Vector3(), dB = new T.Vector3();
  const G = {
    W, U, rechnung, zaehler: 0,
    an: () => geht, fertig: () => fertig,
    /* kasten: Kollisionskaesten, kronen: [x0,y0,z0,x1,y1,z1] je Baumkrone */
    anlegen(o) {
      merk = o; R = o.renderer; gl = R.getContext(); hoehenbild(o.kasten); if (o.sofort) himmelWeiter(1e9);
      if (!R.capabilities.isWebGL2) return; try { schattenAnlegen(o.kasten, o.kronen); geht = true; } catch (e) { geht = false; window.__glanzFehler = String(e && e.stack || e); }
    },
    /* Leuchten eines Innenraums: [[x, y, z, Staerke], ...], hoechstens zehn */
    innenLampen(L) { for (let i = 0; i < 10; i++) { const q = L[i]; if (q) lampenI[i].set(q[0], q[1], q[2], q[3]); else lampenI[i].set(0, -99, 0, 0); } },
    kamera(c) { kam.setFromMatrixPosition(c.matrixWorld); },
    /* Nach einem Aussetzer der Grafikkarte neu aufbauen */
    neu(o) { o = o || merk; if (!o || !R || !R.capabilities.isWebGL2) return; geht = false; vorige = null; try { schattenAnlegen(o.kasten, o.kronen); geht = true; } catch (e) { window.__glanzFehler = String(e); } },
    /* sonne: Richtung zur Sonne; tag 0..1; nass 0..1; drin: im Haus oder unter Tage */
    takt(o) {
      himmelWeiter(4); uhr.x = o.zeit % 1000; staerke.x += ((o.drin ? 0 : W.ao * (.62 + .38 * o.tag)) - staerke.x) * .2; staerke.z = o.nass; himmelF.copy(o.dunst); zenitF.copy(o.himmel);
      if (!geht) { staerke.y = 0; return; } nun.copy(o.sonne).normalize();
      if (!vorige) { vorige = true; dA.copy(nun); dB.copy(nun); zeichneKarte(ziele[0], dA, mA); zeichneKarte(ziele[1], dB, mB); stand = 0; }
      /* Die Sonne laeuft von A nach B; ist sie da, wird B zu A und das naechste B gezeichnet. */
      const w = winkel(dA, dB), v = winkel(dA, nun), vor = winkel(dB, nun);
      if (w < 1e-4 ? v > 2e-4 : v >= w || vor > w * 1.05) {
        if (w < 1e-4 || vor > W.schritt * .8) { dA.copy(nun); zeichneKarte(ziele[0], dA, mA); }
        else {   // B wird zu A: nur die Bilder hinter den Namen tauschen
          const t = ziele[0].f, x = R.properties.get(karteA), y = R.properties.get(karteB), q = x.__webglTexture; ziele[0].f = ziele[1].f; ziele[1].f = t; x.__webglTexture = y.__webglTexture; y.__webglTexture = q; mA.copy(mB); dA.copy(dB); R.resetState();
        }
        o.bald(dB); dB.normalize(); zeichneKarte(ziele[1], dB, mB);
      }
      const w2 = winkel(dA, dB); staerke.w = w2 < 1e-4 ? 0 : Math.min(1, winkel(dA, nun) / w2);
      rechnung.x = o.drin ? 0 : Math.max(0, Math.min(1, (o.tag - .12) / .5)); rechnung.w = o.drin ? 1 : .07 + .93 * Math.max(0, Math.min(1, (o.tag - .06) / .3));      // der Mond blendet nicht in den Scheiben
      staerke.y = o.drin ? 0 : W.schattenNacht + (W.schatten - W.schattenNacht) * o.tag;
    },
    neuZeichnen() { vorige = null; },
    /* Der Held bekommt dasselbe Formlicht wie die Passanten (die haben es ueber klar.js). */
    figur(wurzel) { wurzel.traverse((m) => { if (!m.isMesh || !m.material) return; for (const q of Array.isArray(m.material) ? m.material : [m.material]) if (!gesehen.has(q)) { gesehen.add(q); if (!q.isMeshStandardMaterial && !q.isMeshPhongMaterial) continue; if (!q.defines) q.defines = {}; q.defines.GLANZ_FIGUR = ''; if (m.isSkinnedMesh && m.geometry.attributes.figLicht) q.defines.GLANZ_AO = ''; const g = q.userData && q.userData.glanzMetall; if (g) q.defines.GLANZ_METALL = g.toFixed(3); if (q.userData && q.userData.glanzKarte) q.defines.GLANZ_KARTE = ''; q.needsUpdate = true; } }); },
    /* Passanten und Gegner: Stoff 1, Haut 2, Haare 3. Nur Haeute mit Knochen und Textur. */
    fein(wurzel) { let gross = 0; const l = []; wurzel.traverse((m) => { if (!m.isSkinnedMesh || !m.material || Array.isArray(m.material) || !m.material.isMeshStandardMaterial || !m.material.map) return; l.push(m); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; gross = Math.max(gross, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); }); if (!gross) return;
      const mass = (gross > 3 ? .47 : gross > 2.2 ? .72 : 1).toFixed(2); for (const m of l) { const q = m.material; if (!q.defines || q.defines.GLANZ_FEIN !== undefined) continue; const n = m.name + ' ' + (q.name || ''); if (/lash|eye|zipper/i.test(m.name)) continue; q.defines.GLANZ_FEIN = /hair/i.test(m.name) ? (q.alphaTest > 0 ? 7 : 3) : /^Ch12/.test(m.name) ? (/hair/i.test(q.name) ? 3 : 4) : /body|skin/i.test(m.name) ? 2 : /^(Top|Innen|Bottom|Shoes)mat$/.test(q.name) ? 6 : 1; q.defines.GLANZ_MASS = mass; if (m.geometry.attributes.figLicht) q.defines.GLANZ_AO = ''; q.needsUpdate = true; } },
    /* Vorberechnete Verdeckung je Ecke (assets/figurenlicht.bin). Fehlt die Datei, bleibt alles wie vorher. */
    licht: licht.warten, lichtAn(name, wurzel) { const L = licht.karte && licht.karte[name]; if (!L) return 0; let n = 0; wurzel.traverse((m) => { if (!m.isMesh || m.geometry.attributes.figLicht) return; const p = m.geometry.attributes.position, e = L.find((q) => q[0] === p.count && Math.abs(q[2] - p.getX(0)) < .01); if (!e) return; m.geometry.setAttribute('figLicht', new T.BufferAttribute(new Uint8Array(licht.daten.buffer, licht.daten.byteOffset + e[1], e[0]).slice(), 1, true)); n++; }); return n; },
    ao(wurzel) { wurzel.traverse((m) => { if (!m.isSkinnedMesh || !m.material || Array.isArray(m.material) || !m.geometry.attributes.figLicht) return; const d = m.material.defines || (m.material.defines = {}); if (d.GLANZ_AO === undefined) { d.GLANZ_AO = ''; m.material.needsUpdate = true; } }); },
    kurve(k) { if (R) R.toneMappingExposure = k; },
    bild: () => ({ daten, KW, KH })
  };
  window.CITY_GLANZ = G;
})();
