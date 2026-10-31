import type { House, Issue } from "../../domain/project";
import { validateHouse } from "../../domain/geometry";
export function reviewIssues(house: House, providerIssues: Issue[]): Issue[] {
  return [...providerIssues, ...validateHouse(house)];
}
