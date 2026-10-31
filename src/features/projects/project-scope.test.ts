import { it, expect } from "vitest";
import { createProjectScope } from "./project-scope";
it("lateSaveCannotMarkAnotherProjectAsRemote", async () => {
  const scope = createProjectScope("a");
  let resolve!: (v: string) => void;
  let saved = "";
  const pending = scope.run(
    () =>
      new Promise<string>((r) => {
        resolve = r;
      }),
    (value) => {
      saved = value;
    },
  );
  scope.reset("b");
  resolve("a");
  expect((await pending).current).toBe(false);
  expect(saved).toBe("");
  await scope.run(
    async () => "b",
    (value) => {
      saved = value;
    },
  );
  expect(saved).toBe("b");
});
it("lateInterpretationCannotAttachAfterSwitchingAwayAndBack", async () => {
  const scope = createProjectScope("a");
  let resolve!: (v: string) => void;
  let house: string | null = null;
  const pending = scope.run(
    () =>
      new Promise<string>((r) => {
        resolve = r;
      }),
    (value) => {
      house = value;
    },
  );
  scope.reset("demo");
  scope.reset("a");
  resolve("old-house");
  await pending;
  expect(house).toBeNull();
});
