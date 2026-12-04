import { describe, expect, it } from "vitest";
import { normalizeCode } from "../../lib/experiences/codes";
import { demoExperiences } from "../../lib/experiences/demo";
import type { Rect, TextElement } from "../../lib/experiences/types";

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Roughly where a text element lands: 0.8 × size wide per character, one size tall above its anchor, turned by its rotation. */
function textBox(t: TextElement): Rect {
  const w = t.text.length * t.size * 0.8;
  const left = t.align === "left" ? 0 : t.align === "center" ? -w / 2 : -w;
  const a = (t.rotation * Math.PI) / 180;
  const pts = [
    [left, -t.size],
    [left + w, -t.size],
    [left + w, 0],
    [left, 0],
  ].map(([u, v]) => ({ x: t.x + u * Math.cos(a) - v * Math.sin(a), y: t.y + u * Math.sin(a) + v * Math.cos(a) }));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

describe("demo experiences", () => {
  it("each have a unique, valid code and a well-formed YouTube ID", () => {
    const codes = demoExperiences.map((e) => e.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const e of demoExperiences) {
      expect(normalizeCode(e.code)).toBe(e.code);
      expect(e.video.youtubeId).toMatch(/^[\w-]{11}$/);
    }
  });

  it.each(demoExperiences.map((e) => [e.code, e] as const))("%s keeps text, reveals and the QR code off the video", (_, e) => {
    const video = e.video.rect;
    for (const t of e.texts) expect(overlaps(textBox(t), video), t.text).toBe(false);
    for (const r of e.reveals) expect(overlaps(r.trigger, video), r.message).toBe(false);
    const { qr, quiet } = e.frame;
    const qrBox = { x: qr.x - quiet, y: qr.y - quiet, w: qr.size + 2 * quiet, h: qr.size + 2 * quiet };
    expect(overlaps(qrBox, video)).toBe(false);
  });
});
