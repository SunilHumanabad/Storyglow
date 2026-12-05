// Synthetic-camera check of the viewer.
// 1. Render each demo's printed test sheet (/print/<code>) as a known pinhole camera would see it, still or moving,
//    and save it as an MJPEG file that headless Chrome uses as its webcam.
// 2. Open the viewer (/x/<code>?debug=1) on that webcam and start the camera.
// 3. Compare where the viewer's warped layer lands with the photo's true corners.
//
// Run with a production server going in another terminal (`npm run build && npx next start -p 3124`):
//   npm run test:e2e
// Env: E2E_BASE (default http://127.0.0.1:3124), CHROME (default /usr/bin/google-chrome),
//      E2E_OUT (camera images and screenshots; default a new temp dir).

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import puppeteer, { type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { photoCorners, qrCorners } from "../../lib/ar/frame";
import { apply, cssMatrix3d, homography, mul, type Mat3, type Pt } from "../../lib/ar/homography";
import { demoExperiences } from "../../lib/experiences/demo";
import { pinhole, type Pose } from "../ar/camera";

const OUT = process.env.E2E_OUT ?? mkdtempSync(join(tmpdir(), "storyglow-e2e-"));
mkdirSync(OUT, { recursive: true });
const BASE = process.env.E2E_BASE ?? "http://127.0.0.1:3124";
const CHROME = process.env.CHROME ?? "/usr/bin/google-chrome";
const W = 1280; // camera image and browser window, so one camera pixel is one CSS pixel
const H = 720;
const F = W / 2 / Math.tan(Math.PI / 6); // 60° horizontal field of view, as the viewer assumes
const MM = 96 / 25.4; // CSS px per mm on the printed sheet
const PX_PER_MM = 4; // the viewer's warped layer
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const [inside, beside] = demoExperiences; // QR code inside the photo; QR code beside the frame
const byCode = Object.fromEntries(demoExperiences.map((e) => [e.code, e]));

type Scene = { code: string; blur?: number; quality?: number; keys: [frame: number, pose: Pose][] };
const NEAR: Pose = { tiltX: 15, tiltY: 10, dist: 300 };
const FAR: Pose = { tiltX: 20, tiltY: -5, dist: 750, dx: 40, dy: 20 }; // the QR code is too small to read here
const AWAY: Pose = { ...NEAR, dx: 450 }; // the photo is out of view
// Moving scenes run at 30 frames a second and loop every 9 s.
const stepBack = (code: string): Scene => ({ code, keys: [[0, NEAR], [30, NEAR], [90, FAR], [210, FAR], [269, NEAR]] });
const swingAway = (code: string): Scene => ({ code, keys: [[0, NEAR], [45, NEAR], [60, AWAY], [120, AWAY], [135, NEAR], [269, NEAR]] });
const SCENES: Record<string, Scene> = {
  moderate: { code: inside.code, keys: [[0, { tiltX: 30, tiltY: 15, dist: 300 }]] },
  blurred: { code: inside.code, blur: 1.2, quality: 70, keys: [[0, { tiltX: 30, tiltY: 15, dist: 300 }]] },
  steep: { code: inside.code, keys: [[0, { tiltX: 50, tiltY: -25, dist: 330 }]] },
  far: { code: inside.code, keys: [[0, FAR]] },
  "step back, QR inside": stepBack(inside.code),
  "step back, QR beside": stepBack(beside.code),
  "swing away, QR inside": swingAway(inside.code),
  "swing away, QR beside": swingAway(beside.code),
};
const file = (scene: string) => join(OUT, scene.replace(/\W+/g, "-"));

function poseAt({ keys }: Scene, frame: number): Pose {
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1][0] <= frame) i++;
  const [fa, a] = keys[i];
  const [fb, b] = keys[Math.min(i + 1, keys.length - 1)];
  const t = Math.min(1, Math.max(0, (frame - fa) / Math.max(1, fb - fa)));
  const lerp = (u = 0, v = 0) => u + (v - u) * t;
  return { tiltX: lerp(a.tiltX, b.tiltX), tiltY: lerp(a.tiltY, b.tiltY), dist: lerp(a.dist, b.dist), dx: lerp(a.dx, b.dx), dy: lerp(a.dy, b.dy) };
}

