// The scene editor's maths, in millimetres on the photo's plane (x right, y down, angles clockwise).
// Pure functions over one element at a time; the editor turns pointer pixels into millimetres before calling them.

import type { Pt } from "../ar/homography";
import type { Rect, Reveal, TextElement } from "../experiences/types";

export type Element = TextElement | Reveal;
/** The parts of a three.js typeface file used to measure text: advance widths in font units per em. */
export type Typeface = { resolution: number; glyphs: Record<string, { ha: number }> };
/** A text element's width in mm; measure it from the element's own typeface. */
export type Measure = (t: TextElement) => number;
type Size = { w: number; h: number };

const SNAP_MM = 3; // how close an edge or centre must come before it snaps
const SNAP_DEG = 3; // how close a rotation must come to a 15° step before it snaps
const GAP_MM = 2; // kept between an element pushed off the photo and the photo's edge
const MIN_TAP_MM = 5;

export const isReveal = (e: Element): e is Reveal => "trigger" in e;
const rotationOf = (e: Element) => (isReveal(e) ? (e.rotation ?? 0) : e.rotation);
const alignShare = (t: TextElement) => (t.align === "left" ? 0 : t.align === "center" ? 0.5 : 1);

/** The width of a line of text in mm, from the typeface's glyph advances, as the 3D text is built. */
export function measureText(text: string, size: number, font: Typeface): number {
  const fallback = font.glyphs["?"]?.ha ?? 0;
  return ([...text].reduce((sum, ch) => sum + (font.glyphs[ch]?.ha ?? fallback), 0) * size) / font.resolution;
}

const rotate = ({ x, y }: Pt, deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
};

/** Where an element turns: a text's anchor point, a tap box's centre. */
function pivot(e: Element): Pt {
  return isReveal(e) ? { x: e.trigger.x + e.trigger.w / 2, y: e.trigger.y + e.trigger.h / 2 } : { x: e.x, y: e.y };
}

/** The element's box before rotation, relative to its pivot: [left, top, right, bottom]. */
function localBox(e: Element, measure: Measure): [number, number, number, number] {
  if (isReveal(e)) return [-e.trigger.w / 2, -e.trigger.h / 2, e.trigger.w / 2, e.trigger.h / 2];
  const w = measure(e);
  const a = alignShare(e);
  return [-a * w, -e.size, (1 - a) * w, 0];
}

