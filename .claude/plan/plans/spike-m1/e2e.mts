// Synthetic-camera check for the M1 spike prototypes (measuring instrument for the Results table).
// 1. Render the test sheet as a known pinhole camera would see it -> MJPEG fake webcam (static or moving).
// 2. Run /spike/qr-anchor on that webcam in headless Chrome, once per case.
// 3. Compare where the warped outline lands with the true photo and QR corners.
//
// Run (with `npm run build && npx next start -p 3124` going in another terminal):
//   node .claude/plan/plans/spike-m1/e2e.mts
// Env: SPIKE_BASE (default http://127.0.0.1:3124), CHROME (default /usr/bin/google-chrome),
//      SPIKE_OUT (screenshots; default a new temp dir), SPIKE_ONLY (run only cases whose "scene query" contains it),
//      SPIKE_EXTRA (extra query appended to every case, e.g. trace=1).
import puppeteer, { type Page } from "puppeteer-core";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { homography, mul, cssMatrix3d, apply } from "../../../../app/spike/lib/homography.ts";
import { PHOTO, PHOTO_CORNERS, QR_CORNERS } from "../../../../app/spike/lib/sheet.ts";

const DIR = process.env.SPIKE_OUT ?? mkdtempSync(join(tmpdir(), "storyglow-spike-"));
mkdirSync(DIR, { recursive: true });
const BASE = process.env.SPIKE_BASE ?? "http://127.0.0.1:3124";
const CHROME = process.env.CHROME ?? "/usr/bin/google-chrome";
const W = 1280, H = 720, HFOV = 60;
const f = W / 2 / Math.tan((HFOV * Math.PI) / 360);
const MM = 96 / 25.4; // CSS px per mm
const FRAME_MM = 10;

type Pose = { tiltX: number; tiltY: number; dist: number; dx?: number; dy?: number };
type Scene = Pose & { blur?: number; quality?: number; keys?: { frame: number; pose: Pose }[]; frames?: number };
const FAR: Pose = { tiltX: 20, tiltY: -5, dist: 750, dx: 40, dy: 20 }; // the QR code is too small to read here
const SCENES: Record<string, Scene> = {
  moderate: { tiltX: 30, tiltY: 15, dist: 300 },
  blurred: { tiltX: 30, tiltY: 15, dist: 300, blur: 1.2, quality: 70 },
  steep: { tiltX: 50, tiltY: -25, dist: 330 },
  far: FAR,
  // Scan close up, step back over 2 s to FAR, hold 4 s, come back over 2 s (30 fps, loops).
  moveaway: {
    tiltX: 15, tiltY: 10, dist: 300, frames: 270,
    keys: [
      { frame: 0, pose: { tiltX: 15, tiltY: 10, dist: 300 } },
      { frame: 30, pose: { tiltX: 15, tiltY: 10, dist: 300 } },
      { frame: 90, pose: FAR },
      { frame: 210, pose: FAR },
      { frame: 269, pose: { tiltX: 15, tiltY: 10, dist: 300 } },
    ],
  },
  // Swing the camera away from the photo for 2 s, then back (tests hold, dock and re-finding).
  panaway: {
    tiltX: 15, tiltY: 10, dist: 300, frames: 270,
    keys: [
      { frame: 0, pose: { tiltX: 15, tiltY: 10, dist: 300 } },
      { frame: 45, pose: { tiltX: 15, tiltY: 10, dist: 300 } },
      { frame: 60, pose: { tiltX: 15, tiltY: 10, dist: 300, dx: 450 } },
      { frame: 120, pose: { tiltX: 15, tiltY: 10, dist: 300, dx: 450 } },
      { frame: 135, pose: { tiltX: 15, tiltY: 10, dist: 300 } },
      { frame: 269, pose: { tiltX: 15, tiltY: 10, dist: 300 } },
    ],
  },
};
type Case = { scene: string; query: string; wait?: number; timeline?: boolean };
const CASES: Case[] = [
  { scene: "moderate", query: "detect=960&snap=0" },
  { scene: "moderate", query: "detect=960" },
  { scene: "moderate", query: "detect=640" },
  { scene: "blurred", query: "detect=960&snap=0" },
  { scene: "blurred", query: "detect=960" },
  { scene: "steep", query: "detect=1280&snap=0" },
  { scene: "steep", query: "detect=1280" },
  { scene: "steep", query: "detect=1280&noqrafter=3000", wait: 8000 },
  { scene: "far", query: "detect=960" },
  { scene: "moveaway", query: "detect=960", wait: 12000, timeline: true },
  { scene: "panaway", query: "detect=960", wait: 12000, timeline: true },
];
const selected = CASES.filter((c) => !process.env.SPIKE_ONLY || `${c.scene} ${c.query}`.includes(process.env.SPIKE_ONLY));

