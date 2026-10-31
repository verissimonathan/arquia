import { buildApp } from "./app.js";
import type { IncomingMessage, ServerResponse } from "node:http";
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
  return async (
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> => {
    if (Number(request.headers["content-length"] ?? 0) > 4_400_000) {
      response.writeHead(413, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          error:
            "A imagem preparada excede o limite de envio. Tente uma imagem menor.",
        }),
      );
      return;
    }
    try {
      const app = await appPromise;
      await app.ready();
      app.server.emit("request", request, response);
    } catch (error) {
      console.error(
        "Arquia API initialization failed",
        error instanceof Error ? error.message : "unknown",
      );
      if (!response.headersSent)
        response.writeHead(500, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({ error: "Não foi possível iniciar a API." }),
      );
    }
  };
}
