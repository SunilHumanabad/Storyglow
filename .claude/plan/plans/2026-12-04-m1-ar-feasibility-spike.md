# M1: AR feasibility spike

Date: 2026-12-04
Status: Done (2026-12-04)

## Outcome

- **Tracking:** the QR code identifies the experience and locates the photo once; the photo's printed edges then track it, with motion prediction and edge signatures, also from further away and with the QR code out of sight ([ADR 0004](../../architecture/adr/0004-track-photo-by-qr-and-printed-edges.md) and its amendment).
- **Video:** the YouTube iframe, warped by CSS `matrix3d`, stays on the photo; when the photo is lost the video docks and keeps playing ([ADR 0005](../../architecture/adr/0005-ar-libraries-and-video-anchoring.md)).
- **Verified:** synthetic camera (every case below), the owner's laptop webcam, and the owner's phone ("the video stays on the photo").
- **Carried forward:** the other phone platform, sound after the tap, glass glare, lighting and print sizes go to the M5 device matrix; finding a lost photo from scratch at a distance (approach C) stays a possible later addition; the prototype's bottom-right QR position is generalised in M2.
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
- [x] Import the GitHub repository into Vercel (Hobby): production https://storyglow-zeta.vercel.app; the spike branch gets a preview deployment on each push
- [x] Wi-Fi HTTPS for phones: `next start` behind `.claude/tools/https-proxy.mjs` with a self-signed certificate; the test sheet's QR code opens the prototype on the same server
- [x] Scaffold the Next.js app at the repo root (spike pages go under `app/spike/`)
- [x] Prototype A: QR corner detection and pose, a flat outline anchored over the photo (`/spike/qr-anchor`, test sheet at `/spike/marker`)
- [x] Prototype video anchoring: YouTube iframe moved by CSS 3D transforms using A's pose (built; needs a real video and a human to check)
- [x] Add a 3D text element in a WebGL layer sharing the same pose, to test the coordinate system
- [x] Synthetic-camera check of A in headless Chrome (results below)
- [x] Prototype A2: A + snapping to the photo's printed edges, with edge-only tracking when the QR code is lost (same page; "snap to photo edges" toggle compares A and A2)
- [x] Synthetic-camera check of A2 (results below)
- [x] Owner tries A2 with a webcam and a printed or on-screen sheet: working (2026-12-04)
- [x] Owner's phone over HTTPS, including the YouTube video: tracking holds and the video stays on the photo, also after stepping back (A2.1). Phone model and browser not reported
- [ ] Run the full test matrix: moved to M5
- [x] A2 fell short when stepping back; fixed in A2.1 rather than switching to C
- [x] Write ADR 0004 (tracking approach): [QR code + printed edges](../../architecture/adr/0004-track-photo-by-qr-and-printed-edges.md)
- [x] Write ADR 0005: [AR libraries and video anchoring](../../architecture/adr/0005-ar-libraries-and-video-anchoring.md); `.claude/techstacks/README.md` updated
- [x] Update PRD.md (v0.5): print rules (AR-8), the coordinate system (TX-3), VW-6–VW-8, risks 1 and 2 resolved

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
| A2, detect 640 px | same | 30° / 15° tilt | Locked | Photo corners **1.6 px** (A: 68 px) |
| A2, detect 960 px | same | 30° / 15° tilt | Locked | Photo corners **0.8 px** (A: 15 px). All 79 edge points kept, 0.03 mm fit |
| A2, detect 960 px | same | 30° / 15° tilt, blur 1.2 px, JPEG quality 70 | Locked | Photo corners **0.8 px** (A: 15 px) |
| A2, detect 1280 px | same | 50° / 25° tilt | Locked | Photo corners **0.6 px** (A: 41 px) |
| A2, detect 1280 px, QR detection off after 3 s | same | 50° / 25° tilt | Locked by edges alone | Photo corners **0.6 px** after 5 s with no QR code |
| A2, default settings | Owner's laptop webcam, desktop browser | Owner's own setup | Working (owner's report) | No numbers recorded |
| A2, default settings | Owner's phone (model, browser and route not reported) | Owner's own setup | Working (owner's report) | No numbers recorded; YouTube video not yet tried |
| A2 | Owner's phone | Scan close, then step back | **Fails (owner's report)** | At a distance the QR code is unreadable and the video stops showing |
| A2.1 | Owner's phone | Scan close, step back, YouTube video playing | **Working (owner's report)** | "The video stays on the photo" |
| A2 | Synthetic camera | Start at 75 cm (QR code 45 px wide) | Never locks | The QR code has to be read once, close enough: it was read at 30 cm, not at 75 cm |
| A2 | Synthetic camera | 30 cm → 75 cm over 2 s, hold 4 s | "Tracking", but wrong | Reproduces the owner's failure: the edges latch onto the frame's outer border; 0 samples within 3 px of the true far pose |
| A2.1 (fix) | Synthetic camera | same move | Tracked throughout | Within 3 px of the true far pose for the whole hold (59 samples); the QR code unreadable there |
| A2.1 (fix) | Synthetic camera | Camera swings off the photo for 2 s, then back | Hold → dock → found again | Holds the last position ~0.5 s, docks the video, re-anchors within 3 px when the photo returns |

