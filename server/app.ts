import Fastify from "fastify";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { normalizeImage } from "./images.js";
import {
  parseProject,
  type Interpretation,
  type MaterialRef,
} from "../src/domain/project.js";
import { readInterpretation } from "./interpretation.js";
import type { ChatGPTConnection } from "./chatgpt.js";
type Provider = (
  materials: { bytes: Buffer; kind: string; roomName: string }[],
  signal: AbortSignal,
) => Promise<Interpretation>;
export type ServerConfig = {
  url: string;
  key: string;
  origin?: string;
  origins?: string[];
  provider?: Provider;
  chatgpt?: ChatGPTConnection;
};
export async function buildApp(config: ServerConfig) {
  const app = Fastify({ logger: false, bodyLimit: 16 * 1024 * 1024 });
  await app.register(multipart, {
    limits: { files: 1, fileSize: 15 * 1024 * 1024, fields: 3 },
  });
  await app.register(rateLimit, { max: 30, timeWindow: "1 minute" });
  const activeUploads = new Set<string>();
  app.addHook("onRequest", async (req, reply) => {
    if (req.method === "GET") return;
    const origin = req.headers.origin;
    if (
      origin &&
      ![
        config.origin ?? "http://localhost:5173",
        "http://127.0.0.1:5173",
        ...(config.origins ?? []),
      ].includes(origin)
    )
      return reply.code(403).send({ error: "Origem não autorizada." });
  });
  async function session(
    token: string | undefined,
  ): Promise<{ db: SupabaseClient; userId: string }> {
    if (!token?.startsWith("Bearer "))
      throw Object.assign(new Error("Entre na sua conta para continuar."), {
        statusCode: 401,
      });
    const jwt = token.slice(7);
    const db = createClient(config.url, config.key, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await db.auth.getUser(jwt);
    if (error || !data.user)
      throw Object.assign(new Error("Sua sessão expirou. Entre novamente."), {
        statusCode: 401,
      });
    return { db, userId: data.user.id };
  }
  async function owned(db: SupabaseClient, id: string) {
    if (!z.string().uuid().safeParse(id).success)
      throw Object.assign(new Error("Projeto inválido."), { statusCode: 400 });
    const { data, error } = await db
      .from("projects")
      .select("data")
      .eq("id", id)
      .single();
    if (error || !data)
      throw Object.assign(new Error("Projeto não encontrado."), {
        statusCode: 404,
      });
    return parseProject(data.data);
  }
  app.get("/api/capabilities", async () => ({
    interpretation: !!config.provider || !!config.chatgpt,
  }));
  app.get("/api/health", async () => ({ ok: true }));
  app.get("/api/chatgpt/status", async (req) => {
    const { userId } = await session(req.headers.authorization);
    return config.chatgpt
      ? config.chatgpt.status(userId)
      : { connected: false, email: null };
  });
  app.get("/api/chatgpt/models", async (req) => {
    const { userId } = await session(req.headers.authorization);
    if (!config.chatgpt) throw new Error("Conexão ChatGPT indisponível.");
    return { models: await config.chatgpt.models(userId) };
  });
  app.post("/api/chatgpt/start", async (req) => {
    const { db, userId } = await session(req.headers.authorization);
    if (!config.chatgpt) throw new Error("Conexão ChatGPT indisponível.");
    const body = z.object({ projectId: z.string().uuid() }).parse(req.body);
    await owned(db, body.projectId);
    const origin = req.headers.origin ?? "http://127.0.0.1:5173";
    return { url: await config.chatgpt.start(userId, origin, body.projectId) };
  });
  app.post("/api/chatgpt/disconnect", async (req) => {
    const { userId } = await session(req.headers.authorization);
    return config.chatgpt
      ? config.chatgpt.disconnect(userId)
      : { revoked: true };
  });
  app.get("/auth/callback", async (req, reply) => {
    if (!config.chatgpt) throw new Error("Conexão indisponível.");
    const query = z.record(z.string(), z.string()).parse(req.query);
    const url = await config.chatgpt.callback(query);
    return reply
      .header("Cache-Control", "no-store")
      .header("Referrer-Policy", "no-referrer")
      .redirect(url);
  });
  app.post<{ Params: { id: string } }>(
    "/api/projects/:id/materials",
    async (req, reply) => {
      const { db, userId } = await session(req.headers.authorization);
      const p = await owned(db, req.params.id);
      if (p.house)
        throw Object.assign(
          new Error(
            "A planta deste projeto já foi confirmada. Crie outro projeto para enviar novos materiais.",
          ),
          { statusCode: 409 },
        );
      if (activeUploads.has(p.id))
        throw Object.assign(
          new Error("Há um envio em andamento para este projeto."),
          { statusCode: 409 },
        );
      activeUploads.add(p.id);
      try {
        const part = await req.file();
        if (!part)
          throw Object.assign(new Error("Escolha uma imagem."), {
            statusCode: 400,
          });
        const raw = await part.toBuffer();
        const field = (key: string) => {
          const f = part.fields[key];
          return f && !Array.isArray(f) && "value" in f ? String(f.value) : "";
        };
        const kind = z.enum(["plan", "photo"]).parse(field("kind"));
        const roomName = z.string().max(80).parse(field("roomName"));
        if (kind === "photo" && !roomName.trim())
          throw new Error("Identifique o cômodo desta foto.");
        const { data: existing, error: listError } = await db.storage
          .from("house-materials")
          .list(`${userId}/${p.id}`, { limit: 100 });
        if (listError) throw listError;
        const stored = existing ?? [];
        if (
          stored.length >= 13 ||
          stored.reduce((sum, f) => sum + Number(f.metadata?.size ?? 0), 0) +
            raw.length >
            60 * 1024 * 1024
        )
          throw new Error(
            "Limite de 13 imagens ou 60 MB por projeto atingido.",
          );
        if (kind === "plan" && p.materials.some((m) => m.kind === "plan"))
          throw new Error("Já existe uma planta neste projeto.");
        const bytes = await normalizeImage(raw);
        const id = crypto.randomUUID(),
          path = `${userId}/${p.id}/${id}.webp`;
        const { error } = await db.storage
          .from("house-materials")
          .upload(path, bytes, { contentType: "image/webp", upsert: false });
        if (error) throw error;
        const material: MaterialRef = {
          id,
          path,
          name: part.filename.slice(0, 120),
          kind,
          roomName,
          size: bytes.length,
        };
        const { data: saved, error: saveError } = await db.rpc("save_project", {
          p_id: p.id,
          p_expected: p.revision,
          p_data: { ...p, materials: [...p.materials, material] },
        });
        if (saveError) {
          await db.storage.from("house-materials").remove([path]);
          throw new Error(
            "Não foi possível vincular a imagem ao projeto. Tente novamente.",
          );
        }
        return { material, project: parseProject(saved) };
      } finally {
        activeUploads.delete(p.id);
      }
    },
  );
  app.post<{ Params: { id: string } }>(
    "/api/projects/:id/interpret",
    async (req, reply) => {
      const { db, userId } = await session(req.headers.authorization);
      const p = await owned(db, req.params.id);
      if (!config.provider && !config.chatgpt)
        return reply.code(503).send({
          error:
            "A conexão OpenAI ainda não foi configurada. Os materiais continuam salvos.",
        });
      if (p.house) throw new Error("A planta já foi confirmada.");
      const { model, ceilingHeight } = z
        .object({
          model: z.string().min(1),
          ceilingHeight: z.number().min(2).max(6),
        })
        .parse(req.body ?? {});
      if (config.chatgpt && !(await config.chatgpt.status(userId)).connected)
        throw new Error("Conecte seu ChatGPT antes de interpretar.");
      if (
        p.interpretationInputs?.model !== model ||
        p.interpretationInputs?.ceilingHeight !== ceilingHeight
      )
        throw new Error("Salve as opções da interpretação antes de continuar.");
      if (
        !p.materials.some((m) => m.kind === "plan") ||
        !p.materials.some((m) => m.kind === "photo")
      )
        throw new Error("Envie planta e fotos antes de interpretar.");
      const { data: existing, error: findError } = await db
        .from("interpretation_jobs")
        .select("*")
        .eq("project_id", p.id)
        .eq("source_revision", p.revision)
        .maybeSingle();
      if (findError) throw findError;
      if (existing?.status === "needs_review")
        return { interpretation: readInterpretation(existing.result) };
      if (
        existing?.status === "running" &&
        Date.parse(existing.lease_until) > Date.now()
      )
        return reply.code(409).send({
          error:
            "A planta já está sendo interpretada. Aguarde e tente consultar novamente.",
        });
      const job =
        existing ??
        (
          await db
            .from("interpretation_jobs")
            .insert({
              project_id: p.id,
              owner_id: userId,
              source_revision: p.revision,
            })
            .select("*")
            .single()
        ).data;
      if (!job) throw new Error("Não foi possível registrar a interpretação.");
      const { data: claimed, error: claimError } = await db
        .from("interpretation_jobs")
        .update({
          status: "running",
          attempts: job.attempts >= 2 ? 1 : job.attempts + 1,
          lease_until: new Date(Date.now() + 125000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", job.id)
        .eq("attempts", job.attempts)
        .select("id")
        .maybeSingle();
      if (claimError || !claimed)
        throw new Error("A interpretação já está em andamento.");
      try {
        const materials = [];
        for (const m of p.materials) {
          if (!m.path.startsWith(`${userId}/${p.id}/`))
            throw new Error("Material não pertence ao projeto.");
          const { data, error } = await db.storage
            .from("house-materials")
            .download(m.path);
          if (error || !data)
            throw new Error(
              "Um material não está mais disponível. Reenvie os arquivos.",
            );
          materials.push({
            bytes: Buffer.from(await data.arrayBuffer()),
            kind: m.kind,
            roomName: m.roomName,
          });
        }
        const result = readInterpretation(
          config.chatgpt
            ? await config.chatgpt.interpret(
                userId,
                model,
                materials,
                AbortSignal.timeout(120000),
                ceilingHeight,
              )
            : await config.provider!(materials, AbortSignal.timeout(120000)),
        );
        const { error } = await db
          .from("interpretation_jobs")
          .update({
            status: "needs_review",
            result,
            error: null,
            lease_until: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", job.id);
        if (error) throw error;
        return { interpretation: result };
      } catch (error) {
        await db
          .from("interpretation_jobs")
          .update({
            status: "failed",
            error:
              error instanceof Error ? error.message : "Falha na interpretação",
            lease_until: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", job.id);
        throw error;
      }
    },
  );
  app.setErrorHandler((error, _req, reply) => {
    const status = (error as { statusCode?: number }).statusCode ?? 400;
    return reply.code(status >= 400 && status < 600 ? status : 400).send({
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível concluir a solicitação.",
    });
  });
  return app;
}
