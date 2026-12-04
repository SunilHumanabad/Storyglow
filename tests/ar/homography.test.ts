import { describe, expect, it } from "vitest";
import { apply, cssMatrix3d, homography, poseFromHomography } from "../../lib/ar/homography";
import { pinhole } from "./camera";

const F = 1000;
const W = 1280;
const H = 720;
const project = pinhole({ tiltX: 35, tiltY: 20, dist: 400, dx: -60, dy: -40 }, F, W, H);
const qrCorners = [
  { x: 111, y: 61 },
  { x: 141, y: 61 },
  { x: 141, y: 91 },
  { x: 111, y: 91 },
];
const Hq = homography(qrCorners, qrCorners.map((p) => project(p.x, p.y)));
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe("homography", () => {
  it("maps points far from its four correspondences exactly", () => {
    for (const p of [
      { x: 0, y: 0 },
      { x: 150, y: 0 },
      { x: 150, y: 100 },
      { x: 0, y: 100 },
      { x: 75, y: 50 },
    ]) {
      expect(gap(apply(Hq, p), project(p.x, p.y))).toBeLessThan(1e-6);
    }
  });

  it("produces a CSS matrix3d that applies the same mapping", () => {
    const m = cssMatrix3d(Hq).slice("matrix3d(".length, -1).split(",").map(Number);
    for (const p of [
      { x: 0, y: 0 },
      { x: 150, y: 100 },
      { x: 30, y: 80 },
    ]) {
      const w = m[3] * p.x + m[7] * p.y + m[15];
      const css = { x: (m[0] * p.x + m[4] * p.y + m[12]) / w, y: (m[1] * p.x + m[5] * p.y + m[13]) / w };
      expect(gap(css, apply(Hq, p))).toBeLessThan(1e-6);
    }
  });

  it("recovers a camera pose that reprojects points off the paper", () => {
    const M = poseFromHomography(Hq, F, W / 2, H / 2);
    for (const [X, Y, Z] of [
      [0, 0, 0],
      [150, 100, 0],
      [75, -8, -4],
      [75, -8, -20],
      [0, 100, -30],
    ]) {
      // M maps plane mm into three.js camera space (y up, looking down -z).
      const x = M[0] * X + M[4] * Y + M[8] * Z + M[12];
      const y = M[1] * X + M[5] * Y + M[9] * Z + M[13];
      const z = M[2] * X + M[6] * Y + M[10] * Z + M[14];
      const seen = { x: (F * x) / -z + W / 2, y: (F * -y) / -z + H / 2 };
      expect(gap(seen, project(X, Y, Z))).toBeLessThan(1e-6);
    }
  });
});
