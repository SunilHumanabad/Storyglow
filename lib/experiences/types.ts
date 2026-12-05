// The shape of one Storyglow experience. Positions and sizes are millimetres on the photo's plane:
// origin at the photo's top-left corner, x to the right, y down.

import type { FrameGeometry } from "../ar/frame";

export type Rect = { x: number; y: number; w: number; h: number };

/** Extruded 3D text standing just off the paper. */
export type TextElement = {
  text: string;
  /** The point the text's baseline is anchored to; `align` says which part of the line sits on it. */
  x: number;
  y: number;
  /** Letter size (the font's em height). */
  size: number;
  /** CSS colour. */
  color: string;
  /** How far the letters stand out towards the viewer. */
  depth: number;
  align: "left" | "center" | "right";
  /** Degrees, clockwise as seen on the photo. */
  rotation: number;
};

/** A marked area that shows a hidden message when tapped. */
export type Reveal = { trigger: Rect; message: string };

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
