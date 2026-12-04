// Synthetic-camera check for the M1 spike prototypes (measuring instrument for the Results table).
// 1. Render the test sheet as a known pinhole camera would see it -> MJPEG fake webcam.
// 2. Run /spike/qr-anchor on that webcam in headless Chrome.
// 3. Compare where the warped outline lands with the true photo and QR corners.
//
// Run (with `npm run build && npx next start -p 3124` going in another terminal):
//   node .claude/plan/plans/spike-m1/e2e.mts
// Env: SPIKE_BASE (default http://localhost:3124), SPIKE_DETECT (default 640,960,1280),
//      CHROME (default /usr/bin/google-chrome), SPIKE_OUT (screenshots; default a new temp dir).
import puppeteer from "puppeteer-core";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { homography, mul, cssMatrix3d, apply } from "../../../../app/spike/lib/homography.ts";
import { PHOTO, QR_CORNERS } from "../../../../app/spike/lib/sheet.ts";

const DIR = process.env.SPIKE_OUT ?? mkdtempSync(join(tmpdir(), "storyglow-spike-"));
const BASE = process.env.SPIKE_BASE ?? "http://localhost:3124";
const CHROME = process.env.CHROME ?? "/usr/bin/google-chrome";
const DETECT = (process.env.SPIKE_DETECT ?? "640,960,1280").split(",").map(Number);
const W = 1280, Hh = 720, HFOV = 60;
const f = W / 2 / Math.tan((HFOV * Math.PI) / 360);
const MM = 96 / 25.4; // CSS px per mm
const FRAME_MM = 10;

type Scene = { name: string; tiltX: number; tiltY: number; dist: number };
const scenes: Scene[] = [
  { name: "moderate", tiltX: 30, tiltY: 15, dist: 300 },
  { name: "steep", tiltX: 50, tiltY: -25, dist: 330 },
];

function camera(s: Scene) {
  const ax = (s.tiltX * Math.PI) / 180, ay = (s.tiltY * Math.PI) / 180;
  const Rx = [[1, 0, 0], [0, Math.cos(ax), -Math.sin(ax)], [0, Math.sin(ax), Math.cos(ax)]];
  const Ry = [[Math.cos(ay), 0, Math.sin(ay)], [0, 1, 0], [-Math.sin(ay), 0, Math.cos(ay)]];
  const R = Rx.map((row) => [0, 1, 2].map((j) => row.reduce((acc, v, k) => acc + v * Ry[k][j], 0)));
  return (X: number, Y: number, Z: number) => {
    const p = [X - PHOTO.w / 2, Y - PHOTO.h / 2, Z];
    const c = [0, 1, 2].map((i) => R[i][0] * p[0] + R[i][1] * p[1] + R[i][2] * p[2] + (i === 2 ? s.dist : 0));
    return { x: (f * c[0]) / c[2] + W / 2, y: (f * c[1]) / c[2] + Hh / 2 };
  };
}

const photoCorners = [{ x: 0, y: 0 }, { x: PHOTO.w, y: 0 }, { x: PHOTO.w, y: PHOTO.h }, { x: 0, y: PHOTO.h }];
const results: string[] = [];

for (const s of scenes) {
  const project = camera(s);
  const truth = photoCorners.map((p) => project(p.x, p.y, 0));
  const Hs = homography(photoCorners, truth); // plane mm -> image px
  // frame element local px -> plane mm (the photo sits FRAME_MM inside the frame element)
  const fromFrame = [1 / MM, 0, -FRAME_MM, 0, 1 / MM, -FRAME_MM, 0, 0, 1];

  // 1. Synthetic camera frames.
  let browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  let page = await browser.newPage();
  await page.setViewport({ width: W, height: Hh, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/spike/marker`, { waitUntil: "networkidle0" });
  await page.evaluate((transform) => {
    document.querySelectorAll<HTMLElement>(".no-print").forEach((e) => (e.style.display = "none"));
    document.body.style.background = "#6b6259";
    const frame = document.querySelector<HTMLElement>("main > div.self-start")!;
    Object.assign(frame.style, { position: "fixed", left: "0", top: "0", margin: "0", transformOrigin: "0 0", transform });
  }, cssMatrix3d(mul(Hs, fromFrame)));
  const jpeg = await page.screenshot({ type: "jpeg", quality: 92 });
  writeFileSync(`${DIR}/${s.name}-camera.jpg`, jpeg);
  writeFileSync(`${DIR}/${s.name}.mjpeg`, Buffer.concat(Array.from({ length: 30 }, () => Buffer.from(jpeg))));
  await browser.close();

  for (const detect of DETECT) {
  // 2. The prototype on that fake webcam.
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-video-capture=${DIR}/${s.name}.mjpeg`,
      "--enable-unsafe-swiftshader",
    ],
  });
  page = await browser.newPage();
  const logs: string[] = [];
  page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => logs.push(`pageerror: ${e.message}`));
  await page.setViewport({ width: W, height: Hh, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/spike/qr-anchor?detect=${detect}`, { waitUntil: "networkidle0" });
  await page.click("button");
  await new Promise((r) => setTimeout(r, 6000));
  const out = await page.evaluate(() => {
    const plane = document.querySelector<HTMLElement>("div.will-change-transform")!;
    const video = document.querySelector("video")!;
    return {
      transform: getComputedStyle(plane).transform,
      visibility: plane.style.visibility,
      hud: document.querySelector(".font-mono")?.textContent ?? "",
      video: `${video.videoWidth}x${video.videoHeight}`,
    };
  });
  await page.screenshot({ path: `${DIR}/${s.name}-${detect}-ar.png` });
  await browser.close();

  // 3. Compare the warped outline with the truth.
  let err = NaN, qrErr = NaN;
  if (out.transform.startsWith("matrix3d")) {
    const m = out.transform.slice(9, -1).split(",").map(Number);
    const css = (x: number, y: number) => {
      const X = m[0] * x + m[4] * y + m[12], Y = m[1] * x + m[5] * y + m[13], Wt = m[3] * x + m[7] * y + m[15];
      return { x: X / Wt, y: Y / Wt };
    };
    const layer = [[0, 0], [600, 0], [600, 400], [0, 400]]; // PHOTO at 4 px/mm
    err = Math.max(...layer.map(([x, y], i) => { const a = css(x, y); return Math.hypot(a.x - truth[i].x, a.y - truth[i].y); }));
    qrErr = Math.max(...QR_CORNERS.map((p) => { const a = css(p.x * 4, p.y * 4), b = apply(Hs, p); return Math.hypot(a.x - b.x, a.y - b.y); }));
  }
  const qrTruth = QR_CORNERS.map((p) => apply(Hs, p));
  results.push(
    `${s.name} @${detect}: overlay ${out.visibility}, QR-corner error ${qrErr.toFixed(2)} px, photo-corner error ${err.toFixed(2)} px, ` +
      `QR spans ${Math.round(Math.hypot(qrTruth[1].x - qrTruth[0].x, qrTruth[1].y - qrTruth[0].y))} px wide\n  HUD: ${out.hud}\n  ` +
      `3D text anchor (truth): ${JSON.stringify(project(PHOTO.w / 2, -8, -4), (k, v) => (typeof v === "number" ? Math.round(v) : v))}` +
      (logs.filter((l) => !l.includes("GPU stall")).length ? `\n  console: ${logs.filter((l) => !l.includes("GPU stall")).slice(0, 8).join(" | ")}` : ""),
  );
  }
}
console.log(results.join("\n"));
console.log(`screenshots: ${DIR}`);
