import { it, expect } from "vitest";
import { uploadDimensions } from "./prepare-upload";
it("largeImagesKeepAspectRatioWithinFunctionUploadBudget", () => {
  expect(uploadDimensions(6000, 3000)).toEqual({ width: 2400, height: 1200 });
  expect(uploadDimensions(800, 1200)).toEqual({ width: 800, height: 1200 });
  expect(() => uploadDimensions(6000, 4000)).toThrow("20 megapixels");
});
