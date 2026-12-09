// The printed QR code. The viewer measures the photo from the symbol, so every copy prints the symbol at the frame
// geometry's size exactly, inside its white margin.

import { crc32 } from "node:zlib";
import QRCode from "qrcode";
import type { FrameGeometry } from "../ar/frame";
import { qrPayload } from "./codes";

const DOTS_PER_MM = 600 / 25.4;

const symbol = (code: string) => QRCode.create(qrPayload(code), { errorCorrectionLevel: "M" });

/** The dark modules as one SVG path, one unit per module, with the module count and the QR version. */
export function qrPath(code: string) {
  const { modules, version } = symbol(code);
  const n = modules.size;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (modules.get(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { d, n, version };
}

/** An SVG of the symbol and its white margin whose size is stated in millimetres. */
export function qrSvg(code: string, { qr, quiet }: FrameGeometry): string {
  const { d, n } = qrPath(code);
  const q = (quiet * n) / qr.size; // the margin in modules
  const side = qr.size + 2 * quiet;
  const box = `${-q} ${-q} ${n + 2 * q} ${n + 2 * q}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${side}mm" height="${side}mm" viewBox="${box}" shape-rendering="crispEdges"><rect x="${-q}" y="${-q}" width="${n + 2 * q}" height="${n + 2 * q}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

/**
 * A PNG of the symbol and its white margin at about 600 dpi. Its pHYs chunk states the resolution, so it prints at its
 * real size instead of whatever size a photo app picks; the qrcode package writes no such chunk.
 */
export async function qrPng(code: string, { qr, quiet }: FrameGeometry): Promise<Buffer> {
  const n = symbol(code).modules.size;
  const png = await QRCode.toBuffer(qrPayload(code), {
    errorCorrectionLevel: "M",
    margin: (quiet * n) / qr.size, // in modules; a fraction keeps the margin's share of the image exact
    scale: Math.round((qr.size * DOTS_PER_MM) / n),
  });
  const pixelsPerMetre = Math.round(png.readUInt32BE(16) / ((qr.size + 2 * quiet) / 1000)); // IHDR's width
  const data = Buffer.alloc(9);
  data.writeUInt32BE(pixelsPerMetre, 0);
  data.writeUInt32BE(pixelsPerMetre, 4);
  data[8] = 1; // the unit is the metre
  const body = Buffer.concat([Buffer.from("pHYs"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([png.subarray(0, 33), length, body, crc, png.subarray(33)]); // after the signature and IHDR
}
