# 0005. AR libraries and video anchoring

Date: 2026-12-04
Status: Accepted

## Context

ADR 0004 settled how the photo is tracked. This records what the viewer is built from, as proven in the M1 spike: QR decoding, the tracking math, 3D rendering, and how the YouTube video is attached to the photo (PRD AR-6, TX-2) without downloading or re-hosting it.

## Options considered

1. **An AR framework** (MindAR, AR.js, a commercial WebAR SDK, WebXR): built for image targets prepared in advance (which AR-7 rules out), or not available on iOS Safari (WebXR). Not needed for the chosen tracking.
2. **Small libraries plus our own tracking code:** a QR decoder, three.js for 3D, and the homography and edge-tracking code written in the spike.

For the video:

1. **Draw the YouTube video into WebGL:** not possible; the player is a cross-origin iframe whose pixels a page cannot read.
2. **Move the YouTube iframe itself with a CSS `matrix3d` transform** from the same homography as the 3D layer.

## Decision

- **QR decoding:** jsQR 1.4.0, pure JavaScript. While the edges hold the lock it runs only every 10th frame.
- **Tracking:** our own code (homography, pose, edge snapping with signatures), from `app/spike/lib/`.
- **3D:** three.js 0.187 (WebGL), extruded text from typeface fonts.
- **QR generation (AR-2):** the `qrcode` package, as on the spike's test sheet.
- **Video:** the YouTube embed (`youtube-nocookie.com`, `playsinline=1`) inside a flat layer warped by CSS `matrix3d`. When the photo is lost, the same iframe is docked with a different transform. Moving it in the DOM would reload the video.

## Consequences

- No AR SDK licence or vendor lock-in; the tracking code is ours to maintain and test (the spike's synthetic-camera harness, `.claude/plan/plans/spike-m1/e2e.mts`, is the regression check).
- Verified on the owner's laptop webcam and phone: tracking holds, and the video stays on the photo. Still to verify: the other phone platform, sound after the first tap, and YouTube's API Services policies on minimum player size and elements over the player.
- QR decoding is the slowest step (40–100 ms). If first lock feels slow on phones, try zxing-wasm or the native BarcodeDetector (Android), and move decoding to a Web Worker.
- three.js typeface fonts are large (Droid Sans Bold is 330 KB); the product font for 3D text is a DESIGN.md decision.
- Camera frames are processed on the device and never uploaded (PRD privacy requirement holds).
