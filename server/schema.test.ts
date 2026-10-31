import { it, expect } from "vitest";
import { interpretationOutputSchema } from "./output-schema";
it("coordinateSchemaUsesHomogeneousArraysAcceptedByStructuredOutput", () => {
  const s = interpretationOutputSchema() as any;
  const point =
    s.properties.house.anyOf[0].properties.rooms.items.properties.polygon.items;
  expect(point.items).toEqual({ type: "number" });
  expect(point.minItems).toBe(2);
  expect(point.maxItems).toBe(2);
});
