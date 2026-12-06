"use client";

// The camera view. Layers from the bottom: the camera image, the 3D text (WebGL), our messages, and on top the warped
// layer with the reveal areas and the YouTube player, which comes last so nothing is ever drawn over it.
// Each camera frame goes to the tracker; its state decides where the warped layer and the 3D text sit.

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { photoCorners } from "@/lib/ar/frame";
import { apply, cssMatrix3d, homography, mul, poseFromHomography, type Mat3 } from "@/lib/ar/homography";
import { cameraProblem, type CameraProblem } from "@/lib/ar/support";
import { initialTracker, step, type Phase } from "@/lib/ar/tracker";
import { FONTS, type Experience, type Rect } from "@/lib/experiences/types";
import { youtubeEmbed } from "./fallback";

const PX_PER_MM = 4; // CSS size of the warped layer before it is warped onto the photo
const DETECT_W = 960; // camera frames are scaled to this width to read the QR code and find the edges
const HFOV = 60; // assumed horizontal field of view of the phone camera at zoom 1, degrees
const MIN_TAP = 44; // smallest on-screen tap area of a reveal, CSS px
const MESSAGE_MM = 4; // reveal message text size on the photo
const MIN_FONT = 14; // smallest on-screen size of that text, CSS px
const DOCK_GAP = 56; // CSS px between the docked video and the bottom of the screen

const px = (mm: number) => mm * PX_PER_MM;
const scale = (k: number): Mat3 => [k, 0, 0, 0, k, 0, 0, 0, 1];
const placed = (r: Rect) => ({ left: px(r.x), top: px(r.y), width: px(r.w), height: px(r.h) });

const MESSAGES: Partial<Record<Phase | "starting", string>> = {
  starting: "Starting the camera…",
  searching: "Point the camera at the QR code on the frame, and move closer until it is found.",
  docked: "Point the camera at the photo to put the video back on it.",
};

type Props = { experience: Experience; debug: boolean; onFallback: (reason: CameraProblem | "chosen") => void };
type ZoomRange = { min: number; max: number; step: number };

