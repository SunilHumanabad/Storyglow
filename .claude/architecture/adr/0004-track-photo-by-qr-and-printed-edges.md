# 0004. Track the photo by its QR code and its printed edges

Date: 2026-12-04
Status: Accepted

## Context

Creators never upload a photo (PRD AR-7), so the viewer cannot use the photo as a pre-made image target. The browser experience must still identify which experience to load (AR-4) and keep video and 3D content aligned with the physical photo as the phone moves (AR-5, AR-6), in iOS Safari and Android Chrome.

The M1 spike ([plan and results](../../plan/plans/2026-12-04-m1-ar-feasibility-spike.md)) measured this against a synthetic camera with known geometry, then on real cameras.

## Options considered

1. **QR code alone (prototype A):** the QR code's four corners define the plane. It finds the corners within 0.5–1.4 px, but a 30 mm code is a short lever: the far corners of a 150 mm photo land 14–68 px off, worst at steep angles, which need full-resolution QR detection (60–100 ms per frame).
2. **QR code plus the photo's printed edges (prototype A2):** the QR code identifies the experience and gives a first estimate; the photo's four edges, which span the whole photo, then pin the fit. Photo corners land within 0.6–1.6 px in every synthetic case, including blur and a 50° tilt.
3. **Frame border alone:** frames vary too much (mats, thin or ornate borders) to rely on without the QR code to locate them. Not built.
4. **Capture the photo at scan time and track it as an image target:** most robust once locked, but needs runtime target creation and is the most complex. Not built.
5. **Device motion or WebXR anchors:** a supplement for brief tracking loss, not a standalone method. Not built.

## Decision

Option 2. The viewer:

1. reads the QR code (identity and a first estimate of the photo's position);
2. refines that estimate against the photo's printed edges, nearest edges first, finding each edge as the straight line most sample points agree on (RANSAC) closest to the prediction;
3. keeps tracking by the edges alone while the QR code is covered, small or at a steep angle, re-reading the QR code only every 10th frame while the edges hold;
4. drives every layer from one plane-to-image homography: CSS `matrix3d` for flat content and the YouTube player, a three.js pose for 3D content.

## Consequences

- **Placement coordinates:** content is placed in millimetres on the photo's plane, origin at the photo's top-left corner, x right, y down. The editor works in the same units, from the frame setup the creator chooses (PRD ED-10).
- **Print rules (PRD AR-8):** the photo's edge must stand out from its surroundings, and the QR code's position relative to the photo must be known from the frame setup. A thin dark keyline around light photos, or a light one around dark photos, may become part of the printed layout.
- **The prototype's assumptions must be generalised in M2:** QR code in any corner, on the mat or beside the frame; photos with white borders; a frame border narrower than the edge-search range.
- **Performance:** QR detection is the slow step (40–100 ms with jsQR); edge snapping costs about 6–7 ms per frame. Faster QR detection (zxing-wasm, the native BarcodeDetector on Android) and a Web Worker are open choices for ADR 0005.
- **Verified so far:** synthetic camera (all cases above), the owner's laptop webcam and the owner's phone, both reported working. Still to verify: both iOS Safari and Android Chrome, glass glare, lighting and print-size variation (the M5 device matrix).
- **Fallback:** if real frames defeat edge detection, option 4 is the next approach to try.

## Amendment, 2026-12-04: tracking after the scan (A2.1)

The owner found that stepping back after the scan lost the video: the QR code became unreadable and the edges latched onto the frame's outer border. The decision stands; these details were added to it and verified (synthetic camera, then the owner's phone: "the video stays on the photo"):

- **Motion prediction:** the edge search starts from where the last two measurements say the photo is now, not where it was.
- **Edge signatures:** at a trusted lock (QR code and edges agree) the viewer records what each sample point of the photo's edge looks like across the edge, in plane millimetres and normalised for lighting. Afterwards only matching edge candidates count, so the frame's outer edge is rejected.
- **Losing the photo:** the overlay holds its last position for up to 1.5 s, then the video docks at the bottom of the screen and keeps playing; the viewer searches wider around the last position for up to 8 s and re-anchors when it finds the photo.
- **Known limit:** the QR code must be read once, from close enough (read at 30 cm, not at 75 cm, for a 30 mm code at 960 px detection). Finding the photo from scratch at a distance, with no QR code, would need approach 4.
