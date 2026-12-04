"use client";

// M1 spike prototypes A and A2: the printed QR code is the AR marker, optionally snapped to the photo's edges.
// Each camera frame: find the QR code's four corners (jsQR); with edge snapping on, refine that estimate
// against the photo's printed edges (and keep tracking by the edges alone when the QR code is lost).
// The result is one plane-to-image homography that warps a flat layer onto the photo with CSS matrix3d
// (outline + YouTube iframe) and poses a three.js layer (extruded 3D text). Throwaway code.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { captureSignatures, snapToEdges, type EdgePoint, type Signatures } from "@/lib/ar/edges";
import { apply, cssMatrix3d, homography, mul, poseFromHomography, type Mat3, type Pt } from "@/lib/ar/homography";
import { PHOTO, PHOTO_CORNERS, QR, QR_CORNERS, QR_ORIGIN, SHEET_FRAME } from "../lib/sheet";

const PX_PER_MM = 4; // CSS size of the flat layer before it is warped onto the photo
const HOLD_MS = 400; // tracking: a good measurement within this long
const DOCK_MS = 1500; // after this long without one, dock the video at the bottom of the screen (it keeps playing)
const RELOCK_MS = 8000; // keep trying to re-find the photo around its last position this long
const VIDEO_H = (PHOTO.w * 9) / 16; // a 16:9 video across the photo's full width, centred vertically

type Settings = {
  outline: boolean;
  video: boolean;
  text: boolean;
  label: string;
  youtube: string;
  follow: number; // 1 = use each measurement as is; lower = smoother but laggier
  hfov: number; // assumed horizontal field of view of the camera, degrees
  detectW: number; // camera frames are scaled down to this width for detection
  qr: boolean; // run QR detection (turn off to test edge-only tracking)
  snap: boolean; // prototype A2: snap to the photo's edges
  edgeOnly: boolean; // keep tracking by the edges alone when the QR code is lost
  trace: boolean; // log edge-snapping stages to the console about once a second (?trace=1)
};

type Stats = {
  tracking: boolean;
  source: string;
  camera: string;
  detectSize: string;
  detectMs: number;
  snapMs: number;
  triesPerSec: number;
  foundPct: number;
  edges: string;
  updatesPerSec: number;
  jitterPx: number;
  payload: string;
};

function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  return s.match(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/)?.[1] ?? null;
}