export function ArStage({ experience, debug, onFallback }: Props) {
  const [phase, setPhase] = useState<Phase | "starting">("starting");
  const [wrongCode, setWrongCode] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null); // the reveal whose message is showing
  const [found, setFound] = useState(false); // the photo was found once: the video loads and starts then
  const [zoomRange, setZoomRange] = useState<ZoomRange | null>(null); // null: this camera cannot zoom
  const [zoom, setZoom] = useState(1);
  const [size, setSize] = useState(1); // the visitor's size for the video, text and boxes
  const [stats, setStats] = useState<string[]>([]);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const zoomRef = useRef(1); // the zoom the camera last applied; it narrows the field of view the 3D text is posed with
  const sizeRef = useRef(1); // `size` for the render loop
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const debugRef = useRef<HTMLCanvasElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const revealRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cameraFailed = useEffectEvent((error: unknown) => onFallback(cameraProblem(error)));

  useEffect(() => {
    const stage = stageRef.current!;
    const video = videoRef.current!;
    const glCanvas = glRef.current!;
    const debugCanvas = debugRef.current!;
    const plane = planeRef.current!;
    let stopped = false;
    let raf = 0;
    let stream: MediaStream | undefined;
    let dispose = () => {};

    (async () => {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        // zoom: true asks for the camera's zoom control where the browser offers one (Chrome on Android)
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 }, zoom: true } as MediaTrackConstraints,
      });
      if (stopped) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      video.srcObject = s;
      await video.play();

      const track = s.getVideoTracks()[0];
      const z = (track.getCapabilities?.() as { zoom?: ZoomRange } | undefined)?.zoom;
      if (z && z.max > z.min) {
        trackRef.current = track;
        zoomRef.current = (track.getSettings() as { zoom?: number }).zoom ?? z.min;
        setZoom(zoomRef.current);
        setZoomRange(z);
      }

      const fontIds = [...new Set(experience.texts.filter((t) => !t.hidden).map((t) => t.font ?? "sans"))]; // only the fonts in use
      const [{ default: jsQR }, THREE, { FontLoader }, { textMeshes }, ...fontData] = await Promise.all([
        import("jsqr"),
        import("three"),
        import("three/addons/loaders/FontLoader.js"),
        import("@/lib/ar/text3d"),
        ...fontIds.map((id) => fetch(FONTS[id]).then((r) => r.json())),
      ]);
      if (stopped) return;

      // 3D layer: the camera sits at the origin; the anchor group carries the photo plane's pose (units: mm).
      const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 16 / 9, 1, 10000);
      scene.add(new THREE.AmbientLight(0xffffff, 1.5));
      const sun = new THREE.DirectionalLight(0xffffff, 2.5);
      sun.position.set(0.3, 1, 1);
      scene.add(sun);
      const anchor = new THREE.Group();
      anchor.matrixAutoUpdate = false;
      scene.add(anchor);
      const loader = new FontLoader();
      const meshes = textMeshes(experience.texts, Object.fromEntries(fontIds.map((id, i) => [id, loader.parse(fontData[i])])));
      if (meshes.length) anchor.add(...meshes);
      dispose = () => {
        renderer.dispose();
        for (const m of meshes) {
          m.geometry.dispose();
          m.material.dispose();
        }
      };

      const det = document.createElement("canvas");
      const dctx = det.getContext("2d", { willReadFrequently: true })!;
      const dbg = debugCanvas.getContext("2d")!;
      const photo = photoCorners(experience.frame);
      const v = experience.frame.photo; // the video fills the photo
      const sizeMatrix = new THREE.Matrix4();
      let tracker = initialTracker;
      let lastVideoTime = -1;
      let k = 1; // detection px per camera px
      let f = 1; // focal length, camera px
      let layoutKey = "";
      let qrMs = 0;
      let stepMs = 0;
      let updates = 0;
      let windowStart = performance.now();

      const tick = () => {
        raf = requestAnimationFrame(tick);
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh) return;
        const now = performance.now();

        // 1. Measure each new camera frame: read the QR code when the tracker asks for it, then track.
        const newFrame = video.currentTime !== lastVideoTime;
        if (newFrame) {
          lastVideoTime = video.currentTime;
          k = Math.min(1, DETECT_W / vw);
          const dw = Math.round(vw * k);
          const dh = Math.round(vh * k);
          if (det.width !== dw || det.height !== dh) {
            det.width = dw;
            det.height = dh;
          }
          dctx.drawImage(video, 0, 0, dw, dh);
          const img = { w: dw, h: dh, data: dctx.getImageData(0, 0, dw, dh).data };
          const t0 = performance.now();
          const code = tracker.qrDue ? jsQR(img.data, dw, dh, { inversionAttempts: "dontInvert" }) : null;
          const t1 = performance.now();
          const L = code?.location;
          const qr = code && L ? { payload: code.data, corners: [L.topLeftCorner, L.topRightCorner, L.bottomRightCorner, L.bottomLeftCorner] } : null;
          if (tracker.qrDue) qrMs = qrMs ? qrMs * 0.9 + (t1 - t0) * 0.1 : t1 - t0;
          tracker = step(tracker, img, qr, experience, now);
          const ms = performance.now() - t1;
          stepMs = stepMs ? stepMs * 0.9 + ms * 0.1 : ms;
          if (tracker.lastSeen === now) updates++;
          setPhase(tracker.phase); // React skips the render when nothing changed
          setWrongCode(tracker.wrongCode);
          if (tracker.phase === "tracking") setFound(true);
        }
        const { phase, corners } = tracker;

        // 2. Fit the layers to the camera image, which fills the stage like object-fit: cover.
        const cw = stage.clientWidth;
        const ch = stage.clientHeight;
        const sc = Math.max(cw / vw, ch / vh);
        const ox = (cw - vw * sc) / 2;
        const oy = (ch - vh * sc) / 2;
        // shortcut: a zoom change jumps the photo in the image, so tracking may drop for a moment and re-find it; carry the pose across the zoom if phone tests show it matters
        const key = `${cw}x${ch}x${vw}x${vh}x${zoomRef.current}`;
        const relayout = key !== layoutKey;
        if (relayout) {
          layoutKey = key;
          renderer.setSize(vw * sc, vh * sc);
          glCanvas.style.left = `${ox}px`;
          glCanvas.style.top = `${oy}px`;
          debugCanvas.width = cw;
          debugCanvas.height = ch;
          f = (vw / 2 / Math.tan((HFOV * Math.PI) / 360)) * zoomRef.current;
          camera.aspect = vw / vh;
          camera.fov = (2 * Math.atan(vh / 2 / f) * 180) / Math.PI;
          camera.updateProjectionMatrix();
        }

        // 3. Warp the flat layer and pose the 3D text from the same homography, or dock the video.
        const docked = phase === "docked";
        plane.style.visibility = corners ? "visible" : "hidden";
        plane.dataset.docked = String(docked);
        anchor.visible = phase === "tracking" || phase === "holding";
        if (docked) {
          // Same element, different transform: moving the player in the page would reload the video.
          const fit = Math.min((cw * 0.92) / px(v.w), (ch * 0.4) / px(v.h));
          const tx = (cw - px(v.w) * fit) / 2;
          const ty = ch - DOCK_GAP - px(v.h) * fit;
          plane.style.transform = `matrix3d(${fit},0,0,0,0,${fit},0,0,0,0,1,0,${tx},${ty},0,1)`;
        } else if (corners) {
          const Hcam = mul(scale(1 / k), homography(photo, corners)); // photo mm -> camera px
          // The visitor's size grows the video, text and boxes about the photo's centre.
          const g = sizeRef.current;
          const [gx, gy] = [(v.w / 2) * (1 - g), (v.h / 2) * (1 - g)];
          const Hs = mul(mul([sc, 0, ox, 0, sc, oy, 0, 0, 1], Hcam), [g, 0, gx, 0, g, gy, 0, 0, 1]); // photo mm -> stage CSS px
          plane.style.transform = cssMatrix3d(mul(Hs, scale(1 / PX_PER_MM)));
          anchor.matrix.fromArray(poseFromHomography(Hcam, f, vw / 2, vh / 2)).multiply(sizeMatrix.makeScale(g, g, g).setPosition(gx, gy, 0));
          anchor.matrixWorldNeedsUpdate = true;
          // However far away the photo is, keep each reveal tappable and its message readable.
          experience.reveals.forEach(({ trigger: r, rotation = 0 }, i) => {
            const el = revealRefs.current[i];
            if (!el) return; // hidden
            const a = apply(Hs, { x: r.x, y: r.y });
            const b = apply(Hs, { x: r.x + r.w, y: r.y });
            const c = apply(Hs, { x: r.x, y: r.y + r.h });
            const w = Math.hypot(b.x - a.x, b.y - a.y);
            const h = Math.hypot(c.x - a.x, c.y - a.y);
            const font = el.ariaExpanded === "true" ? MIN_FONT / ((px(MESSAGE_MM) * w) / px(r.w)) : 0;
            el.style.transform = `rotate(${rotation}deg) scale(${Math.max(1, MIN_TAP / Math.min(w, h), font)})`;
          });
        }
        if (newFrame || relayout) renderer.render(scene, camera); // the 3D text only moves with these; the canvas keeps its last frame

        // 4. With ?debug=1: the edge samples, and the numbers once a second.
        if (debug) {
          dbg.clearRect(0, 0, debugCanvas.width, debugCanvas.height);
          for (const e of tracker.debug.points) {
            dbg.fillStyle = e.ok ? "#4ade80" : "#f87171";
            dbg.fillRect((e.p.x / k) * sc + ox - 2, (e.p.y / k) * sc + oy - 2, 4, 4);
          }
          if (now - windowStart >= 1000) {
            setStats([
              `state: ${phase}`,
              `source: ${tracker.debug.source || "–"}`,
              `edges: ${tracker.debug.edges}`,
              `camera: ${vw}×${vh}, detect: ${det.width}×${det.height}`,
              `qr: ${qrMs.toFixed(0)} ms, track: ${stepMs.toFixed(0)} ms`,
              `updates: ${((updates * 1000) / (now - windowStart)).toFixed(0)}/s`,
            ]);
            windowStart = now;
            updates = 0;
          }
        }
      };
      tick();
    })().catch((e: unknown) => {
      if (!stopped) cameraFailed(e);
    });

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      dispose();
    };
  }, [experience, debug]);

  const changeZoom = (value: number) => {
    setZoom(value);
    trackRef.current
      ?.applyConstraints({ advanced: [{ zoom: value } as MediaTrackConstraintSet] })
      .then(() => {
        zoomRef.current = value;
      })
      .catch(() => setZoom(zoomRef.current)); // the camera refused: show the zoom it kept
  };

  const { photo } = experience.frame;
  return (
    <div ref={stageRef} data-tracking-state={phase} className="fixed inset-0 overflow-hidden bg-black text-white select-none">
      <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
      <canvas ref={glRef} className="pointer-events-none absolute" />
      <canvas ref={debugRef} className="pointer-events-none absolute inset-0" />

      <div className="absolute inset-x-0 top-0 flex flex-col items-center gap-3 p-4">
        <button className="self-end rounded-lg bg-black/60 px-3 py-2 text-sm" onClick={() => onFallback("chosen")}>
          Watch without AR
        </button>
        {MESSAGES[phase] && <p className="max-w-sm rounded-lg bg-black/70 px-4 py-3 text-center leading-6">{MESSAGES[phase]}</p>}
        {wrongCode && (
          <p className="max-w-sm rounded-lg bg-black/70 px-4 py-3 text-center leading-6">
            That QR code belongs to another Storyglow frame.{" "}
            <Link className="underline" href={`/x/${wrongCode}`}>
              Open its memory
            </Link>
          </p>
        )}
        {debug && (
          <div className="self-start rounded bg-black/70 p-2 font-mono text-xs">
            {stats.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
      </div>

      {/* Under the docked video only the camera row shows, so it fits in DOCK_GAP. */}
      <div className="absolute inset-x-4 bottom-2 flex flex-col gap-2">
        {found && phase !== "docked" && (
          <Slider
            label="Size"
            name="Size of the video, text and boxes"
            range={{ min: 1, max: 3, step: 0.1 }}
            value={size}
            onChange={(value) => {
              sizeRef.current = value;
              setSize(value);
            }}
          />
        )}
        {zoomRange && <Slider label="Camera" name="Camera zoom" range={zoomRange} value={zoom} onChange={changeZoom} />}
      </div>

      <div
        ref={planeRef}
        data-plane
        className="group pointer-events-none absolute top-0 left-0 will-change-transform"
        style={{ width: px(photo.w), height: px(photo.h), transformOrigin: "0 0", visibility: "hidden" }}
      >
        {experience.reveals.map((r, i) =>
          r.hidden ? null : (
            <button
              key={i}
              ref={(el) => {
                revealRefs.current[i] = el;
              }}
              aria-expanded={open === i}
              aria-label={open === i ? undefined : `${r.label ?? "Tap"}: show the hidden message`}
              onClick={() => setOpen(open === i ? null : i)}
              className="pointer-events-auto absolute flex items-center justify-center rounded-xl border-4 border-dashed border-white bg-white/25 text-center font-semibold text-white group-data-[docked=true]:hidden aria-expanded:border-solid aria-expanded:bg-white aria-expanded:text-neutral-900"
              style={{ ...placed(r.trigger), padding: px(2), fontSize: px(MESSAGE_MM), transform: `rotate(${r.rotation ?? 0}deg)` }}
            >
              {open === i ? r.message : (r.label ?? "Tap")}
            </button>
          ),
        )}
        <iframe
          className="pointer-events-auto absolute inset-0 size-full border-0"
          src={found ? youtubeEmbed(experience.video.youtubeId) : undefined}
          title="Video"
          allow="autoplay; encrypted-media; picture-in-picture"
        />
      </div>
    </div>
  );
}

type SliderProps = { label: string; name: string; range: ZoomRange; value: number; onChange: (value: number) => void };

/** One row of the controls at the bottom: a short visible label, the slider, and its value. */
function Slider({ label, name, range, value, onChange }: SliderProps) {
  return (
    <label className="flex h-11 items-center gap-3 rounded-lg bg-black/60 px-4 text-sm">
      <span className="w-14">{label}</span>
      <input
        type="range"
        aria-label={name}
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 flex-1 accent-white"
      />
      <span className="w-10 text-right tabular-nums">{value.toFixed(1)}×</span>
    </label>
  );
}
