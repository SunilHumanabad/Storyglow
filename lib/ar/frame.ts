// Where things sit on the photo's plane, in millimetres.
// Origin at the photo's top-left corner, x to the right, y down (z points into the paper).

import type { Pt } from "./homography";

export type FrameGeometry = {
  photo: { w: number; h: number };
  /** The QR symbol's top-left corner and side length. It may sit inside the photo, on the mat or beside the frame. */
  qr: { x: number; y: number; size: number };
  /** White margin printed around the QR symbol. */
  quiet: number;
};

/** The photo's corners: top-left, top-right, bottom-right, bottom-left. */
export function photoCorners({ photo }: FrameGeometry): Pt[] {
  return [
    { x: 0, y: 0 },
    { x: photo.w, y: 0 },
    { x: photo.w, y: photo.h },
    { x: 0, y: photo.h },
  ];
}

/** The QR symbol with its quiet zone. */
export function qrBox({ qr, quiet }: FrameGeometry) {
  return { x0: qr.x - quiet, y0: qr.y - quiet, x1: qr.x + qr.size + quiet, y1: qr.y + qr.size + quiet };
}

/** The QR symbol's corners in jsQR's order: top-left, top-right, bottom-right, bottom-left. */
export function qrCorners({ qr }: FrameGeometry): Pt[] {
  return [
    { x: qr.x, y: qr.y },
    { x: qr.x + qr.size, y: qr.y },
    { x: qr.x + qr.size, y: qr.y + qr.size },
    { x: qr.x, y: qr.y + qr.size },
  ];
}
