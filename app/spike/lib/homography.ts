// Plane-to-image math for the QR-anchor spike. Plane points are in mm, image points in px.
// 3×3 matrices are row-major arrays of 9 numbers.

export type Pt = { x: number; y: number };
export type Mat3 = number[];

/** The homography that maps each src[i] to dst[i] (four point pairs), normalised so h33 = 1. */
export function homography(src: Pt[], dst: Pt[]): Mat3 {
  const rows: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    rows.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  return [...solveLinear(rows), 1];
}

/** Solves the square system given as augmented rows [a1 … an | b] by Gaussian elimination with partial pivoting. */
export function solveLinear(augmented: number[][]): number[] {
  const rows = augmented.map((r) => [...r]);
  const n = rows.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[p][c])) p = r;
    [rows[c], rows[p]] = [rows[p], rows[c]];
    for (let r = c + 1; r < n; r++) {
      const f = rows[r][c] / rows[c][c];
      for (let k = c; k <= n; k++) rows[r][k] -= f * rows[c][k];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = rows[r][n];
    for (let k = r + 1; k < n; k++) s -= rows[r][k] * x[k];
    x[r] = s / rows[r][r];
  }
  return x;
}

export function invert(m: Mat3): Mat3 {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = f * g - d * i;
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / det);
}

export function mul(a: Mat3, b: Mat3): Mat3 {
  const m = new Array<number>(9).fill(0);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      for (let k = 0; k < 3; k++) m[r * 3 + c] += a[r * 3 + k] * b[k * 3 + c];
  return m;
}

export function apply(h: Mat3, p: Pt): Pt {
  const w = h[6] * p.x + h[7] * p.y + h[8];
  return { x: (h[0] * p.x + h[1] * p.y + h[2]) / w, y: (h[3] * p.x + h[4] * p.y + h[5]) / w };
}

/** CSS `matrix3d()` that applies a 2D homography to an element whose transform-origin is 0 0. */
export function cssMatrix3d(h: Mat3): string {
  const [a, b, c, d, e, f, g, k, i] = h.map((v) => v / h[8]);
  return `matrix3d(${a},${d},0,${g},${b},${e},0,${k},0,0,1,0,${c},${f},0,${i})`;
}

/**
 * Camera pose of the plane (z = 0, z pointing into the paper) from a plane-to-image homography,
 * for a pinhole camera with focal length f px and principal point (cx, cy).
 * Returns a column-major 4×4 matrix (three.js `Matrix4.fromArray`) that maps plane mm into
 * three.js camera space: x right, y up, looking down -z.
 */
export function poseFromHomography(h: Mat3, f: number, cx: number, cy: number): number[] {
  const col = (j: number) => {
    const w = h[6 + j];
    return [(h[j] - cx * w) / f, (h[3 + j] - cy * w) / f, w]; // K⁻¹ · column j
  };
  const c1 = col(0);
  const c2 = col(1);
  const c3 = col(2);
  let s = 2 / (norm(c1) + norm(c2));
  if (c3[2] * s < 0) s = -s; // the plane must sit in front of the camera
  const r1 = unit(c1.map((v) => v * s));
  const d = dot(r1, c2) * s;
  const r2 = unit(c2.map((v, i) => v * s - d * r1[i]));
  const r3 = cross(r1, r2);
  const t = c3.map((v) => v * s);
  // OpenCV camera axes (x right, y down, z forward) to three.js (x right, y up, z back): negate y and z.
  return [
    r1[0], -r1[1], -r1[2], 0,
    r2[0], -r2[1], -r2[2], 0,
    r3[0], -r3[1], -r3[2], 0,
    t[0], -t[1], -t[2], 1,
  ];
}

const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: number[]) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: number[]) => a.map((v) => v / norm(a));
const cross = (a: number[], b: number[]) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
