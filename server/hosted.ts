import { buildApp } from "./app.js";
type Environment = Record<string, string | undefined>;
export function createHostedHandler(env: Environment) {
  const url = env.SUPABASE_URL,
    key = env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new Error("Configure as variáveis Supabase do servidor.");
  const origins = [
    env.APP_ORIGIN,
    ...[env.VERCEL_URL, env.VERCEL_PROJECT_PRODUCTION_URL]
      .filter(Boolean)
      .map((host) => `https://${host}`),
  ].filter((v): v is string => !!v);
  // No local OAuth vault/listener is created in a serverless environment.
  const appPromise = buildApp({ url, key, origin: origins[0], origins });
  return async (request: Request): Promise<Response> => {
    const app = await appPromise;
    const bytes =
      request.method === "GET" || request.method === "HEAD"
        ? undefined
        : Buffer.from(await request.arrayBuffer());
    if (bytes && bytes.length > 4_400_000)
      return Response.json(
        {
          error:
            "A imagem preparada excede o limite de envio. Tente uma imagem menor.",
        },
        { status: 413 },
      );
    const parsed = new URL(request.url),
      headers = Object.fromEntries(request.headers.entries());
    const response = await app.inject({
      method: request.method as "GET" | "POST" | "HEAD",
      url: parsed.pathname + parsed.search,
      headers,
      payload: bytes,
      remoteAddress: request.headers.get("x-real-ip") ?? "127.0.0.1",
    });
    const outputHeaders = new Headers();
    for (const [key, value] of Object.entries(response.headers)) {
      if (value !== undefined && key !== "content-length")
        outputHeaders.set(
          key,
          Array.isArray(value) ? value.join(",") : String(value),
        );
    }
    return new Response(response.body, {
      status: response.statusCode,
      headers: outputHeaders,
    });
  };
}
