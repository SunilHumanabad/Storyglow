// Snap an estimate of the photo's position onto its printed edges.
// Work happens in detection-image pixels; plane units are mm (see frame.ts).

import { qrCorners, type FrameGeometry } from "./frame";
import { apply, invert, mul, solveLinear, type Mat3, type Pt } from "./homography";

export type Image = { w: number; h: number; data: Uint8ClampedArray }; // RGBA, as from getImageData
type Edge = { index: number; axis: "x" | "y"; c: number; len: number; name: string }; // the plane line axis = c, running 0..len
export type EdgePoint = { p: Pt; ok: boolean };
export type Snap = { H: Mat3; points: EdgePoint[]; inliers: number; total: number; rmsMm: number };
export type SnapResult = Snap | { fail: string; points: EdgePoint[] };
/** What the photo's edge looks like across each sample position: brightness at SIG_MM, normalised. [edge][sample] */
export type Signatures = (Float32Array | null)[][];

const edgesOf = ({ photo }: FrameGeometry): Edge[] => [
  { index: 0, axis: "y", c: 0, len: photo.w, name: "top" },
  { index: 1, axis: "x", c: photo.w, len: photo.h, name: "right" },
  { index: 2, axis: "y", c: photo.h, len: photo.w, name: "bottom" },
  { index: 3, axis: "x", c: 0, len: photo.h, name: "left" },
];
const SAMPLES = 24; // per edge
const MIN_SUPPORT = 6; // samples that must agree on an edge line
const FLOOR = 5; // minimum brightness step (half-difference, 0-255) for an edge candidate
const QR_NEAR_MM = 12; // a QR box this close to a photo edge puts its own edges inside that edge's search
// Offsets across the edge in plane mm (+ = outward, away from the photo). Measured in mm, so distance does not change them.
const SIG_MM = [-3, -2, -1, -0.5, 0.5, 1, 2, 3];
const SIG_MATCH = 0.5; // minimum correlation between a candidate and the recorded signature

/**
 * Luminance at a sub-pixel position (bilinear), or NaN outside the image. Pixel i covers [i, i + 1), so its value
 * sits at i + 0.5 — the same convention as the camera image, jsQR's corners and the CSS overlay.
 */
function lum(img: Image, x: number, y: number): number {
  const x0 = Math.floor(x - 0.5);
  const y0 = Math.floor(y - 0.5);
  if (x0 < 0 || y0 < 0 || x0 >= img.w - 1 || y0 >= img.h - 1) return NaN;
  const fx = x - 0.5 - x0;
  const fy = y - 0.5 - y0;
  const d = img.data;
  const L = (xx: number, yy: number) => {
    const i = (yy * img.w + xx) * 4;
    return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  };
  return (L(x0, y0) * (1 - fx) + L(x0 + 1, y0) * fx) * (1 - fy) + (L(x0, y0 + 1) * (1 - fx) + L(x0 + 1, y0 + 1) * fx) * fy;
}

type Sample = { edge: Edge; origin: Pt; cands: Pt[] };

/** True when edge point P lies alongside the QR box (with its quiet zone) and the box is close to that edge. */
function besideQr({ qr, quiet }: FrameGeometry, edge: Edge, P: Pt): boolean {
  const x0 = qr.x - quiet;
  const x1 = qr.x + qr.size + quiet;
  const y0 = qr.y - quiet;
  const y1 = qr.y + qr.size + quiet;
  const [along, lo, hi, nearLo, nearHi] = edge.axis === "y" ? [P.x, x0, x1, y0, y1] : [P.y, y0, y1, x0, x1];
  const gapToEdge = edge.c < nearLo ? nearLo - edge.c : edge.c > nearHi ? edge.c - nearHi : 0;
  return along >= lo && along <= hi && gapToEdge <= QR_NEAR_MM;
}

/** Distance (mm) from plane point P to the QR box with its quiet zone. */
function fromQr({ qr, quiet }: FrameGeometry, P: Pt): number {
  const dx = Math.max(qr.x - quiet - P.x, 0, P.x - (qr.x + qr.size + quiet));
  const dy = Math.max(qr.y - quiet - P.y, 0, P.y - (qr.y + qr.size + quiet));
  return Math.hypot(dx, dy);
}

