---
title: Storyglow Viewer Core (M2) - Plan
type: feat
date: 2026-12-04
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
deepened: 2026-12-04
---

# Storyglow Viewer Core (M2) - Plan

## Goal Capsule

- **Objective:** someone who scans a printed Storyglow frame's QR code with their phone sees that frame's own video and 3D message attached to the photo, keeps seeing them while moving around and stepping back, and still gets the video when their phone cannot run AR.
- **Means:** a permanent viewer page per experience in the existing Next.js app, built on the spike's QR-code-then-printed-edges tracking (KTD1, KTD4).
- **Authority:** the Requirements below (R-IDs) win on product behaviour; Key Technical Decisions (KTD-IDs) win on mechanism; units carry neither. [PRD.md](../../../PRD.md) and ADRs 0004–0005 are the upstream sources.
- **Stop conditions:** stop and ask the owner if the viewer address (R1) would have to change, if the YouTube question (OQ1) forces a product change before this work merges, or if moving the tracking code out of the spike makes the synthetic-camera check worse than 2 px on any case and the cause cannot be found.
- **Execution profile:** one pull request from a feature branch to `main`. Vercel builds a preview of the branch for phone testing.
- **Who finishes:** `ce-work` implements and verifies locally; the owner checks it on a phone through the preview link and approves the merge.

---

## Product Contract

### Summary

M2 builds the page a Storyglow QR code opens: `storyglow-zeta.vercel.app/x/<code>`. It takes the viewer from the camera explanation through "move closer" and tracking to the video and 3D text pinned on the photo, docks the video when the photo is lost, and falls back to a plain video player on phones that cannot do AR. Experiences come from a file in the repository; the spike's tracking code becomes the product's tracking module, and the spike pages are removed.

### Problem Frame

The M1 spike proved the method on the owner's laptop and phone: the QR code is read once, the photo's printed edges track it afterwards, and the YouTube video stays on the photo even after stepping back. But it exists only as a test page tied to one fixed test sheet, with debugging controls on screen. A printed frame needs an address that never changes, content of its own, and a viewer that guides a first-time visitor and never leaves them looking at a bare camera view. M3 (the editor) will write experiences into the same shape this milestone reads, so the data shape and the address chosen here last.

### Key Decisions

