# M1: AR feasibility spike

Date: 2026-12-04
Status: In progress (branch `spike/m1-qr-anchor`)
PRD requirements: AR-4, AR-5, AR-6, AR-7, AR-8, TX-3, VW-2, VW-4

## Goal

Decide how a mobile-browser AR experience finds and tracks a printed photo frame with no photo upload, and confirm that a YouTube video can be shown anchored to that frame, on iOS Safari and Android Chrome. The result is a tracking decision (ADR 0004) and the viewer's AR libraries (ADR 0005). The app framework is already decided: Next.js ([ADR 0002](../../architecture/adr/0002-use-nextjs.md)), so prototypes are temporary client-only pages under `app/spike/` in the real app, deleted when the spike ends.

## Out of scope

Creator editor, backend, storage, accounts, visual design, all interactions except play and pause. Prototypes are throwaway.

## Questions to answer

1. **Tracking:** which anchor approach keeps content aligned with the frame reliably enough?
2. **Video:** can the YouTube player be anchored to the frame with acceptable alignment, controls and policy compliance?
3. **Placement model:** what coordinate system should the editor use, and what does the creator have to tell us (frame size, QR position)? This feeds PRD open question 1.
4. **Support:** which devices and browsers work, and when should the fallback (VW-2) trigger?

## Tracking approaches to compare

| | Approach | For | Against |
|---|---|---|---|
| A | **QR code as the marker.** Detect the QR code and its four corners in each camera frame, compute the plane's pose from its known printed size, and place content relative to the code | No upload; one printed code gives both identity and pose; deterministic | The code must stay visible and large enough; per-frame detection cost; printed size must be fixed or encoded in the URL |
| B | **Frame border detection.** After the QR scan narrows the search, find the frame's rectangular outline (edge and contour detection) and compute the pose from its corners and known aspect ratio | Content aligns to the frame itself; the QR code can be small or beside the frame | Frames vary (mats, thin borders, glass glare); other rectangles confuse it; needs the aspect ratio |
| C | **Capture-at-scan image target.** Use A to locate the photo, capture that region from the live camera, build a natural-feature target on the device, then track the photo itself | Tracking survives the QR code leaving view; most robust once locked; still no creator upload | Most complex; needs a tracker that can build targets at runtime; capture quality varies |
| D | **Motion-assisted hold.** Keep content steady through brief tracking loss using device motion, or WebXR anchors where the browser supports them | Smooths over hand shake and short occlusion | A supplement, not a standalone approach; check current WebXR AR support on iOS Safari, which has historically lacked it |

Recommended order: prove **A** first, since it is the simplest and may be enough when the QR code is on the frame. Try **C** if A fails for QR codes placed beside the frame or for occlusion. Try **B** only if A and C both fail. Add **D** on top of whichever wins.

## Video anchoring

- The YouTube IFrame Player is a cross-origin iframe, so its pixels likely cannot be drawn into a WebGL canvas. The likely approach is to move the iframe itself with CSS 3D transforms driven by the tracked pose (for example three.js `CSS3DRenderer`), layered over the camera feed, with the 3D text in a WebGL layer on top. Verify this.
- Measure alignment and jitter of the transformed iframe against the frame.
- Check on iOS: inline playback (`playsinline`), and starting with sound only after a tap.
- Check embeddability when a link is pasted (YouTube oEmbed) so blocked videos are rejected up front (AR-1).
- Read YouTube's API Services policies on minimum player size, overlays on the player, and required controls; record any limits they place on placing elements over or near the video.

## Test matrix

| Dimension | Values |
|---|---|
| Devices | At least two recent iPhones (Safari) and two Android phones (Chrome), one of them mid-range |
| Frame sizes | 10×15 cm (4×6 in), 13×18 cm (5×7 in), A4 |
| QR size and placement | Three printed sizes (to choose); on the print corner, on the mat, beside the frame |
| Lighting | Daylight, warm indoor, dim; with and without glass glare |
| Viewing | Distance and angle sweeps; slow and quick hand movement |
| Entry | Native camera app scan; scan from inside a social app's browser |

## Exit criteria (proposed; confirm before starting)

