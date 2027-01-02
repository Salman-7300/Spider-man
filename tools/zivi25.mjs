// Eingabe: assets der 2.2. Eigene Schnitte, Gesichtsformen und neue Triangulierung.
// Unterteilung vor dem Formen, danach Reduktion mit geschützten UV-Nähten.
import { NodeIO } from "@gltf-transform/core";
import { MeshoptSimplifier as M } from "meshoptimizer";
import fs from "node:fs";
await M.ready;
const io = new NodeIO();
const clamp = (x) => Math.max(0, Math.min(1, x)),
  g = (x) => Math.exp(-x * x);
const profiles = [
  // Brust, Taille, Wange, Kiefer, Haarschopf, Seitenschwung, Saumlänge, Hosenweite
  [1.12, 1.08, 1.04, 1.1, 1.23, 0.014, 0.036, 0.16],
  [0.96, 0.91, 0.96, 0.93, 1.02, -0.008, 0.07, 0.07],
  [1.04, 1.18, 0.97, 1.14, 1.08, -0.013, 0.018, 0.13],
  [1.05, 0.94, 1.1, 0.94, 1.18, 0.024, 0.024, 0.2],
  [1.14, 1.04, 1.03, 1.09, 1.15, 0.019, 0.052, 0.09],
  [1.09, 1.11, 1.07, 1.01, 1.12, -0.017, 0.09, 0.04],
  [1.16, 0.94, 0.96, 1.12, 1.18, 0.011, 0.035, 0.15],
  [0.97, 0.93, 1.04, 0.95, 1.24, -0.021, 0.035, 0.12],
];
for (let k = 0; k < 8; k++) {
  const file = "civilian" + (k ? k + 1 : "") + ".glb",
    doc = await io.read(process.argv[2] + "/" + file);
  const root = doc.getRoot(),
    meshes = root.listMeshes();
  if (root.getAsset().generator.includes("Ensemble"))
    throw Error("2.2 als Ausgangspunkt verwenden");
  const [wide, waist, face, jaw, volume, sweep, hem, leg] = profiles[k];
  const ep = meshes
    .find((m) => m.getName() === "Eyes")
    .listPrimitives()[0]
    .getAttribute("POSITION");
  const eye = (ep.getMin([])[1] + ep.getMax([])[1]) / 2;
  let total = 0;
  for (const mesh of meshes) {
    const name = mesh.getName(),
      p = mesh.listPrimitives()[0],
      atts = p.listSemantics(),
      a = Object.fromEntries(atts.map((s) => [s, p.getAttribute(s)]));
    const data = Array.from({ length: a.POSITION.getCount() }, (_, i) =>
      Object.fromEntries(atts.map((s) => [s, a[s].getElement(i, [])])),
    );
    const y0 = a.POSITION.getMin([])[1],
      y1 = a.POSITION.getMax([])[1];
    const ix = p.getIndices().getArray(),
      edges = new Map(),
      tris = [];
    function edge(i, j) {
      const key = Math.min(i, j) * 65536 + Math.max(i, j);
      if (edges.has(key)) return edges.get(key);
      const l = data[i],
        r = data[j],
        v = {};
      for (const s of ["POSITION", "TEXCOORD_0", "NORMAL"])
        v[s] = l[s].map((x, i) => (x + r[s][i]) * 0.5);
      const weights = new Map();
      for (const t of [l, r])
        t.JOINTS_0.forEach((b, j) =>
          weights.set(b, (weights.get(b) || 0) + t.WEIGHTS_0[j]),
        );
      const top = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
      while (top.length < 4) top.push([0, 0]);
      v.JOINTS_0 = top.map((t) => t[0]);
      v.WEIGHTS_0 = top.map((t) => t[1] / top.reduce((s, t) => s + t[1], 0));
      const idx = data.push(v) - 1;
      edges.set(key, idx);
      return idx;
    }
    for (let i = 0; i < ix.length; i += 3) {
      let [l, r, t] = ix.subarray(i, i + 3),
        u = edge(l, r),
        v = edge(r, t),
        w = edge(t, l);
      tris.push(l, u, w, u, r, v, v, t, w, u, v, w);
    }
    function shape([x, y, z]) {
      const h = y - eye,
        abs = Math.abs(x),
        hand = clamp((abs - 0.26) / 0.22),
        chin = g((h + 0.077) / 0.035);
      const head = clamp((h + 0.16) / 0.06),
        chest = g((h + 0.337) / 0.14),
        belt = g((h + 0.6) / 0.153);
      const breadth = (wide - 1) * chest + (waist - 1) * belt;
      let X =
          x + x * ((face - 1) * head + (jaw - 1) * chin + breadth * (1 - hand)),
        Y = y,
        Z = z + (z - 0.015) * breadth * (1 - hand);
      if (name === "Body") {
        Z +=
          head *
          (0.004 * ((k % 3) - 1) * g(x / 0.021) * g((h + 0.027) / 0.028) +
            0.006 * chin * g(x / 0.043) +
            0.004 * g((abs - 0.05) / 0.024) * g((h + 0.029) / 0.023));
      }
      if (name === "Hair") {
        let t = clamp((h + 0.04) / 0.142);
        X +=
          sweep * t * t +
          0.115 * x * (1 + Math.sin(k + 55 * y + 39 * z)) * (k === 1 ? 0.2 : 1);
        Y +=
          Math.max(0, h) * (volume - 1) * (0.78 + 0.36 * Math.sin(30 * x + k)) +
          0.004 * Math.cos(88 * x + 37 * z) * t;
        Z -= 0.029 * t * g((z + 0.056) / 0.08);
        if (k === 3 || k === 5)
          Y -= 0.075 * clamp((0.02 - z) * 14) * clamp(-h * 12);
      }
      if (name === "Tops") {
        let edge = clamp(1 - (y - y0) / 0.18) * (1 - hand),
          fold = 0.005 * Math.cos(88 * y + 15 * x + k) * g((h + 0.59) / 0.22);
        Y -= hem * edge;
        X += x * edge * 0.1;
        Z +=
          (z - 0.008) * (0.12 * edge + 0.08 * chest) +
          Math.sign(z - 0.008) * fold;
        if (k === 0 || k === 3 || k === 6) {
          const quilt =
            0.007 *
            (1 + Math.sin(79 * y + 5 * Math.abs(x))) *
            clamp((eye - 0.13 - y) * 15) *
            (1 - hand);
          Z += (z - 0.018) * quilt * 7;
          X += x * quilt * 4;
        }
      }
      if (name === "Bottoms" || (name === "Body" && h < -0.8 && abs < 0.32)) {
        let t = clamp((eye - 0.83 - y) * 6),
          w = t * leg * (1 + 0.18 * Math.sin(79 * y + 10 * x));
        X += (x - Math.sign(x) * (0.129 + 0.06 * (1 - y))) * w;
        Z += z * w;
      }
      if (name === "Shoes") {
        Z += 0.018 * clamp(z / 0.16);
        Y += 0.009 * g((y - 0.081) / 0.04);
        X += 0.081 * (x - Math.sign(x) * 0.19);
      }
      return [X, Y, Z];
    }
    for (const v of data) {
      const xyz = v.POSITION,
        n = v.NORMAL;
      v.POSITION = shape(xyz);
      const [u, b, c] = [0, 1, 2].map((j) =>
        shape(xyz.map((v, i) => v + (i === j ? 0.0001 : 0))).map(
          (f, i) => f - v.POSITION[i],
        ),
      );
      const cross = (a, b, i) =>
        a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3];
      let N = n.map(
        (_, i) =>
          cross(b, c, i) * n[0] + cross(c, u, i) * n[1] + cross(u, b, i) * n[2],
      );
      let len = Math.hypot(...N);
      if (len > 1e-14) v.NORMAL = N.map((x) => x / len);
    }
    const pos = new Float32Array(data.flatMap((v) => v.POSITION)),
      uv = new Float32Array(data.flatMap((v) => v.TEXCOORD_0));
    const [simplified] = M.simplifyWithAttributes(
      new Uint32Array(tris),
      pos,
      3,
      uv,
      2,
      [0.09, 0.09],
      null,
      Math.floor((ix.length * 1.01) / 3) * 3,
      1,
      ["Regularize"],
    );
    const [map, count] = M.compactMesh(simplified);
    for (let s of atts) {
      let attr = a[s],
        len = attr.getElementSize();
      attr.setArray(new (attr.getArray().constructor)(count * len));
      for (let i = 0; i < map.length; i++)
        if (map[i] < count) {
          const value = data[i][s];
          attr.setElement(map[i], value);
          if (s === "WEIGHTS_0") {
            let w = attr.getArray().subarray(map[i] * 4, map[i] * 4 + 4);
            w[w.indexOf(Math.max(...w))] += 255 - w.reduce((s, t) => s + t, 0);
          }
        }
    }
    p.getIndices().setArray(new Uint16Array(simplified));
    total += simplified.length / 3;
  }
  root.setExtras({ ...root.getExtras(), ensemble: 25 });
  io.setVertexLayout("separate");
  const raw = Buffer.from(await io.writeBinary(doc));
  const len = raw.readUInt32LE(12);
  const meta = JSON.parse(new TextDecoder().decode(raw.slice(20, 20 + len)));
  meta.asset.extras = root.getAsset().extras;
  meta.asset.generator = "City Swing Ensemble 2.5";
  let json = JSON.stringify(meta);
  json += " ".repeat((4 - (Buffer.byteLength(json) % 4)) % 4);
  const buf = Buffer.concat([
    raw.subarray(0, 20),
    Buffer.from(json),
    raw.subarray(20 + len),
  ]);
  buf.writeUInt32LE(buf.length, 8);
  buf.writeUInt32LE(Buffer.byteLength(json), 12);
  console.log(file, total, buf.length);
  fs.writeFileSync("assets/" + file, buf);
}
