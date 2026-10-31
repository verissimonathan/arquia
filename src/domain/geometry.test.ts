import { it, expect } from "vitest";
import {
  buildWallSegments,
  validateHouse,
  canPlace,
  canWalk,
  findSafeSpawn,
} from "./geometry";
import { referenceProject } from "./reference";
it("collinearOverlappingRoomsAreRejected", () => {
  const h = referenceProject().house!;
  h.rooms = [
    {
      id: "a",
      name: "A",
      polygon: [
        [0, 0],
        [4, 0],
        [4, 4],
        [0, 4],
      ],
      floor: "wood",
    },
    {
      id: "b",
      name: "B",
      polygon: [
        [3.5, 0],
        [7.5, 0],
        [7.5, 4],
        [3.5, 4],
      ],
      floor: "wood",
    },
  ];
  h.walls = h.rooms.flatMap((r) =>
    r.polygon.map((p, i) => ({
      id: r.id + i,
      a: p,
      b: r.polygon[(i + 1) % 4],
      thickness: 0.1,
      height: 2.7,
    })),
  );
  h.openings = [];
  expect(validateHouse(h).some((i) => i.code === "overlap")).toBe(true);
});
it("wallSegmentsRespectDoorOpening", () => {
  const h = referenceProject().house!;
  h.walls = [
    { id: "wall", a: [0, 0], b: [4, 0], thickness: 0.15, height: 2.7 },
  ];
  h.openings = [
    {
      id: "door",
      wallId: "wall",
      offset: 1,
      width: 0.9,
      height: 2.1,
      sill: 0,
      kind: "door",
    },
  ];
  const solids = buildWallSegments(h);
  expect(
    solids.some(
      (s) => s.center[0] > 1 && s.center[0] < 1.9 && s.center[1] < 2.1,
    ),
  ).toBe(false);
  expect(
    solids.some(
      (s) => s.center[1] > 2.1 && Math.abs(s.center[0] - 1.45) < 0.01,
    ),
  ).toBe(true);
});
it("rejectNonFiniteCoordinates", () => {
  const h = referenceProject().house!;
  h.walls[0].a[0] = Infinity;
  expect(validateHouse(h).length).toBeGreaterThan(0);
});
it("selfIntersectingRoomBlocksConfirm", () => {
  const h = referenceProject().house!;
  h.rooms[0].polygon = [
    [0, 0],
    [4, 4],
    [0, 4],
    [4, 0],
  ];
  expect(validateHouse(h).some((i) => i.code === "polygon")).toBe(true);
});
it("referenceHouseIsValidAndWallsHaveUniqueIdentity", () => {
  const h = referenceProject().house!;
  expect(validateHouse(h)).toEqual([]);
  expect(new Set(h.walls.map((w) => w.id)).size).toBe(h.walls.length);
});
it("rotatedFootprintCannotCrossWall", () => {
  const p = referenceProject();
  expect(
    canPlace(p.house!, [], {
      id: "x",
      catalogId: "sofa",
      roomId: "living",
      pose: { x: 0.3, z: 2, yaw: Math.PI / 4 },
    }).allowed,
  ).toBe(false);
});
it("validFurnitureCanBePlacedAndDoorwayPlacementIsRejected", () => {
  const h = referenceProject().house!;
  expect(
    canPlace(h, [], {
      id: "x",
      catalogId: "chair",
      roomId: "living",
      pose: { x: 2, z: 2, yaw: 0 },
    }).allowed,
  ).toBe(true);
  expect(
    canPlace(h, [], {
      id: "x",
      catalogId: "sofa",
      roomId: "living",
      pose: { x: 3.5, z: 3.7, yaw: 0 },
    }).allowed,
  ).toBe(false);
});
it("wallBlocksLongMovementAndDoorAllowsPassage", () => {
  const h = referenceProject().house!;
  expect(canWalk(h, [], { x: 2, z: 2, yaw: 0 }, { x: -3, z: 2, yaw: 0 })).toBe(
    false,
  );
  expect(
    canWalk(h, [], { x: 3.5, z: 3.4, yaw: 0 }, { x: 3.5, z: 4.6, yaw: 0 }),
  ).toBe(true);
});
it("spawnAvoidsFurnitureAndReturnsNullWhenRoomBlocked", () => {
  const h = referenceProject().house!;
  expect(findSafeSpawn(h, [], "living")).not.toBeNull();
  expect(findSafeSpawn(h, [], "missing")).toBeNull();
  h.rooms = [
    {
      id: "tiny",
      name: "Tiny",
      polygon: [
        [0, 0],
        [0.1, 0],
        [0.1, 0.1],
        [0, 0.1],
      ],
      floor: "wood",
    },
  ];
  expect(findSafeSpawn(h, [], "tiny")).toBeNull();
});
