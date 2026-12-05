import { describe, expect, it } from "vitest";
import type { Image } from "../../lib/ar/edges";
import { photoCorners, qrCorners } from "../../lib/ar/frame";
import { apply, homography, type Mat3 } from "../../lib/ar/homography";
import { initialTracker, step, type TrackerState } from "../../lib/ar/tracker";
import { qrPayload } from "../../lib/experiences/codes";
import { demoExperiences } from "../../lib/experiences/demo";
import { pinhole, type Pose } from "./camera";
import { render } from "./synthetic-image";

// A 960 × 540 detection image with a 60° horizontal field of view; the demo whose QR code sits inside the photo.
const W = 960;
const H = 540;
const F = W / 2 / Math.tan(Math.PI / 6);
const [exp, other] = demoExperiences;
const { frame } = exp;

const truth = (pose: Pose): Mat3 => {
  const project = pinhole(pose, F, W, H);
  return homography(photoCorners(frame), photoCorners(frame).map((p) => project(p.x, p.y)));
};
const qrRead = (Ht: Mat3, code = exp.code) => ({ payload: qrPayload(code), corners: qrCorners(frame).map((p) => apply(Ht, p)) });
const cornerError = (s: TrackerState, Ht: Mat3) =>
  Math.max(...photoCorners(frame).map((p, i) => Math.hypot(s.corners![i].x - apply(Ht, p).x, s.corners![i].y - apply(Ht, p).y)));
const wall: Image = { w: W, h: H, data: new Uint8ClampedArray(W * H * 4).fill(110) }; // the photo out of view

const near: Pose = { tiltX: 30, tiltY: 15, dist: 300 };
const Hn = truth(near);
const nearImg = render(Hn, W, H, frame, undefined, 2);
const locked = step(initialTracker, nearImg, qrRead(Hn), exp, 0);

