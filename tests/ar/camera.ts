// A synthetic pinhole camera looking at the photo plane, for tests. Plane units are mm, with the
// origin at the photo's top-left corner, x right, y down and z into the paper.

export type Pose = { tiltX: number; tiltY: number; dist: number; dx?: number; dy?: number };

/** Projects plane points (mm) to image pixels for a camera with focal length `f` px and image size w × h. */
export function pinhole(pose: Pose, f: number, w: number, h: number, centre = { x: 75, y: 50 }) {
  const ax = (pose.tiltX * Math.PI) / 180;
  const ay = (pose.tiltY * Math.PI) / 180;
  const Rx = [
    [1, 0, 0],
    [0, Math.cos(ax), -Math.sin(ax)],
    [0, Math.sin(ax), Math.cos(ax)],
  ];
  const Ry = [
    [Math.cos(ay), 0, Math.sin(ay)],
    [0, 1, 0],
    [-Math.sin(ay), 0, Math.cos(ay)],
  ];
  const R = Rx.map((row) => [0, 1, 2].map((j) => row.reduce((acc, v, k) => acc + v * Ry[k][j], 0)));
  const shift = [pose.dx ?? 0, pose.dy ?? 0, pose.dist];
  return (X: number, Y: number, Z = 0) => {
    const p = [X - centre.x, Y - centre.y, Z];
    const c = [0, 1, 2].map((i) => R[i][0] * p[0] + R[i][1] * p[1] + R[i][2] * p[2] + shift[i]);
    return { x: (f * c[0]) / c[2] + w / 2, y: (f * c[1]) / c[2] + h / 2 };
  };
}