/** Every brightness step along origin + t·n, |t| ≤ r, as sub-pixel points (strongest three). */
function candidates(img: Image, origin: Pt, n: Pt, r: number): Pt[] {
  const I: number[] = [];
  for (let t = -r - 1; t <= r + 1; t++) I.push(lum(img, origin.x + n.x * t, origin.y + n.y * t));
  if (I.some(Number.isNaN)) return [];
  const g = I.map((_, i) => (i === 0 || i === I.length - 1 ? 0 : Math.abs(I[i + 1] - I[i - 1]) / 2));
  const peaks: { t: number; g: number }[] = [];
  for (let i = 1; i < g.length - 1; i++) {
    if (g[i] < FLOOR || g[i] < g[i - 1] || g[i] <= g[i + 1]) continue;
    const den = g[i - 1] - 2 * g[i] + g[i + 1];
    peaks.push({ t: i - r - 1 + (den ? (0.5 * (g[i - 1] - g[i + 1])) / den : 0), g: g[i] });
  }
  return peaks
    .sort((a, b) => b.g - a.g)
    .slice(0, 3)
    .map((pk) => ({ x: origin.x + n.x * pk.t, y: origin.y + n.y * pk.t }));
}

/** The plane point of sample i on an edge, and the edge's outward direction there. */
function edgePoint(edge: Edge, i: number): { P: Pt; out: Pt } {
  const s = edge.len * (0.06 + (0.88 * i) / (SAMPLES - 1));
  const sign = edge.c === 0 ? -1 : 1;
  return edge.axis === "x" ? { P: { x: edge.c, y: s }, out: { x: sign, y: 0 } } : { P: { x: s, y: edge.c }, out: { x: 0, y: sign } };
}

/** Brightness profile across the edge at image point p (along `out`, image px per mm), zero-mean and unit-length. */
function signatureAt(img: Image, p: Pt, out: Pt): Float32Array | null {
  const v = new Float32Array(SIG_MM.length);
  let mean = 0;
  for (let k = 0; k < SIG_MM.length; k++) {
    const l = lum(img, p.x + out.x * SIG_MM[k], p.y + out.y * SIG_MM[k]);
    if (Number.isNaN(l)) return null;
    v[k] = l;
    mean += l;
  }
  mean /= v.length;
  let norm = 0;
  for (let k = 0; k < v.length; k++) {
    v[k] -= mean;
    norm += v[k] * v[k];
  }
  norm = Math.sqrt(norm);
  if (norm < 8) return null; // too flat to recognise
  for (let k = 0; k < v.length; k++) v[k] /= norm;
  return v;
}

const correlate = (a: Float32Array, b: Float32Array) => a.reduce((sum, x, k) => sum + x * b[k], 0);

/** Record what the photo's edges look like, from a trusted fit (QR code and edges agreeing). */
export function captureSignatures(img: Image, H: Mat3, frame: FrameGeometry): Signatures {
  return edgesOf(frame).map((edge) =>
    Array.from({ length: SAMPLES }, (_, i) => {
      const { P, out } = edgePoint(edge, i);
      if (besideQr(frame, edge, P)) return null;
      const a = apply(H, P);
      const b = apply(H, { x: P.x + out.x, y: P.y + out.y });
      return signatureAt(img, a, { x: b.x - a.x, y: b.y - a.y });
    }),
  );
}

/**
 * Sample across each edge at the positions H predicts, within `reach` mm of the QR box. With signatures, keep only
 * candidates that look like the photo's edge.
 */
function sampleEdges(img: Image, H: Mat3, frame: FrameGeometry, edges: Edge[], reach: number, r: number, sigs: Signatures | null): Sample[] {
  const out: Sample[] = [];
  for (const edge of edges) {
    for (let i = 0; i < SAMPLES; i++) {
      const { P, out: o } = edgePoint(edge, i);
      if (besideQr(frame, edge, P)) continue; // the QR box's own edges would be found instead
      if (fromQr(frame, P) > reach) continue;
      const a = apply(H, P);
      const b = apply(H, { x: P.x + o.x, y: P.y + o.y });
      const perMm = { x: b.x - a.x, y: b.y - a.y };
      const len = Math.hypot(perMm.x, perMm.y);
      let cands = candidates(img, a, { x: perMm.x / len, y: perMm.y / len }, r);
      const sig = sigs?.[edge.index][i];
      if (sig) {
        cands = cands.filter((c) => {
          const here = signatureAt(img, c, perMm);
          return here !== null && correlate(sig, here) >= SIG_MATCH;
        });
      }
      out.push({ edge, origin: a, cands });
    }
  }
  return out;
}

