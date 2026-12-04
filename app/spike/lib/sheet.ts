// Geometry of the printed test sheet, in millimetres.
// Plane coordinates: origin at the photo's top-left corner, x to the right, y down.
// The AR page places everything in this plane, relative to the QR code, so the physical
// print size does not matter (print at any scale, or show the sheet on a screen).

import type { FrameGeometry } from "@/lib/ar/frame";

export const PHOTO = { w: 150, h: 100 }; // a 15 × 10 cm (6 × 4 in) landscape print
export const QR = { size: 30, quiet: 5, inset: 4 }; // symbol side, white quiet zone, gap to the photo edge

/** The photo's corners on the plane: top-left, top-right, bottom-right, bottom-left. */
export const PHOTO_CORNERS = [
  { x: 0, y: 0 },
  { x: PHOTO.w, y: 0 },
  { x: PHOTO.w, y: PHOTO.h },
  { x: 0, y: PHOTO.h },
];

export const QR_ORIGIN = {
  x: PHOTO.w - QR.inset - QR.quiet - QR.size,
  y: PHOTO.h - QR.inset - QR.quiet - QR.size,
};

/** The QR symbol's corners on the plane, in jsQR's order: top-left, top-right, bottom-right, bottom-left. */
export const QR_CORNERS = [
  { x: QR_ORIGIN.x, y: QR_ORIGIN.y },
  { x: QR_ORIGIN.x + QR.size, y: QR_ORIGIN.y },
  { x: QR_ORIGIN.x + QR.size, y: QR_ORIGIN.y + QR.size },
  { x: QR_ORIGIN.x, y: QR_ORIGIN.y + QR.size },
];

export const SHEET_FRAME: FrameGeometry = { photo: PHOTO, qr: { ...QR_ORIGIN, size: QR.size }, quiet: QR.quiet };

/** A realistic experience URL. The test sheet uses it only until the page loads; then its QR code opens the prototype. */
export const QR_PAYLOAD = "https://storyglow-zeta.vercel.app/x/k7Qm2xVb9T";
