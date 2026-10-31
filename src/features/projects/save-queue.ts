import type { Project } from "../../domain/project";
export function createSaveQueue(
  writer: (project: Project, expected: number) => Promise<Project>,
) {
  let tail = Promise.resolve();
  let revision: number | undefined;
  let stopped: Error | undefined;
  return {
    save(project: Project): Promise<Project> {
      const snapshot = structuredClone(project);
      const result = tail.then(async () => {
        if (stopped) throw stopped;
        try {
          const saved = await writer(snapshot, revision ?? snapshot.revision);
          revision = saved.revision;
          return saved;
        } catch (error) {
          if (error instanceof Error && error.message.includes("CONFLICT"))
            stopped = error;
          throw error;
        }
      });
      tail = result.then(
        () => {},
        () => {},
      );
      return result;
    },
  };
}