type Line = { a: number; b: number; c: number }; // a·x + b·y + c = 0, with a² + b² = 1
const lineThrough = (p: Pt, q: Pt): Line | null => {
  const a = q.y - p.y;
  const b = p.x - q.x;
  const n = Math.hypot(a, b);
  return n < 1e-6 ? null : { a: a / n, b: b / n, c: -(a * p.x + b * p.y) / n };
};
const dist = (l: Line, p: Pt) => Math.abs(l.a * p.x + l.b * p.y + l.c);

/**
 * The image line of one photo edge: among straight lines that many samples agree on (RANSAC over candidate pairs),
 * take the one closest to the predicted edge. The frame's outer edge and the photo's edge both form lines; the
 * prediction is much closer to the right one. Returns one point per agreeing sample.
 */
function edgeLine(samples: Sample[], tol: number): Pt[] {
  const lines: { line: Line; support: number }[] = [];
  const gap = Math.max(3, Math.floor(samples.length / 3)); // long baselines only: fewer, more stable lines
  for (let i = 0; i < samples.length; i++) {
    for (let j = i + gap; j < samples.length; j++) {
      for (const p of samples[i].cands) {
        for (const q of samples[j].cands) {
          const line = lineThrough(p, q);
          if (!line) continue;
          let support = 0;
          for (const s of samples) if (s.cands.some((c) => dist(line, c) <= tol)) support++;
          if (support >= MIN_SUPPORT) lines.push({ line, support });
        }
      }
    }
  }
  if (!lines.length) return [];
  const best = Math.max(...lines.map((l) => l.support));
  const offset = (l: Line) => samples.reduce((sum, s) => sum + dist(l, s.origin), 0) / samples.length;
  const chosen = lines.filter((l) => l.support >= 0.6 * best).sort((a, b) => offset(a.line) - offset(b.line))[0].line;
  return samples.flatMap((s) => {
    const near = s.cands.filter((p) => dist(chosen, p) <= tol).sort((a, b) => dist(chosen, a) - dist(chosen, b));
    return near.length ? [near[0]] : [];
  });
}

type Found = { p: Pt; edge: Edge };

/**
 * Least-squares image-to-plane homography G (g33 = 1) from QR corner correspondences and points known
 * to lie on the plane lines x = c or y = c. Coordinates are normalised for conditioning. Returns H = G⁻¹.
 */
function fit(img: Image, qr: { img: Pt; plane: Pt }[], found: Found[]): Mat3 {
  const si = 2 / Math.max(img.w, img.h);
  const sp = 0.01;
  const Ti: Mat3 = [si, 0, (-si * img.w) / 2, 0, si, (-si * img.h) / 2, 0, 0, 1];
  const N = new Array<number>(72).fill(0); // 8×9 normal equations [AᵀA | Aᵀb]
  const add = (row: number[], target: number, w: number) => {
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) N[i * 9 + j] += w * row[i] * row[j];
      N[i * 9 + 8] += w * row[i] * target;
    }
  };
  const xRow = (u: number, v: number, X: number) => [u, v, 1, 0, 0, 0, -X * u, -X * v];
  const yRow = (u: number, v: number, Y: number) => [0, 0, 0, u, v, 1, -Y * u, -Y * v];
  for (const q of qr) {
    const u = apply(Ti, q.img);
    add(xRow(u.x, u.y, q.plane.x * sp), q.plane.x * sp, 2);
    add(yRow(u.x, u.y, q.plane.y * sp), q.plane.y * sp, 2);
  }
  for (const f of found) {
    const u = apply(Ti, f.p);
    const c = f.edge.c * sp;
    add(f.edge.axis === "x" ? xRow(u.x, u.y, c) : yRow(u.x, u.y, c), c, 1);
  }
  const g = solveLinear(Array.from({ length: 8 }, (_, i) => N.slice(i * 9, i * 9 + 9)));
  const G = mul([1 / sp, 0, 0, 0, 1 / sp, 0, 0, 0, 1], mul([...g, 1], Ti)); // image px -> plane mm
  return invert(G);
}

