import { it, expect } from "vitest";
import { generateKeyPair, SignJWT, createLocalJWKSet, exportJWK } from "jose";
import {
  buildAuthorization,
  verifyIdentity,
  readResponseStream,
} from "./chatgpt";
it("authorizationUsesPkceFreshStateLoopbackAndPlanScopes", () => {
  const a = buildAuthorization("urn:uuid:123"),
    b = buildAuthorization("urn:uuid:123");
  const u = new URL(a.url);
  expect(u.origin).toBe("https://auth.openai.com");
  expect(u.searchParams.get("client_id")).toBe("dynamic_agent_client");
  expect(u.searchParams.get("redirect_uri")).toBe(
    "http://127.0.0.1:3001/auth/callback",
  );
  expect(u.searchParams.get("code_challenge_method")).toBe("S256");
  expect(u.searchParams.get("scope")).toContain("chatgpt.tokens.use.direct");
  expect(a.state).not.toBe(b.state);
  expect(u.searchParams.get("code_verifier")).toBeNull();
});
it("oidcRejectsWrongNonceAudienceAndSignature", async () => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const jwk = await exportJWK(publicKey);
  const keys = createLocalJWKSet({ keys: [{ ...jwk, kid: "test" }] });
  const jwt = await new SignJWT({
    nonce: "correct",
    email: "synthetic@example.invalid",
  })
    .setProtectedHeader({ alg: "RS256", kid: "test" })
    .setIssuer("https://auth.openai.com")
    .setAudience("oaiapp_test")
    .setSubject("test-sub")
    .setExpirationTime("5m")
    .sign(privateKey);
  expect((await verifyIdentity(jwt, "oaiapp_test", "correct", keys)).sub).toBe(
    "test-sub",
  );
  await expect(verifyIdentity(jwt, "wrong", "correct", keys)).rejects.toThrow();
  await expect(
    verifyIdentity(jwt, "oaiapp_test", "wrong", keys),
  ).rejects.toThrow();
});
it("streamMustCompleteAndRejectsUsageFailureAfterText", async () => {
  const good =
    'data: {"type":"response.output_text.delta","delta":"{}"}\n\ndata: {"type":"response.completed"}\n\n';
  expect(await readResponseStream(new Response(good))).toBe("{}");
  await expect(
    readResponseStream(
      new Response(
        'data: {"type":"response.output_text.delta","delta":"{}"}\n\n',
      ),
    ),
  ).rejects.toThrow("interrompida");
  await expect(
    readResponseStream(
      new Response(
        'data: {"type":"response.failed","response":{"error":{"code":"subscription_sharing_usage_limit_exceeded"}}}\n\n',
      ),
    ),
  ).rejects.toThrow("subscription_sharing_usage_limit_exceeded");
});
