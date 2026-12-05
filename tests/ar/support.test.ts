import { describe, expect, it } from "vitest";
import { arSupport, cameraProblem } from "../../lib/ar/support";

const CHROME_ANDROID =
  "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36";
const INSTAGRAM_IOS =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 385.0.0.0 (iPhone15,2; iOS 18_5; en_US; en; scale=3.00; 1179x2556)";

/** Just enough of a browser window for the support check. */
const browser = ({ secure = true, camera = true, webgl = true, ua = CHROME_ANDROID } = {}) =>
  ({
    isSecureContext: secure,
    navigator: { userAgent: ua, mediaDevices: camera ? { getUserMedia: () => {} } : undefined },
    document: { createElement: () => ({ getContext: () => (webgl ? {} : null) }) },
  }) as unknown as Window;

describe("arSupport", () => {
  it("accepts a phone browser with a camera API and WebGL on HTTPS", () => {
    expect(arSupport(browser())).toBe("ok");
  });

  it("reports what is missing", () => {
    expect(arSupport(browser({ secure: false }))).toBe("insecure");
    expect(arSupport(browser({ camera: false }))).toBe("no-camera-api");
    expect(arSupport(browser({ webgl: false }))).toBe("no-webgl");
  });

  it("recognises an in-app browser", () => {
    expect(arSupport(browser({ ua: INSTAGRAM_IOS }))).toBe("in-app");
  });
});

describe("cameraProblem", () => {
  it("maps each camera error to what went wrong", () => {
    expect(cameraProblem(new DOMException("Permission denied", "NotAllowedError"))).toBe("refused");
    expect(cameraProblem(new DOMException("Requested device not found", "NotFoundError"))).toBe("no-camera");
    expect(cameraProblem(new DOMException("Could not start video source", "NotReadableError"))).toBe("busy");
    expect(cameraProblem(new Error("anything else"))).toBe("failed");
  });
});
