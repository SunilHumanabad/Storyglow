import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import { experienceUrl, normalizeCode, qrPayload } from "../../lib/experiences/codes";
import { allCodes, findExperience } from "../../lib/experiences";

const [code] = allCodes();

describe("experience codes", () => {
  it("finds the same experience whatever the letter case", () => {
    expect(findExperience(code)).toBeDefined();
    expect(findExperience(code.toLowerCase())).toBe(findExperience(code));
  });

  it("rejects excluded letters, the wrong length and other characters", () => {
    for (const bad of ["511F16RNHI", "511F16RNHL", "511F16RNHO", "511F16RNHU", "511F16RNH", "511F16RNHDD", "511F16RNH-", "511F16RNH ", ""]) {
      expect(normalizeCode(bad), bad).toBeNull();
      expect(findExperience(bad), bad).toBeUndefined();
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
