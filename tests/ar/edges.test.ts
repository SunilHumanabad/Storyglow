import { describe, expect, it } from "vitest";
import { captureSignatures, snapToEdges } from "../../lib/ar/edges";
import { photoCorners, qrCorners, type FrameGeometry } from "../../lib/ar/frame";
import { apply, homography, invert, type Mat3, type Pt } from "../../lib/ar/homography";
import { pinhole } from "./camera";
import { defaultLook, render, type Look } from "./synthetic-image";

// A 960 × 540 detection image of a 150 × 100 mm photo, seen at 30° / 15° from 30 cm.
const W = 960;
const H = 540;
const F = W / 2 / Math.tan(Math.PI / 6); // 60° horizontal field of view
const project = pinhole({ tiltX: 30, tiltY: 15, dist: 300 }, F, W, H);

const cornerFrame: FrameGeometry = { photo: { w: 150, h: 100 }, qr: { x: 111, y: 61, size: 30 }, quiet: 5 };

const truthFor = (frame: FrameGeometry): Mat3 =>
  homography(
    photoCorners(frame),
    photoCorners(frame).map((p) => project(p.x, p.y)),
  );
const worstCornerError = (frame: FrameGeometry, Hs: Mat3, Ht: Mat3) =>
  Math.max(...photoCorners(frame).map((p) => Math.hypot(apply(Hs, p).x - apply(Ht, p).x, apply(Hs, p).y - apply(Ht, p).y)));
/** A homography whose photo corners are pushed by the given pixel offsets. */
const nudged = (frame: FrameGeometry, Ht: Mat3, offsets: Pt[]): Mat3 =>
  homography(
    photoCorners(frame),
    photoCorners(frame).map((p, i) => ({ x: apply(Ht, p).x + offsets[i].x, y: apply(Ht, p).y + offsets[i].y })),
  );
/** A homography for the photo rectangle grown by `mm` on every side: the prediction sits between photo edge and frame edge. */
const grownBy = (frame: FrameGeometry, mm: number): Mat3 => {
  const { w, h } = frame.photo;
  const grown = [
    { x: -mm, y: -mm },
    { x: w + mm, y: -mm },
    { x: w + mm, y: h + mm },
    { x: -mm, y: h + mm },
  ];
  return homography(photoCorners(frame), grown.map((p) => project(p.x, p.y)));
};

