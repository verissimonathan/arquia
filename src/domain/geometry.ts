import {
  houseSchema,
  type House,
  type Vec2,
  type Pose,
  type FurnitureInstance,
  type Issue,
} from "./project";
import { getCatalogItem } from "../features/editor/catalog";
export type SolidSegment = {
  center: [number, number, number];
  size: [number, number, number];
  yaw: number;
  wallId: string;
};
const EPS = 1e-6;
const cross = (a: Vec2, b: Vec2, c: Vec2) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function crossing(a: Vec2, b: Vec2, c: Vec2, d: Vec2) {
  return (
    cross(a, b, c) * cross(a, b, d) < -EPS &&
    cross(c, d, a) * cross(c, d, b) < -EPS
  );
}
export function pointInPolygon(p: Vec2, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}
export function polygonArea(poly: Vec2[]): number {
  return (
    Math.abs(
      poly.reduce((sum, a, i) => {
        const b = poly[(i + 1) % poly.length];
        return sum + a[0] * b[1] - b[0] * a[1];
      }, 0),
    ) / 2
  );
}
export function bounds(poly: Vec2[]) {
  return {
    minX: Math.min(...poly.map((p) => p[0])),
    maxX: Math.max(...poly.map((p) => p[0])),
    minZ: Math.min(...poly.map((p) => p[1])),
    maxZ: Math.max(...poly.map((p) => p[1])),
  };
}
export function validateHouse(house: House): Issue[] {
  const result = houseSchema.safeParse(house);
  if (!result.success)
    return result.error.issues.map((i) => ({
      path: i.path.join("."),
      code: "schema",
      message: i.message,
    }));
  const issues: Issue[] = [];
  const ids = new Set<string>();
  for (const collection of [house.rooms, house.walls, house.openings])
    for (const item of collection) {
      if (ids.has(item.id))
        issues.push({
          path: item.id,
          code: "id",
          message: "Identificador repetido.",
        });
      ids.add(item.id);
    }
  for (const r of house.rooms) {
    let invalid = polygonArea(r.polygon) < 0.5;
    for (let i = 0; i < r.polygon.length; i++)
      for (let j = i + 1; j < r.polygon.length; j++)
        if (
          crossing(
            r.polygon[i],
            r.polygon[(i + 1) % r.polygon.length],
            r.polygon[j],
            r.polygon[(j + 1) % r.polygon.length],
          )
        )
          invalid = true;
    if (invalid)
      issues.push({
        path: r.id,
        code: "polygon",
        message:
          "O contorno do cômodo é inconsistente. Reenvie uma planta mais clara.",
      });
  }
  for (const w of house.walls) {
    const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    if (len < 0.1 || len > 100)
      issues.push({
        path: w.id,
        code: "wall",
        message: "Comprimento de parede inválido.",
      });
    const ops = house.openings
      .filter((o) => o.wallId === w.id)
      .sort((a, b) => a.offset - b.offset);
    for (let i = 0; i < ops.length; i++) {
      const o = ops[i];
      if (
        o.offset + o.width > len + EPS ||
        o.sill + o.height > w.height + EPS ||
        (i > 0 && ops[i - 1].offset + ops[i - 1].width > o.offset + EPS) ||
        (o.kind === "door" && o.sill !== 0)
      )
        issues.push({
          path: o.id,
          code: "opening",
          message: "Abertura fora da parede ou em conflito.",
        });
    }
  }
  for (const o of house.openings)
    if (!house.walls.some((w) => w.id === o.wallId))
      issues.push({
        path: o.id,
        code: "opening",
        message: "Parede da abertura não encontrada.",
      });
  for (const r of house.rooms) {
    for (let i = 0; i < r.polygon.length; i++) {
      const a = r.polygon[i],
        b = r.polygon[(i + 1) % r.polygon.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz);
      if (len < EPS) continue;
      const ranges = house.walls
        .filter(
          (w) =>
            Math.abs(cross(a, b, w.a)) / len < 0.02 &&
            Math.abs(cross(a, b, w.b)) / len < 0.02,
        )
        .map((w) => {
          const ts = [w.a, w.b].map(
            (p) => ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len,
          );
          return [Math.min(...ts), Math.max(...ts)];
        })
        .sort((x, y) => x[0] - y[0]);
      let end = 0;
      for (const range of ranges) {
        if (range[0] > end + 0.02) break;
        end = Math.max(end, range[1]);
      }
      if (end < len - 0.02) {
        issues.push({
          path: r.id,
          code: "boundary",
          message:
            "O contorno do cômodo não coincide com as paredes. Confira a planta.",
        });
        break;
      }
    }
  }
  for (let i = 0; i < house.rooms.length; i++)
    for (let j = i + 1; j < house.rooms.length; j++) {
      const a = house.rooms[i],
        b = house.rooms[j];
      const samples = [a, b].map(
        (r) =>
          [
            r.polygon.reduce((s, p) => s + p[0], 0) / r.polygon.length,
            r.polygon.reduce((s, p) => s + p[1], 0) / r.polygon.length,
          ] as Vec2,
      );
      let conflict = samples.some(
        (p) => pointInPolygon(p, a.polygon) && pointInPolygon(p, b.polygon),
      );
      for (let x = 0; x < a.polygon.length; x++)
        for (let y = 0; y < b.polygon.length; y++)
          if (
            crossing(
              a.polygon[x],
              a.polygon[(x + 1) % a.polygon.length],
              b.polygon[y],
              b.polygon[(y + 1) % b.polygon.length],
            )
          )
            conflict = true;
      if (conflict)
        issues.push({
          path: a.id,
          code: "overlap",
          message: "Dois cômodos ocupam a mesma área.",
        });
    }
  return issues;
}
export function buildWallSegments(h: House): SolidSegment[] {
  const solids: SolidSegment[] = [];
  for (const w of h.walls) {
    const dx = w.b[0] - w.a[0],
      dz = w.b[1] - w.a[1],
      len = Math.hypot(dx, dz),
      yaw = -Math.atan2(dz, dx);
    const add = (from: number, to: number, low: number, high: number) => {
      if (to - from < EPS || high - low < EPS) return;
      const t = (from + to) / 2 / len;
      solids.push({
        wallId: w.id,
        center: [w.a[0] + dx * t, (low + high) / 2, w.a[1] + dz * t],
        size: [to - from, high - low, w.thickness],
        yaw,
      });
    };
    let start = 0;
    for (const o of h.openings
      .filter((o) => o.wallId === w.id)
      .sort((a, b) => a.offset - b.offset)) {
      add(start, o.offset, 0, w.height);
      add(o.offset, o.offset + o.width, 0, o.sill);
      add(o.offset, o.offset + o.width, o.sill + o.height, w.height);
      start = o.offset + o.width;
    }
    add(start, len, 0, w.height);
  }
  return solids;
}
function rect(
  x: number,
  z: number,
  width: number,
  depth: number,
  yaw: number,
): Vec2[] {
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(
    ([a, b]) =>
      [
        x +
          ((a * width) / 2) * Math.cos(yaw) +
          ((b * depth) / 2) * Math.sin(yaw),
        z -
          ((a * width) / 2) * Math.sin(yaw) +
          ((b * depth) / 2) * Math.cos(yaw),
      ] as Vec2,
  );
}
export function footprint(item: FurnitureInstance, margin = 0) {
  const d = getCatalogItem(item.catalogId).dimensions;
  return rect(
    item.pose.x,
    item.pose.z,
    d[0] + margin * 2,
    d[2] + margin * 2,
    item.pose.yaw,
  );
}
function overlap(a: Vec2[], b: Vec2[]): boolean {
  for (const p of [a, b])
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length,
        axis: [number, number] = [-(p[j][1] - p[i][1]), p[j][0] - p[i][0]];
      const aa = a.map((v) => v[0] * axis[0] + v[1] * axis[1]),
        bb = b.map((v) => v[0] * axis[0] + v[1] * axis[1]);
      if (
        Math.max(...aa) <= Math.min(...bb) + EPS ||
        Math.max(...bb) <= Math.min(...aa) + EPS
      )
        return false;
    }
  return true;
}
export function canPlace(
  h: House,
  items: FurnitureInstance[],
  candidate: FurnitureInstance,
): { allowed: boolean; reason?: string } {
  const room = h.rooms.find((r) => r.id === candidate.roomId);
  if (!room) return { allowed: false, reason: "Selecione um cômodo." };
  const poly = footprint(candidate, 0.02);
  if (!poly.every((p) => pointInPolygon(p, room.polygon)))
    return {
      allowed: false,
      reason: "O móvel precisa ficar dentro do cômodo.",
    };
  for (let i = 0; i < poly.length; i++)
    for (let j = 0; j < room.polygon.length; j++)
      if (
        crossing(
          poly[i],
          poly[(i + 1) % poly.length],
          room.polygon[j],
          room.polygon[(j + 1) % room.polygon.length],
        )
      )
        return {
          allowed: false,
          reason: "O móvel cruza o contorno do cômodo.",
        };
  for (const s of buildWallSegments(h))
    if (
      s.center[1] - s.size[1] / 2 < 1.5 &&
      overlap(poly, rect(s.center[0], s.center[2], s.size[0], s.size[2], s.yaw))
    )
      return { allowed: false, reason: "O móvel atravessaria uma parede." };
  for (const o of h.openings.filter((o) => o.kind === "door")) {
    const w = h.walls.find((w) => w.id === o.wallId)!;
    const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
      t = (o.offset + o.width / 2) / len;
    if (
      overlap(
        poly,
        rect(
          w.a[0] + (w.b[0] - w.a[0]) * t,
          w.a[1] + (w.b[1] - w.a[1]) * t,
          o.width,
          0.9,
          -Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]),
        ),
      )
    )
      return { allowed: false, reason: "Deixe a passagem da porta livre." };
  }
  if (items.some((i) => i.id !== candidate.id && overlap(poly, footprint(i))))
    return { allowed: false, reason: "Já existe um móvel nesse espaço." };
  return { allowed: true };
}
function clearPoint(
  h: House,
  items: FurnitureInstance[],
  x: number,
  z: number,
): boolean {
  const ring = Array.from(
    { length: 12 },
    (_, i) =>
      [
        x + 0.21 * Math.cos((i * Math.PI) / 6),
        z + 0.21 * Math.sin((i * Math.PI) / 6),
      ] as Vec2,
  );
  if (!ring.every((p) => h.rooms.some((r) => pointInPolygon(p, r.polygon))))
    return false;
  const body = rect(x, z, 0.42, 0.42, 0);
  if (
    buildWallSegments(h).some(
      (s) =>
        s.center[1] - s.size[1] / 2 < 1.8 &&
        overlap(
          body,
          rect(s.center[0], s.center[2], s.size[0], s.size[2], s.yaw),
        ),
    )
  )
    return false;
  return !items.some((i) => overlap(body, footprint(i)));
}
export function canWalk(
  h: House,
  items: FurnitureInstance[],
  from: Pose,
  to: Pose,
): boolean {
  const steps = Math.max(
    1,
    Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.08),
  );
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (
      !clearPoint(
        h,
        items,
        from.x + (to.x - from.x) * t,
        from.z + (to.z - from.z) * t,
      )
    )
      return false;
  }
  return true;
}
export function findSafeSpawn(
  h: House,
  items: FurnitureInstance[],
  roomId: string,
): Pose | null {
  const r = h.rooms.find((r) => r.id === roomId);
  if (!r) return null;
  const b = bounds(r.polygon),
    cx = (b.minX + b.maxX) / 2,
    cz = (b.minZ + b.maxZ) / 2;
  const candidates: Pose[] = [];
  for (let z = b.minZ + 0.35; z < b.maxZ; z += 0.3)
    for (let x = b.minX + 0.35; x < b.maxX; x += 0.3)
      candidates.push({ x, z, yaw: 0 });
  candidates.sort(
    (a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz),
  );
  return (
    candidates.find(
      (p) =>
        pointInPolygon([p.x, p.z], r.polygon) && clearPoint(h, items, p.x, p.z),
    ) ?? null
  );
}
