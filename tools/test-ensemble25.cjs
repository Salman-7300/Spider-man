const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const files = fs
  .readdirSync(path.join(__dirname, "../assets"))
  .filter((n) => /^(held-|boss-|gegner-|civilian[2-8]?\.)[^@]*glb$/.test(n));
test("Ensemble 2.5 – 25 bespielbare Figuren und Varianten", () =>
  assert.equal(files.length, 25));
for (const file of files)
  test("Ensemble 2.5 • " + file, () => {
    const b = fs.readFileSync(path.join(__dirname, "../assets", file)),
      len = b.readUInt32LE(12);
    const d = JSON.parse(b.subarray(20, 20 + len));
    assert.equal(b.readUInt32LE(8), b.length);
    const arr = (i) => {
      const a = d.accessors[i],
        v = d.bufferViews[a.bufferView],
        type = {
          5121: Uint8Array,
          5123: Uint16Array,
          5125: Uint32Array,
          5126: Float32Array,
        }[a.componentType];
      return new type(
        b.buffer,
        b.byteOffset + 28 + len + (v.byteOffset || 0) + (a.byteOffset || 0),
        a.count * { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type],
      );
    };
    const civ = file.startsWith("civilian");
    assert.equal(d.skins[0].joints.length, civ ? 65 : 66);
    const body = new Set();
    for (const mesh of d.meshes)
      for (const p of mesh.primitives) {
        const a = p.attributes,
          ix = arr(p.indices),
          pos = arr(a.POSITION),
          j = arr(a.JOINTS_0),
          w = arr(a.WEIGHTS_0);
        assert.ok(ix.length % 3 === 0 && ix.every((x) => x * 3 < pos.length));
        assert.ok(
          pos.every(Number.isFinite) && arr(a.NORMAL).every(Number.isFinite),
        );
        assert.ok(j.every((x) => x < d.skins[0].joints.length));
        assert.equal(w.length * 3, pos.length * 4);
        for (let i = 0; i < w.length; i += 4)
          assert.equal(w[i] + w[i + 1] + w[i + 2] + w[i + 3], 255);
        if (!civ)
          for (let i = 0; i < ix.length; i += 3) {
            const tri = [ix[i], ix[i + 1], ix[i + 2]].map((n) =>
              pos.subarray(3 * n, 3 * n + 3).join(","),
            );
            for (let k = 0; k < 3; k++) {
              const key = [tri[k], tri[(k + 1) % 3]].sort().join("/");
              if (body.has(key)) body.delete(key);
              else body.add(key);
            }
          }
      }
    assert.equal(body.size, 0, "Offene Kanten am Körper");
  });
