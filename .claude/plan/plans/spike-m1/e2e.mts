// Synthetic-camera check for the M1 spike prototypes (measuring instrument for the Results table).
// 1. Render the test sheet as a known pinhole camera would see it -> MJPEG fake webcam.
// 2. Run /spike/qr-anchor on that webcam in headless Chrome, once per case.
// 3. Compare where the warped outline lands with the true photo and QR corners.
//
// Run (with `npm run build && npx next start -p 3124` going in another terminal):
//   node .claude/plan/plans/spike-m1/e2e.mts
// Env: SPIKE_BASE (default http://localhost:3124), CHROME (default /usr/bin/google-chrome),
//      SPIKE_OUT (screenshots; default a new temp dir), SPIKE_ONLY (run only cases whose "scene query" contains it),
//      SPIKE_EXTRA (extra query appended to every case, e.g. trace=1).
import puppeteer from "puppeteer-core";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { homography, mul, cssMatrix3d, apply } from "../../../../app/spike/lib/homography.ts";
import { PHOTO, PHOTO_CORNERS, QR_CORNERS } from "../../../../app/spike/lib/sheet.ts";

const DIR = process.env.SPIKE_OUT ?? mkdtempSync(join(tmpdir(), "storyglow-spike-"));
const BASE = process.env.SPIKE_BASE ?? "http://localhost:3124";
const CHROME = process.env.CHROME ?? "/usr/bin/google-chrome";
const W = 1280, H = 720, HFOV = 60;
const f = W / 2 / Math.tan((HFOV * Math.PI) / 360);
const MM = 96 / 25.4; // CSS px per mm
const FRAME_MM = 10;

type Scene = { tiltX: number; tiltY: number; dist: number; blur?: number; quality?: number };
const SCENES: Record<string, Scene> = {
  moderate: { tiltX: 30, tiltY: 15, dist: 300 },
  blurred: { tiltX: 30, tiltY: 15, dist: 300, blur: 1.2, quality: 70 },
  steep: { tiltX: 50, tiltY: -25, dist: 330 },
};
type Case = { scene: string; query: string; wait?: number };
const CASES: Case[] = [
  { scene: "moderate", query: "detect=960&snap=0" },
  { scene: "moderate", query: "detect=960" },
  { scene: "moderate", query: "detect=640" },
  { scene: "blurred", query: "detect=960&snap=0" },
  { scene: "blurred", query: "detect=960" },
  { scene: "steep", query: "detect=1280&snap=0" },
  { scene: "steep", query: "detect=1280" },
  { scene: "steep", query: "detect=1280&noqrafter=3000", wait: 8000 },
];

function projector(s: Scene) {
  const ax = (s.tiltX * Math.PI) / 180, ay = (s.tiltY * Math.PI) / 180;
  const Rx = [[1, 0, 0], [0, Math.cos(ax), -Math.sin(ax)], [0, Math.sin(ax), Math.cos(ax)]];
  const Ry = [[Math.cos(ay), 0, Math.sin(ay)], [0, 1, 0], [-Math.sin(ay), 0, Math.cos(ay)]];
  const R = Rx.map((row) => [0, 1, 2].map((j) => row.reduce((acc, v, k) => acc + v * Ry[k][j], 0)));
  return (X: number, Y: number, Z: number) => {
    const p = [X - PHOTO.w / 2, Y - PHOTO.h / 2, Z];
    const c = [0, 1, 2].map((i) => R[i][0] * p[0] + R[i][1] * p[1] + R[i][2] * p[2] + (i === 2 ? s.dist : 0));
    return { x: (f * c[0]) / c[2] + W / 2, y: (f * c[1]) / c[2] + H / 2 };
  };
}

