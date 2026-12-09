import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import { experienceUrl, generateCode, normalizeCode, qrPayload } from "../../lib/experiences/codes";

const code = "511F16RNHD";

describe("experience codes", () => {
  it("reads a code whatever the letter case", () => {
    expect(normalizeCode(code.toLowerCase())).toBe(code);
  });

  it("generates valid codes that do not repeat", () => {
    const codes = Array.from({ length: 1000 }, generateCode);
    for (const c of codes) expect(normalizeCode(c), c).toBe(c);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("rejects excluded letters, the wrong length and other characters", () => {
    for (const bad of ["511F16RNHI", "511F16RNHL", "511F16RNHO", "511F16RNHU", "511F16RNH", "511F16RNHDD", "511F16RNH-", "511F16RNH ", ""]) {
      expect(normalizeCode(bad), bad).toBeNull();
    }
  });

  it("keeps the address printed on frames", () => {
    expect(experienceUrl("511F16RNHD")).toBe("https://storyglow-zeta.vercel.app/x/511F16RNHD");
  });

  it("puts the address in the QR code in capitals, which needs a smaller QR version", () => {
    const payload = qrPayload(code);
    expect(payload).toMatch(/^[0-9A-Z $%*+\-./:]+$/); // QR alphanumeric mode
    const version = (text: string) => QRCode.create(text, { errorCorrectionLevel: "M" }).version;
    expect(version(payload)).toBeLessThan(version(experienceUrl(code).toLowerCase()));
  });
});
