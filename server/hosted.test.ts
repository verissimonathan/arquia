import { it, expect } from "vitest";
import { createHostedHandler } from "./hosted";
const env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "public-test",
  VERCEL_URL: "arquia-preview.vercel.app",
  VERCEL_PROJECT_PRODUCTION_URL: "arquia.vercel.app",
};
it("hostedDeploymentServesApiWithoutLocalOAuthOrFilesystem", async () => {
  const handler = createHostedHandler(env);
  expect(
    (await handler(new Request("https://arquia.vercel.app/api/health"))).status,
  ).toBe(200);
  const capabilities = await (
    await handler(new Request("https://arquia.vercel.app/api/capabilities"))
  ).json();
  expect(capabilities.interpretation).toBe(false);
});
it("hostedApiAcceptsItsOwnOriginsAndRejectsForeignOrigin", async () => {
  const handler = createHostedHandler(env);
  const url =
    "https://arquia.vercel.app/api/projects/00000000-0000-4000-8000-000000000000/materials";
  expect(
    (
      await handler(
        new Request(url, {
          method: "POST",
          headers: { origin: "https://arquia.vercel.app" },
        }),
      )
    ).status,
  ).toBe(401);
  expect(
    (
      await handler(
        new Request(url, {
          method: "POST",
          headers: { origin: "https://untrusted.example" },
        }),
      )
    ).status,
  ).toBe(403);
});
