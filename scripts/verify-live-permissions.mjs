import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { referenceProject } from "../src/domain/reference.ts";

// Dedicated temporary test account only. Never use a real user's credentials.
const email = process.env.ARQUIA_TEST_EMAIL;
const password = process.env.ARQUIA_TEST_PASSWORD;
assert(
  email?.startsWith("arquia-rls-") && password,
  "Temporary test credentials required",
);
const db = createClient(
  "https://coyilfswxjgeatqyaath.supabase.co",
  "sb_publishable_9DjnQqELAC58n23Xn3BBLQ_k_P2q_s7",
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const { data: login, error: loginError } = await db.auth.signInWithPassword({
  email,
  password,
});
assert.ifError(loginError);
assert(login.session && login.user);
const origin = "https://arquia-two.vercel.app";
const projectId = crypto.randomUUID();
const uploaded = [];
try {
  let project = {
    ...referenceProject(),
    id: projectId,
    name: "Temporary RLS verification",
    isDemo: false,
    house: null,
    furniture: [],
    materials: [],
  };
  const saved = await db.rpc("save_project", {
    p_id: project.id,
    p_expected: -1,
    p_data: project,
  });
  assert.ifError(saved.error);
  project = saved.data;
  console.log("PASS: authenticated project creation");
  const image = await sharp({
    create: { width: 32, height: 32, channels: 3, background: "#eeeeee" },
  })
    .webp()
    .toBuffer();
  for (const kind of ["plan", "photo"]) {
    const body = new FormData();
    body.append("kind", kind);
    body.append("roomName", kind === "photo" ? "Sala" : "");
    body.append(
      "file",
      new Blob([image], { type: "image/webp" }),
      kind + ".webp",
    );
    const response = await fetch(
      origin + "/api/projects/" + projectId + "/materials",
      {
        method: "POST",
        headers: {
          authorization: "Bearer " + login.session.access_token,
          origin,
        },
        body,
      },
    );
    const result = await response.json();
    assert.equal(response.status, 200, result.error);
    uploaded.push(result.material.path);
    project = result.project;
  }
  assert.equal(project.materials.length, 2);
  console.log("PASS: production API accepts floor plan and room photo");
  const listed = await db.storage
    .from("house-materials")
    .list(login.user.id + "/" + projectId);
  assert.ifError(listed.error);
  assert.equal(listed.data.length, 2);
  const downloaded = await db.storage
    .from("house-materials")
    .download(uploaded[0]);
  assert.ifError(downloaded.error);
  assert(downloaded.data.size > 0);
  console.log("PASS: private file list and download");
  project = {
    ...project,
    house: referenceProject().house,
    furniture: referenceProject().furniture,
  };
  const decorated = await db.rpc("save_project", {
    p_id: project.id,
    p_expected: project.revision,
    p_data: project,
  });
  assert.ifError(decorated.error);
  project = decorated.data;
  const tour = await db.rpc("confirm_tour", {
    p_project: projectId,
    p_expected: project.revision,
  });
  assert.ifError(tour.error);
  assert.equal(tour.data.furniture.length, project.furniture.length);
  const reloaded = await db
    .from("projects")
    .select("data")
    .eq("id", projectId)
    .single();
  assert.ifError(reloaded.error);
  assert.equal(reloaded.data.data.materials.length, 2);
  const tours = await db
    .from("tours")
    .select("snapshot")
    .eq("project_id", projectId);
  assert.ifError(tours.error);
  assert.equal(tours.data.length, 1);
  console.log(
    "PASS: furniture save, tour confirmation and authenticated reload",
  );
  const job = await db
    .from("interpretation_jobs")
    .insert({
      project_id: projectId,
      owner_id: login.user.id,
      source_revision: project.revision,
    })
    .select("id")
    .single();
  assert.ifError(job.error);
  const updated = await db
    .from("interpretation_jobs")
    .update({ status: "failed", error: "Synthetic permission test" })
    .eq("id", job.data.id)
    .select("id");
  assert.ifError(updated.error);
  assert.equal(updated.data.length, 1);
  console.log("PASS: interpretation job creation and update (no LLM invoked)");
} finally {
  if (uploaded.length) {
    const removed = await db.storage.from("house-materials").remove(uploaded);
    assert.ifError(removed.error);
    assert.equal(removed.data.length, uploaded.length);
    const remaining = await db.storage
      .from("house-materials")
      .list(login.user.id + "/" + projectId);
    assert.ifError(remaining.error);
    assert.equal(remaining.data.length, 0);
    console.log("PASS: owner can remove private test files");
  }
  await db.auth.signOut();
}