const scale = (k: number): Mat3 => [k, 0, 0, 0, k, 0, 0, 0, 1];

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
    qr: true,
    snap: true,
    edgeOnly: true,
    trace: false,
  });
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const debugRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!running) return;
    const stage = stageRef.current!;
    const video = videoRef.current!;
    const plane = planeRef.current!;
    const glCanvas = glRef.current!;
    const debug = debugRef.current!;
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
      const dbg = debug.getContext("2d")!;

      let lastVideoTime = -1;
      let lastH: Mat3 | null = null; // last measured plane mm -> camera px
      let smoothed: Pt[] | null = null; // photo corners in camera px
      let prevRaw: Pt[] | null = null;
      let lastSeen = -Infinity;
      let edgePoints: EdgePoint[] = []; // camera px
      let detectMs = 0;
      let snapMs = 0;
      let jitterPx = 0;
      let tries = 0;
      let found = 0;
      let updates = 0;
      let windowStart = performance.now();
      let payload = "";
      let source = "";
      let edges = "–";
      let layoutKey = "";
      let lastTrace = 0;
      let frameNo = 0;
      let edgeLocked = false; // the last frame snapped to the edges
      let sigs: Signatures | null = null; // what the photo's edges look like, recorded at a trusted lock
      let history: { t: number; c: Pt[] }[] = []; // the last two measured photo corners (camera px), for motion prediction

      /** Where the photo should be now, from its last two measured positions (constant velocity). */
      const predict = (now: number): Mat3 | null => {
        if (history.length < 2) return lastH;
        const [a, b] = history;
        const f = Math.min(2, (now - b.t) / Math.max(1, b.t - a.t));
        return homography(PHOTO_CORNERS, b.c.map((p, i) => ({ x: p.x + (p.x - a.c[i].x) * f, y: p.y + (p.y - a.c[i].y) * f })));
      };

      const tick = () => {
        raf = requestAnimationFrame(tick);
        const cfg = settingsRef.current;
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh) return;
        const now = performance.now();

        // 1. Measure each new camera frame: QR corners, then the photo's edges.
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
          const img = { w: dw, h: dh, data: dctx.getImageData(0, 0, dw, dh).data };

          let H: Mat3 | null = null; // plane mm -> detection px
          let qrImg: Pt[] | null = null;
          // While the edges hold the lock, the QR code is only re-checked every 10th frame (it is the slow part).
          frameNo++;
          const qrDue = !(cfg.snap && cfg.edgeOnly && edgeLocked && now - lastSeen < HOLD_MS) || frameNo % 10 === 0;
          if (cfg.qr && qrDue) {
            const t0 = performance.now();
            const code = jsQR(img.data, dw, dh, { inversionAttempts: "dontInvert" });
            const ms = performance.now() - t0;
            detectMs = detectMs ? detectMs * 0.9 + ms * 0.1 : ms;
            tries++;
            if (code) {
              found++;
              payload = code.data;
              const L = code.location;
              qrImg = [L.topLeftCorner, L.topRightCorner, L.bottomRightCorner, L.bottomLeftCorner];
              H = homography(QR_CORNERS, qrImg);
              source = "QR";
            }
          }
          const unseen = now - lastSeen;
          edgePoints = [];
          edgeLocked = false;
          // Without the QR code: predict where the photo is from its motion, or search wider around where it was last.
          let Hpred: Mat3 | null = null;
          if (!H && cfg.snap && cfg.edgeOnly && lastH && unseen < RELOCK_MS) {
            Hpred = mul(scale(k), (unseen < HOLD_MS ? predict(now) : null) ?? lastH);
          }
          const H0 = H ?? Hpred;
          if (cfg.snap && H0) {
            const t1 = performance.now();
            const log = cfg.trace && now - lastTrace > 1000 ? (l: string) => console.log(`[snap] ${l}`) : undefined;
            if (log) lastTrace = now;
            const snap = snapToEdges(img, H0, SHEET_FRAME, qrImg, { sigs, wide: !H && unseen >= HOLD_MS, trace: log });
            log?.("H" in snap ? "ok" : `fail: ${snap.fail}`);
            const ms = performance.now() - t1;
            snapMs = snapMs ? snapMs * 0.9 + ms * 0.1 : ms;
            edgePoints = snap.points.map((e) => ({ p: { x: e.p.x / k, y: e.p.y / k }, ok: e.ok }));
            if ("H" in snap) {
              H = snap.H;
              edgeLocked = true;
              if (qrImg && snap.rmsMm < 0.15) sigs = captureSignatures(img, snap.H, SHEET_FRAME); // QR and edges agree: trusted
              source = qrImg ? "QR + edges" : "edges only";
              edges = `${snap.inliers}/${snap.total} points, ${snap.rmsMm.toFixed(2)} mm rms`;
            } else {
              edges = `rejected (${snap.fail})`;
              if (qrImg) source = "QR (edges rejected)";
            }
          }

          if (H) {
            const Hcam = mul(scale(1 / k), H);
            const raw = PHOTO_CORNERS.map((P) => apply(Hcam, P));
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
            history = fresh ? [history[history.length - 1], { t: now, c: raw }].filter(Boolean) : [{ t: now, c: raw }];
            updates++;
            lastH = Hcam;
            lastSeen = now;
          }
        }
        const unseen = now - lastSeen;
        const tracking = smoothed !== null && unseen < HOLD_MS;
        const holding = smoothed !== null && !tracking && unseen < DOCK_MS; // keep the last position briefly
        const docked = smoothed !== null && unseen >= DOCK_MS; // the video keeps playing, docked

        // 2. Fit every layer to the displayed video, which fills the stage like object-fit: cover.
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
          debug.width = cw;
          debug.height = ch;
          camera.aspect = vw / vh;
        }
        const f = vw / 2 / Math.tan((cfg.hfov * Math.PI) / 360);
        camera.fov = (2 * Math.atan(vh / 2 / f) * 180) / Math.PI;
        camera.updateProjectionMatrix();

        // 3. Warp the flat layer, and pose the 3D layer, from the same homography.
        plane.style.visibility = smoothed ? "visible" : "hidden";
        plane.dataset.docked = String(docked);
        anchor.visible = tracking || holding;
        if (docked) {
          // Same element, different transform: moving the iframe in the DOM would reload the video.
          const vw0 = PHOTO.w * PX_PER_MM;
          const top = ((PHOTO.h - VIDEO_H) / 2) * PX_PER_MM;
          const vh0 = VIDEO_H * PX_PER_MM;
          const s = Math.min((cw * 0.92) / vw0, (ch * 0.4) / vh0);
          plane.style.transform = `matrix3d(${s},0,0,0,0,${s},0,0,0,0,1,0,${(cw - vw0 * s) / 2},${ch - 56 - (top + vh0) * s},0,1)`;
        } else if (smoothed) {
          const H = homography(PHOTO_CORNERS, smoothed); // plane mm -> camera px
          const toStage: Mat3 = [sc, 0, ox, 0, sc, oy, 0, 0, 1]; // camera px -> stage CSS px
          plane.style.transform = cssMatrix3d(mul(mul(toStage, H), scale(1 / PX_PER_MM)));
          anchor.matrix.fromArray(poseFromHomography(H, f, vw / 2, vh / 2));
          anchor.matrixWorldNeedsUpdate = true;
        }
        if (cfg.text && cfg.label !== builtLabel) buildText(cfg.label);
        if (textMesh) textMesh.visible = cfg.text;
        renderer.render(scene, camera);

        dbg.clearRect(0, 0, debug.width, debug.height);
        if (cfg.outline) {
          for (const e of edgePoints) {
            dbg.fillStyle = e.ok ? "#4ade80" : "#f87171";
            dbg.fillRect(e.p.x * sc + ox - 2, e.p.y * sc + oy - 2, 4, 4);
          }
        }

        // 4. Numbers for the HUD, once a second.
        if (now - windowStart >= 1000) {
          setStats({
            tracking,
            source: tracking
              ? `Tracking: ${source}`
              : holding
                ? "Lost the photo, holding"
                : docked
                  ? "Video docked, point at the photo"
                  : "Point the camera at the QR code",
            camera: `${vw}×${vh}`,
            detectSize: `${det.width}×${det.height}`,
            detectMs,
            snapMs,
            triesPerSec: (tries * 1000) / (now - windowStart),
            foundPct: tries ? (100 * found) / tries : 0,
            edges: cfg.snap ? edges : "off",
            updatesPerSec: (updates * 1000) / (now - windowStart),
            jitterPx,
            payload,
          });
          windowStart = now;
          tries = 0;
          found = 0;
          updates = 0;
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
  const toggles: [keyof Settings, string][] = [
    ["outline", "outline"],
    ["video", "video"],
    ["text", "3D text"],
    ["qr", "QR detection"],
    ["snap", "snap to photo edges"],
    ["edgeOnly", "edges alone when QR lost"],
  ];

  return (
    <div ref={stageRef} className="fixed inset-0 overflow-hidden bg-black text-white select-none">
      <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover" />

      {/* Flat layer: PHOTO.w × PHOTO.h mm at PX_PER_MM, warped onto the photo by a matrix3d transform. */}
      <div
        ref={planeRef}
        className="group absolute top-0 left-0 will-change-transform"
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
            <div className="pointer-events-none absolute inset-0 border-4 border-cyan-400 bg-cyan-400/10 group-data-[docked=true]:hidden" />
            <div
              className="pointer-events-none absolute border-4 border-fuchsia-500 group-data-[docked=true]:hidden"
              style={{ left: px(QR_ORIGIN.x), top: px(QR_ORIGIN.y), width: px(QR.size), height: px(QR.size) }}
            />
          </>
        )}
      </div>

      <canvas ref={glRef} className="pointer-events-none absolute" />
      <canvas ref={debugRef} className="pointer-events-none absolute inset-0" />

      {!running && (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-sm space-y-3 rounded-xl bg-neutral-900 p-5 text-sm leading-6">
            <h1 className="text-base font-semibold">Prototype A2: QR code + photo-edge snapping</h1>
            <ol className="list-decimal space-y-1 pl-5 text-neutral-300">
              <li>
                Print the <Link className="underline" href="/spike/marker">test sheet</Link>, or open it on another screen.
              </li>
              <li>Start the camera and point it at the sheet.</li>
              <li>Paste a YouTube link in Controls to anchor a video.</li>
              <li>Turn off &ldquo;snap to photo edges&rdquo; in Controls to compare with the QR code alone (prototype A).</li>
            </ol>
            <p className="text-neutral-400">Camera frames are processed on this device and never uploaded.</p>
            <button
              className="w-full rounded-lg bg-white py-2 font-semibold text-black"
              onClick={() => {
                // Query parameters for automated runs: ?detect=1280&snap=0&noqrafter=3000
                const q = new URLSearchParams(location.search);
                const detect = Number(q.get("detect"));
                if (detect > 0) set({ detectW: detect });
                if (q.get("snap") === "0") set({ snap: false });
                if (q.get("trace") === "1") set({ trace: true });
                const noQrAfter = Number(q.get("noqrafter"));
                if (noQrAfter > 0) setTimeout(() => set({ qr: false }), noQrAfter);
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
                  {stats.source}
                </p>
                <p>camera {stats.camera}, detect at {stats.detectSize}</p>
                <p>
                  QR {stats.detectMs.toFixed(1)} ms, {stats.triesPerSec.toFixed(0)} tries/s, found {stats.foundPct.toFixed(0)}%
                </p>
                <p>
                  edges {stats.edges}
                  {stats.edges !== "off" && `, ${stats.snapMs.toFixed(1)} ms`}
                </p>
                <p>
                  {stats.updatesPerSec.toFixed(0)} updates/s, photo-corner jitter {stats.jitterPx.toFixed(2)} px (hold still)
                </p>
                <p className="max-w-64 truncate">qr: {stats.payload || "–"}</p>
              </>
            )}
          </div>

          <details className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded-lg bg-black/70 px-3 py-2 text-xs">
            <summary className="cursor-pointer font-semibold">Controls</summary>
            <div className="mt-2 grid gap-2">
              <div className="flex max-w-80 flex-wrap gap-x-3 gap-y-1">
                {toggles.map(([key, label]) => (
                  <label key={key} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={settings[key] as boolean}
                      onChange={(e) => set({ [key]: e.target.checked })}
                    />
                    {label}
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
                Detection width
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
