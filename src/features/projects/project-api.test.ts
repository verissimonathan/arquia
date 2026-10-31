import { it, expect } from "vitest";
import { referenceProject } from "../../domain/reference";
import { createSaveQueue } from "./save-queue";
it("serializesSavesAndNeverWritesOlderRevisionAfterNewer", async () => {
  const revisions: number[] = [];
  const queue = createSaveQueue(async (p, expected) => {
    revisions.push(expected);
    await new Promise((r) => setTimeout(r, 5));
    return { ...p, revision: expected + 1 };
  });
  const p = referenceProject();
  const a = queue.save(p);
  const b = queue.save({ ...p, name: "Updated" });
  await a;
  const result = await b;
  expect(revisions).toEqual([0, 1]);
  expect(result.name).toBe("Updated");
  expect(result.revision).toBe(2);
});
it("conflictStopsPendingSavesUntilReload", async () => {
  let calls = 0;
  const q = createSaveQueue(async () => {
    calls++;
    throw new Error("CONFLICT");
  });
  const p = referenceProject();
  await expect(q.save(p)).rejects.toThrow("CONFLICT");
  await expect(q.save(p)).rejects.toThrow("CONFLICT");
  expect(calls).toBe(1);
});
