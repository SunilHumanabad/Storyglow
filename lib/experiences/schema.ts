// The one check on experience bodies at every trust boundary (draft saves, publishing, setup, the demo seed).
// Bounds keep anything the viewer renders sane: millimetres on the photo's plane, short text, #rrggbb colours.

import { z } from "zod";
import { PRINT_SIZES, QR_POSITIONS, type FrameSetup } from "./frame-setup";
import { FONTS, LIMITS, type Experience } from "./types";

/** An experience as stored: everything except the code, which only the database column holds, plus the frame setup its geometry came from. */
export type ExperienceBody = Omit<Experience, "code"> & { setup: FrameSetup };

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const mm = z.number().min(-LIMITS.position).max(LIMITS.position);
const size = (min: number, max: number) => z.number().min(min).max(max);
const degrees = z.number().min(-LIMITS.degrees).max(LIMITS.degrees);

const rect = z.strictObject({ x: mm, y: mm, w: size(1, 500), h: size(1, 500) });

const text = z.strictObject({
  text: z.string().min(1).max(LIMITS.wording),
  x: mm,
  y: mm,
  size: size(...LIMITS.textSize),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  depth: size(...LIMITS.depth),
  align: z.enum(["left", "center", "right"]),
  rotation: degrees,
  font: z.enum(keys(FONTS)).optional(),
  hidden: z.boolean().optional(),
});

const reveal = z.strictObject({
  trigger: rect,
  message: z.string().min(1).max(LIMITS.message),
  label: z.string().min(1).max(LIMITS.label).optional(),
  rotation: degrees.optional(),
  hidden: z.boolean().optional(),
});

/** What the viewer shows for a stored body: everything but the frame setup, which only the editor needs. */
export const toViewer = (code: string, { frame, video, texts, reveals }: ExperienceBody): Experience => ({ code, frame, video, texts, reveals });

export const experienceBodySchema: z.ZodType<ExperienceBody> = z.strictObject({
  setup: z.strictObject({
    size: z.enum(keys(PRINT_SIZES)),
    orientation: z.enum(["landscape", "portrait"]),
    qr: z.enum(keys(QR_POSITIONS)),
  }),
  frame: z.strictObject({
    photo: z.strictObject({ w: size(1, 1000), h: size(1, 1000) }),
    qr: z.strictObject({ x: mm, y: mm, size: size(5, 200) }),
    quiet: size(0, 50),
  }),
  video: z.strictObject({ youtubeId: z.string().regex(/^[\w-]{11}$/) }),
  texts: z.array(text).max(LIMITS.texts),
  reveals: z.array(reveal).max(LIMITS.reveals),
});