/** Photo plane (mm) to camera image (px) for a pose. */
function truthOf(code: string, pose: Pose): Mat3 {
  const { photo } = byCode[code].frame;
  const project = pinhole(pose, F, W, H, { x: photo.w / 2, y: photo.h / 2 });
  const corners = photoCorners(byCode[code].frame);
  return homography(corners, corners.map((p) => project(p.x, p.y)));
}

/** The largest distance between where the warped layer puts these plane points and where they really are. */
function cornerError(transform: string, Ht: Mat3, pts: Pt[]): number {
  if (!transform.startsWith("matrix3d")) return NaN;
  const m = transform.slice(9, -1).split(",").map(Number);
  return Math.max(
    ...pts.map((p) => {
      const x = p.x * PX_PER_MM;
      const y = p.y * PX_PER_MM;
      const w = m[3] * x + m[7] * y + m[15];
      const b = apply(Ht, p);
      return Math.hypot((m[0] * x + m[4] * y + m[12]) / w - b.x, (m[1] * x + m[5] * y + m[13]) / w - b.y);
    }),
  );
}

async function read(page: Page) {
  return page.evaluate(() => {
    const plane = document.querySelector<HTMLElement>("[data-plane]");
    const player = plane?.querySelector("iframe");
    const r = player?.getBoundingClientRect();
    return {
      state: document.querySelector("[data-tracking-state]")?.getAttribute("data-tracking-state") ?? null,
      transform: plane ? getComputedStyle(plane).transform : "none",
      hud: [...document.querySelectorAll(".font-mono p")].map((p) => p.textContent ?? ""),
      playerOnTop: !!r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === player,
    };
  });
}

/** Opens the viewer on a scene's webcam and taps "Start camera". */
async function open(scene: string, { refuseCamera = false, zoomable = false } = {}) {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      refuseCamera ? "--deny-permission-prompts" : "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-video-capture=${file(scene)}.mjpeg`,
      "--enable-unsafe-swiftshader",
    ],
  });
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  if (zoomable) {
    // A phone camera that zooms from 1× to 4×; the zoom it is asked for is recorded instead of applied.
    await page.evaluateOnNewDocument(() => {
      const caps = MediaStreamTrack.prototype.getCapabilities;
      MediaStreamTrack.prototype.getCapabilities = function (this: MediaStreamTrack) {
        return { ...caps.call(this), zoom: { min: 1, max: 4, step: 0.1 } } as MediaTrackCapabilities;
      };
      MediaStreamTrack.prototype.applyConstraints = async function (c?: MediaTrackConstraints) {
        (window as unknown as { zoomApplied?: number }).zoomApplied = (c?.advanced?.[0] as { zoom?: number } | undefined)?.zoom;
      };
    });
  }
  await page.goto(`${BASE}/x/${SCENES[scene].code}?debug=1`, { waitUntil: "networkidle0" });
  await (await page.$("::-p-text(Start camera)"))!.click();
  return { browser, page, errors };
}

/**
 * Samples the viewer every 100 ms. One letter per sample: Q = QR code and edges, E = edges only, q = QR code alone,
 * H = holding, D = docked, . = not found yet; F = tracked within 3 px of the reference pose.
 */
async function timeline(page: Page, ms: number, Href: Mat3, corners: Pt[]) {
  let line = "";
  let near = 0;
  let playerAlwaysOnTop = true;
  for (let t = 0; t < ms; t += 100) {
    await sleep(100);
    const out = await read(page);
    const source = out.hud.find((l) => l.startsWith("source:")) ?? "";
    const letter =
      out.state === "tracking"
        ? source.endsWith("QR + edges")
          ? "Q"
          : source.endsWith("edges")
            ? "E"
            : "q"
        : out.state === "holding"
          ? "H"
          : out.state === "docked"
            ? "D"
            : ".";
    if (letter === "Q" || letter === "E" || letter === "D") playerAlwaysOnTop &&= out.playerOnTop;
    const isNear = "QEq".includes(letter) && cornerError(out.transform, Href, corners) < 3;
    if (isNear) near++;
    line += isNear ? "F" : letter;
  }
  return { line, near, playerAlwaysOnTop };
}

