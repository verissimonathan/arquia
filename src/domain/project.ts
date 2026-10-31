import { z } from "zod";
export type Vec2 = [number, number];
const finite = z.number().finite();
const point = z.tuple([finite, finite]);
export const poseSchema = z.object({ x: finite, z: finite, yaw: finite });
export const houseSchema = z.object({
  ceilingHeight: finite.min(2).max(6),
  rooms: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1).max(80),
        polygon: z.array(point).min(3).max(40),
        floor: z.enum(["wood", "tile"]),
      }),
    )
    .min(1)
    .max(30),
  walls: z
    .array(
      z.object({
        id: z.string().min(1),
        a: point,
        b: point,
        thickness: finite.min(0.05).max(0.6),
        height: finite.min(2).max(6),
      }),
    )
    .min(3)
    .max(150),
  openings: z
    .array(
      z.object({
        id: z.string(),
        wallId: z.string(),
        offset: finite.min(0),
        width: finite.min(0.3).max(5),
        height: finite.min(0.3).max(5),
        sill: finite.min(0).max(4),
        kind: z.enum(["door", "window"]),
      }),
    )
    .max(100),
});
export const furnitureSchema = z.object({
  id: z.string(),
  catalogId: z.enum([
    "sofa",
    "table",
    "chair",
    "bed",
    "plant",
    "counter",
    "armchair",
    "lamp",
  ]),
  roomId: z.string(),
  pose: poseSchema,
});
export type House = z.infer<typeof houseSchema>;
export type Room = House["rooms"][number];
export type Wall = House["walls"][number];
export type Opening = House["openings"][number];
export type Pose = z.infer<typeof poseSchema>;
export type FurnitureInstance = z.infer<typeof furnitureSchema>;
export const materialSchema = z.object({
  id: z.string(),
  path: z.string(),
  name: z.string(),
  kind: z.enum(["plan", "photo"]),
  roomName: z.string(),
  size: z.number().int().nonnegative(),
});
export type MaterialRef = z.infer<typeof materialSchema>;
export const projectSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  revision: z.number().int().nonnegative(),
  house: houseSchema.nullable(),
  materials: z.array(materialSchema).max(13),
  furniture: z.array(furnitureSchema).max(200),
  latestTourId: z.string().nullable(),
  interpretationInputs: z
    .object({ model: z.string().min(1), ceilingHeight: finite.min(2).max(6) })
    .optional(),
  isDemo: z.boolean(),
  updatedAt: z.string(),
});
export type Project = z.infer<typeof projectSchema>;
export type TourSnapshot = {
  id: string;
  projectId: string;
  sourceRevision: number;
  house: House;
  furniture: FurnitureInstance[];
  catalogVersion: string;
  createdAt: string;
};
export type Issue = { path: string; code: string; message: string };
export type Interpretation = {
  house: House | null;
  issues: Issue[];
  notes: string[];
};
export const parseProject = (value: unknown): Project =>
  projectSchema.parse(value);
export function sameProjectContent(a: Project, b: Project): boolean {
  return (
    JSON.stringify([
      a.id,
      a.name,
      a.house,
      a.furniture,
      a.materials,
      a.isDemo,
      a.interpretationInputs,
    ]) ===
    JSON.stringify([
      b.id,
      b.name,
      b.house,
      b.furniture,
      b.materials,
      b.isDemo,
      b.interpretationInputs,
    ])
  );
}
export function parseMeters(value: string): number {
  const clean = value.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(clean) || Number(clean) <= 0)
    throw new Error("Informe uma medida positiva em metros.");
  return Number(clean);
}
export function createTourSnapshot(project: Project): TourSnapshot {
  if (!project.house) throw new Error("Confirme a planta primeiro.");
  return structuredClone({
    id: crypto.randomUUID(),
    projectId: project.id,
    sourceRevision: project.revision,
    house: project.house,
    furniture: project.furniture,
    catalogVersion: "1",
    createdAt: new Date().toISOString(),
  });
}
export type FurnitureAction =
  | { type: "remove"; id: string }
  | { type: "pose"; id: string; pose: Pose }
  | { type: "add"; item: FurnitureInstance };
export function editFurniture(p: Project, a: FurnitureAction): Project {
  return {
    ...p,
    furniture:
      a.type === "remove"
        ? p.furniture.filter((i) => i.id !== a.id)
        : a.type === "add"
          ? [...p.furniture, a.item]
          : p.furniture.map((i) =>
              i.id === a.id ? { ...i, pose: a.pose } : i,
            ),
    updatedAt: new Date().toISOString(),
  };
}