- **Track the photo by its QR code once, then by its printed edges.** Governs R5, R6. (session-settled: user-directed — chosen over capturing the photo as an image target: the owner picked edge snapping after seeing the spike's measurements)
- **Keep tracking after the scan without the QR code.** Governs R5, R10. (session-settled: user-directed — chosen over QR-only tracking, which lost the video when the owner stepped back from the photo)
- **QR codes point at `storyglow-zeta.vercel.app`.** Governs R1. (session-settled: user-directed — chosen over a custom domain: it is free)
- **Anyone with the code can view; no login.** Governs R2. (session-settled: user-approved — over private experiences)
- **The address is `/x/<code>` with a code nobody can guess.** Governs R1. (session-settled: user-approved — confirmed knowing it can never change once frames are printed)
- **The QR code may sit anywhere the frame setup allows.** Governs R6. (session-settled: user-approved — over supporting only the spike's bottom-right corner)
- **Screens get a plain, functional look in M2.** Governs R3, R4, R11. (session-settled: user-approved — over a brand design pass now, which waits for DESIGN.md)
- **Automated tests guard the tracking.** Governs R15. (session-settled: user-approved — the tracking math and the simulated-camera check, so later changes cannot quietly break tracking)

### Requirements

**Opening an experience**

- R1. Each experience has a permanent public address, `storyglow-zeta.vercel.app/x/<code>`. The code is 10 characters nobody can guess and is read without regard to letter case. An unknown code shows a friendly "not found" page. (PRD AR-3, AR-4)
- R2. Viewing needs no login and no app, and experience pages ask search engines not to index them. (PRD AR-3, VW-5)
- R3. Before the browser's camera prompt, the page explains why it needs the camera and offers to watch the video without AR. (PRD VW-1)

**Finding and tracking the frame**

- R4. Until this experience's QR code is read, the page asks the visitor to point at the code and move closer. A different Storyglow frame's code is not used to track this page; the page offers a link to that frame's own experience instead. (PRD VW-8, AR-4)
- R5. Once the code is read, the photo is tracked by its printed edges, including from further away, at an angle, and with the code covered. (PRD AR-5, AR-6, VW-6)
- R6. Tracking works with the QR code anywhere the frame setup allows: on the print in any corner, on the mat, or beside the frame. (PRD ED-10)

**Content on the photo**

- R7. The video plays in YouTube's embedded player covering the whole photo, with text and reveals around it (PRD AR-9). It starts by itself, with sound where the browser allows it, once the photo is found; tapping the video plays and pauses it, with no YouTube controls shown. (PRD AR-6, IN-2, VW-4, VW-9, VW-12)
- R8. Each text element shows as 3D text with depth and its own wording, position, size, colour, depth, alignment and rotation; an experience can have several. (PRD TX-1, TX-2, TX-4, TX-6)
- R9. Tapping a marked element reveals its hidden message, attached to the frame. (PRD IN-3)
- R10. When the photo leaves the view, the content holds its place briefly, then the video docks on screen and keeps playing; everything re-attaches when the photo is found. (PRD VW-7)
- R11. A phone or browser that cannot run AR gets a short explanation and the video in a normal player. This covers a refused camera, no camera access, no WebGL, and in-app browsers that block the camera. (PRD VW-2)
- R12. Text, buttons and messages stay readable on phones and never cover the video player. (PRD VW-3; YouTube's embedded-player rules)

**Content source**

- R13. Experiences are defined in a typed file in the repository; there is no editor or database yet. Two demo experiences exist, one with the QR code on the print and one beside the frame, each with a printable test sheet.

**Engineering**

- R14. The spike's tracking code becomes the product's tracking module, and the spike pages, font location and test harness paths are retired.
- R15. Automated tests cover the tracking math, edge snapping on synthetic images, the tracking states, and the experience data; the synthetic-camera check runs against the real viewer.

### Acceptance Examples

- AE1. **Covers R4, R5.** Given the demo frame and a phone 30 cm away, when the visitor opens the page and starts the camera, then the page says "move closer" until the code is read, and tracks the photo within a second of reading it.
- AE2. **Covers R5, R10.** Given a tracked photo with the video playing, when the visitor steps back to 75 cm, where the QR code is unreadable, then the video stays on the photo.
- AE3. **Covers R10.** Given a tracked photo with the video playing, when the visitor points the phone away for two seconds, then the video docks and keeps playing, and re-attaches to the photo when the phone comes back.
- AE4. **Covers R4.** Given the page for experience A, when the camera sees experience B's QR code, then nothing attaches to B's photo and the page offers a link to B's experience.
- AE5. **Covers R11.** Given a visitor who refuses the camera, when the browser reports the refusal, then the page explains how to allow it and shows the video in a normal player.

### Scope Boundaries

- Creating or editing experiences, accounts, a database, publishing, frame-setup screens and the creator's QR download belong to M3.
- Effects, animations, 3D objects, audio, several videos and scenes belong to M4.
- The brand visual design waits for DESIGN.md; M2 screens are plain and functional.
- Considered and not built: custom play/pause buttons through YouTube's IFrame Player API. The player's own controls meet R7 and keep everything off the player (R12). Revisit if M4's interactions need scripted playback.
- Considered and not built: runtime validation of experience data. M2's data is a typed file checked by tests; M3 adds validation when people enter data.

#### Deferred to Follow-Up Work

- Re-finding a lost photo from scratch, anywhere in view and at a distance, without the QR code (ADR 0004, approach 4). Trigger: real visitors losing the photo and not recovering by pointing back where it was.
- QR decoding in a Web Worker. Trigger: the camera preview stutters on phones while searching for the code.
- Estimating the camera's field of view from the tracking, instead of assuming 60°, so 3D text depth is right on every phone.
- Replacing the Next.js starter home page at `/`.
- A CI workflow that runs lint, build and tests on every pull request.
- The device matrix (both phone platforms, glare, lighting, print sizes) in M5.

### Open Questions

- OQ1. **YouTube's embedded-player rules (owner decision before launch; does not block this work).** The player is bent into perspective to sit on the photo, and at a distance it renders smaller than YouTube's 200 × 200 px minimum. The rules forbid changes to the player that the API documentation does not describe, and require at least 200 × 200 px. This plan builds R5 and R10 as requested. Before launch the owner chooses one: accept the risk; dock the video whenever it would render below 200 px; or ask YouTube for clarification.
- OQ2. **Demo video (does not block).** Which YouTube video should the two demo experiences use? The owner's own video is best. The implementer uses any embeddable video until then.

### Sources

- [PRD.md](../../../PRD.md) v0.5: requirements cited above.
- [ADR 0004](../../architecture/adr/0004-track-photo-by-qr-and-printed-edges.md) with its amendment, and [ADR 0005](../../architecture/adr/0005-ar-libraries-and-video-anchoring.md).
- [M1 spike plan](2026-12-04-m1-ar-feasibility-spike.md): measured results, findings, and known limits.
- Prototype: `app/spike/` in this repository, final state at git tag `spike-m1` (`app/spike/lib/homography.ts`, `app/spike/lib/edges.ts`, `app/spike/qr-anchor/qr-anchor.tsx`). The spike plan's Results and Findings sections are its decisions record. This citation is best effort: if the prototype is gone, it is not a blocker, and this plan's requirements govern any disagreement.
- YouTube Required Minimum Functionality, https://developers.google.com/youtube/terms/required-minimum-functionality: player size ("at least 200px by 200px"), overlays ("must not display overlays, frames, or other visual elements in front of any part"), and player changes ("must not make changes to the YouTube player that are not explicitly described by the API documentation").

---

## Planning Contract

### Key Technical Decisions

- KTD1. **One route per experience, prerendered from the experience file.** `app/x/[code]/page.tsx` reads the experience, `generateStaticParams` lists the known codes, and an unknown code calls `notFound()`. With Cache Components on, `dynamicParams` is unavailable, so the page itself must reject unknown codes (`node_modules/next/dist/docs/app/api-reference/functions/generate-static-params.md`). Next.js on Vercel was the owner's instruction rather than an option they weighed; checked here against what the viewer needs, it fits, because the viewer is a static page plus client-only code.
- KTD2. **Codes are 10 characters of uppercase Crockford base32; the QR code carries the address in capitals.** The canonical address stays `/x/<code>` (R1). The QR code encodes `HTTPS://STORYGLOW-ZETA.VERCEL.APP/X/<CODE>`, which fits QR alphanumeric mode: one version smaller than the lowercase form, so its squares are about 13% bigger at the same print size and readable from further away (the M1 limit). A rewrite in `next.config.ts` serves `/X/<code>` as `/x/<code>`. Codes compare case-insensitively.
- KTD3. **The experience shape uses millimetres on the photo's plane** (origin at the photo's top-left corner, x right, y down; ADR 0004). It holds the photo size, the QR code's rectangle (anywhere in the plane, R6), the video rectangle, text elements and reveal elements. It is a TypeScript type in `lib/experiences/`; M3 stores the same shape.
- KTD4. **Tracking lives in `lib/ar/`, with the per-frame logic as a pure state machine.** `homography.ts` and `edges.ts` move from `app/spike/lib/`. A new `tracker.ts` takes the spike component's frame loop (code check, edge snap, motion prediction, edge signatures, hold, dock and re-find) as a function from (previous state, frame measurements, time) to the next state. React components only render that state, and tests drive it without a browser. Chosen over keeping the loop inside the React component, as the spike did, where only a browser run could test it. The edge snapper's QR exclusion zone comes from the experience's QR rectangle instead of the test sheet's constants.
- KTD5. **The YouTube player is the topmost layer.** From bottom to top: camera video, WebGL (3D text), our interface, then the warped layer holding the player. Nothing can be drawn over the player by construction (R12, YouTube overlays rule). Reveal messages and buttons live in the warped layer or the interface, positioned outside the video rectangle. The player is the `youtube-nocookie.com` embed with `playsinline=1`; YouTube's controls are turned off with `controls=0` and `fs=0`, and tapping the video plays and pauses it (R7, PRD VW-12).
- KTD6. **Docking changes the warped layer's transform, never its place in the page.** Moving the iframe in the DOM would reload the video (ADR 0004 amendment). The hold and dock timings (1.5 s, re-find for 8 s) come from the spike and live in `tracker.ts`.
- KTD7. **AR support is checked before asking for the camera.** The checks are a secure context, `navigator.mediaDevices.getUserMedia`, WebGL, and a short list of in-app browser user agents (Instagram, Facebook, TikTok, LINE, WeChat). After the prompt, `getUserMedia` error names (`NotAllowedError`, `NotFoundError`, `NotReadableError`) choose the fallback message (R11). Every screen offers "watch without AR" (R3).
- KTD8. **Tests use Vitest in a Node environment.** `lib/ar` and `lib/experiences` are pure TypeScript, so no browser or React test library is needed. Edge snapping is tested on synthetic images rasterised in the test from a known homography. Chosen over jsdom and React Testing Library: they add dependencies without reaching the code most likely to break, and the synthetic-camera run already exercises the screens. The spike's synthetic-camera harness moves to `tests/e2e/` and targets the viewer; it reads a `data-tracking-state` attribute and a debug panel shown with `?debug=1`. It runs under Vitest with a separate config that `npm test` leaves out, because plain Node cannot resolve the extensionless imports inside `lib/`.
- KTD9. **A printable test sheet per experience at `/print/[code]`.** It places the QR code (KTD2 form) and a placeholder photo at the frame setup's geometry, in millimetres for 100% printing. It seeds M3's QR download (PRD AR-8).
- KTD10. **QR decoding stays on the main thread at 960 px.** It runs every frame while searching and every 10th frame while the edges hold (spike). A Web Worker is deferred until phones show stutter.
- KTD11. **three.js and jsQR load when the visitor taps "Start camera",** through dynamic imports in the client component, so the page itself stays small. The 3D-text font (Droid Sans Bold, Apache-2.0, placeholder until DESIGN.md) moves to `public/fonts/` with its NOTICE.

### High-Level Technical Design

How the pieces connect, and what one camera frame goes through:

```mermaid
flowchart TB
  QR[Printed QR code] --> Page["app/x/[code]/page.tsx (server)"]
  Data[lib/experiences] --> Page
  Page --> Viewer["viewer.tsx (client): screens"]
  Viewer --> Stage["ar-stage.tsx (client): camera and layers"]
  Stage -->|camera frame, time| Tracker[lib/ar/tracker.ts]
  Tracker --> Detect[jsQR: code and corners]
  Tracker --> Snap[lib/ar/edges.ts: edge snap]
  Snap --> H[lib/ar/homography.ts]
  Tracker -->|state + homography| Stage
  Stage --> GL[WebGL layer: 3D text]
  Stage --> Flat[Warped layer: YouTube player, reveals]
  Viewer --> Fallback[fallback.tsx: plain player]
```

The viewer's states. The tracker owns the transitions from `searching` onward:

```mermaid
stateDiagram-v2
  [*] --> intro: page loads, AR supported
  [*] --> fallback: AR not supported
  intro --> starting: tap Start camera
  intro --> fallback: tap Watch without AR
  starting --> fallback: camera refused or failed
  starting --> searching: camera running
  searching --> searching: no code, or another frame's code
  searching --> tracking: this code read and edges agree
  tracking --> holding: photo lost
  holding --> tracking: photo found
  holding --> docked: lost for 1.5 s
  docked --> tracking: photo found again
  docked --> docked: after 8 s the edge re-find stops, QR reading continues
```

### Output Structure

```text
app/
  x/[code]/page.tsx         viewer route (server)
  x/[code]/not-found.tsx
  x/[code]/viewer.tsx       screens (client)
  x/[code]/ar-stage.tsx     camera, layers, 3D text (client)
  x/[code]/fallback.tsx
  print/[code]/page.tsx     printable test sheet
lib/
  ar/homography.ts          from app/spike/lib/
  ar/edges.ts               from app/spike/lib/
  ar/tracker.ts             per-frame state machine
  ar/support.ts             AR support checks
  experiences/types.ts
  experiences/codes.ts      code format, addresses, QR form
  experiences/demo.ts       two demo experiences
  experiences/index.ts      lookup
public/fonts/               3D-text font and NOTICE
tests/
  ar/*.test.ts
  experiences/*.test.ts
  e2e/synthetic-camera.e2e.ts  harness (from .claude/plan/plans/spike-m1/)
vitest.config.mts
vitest.e2e.config.mts
```

### System-Wide Impact

- **A permanent public address.** Once a frame is printed, its `/x/<code>` address and the capital-letter QR form are fixed for good: the route, the code alphabet and the `/X/` rewrite must not change after this merges (R1, KTD2).
- **Production routes change.** Merging removes `/spike/*` from `storyglow-zeta.vercel.app`, so the owner's spike test links stop working; the demo sheets at `/print/<code>` replace them.
- **Privacy.** Experience pages are personal: they ask search engines not to index them (R2), camera frames stay on the phone, and the video uses YouTube's privacy-enhanced embed domain.
- **Page weight.** The page HTML is prerendered; three.js and jsQR load only after "Start camera" (KTD11).
- **M3 builds on this.** M3's database stores the experience shape (KTD3) and its QR download prints the code format (KTD2).

### Risks & Dependencies

- **YouTube's player rules** (OQ1): built as requested; the owner decides before launch.
- **Real frames differ from the test sheet**: white print borders, mats and glass glare can hide the photo's edge. The tracker's trust checks then keep the last good position or fall back to the QR code, M5 measures it, and ADR 0004's approach 4 is the next step if it fails. Accepted for M2.
- **Field of view is assumed to be 60°**: on phones whose camera differs, 3D text depth lands slightly off; flat content (video, reveals) is unaffected. Accepted; estimation is deferred.
- **The `/X/` rewrite under Cache Components**: the Next.js docs list no restriction, but U4 must confirm that `/X/<CODE>` serves the prerendered page. If it does not, use a redirect, which costs one extra round trip.
- **Vercel Hobby limits**: M2 serves static pages and client code with no server functions, well inside the free plan.
- **Test tooling**: Vitest 5 needs Node 24.15 or later; this machine has Node 26.13, and Vercel's build does not run the tests.

### Implementation Constraints

- Before writing Next.js code, read the matching guide in `node_modules/next/dist/docs/` (`AGENTS.md`); Next.js 16 differs from older versions.
- Keep the Tailwind, ESLint and TypeScript exclusions for `.claude/` and the tool folders in place (`.claude/techstacks/nextjs.md`).
- Camera frames never leave the device (PRD privacy requirement).

---

## Implementation Units

### U1. Tracking module and test setup

- **Goal:** the spike's tracking math lives in `lib/ar/` with unit tests, and the project can run tests.
- **Requirements:** R6, R14, R15
- **Dependencies:** none
- **Files:** `lib/ar/homography.ts`, `lib/ar/edges.ts` (moved from `app/spike/lib/`), `vitest.config.mts`, `package.json` (`test` script, Vitest dev dependencies), `tests/ar/homography.test.ts`, `tests/ar/edges.test.ts`, `tests/ar/synthetic-image.ts` (test helper)
- **Approach:**
  1. Move `homography.ts` and `edges.ts` into `lib/ar/` and point the spike imports at them, so the spike keeps working until U7 removes it.
  2. Give the edge snapper the QR rectangle as an input instead of reading `app/spike/lib/sheet.ts`, so the exclusion zone follows the frame setup (R6, KTD4). A QR rectangle outside the photo excludes nothing.
  3. Add Vitest per KTD8, leaving `tests/e2e/` out of `npm test`.
- **Patterns to follow:** the spike verified the math with one-off numeric checks outside the repository (exact homography, pose reprojection, `matrix3d` equivalence); these tests make them permanent.
- **Test scenarios:**
  - A homography from four exact correspondences maps every photo corner within 1e-6 px.
  - `cssMatrix3d` applied to three points equals the homography within 1e-6 px.
  - The pose from a homography reprojects points 4 mm and 20 mm off the paper within 1e-6 px for a known 1108 px focal length.
  - Edge snap on a synthetic 960 × 540 image (photo 150 × 100 mm in a 10 mm dark frame, 30° tilt) starting from a homography 12 px off lands all four photo corners within 0.5 px.
  - Edge snap with a dark photo edge against a dark frame (the spike's failing case) still lands within 1 px, choosing the photo edge over the frame's outer edge.
  - With recorded edge signatures and a prediction offset by the frame's width, the snap rejects the frame's outer edge.
  - A QR rectangle in the bottom-left corner excludes the samples next to it, and a QR rectangle beside the frame excludes none.
  - With only three visible edges and QR corners supplied, the snap succeeds; with three edges and no QR corners, it reports the missing edge.
- **Verification:** the tests pass, and the spike page still tracks in the synthetic-camera harness at the same accuracy as its recorded results.

### U2. Experience model and demo data

- **Goal:** a typed experience shape, code helpers, and two demo experiences that the viewer and test sheet read.
- **Requirements:** R1, R6, R7, R8, R9, R13
- **Dependencies:** none
- **Files:** `lib/experiences/types.ts`, `lib/experiences/codes.ts`, `lib/experiences/demo.ts`, `lib/experiences/index.ts`, `tests/experiences/codes.test.ts`, `tests/experiences/demo.test.ts`
- **Approach:**
  1. Define the shape per KTD3: photo size; QR rectangle; video (YouTube ID and rectangle, defaulting to 16:9 across the photo); text elements (wording, position, size, colour, depth, alignment, rotation); reveal elements (trigger rectangle and message).
  2. `codes.ts` validates the 10-character Crockford base32 code, normalises letter case, builds the canonical address, and builds the capital-letter QR form (KTD2).
  3. Two demos: one with the QR code inside the photo's bottom-right corner (the spike's sheet geometry), and one with it beside the frame on the right. Each has two text elements and one reveal. Each uses a placeholder YouTube ID until OQ2 is answered.
  4. `index.ts` finds an experience by code, ignoring letter case, and lists all codes for KTD1.
- **Test scenarios:**
  - A valid code in lowercase finds the same experience as in uppercase.
  - Codes with excluded letters (I, L, O, U), the wrong length, or other characters are rejected.
  - The QR form of a demo address uses only QR alphanumeric characters, and encodes at a lower QR version than the lowercase address (using `qrcode`'s version calculation).
  - Every demo has a unique code, a well-formed YouTube ID, a video rectangle that does not overlap any reveal or text element on the plane, and a QR rectangle that does not overlap the video rectangle.
- **Verification:** the tests pass, and both demos load by code.

### U3. Tracker state machine

- **Goal:** one pure function decides, frame by frame, what the viewer is tracking and where the photo is.
- **Requirements:** R4, R5, R6, R10, R15
- **Dependencies:** U1, U2
- **Files:** `lib/ar/tracker.ts`, `tests/ar/tracker.test.ts`
- **Approach:**
  1. Carry over the spike component's frame logic (`app/spike/qr-anchor/qr-anchor.tsx`): QR read, every-10th-frame re-check while locked (KTD10), edge snap, motion prediction, signature capture at a trusted lock, smoothing, hold, dock and re-find (KTD6).
  2. The input is the previous state, the frame's measurements (decoded payload and corners, or none) plus the image for edge snapping, the experience, and the time. The output is the next state: `searching`, `tracking`, `holding` or `docked`, the photo corners, a "wrong frame" payload when another Storyglow code is in view (R4), and debug numbers.
  3. Compare the decoded payload's code with the experience's code ignoring letter case; another Storyglow code never starts tracking.
- **Execution note:** write the state transition tests first; the spike shows the behaviour, but it has never been checked state by state.
- **Test scenarios:**
  - Covers AE1. From `searching`, a frame with this experience's code and agreeing edges moves to `tracking` with photo corners within 1 px of the synthetic truth.
  - Covers AE4. A frame with another Storyglow experience's code stays `searching` and reports that code as the wrong frame.
  - A frame with a non-Storyglow QR code stays `searching` with no wrong-frame report.
  - Covers AE2. A sequence of synthetic frames stepping from 30 cm to 75 cm, with the code unreadable after the first frames, stays `tracking` and ends within 3 px of the true far position.
  - Covers AE3. No photo for 0.4 s moves to `holding`, 1.5 s moves to `docked`, and a found photo moves back to `tracking`. After 8 s without the photo, the edge re-find around the last position stops, the state stays `docked`, and QR reading continues.
  - While `tracking`, QR decoding is requested on every 10th frame only.
- **Verification:** the tests pass with no browser.

### U4. Viewer route and screens

- **Goal:** the permanent page at `/x/<code>` with its screens, fallback and not-found page.
- **Requirements:** R1, R2, R3, R4, R11, R12
- **Dependencies:** U2, U3
- **Files:** `app/x/[code]/page.tsx`, `app/x/[code]/not-found.tsx`, `app/x/[code]/viewer.tsx`, `app/x/[code]/fallback.tsx`, `lib/ar/support.ts`, `next.config.ts` (rewrite for `/X/<code>`), `tests/ar/support.test.ts`
- **Approach:**
  1. The server page follows KTD1: known codes prerendered, unknown codes `notFound()`, and page metadata with the title "Storyglow" and `robots: noindex` (R2).
  2. The client viewer runs the states in the High-Level Technical Design's state diagram up to `searching`, then hands over to the AR stage (U5).
  3. The intro screen explains the camera use and offers "Start camera" and "Watch without AR" (R3). The searching screen says to point at the frame's QR code and move closer, and shows a link when the tracker reports another frame's code (R4).
  4. The fallback screen chooses its message from KTD7's checks and the camera error, and shows the video in a normal embedded player (R11).
  5. Stop the camera on unmount and when the page is hidden; with Cache Components, a page left by navigation stays mounted but hidden and its effects clean up (`node_modules/next/dist/docs/app/api-reference/config/next-config-js/cacheComponents.md`).
- **Patterns to follow:** the spike's start-on-tap flow and effect cleanup in `app/spike/qr-anchor/qr-anchor.tsx`.
- **Test scenarios:**
  - The support check reports "unsupported" without a secure context, without `getUserMedia`, or without WebGL, and "in-app browser" for an Instagram user-agent string.
  - Each camera error name maps to its message: refused, no camera, or camera busy.
  - Covers AE5. A refused camera leads to the fallback with the allow-camera explanation (checked in the synthetic-camera run in U7, with the camera permission denied).
  - Test expectation for the screens themselves: covered by the synthetic-camera run in U7. Vitest does not render async Server Components (`node_modules/next/dist/docs/app/guides/testing/vitest.md`).
- **Verification:** `/x/<demo code>` and `/X/<DEMO CODE>` both open the intro screen, `/x/AAAAAAAAAA` shows the not-found page, and the production build lists both demo codes as prerendered.

### U5. AR stage and content

- **Goal:** the camera view with the video, 3D text and reveals attached to the photo, docking when lost.
- **Requirements:** R5, R7, R8, R9, R10, R12
- **Dependencies:** U3, U4
- **Files:** `app/x/[code]/ar-stage.tsx`, `public/fonts/droid_sans_bold.typeface.json`, `public/fonts/droid_sans_NOTICE.txt` (moved from `public/spike/`)
- **Approach:**
  1. Layers in KTD5's order. The warped layer holds the YouTube player at the experience's video rectangle and the reveal triggers and messages at theirs. The WebGL layer builds one 3D text mesh per text element (R8).
  2. Feed each camera frame and the time to the tracker (U3), and render its state: the homography for `tracking` and `holding`, the dock transform for `docked` (KTD6).
  3. A reveal trigger is a button in the warped layer; tapping it shows its message card in the warped layer (R9). Triggers never sit on the player (R12), and each keeps an on-screen tap area of at least 44 × 44 CSS px however far away the photo is.
  4. `?debug=1` shows the spike's numbers panel and edge points, and the stage sets `data-tracking-state` for the harness (KTD8).
  5. Load three.js and jsQR on "Start camera" (KTD11).
- **Patterns to follow:** the spike stage in `app/spike/qr-anchor/qr-anchor.tsx` (layer setup, three.js text, dock transform), without its settings panel.
- **Test scenarios:**
  - Covers AE2. In the synthetic-camera step-back scene, the warped layer stays within 3 px of the true far position for the whole hold (U7 runs it).
  - Covers AE3. In the swing-away scene, `data-tracking-state` goes `tracking`, `holding`, `docked`, `tracking`, and the player's iframe element is the same node throughout.
  - The player's iframe is the topmost element at its own centre point in every state (checked with `elementFromPoint` in the harness).
  - Every text element in a demo produces a mesh, and changing a text element's colour in the data changes its material colour.
- **Verification:** the U7 harness cases pass, and on a phone the video and 3D text sit on the printed demo frame.

### U6. Printable test sheet

- **Goal:** a page that prints each demo frame's QR code (and a placeholder photo) at its real size and position.
- **Requirements:** R13
- **Dependencies:** U2
- **Files:** `app/print/[code]/page.tsx`
- **Approach:** draw the photo placeholder, frame border and QR code in millimetres from the experience's frame setup, with the QR code in its capital-letter form (KTD2, KTD9). Known codes are prerendered; unknown codes 404. The screen version notes "print at 100%".
- **Patterns to follow:** `app/spike/marker/page.tsx` and `app/spike/marker/sheet-qr.tsx` (QR as an SVG path, sizes in mm).
- **Test scenarios:**
  - The beside-the-frame demo prints its QR code outside the frame border at the setup's offset (checked in the U7 harness by rendering the sheet).
  - Test expectation for layout beyond that: none; the page is a static print layout whose geometry the harness verifies.
- **Verification:** both demo sheets print with the QR code at its set size; the phone camera app opens the matching `/x/` page from each.

### U7. Retire the spike and point the checks at the viewer

- **Goal:** the spike's pages and paths are gone, and the synthetic-camera harness checks the real viewer.
- **Requirements:** R14, R15
- **Dependencies:** U1, U5, U6
- **Files:** delete `app/spike/` and `public/spike/`; move `.claude/plan/plans/spike-m1/e2e.mts` to `tests/e2e/synthetic-camera.e2e.ts`; `vitest.e2e.config.mts`; `package.json` (`test:e2e` script); `.claude/plan/plans/2026-12-04-m1-ar-feasibility-spike.md` (harness link); `.claude/techstacks/README.md`, `.claude/techstacks/nextjs.md`, `CLAUDE.md`, `PLAN.md` (paths and status, per `.claude/rules/docs-maintenance.md`)
- **Approach:**
  1. Point the harness at `/print/<code>` for the camera scenes and at `/x/<code>?debug=1` for the cases. Read `data-tracking-state` instead of the spike's text panel.
  2. Keep every spike case (moderate, blurred, steep, far, step back, swing away), and run the step-back and swing-away cases for both demos.
  3. Add a denied-camera case (AE5) and an element-on-top check (U5).
  4. Run it through `vitest.e2e.config.mts` so it can import `lib/` modules; plain Node failed on their extensionless imports during the spike.
- **Test scenarios:**
  - Each static case lands within 2 px of its recorded spike result (photo corners).
  - The step-back case stays within 3 px of the far pose for the whole hold, for both demos.
  - The denied-camera case shows the fallback with the video player.
- **Verification:** no source, config or test file references `app/spike` or `public/spike` (plans and ADRs keep their historical references), the build no longer lists `/spike` routes, and the harness passes against a production build.

---

## Verification Contract

| Check | Command | When |
|---|---|---|
| Lint | `npm run lint` | Every unit |
| Unit tests | `npm test` (Vitest, added in U1) | Every unit after U1 |
| Production build | `npm run build` | Every unit; it also type-checks |
| Synthetic camera | `npm run test:e2e` (Vitest e2e config) against `npm run build && npx next start -p 3124` (needs Chrome at `/usr/bin/google-chrome` or `CHROME`) | U1 (spike, unchanged accuracy), U5–U7 (viewer) |
| Phone | Open each demo's `/x/` page from its printed sheet on the Vercel preview of the branch | Before asking the owner to merge |

The synthetic-camera thresholds are the spike's recorded results in [the M1 spike plan](2026-12-04-m1-ar-feasibility-spike.md): within 2 px on static cases, within 3 px through the step-back hold.

---

## Definition of Done

- Every requirement R1–R15 is met, and AE1–AE5 pass where the harness or tests can check them.
- Lint, unit tests, build and the synthetic-camera check pass on the branch.
- The owner has opened both demo frames on a phone from the Vercel preview and seen the video stay on the photo while stepping back.
- No spike code, route or asset remains, and no abandoned experiment from this work is left in the diff.
- Docs updated per `.claude/rules/docs-maintenance.md`: `PLAN.md` (M2 status), `.claude/techstacks/` paths, `CLAUDE.md`, and the spike plan's harness link.
- OQ1 is recorded in `PLAN.md` as a release gate for M5 if the owner has not answered it.
