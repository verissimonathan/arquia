import { it, expect } from "vitest";
import { reviewIssues } from "./review";
import { referenceProject } from "../../domain/reference";
it("providerMeasurementUncertaintyCannotDisappearDuringReview", () => {
  const h = referenceProject().house!;
  expect(
    reviewIssues(h, [
      { path: "north", code: "wall", message: "Medida não legível" },
    ]),
  ).toContainEqual({
    path: "north",
    code: "wall",
    message: "Medida não legível",
  });
});
