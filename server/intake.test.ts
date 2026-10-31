import { it, expect } from "vitest";
import sharp from "sharp";
import { normalizeImage } from "./images";
import { readInterpretation } from "./interpretation";
import { referenceProject } from "../src/domain/reference";
it("missingWallReferenceIsRejectedBeforeRenderingReview", () => {
  const h = referenceProject().house!;
  h.openings[0].wallId = "does-not-exist";
  const result = readInterpretation({ house: h, issues: [], notes: [] });
  expect(result.house).toBeNull();
  expect(result.issues.some((i) => i.code === "opening")).toBe(true);
});
it("spoofedImageIsRejected", async () => {
  await expect(normalizeImage(Buffer.from("not a png"))).rejects.toThrow();
});
it("oversizedUploadIsRejected", async () => {
  await expect(
    normalizeImage(Buffer.alloc(15 * 1024 * 1024 + 1)),
  ).rejects.toThrow("15 MB");
});
it("normalizesImageToWebpAndStripsMetadata", async () => {
  const b = await sharp({
    create: { width: 100, height: 100, channels: 3, background: "red" },
  })
    .jpeg()
    .toBuffer();
  const n = await normalizeImage(b);
  const meta = await sharp(n).metadata();
  expect(meta.format).toBe("webp");
  expect(meta.exif).toBeUndefined();
});
it("incompleteInterpretationCannotInventGeometry", () => {
  const i = readInterpretation({
    house: null,
    issues: [{ path: "scale", code: "missing", message: "Medida ilegível" }],
    notes: [],
  });
  expect(i.house).toBeNull();
  expect(i.issues[0].code).toBe("missing");
});
it("invalidProviderOutputFailsWithoutDemoFallback", () => {
  expect(() =>
    readInterpretation({ house: { rooms: [] }, issues: [], notes: [] }),
  ).toThrow();
});
