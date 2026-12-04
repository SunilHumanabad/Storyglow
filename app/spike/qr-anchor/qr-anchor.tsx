"use client";

// Prototype A of the M1 spike: the printed QR code is the AR marker.
// Each camera frame: find the QR code's four corners (jsQR), fit the plane-to-image homography,
// warp a flat layer onto the photo with CSS matrix3d (outline + YouTube iframe), and pose a
// three.js layer from the same homography (extruded 3D text). Throwaway code.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cssMatrix3d, homography, mul, poseFromHomography, type Mat3, type Pt } from "../lib/homography";
import { PHOTO, QR, QR_CORNERS, QR_ORIGIN } from "../lib/sheet";

const PX_PER_MM = 4; // CSS size of the flat layer before it is warped onto the photo
const HOLD_MS = 400; // keep showing content this long after the QR code is lost
const VIDEO_H = (PHOTO.w * 9) / 16; // a 16:9 video across the photo's full width, centred vertically

type Settings = {
  outline: boolean;
  video: boolean;
  text: boolean;
  label: string;
  youtube: string;
  follow: number; // 1 = use each detection as is; lower = smoother but laggier
  hfov: number; // assumed horizontal field of view of the camera, degrees
  detectW: number; // camera frames are scaled down to this width for QR detection
};

type Stats = {
  tracking: boolean;
  camera: string;
  detectSize: string;
  detectMs: number;
  triesPerSec: number;
  foundPct: number;
  jitterPx: number;
  payload: string;
};

function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  return s.match(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/)?.[1] ?? null;
}

