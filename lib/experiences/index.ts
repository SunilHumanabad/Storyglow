import { normalizeCode } from "./codes";
import { demoExperiences } from "./demo";
import type { Experience } from "./types";

/** The experience with this code, ignoring letter case. */
export function findExperience(code: string): Experience | undefined {
  const canonical = normalizeCode(code);
  return demoExperiences.find((e) => e.code === canonical);
}

/** Every experience's code, for prerendering their pages. */
export const allCodes = () => demoExperiences.map((e) => e.code);
