import jsQR from "jsqr";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { qrPayload } from "../../lib/experiences/codes";
import { frameFromSetup } from "../../lib/experiences/frame-setup";
import { qrPng, qrSvg } from "../../lib/experiences/qr";

const code = "511F16RNHD";
const frame = frameFromSetup({ size: "15x10", orientation: "landscape", qr: "bottom-right" });

/** Draws the SVG's modules and white margin at 4 px a module and reads it back as a camera would. */
function readSvg(svg: string) {
  const [x0, , side] = svg.match(/viewBox="([^"]+)"/)![1].split(" ").map(Number);
  const scale = 4;
  const px = Math.round(side * scale);
  const data = new Uint8ClampedArray(px * px * 4).fill(255);
  for (const [, c, r] of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g))
    for (let y = 0; y < scale; y++)
      for (let x = 0; x < scale; x++) {
        const i = ((Math.round((+r - x0) * scale) + y) * px + Math.round((+c - x0) * scale) + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = 0;
      }
  return jsQR(data, px, px)?.data;
}

describe("QR code files", () => {
  it("SVG: 40 mm square with the margin, and it reads as the experience's address", () => {
    const svg = qrSvg(code, frame);
    expect(svg).toContain('width="40mm" height="40mm"');
    expect(readSvg(svg)).toBe(qrPayload(code));
  });

  it("PNG: reads as the address, and its resolution prints it 40 mm wide with a 30 mm symbol", async () => {
    const png = await qrPng(code, frame);
    const image = PNG.sync.read(png); // also checks every chunk's CRC
    const found = jsQR(new Uint8ClampedArray(image.data), image.width, image.height);
    expect(found?.data).toBe(qrPayload(code));

    const at = png.indexOf("pHYs");
    expect(at).toBeLessThan(png.indexOf("IDAT")); // PNG readers ignore a pHYs after the image data
    const perMetre = png.readUInt32BE(at + 4);
    expect(png.readUInt32BE(at + 8)).toBe(perMetre);
    expect(png[at + 12]).toBe(1);
    const mm = (pixels: number) => (pixels / perMetre) * 1000;
    expect(mm(image.width)).toBeCloseTo(40, 1);
    expect(mm(found!.location.topRightCorner.x - found!.location.topLeftCorner.x)).toBeCloseTo(30, 0);
    expect(perMetre / 39.37).toBeGreaterThan(550); // about 600 dpi
  });
});
