import { it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Box3, Vector3 } from "three";
import { catalog } from "../features/editor/catalog";
it("catalogDimensionsMatchBoundsAndInstancesDoNotShareTransforms", async () => {
  for (const item of catalog) {
    const data = await readFile(`public${item.modelUrl}`);
    const gltf = await new GLTFLoader().parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      "",
    );
    const size = new Box3().setFromObject(gltf.scene).getSize(new Vector3());
    item.dimensions.forEach((n, i) =>
      expect(size.toArray()[i]).toBeCloseTo(n, 1),
    );
    const clone = gltf.scene.clone(true);
    clone.position.x = 100;
    expect(gltf.scene.position.x).toBe(0);
  }
});
