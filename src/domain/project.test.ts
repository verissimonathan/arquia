import { it, expect } from "vitest";
import { referenceProject } from "./reference";
import {
  createTourSnapshot,
  editFurniture,
  parseProject,
  parseMeters,
} from "./project";
it("snapshotDoesNotChangeAfterDraftEdit", () => {
  const p = referenceProject();
  const s = createTourSnapshot(p);
  p.furniture[0].pose.x = 99;
  expect(s.furniture[0].pose.x).toBe(1.5);
  expect(s.sourceRevision).toBe(0);
});
it("deleteOnlySelectedInstance", () => {
  const p = referenceProject();
  const n = editFurniture(p, { type: "remove", id: p.furniture[0].id });
  expect(n.furniture.length).toBe(p.furniture.length - 1);
  expect(p.furniture.length).toBe(5);
});
it("commaDecimalParsesAsMetersAndRejectsPartialNumbers", () => {
  expect(parseMeters("1,80")).toBe(1.8);
  expect(() => parseMeters("2m lixo")).toThrow();
  expect(() => parseMeters("0")).toThrow();
});
it("rejectsInvalidPoses", () => {
  const p = referenceProject();
  p.furniture[0].pose.x = NaN;
  expect(() => parseProject(p)).toThrow();
});