/** The axis-aligned box an element covers on the plane, after its rotation. */
export function bounds(e: Element, measure: Measure): Rect {
  const [l, t, r, b] = localBox(e, measure);
  const p = pivot(e);
  const pts = [{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }].map((c) => rotate(c, rotationOf(e)));
  const xs = pts.map((c) => p.x + c.x);
  const ys = pts.map((c) => p.y + c.y);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

export function moveBy(e: Element, dx: number, dy: number): Element {
  return isReveal(e) ? { ...e, trigger: { ...e.trigger, x: e.trigger.x + dx, y: e.trigger.y + dy } } : { ...e, x: e.x + dx, y: e.y + dy };
}

/** Turns the element so its top points at the pointer, snapping to 15° steps when within 3°. */
export function rotateTowards(e: Element, pointer: Pt): Element {
  const p = pivot(e);
  const raw = (Math.atan2(pointer.x - p.x, -(pointer.y - p.y)) * 180) / Math.PI;
  const step = Math.round(raw / 15) * 15;
  const rotation = Math.abs(raw - step) <= SNAP_DEG ? step : raw;
  return { ...e, rotation };
}

/**
 * Resizes from the corner `handle` (x, y each -1 for left/top or +1 for right/bottom) to the pointer, keeping the opposite
 * corner fixed. Text keeps its proportions; a tap box changes width and height separately.
 */
export function resizeFrom(e: Element, handle: Pt, pointer: Pt, measure: Measure): Element {
  const p = pivot(e);
  const turn = rotationOf(e);
  const local = rotate({ x: pointer.x - p.x, y: pointer.y - p.y }, -turn);
  const [l, t, r, b] = localBox(e, measure);
  const fixed = { x: handle.x > 0 ? l : r, y: handle.y > 0 ? t : b };
  const toWorld = (c: Pt) => {
    const d = rotate(c, turn);
    return { x: p.x + d.x, y: p.y + d.y };
  };
  if (isReveal(e)) {
    const w = Math.min(500, Math.max(MIN_TAP_MM, (local.x - fixed.x) * handle.x));
    const h = Math.min(500, Math.max(MIN_TAP_MM, (local.y - fixed.y) * handle.y));
    const c = toWorld({ x: fixed.x + (handle.x * w) / 2, y: fixed.y + (handle.y * h) / 2 });
    return { ...e, trigger: { x: c.x - w / 2, y: c.y - h / 2, w, h } };
  }
  const size = Math.min(100, Math.max(1, (local.y - fixed.y) * handle.y));
  const w = (measure(e) / e.size) * size;
  const left = handle.x > 0 ? fixed.x : fixed.x - w;
  const top = handle.y > 0 ? fixed.y : fixed.y - size;
  const anchor = toWorld({ x: left + alignShare(e) * w, y: top + size });
  return { ...e, size, x: anchor.x, y: anchor.y };
}

/** Lines an element's edges and centre up with the photo's and other elements' when they come within 3 mm. */
export function snapMove(e: Element, measure: Measure, photo: Size, others: Element[]): { element: Element; guides: { x?: number; y?: number } } {
  const lines = (r: Rect) => ({ xs: [r.x, r.x + r.w / 2, r.x + r.w], ys: [r.y, r.y + r.h / 2, r.y + r.h] });
  const targets = [{ x: 0, y: 0, w: photo.w, h: photo.h }, ...others.map((o) => bounds(o, measure))].map(lines);
  const own = lines(bounds(e, measure));
  const nearest = (mine: number[], theirs: number[]) => {
    let best: { delta: number; at: number } | undefined;
    for (const a of mine) for (const t of theirs) if (Math.abs(t - a) <= SNAP_MM && (!best || Math.abs(t - a) < Math.abs(best.delta))) best = { delta: t - a, at: t };
    return best;
  };
  const sx = nearest(own.xs, targets.flatMap((t) => t.xs));
  const sy = nearest(own.ys, targets.flatMap((t) => t.ys));
  return { element: moveBy(e, sx?.delta ?? 0, sy?.delta ?? 0), guides: { x: sx?.at, y: sy?.at } };
}

/** Moves an element that covers any of the photo the shortest way off it: the video would hide it there. */
export function keepOffPhoto(e: Element, photo: Size, measure: Measure): Element {
  const b = bounds(e, measure);
  if (!(b.x < photo.w && b.x + b.w > 0 && b.y < photo.h && b.y + b.h > 0)) return e;
  const moves = [
    { dx: -(b.x + b.w) - GAP_MM, dy: 0 },
    { dx: photo.w - b.x + GAP_MM, dy: 0 },
    { dx: 0, dy: -(b.y + b.h) - GAP_MM },
    { dx: 0, dy: photo.h - b.y + GAP_MM },
  ];
  const { dx, dy } = moves.reduce((best, m) => (Math.abs(m.dx + m.dy) < Math.abs(best.dx + best.dy) ? m : best));
  return moveBy(e, dx, dy);
}

/** Keeps an element within half the photo's width and height of it, so the camera shows both at once. */
export function clampToSafe(e: Element, photo: Size, measure: Measure): Element {
  const b = bounds(e, measure);
  const fit = (lo: number, len: number, min: number, max: number) => (lo < min ? min - lo : lo + len > max ? max - (lo + len) : 0);
  return moveBy(e, fit(b.x, b.w, -photo.w / 2, photo.w * 1.5), fit(b.y, b.h, -photo.h / 2, photo.h * 1.5));
}

/** Where an element ends up when dropped: off the photo, then inside the safe boundary. */
export const settle = (e: Element, photo: Size, measure: Measure) => clampToSafe(keepOffPhoto(e, photo, measure), photo, measure);
