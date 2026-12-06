import { describe, expect, it } from "vitest";
import { qrBox } from "../../lib/ar/frame";
import { demoExperiences } from "../../lib/experiences/demo";
import { frameFromSetup, PRINT_SIZES, QR_POSITIONS, type FrameSetup } from "../../lib/experiences/frame-setup";

const [inside, beside] = demoExperiences;

describe("frameFromSetup", () => {
  it("gives the QR-on-the-photo demo's geometry for 15×10 cm landscape, bottom-right corner", () => {
    expect(frameFromSetup({ size: "15x10", orientation: "landscape", qr: "bottom-right" })).toEqual(inside.frame);
  });

  it("gives the QR-beside-the-frame demo's geometry for 15×10 cm landscape, beside the frame", () => {
    expect(frameFromSetup({ size: "15x10", orientation: "landscape", qr: "beside" })).toEqual(beside.frame);
  });

  it("swaps the photo's width and height for portrait", () => {
    const { photo } = frameFromSetup({ size: "18x13", orientation: "portrait", qr: "bottom-right" });
    expect(photo).toEqual({ w: 130, h: 180 });
  });

  const corners = ["top-left", "top-right", "bottom-left", "bottom-right"] as const;
  const setups = Object.keys(PRINT_SIZES).flatMap((size) =>
    (["landscape", "portrait"] as const).flatMap((orientation) => corners.map((qr) => ({ size, orientation, qr }) as FrameSetup)),
  );
  it.each(setups.map((s) => [`${s.size} ${s.orientation} ${s.qr}`, s] as const))("keeps the code and its white margin on the print: %s", (_, s) => {
    const frame = frameFromSetup(s);
    const box = qrBox(frame);
    expect(box.x0).toBeGreaterThanOrEqual(0);
    expect(box.y0).toBeGreaterThanOrEqual(0);
    expect(box.x1).toBeLessThanOrEqual(frame.photo.w);
    expect(box.y1).toBeLessThanOrEqual(frame.photo.h);
  });

  it("puts the code on the mat below the photo, centred and clear of it", () => {
    const frame = frameFromSetup({ size: "25x20", orientation: "landscape", qr: "mat" });
    const box = qrBox(frame);
    expect(box.y0).toBeGreaterThan(frame.photo.h);
    expect((box.x0 + box.x1) / 2).toBe(frame.photo.w / 2);
  });

  it("offers a label for every QR position", () => {
    expect(Object.keys(QR_POSITIONS).sort()).toEqual(["beside", "bottom-left", "bottom-right", "mat", "top-left", "top-right"]);
  });
});
