// Prototype A2: snap the QR-based estimate onto the photo's printed edges.
// Work happens in detection-image pixels. Plane units are mm (see sheet.ts).

import { apply, invert, mul, solveLinear, type Mat3, type Pt } from "./homography";
import { PHOTO, QR, QR_ORIGIN } from "./sheet";

export type Image = { w: number; h: number; data: Uint8ClampedArray }; // RGBA, as from getImageData
type Edge = { axis: "x" | "y"; c: number; len: number; name: string }; // the plane line axis = c, running 0..len
export type EdgePoint = { p: Pt; ok: boolean };
export type Snap = { H: Mat3; points: EdgePoint[]; inliers: number; total: number; rmsMm: number };
export type SnapResult = Snap | { fail: string; points: EdgePoint[] };

const EDGES: Edge[] = [
  { axis: "y", c: 0, len: PHOTO.w, name: "top" },
  { axis: "x", c: PHOTO.w, len: PHOTO.h, name: "right" },
  { axis: "y", c: PHOTO.h, len: PHOTO.w, name: "bottom" },
  { axis: "x", c: 0, len: PHOTO.h, name: "left" },
];
const SAMPLES = 24; // per edge
const MIN_SUPPORT = 6; // samples that must agree on an edge line
const FLOOR = 5; // minimum brightness step (half-difference, 0-255) for an edge candidate
const QR_ZONE = { x0: QR_ORIGIN.x - QR.quiet, y0: QR_ORIGIN.y - QR.quiet }; // QR box + the strip to the photo's edges

/** Luminance at a sub-pixel position (bilinear), or NaN outside the image. */
function lum(img: Image, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  if (x0 < 0 || y0 < 0 || x0 >= img.w - 1 || y0 >= img.h - 1) return NaN;
  const fx = x - x0;
  const fy = y - y0;
  const d = img.data;
  const L = (xx: number, yy: number) => {
    const i = (yy * img.w + xx) * 4;
    return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  };
  return (L(x0, y0) * (1 - fx) + L(x0 + 1, y0) * fx) * (1 - fy) + (L(x0, y0 + 1) * (1 - fx) + L(x0 + 1, y0 + 1) * fx) * fy;
}

type Sample = { edge: Edge; origin: Pt; cands: Pt[] };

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

/** Sample across each edge at the positions H predicts. */
function sampleEdges(img: Image, H: Mat3, edges: Edge[], r: number): Sample[] {
  const out: Sample[] = [];
  for (const edge of edges) {
    for (let i = 0; i < SAMPLES; i++) {
      const s = edge.len * (0.06 + (0.88 * i) / (SAMPLES - 1));
      const P = edge.axis === "x" ? { x: edge.c, y: s } : { x: s, y: edge.c };
      if (P.x >= QR_ZONE.x0 && P.y >= QR_ZONE.y0) continue; // the QR box's own edges would be found instead
      const N = edge.axis === "x" ? { x: P.x + 1, y: P.y } : { x: P.x, y: P.y + 1 };
      const a = apply(H, P);
      const b = apply(H, N);
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      out.push({ edge, origin: a, cands: candidates(img, a, { x: (b.x - a.x) / len, y: (b.y - a.y) / len }, r) });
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
 * Refine H (plane mm -> image px) against the photo's edges. With QR corners (qrImg, in jsQR order) the two
 * edges nearest the QR code are fitted first, where the QR-based prediction is most accurate, and three good
 * edges are enough. Without them (QR lost), all four edges refine the previous estimate.
 */
export function snapToEdges(
  img: Image,
  H0: Mat3,
  qrImg: Pt[] | null,
  qrPlane: Pt[],
  trace?: (line: string) => void,
): SnapResult {
  const qr = qrImg ? qrImg.map((p, i) => ({ img: p, plane: qrPlane[i] })) : [];
  const qc = { x: QR_ORIGIN.x + QR.size / 2, y: QR_ORIGIN.y + QR.size / 2 };
  const gap = (e: Edge) => Math.abs((e.axis === "x" ? qc.x : qc.y) - e.c);
  const nearest = [...EDGES].sort((a, b) => gap(a) - gap(b)).slice(0, 2);
  const stages = qrImg
    ? [
        { edges: nearest, r: 24 },
        { edges: EDGES, r: 20 },
        { edges: EDGES, r: 5 },
      ]
    : [
        { edges: EDGES, r: 12 },
        { edges: EDGES, r: 5 },
      ];
  const needEdges = qrImg ? 3 : 4;

  let H = H0;
  let found: Found[] = [];
  let points: EdgePoint[] = [];
  let rmsMm = 0;
  let total = 0;
  for (const stage of stages) {
    const samples = sampleEdges(img, H, stage.edges, stage.r);
    total = samples.length;
    found = stage.edges.flatMap((edge) => edgeLine(samples.filter((s) => s.edge === edge), 1.2).map((p) => ({ p, edge })));
    const edgesSeen = stage.edges.filter((e) => found.some((f) => f.edge === e));
    points = found.map((f) => ({ p: f.p, ok: true }));
    trace?.(`r=${stage.r}: ` + stage.edges.map((e) => `${e.name} ${found.filter((f) => f.edge === e).length}`).join(", "));
    if (edgesSeen.length < Math.min(needEdges, stage.edges.length)) {
      const missing = stage.edges.filter((e) => !edgesSeen.includes(e)).map((e) => e.name);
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
