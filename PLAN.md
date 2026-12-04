# Storyglow: Plan

Last updated: 2026-12-04

The roadmap and where things stand. Each work item's detailed plan lives in `.claude/plan/plans/`. Requirement IDs refer to [PRD.md](PRD.md).

## Now

| Item | Plan | Status |
|---|---|---|
| Project setup: `.claude/` structure, skills, tools, doc templates | [ADR 0001](.claude/architecture/adr/0001-vendor-claude-tooling-into-the-project.md) | Done |
| PRD v0.1 from the product description | [PRD.md](PRD.md) | Done; MVP priorities and 8 open questions await confirmation |
| M1 AR feasibility spike | [plan](.claude/plan/plans/2026-12-04-m1-ar-feasibility-spike.md) | Next |

## Milestones

Viewer before creator: the viewer's frame tracking is the riskiest part, and the editor's coordinate system depends on the anchor the spike picks.

| # | Milestone | Goal | Requirements | Status |
|---|---|---|---|---|
| M0 | Foundation | Setup, PRD confirmed, open questions answered, git initialized | | In progress |
| M1 | AR feasibility spike | Pick a tracking approach that needs no photo upload; prove anchored YouTube playback on iOS Safari and Android Chrome inside Next.js; choose the AR libraries | AR-4–AR-8, TX-3, VW-2, VW-4 | Next |
| M2 | Viewer MVP | Scan → permission explainer → tracking → anchored video and 3D text → play/pause and tap-to-reveal → fallback. Uses a hand-written experience file | AR-3–AR-6, TX-1, TX-2, TX-4, TX-6, IN-2, IN-3, VW-1–VW-4 | Not started |
| M3 | Creator MVP | YouTube link check, scene editor with free 3D text placement and guides, element controls, live preview, drafts, publish, QR download with print guidance | AR-1, AR-2, AR-7, AR-8, TX-3, IN-1, ED-1–ED-5 | Not started |
| M4 | MVP launch | Device-matrix testing, accessibility, privacy and security review, YouTube policy review, hosting and stable QR domain | Non-functional requirements | Not started |
| M5 | v1.1 | Text animations, advanced styling, effects, 3D objects, info pop-up, call-to-action and link buttons | TX-5, TX-7, IN-4–IN-8 | Not started |
| Later | Extensions | Audio, multiple videos and scenes, then the PRD's future enhancements | IN-9–IN-11, PRD "Later" | Not started |

Dates are TBD until M1 shows how hard tracking really is.

## Next up

1. Confirm the PRD's MVP priorities and answer its open questions, especially 1 (frame setup) and 2 (editing without accounts).
2. Run the M1 spike as client-only pages in a throwaway Next.js app. `/ce-prototype` builds each prototype.
3. From the spike results, write ADR 0003 (tracking approach) and ADR 0004 (AR libraries), and fill in `.claude/techstacks/`.
4. Seed [DESIGN.md](DESIGN.md) with `/impeccable document` (seed mode). The brand basics are already in its Overview.

## Done

| Date | Item |
|---|---|
| 2026-12-04 | Project setup |
| 2026-12-04 | PRD v0.1 |
| 2026-12-04 | Framework chosen: Next.js |
| 2026-12-04 | GitHub repository details recorded in REPO.md |
| 2026-12-04 | Git initialized; first push to [SunilHumanabad/Storyglow](https://github.com/SunilHumanabad/Storyglow) |

## Decisions log

Significant decisions are ADRs in `.claude/architecture/adr/`. Smaller ones go here.

| Date | Decision |
|---|---|
| 2026-12-04 | Keep all project tooling and data inside the project folder (ADR 0001) |
| 2026-12-04 | Build and de-risk the viewer AR before the creator editor |
| 2026-12-04 | No creator photo upload, ever. Tracking must work from the QR code and the physical frame |
| 2026-12-04 | Build with Next.js 16, App Router ([ADR 0002](.claude/architecture/adr/0002-use-nextjs.md)) |