- Content stays visibly locked to the frame while the viewer moves slowly, on every matrix device, in normal indoor light.
- Tracking survives a moderate viewing angle and typical arm's-length distance without losing lock.
- Scan to first anchored frame is fast enough not to feel broken on Wi-Fi; set the number from the first measurements.
- The YouTube player can be anchored, played, paused and heard on iOS and Android within YouTube's policies.

If no approach meets these on iOS, stop and revisit the product promise: for example, an unanchored video view with the frame as a visual cue only.

## Steps

- [x] Initialize git (needed for compound-engineering) and connect the GitHub repository (see REPO.md)
- [ ] Import the GitHub repository into Vercel (Hobby), so each push gives an HTTPS preview URL that phones will open the camera on
- [x] Scaffold the Next.js app at the repo root (spike pages go under `app/spike/`)
- [x] Prototype A: QR corner detection and pose, a flat outline anchored over the photo (`/spike/qr-anchor`, test sheet at `/spike/marker`)
- [x] Prototype video anchoring: YouTube iframe moved by CSS 3D transforms using A's pose (built; needs a real video and a human to check)
- [x] Add a 3D text element in a WebGL layer sharing the same pose, to test the coordinate system
- [x] Synthetic-camera check of A in headless Chrome (results below)
- [ ] Owner tries A with a webcam and a printed or on-screen sheet
- [ ] Run the test matrix and record the results in this file
- [ ] If A falls short: prototype C, then B
- [ ] Write ADR 0004 (tracking approach) and ADR 0005 (AR libraries); update `.claude/techstacks/README.md`
- [ ] Update PRD.md: QR print rules (AR-8), the coordinate system (TX-3), the answer to open question 1, supported devices

## Verification

The results table below, filled in for every device and condition, plus a short screen recording per approach on one iPhone and one Android phone.

## Results

| Approach | Device | Condition | Locked? | Notes |
|---|---|---|---|---|
| A, detect 640 px | Synthetic camera, headless Chrome on the dev laptop | 30° / 15° tilt, QR 115 px wide | Found 100% | QR corners off by 1.4 px; photo corners off by **68 px**. Detect 22 ms |
| A, detect 960 px | same | same | Found 100% | QR corners 0.6 px; photo corners **15 px** |
| A, detect 1280 px | same | same | Found 100% | QR corners 0.5 px; photo corners **14 px**. Detect 72 ms, ~9 tries/s |
| A, detect 640 or 960 px | same | 50° / 25° tilt, QR 87 px wide | **Not found** | Too few pixels per module after downscaling |
| A, detect 1280 px | same | 50° / 25° tilt | Found 100% | QR corners 0.8 px; photo corners **41 px**. Detect 62 ms |

Synthetic camera ([spike-m1/e2e.mts](spike-m1/e2e.mts)): the test sheet rendered through a known pinhole camera (60° field of view) and fed to Chrome as a fake webcam, so every error is measured against ground truth. It has no blur, noise or motion, so real jitter is still unmeasured.

### Findings so far

1. **jsQR finds the QR code's corners accurately** (0.5–1.4 px) and decodes the URL at every attempt.
2. **Extrapolating from a small QR code multiplies the error.** The four corners of a 30 mm code define the whole plane, so a sub-pixel corner error becomes a 14–68 px error at the far edge of a 150 mm photo (25–50×). Content near the QR code sits well; content across the photo drifts visibly, worst at steep angles. Real camera noise will turn that into shake.
3. **Steep angles need full-resolution detection,** which costs 60–70 ms per frame on the laptop (about 9 updates a second). Phones are likely slower, so detection probably belongs in a Web Worker, or a faster decoder (zxing-wasm, or the native BarcodeDetector where it exists).
4. **The layering works.** The CSS-warped flat layer and the WebGL 3D text share one homography and stay consistent with each other; the 3D text follows the plane's tilt. The camera's field of view is still a guess (slider); it affects only the 3D layer.

Early conclusion: the QR code alone is good for **identifying** the experience and **finding** the photo, but too small a lever to **hold** content aligned across the whole photo. The likely next step is a hybrid: A to find the photo, then refine against the photo's printed edges (long straight lines, approach B), or capture the photo as a runtime image target (approach C).

## Risks and open questions

- Per-frame QR detection may be too slow on mid-range phones. Mitigation: detect at a lower resolution, and track between detections.
- Glass glare on framed prints may defeat both the QR code and border detection.
- Social-app in-app browsers may block the camera, so the fallback must offer "open in browser".
