import "dotenv/config";
import { buildApp } from "./app.js";
import { ChatGPTConnection } from "./chatgpt.js";
const url = process.env.SUPABASE_URL,
  key = process.env.SUPABASE_PUBLISHABLE_KEY;
if (!url || !key)
  throw new Error(
    "Configure a URL e a chave pública do Supabase no arquivo .env.",
  );
const origin = process.env.APP_ORIGIN ?? "http://127.0.0.1:5173";
if (!["http://127.0.0.1:5173", "http://localhost:5173"].includes(origin))
  throw new Error(
    "O OAuth direto deste piloto é exclusivo do aplicativo local. Para hospedagem remota, registre a integração apropriada.",
  );
const app = await buildApp({
  url,
  key,
  origin,
  chatgpt: new ChatGPTConnection("data/chatgpt"),
});
await app.listen({ host: "127.0.0.1", port: 3001 });
console.log("Arquia API: http://127.0.0.1:3001");
