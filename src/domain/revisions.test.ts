import { it, expect } from "vitest";
import { referenceProject } from "./reference";
import { sameProjectContent } from "./project";
import { validateHouse } from "./geometry";
it("changedInterpretationInputsRequireNewRevision", () => {
  const p = referenceProject();
  expect(
    sameProjectContent(p, {
      ...p,
      interpretationInputs: { model: "selected-model", ceilingHeight: 2.8 },
    }),
  ).toBe(false);
});
it("savingWithoutEditsDoesNotInvalidateTour", () => {
  const p = referenceProject();
  expect(
    sameProjectContent(p, {
      ...structuredClone(p),
      revision: 10,
      updatedAt: "later",
    }),
  ).toBe(true);
  const n = structuredClone(p);
  n.furniture[0].pose.x += 0.2;
  expect(sameProjectContent(p, n)).toBe(false);
});
it("missingBoundaryAndOverlappingRoomsBlockConfirmation", () => {
  const h = referenceProject().house!;
  h.walls = h.walls.filter((w) => w.id !== "north");
  expect(validateHouse(h).some((i) => i.code === "boundary")).toBe(true);
  const other = referenceProject().house!;
  other.rooms.push({ ...other.rooms[0], id: "overlap" });
  expect(validateHouse(other).some((i) => i.code === "overlap")).toBe(true);
});
