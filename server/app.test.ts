import { it, expect } from "vitest";
import { buildApp } from "./app";
it("capabilitiesNeverPretendInterpretationIsConfigured", async () => {
  const app = await buildApp({
    url: "https://example.supabase.co",
    key: "public-test",
  });
  const r = await app.inject({ method: "GET", url: "/api/capabilities" });
  expect(r.json()).toEqual({ interpretation: false });
  await app.close();
});
it("rejectsUploadWithoutSessionAndForeignOrigin", async () => {
  const app = await buildApp({
    url: "https://example.supabase.co",
    key: "public-test",
  });
  expect(
    (
      await app.inject({
        method: "POST",
        url: "/api/projects/00000000-0000-4000-8000-000000000000/materials",
      })
    ).statusCode,
  ).toBe(401);
  expect(
    (
      await app.inject({
        method: "POST",
        url: "/api/projects/00000000-0000-4000-8000-000000000000/materials",
        headers: { origin: "https://untrusted.example" },
      })
    ).statusCode,
  ).toBe(403);
  await app.close();
});