/** Distance (mm, in the plane) of a found point from its edge line under H. */
function residual(Hinv: Mat3, f: Found): number {
  const q = apply(Hinv, f.p);
  return Math.abs((f.edge.axis === "x" ? q.x : q.y) - f.edge.c);
}

/**
 * Refine H (plane mm -> image px) against the photo's edges. With QR corners (qrImg, in jsQR order) the fit grows
 * outwards from the QR code: its corners predict the photo well only nearby (a 1 px corner error puts the far side of
 * the photo tens of px off), so the edge samples near the code are fitted first and each fit carries the prediction
 * further out. Three good edges are then enough. Without QR corners (QR lost), all four edges refine the previous
 * estimate.
 */
export function snapToEdges(
  img: Image,
  H0: Mat3,
  frame: FrameGeometry,
  qrImg: Pt[] | null,
  opts: { sigs?: Signatures | null; wide?: boolean; trace?: (line: string) => void } = {},
): SnapResult {
  const { sigs = null, wide = false, trace } = opts;
  const EDGES = edgesOf(frame);
  const qrPlane = qrCorners(frame);
  const qr = qrImg ? qrImg.map((p, i) => ({ img: p, plane: qrPlane[i] })) : [];
  const stages = qrImg
    ? [
        { reach: 45, r: 24 },
        { reach: 90, r: 20 },
        { reach: Infinity, r: 20 },
        { reach: Infinity, r: 5 },
      ]
    : [
        // Edges alone: the prediction comes from the last frames' motion. Wider when re-finding a lost photo.
        { reach: Infinity, r: wide ? 40 : 24 },
        { reach: Infinity, r: 8 },
        { reach: Infinity, r: 4 },
      ];
  const needEdges = qrImg ? 3 : 4;

  let H = H0;
  let found: Found[] = [];
  let points: EdgePoint[] = [];
  let rmsMm = 0;
  let total = 0;
  for (const stage of stages) {
    const samples = sampleEdges(img, H, frame, EDGES, stage.reach, stage.r, sigs);
    total = samples.length;
    const edges = EDGES.filter((e) => samples.filter((s) => s.edge === e).length >= MIN_SUPPORT); // enough within reach
    found = edges.flatMap((edge) => edgeLine(samples.filter((s) => s.edge === edge), 1.2).map((p) => ({ p, edge })));
    const edgesSeen = edges.filter((e) => found.some((f) => f.edge === e));
    points = found.map((f) => ({ p: f.p, ok: true }));
    trace?.(`r=${stage.r}: ` + edges.map((e) => `${e.name} ${found.filter((f) => f.edge === e).length}`).join(", "));
    // Part-way out from the QR code an unseen edge is no failure: the next stage looks again, from a better guess.
    if (stage.reach === Infinity && edgesSeen.length < Math.min(needEdges, edges.length)) {
      const missing = edges.filter((e) => !edgesSeen.includes(e)).map((e) => e.name);
      return { fail: `no line on ${missing.join(", ")} (r=${stage.r})`, points };
    }
    H = fit(img, qr, found);
    // Drop the rare points far from their line, then refit once.
    const Hinv = invert(H);
    const res = found.map((f) => residual(Hinv, f));
    const before = found;
    found = found.filter((_, i) => res[i] <= 0.5);
    points = before.map((f) => ({ p: f.p, ok: found.includes(f) }));
    H = fit(img, qr, found);
    const r2 = found.map((f) => residual(invert(H), f));
    rmsMm = Math.sqrt(r2.reduce((a, b) => a + b * b, 0) / Math.max(1, r2.length));
  }

  if (rmsMm > 0.4) return { fail: `fit ${rmsMm.toFixed(2)} mm rms`, points };
  if (qrImg) {
    const off = Math.max(...qrPlane.map((P, i) => Math.hypot(apply(H, P).x - qrImg[i].x, apply(H, P).y - qrImg[i].y)));
    if (off > 4) return { fail: `disagrees with QR by ${off.toFixed(1)} px`, points };
  }
  return { H, points, inliers: found.length, total, rmsMm };
}
