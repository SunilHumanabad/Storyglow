# Storyglow: Plan

Last updated: 2026-12-08

The roadmap and where things stand. Each work item's detailed plan lives in `.claude/plan/plans/`. Requirement IDs refer to [PRD.md](PRD.md).

## Now

| Item | Plan | Status |
|---|---|---|
| Project setup: `.claude/` structure, skills, tools, doc templates | [ADR 0001](.claude/architecture/adr/0001-vendor-claude-tooling-into-the-project.md) | Done |
| PRD v0.5: owner's decisions, QR domain, spike results | [PRD.md](PRD.md) | Done |
| Next.js app scaffolded at the repo root | [ADR 0002](.claude/architecture/adr/0002-use-nextjs.md) | Done |
| M1 AR feasibility spike | [plan](.claude/plan/plans/2026-12-04-m1-ar-feasibility-spike.md) | Done: tracking and video anchoring work on the owner's webcam and phone ([ADR 0004](.claude/architecture/adr/0004-track-photo-by-qr-and-printed-edges.md), [ADR 0005](.claude/architecture/adr/0005-ar-libraries-and-video-anchoring.md)) |
| M2 Viewer core | [plan](.claude/plan/plans/2026-12-04-2222-feat-viewer-core-plan.md) | Built on branch `feat/m2-viewer-core`: unit tests and the synthetic-camera check pass. Waiting for the owner's phone check and merge |
| M3 Creator core | [plan](.claude/plan/plans/2026-12-06-1351-feat-creator-core-plan.md) | Built on branch `feat/m3-creator-core` (on top of M2): unit tests and both browser checks pass. Password reset waits for an email service. Waiting for the Turso databases, the owner's check on the preview and the merge |

## Milestones

One release, 1.0, once every requirement in the PRD is built. The milestones set the build order: riskiest first, then the core, then the rest. Viewer before creator: the viewer's frame tracking is the riskiest part, and the editor's coordinate system depends on the anchor the spike picks.

| # | Milestone | Goal | Requirements | Status |
|---|---|---|---|---|
| M0 | Foundation | Setup, PRD decisions, git and GitHub, Next.js app, Vercel project connected | | Done |
| M1 | AR feasibility spike | Pick a tracking approach that needs no photo upload; prove anchored YouTube playback on phones; choose the AR libraries | AR-4–AR-8, TX-3, VW-2, VW-4 | Done |
| M2 | Viewer core | Scan → permission explainer → "move closer" until the QR code locks → tracking by the photo's edges → anchored video and 3D text → play/pause and tap-to-reveal → docked video and fallback. Promotes the spike's tracking code out of `app/spike/` and deletes the spike pages. Uses a hand-written experience file. From the owner's phone test: the video covers the whole photo, starts by itself with sound where the browser allows it, and shows no YouTube controls; camera zoom and a size control | AR-3–AR-6, AR-9, TX-1, TX-2, TX-4, TX-6, IN-2, IN-3, VW-1–VW-12 | Built, in review ([PR #1](https://github.com/SunilHumanabad/Storyglow/pull/1)) |
| M3 | Creator core | Creator accounts (sign-up, login, password reset), my experiences list, frame setup, YouTube link check, scene editor for desktop and phone with free 3D text placement and guides, element controls, live preview, drafts, publish, QR download with print guidance | AR-1, AR-2, AR-7, AR-8, TX-3, IN-1, ED-1–ED-10 | Built except password reset (waits for an email service), in review |
| M4 | Full feature set | Text animations and advanced styling, effects, 3D objects, info pop-up, call-to-action and link buttons, tap-to-play audio, several video moments, next and previous scenes | TX-5, TX-7, IN-4–IN-11 | Not started |
| M5 | Release 1.0 | Device-matrix testing, accessibility, privacy and security review, YouTube policy review, production on Vercel at `storyglow-zeta.vercel.app` | Non-functional requirements | Not started |
| After 1.0 | Extensions | The PRD's future enhancements | PRD "After release" | Not started |

Dates are TBD.

## Next up