function projector(s: Pose) {
  const ax = (s.tiltX * Math.PI) / 180, ay = (s.tiltY * Math.PI) / 180;
  const Rx = [[1, 0, 0], [0, Math.cos(ax), -Math.sin(ax)], [0, Math.sin(ax), Math.cos(ax)]];
  const Ry = [[Math.cos(ay), 0, Math.sin(ay)], [0, 1, 0], [-Math.sin(ay), 0, Math.cos(ay)]];
  const R = Rx.map((row) => [0, 1, 2].map((j) => row.reduce((acc, v, k) => acc + v * Ry[k][j], 0)));
  const shift = [s.dx ?? 0, s.dy ?? 0, s.dist];
  return (X: number, Y: number, Z: number) => {
    const p = [X - PHOTO.w / 2, Y - PHOTO.h / 2, Z];
    const c = [0, 1, 2].map((i) => R[i][0] * p[0] + R[i][1] * p[1] + R[i][2] * p[2] + shift[i]);
    return { x: (f * c[0]) / c[2] + W / 2, y: (f * c[1]) / c[2] + H / 2 };
  };
}
const truthOf = (p: Pose) => {
  const project = projector(p);
  return homography(PHOTO_CORNERS, PHOTO_CORNERS.map((c) => project(c.x, c.y, 0))); // plane mm -> image px
};
function poseAt(s: Scene, frame: number): Pose {
  const keys = s.keys;
  if (!keys) return s;
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].frame <= frame) i++;
  const a = keys[i], b = keys[i + 1];
  const t = Math.min(1, Math.max(0, (frame - a.frame) / Math.max(1, b.frame - a.frame)));
  const lerp = (u = 0, v = 0) => u + (v - u) * t;
  return {
    tiltX: lerp(a.pose.tiltX, b.pose.tiltX),
    tiltY: lerp(a.pose.tiltY, b.pose.tiltY),
    dist: lerp(a.pose.dist, b.pose.dist),
    dx: lerp(a.pose.dx, b.pose.dx),
    dy: lerp(a.pose.dy, b.pose.dy),
  };
}

// 1. One fake-webcam file per scene.
const truthH: Record<string, number[]> = {};
{
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  const fromFrame = [1 / MM, 0, -FRAME_MM, 0, 1 / MM, -FRAME_MM, 0, 0, 1]; // frame element px -> plane mm
  for (const name of new Set(selected.map((c) => c.scene))) {
    const s = SCENES[name];
    await page.goto(`${BASE}/spike/marker`, { waitUntil: "networkidle0" });
    await page.evaluate((blur) => {
      document.querySelectorAll<HTMLElement>(".no-print").forEach((e) => (e.style.display = "none"));
      document.body.style.background = "#6b6259";
      const frame = document.querySelector<HTMLElement>("main > div.self-start")!;
      Object.assign(frame.style, { position: "fixed", left: "0", top: "0", margin: "0", transformOrigin: "0 0" });
      if (blur) frame.style.filter = `blur(${blur}px)`;
    }, s.blur ?? 0);
    const frames: Buffer[] = [];
    for (let i = 0; i < (s.frames ?? 1); i++) {
      const t = cssMatrix3d(mul(truthOf(poseAt(s, i)), fromFrame));
      await page.$eval("main > div.self-start", (el, tr) => ((el as HTMLElement).style.transform = tr), t);
      frames.push(Buffer.from(await page.screenshot({ type: "jpeg", quality: s.quality ?? 92 })));
    }
    // A moving scene is judged against its held pose (the far end for "moveaway").
    truthH[name] = truthOf(name === "moveaway" ? FAR : s.keys ? s.keys[0].pose : s);
    writeFileSync(`${DIR}/${name}-camera.jpg`, frames[s.keys ? 90 : 0]);
    writeFileSync(`${DIR}/${name}.mjpeg`, Buffer.concat(s.frames ? frames : Array.from({ length: 30 }, () => frames[0])));
  }
  await browser.close();
}