export default function QrAnchor() {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [settings, setSettings] = useState<Settings>({
    outline: true,
    video: true,
    text: true,
    label: "Asha & Ravi",
    youtube: "",
    follow: 0.6,
    hfov: 60,
    detectW: 960,
  });
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!running) return;
    const stage = stageRef.current!;
    const video = videoRef.current!;
    const plane = planeRef.current!;
    const glCanvas = glRef.current!;
    let stopped = false;
    let raf = 0;
    let stream: MediaStream | undefined;
    let dispose = () => {};

    (async () => {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (stopped) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      video.srcObject = s;
      await video.play();

      const [{ default: jsQR }, THREE, { FontLoader }, { TextGeometry }, fontData] = await Promise.all([
        import("jsqr"),
        import("three"),
        import("three/addons/loaders/FontLoader.js"),
        import("three/addons/geometries/TextGeometry.js"),
        fetch("/spike/droid_sans_bold.typeface.json").then((r) => r.json()),
      ]);
      if (stopped) return;

      // 3D layer: camera at the origin, the anchor group carries the plane's pose.
      const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 16 / 9, 1, 10000); // units: mm
      scene.add(new THREE.AmbientLight(0xffffff, 1.5));
      const sun = new THREE.DirectionalLight(0xffffff, 2.5);
      sun.position.set(0.3, 1, 1);
      scene.add(sun);
      const anchor = new THREE.Group();
      anchor.matrixAutoUpdate = false;
      scene.add(anchor);

      const font = new FontLoader().parse(fontData);
      const material = new THREE.MeshStandardMaterial({ color: 0xffcf73, metalness: 0.35, roughness: 0.35 });
      let textMesh: InstanceType<typeof THREE.Mesh> | undefined;
      let builtLabel: string | undefined;
      const buildText = (label: string) => {
        if (textMesh) {
          anchor.remove(textMesh);
          textMesh.geometry.dispose();
        }
        const geo = new TextGeometry(label || " ", {
          font,
          size: 10,
          depth: 3,
          curveSegments: 6,
          bevelEnabled: true,
          bevelThickness: 0.6,
          bevelSize: 0.4,
          bevelSegments: 2,
        });
        geo.computeBoundingBox();
        const bb = geo.boundingBox!;
        geo.translate(-(bb.max.x + bb.min.x) / 2, 0, 0);
        textMesh = new THREE.Mesh(geo, material);
        textMesh.rotation.x = Math.PI; // text "up" becomes up the photo; the extrusion points at the viewer
        textMesh.position.set(PHOTO.w / 2, -8, -4); // centred, 8 mm above the photo, 4 mm off the paper
        anchor.add(textMesh);
        builtLabel = label;
      };

      const det = document.createElement("canvas");
      const dctx = det.getContext("2d", { willReadFrequently: true })!;

      let lastVideoTime = -1;
      let smoothed: Pt[] | null = null;
      let prevRaw: Pt[] | null = null;
      let lastSeen = -Infinity;
      let detectMs = 0;
      let jitterPx = 0;
      let tries = 0;
      let found = 0;
      let windowStart = performance.now();
      let payload = "";
      let layoutKey = "";

      const tick = () => {
        raf = requestAnimationFrame(tick);
        const cfg = settingsRef.current;
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh) return;
        const now = performance.now();

        // 1. Find the QR code in each new camera frame, at reduced resolution.
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const k = Math.min(1, cfg.detectW / vw);
          const dw = Math.round(vw * k);
          const dh = Math.round(vh * k);
          if (det.width !== dw || det.height !== dh) {
            det.width = dw;
            det.height = dh;
          }
          dctx.drawImage(video, 0, 0, dw, dh);
          const t0 = performance.now();
          const code = jsQR(dctx.getImageData(0, 0, dw, dh).data, dw, dh, { inversionAttempts: "dontInvert" });
          const ms = performance.now() - t0;
          detectMs = detectMs ? detectMs * 0.9 + ms * 0.1 : ms;
          tries++;
          if (code) {
            found++;
            payload = code.data;
            const L = code.location;
            const raw = [L.topLeftCorner, L.topRightCorner, L.bottomRightCorner, L.bottomLeftCorner].map((p) => ({
              x: p.x / k,
              y: p.y / k,
            }));
            const fresh = now - lastSeen < HOLD_MS;
            if (prevRaw && fresh) {
              const prev = prevRaw;
              const move = raw.reduce((sum, p, i) => sum + Math.hypot(p.x - prev[i].x, p.y - prev[i].y), 0) / 4;
              jitterPx = jitterPx * 0.9 + move * 0.1;
            }
            const last = smoothed;
            smoothed =
              last && fresh
                ? last.map((p, i) => ({
                    x: p.x + (raw[i].x - p.x) * cfg.follow,
                    y: p.y + (raw[i].y - p.y) * cfg.follow,
                  }))
                : raw;
            prevRaw = raw;
            lastSeen = now;
          }
        }
        const tracking = smoothed !== null && now - lastSeen < HOLD_MS;

        // 2. Fit both layers to the displayed video, which fills the stage like object-fit: cover.
        const cw = stage.clientWidth;
        const ch = stage.clientHeight;
        const sc = Math.max(cw / vw, ch / vh);
        const ox = (cw - vw * sc) / 2;
        const oy = (ch - vh * sc) / 2;
        const key = `${cw}x${ch}x${vw}x${vh}`;
        if (key !== layoutKey) {
          layoutKey = key;
          renderer.setSize(vw * sc, vh * sc);
          glCanvas.style.left = `${ox}px`;
          glCanvas.style.top = `${oy}px`;
          camera.aspect = vw / vh;
        }
        const f = vw / 2 / Math.tan((cfg.hfov * Math.PI) / 360);
        camera.fov = (2 * Math.atan(vh / 2 / f) * 180) / Math.PI;
        camera.updateProjectionMatrix();

        // 3. Warp the flat layer, and pose the 3D layer, from the same homography.
        plane.style.visibility = tracking ? "visible" : "hidden";
        anchor.visible = tracking;
        if (tracking && smoothed) {
          const H = homography(QR_CORNERS, smoothed); // plane mm -> camera px
          const toStage: Mat3 = [sc, 0, ox, 0, sc, oy, 0, 0, 1]; // camera px -> stage CSS px
          const fromLayer: Mat3 = [1 / PX_PER_MM, 0, 0, 0, 1 / PX_PER_MM, 0, 0, 0, 1]; // layer px -> plane mm
          plane.style.transform = cssMatrix3d(mul(mul(toStage, H), fromLayer));
          anchor.matrix.fromArray(poseFromHomography(H, f, vw / 2, vh / 2));
          anchor.matrixWorldNeedsUpdate = true;
        }
        if (cfg.text && cfg.label !== builtLabel) buildText(cfg.label);
        if (textMesh) textMesh.visible = cfg.text;
        renderer.render(scene, camera);

        // 4. Numbers for the HUD, once a second.
        if (now - windowStart >= 1000) {
          setStats({
            tracking,
            camera: `${vw}×${vh}`,
            detectSize: `${det.width}×${det.height}`,
            detectMs,
            triesPerSec: (tries * 1000) / (now - windowStart),
            foundPct: tries ? (100 * found) / tries : 0,
            jitterPx,
            payload,
          });
          windowStart = now;
          tries = 0;
          found = 0;
        }
      };
      tick();
      dispose = () => {
        renderer.dispose();
        material.dispose();
        textMesh?.geometry.dispose();
      };
    })().catch((e: unknown) => {
      if (!stopped) setError(e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    });

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      dispose();
    };
  }, [running]);

  const ytId = youtubeId(settings.youtube);
  const set = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  const px = (mm: number) => mm * PX_PER_MM;

  return (
    <div ref={stageRef} className="fixed inset-0 overflow-hidden bg-black text-white select-none">
      <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover" />

      {/* Flat layer: PHOTO.w × PHOTO.h mm at PX_PER_MM, warped onto the photo by a matrix3d transform. */}
      <div
        ref={planeRef}
        className="absolute top-0 left-0 will-change-transform"
        style={{ width: px(PHOTO.w), height: px(PHOTO.h), transformOrigin: "0 0", visibility: "hidden" }}
      >
        {settings.video && ytId && (
          <iframe
            className="absolute left-0 border-0"
            style={{ top: px((PHOTO.h - VIDEO_H) / 2), width: px(PHOTO.w), height: px(VIDEO_H) }}
            src={`https://www.youtube-nocookie.com/embed/${ytId}?playsinline=1&rel=0`}
            title="Linked video"
            allow="autoplay; encrypted-media; picture-in-picture"
          />
        )}
        {settings.outline && (
          <>
            <div className="pointer-events-none absolute inset-0 border-4 border-cyan-400 bg-cyan-400/10" />
            <div
              className="pointer-events-none absolute border-4 border-fuchsia-500"
              style={{ left: px(QR_ORIGIN.x), top: px(QR_ORIGIN.y), width: px(QR.size), height: px(QR.size) }}
            />
          </>
        )}
      </div>

      <canvas ref={glRef} className="pointer-events-none absolute" />

      {!running && (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-sm space-y-3 rounded-xl bg-neutral-900 p-5 text-sm leading-6">
            <h1 className="text-base font-semibold">Prototype A: QR code as the AR marker</h1>
            <ol className="list-decimal space-y-1 pl-5 text-neutral-300">
              <li>
                Print the <Link className="underline" href="/spike/marker">test sheet</Link>, or open it on another screen.
              </li>
              <li>Start the camera and point it at the sheet.</li>
              <li>Paste a YouTube link in Controls to anchor a video.</li>
            </ol>
            <p className="text-neutral-400">Camera frames are processed on this device and never uploaded.</p>
            <button
              className="w-full rounded-lg bg-white py-2 font-semibold text-black"
              onClick={() => {
                const detect = Number(new URLSearchParams(location.search).get("detect")); // for automated runs
                if (detect > 0) set({ detectW: detect });
                setError(null);
                setRunning(true);
              }}
            >
              Start camera
            </button>
            {error && <p className="text-red-400">{error}</p>}
          </div>
        </div>
      )}

      {running && (
        <>
          <div className="absolute top-2 left-2 rounded-lg bg-black/70 px-3 py-2 font-mono text-xs leading-5">
            {error ? (
              <p className="text-red-400">{error}</p>
            ) : !stats ? (
              <p>Starting…</p>
            ) : (
              <>
                <p className={stats.tracking ? "text-green-400" : "text-amber-400"}>
                  {stats.tracking ? "Tracking" : "Point the camera at the QR code"}
                </p>
                <p>camera {stats.camera}, detect at {stats.detectSize}</p>
                <p>
                  detect {stats.detectMs.toFixed(1)} ms, {stats.triesPerSec.toFixed(0)} tries/s, found{" "}
                  {stats.foundPct.toFixed(0)}%
                </p>
                <p>corner jitter {stats.jitterPx.toFixed(2)} px (hold still)</p>
                <p className="max-w-64 truncate">qr: {stats.payload || "–"}</p>
              </>
            )}
          </div>

          <details className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded-lg bg-black/70 px-3 py-2 text-xs">
            <summary className="cursor-pointer font-semibold">Controls</summary>
            <div className="mt-2 grid gap-2">
              <div className="flex flex-wrap gap-3">
                {(["outline", "video", "text"] as const).map((key) => (
                  <label key={key} className="flex items-center gap-1">
                    <input type="checkbox" checked={settings[key]} onChange={(e) => set({ [key]: e.target.checked })} />
                    {key === "text" ? "3D text" : key}
                  </label>
                ))}
              </div>
              <label className="grid gap-1">
                YouTube link
                <input
                  className="rounded bg-white/10 px-2 py-1"
                  value={settings.youtube}
                  placeholder="https://youtu.be/…"
                  onChange={(e) => set({ youtube: e.target.value })}
                />
              </label>
              <label className="grid gap-1">
                3D text
                <input
                  className="rounded bg-white/10 px-2 py-1"
                  value={settings.label}
                  onChange={(e) => set({ label: e.target.value })}
                />
              </label>
              <label className="grid gap-1">
                Follow {settings.follow.toFixed(2)} (1 = raw, lower = smoother)
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={settings.follow}
                  onChange={(e) => set({ follow: Number(e.target.value) })}
                />
              </label>
              <label className="grid gap-1">
                Camera field of view {settings.hfov}° (affects 3D text only)
                <input
                  type="range"
                  min={40}
                  max={90}
                  step={1}
                  value={settings.hfov}
                  onChange={(e) => set({ hfov: Number(e.target.value) })}
                />
              </label>
              <label className="flex items-center gap-2">
                QR detection width
                <select
                  className="rounded bg-white/10 px-1 py-0.5"
                  value={settings.detectW}
                  onChange={(e) => set({ detectW: Number(e.target.value) })}
                >
                  {[480, 640, 960, 1280, 1920].map((w) => (
                    <option key={w} value={w} className="text-black">
                      {w} px
                    </option>
                  ))}
                </select>
              </label>
              <button className="rounded bg-white/20 py-1" onClick={() => setRunning(false)}>
                Stop camera
              </button>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