1. Owner: check M2 on a phone through the Vercel preview of `feat/m2-viewer-core` (sign in to Vercel on the phone first). Print a test sheet from `/print/511F16RNHD` (QR code on the photo) or `/print/CFJCQZRNNQ` (QR code beside the frame) at 100%. Open the preview's `/x/<code>` page on the phone and point it at the sheet: scanning the code with the camera app opens `storyglow-zeta.vercel.app`, which serves M2 only after the merge. Try stepping back and pointing away, then merge. After the merge, scanning with the camera app works.
2. Owner, before M3's preview works: create two Turso databases (production and preview; free plan) and set `DATABASE_URL`, `DATABASE_AUTH_TOKEN` and `BETTER_AUTH_SECRET` in Vercel for Production and for Preview, with a different secret for each. See [ADR 0006](.claude/architecture/adr/0006-database-and-auth.md).
3. Owner: check M3 on the preview of `feat/m3-creator-core`: sign up, create an experience, edit it by touch on a phone, try it in AR, publish, and open the preview's `/x/<code>`. After the merge, create, publish and print one on production and scan it.
4. Owner: choose an email service (M3 plan OQ1); password reset is built once it is chosen.
5. Owner: pick the demo YouTube video (M2 plan OQ2); the demos use Blender's Big Buck Bunny until then.
6. Seed [DESIGN.md](DESIGN.md) with `/impeccable document` (seed mode); The viewer's and studio's screens are plain until then. The brand basics are already in its Overview.
7. Owner, before launch: decide the YouTube player-rules question (M2 plan OQ1): the player is bent into perspective, can render below 200 × 200 px, starts by itself and runs with `controls=0`.

## Done

| Date | Item |
|---|---|
| 2026-12-04 | Project setup |
| 2026-12-04 | PRD v0.1 |
| 2026-12-04 | PRD v0.2: owner's decisions |
| 2026-12-04 | Framework chosen: Next.js |
| 2026-12-04 | GitHub repository details recorded in REPO.md |
| 2026-12-04 | Git initialized; first push to [SunilHumanabad/Storyglow](https://github.com/SunilHumanabad/Storyglow) |
| 2026-12-04 | PRD v0.3: one release; free `vercel.app` domain |
| 2026-12-04 | Vercel connected: production at [storyglow-zeta.vercel.app](https://storyglow-zeta.vercel.app) |
| 2026-12-04 | Next.js 16.5 app scaffolded (TypeScript, Tailwind CSS 4, ESLint); builds and lints clean |
| 2026-12-04 | M1 AR feasibility spike: QR code + photo-edge tracking and the anchored YouTube video work on the owner's webcam and phone |
| 2026-12-05 | M2 viewer core built: `/x/<code>` viewer, tracker state machine, two demo experiences with printable test sheets; spike pages removed |
| 2026-12-08 | M3 creator core built: accounts, the studio's list and new-experience form, scene editor with autosave, 3D preview, try in AR, publish, QR download and print page |

## Decisions log

Significant decisions are ADRs in `.claude/architecture/adr/`. Smaller ones go here.

| Date | Decision |
|---|---|
| 2026-12-04 | Keep all project tooling and data inside the project folder (ADR 0001) |
| 2026-12-04 | Build and de-risk the viewer AR before the creator editor |
| 2026-12-04 | No creator photo upload, ever. Tracking must work from the QR code and the physical frame |
| 2026-12-04 | Build with Next.js 16, App Router ([ADR 0002](.claude/architecture/adr/0002-use-nextjs.md)) |
| 2026-12-04 | Host on Vercel's free Hobby plan ([ADR 0003](.claude/architecture/adr/0003-host-on-vercel-hobby.md)) |
| 2026-12-04 | Track the photo by its QR code and its printed edges ([ADR 0004](.claude/architecture/adr/0004-track-photo-by-qr-and-printed-edges.md)) |
| 2026-12-04 | Storyglow is free; creators log in with email and password; viewers never log in; editor works on desktop and phone |
| 2026-12-04 | QR codes use `storyglow-zeta.vercel.app` |
| 2026-12-04 | One release (1.0) once everything in the PRD is built; no staged MVP |
| 2026-12-04 | TypeScript, Tailwind CSS 4 and ESLint, from create-next-app's defaults |
| 2026-12-04 | The app lives at the repo root; spike prototypes are temporary routes inside it, not a separate app |
| 2026-12-04 | Track the photo by its edges after the QR scan; the video docks rather than disappears when the photo is lost (ADR 0004 amendment) |
| 2026-12-04 | jsQR, three.js and our own tracking code; YouTube iframe warped by CSS matrix3d ([ADR 0005](.claude/architecture/adr/0005-ar-libraries-and-video-anchoring.md)) |
| 2026-12-04 | Keep the spike pages until M2 promotes their tracking code, then delete `app/spike/` |
| 2026-12-06 | SQLite (Turso when deployed) and Better Auth for creator accounts ([ADR 0006](.claude/architecture/adr/0006-database-and-auth.md)) |
| 2026-12-06 | Password reset waits until an email service is chosen |
