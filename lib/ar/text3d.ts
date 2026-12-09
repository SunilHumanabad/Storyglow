// Extruded 3D text for an experience's text elements, placed on the photo's plane (mm; z points into the paper).
// The viewer imports this only after "Start camera", so three.js stays out of the page's first load.

import { Mesh, MeshStandardMaterial } from "three";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { FontId, TextElement } from "../experiences/types";

const LIFT_MM = 4; // the letters stand this far off the paper, towards the viewer

/** One mesh per visible text element; `fonts` must hold every font those elements use. */
export function textMeshes(texts: TextElement[], fonts: Partial<Record<FontId, Font>>): Mesh<TextGeometry, MeshStandardMaterial>[] {
  return texts.filter((t) => !t.hidden).map((t) => {
    const geo = new TextGeometry(t.text, {
      font: fonts[t.font ?? "sans"]!,
      size: t.size,
      depth: t.depth,
      curveSegments: 6,
      bevelEnabled: true,
      bevelThickness: t.size * 0.06,
      bevelSize: t.size * 0.04,
      bevelSegments: 2,
    });
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox!;
    geo.translate(t.align === "left" ? -min.x : t.align === "right" ? -max.x : -(min.x + max.x) / 2, 0, 0);
    const mesh = new Mesh(geo, new MeshStandardMaterial({ color: t.color, metalness: 0.35, roughness: 0.35 }));
    // Flip so the text's up is up the photo and it extrudes towards the viewer, then turn it clockwise on the photo.
    mesh.rotation.set(Math.PI, 0, (-t.rotation * Math.PI) / 180);
    mesh.position.set(t.x, t.y, -LIFT_MM);
    return mesh;
  });
}
