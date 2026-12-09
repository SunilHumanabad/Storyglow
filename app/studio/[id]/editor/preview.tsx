"use client";

// The scene in 3D, tilted as a visitor might hold their phone: the same 3D text the viewer builds, the video's
// thumbnail on the photo, and the tap boxes' outlines. One WebGL renderer and canvas while the preview is shown (Next
// hides and reshows the editor on navigation, and a canvas whose context was lost can't be reused); the scene's
// contents are rebuilt whenever the draft changes; the video's thumbnail only when the video does.

import { useEffect, useRef, useState } from "react";
import type { Typeface } from "@/lib/editor/geometry";
import type { ExperienceBody } from "@/lib/experiences/schema";
import type { FontId } from "@/lib/experiences/types";

const TILT_DEG = 25;
const FOV_DEG = 40;

type Three = typeof import("three");
type Stage = {
  THREE: Three;
  renderer: InstanceType<Three["WebGLRenderer"]>;
  scene: InstanceType<Three["Scene"]>;
  camera: InstanceType<Three["PerspectiveCamera"]>;
  plane: InstanceType<Three["Group"]>;
  parse: (face: Typeface) => import("three/addons/loaders/FontLoader.js").Font;
  textMeshes: typeof import("@/lib/ar/text3d").textMeshes;
};

export function Preview({ draft, typefaces }: { draft: ExperienceBody; typefaces: Partial<Record<FontId, Typeface>> }) {
  const box = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [thumb, setThumb] = useState<{ id: string; texture: InstanceType<Three["Texture"]> } | null>(null);
  const youtubeId = draft.video.youtubeId;

  useEffect(() => {
    let stopped = false;
    let made: Stage | null = null;
    (async () => {
      const [THREE, { FontLoader }, { textMeshes }] = await Promise.all([
        import("three"),
        import("three/addons/loaders/FontLoader.js"),
        import("@/lib/ar/text3d"),
      ]);
      if (stopped) return;
      const el = document.createElement("canvas");
      el.className = "block size-full";
      el.setAttribute("aria-label", "3D preview of the scene");
      box.current!.append(el);
      const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(el.clientWidth, el.clientHeight, false);
      const scene = new THREE.Scene();
      scene.add(new THREE.AmbientLight(0xffffff, 1.5));
      const sun = new THREE.DirectionalLight(0xffffff, 2.5);
      sun.position.set(0.3, 1, 1);
      scene.add(sun);
      const plane = new THREE.Group();
      plane.matrixAutoUpdate = false;
      scene.add(plane);
      const cache = new WeakMap<Typeface, import("three/addons/loaders/FontLoader.js").Font>();
      const loader = new FontLoader();
      const parse = (face: Typeface) => cache.get(face) ?? cache.set(face, loader.parse(face as never)).get(face)!;
      made = { THREE, renderer, scene, camera: new THREE.PerspectiveCamera(FOV_DEG, el.clientWidth / el.clientHeight, 1, 10000), plane, parse, textMeshes };
      setStage(made);
    })();
    return () => {
      stopped = true;
      made?.renderer.dispose();
      made?.renderer.forceContextLoss();
      made?.renderer.domElement.remove();
      setStage(null);
    };
  }, []);

  // The video's thumbnail for the photo, fetched once per video rather than on every edit.
  useEffect(() => {
    if (!stage) return;
    let stopped = false;
    let loaded: InstanceType<Three["Texture"]> | undefined;
    new stage.THREE.TextureLoader().setCrossOrigin("anonymous").load(`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`, (texture) => {
      if (stopped) return texture.dispose();
      texture.colorSpace = stage.THREE.SRGBColorSpace;
      loaded = texture;
      setThumb({ id: youtubeId, texture });
    });
    return () => {
      stopped = true;
      loaded?.dispose();
    };
  }, [stage, youtubeId]);

  useEffect(() => {
    if (!stage) return;
    const { THREE, renderer, scene, camera, plane, parse, textMeshes } = stage;
    const { w, h } = draft.frame.photo;
    const owned: { dispose: () => void }[] = [];
    const add = (m: InstanceType<Three["Mesh"]> | InstanceType<Three["LineLoop"]>) => {
      plane.add(m);
      owned.push(m.geometry, m.material as { dispose: () => void });
      return m;
    };

    // Plane millimetres (x right, y down, z into the paper) to the camera's space: the photo's centre ahead, tilted.
    const distance = (1.2 * h) / Math.tan((FOV_DEG * Math.PI) / 360) + 0.6 * w;
    plane.matrix
      .makeTranslation(0, 0, -distance)
      .multiply(new THREE.Matrix4().makeRotationX((-TILT_DEG * Math.PI) / 180))
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI))
      .multiply(new THREE.Matrix4().makeTranslation(-w / 2, -h / 2, 0));

    const map = thumb?.id === draft.video.youtubeId ? thumb.texture : null; // grey until this video's thumbnail arrives
    const photo = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: map ? 0xffffff : 0x555555, side: THREE.DoubleSide })));
    photo.position.set(w / 2, h / 2, 0);
    photo.rotation.x = Math.PI; // the plane's y runs down the photo

    const fonts = Object.fromEntries(Object.entries(typefaces).map(([id, face]) => [id, parse(face)]));
    for (const mesh of textMeshes(draft.texts.filter((t) => fonts[t.font ?? "sans"]), fonts)) add(mesh);
    for (const r of draft.reveals.filter((r) => !r.hidden)) {
      const centre = new THREE.Vector3(r.trigger.x + r.trigger.w / 2, r.trigger.y + r.trigger.h / 2, -1);
      const turn = ((r.rotation ?? 0) * Math.PI) / 180;
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([sx, sy]) => new THREE.Vector3((sx * r.trigger.w) / 2, (sy * r.trigger.h) / 2, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), turn).add(centre));
      add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(corners), new THREE.LineBasicMaterial({ color: 0xffffff })));
    }
    renderer.render(scene, camera);
    return () => {
      plane.clear();
      for (const o of owned) o.dispose();
    };
  }, [stage, draft, typefaces, thumb]);

  return <div ref={box} className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-neutral-900" />;
}
