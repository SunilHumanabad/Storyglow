import type { ExperienceStatus } from "@/lib/experiences/store";

/** How the list and the editor name an experience's publish state. */
export const STATUS: Record<ExperienceStatus, string> = {
  unpublished: "Not published",
  published: "Published",
  changed: "Changes not published",
};
