# Architecture

Last updated: 2026-12-08

Status: the viewer route is built (M2): `app/x/[code]/`, with tracking in `lib/ar/` (QR code, then the photo's printed edges; ADR 0004, 0005). The creator core is built (M3, in review): accounts with Better Auth, experiences in SQLite (Turso when deployed; ADR 0006), the studio at `app/studio/`. Password reset waits for an email service. The framework (Next.js) and hosting (Vercel Hobby) are decided. Requirement IDs refer to [PRD.md](../../PRD.md).

## System context

| Actor or system | Role |
|---|---|
| Creator | Logs in, builds an experience in a desktop or phone browser, downloads its QR code, prints it on or beside the frame |
| Viewer | Scans the QR code with a phone and views the experience in the phone's browser, with no login |
| Printed frame and QR code | Physical anchor. The QR code says which experience to load; the frame (or the code) is the visual reference for AR |
| YouTube | External video source, played only through its embedded player, never downloaded or re-hosted |
| Email service | Sends password-reset emails. Free tier, TBD |

## Building blocks

One Next.js app ([ADR 0002](adr/0002-use-nextjs.md)):

| Part | Responsibility | Requirements |
|---|---|---|
| Creator accounts | Sign-up, login, logout (Better Auth, `lib/auth.ts`); password reset waits for an email service. Every experience belongs to one account | ED-6, ED-7 |
| Creator editor | My experiences list, frame setup, YouTube link input, scene editor (mouse and touch), 3D text placement, interactions, live preview, drafts, publish, QR download (`app/studio/`, `lib/editor/`) | AR-1, AR-2, AR-8, TX-*, IN-1, ED-* |
| Viewer route | The URL in the QR code. Explains the camera permission, loads the experience, runs AR, shows the fallback | AR-3–AR-6, VW-* |
| AR runtime (client only) | Camera feed; QR code read once, then the photo tracked by its printed edges; 3D text in WebGL; the YouTube player anchored with a CSS 3D transform, docked when the photo is lost (ADR 0004, 0005) | AR-5, AR-6, TX-2, TX-3, VW-6, VW-7 |
| Server code | Save drafts (version-checked), publish, serve published experiences, check YouTube links: Server Actions over `lib/experiences/store.ts`, which checks the owner and validates every body | AR-1, AR-4, ED-4, ED-5 |
| Storage | Creator accounts (email, password hash), sessions, rate limits and experiences (code, draft, published version). SQLite: Turso when deployed, a local file in development ([ADR 0006](adr/0006-database-and-auth.md)); see DATABASE.md | ED-4–ED-8, ED-10 |

## Key flows

1. **Publish:** creator logs in and creates an experience, which gets its permanent, unguessable code at once → every edit saves as a draft, refused if another device saved a newer version → publish copies the draft to what visitors see → the QR code encodes the viewer URL holding the code.
2. **View:** QR scan → viewer route, which reads the published experience on every request → permission explainer → camera starts → tracking locks onto the QR code or frame → video and elements render anchored → taps trigger interactions.

Diagrams for both go in [diagrams/](diagrams/) once M1 settles the tracking design.

## Deployment

Vercel Hobby, free ([ADR 0003](adr/0003-host-on-vercel-hobby.md)), deployed from the GitHub repository. Every push gets an HTTPS preview URL; `main` deploys to production. Server code runs as serverless functions. Production: https://storyglow-zeta.vercel.app, which is also the QR domain. It must never change once frames are printed. Preview deployments of other branches may require a Vercel login (Vercel's deployment protection).

## Cross-cutting concerns

- **Privacy:** camera frames stay on the device (proposed in PRD).
- **Content rights:** YouTube's embedded player only.
- **Stable URLs:** the viewer URL format is a permanent public contract.
- **Auth:** creator email and password login with Better Auth; sign-in and sign-up are rate-limited; viewers never log in ([ADR 0006](adr/0006-database-and-auth.md)).
- **Logging, error handling, configuration:** TBD.

## Diagrams

Generated diagrams live in [diagrams/](diagrams/). Use `archify` for diagrams traced from code, `diagram-design` for editorial or branded ones.

## Decision records

One file per significant decision in [adr/](adr/), numbered in order. Copy [adr/0000-template.md](adr/0000-template.md). Never edit an accepted ADR's decision; write a new one that supersedes it.

| ADR | Decision | Status |
|---|---|---|
| [0001](adr/0001-vendor-claude-tooling-into-the-project.md) | Vendor Claude Code skills and tools into the project | Accepted |
| [0002](adr/0002-use-nextjs.md) | Use Next.js as the application framework | Accepted |
| [0003](adr/0003-host-on-vercel-hobby.md) | Host on Vercel's free Hobby plan | Accepted |
| [0004](adr/0004-track-photo-by-qr-and-printed-edges.md) | Track the photo by its QR code and its printed edges | Accepted |
| [0005](adr/0005-ar-libraries-and-video-anchoring.md) | AR libraries and video anchoring | Accepted |
| [0006](adr/0006-database-and-auth.md) | SQLite on Turso through Drizzle; Better Auth for creator accounts | Accepted |
