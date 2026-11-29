#!/usr/bin/env node
/* City Swing 2.0: Mixamo-FBX mit FESTER Zuordnung in Spiel-Bewegungsdateien umwandeln.
   (convert-mixamo.mjs raet die Bewegungsart aus dem Namen und lag dabei mehrfach daneben.)
   Aufruf: node tools/mixamo-einzeln.mjs <fbx-ordner> <ausgabe-ordner> "Datei.fbx=name" ...
   Ausgabe: hero@<name>.glb (nur Skelett + Bewegung, Verschiebung der Huefte bleibt erhalten) */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const require = createRequire(import.meta.url);
const { NodeIO } = require('@gltf-transform/core');
const { prune, dedup } = require('@gltf-transform/functions');
const EXE = path.join(path.dirname(require.resolve('fbx2gltf/package.json')), 'bin', os.platform() === 'win32' ? 'Windows_NT' : os.platform() === 'darwin' ? 'Darwin' : 'Linux', os.platform() === 'win32' ? 'FBX2glTF.exe' : 'FBX2glTF');
const [ein, aus, ...paare] = process.argv.slice(2);
fs.mkdirSync(aus, { recursive: true });
const io = new NodeIO();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mx-'));
for (const p of paare) {
  const [datei, name] = p.split('=');
  const ziel = path.join(tmp, name);
  execFileSync(EXE, ['--binary', '--input', path.join(ein, datei), '--output', ziel], { stdio: 'ignore' });
  const doc = await io.read(ziel + '.glb');
  const root = doc.getRoot();
  for (const m of root.listMeshes()) m.dispose();
  for (const s of root.listSkins()) s.dispose();
  for (const t of root.listTextures()) t.dispose();
  for (const m of root.listMaterials()) m.dispose();
  const anis = root.listAnimations();
  for (let i = 1; i < anis.length; i++) anis[i].dispose();
  if (anis[0]) anis[0].setName(name);
  await doc.transform(prune(), dedup());
  const out = path.join(aus, 'hero@' + name + '.glb');
  await io.write(out, doc);
  console.log('✓', datei.padEnd(30), '->', path.basename(out), Math.round(fs.statSync(out).size / 1024) + ' KB');
}
fs.rmSync(tmp, { recursive: true, force: true });