const results: string[] = [];

beforeAll(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  for (const [name, s] of Object.entries(SCENES)) {
    await page.goto(`${BASE}/print/${s.code}`, { waitUntil: "networkidle0" });
    const photoAt = await page.evaluate((blur) => {
      document.querySelectorAll<HTMLElement>(".no-print").forEach((e) => (e.style.display = "none"));
      document.querySelector<HTMLElement>("main")!.style.background = "#6b6259"; // the wall
      const sheet = document.querySelector<HTMLElement>("[data-sheet]")!;
      Object.assign(sheet.style, { position: "fixed", left: "0", top: "0", margin: "0", transformOrigin: "0 0" });
      if (blur) sheet.style.filter = `blur(${blur}px)`;
      const a = sheet.getBoundingClientRect();
      const b = document.querySelector("[data-photo]")!.getBoundingClientRect();
      return { x: b.left - a.left, y: b.top - a.top };
    }, s.blur ?? 0);
    const fromSheet: Mat3 = [1 / MM, 0, -photoAt.x / MM, 0, 1 / MM, -photoAt.y / MM, 0, 0, 1]; // sheet px -> plane mm
    const moving = s.keys.length > 1;
    const frames: Buffer[] = [];
    for (let i = 0; i < (moving ? 270 : 1); i++) {
      const t = cssMatrix3d(mul(truthOf(s.code, poseAt(s, i)), fromSheet));
      await page.$eval("[data-sheet]", (el, tr) => ((el as HTMLElement).style.transform = tr), t);
      frames.push(Buffer.from(await page.screenshot({ type: "jpeg", quality: s.quality ?? 92 })));
    }
    writeFileSync(`${file(name)}-camera.jpg`, frames[moving ? 90 : 0]);
    writeFileSync(`${file(name)}.mjpeg`, Buffer.concat(moving ? frames : Array.from({ length: 30 }, () => frames[0])));
  }
  await browser.close();
});

afterAll(() => {
  console.log([...results, `camera images and screenshots: ${OUT}`].join("\n"));
});

