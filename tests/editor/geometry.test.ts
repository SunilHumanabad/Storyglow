import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  bounds,
  measureText,
  resizeFrom,
  rotateTowards,
  settle,
  snapMove,
  type Element,
  type Typeface,
} from "../../lib/editor/geometry";
import { demoExperiences } from "../../lib/experiences/demo";
import type { Reveal, TextElement } from "../../lib/experiences/types";

const typeface: Typeface = JSON.parse(readFileSync("public/fonts/droid_sans_bold.typeface.json", "utf8"));
const measure = (t: TextElement) => measureText(t.text, t.size, typeface);
const photo = { w: 150, h: 100 };
const text: TextElement = { text: "Hello", x: 75, y: -14, size: 10, color: "#ffffff", depth: 3, align: "center", rotation: 0 };
const reveal: Reveal = { trigger: { x: 160, y: 30, w: 30, h: 20 }, message: "hi" };
const overlapsPhoto = (e: Element) => {
  const b = bounds(e, measure);
  return b.x < photo.w && b.x + b.w > 0 && b.y < photo.h && b.y + b.h > 0;
};

describe("editor geometry", () => {
  it("measures text from the typeface: wider text, wider box", () => {
    expect(measure({ ...text, text: "Hello world" })).toBeGreaterThan(measure(text));
    expect(measureText("Hello", 20, typeface)).toBeCloseTo(2 * measureText("Hello", 10, typeface));
  });

  it("Covers AE5: moves an element dropped on the photo to the nearest place just outside it", () => {
    const dropped = { ...text, y: 12 }; // its box covers the photo's top band
    const placed = settle(dropped, photo, measure) as TextElement;
    expect(overlapsPhoto(placed)).toBe(false);
    expect(placed.x).toBe(dropped.x); // pushed up, the shortest way out
    expect(placed.y).toBeLessThan(0);
  });

  it("stops an element dragged past the safe boundary at the boundary", () => {
    const far = settle({ ...reveal, trigger: { ...reveal.trigger, x: 400 } }, photo, measure) as Reveal;
    const b = bounds(far, measure);
    expect(b.x + b.w).toBeCloseTo(photo.w * 1.5);
  });

  it("leaves the demo layouts exactly where they are", () => {
    for (const d of demoExperiences)
      for (const e of [...d.texts, ...d.reveals]) expect(settle(e, d.frame.photo, measure), d.code).toEqual(e);
  });

  it("snaps an element's centre to the photo's centre line when close, and not when far", () => {
    const near = snapMove({ ...text, x: 76.5 }, measure, photo, []);
    expect((near.element as TextElement).x).toBe(75);
    expect(near.guides.x).toBe(75);
    const far = snapMove({ ...text, x: 85 }, measure, photo, []);
    expect((far.element as TextElement).x).toBe(85);
    expect(far.guides.x).toBeUndefined();
  });

  it("snaps to another element's edge", () => {
    const other: Reveal = { trigger: { x: 160, y: 60, w: 30, h: 20 }, message: "x" };
    const near = snapMove({ ...reveal, trigger: { ...reveal.trigger, x: 161.5 } }, measure, photo, [other]);
    expect((near.element as Reveal).trigger.x).toBe(160);
  });

  it("resizes text from a corner and keeps the opposite corner fixed", () => {
    const before = bounds(text, measure);
    const pointer = { x: before.x + before.w * 2, y: before.y + before.h * 2 }; // drag the bottom-right corner out
    const after = resizeFrom(text, { x: 1, y: 1 }, pointer, measure) as TextElement;
    const box = bounds(after, measure);
    expect(after.size).toBeCloseTo(20);
    expect(box.x).toBeCloseTo(before.x);
    expect(box.y).toBeCloseTo(before.y);
  });

  it("resizes a tap box from a corner and keeps the opposite corner fixed", () => {
    const after = resizeFrom(reveal, { x: -1, y: -1 }, { x: 150, y: 20 }, measure) as Reveal; // top-left corner up and out
    expect(after.trigger).toEqual({ x: 150, y: 20, w: 40, h: 30 });
  });

  it("rotates towards the pointer about the element's pivot, snapping to 15° steps nearby", () => {
    const right = rotateTowards(text, { x: text.x + 50, y: text.y }) as TextElement; // pivot: the text's anchor
    expect(right.rotation).toBe(90);
    const slightly = rotateTowards(text, { x: text.x + 50, y: text.y - 50 * Math.tan((2 * Math.PI) / 180) }) as TextElement;
    expect(slightly.rotation).toBe(90);
    const centre = { x: reveal.trigger.x + 15, y: reveal.trigger.y + 10 };
    expect((rotateTowards(reveal, { x: centre.x, y: centre.y + 40 }) as Reveal).rotation).toBe(180);
    expect((rotateTowards(reveal, { x: centre.x + 40, y: centre.y - 30 }) as Reveal).rotation).toBeCloseTo(53.13, 1);
  });
});
