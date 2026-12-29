import { NodeIO } from "@gltf-transform/core";
import {
  EXTMeshoptCompression,
  KHRTextureBasisu,
} from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import assert from "node:assert/strict";
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRTextureBasisu])
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
for (const id of [
  "kobalt",
  "orkan",
  "sehne",
  "basalt",
  "basaltberg",
  "bollwerk",
]) {
  const [x, y] = await Promise.all(
    ["assets/", "assets/pack/"].map(async (dir) =>
      (await io.read(dir + "held-" + id + ".glb"))
        .getRoot()
        .listMeshes()[0]
        .listPrimitives(),
    ),
  );
  for (const [i, p] of x.entries()) {
    for (const sem of p.listSemantics())
      assert.deepEqual(
        p.getAttribute(sem).getArray(),
        y[i].getAttribute(sem).getArray(),
      );
    assert.equal(
      y[i].getMaterial().getNormalTexture().getMimeType(),
      "image/ktx2",
    );
    const tri = (pr) => {
      let a = pr.getIndices().getArray(),
        r = [];
      for (let i = 0; i < a.length; i += 3) {
        let t = Array.from(a.subarray(i, i + 3));
        while (t[0] !== Math.min(...t)) t.push(t.shift());
        r.push(t.join("/"));
      }
      return r.sort();
    };
    assert.deepEqual(tri(p), tri(y[i]));
  }
  console.log(id, "ok");
}
