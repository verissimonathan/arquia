import { z } from "zod";
import { houseSchema, type Interpretation } from "../src/domain/project.js";
import { validateHouse } from "../src/domain/geometry.js";
export const interpretationSchema = z.object({
  house: houseSchema.nullable(),
  issues: z.array(
    z.object({ path: z.string(), code: z.string(), message: z.string() }),
  ),
  notes: z.array(z.string()),
});
export function readInterpretation(value: unknown): Interpretation {
  const result = interpretationSchema.parse(value);
  if (result.house) {
    const issues = validateHouse(result.house);
    result.issues.push(...issues);
    if (issues.length) result.house = null;
  }
  return result;
}
