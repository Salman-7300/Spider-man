'use strict';
// Rendererlose Pruefung der ECHTEN game.js-Funktionen mit dem Heldenrig.
// Kein Ersatz fuer Sichtpruefung, Eingabetest oder Kampagnenregression.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('../lib/three.min.js');
const { readGLB } = require('./create-glide-animation.cjs');
const root = path.resolve(__dirname, '..');
vm.runInNewContext(fs.readFileSync(path.join(root, 'lib/SkeletonUtils.js'), 'utf8'), { THREE, console });
const normalize = n => n.replace(/^mixamorig\d*:?/i, 'mixamorig').replace(/_\d+(?=\.|$)/, '');

function array(source, index) {
  const a = source.json.accessors[index], v = source.json.bufferViews[a.bufferView];
  if (a.componentType !== 5126 || a.sparse) throw new Error('Float-Spur erwartet');
  const size = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const offset = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || size * 4;
  const out = [];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) out.push(source.bin.readFloatLE(offset + i * stride + k * 4));
  return out;
}

function loadClip(name, slot = 'hero') {
  const source = readGLB(path.join(root, 'assets/' + slot + '@' + name + '.glb'));
  const animation = source.json.animations[0], tracks = [];
  for (const channel of animation.channels) {
    const target = channel.target;
    const n = normalize(source.json.nodes[target.node].name);
    // Dieselben Filter wie loadCompanionClips im Spiel.
    if (target.path === 'translation' || /hand(thumb|index|middle|ring|pinky)\d/i.test(n)) continue;
    const s = animation.samplers[channel.sampler];
    const suffix = { rotation: 'quaternion', scale: 'scale' }[target.path];
    const Track = target.path === 'rotation' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
    tracks.push(new Track(n + '.' + suffix, array(source, s.input), array(source, s.output)));
  }
  return new THREE.AnimationClip(name, -1, tracks);
}

function model(clips, slot = 'hero') {
  const { json } = readGLB(path.join(root, 'assets/' + slot + '.glb'));
  const joints = new Set(json.skins.flatMap(s => s.joints));
  const nodes = json.nodes.map((n, i) => {
    const o = joints.has(i) ? new THREE.Bone() : new THREE.Group();
    o.name = joints.has(i) ? normalize(n.name || '') : (n.name || '');
    if (n.matrix) new THREE.Matrix4().fromArray(n.matrix).decompose(o.position, o.quaternion, o.scale);
    else {
      if (n.translation) o.position.fromArray(n.translation);
      if (n.rotation) o.quaternion.fromArray(n.rotation);
      if (n.scale) o.scale.fromArray(n.scale);
    }
    return o;
  });
  json.nodes.forEach((n, i) => (n.children || []).forEach(k => nodes[i].add(nodes[k])));
  // Include each real mesh's accessor bounds, so messeModell uses exactly
  // the same mesh/fallback choice, size and centre as the live loader.
  json.nodes.forEach((n, i) => {
    if (n.mesh === undefined) return;
    const bounds = new THREE.Box3();
    for (const primitive of json.meshes[n.mesh].primitives) {
      const a = json.accessors[primitive.attributes.POSITION];
      bounds.expandByPoint(new THREE.Vector3(...a.min)); bounds.expandByPoint(new THREE.Vector3(...a.max));
    }
    const geo = new THREE.BoxGeometry(...bounds.getSize(new THREE.Vector3()).toArray());
    geo.translate(...bounds.getCenter(new THREE.Vector3()).toArray());
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
    mesh.userData.previewSkip = true; nodes[i].add(mesh);
  });
  const scene = new THREE.Group();
  json.scenes[json.scene || 0].nodes.forEach(i => scene.add(nodes[i]));
  scene.updateMatrixWorld(true);
  const source = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
  const measure = vm.runInNewContext('(' + source.slice(source.indexOf('function messeModell('), source.indexOf('/* Ladefortschritt')) + ')', { THREE });
  const mass = measure(scene), scale = 1.76 / (mass.maxY - mass.minY);
  return { scene, clips, scale, yOffset: -mass.minY, xOffset: -mass.mitteX, zOffset: -mass.mitteZ, yaw: 0 };
}

