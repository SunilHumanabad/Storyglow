# Storyglow: Plan

Last updated: 2026-12-04

The roadmap and where things stand. Each work item's detailed plan lives in `.claude/plan/plans/`. Requirement IDs refer to [PRD.md](PRD.md).

## Now

| Item | Plan | Status |
|---|---|---|
| Project setup: `.claude/` structure, skills, tools, doc templates | [ADR 0001](.claude/architecture/adr/0001-vendor-claude-tooling-into-the-project.md) | Done |
| PRD v0.4: owner's decisions recorded, QR domain set | [PRD.md](PRD.md) | Done |
| Next.js app scaffolded at the repo root | [ADR 0002](.claude/architecture/adr/0002-use-nextjs.md) | Done |
| M1 AR feasibility spike | [plan](.claude/plan/plans/2026-12-04-m1-ar-feasibility-spike.md) | In progress on branch `spike/m1-qr-anchor`: prototypes A and A2 (edge snapping) built and measured; A2 works on the owner's webcam and phone; ADR 0004 accepted |

## Milestones

One release, 1.0, once every requirement in the PRD is built. The milestones set the build order: riskiest first, then the core, then the rest. Viewer before creator: the viewer's frame tracking is the riskiest part, and the editor's coordinate system depends on the anchor the spike picks.

| # | Milestone | Goal | Requirements | Status |
|---|---|---|---|---|
| M0 | Foundation | Setup, PRD decisions, git and GitHub, Next.js app, Vercel project connected | | In progress: Vercel connection pending (owner) |
| M1 | AR feasibility spike | Pick a tracking approach that needs no photo upload; prove anchored YouTube playback on iOS Safari and Android Chrome; choose the AR libraries | AR-4–AR-8, TX-3, VW-2, VW-4 | In progress |
| M2 | Viewer core | Scan → permission explainer → tracking → anchored video and 3D text → play/pause and tap-to-reveal → fallback. Uses a hand-written experience file | AR-3–AR-6, TX-1, TX-2, TX-4, TX-6, IN-2, IN-3, VW-1–VW-5 | Not started |
| M3 | Creator core | Creator accounts (sign-up, login, password reset), my experiences list, frame setup, YouTube link check, scene editor for desktop and phone with free 3D text placement and guides, element controls, live preview, drafts, publish, QR download with print guidance | AR-1, AR-2, AR-7, AR-8, TX-3, IN-1, ED-1–ED-10 | Not started |
| M4 | Full feature set | Text animations and advanced styling, effects, 3D objects, info pop-up, call-to-action and link buttons, tap-to-play audio, several video moments, next and previous scenes | TX-5, TX-7, IN-4–IN-11 | Not started |
| M5 | Release 1.0 | Device-matrix testing, accessibility, privacy and security review, YouTube policy review, production on Vercel at `storyglow-zeta.vercel.app` | Non-functional requirements | Not started |
| After 1.0 | Extensions | The PRD's future enhancements | PRD "After release" | Not started |

Dates are TBD until M1 shows how hard tracking really is.

## Next up

1. Run the M1 spike as temporary pages under `app/spike/` (deleted when the spike ends). `/ce-prototype` builds each prototype.
2. Test the spike on phones: Vercel preview links for the spike branch, and HTTPS over Wi-Fi from the dev laptop.
3. From the spike results, write ADR 0004 (tracking approach) and ADR 0005 (AR libraries), and fill in `.claude/techstacks/`.
4. Seed [DESIGN.md](DESIGN.md) with `/impeccable document` (seed mode). The brand basics are already in its Overview.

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