describe("viewer on a synthetic camera", () => {
  it.each(["moderate", "blurred"])("%s: puts the warped layer within 2 px of the photo, with the player on top", async (scene) => {
    const { browser, page, errors } = await open(scene);
    try {
      await sleep(6000);
      const out = await read(page);
      await page.screenshot({ path: `${file(scene)}.png` });
      const Ht = truthOf(SCENES[scene].code, SCENES[scene].keys[0][1]);
      const photoErr = cornerError(out.transform, Ht, photoCorners(inside.frame));
      results.push(`${scene} | ${out.state} | photo ${photoErr.toFixed(1)} px | QR ${cornerError(out.transform, Ht, qrCorners(inside.frame)).toFixed(1)} px | ${out.hud.slice(1).join(" | ")}`);
      expect(errors).toEqual([]);
      expect(out.state).toBe("tracking");
      expect(photoErr).toBeLessThan(2);
      expect(out.playerOnTop).toBe(true);
    } finally {
      await browser.close();
    }
  });

  it.each(["steep", "far"])("%s: keeps looking, since the QR code is too small to read at 960 px", async (scene) => {
    const { browser, page } = await open(scene);
    try {
      await sleep(6000);
      const out = await read(page);
      results.push(`${scene} | ${out.state} | ${out.hud.slice(1).join(" | ")}`);
      expect(out.state).toBe("searching");
      expect(await page.$eval("[data-plane] iframe", (f) => f.getAttribute("src"))).toBeNull(); // the video waits for the photo
    } finally {
      await browser.close();
    }
  });

  it.each(["step back, QR inside", "step back, QR beside"])("%s: keeps the video on the photo at 75 cm", async (scene) => {
    const { browser, page, errors } = await open(scene);
    try {
      const code = SCENES[scene].code;
      const { line, near, playerAlwaysOnTop } = await timeline(page, 12_000, truthOf(code, FAR), photoCorners(byCode[code].frame));
      await page.screenshot({ path: `${file(scene)}.png` });
      results.push(`${scene} | ${line} | ${near} samples within 3 px of the far pose`);
      expect(errors).toEqual([]);
      expect(line.replace(/^\.+/, "")).not.toMatch(/[.HD]/); // never lost once found
      expect(near).toBeGreaterThanOrEqual(30); // at least 3 s of the 4 s hold at 75 cm
      expect(playerAlwaysOnTop).toBe(true);
    } finally {
      await browser.close();
    }
  });

  it.each(["swing away, QR inside", "swing away, QR beside"])("%s: holds, docks and re-attaches the same player", async (scene) => {
    const { browser, page, errors } = await open(scene);
    try {
      const code = SCENES[scene].code;
      await page.waitForSelector("[data-tracking-state=tracking]", { timeout: 10_000 });
      const player = await page.$("[data-plane] iframe");
      const src = await page.$eval("[data-plane] iframe", (f) => f.getAttribute("src"));
      expect(src).toContain("autoplay=1&controls=0&fs=0"); // with sound, without YouTube's buttons
      expect(src).not.toContain("mute");
      const { line, playerAlwaysOnTop } = await timeline(page, 12_000, truthOf(code, NEAR), photoCorners(byCode[code].frame));
      await page.screenshot({ path: `${file(scene)}.png` });
      results.push(`${scene} | ${line}`);
      expect(errors).toEqual([]);
      expect(line).toMatch(/[QEqF]H+D+[^F]*F/); // re-attached within 3 px of the photo
      expect(await page.evaluate((p) => p === document.querySelector("[data-plane] iframe"), player)).toBe(true);
      expect(playerAlwaysOnTop).toBe(true);
    } finally {
      await browser.close();
    }
  });

  it("zoom: offers a slider when the camera can zoom, and zooms the camera with it", async () => {
    const { browser, page } = await open("moderate", { zoomable: true });
    try {
      const slider = (await page.waitForSelector("input[aria-label='Camera zoom']", { timeout: 10_000 }))!;
      expect(await slider.evaluate((s) => [s.min, s.max, s.value])).toEqual(["1", "4", "1"]);
      await slider.focus();
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => (window as unknown as { zoomApplied?: number }).zoomApplied === 1.1, { timeout: 5_000 });
      results.push(`zoom | slider 1–4×, asked the camera for 1.1×`);
    } finally {
      await browser.close();
    }
  });

  it("size: grows the video, text and boxes together about the photo's centre", async () => {
    const { browser, page } = await open("moderate");
    try {
      await page.waitForSelector("[data-tracking-state=tracking]", { timeout: 10_000 });
      const slider = (await page.waitForSelector("input[aria-label='Size of the video, text and boxes']"))!;
      await slider.focus();
      await page.keyboard.press("End"); // 3×
      await sleep(1500);
      const { w, h } = inside.frame.photo;
      const grown = mul(truthOf(inside.code, SCENES.moderate.keys[0][1]), [3, 0, -w, 0, 3, -h, 0, 0, 1]); // 3× about the centre
      const err = cornerError((await read(page)).transform, grown, photoCorners(inside.frame));
      results.push(`size | 3×: the warped layer within ${err.toFixed(1)} px of the photo grown 3× about its centre`);
      expect(err).toBeLessThan(6); // the still scenes' 2 px, grown with the layer
    } finally {
      await browser.close();
    }
  });

  it("refused camera: explains how to allow it and plays the video in a normal player", async () => {
    const { browser, page } = await open("moderate", { refuseCamera: true });
    try {
      await page.waitForSelector("[data-fallback=refused] iframe", { timeout: 10_000 });
      const message = await page.$eval("[data-fallback] p", (p) => p.textContent ?? "");
      results.push(`refused camera | ${message}`);
      expect(message).toContain("allow the camera");
    } finally {
      await browser.close();
    }
  });
});