describe("tracker", () => {
  it("starts tracking when this experience's code is read and the edges agree", () => {
    expect(initialTracker.phase).toBe("searching");
    expect(locked.phase).toBe("tracking");
    expect(cornerError(locked, Hn)).toBeLessThan(1);
  });

  it("does not track another Storyglow frame, and reports its code", () => {
    const s = step(initialTracker, nearImg, qrRead(Hn, other.code), exp, 0);
    expect(s.phase).toBe("searching");
    expect(s.corners).toBeNull();
    expect(s.wrongCode).toBe(other.code);
  });

  it("drops another frame's code once this photo is tracked", () => {
    const seen = step(initialTracker, nearImg, qrRead(Hn, other.code), exp, 0);
    const s = step(seen, nearImg, qrRead(Hn), exp, 33);
    expect(seen.wrongCode).toBe(other.code);
    expect(s.phase).toBe("tracking");
    expect(s.wrongCode).toBeNull();
  });

  it("smooths the photo's position: a sudden jump moves the content only part of the way", () => {
    const Hs = truth({ ...near, dx: 4 });
    const s = step(locked, render(Hs, W, H, frame, undefined, 2), null, exp, 33);
    const [was, now, target] = [locked.corners![0], s.corners![0], apply(Hs, { x: 0, y: 0 })];
    const share = Math.hypot(now.x - was.x, now.y - was.y) / Math.hypot(target.x - was.x, target.y - was.y);
    expect(share).toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.8);
  });

  it("does not record the edges' look from a loose fit", () => {
    const noisy = render(Hn, W, H, frame, undefined, 2);
    let seed = 1;
    for (let k = 0; k < noisy.data.length; k += 4) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      noisy.data[k] = noisy.data[k + 1] = noisy.data[k + 2] = noisy.data[k] + ((seed / 2147483648) * 2 - 1) * 120;
    }
    const s = step(initialTracker, noisy, qrRead(Hn), exp, 0);
    expect(s.phase).toBe("tracking");
    expect(Number(s.debug.edges.match(/([\d.]+) mm rms/)![1])).toBeGreaterThanOrEqual(0.15);
    expect(s.sigs).toBeNull();
  });

  it("ignores a QR code that is not a Storyglow address", () => {
    const s = step(initialTracker, nearImg, { ...qrRead(Hn), payload: `https://example.com/x/${exp.code}` }, exp, 0);
    expect(s.phase).toBe("searching");
    expect(s.wrongCode).toBeNull();
  });

  it("keeps tracking by the edges while stepping back from 30 cm to 75 cm, after the code becomes unreadable", { timeout: 30_000 }, () => {
    let s = initialTracker;
    let Ht = Hn;
    const moving = 20; // 2 s at 10 frames a second, then half a second standing still
    for (let i = 0; i <= moving + 5; i++) {
      Ht = truth({ ...near, dist: 300 + 450 * Math.min(1, i / moving) });
      s = step(s, render(Ht, W, H, frame, undefined, 2), i < 3 ? qrRead(Ht) : null, exp, i * 100);
      expect(s.phase, `frame ${i}`).toBe("tracking");
    }
    expect(cornerError(s, Ht)).toBeLessThan(3);
  });

  it("follows a photo sliding across the view faster than the edge search reaches, from its motion", { timeout: 30_000 }, () => {
    let s = initialTracker;
    for (let i = 0; i <= 8; i++) {
      const Ht = truth({ ...near, dx: -60 + 12 * i }); // about 33 px a frame
      s = step(s, render(Ht, W, H, frame, undefined, 2), i < 2 ? qrRead(Ht) : null, exp, i * 100);
      expect(s.phase, `frame ${i}`).toBe("tracking");
    }
  });

  it("re-finds a photo that comes back a little farther away by its recorded edges, not the frame's outer edge", () => {
    const Hf = truth({ ...near, dist: 330 }); // the old position lies between the photo's edge and the frame's outer edge
    const s = step(step(locked, wall, null, exp, 500), render(Hf, W, H, frame, undefined, 2), null, exp, 600);
    expect(s.phase).toBe("tracking");
    expect(cornerError(s, Hf)).toBeLessThan(1);
  });

  it("holds the photo's place, docks the video, and re-attaches when the photo is found", () => {
    let s = locked;
    const at = (t: number, img = wall) => (s = step(s, img, null, exp, t)).phase;
    expect(at(300)).toBe("tracking");
    expect(at(400)).toBe("holding");
    expect(at(1400)).toBe("holding");
    expect(at(1500)).toBe("docked");
    expect(at(2000, nearImg)).toBe("tracking");
    expect(cornerError(s, Hn)).toBeLessThan(1);
  });

  it("stops looking for the edges after 8 s without the photo, but keeps reading the QR code", () => {
    let s = step(locked, wall, null, exp, 1500);
    expect(s.phase).toBe("docked");
    s = step(s, nearImg, null, exp, 8000); // the photo is back where it was, too late for the edge search
    expect(s.phase).toBe("docked");
    expect(s.qrDue).toBe(true);
    s = step(s, nearImg, qrRead(Hn), exp, 8033);
    expect(s.phase).toBe("tracking");
  });

  it("reads the QR code on every 10th frame only while the edges hold the lock", () => {
    let s = locked;
    const due: boolean[] = [];
    for (let i = 1; i <= 30; i++) {
      s = step(s, nearImg, null, exp, i * 33);
      expect(s.phase).toBe("tracking");
      due.push(s.qrDue);
    }
    expect(due.filter(Boolean)).toHaveLength(3);
  });

  it("reads the QR code on every frame until a lock it agrees with has recorded the edges' look", () => {
    const untrusted = { ...locked, sigs: null }; // the first lock's fit was too loose to record the edges
    const s = step(untrusted, nearImg, null, exp, 33);
    expect(s.phase).toBe("tracking");
    expect(s.qrDue).toBe(true);
  });
});