async function read(page: Page) {
  return page.evaluate(() => {
    const plane = document.querySelector<HTMLElement>("div.will-change-transform")!;
    const hud = [...document.querySelectorAll(".font-mono p")].map((p) => p.textContent ?? "");
    return { transform: getComputedStyle(plane).transform, visible: plane.style.visibility !== "hidden", hud };
  });
}
function cornerError(transform: string, Ht: number[], pts: { x: number; y: number }[]): number {
  if (!transform.startsWith("matrix3d")) return NaN;
  const m = transform.slice(9, -1).split(",").map(Number);
  return Math.max(
    ...pts.map((p) => {
      const x = p.x * 4, y = p.y * 4;
      const X = m[0] * x + m[4] * y + m[12], Y = m[1] * x + m[5] * y + m[13], Wt = m[3] * x + m[7] * y + m[15];
      const b = apply(Ht, p);
      return Math.hypot(X / Wt - b.x, Y / Wt - b.y);
    }),
  );
}

// 2–3. Each case on its scene's webcam.
const rows: string[] = ["case | tracking | photo-corner error | QR-corner error | edges | rate"];
for (const c of selected) {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-video-capture=${DIR}/${c.scene}.mjpeg`,
      "--enable-unsafe-swiftshader",
    ],
  });
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const traces: string[] = [];
  page.on("console", (m) => m.text().startsWith("[snap]") && traces.push(m.text()));
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/spike/qr-anchor?${c.query}${process.env.SPIKE_EXTRA ? `&${process.env.SPIKE_EXTRA}` : ""}`, {
    waitUntil: "networkidle0",
  });
  await page.click("button");
  const Ht = truthH[c.scene];

  if (c.timeline) {
    // One letter per 100 ms: Q = QR + edges, E = edges only, q = QR alone, H = holding, D = video docked, . = lost;
    // F = tracked and within 3 px of the reference pose (the far pose for moveaway, the start pose otherwise).
    let line = "";
    let atFar = 0;
    for (let t = 0; t < (c.wait ?? 12000); t += 100) {
      await new Promise((r) => setTimeout(r, 100));
      const out = await read(page);
      const s = out.hud[0] ?? "";
      const code = s.includes("QR + edges")
        ? "Q"
        : s.includes("edges only")
          ? "E"
          : s.includes("holding")
            ? "H"
            : s.includes("docked")
              ? "D"
              : s.startsWith("Tracking")
                ? "q"
                : ".";
      const nearFar = "QEq".includes(code) && cornerError(out.transform, Ht, PHOTO_CORNERS) < 3;
      if (nearFar) atFar++;
      line += nearFar ? "F" : code;
    }
    await page.screenshot({ path: `${DIR}/${c.scene}-timeline.png` });
    rows.push(`${c.scene} ${c.query} | ${line} | ${atFar} samples within 3 px of the reference pose`);
  } else {
    await new Promise((r) => setTimeout(r, c.wait ?? 6000));
    const out = await read(page);
    await page.screenshot({ path: `${DIR}/${c.scene}-${c.query.replace(/[&=]/g, "_")}.png` });
    const tracked = (out.hud[0] ?? "").startsWith("Tracking");
    const photoErr = tracked ? `${cornerError(out.transform, Ht, PHOTO_CORNERS).toFixed(1)} px` : "–";
    const qrErr = tracked ? `${cornerError(out.transform, Ht, QR_CORNERS).toFixed(1)} px` : "–";
    const edges = out.hud.find((l) => l.startsWith("edges")) ?? "";
    const rate = out.hud.find((l) => l.includes("updates/s"))?.split(",")[0] ?? "";
    rows.push(`${c.scene} ${c.query} | ${out.hud[0] ?? ""} | ${photoErr} | ${qrErr} | ${edges} | ${rate}${errors.length ? ` | ERR ${errors[0]}` : ""}`);
  }
  if (traces.length) rows.push(...traces.slice(-4).map((t) => `    ${t}`));
  await browser.close();
}
console.log(rows.join("\n"));
console.log(`screenshots: ${DIR}`);
