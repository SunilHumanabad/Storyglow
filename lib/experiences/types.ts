// The shape of one Storyglow experience. Positions and sizes are millimetres on the photo's plane:
// origin at the photo's top-left corner, x to the right, y down.

import type { FrameGeometry } from "../ar/frame";

export type Rect = { x: number; y: number; w: number; h: number };

/** The 3D text fonts, each a three.js typeface file in public/fonts/. */
export const FONTS = {
  sans: "/fonts/droid_sans_bold.typeface.json",
  serif: "/fonts/droid_serif_bold.typeface.json",
} as const;
export type FontId = keyof typeof FONTS;

/** Bounds the schema enforces and the editor's controls offer. */
export const LIMITS = {
  texts: 20,
  reveals: 10,
  wording: 80,
  label: 24,
  message: 280,
  textSize: [1, 100],
  depth: [0, 50],
  degrees: 360,
  position: 1000, // mm from the photo's corner, either way
} as const;

/** Extruded 3D text standing just off the paper. */
export type TextElement = {
  text: string;
  /** The point the text's baseline is anchored to; `align` says which part of the line sits on it. */
  x: number;
  y: number;
  /** Letter size (the font's em height). */
  size: number;
  /** Colour as #rrggbb. */
  color: string;
  /** How far the letters stand out towards the viewer. */
  depth: number;
  align: "left" | "center" | "right";
  /** Degrees, clockwise as seen on the photo. */
  rotation: number;
  /** Defaults to sans. */
  font?: FontId;
  /** Kept in the experience but not shown to visitors. */
  hidden?: boolean;
};

/** A marked area that shows a hidden message when tapped. */
export type Reveal = {
  trigger: Rect;
  message: string;
  /** What the area says before it is tapped; defaults to "Tap". */
  label?: string;
  /** Degrees, clockwise as seen on the photo, about the area's centre. */
  rotation?: number;
  hidden?: boolean;
};

export type Experience = {
  /** 10 characters of uppercase Crockford base32 (see codes.ts). */
  code: string;
  /** The photo's size and where its QR code is printed. */
  frame: FrameGeometry;
  /** The video always fills the photo; text and reveals sit around it. */
  video: { youtubeId: string };
  texts: TextElement[];
  reveals: Reveal[];
};
