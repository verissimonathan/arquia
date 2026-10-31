import { z } from "zod";
import { interpretationSchema } from "./interpretation.js";
export function interpretationOutputSchema() {
  const schema = z.toJSONSchema(interpretationSchema, { target: "draft-7" });
  function visit(value: unknown) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    const node = value as Record<string, unknown>;
    if (Array.isArray(node.items)) {
      node.minItems = node.items.length;
      node.maxItems = node.items.length;
      node.items = { type: "number" };
      delete node.additionalItems;
    }
    Object.values(node).forEach(visit);
  }
  visit(schema);
  return schema;
}