Synthetic camera (the harness was then at `spike-m1/e2e.mts`; since M2 it is [tests/e2e/synthetic-camera.e2e.ts](../../../tests/e2e/synthetic-camera.e2e.ts) and checks the real viewer): the test sheet rendered through a known pinhole camera (60° field of view) and fed to Chrome as a fake webcam, so every error is measured against ground truth. It has no blur, noise or motion, so real jitter is still unmeasured.

### Findings: prototype A

1. **jsQR finds the QR code's corners accurately** (0.5–1.4 px) and decodes the URL at every attempt.
2. **Extrapolating from a small QR code multiplies the error.** The four corners of a 30 mm code define the whole plane, so a sub-pixel corner error becomes a 14–68 px error at the far edge of a 150 mm photo (25–50×). Content near the QR code sits well; content across the photo drifts visibly, worst at steep angles. Real camera noise will turn that into shake.
3. **Steep angles need full-resolution detection,** which costs 60–70 ms per frame on the laptop (about 9 updates a second). Phones are likely slower, so detection probably belongs in a Web Worker, or a faster decoder (zxing-wasm, or the native BarcodeDetector where it exists).
4. **The layering works.** The CSS-warped flat layer and the WebGL 3D text share one homography and stay consistent with each other; the 3D text follows the plane's tilt. The camera's field of view is still a guess (slider); it affects only the 3D layer.

Early conclusion: the QR code alone is good for **identifying** the experience and **finding** the photo, but too small a lever to **hold** content aligned across the whole photo. The likely next step is a hybrid: A to find the photo, then refine against the photo's printed edges (long straight lines, approach B), or capture the photo as a runtime image target (approach C).

**Decision (owner, 2026-12-04):** go with photo-edge snapping next (prototype A2: A + B), chosen from the measured results above. C stays the fallback if edges prove unreliable on real frames.

### Findings: prototype A2 (edge snapping)

1. **Snapping removes the lever problem.** The photo's four edges span the whole photo, so the fit is pinned where the content is: photo-corner error drops from 14–68 px to 0.6–1.6 px in every synthetic case, including blur and a 50° tilt.
2. **Edges alone can hold the lock.** With QR detection switched off after locking, the four edges kept tracking at 0.6 px. So the QR code only has to be read once to identify the experience and find the photo; after that it may be small, at a steep angle, or covered.
3. **The QR code becomes a periodic check.** While the edges hold, the prototype reads the QR code only every 10th frame, which takes the slowest step (40–100 ms) off most frames. Edge snapping itself costs 6–7 ms per frame warm.
4. **Weak edges need robust line finding.** The test photo's dark bottom against the dark frame defeated a nearest-peak search (it latched onto the frame's outer edge). What works: keep every brightness step along each sample line, find straight lines many samples agree on (RANSAC), and take the one nearest the prediction. With the QR code visible, three good edges are enough.
5. **Built-in assumptions to test on real frames:** the photo's edge is a visible step against its surroundings (not a white print border on a white mat), the QR code sits inside the photo's bottom-right corner (the snapper skips that area), and the frame border is wider than the search range (about 20 detection px).
6. **Not yet measured:** real camera noise, motion blur, glass glare, hands covering an edge, and update rate on real hardware (headless Chrome with software WebGL ran at 5–16 updates per second, which says little).

### Findings: A2.1 (stepping back after the scan)

1. **Why stepping back failed:** while the phone moved, the photo moved further between frames than the edge search expected, and at a distance the frame border is only ~11 px wide, so the search took the frame's outer edge. It then stayed "locked" on the wrong rectangle.
2. **Fix, part 1: motion prediction.** The next position is predicted from the last two measurements (constant velocity) instead of assuming the photo stood still.
3. **Fix, part 2: edge signatures.** At a trusted lock (QR code and edges agree), the prototype records what each sample point of the photo's edge looks like: brightness at ±0.5–3 mm across the edge, measured in plane millimetres so distance does not change it, normalised so lighting does not either. Afterwards only edge candidates whose profile matches are accepted. The frame's outer edge (frame inside, wall outside) looks different and is rejected.
4. **The video never just disappears.** When the photo is lost, the overlay holds its last position for up to 1.5 s, then the video docks at the bottom of the screen and keeps playing (the same iframe gets a different transform; moving it in the DOM would reload it). When the photo is found again, it re-anchors.
5. **Re-finding a lost photo** works by searching wider around its last position for up to 8 s, or by reading the QR code again when close. **Still missing:** finding the photo from scratch, anywhere in view, at a distance where the QR code is unreadable. That needs the photo's appearance as a target (approach C, captured at the scan).

## Risks and open questions

- Per-frame QR detection may be too slow on mid-range phones. Mitigation in A2: read the QR code only every 10th frame while the edges hold the lock.
- Photos whose edges barely differ from their surroundings (white border on a white mat, dark photo in a dark frame on all sides). Mitigation to test: print guidance (AR-8) such as a thin dark keyline around the photo, or fall back to approach C.
- Glass glare on framed prints may defeat both the QR code and border detection.
- Social-app in-app browsers may block the camera, so the fallback must offer "open in browser".
