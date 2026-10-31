import {
  Group,
  Mesh,
  MeshStandardMaterial,
  Box3,
  Vector3,
  CylinderGeometry,
  SphereGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mkdir, writeFile } from "node:fs/promises";
import { catalog } from "../src/features/editor/catalog";
// GLTFExporter uses the browser FileReader API to pack buffers. No network assets.
class NodeFileReader {
  result: ArrayBuffer | string | null = null;
  onloadend: (() => void) | null = null;
  async readAsArrayBuffer(blob: Blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
  async readAsDataURL(blob: Blob) {
    this.result = `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString("base64")}`;
    this.onloadend?.();
  }
}
Object.assign(globalThis, { FileReader: NodeFileReader });
const mat = (color: string, roughness = 0.7, metalness = 0) =>
  new MeshStandardMaterial({ color, roughness, metalness });
const wood = mat("#a47c51"),
  dark = mat("#343a32"),
  cream = mat("#e7deca"),
  sage = mat("#98a486"),
  cloth = mat("#e5ddcf");
function box(
  g: Group,
  size: [number, number, number],
  pos: [number, number, number],
  material: MeshStandardMaterial,
  radius = 0.04,
) {
  const m = new Mesh(
    new RoundedBoxGeometry(
      ...size,
      3,
      Math.min(radius, ...size.map((n) => n / 3)),
    ),
    material,
  );
  m.position.set(...pos);
  g.add(m);
  return m;
}
function cyl(
  g: Group,
  rt: number,
  rb: number,
  height: number,
  pos: [number, number, number],
  material: MeshStandardMaterial,
) {
  const m = new Mesh(new CylinderGeometry(rt, rb, height, 24), material);
  m.position.set(...pos);
  g.add(m);
  return m;
}
function legs(g: Group, w: number, d: number, height: number) {
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      cyl(g, 0.025, 0.02, height, [(x * w) / 2, height / 2, (z * d) / 2], wood);
}
function build(id: string) {
  const g = new Group();
  if (id === "sofa" || id === "armchair") {
    const w = id === "sofa" ? 2.2 : 0.85;
    legs(g, w - 0.25, 0.65, 0.16);
    box(g, [w, 0.25, 0.85], [0, 0.25, 0], sage);
    box(g, [w - 0.2, 0.43, 0.19], [0, 0.61, -0.32], sage);
    box(g, [0.15, 0.4, 0.85], [-w / 2 + 0.075, 0.48, 0], sage);
    box(g, [0.15, 0.4, 0.85], [w / 2 - 0.075, 0.48, 0], sage);
    const count = id === "sofa" ? 3 : 1;
    for (let i = 0; i < count; i++)
      box(
        g,
        [(w - 0.34) / count - 0.015, 0.16, 0.63],
        [-(w - 0.34) / 2 + ((i + 0.5) * (w - 0.34)) / count, 0.46, 0.08],
        mat("#b0b99d"),
      );
    box(g, [0.32, 0.3, 0.13], [-w * 0.28, 0.64, -0.17], cream, 0.06);
  }
  if (id === "table") {
    legs(g, 0.8, 0.37, 0.35);
    box(g, [1.05, 0.07, 0.6], [0, 0.365, 0], wood, 0.07);
  }
  if (id === "chair") {
    legs(g, 0.38, 0.4, 0.45);
    box(g, [0.48, 0.08, 0.48], [0, 0.47, 0], cream);
    box(g, [0.46, 0.35, 0.06], [0, 0.68, -0.23], wood, 0.02);
  }
  if (id === "bed") {
    legs(g, 1.3, 1.8, 0.17);
    box(g, [1.6, 0.24, 2.1], [0, 0.24, 0], wood);
    box(g, [1.6, 0.75, 0.1], [0, 0.57, -1], mat("#baaa8a"));
    box(g, [1.5, 0.22, 1.95], [0, 0.46, 0.025], cloth, 0.08);
    box(g, [1.52, 0.09, 1.2], [0, 0.6, 0.38], mat("#c1bba4"), 0.04);
    for (const x of [-0.38, 0.38])
      box(g, [0.63, 0.13, 0.4], [x, 0.64, -0.65], cream, 0.08);
  }
  if (id === "counter") {
    box(g, [2.4, 0.82, 0.6], [0, 0.43, 0], sage, 0.01);
    box(g, [2.44, 0.05, 0.65], [0, 0.875, 0], cream, 0.01);
    for (let i = 0; i < 4; i++) {
      box(
        g,
        [0.56, 0.73, 0.02],
        [-0.9 + i * 0.6, 0.46, 0.31],
        mat("#a6ad99"),
        0.008,
      );
      box(g, [0.22, 0.018, 0.025], [-0.9 + i * 0.6, 0.73, 0.33], dark, 0.003);
    }
  }
  if (id === "lamp") {
    cyl(g, 0.2, 0.22, 0.045, [0, 0.025, 0], dark);
    cyl(g, 0.016, 0.016, 1.3, [0, 0.69, 0], wood);
    cyl(g, 0.15, 0.25, 0.35, [0, 1.425, 0], cream);
  }
  if (id === "plant") {
    cyl(g, 0.2, 0.14, 0.4, [0, 0.2, 0], mat("#be9977"));
    cyl(g, 0.18, 0.18, 0.01, [0, 0.405, 0], mat("#514837"));
    cyl(g, 0.018, 0.025, 1, [0, 0.85, 0], wood);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        y = 0.7 + i * 0.055,
        r = 0.13 + (i % 3) * 0.035;
      const m = new Mesh(
        new SphereGeometry(1, 12, 8),
        mat(i % 2 ? "#62815c" : "#77966a"),
      );
      m.scale.set(0.11, 0.23, 0.035);
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      m.rotation.set(0.5, a, 0.6);
      g.add(m);
    }
  }
  return g;
}
await mkdir("public/catalog/models", { recursive: true });
for (const item of catalog) {
  const g = build(item.id);
  const b = new Box3().setFromObject(g),
    size = b.getSize(new Vector3());
  g.scale.set(
    item.dimensions[0] / size.x,
    item.dimensions[1] / size.y,
    item.dimensions[2] / size.z,
  );
  g.updateMatrixWorld(true);
  const scaled = new Box3().setFromObject(g);
  g.position.y = -scaled.min.y;
  const buffer = await new GLTFExporter().parseAsync(g, { binary: true });
  await writeFile(
    `public/catalog/models/${item.id}.glb`,
    Buffer.from(buffer as ArrayBuffer),
  );
  console.log(`Generated ${item.id}.glb`);
}
await writeFile(
  "public/catalog/manifest.json",
  JSON.stringify(catalog, null, 2),
);
