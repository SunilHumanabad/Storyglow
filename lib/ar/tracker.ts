// Decides, one camera frame at a time, what the viewer is tracking and where the photo is. The QR code finds the
// photo once; after that its printed edges track it, from further away and with the code out of sight. A pure
// function of (previous state, frame measurements, time), so tests can drive it without a browser.
// Positions are pixels of the detection image the caller measured.

import { codeFromUrl } from "../experiences/codes";
import type { Experience } from "../experiences/types";
import { captureSignatures, snapToEdges, type EdgePoint, type Image, type Signatures } from "./edges";
import { photoCorners, qrCorners } from "./frame";
import { apply, homography, type Mat3, type Pt } from "./homography";

const HOLD_MS = 400; // a good measurement within this long counts as tracking
const DOCK_MS = 1500; // lost this long: the video docks on screen and keeps playing
const REFIND_MS = 8000; // look for the photo's edges around where it was lost for this long; then only the QR code
const QR_EVERY = 10; // once the edges hold the lock and their look is recorded, read the QR code (slow) every 10th frame
const FOLLOW = 0.6; // smoothing: 1 uses each measurement as is; lower is steadier but lags
const TRUSTED_MM = 0.15; // QR code and edges agree this closely: record what the edges look like

export type Phase = "searching" | "tracking" | "holding" | "docked";

/** A QR code read in this frame: its text and corners (top-left, top-right, bottom-right, bottom-left). */
export type QrRead = { payload: string; corners: Pt[] };

export type TrackerState = {
  phase: Phase;
  /** The photo's corners (top-left, top-right, bottom-right, bottom-left), smoothed; null until it is first found. */
  corners: Pt[] | null;
  /** Another Storyglow frame's code, seen while this photo was not being tracked; the page links to it. */
  wrongCode: string | null;
  /** Whether to read the QR code in the next frame. */
  qrDue: boolean;
  /** For the debug panel: where this frame's position came from, the edge fit, and the edge samples. */
  debug: { source: string; edges: string; points: EdgePoint[] };
  frameNo: number;
  lastSeen: number; // time of the last good measurement
  lastH: Mat3 | null; // the last measured photo plane (mm) to image (px) homography
  history: { t: number; c: Pt[] }[]; // the last two measured photo corners, for motion prediction
  sigs: Signatures | null; // what the photo's edges look like, recorded at a trusted lock
};

export const initialTracker: TrackerState = {
  phase: "searching",
  corners: null,
  wrongCode: null,
  qrDue: true,
  debug: { source: "", edges: "–", points: [] },
  frameNo: 0,
  lastSeen: -Infinity,
  lastH: null,
  history: [],
  sigs: null,
};

type ExperienceFrame = Pick<Experience, "code" | "frame">;

/** Where the photo should be now, from its last two measured positions (constant velocity). */
function predict(s: TrackerState, now: number, photo: Pt[]): Mat3 | null {
  if (s.history.length < 2) return s.lastH;
  const [a, b] = s.history;
  const f = Math.min(2, (now - b.t) / Math.max(1, b.t - a.t));
  return homography(photo, b.c.map((p, i) => ({ x: p.x + (p.x - a.c[i].x) * f, y: p.y + (p.y - a.c[i].y) * f })));
}

export function step(prev: TrackerState, img: Image, qr: QrRead | null, exp: ExperienceFrame, now: number): TrackerState {
  const { frame } = exp;
  const photo = photoCorners(frame);
  const code = qr && codeFromUrl(qr.payload);
  const ours = code === exp.code ? qr : null; // another frame's code never anchors this page
  const unseen = now - prev.lastSeen;

  // 1. Measure: the QR code gives a first estimate; the photo's edges refine it, or replace it when the code is
  // out of sight (predicted from the photo's motion, or searched for around where it was lost).
  let H: Mat3 | null = ours && homography(qrCorners(frame), ours.corners);
  let source = ours ? "QR" : "";
  let edges = "–";
  let points: EdgePoint[] = [];
  let edgeLocked = false;
  let sigs = prev.sigs;
  const H0 = H ?? (prev.lastH && unseen < REFIND_MS ? (unseen < HOLD_MS ? predict(prev, now, photo) : prev.lastH) : null);
  if (H0) {
    const snap = snapToEdges(img, H0, frame, ours?.corners ?? null, { sigs, wide: !H && unseen >= HOLD_MS });
    points = snap.points;
    if ("H" in snap) {
      H = snap.H;
      edgeLocked = true;
      if (ours && snap.rmsMm < TRUSTED_MM) sigs = captureSignatures(img, snap.H, frame);
      source = ours ? "QR + edges" : "edges";
      edges = `${snap.inliers}/${snap.total} points, ${snap.rmsMm.toFixed(2)} mm rms`;
    } else {
      edges = `rejected (${snap.fail})`;
    }
  }

  const frameNo = prev.frameNo + 1;
  const debug = { source, edges, points };
  const wrongCode = H ? null : code && code !== exp.code ? code : prev.wrongCode;
  if (!H) {
    const phase = !prev.corners ? "searching" : unseen < HOLD_MS ? "tracking" : unseen < DOCK_MS ? "holding" : "docked";
    return { ...prev, phase, wrongCode, qrDue: true, debug, frameNo, sigs };
  }

  // 2. Smooth the measured corners while the measurements are continuous.
  const raw = photo.map((p) => apply(H, p));
  const fresh = unseen < HOLD_MS;
  const corners =
    prev.corners && fresh ? prev.corners.map((p, i) => ({ x: p.x + (raw[i].x - p.x) * FOLLOW, y: p.y + (raw[i].y - p.y) * FOLLOW })) : raw;
  return {
    phase: "tracking",
    corners,
    wrongCode,
    // Until then, every frame: a step back right after the scan needs the edges' look, which needs the QR code.
    qrDue: !edgeLocked || !sigs || (frameNo + 1) % QR_EVERY === 0,
    debug,
    frameNo,
    lastSeen: now,
    lastH: H,
    history: fresh ? [...prev.history.slice(-1), { t: now, c: raw }] : [{ t: now, c: raw }],
    sigs,
  };
}
