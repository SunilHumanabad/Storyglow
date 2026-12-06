// The one check on experience bodies at every trust boundary (draft saves, publishing, setup, the demo seed).
// Bounds keep anything the viewer renders sane: millimetres on the photo's plane, short text, #rrggbb colours.

import { z } from "zod";
import { FONTS, type Experience, type FontId } from "./types";

/** An experience as stored: everything except the code, which only the database column holds. */
export type ExperienceBody = Omit<Experience, "code">;

const mm = z.number().min(-1000).max(1000);
const size = (min: number, max: number) => z.number().min(min).max(max);
const degrees = z.number().min(-360).max(360);

const rect = z.strictObject({ x: mm, y: mm, w: size(1, 500), h: size(1, 500) });

const text = z.strictObject({
  text: z.string().min(1).max(80),
  x: mm,
  y: mm,
  size: size(1, 100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  depth: size(0, 50),
  align: z.enum(["left", "center", "right"]),
  rotation: degrees,
  font: z.enum(Object.keys(FONTS) as [FontId, ...FontId[]]).optional(),
  hidden: z.boolean().optional(),
});

const reveal = z.strictObject({
  trigger: rect,
  message: z.string().min(1).max(280),
  label: z.string().min(1).max(24).optional(),
  rotation: degrees.optional(),
  hidden: z.boolean().optional(),
});

export const experienceBodySchema: z.ZodType<ExperienceBody> = z.strictObject({
  frame: z.strictObject({
    photo: z.strictObject({ w: size(1, 1000), h: size(1, 1000) }),
    qr: z.strictObject({ x: mm, y: mm, size: size(5, 200) }),
    quiet: size(0, 50),
  }),
  video: z.strictObject({ youtubeId: z.string().regex(/^[\w-]{11}$/) }),
  texts: z.array(text).max(20),
  reveals: z.array(reveal).max(10),
});