// 1. One fake-webcam file per scene.
const truthH: Record<string, number[]> = {};
{
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  for (const [name, s] of Object.entries(SCENES)) {
    const project = projector(s);
    const Hs = homography(PHOTO_CORNERS, PHOTO_CORNERS.map((p) => project(p.x, p.y, 0))); // plane mm -> image px
    truthH[name] = Hs;
    const fromFrame = [1 / MM, 0, -FRAME_MM, 0, 1 / MM, -FRAME_MM, 0, 0, 1]; // frame element px -> plane mm
    await page.goto(`${BASE}/spike/marker`, { waitUntil: "networkidle0" });
    await page.evaluate(
      (transform, blur) => {
        document.querySelectorAll<HTMLElement>(".no-print").forEach((e) => (e.style.display = "none"));
        document.body.style.background = "#6b6259";
        const frame = document.querySelector<HTMLElement>("main > div.self-start")!;
        Object.assign(frame.style, { position: "fixed", left: "0", top: "0", margin: "0", transformOrigin: "0 0", transform });
        if (blur) frame.style.filter = `blur(${blur}px)`;
      },
      cssMatrix3d(mul(Hs, fromFrame)),
      s.blur ?? 0,
    );
    const jpeg = await page.screenshot({ type: "jpeg", quality: s.quality ?? 92 });
    writeFileSync(`${DIR}/${name}-camera.jpg`, jpeg);
    writeFileSync(`${DIR}/${name}.mjpeg`, Buffer.concat(Array.from({ length: 30 }, () => Buffer.from(jpeg))));
  }
  await browser.close();
}

// 2–3. Each case on its scene's webcam.
const rows: string[] = ["case | tracking | photo-corner error | QR-corner error | edges"];
for (const c of CASES.filter((c) => !process.env.SPIKE_ONLY || `${c.scene} ${c.query}`.includes(process.env.SPIKE_ONLY))) {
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
  await page.goto(`${BASE}/spike/qr-anchor?${c.query}${process.env.SPIKE_EXTRA ? `&${process.env.SPIKE_EXTRA}` : ""}`, { waitUntil: "networkidle0" });
  await page.click("button");
  await new Promise((r) => setTimeout(r, c.wait ?? 6000));
  const out = await page.evaluate(() => {
    const plane = document.querySelector<HTMLElement>("div.will-change-transform")!;
    const hud = [...document.querySelectorAll(".font-mono p")].map((p) => p.textContent ?? "");
    return { transform: getComputedStyle(plane).transform, visible: plane.style.visibility === "visible", hud };
  });
  const shot = `${DIR}/${c.scene}-${c.query.replace(/[&=]/g, "_")}.png`;
  await page.screenshot({ path: shot });
  await browser.close();

  let photoErr = "–", qrErr = "–";
  if (out.visible && out.transform.startsWith("matrix3d")) {
    const m = out.transform.slice(9, -1).split(",").map(Number);
    const css = (x: number, y: number) => {
      const X = m[0] * x + m[4] * y + m[12], Y = m[1] * x + m[5] * y + m[13], Wt = m[3] * x + m[7] * y + m[15];
      return { x: X / Wt, y: Y / Wt };
    };
    const err = (pts: { x: number; y: number }[]) =>
      Math.max(...pts.map((p) => { const a = css(p.x * 4, p.y * 4), b = apply(truthH[c.scene], p); return Math.hypot(a.x - b.x, a.y - b.y); }));
    photoErr = `${err(PHOTO_CORNERS).toFixed(1)} px`;
    qrErr = `${err(QR_CORNERS).toFixed(1)} px`;
  }
  const status = out.hud[0] ?? "";
  const edges = out.hud.find((l) => l.startsWith("edges")) ?? "";
  const rate = out.hud.find((l) => l.includes("updates/s"))?.split(",")[0] ?? "";
  rows.push(`${c.scene} ${c.query} | ${status} | ${photoErr} | ${qrErr} | ${edges} | ${rate}${errors.length ? ` | ERR ${errors[0]}` : ""}`);
  if (traces.length) rows.push(...traces.slice(-4).map((t) => `    ${t}`));
}
console.log(rows.join("\n"));
console.log(`screenshots: ${DIR}`);