describe("snapToEdges", () => {
  it("lands on the photo's corners from a first estimate 12 px off", () => {
    const Ht = truthFor(cornerFrame);
    const img = render(Ht, W, H, cornerFrame);
    const H0 = nudged(cornerFrame, Ht, [
      { x: 12, y: -8 },
      { x: -10, y: 9 },
      { x: 6, y: 12 },
      { x: -12, y: -5 },
    ]);
    const qrImg = qrCorners(cornerFrame).map((p) => apply(Ht, p));
    const snap = snapToEdges(img, H0, cornerFrame, qrImg);
    expect("H" in snap ? worstCornerError(cornerFrame, snap.H, Ht) : snap.fail).toBeLessThan(0.5);
  });

  it("takes a dark photo edge against a dark frame, not the frame's outer edge", () => {
    // The spike's test sheet: a dark blue bottom (65 against the frame's 46), weaker than the frame's outer edge
    // against the wall, and a darker hill (41) whose lower boundary is a line 8 mm inside the bottom edge.
    const look: Look = {
      ...defaultLook,
      photo: (x, y) => (y > 62 && y < 92 && x > 8 && x < 68 ? 41 : y > 75 ? 65 : defaultLook.photo(x, y)),
    };
    const Ht = truthFor(cornerFrame);
    const img = render(Ht, W, H, cornerFrame, look);
    const qrImg = qrCorners(cornerFrame).map((p) => apply(Ht, p));
    const H0 = nudged(cornerFrame, Ht, [
      { x: 6, y: 6 },
      { x: -6, y: 6 },
      { x: -6, y: -6 },
      { x: 6, y: -6 },
    ]);
    const snap = snapToEdges(img, H0, cornerFrame, qrImg);
    expect("H" in snap ? worstCornerError(cornerFrame, snap.H, Ht) : snap.fail).toBeLessThan(1);
  });

  it("uses recorded edge signatures to reject the frame's outer edge when the prediction drifts towards it", () => {
    const Ht = truthFor(cornerFrame);
    const img = render(Ht, W, H, cornerFrame);
    const sigs = captureSignatures(img, Ht, cornerFrame);
    const drifted = grownBy(cornerFrame, 6); // 6 mm out: nearer the frame's outer edge (10 mm) than the photo's
    const without = snapToEdges(img, drifted, cornerFrame, null);
    const withSigs = snapToEdges(img, drifted, cornerFrame, null, { sigs });
    expect("H" in without && worstCornerError(cornerFrame, without.H, Ht) < 5).toBe(false);
    expect("H" in withSigs ? worstCornerError(cornerFrame, withSigs.H, Ht) : withSigs.fail).toBeLessThan(1);
  });

  it("ignores the photo edges next to a QR code in the bottom-left corner", () => {
    const frame: FrameGeometry = { photo: { w: 150, h: 100 }, qr: { x: 9, y: 61, size: 30 }, quiet: 5 };
    const Ht = truthFor(frame);
    const img = render(Ht, W, H, frame);
    const snap = snapToEdges(img, Ht, frame, qrCorners(frame).map((p) => apply(Ht, p)));
    expect("H" in snap).toBe(true);
    const G = invert(Ht);
    const plane = snap.points.map((e) => apply(G, e.p));
    const zone = { x0: 4, x1: 44, y0: 56, y1: 96 }; // QR box plus its quiet zone
    expect(plane.filter((q) => Math.abs(q.y - 100) < 2 && q.x > zone.x0 && q.x < zone.x1)).toEqual([]);
    expect(plane.filter((q) => Math.abs(q.x) < 2 && q.y > zone.y0 && q.y < zone.y1)).toEqual([]);
  });

  it("keeps every photo edge when the QR code sits beside the frame", () => {
    const frame: FrameGeometry = { photo: { w: 150, h: 100 }, qr: { x: 173, y: 35, size: 30 }, quiet: 5 };
    const Ht = truthFor(frame);
    const img = render(Ht, W, H, frame);
    const snap = snapToEdges(img, Ht, frame, qrCorners(frame).map((p) => apply(Ht, p)));
    expect("H" in snap ? worstCornerError(frame, snap.H, Ht) : snap.fail).toBeLessThan(1);
    const G = invert(Ht);
    const rightEdgeBesideQr = snap.points.map((e) => apply(G, e.p)).filter((q) => Math.abs(q.x - 150) < 2 && q.y > 30 && q.y < 70);
    expect(rightEdgeBesideQr.length).toBeGreaterThan(0);
  });

  it.each([
    ["inside the photo", cornerFrame],
    ["beside the frame", { photo: { w: 150, h: 100 }, qr: { x: 173, y: 35, size: 30 }, quiet: 5 }],
  ] as const)("finds the photo from the QR code alone, with jsQR's corner error, when the QR code is %s", (_, frame) => {
    const Ht = truthFor(frame);
    const img = render(Ht, W, H, frame);
    const jitter = [
      { x: 1, y: -0.5 },
      { x: -0.8, y: 0.6 },
      { x: 0.7, y: 1 },
      { x: -1, y: -0.7 },
    ]; // about what jsQR measured on the synthetic camera
    const qrImg = qrCorners(frame).map((p, i) => ({ x: apply(Ht, p).x + jitter[i].x, y: apply(Ht, p).y + jitter[i].y }));
    const snap = snapToEdges(img, homography(qrCorners(frame), qrImg), frame, qrImg);
    expect("H" in snap ? worstCornerError(frame, snap.H, Ht) : snap.fail).toBeLessThan(1);
  });

  it("tracks with three edges and the QR code, but needs all four edges without it", () => {
    const look: Look = { ...defaultLook, border: 14, photo: (x, y) => (y < 25 ? 46 : defaultLook.photo(x, y)) };
    const Ht = truthFor(cornerFrame);
    const img = render(Ht, W, H, cornerFrame, look);
    const withQr = snapToEdges(img, Ht, cornerFrame, qrCorners(cornerFrame).map((p) => apply(Ht, p)));
    expect("H" in withQr ? worstCornerError(cornerFrame, withQr.H, Ht) : withQr.fail).toBeLessThan(1);
    const edgesOnly = snapToEdges(img, Ht, cornerFrame, null);
    expect("fail" in edgesOnly ? edgesOnly.fail : "tracked").toContain("top");
  });
});
