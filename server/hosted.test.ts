import { it, expect } from "vitest";
import { createHostedHandler } from "./hosted";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
const env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "public-test",
  VERCEL_URL: "arquia-preview.vercel.app",
  VERCEL_PROJECT_PRODUCTION_URL: "arquia.vercel.app",
};
it("hostedDeploymentServesApiWithoutLocalOAuthOrFilesystem", async () => {
  await withServer(async (url) => {
    expect((await fetch(url + "/api/health")).status).toBe(200);
    const capabilities = await (await fetch(url + "/api/capabilities")).json();
    expect(capabilities.interpretation).toBe(false);
  });
});
it("hostedApiAcceptsItsOwnOriginsAndRejectsForeignOrigin", async () => {
  await withServer(async (base) => {
    const url =
      base + "/api/projects/00000000-0000-4000-8000-000000000000/materials";
    expect(
      (
        await fetch(url, {
          method: "POST",
          headers: { origin: "https://arquia.vercel.app" },
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await fetch(url, {
          method: "POST",
          headers: { origin: "https://untrusted.example" },
        })
      ).status,
    ).toBe(403);
  });
});
async function withServer(check: (url: string) => Promise<void>) {
  const handler = createHostedHandler(env);
  const server = createServer((req, res) => {
    void handler(req, res);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await check(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}