function runtime(source = fs.readFileSync(path.join(root, 'game.js'), 'utf8')) {
  /* Die Tests schneiden echte Funktionen per Textmarke aus game.js heraus -
     es gibt keine Exporte. Wird eine Marke umbenannt, stirbt sonst der ganze
     Lauf mit einer Meldung, die nicht sagt, WELCHE der beiden Marken fehlt.
     Genau das kostete in Phase 13 einmal eine halbe Stunde Suchen. */
  function between(start, end) {
    const a = source.indexOf(start);
    if (a < 0) throw new Error(
      'Textmarke nicht in game.js gefunden (Anfang): ' + JSON.stringify(start) +
      ' - vermutlich wurde sie umbenannt. Marke in dieser Testdatei nachziehen.');
    const b = source.indexOf(end, a + start.length);
    if (b < 0) throw new Error(
      'Textmarke nicht in game.js gefunden (Ende): ' + JSON.stringify(end) +
      ' - der Anfang ' + JSON.stringify(start) + ' steht bei Zeile ' +
      (source.slice(0, a).split('\n').length) + '.');
    return source.slice(a, b);
  }
  const lies = (re, ersatz) => { const t = source.match(re); return t ? t[1] : ersatz; };
  const player = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), onGround: false, state: 'air' };
  const env = {
    THREE, console, Math, Set, Map, player,
    /* Bezugspunkt fuer Entfernungen: der Held, beim Drohnenflug die Drohne */
    BLICK: player.pos,
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)), lerp: (a, b, t) => a + (b - a) * t,
    V3: (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
    CFG: { sprintSpeed: 11 }, dist2: 0, LOD_WEITE: 130, ZIELE_ALT: false,
    /* Aus dem Spiel GELESEN, nicht abgeschrieben: welche Datei an der
       Wand laeuft und an welcher Stelle sie im Stillstand steht, sind
       Einstellungen, die sich aendern. Abgeschrieben stand hier noch
       'kriechen', als das Spiel laengst die Kletterdatei aus hero-4
       benutzte - der Test prueft dann eine Fassung, die es nicht mehr
       gibt. */
    WANDLAUF_CLIP: lies(/let WANDLAUF_CLIP = '([^']+)'/, 'run'),
    KLETTER_CLIP: lies(/let KLETTER_CLIP = '([^']+)'/, 'kriechen'),
    WAND_RUHE_T: Number(lies(/let WAND_RUHE_T = ([\d.]+)/, '0')),
    WAND_LUFT: Number(lies(/const WAND_LUFT = ([\d.]+)/, '0.07')),
    WAND_ROLL_TEMPO: Number(lies(/let WAND_ROLL_TEMPO = ([\d.]+)/, '9')),
    WAND_ROLL_MAX: Number(lies(/let WAND_ROLL_MAX = ([\d.]+)/, '3')),
    KLETTER_MAX: Number(lies(/let KLETTER_MAX = ([\d.]+)/, '2.5')),
    WANDLAUF_REICH: Number(lies(/let WANDLAUF_REICH = ([\d.]+)/, '0.6')),
    WANDLAUF_HUB: Number(lies(/let WANDLAUF_HUB = ([\d.]+)/, '0.18')),
    WANDLAUF_KIPP: Number(lies(/let WANDLAUF_KIPP = (-?[\d.]+)/, '-0.7')),
    WANDLAUF_BLICK: JSON.parse(lies(/let WANDLAUF_BLICK = (\[[^\]]*\])/, '[0.26,0.24,0.2,0.16]')),
    WANDLAUF_ARM: JSON.parse(lies(/let WANDLAUF_ARM = (\[[^\]]*\])/, '[0.02,0.16,0.34,0.4,0.16,0.06,0.12,0.12]')),
    SCHWUNG_KOPF: JSON.parse(lies(/let SCHWUNG_KOPF = (\[[^\]]*\])/, '[0.55,0.3,0.22,0]')),
    EINST: { maus: 100, autokam: 'aus' }, mouseDX: 0, mouseDY: 0, touchAktiv: false,
    /* updateCamera fragt seit dem Missions-Innenraum, ob dieser aktiv ist -
       drinnen gilt ein fester, kleinerer Kameraabstand. Fuer die
       Kameratests der Aussenwelt steht er auf aus. Ohne diesen Eintrag
       stirbt jeder Kameratest mit "MISSION_INTERIOR is not defined". */
    MISSION_INTERIOR: { active: false, phase: null, raum: null },
    /* CITY V2: das Raster hat seit Stufe 1 getrennte Achsen, und der
       Kollisions-Hash einen eigenen, festen Ursprung. Der Kamerateil,
       den diese Tests ausschneiden, benutzt HASH_O. */
    KAT: { aktiv: false }, groundY: () => 0, PITCH: 50, colliderGrid: new Map(), ENG_RAND: 5,
    HASH_O: -175, RASTER_X0: -175, RASTER_X1: 175, RASTER_Z0: -175, RASTER_Z1: 175,
    BLOCKS_X: 7, BLOCKS_Z: 7,
    camera: new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 1000),
    sun: { position: new THREE.Vector3(), target: new THREE.Object3D() },
    SONNE_RICHTUNG: new THREE.Vector3(1, 1, 0).normalize(), kamTelemetrie: () => {},
    rand: () => 0, dampAngle: (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t,
    /* Die globale Spieluhr. Fest auf 0, damit zeitabhaengige Bewegungen
       (etwa das seitliche Ausschwingen des Netzfadens) im Test einen
       festen, wiederholbaren Wert bekommen. */
    elapsed: 0, clamp: (n, a, b) => Math.max(a, Math.min(b, n)),
    _v1: new THREE.Vector3(), _v2: new THREE.Vector3(), _v3: new THREE.Vector3(),
  };
  /* Schnellzugriffe aus game.js, hier ohne Zwischenspeicher */
  env.kollZelle = (i, j) => env.colliderGrid.get(i + ',' + j) || [];
  env.collidersEng = (x, z) => [...env.colliderGrid.values()].flat().filter((c, i, a) => a.indexOf(c) === i && c.x0 < x + 13 && c.x1 > x - 13 && c.z0 < z + 13 && c.z1 > z - 13);
  const context = vm.createContext(env);
  vm.runInContext([
    /* CITY V2: die Rasterhelfer werden aus game.js GELESEN, nicht hier
       nachgebaut - sonst prueft der Test eine zweite, eigene Stadt. */
    between('const rasterO =', '/* Die Uferpromenade'),
    between('const GANG_REF =', 'const GLB_ANIM_PARTS ='),
    between('const ANGRIFF_FENSTER =', 'const GLB_CLIP_PATTERNS ='),
    between('const GLB_CLIP_PATTERNS =', '/* ---- Netz-Kostüm:'),
    between('const HAND_FORM =', 'function makeCharacterVisual('),
    between('function makeGlbVisual(', 'function makeProceduralVisual('),
    between('let camYaw =', '/* Bodenhöhe unter einem einzelnen Fuß'),
  ].join('\n'), context);
  return { env, context, makeVisual: (names) => env.makeGlbVisual(model(names.map(name => loadClip(name)))),
           run: code => vm.runInContext(code, context), source };
}
module.exports = { runtime, model, loadClip, array, THREE, root };
