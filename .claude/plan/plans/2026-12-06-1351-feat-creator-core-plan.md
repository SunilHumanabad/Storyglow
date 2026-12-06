---
title: Storyglow Creator Core (M3) - Plan
type: feat
date: 2026-12-06
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Storyglow Creator Core (M3) - Plan

## Goal Capsule

- **Objective:** anyone can sign up, set up their frame, paste a YouTube link, arrange 3D text and tap boxes around the photo, check the result, publish, and print a QR code that opens their own experience, without anyone touching code; edits after printing never break the printed code.
- **Means:** creator accounts, an experiences database and a drag-and-drop scene editor in the existing Next.js app, with the viewer reading published experiences from that database (KTD1, KTD3, KTD5, KTD11).
- **Authority:** the Requirements below (R-IDs) win on product behaviour; Key Technical Decisions (KTD-IDs) win on mechanism; units carry neither. [PRD.md](../../../PRD.md) v0.8 and the [M2 plan](2026-12-04-2222-feat-viewer-core-plan.md) are the upstream sources.
- **Stop conditions:** stop and ask the owner if a printed `/x/<code>` address would have to change, if any chosen service turns out not to fit a free plan or to pause the site after a quiet period (R18), or if the viewer's synthetic-camera check gets worse than the M2 thresholds after it starts reading from the database.
- **Execution profile:** one pull request from a branch cut from `feat/m2-viewer-core`; it targets `main` once [PR #1](https://github.com/SunilHumanabad/Storyglow/pull/1) has merged. Vercel builds a preview of the branch for laptop and phone testing.
- **Who finishes:** `ce-work` implements and verifies locally; the owner creates the Turso databases and sets their variables in Vercel (U1), tries the creator flow on a laptop and a phone through the preview, and approves the merge.

---

## Product Contract

### Summary

M3 adds the creator side of Storyglow. A creator signs up with email and password, starts an experience by choosing their frame's size, orientation and QR position and pasting a YouTube link, then arranges 3D text and tap boxes around the photo in a drag-and-drop editor that works on desktop and phone. They preview it in 3D, try the draft in AR on the real frame, publish it, and download the QR code with printing guidance. The viewer reads published experiences from the new database at the same addresses, and the two demo frames move into it.

### Problem Frame

Today an experience exists only when someone types it into `lib/experiences/demo.ts` and deploys. That limits Storyglow to the owner and makes every change a code change. The product is meant for families and small businesses who will never edit code, and its core promise is that a printed frame keeps working: a QR code printed once must still open the right, current experience after the creator edits it. M2 proved the viewer; nothing yet lets a creator make or change an experience.

### Key Decisions

- **Drag-and-drop placement lives in the creator editor.** (session-settled: user-directed — chosen over a layout mode in the phone viewer now, or letting every visitor drag: positions must be saved with the experience.) Governs R8, R10.
- **No email confirmation at sign-up.** The PRD does not ask for one; Storyglow sends email only for password resets. (session-settled: user-approved — proposed in the scoping synthesis against confirming every sign-up; the owner agreed.) Governs R1.
- **Edits stay in a draft until the creator publishes again.** Viewers never see a half-finished edit, and the QR code never changes. (session-settled: user-approved — proposed against edits going live as they are made; the owner agreed.) Governs R11, R13.
- **A private "try in AR" link for drafts.** The creator can try the draft on the real frame from their phone before publishing. (session-settled: user-approved — proposed as part of preview; the owner agreed.) Governs R12.
- **The two demo frames move into the database** and keep working at their printed addresses. (session-settled: user-approved — proposed against keeping them in code; the owner agreed.) Governs R16.
- **Free services only, none that pause the site after a quiet week.** (session-settled: user-approved — proposed in the scoping synthesis; the owner agreed.) Governs R18.
- **The email service stays undecided for now.** Password reset waits for it. (session-settled: user-directed — the owner chose to leave it pending rather than pick one in this plan.) See Scope Boundaries and OQ1.
- **Creator screens get the same plain, functional look as the viewer** until DESIGN.md exists; the brand pass is separate work. Governs R7.

### Requirements

**Accounts**

- R1. Creators sign up, log in and log out with an email and password. (PRD ED-6)
- R2. Passwords are stored only as salted hashes, and sign-up and login attempts are rate-limited. (PRD non-functional: Security)

**Experiences**

- R3. A creator sees a list of their experiences and, for each, can open the editor, publish, try it in AR and download its QR code. (PRD ED-8)
- R4. A new experience starts with a frame setup chosen from quick choices: print size, orientation, and QR position (a corner of the print, on the mat below the photo, or beside the frame). It never asks for a photo. (PRD ED-10, AR-7)
- R5. The creator pastes a YouTube link; Storyglow accepts only an existing, public, embeddable video and says why when it refuses one. (PRD AR-1)
- R6. Each experience gets its permanent code and QR address when it is created. Neither changes when the experience is edited, republished or given a new frame setup. (PRD AR-2, ED-5)

**Scene editor**

- R7. The editor shows the frame from the front at true proportions: the video covers the whole photo, and the 3D text and tap boxes sit around it, outside the photo. (PRD ED-1, AR-9)
- R8. Elements move by drag and drop with a mouse or a finger, resize and rotate with handles, and can be layered, hidden, shown and deleted. (PRD ED-2, ED-9)
- R9. A text element has its wording, font, size, colour, depth, alignment and rotation; an experience can have several. A tap box has a label and a hidden message. (PRD TX-1, TX-2, TX-4, TX-6, IN-1, IN-3)
- R10. Guides snap elements to the photo's edges and centre lines and to other elements. An element cannot be left on the photo, where the video would hide it, or so far from the photo that the camera would not show both. (PRD TX-3, AR-9)
- R11. Edits save automatically as a draft. An edit made on another device since the editor loaded is never silently overwritten. (PRD ED-4)

**Preview, publish and print**

- R12. A live preview shows the scene in 3D at an angle, as a visitor would see it. The creator can also open the draft in AR on their phone before publishing. (PRD ED-3)
- R13. Publishing makes the current draft what visitors see at the experience's address. Later edits stay in the draft until the creator publishes again. (PRD ED-5)
- R14. Scanning the QR code of an experience that has never been published shows a friendly "not published yet" page instead of an error.
- R15. The QR download gives the code at its exact print size, as SVG and PNG, plus a printable sheet with guidance for the chosen setup: where the code goes, its white margin, and a photo edge that stands out from the frame or mat. (PRD AR-2, AR-8)

**Viewer, data and limits**

- R16. The viewer reads published experiences from the database at the same `/x/<code>` addresses, and the two demo frames keep working at their printed addresses.
- R17. A creator can see and change only their own experiences. (PRD non-functional: Security)
- R18. Every service fits a free plan, and none switches the site off after a period with no visitors. (PRD non-functional: Hosting and cost)

### Acceptance Examples

- AE1. **Covers R13.**
  - **Given** a published experience, **when** the creator moves a text element and does not publish, **then** visitors still see the old position.
  - **When** the creator then publishes, **then** visitors see the new position.
- AE2. **Covers R6, R16.** **Given** a printed QR code, **when** the creator edits the experience, changes its frame setup and republishes, **then** the same printed code opens the updated experience.
- AE3. **Covers R17.** **Given** creators A and B, **when** B opens A's experience in the editor or sends a save or publish request with A's experience id, **then** B gets "not found" and nothing of A's changes.
- AE4. **Covers R11.** **Given** the editor open on a laptop and a phone, **when** the phone saves and the laptop then saves an edit made before it saw the phone's change, **then** the laptop is told the experience changed elsewhere and the phone's change survives.
- AE5. **Covers R10.** **Given** a text element dragged onto the photo, **when** it is dropped, **then** it moves to the nearest position just outside the photo.
- AE6. **Covers R5.** **Given** a link to a video whose owner turned off embedding, **when** the creator pastes it, **then** Storyglow explains it cannot play on frames and does not save it.
- AE7. **Covers R14.** **Given** an experience that was created but never published, **when** someone opens its `/x/<code>` address, **then** they see the "not published yet" page.

### Success Criteria

- The owner goes from sign-up to a printed QR code that opens their own experience in AR, once on a laptop and once on a phone, without editing code.
- A visitor's first scan after a quiet week still reaches the anchored video without an error.

### Scope Boundaries

- Text animations, advanced styling, effects, 3D objects, call-to-action and link buttons, audio, several videos and scenes stay in M4.
- Device-matrix testing, accessibility review, privacy and security review, and the YouTube rules review stay in M5.
- No photo upload and no image-target selection, ever (PRD AR-7).
- Considered and not built:
  - Deleting or unpublishing an experience: a printed code would break. Revisit if creators ask for it, with a "this memory was removed" page.
  - Account deletion and data retention rules: not in the PRD yet. Revisit before launch (M5 privacy review).
  - Per-account lockout beyond the per-address rate limits: the PRD asks for rate limiting only. Revisit if the logs show password guessing spread across many addresses.
  - Cleaning old rows out of the rate-limit table: the volume is tiny on a free plan. Revisit when the table passes about 10,000 rows.
  - Undo and redo in the editor, and pinch gestures on phones: handles cover ED-9. Revisit after the owner's phone test.
  - Editing one experience together from two devices at once: the editor detects the conflict (R11) instead of merging.
  - Caching the viewer's published lookup: on serverless hosting it would save few queries and could serve an old version after publish (KTD7). Revisit if the phone check shows scans are slow.
  - Editing the two demo frames from an account: nothing requires it, and claiming them by email would be unsafe (KTD15). Revisit if the owner wants to change them; their owner can be set by hand in the database.

#### Deferred to Follow-Up Work

- Password reset by email (PRD ED-7) waits for the owner's email-service choice (OQ1). Once chosen, it is one small unit: Better Auth's reset-password hook sends the link through that service, plus "Forgot password?" and "Choose a new password" pages. Until then the login page offers no reset link.

### Open Questions

- OQ1. **Which email service sends password-reset emails?** Owner, deferred. It must fit a free plan (R18). It gates only the deferred password-reset work, not this plan's merge.
- OQ2. **YouTube's embedded-player rules** (M2 plan OQ1) still gate the 1.0 release in M5. M3 adds nothing new to that question.

### Sources

- [PRD.md](../../../PRD.md) v0.8: requirements cited above, the Decisions table and the non-functional requirements.
- [M2 plan](2026-12-04-2222-feat-viewer-core-plan.md): the `Experience` shape (KTD3), the permanent viewer address (R1) and the viewer's layers (KTD5).
- [ADR 0003](../../architecture/adr/0003-host-on-vercel-hobby.md) (Vercel Hobby), [ADR 0004](../../architecture/adr/0004-track-photo-by-qr-and-printed-edges.md) and [ADR 0005](../../architecture/adr/0005-ar-libraries-and-video-anchoring.md) (tracking and video).
- Next.js 16 docs in `node_modules/next/dist/docs/app/`: `guides/authentication.md` (data access layer, proxy limits), `guides/authentication-with-cache-components.md` (session reads behind Suspense), and `api-reference/directives/use-cache.md` ("Runtime caching considerations", behind KTD7).

---

## Planning Contract

### Key Technical Decisions

- KTD1. **SQLite, hosted on Turso's free plan in production and previews, and a local SQLite file for development and tests.** (session-settled: user-directed — chosen over Neon Postgres: steady traffic could use up Neon's monthly compute-hours and stop the site until the next month.) A plain SQLite file cannot serve the deployed app, because Vercel functions have no lasting disk, so deployed environments use Turso, which hosts SQLite (its libSQL fork) behind a URL and an auth token. The free plan gives 100 databases, 5 GB of storage, 500 million rows read and 10 million rows written a month. Its databases do not sleep or cold-start, and its limits count rows, not hours, so idle weeks and steady bot traffic are both safe. Exceeding a limit blocks the databases until an upgrade, so usage is checked in Turso's dashboard. Rejected: Supabase, whose free projects pause after 7 days of low activity, which R18 rules out. Two Turso databases, production and preview, are set by hand in Vercel's Production and Preview environments as `DATABASE_URL` and `DATABASE_AUTH_TOKEN`. Development and the e2e checks use a local SQLite file, so they need no network or secrets. ([Turso pricing](https://turso.tech/pricing), [no sleeping databases](https://turso.tech/blog/turso-cloud-debuts-the-new-developer-plan), [Supabase pausing](https://supabase.com/docs/guides/platform/free-project-pausing))
- KTD2. **Drizzle ORM and drizzle-kit migrations over the libSQL client (`@libsql/client`), which talks to both Turso and local SQLite files.** Drizzle is small, SQL-shaped and has a Better Auth adapter for SQLite. The libSQL client supports the transactions that publishing and Better Auth need. Unit tests run the same schema on an in-memory SQLite database. JSON bodies are stored in text columns in Drizzle's JSON mode.
- KTD3. **Better Auth for accounts.** It has email-and-password sign-up built in, hashes passwords with salted scrypt by default (R2), stores sessions in the database behind an HTTP-only cookie, and can keep its rate-limit counters in the database (`storage: "database"`) with stricter rules for `/sign-in/email` and `/sign-up/email`. Memory storage would reset on every serverless instance. Better Auth rate-limits only requests that reach its route handler, never server-side `auth.api` calls, so the sign-up and login forms post through the auth client to `/api/auth/*`, never through a Server Action. The `nextCookies` plugin stays for sign-out from a Server Action. Rejected: hand-written auth from the Next.js guide, which means owning more security code; Auth.js credentials, which has no built-in rate limiting or reset; hosted providers, which keep creator accounts outside our database. Pin the version: the docs differ between the stable 1.6 line and the 1.8 beta. ([Email & password](https://better-auth.com/docs/authentication/email-password), [rate limit](https://better-auth.com/docs/concepts/rate-limit))
- KTD4. **Authorization lives in a data access layer.** Every read or write of an experience goes through server-only functions that resolve the session themselves and filter by owner (R17). Pages, Server Actions and route handlers never query experiences directly. `proxy.ts` only redirects visitors with no session cookie away from `/studio`. The Next.js guide warns that Proxy is not an authorization layer.
- KTD5. **One `experiences` row per experience, with the draft and the published version in separate columns.** Columns: `id` (random text id), `code` (unique, permanent), `owner_id` (null for the two demos; KTD15), `name`, `draft` (JSON experience body), `published` (JSON or null), `published_at`, `version` (incremented on every draft save), and timestamps. Two columns are the simplest way to give R13. Each body holds the frame-setup choice (KTD9) beside the geometry it produced, so a setup change stays in the draft until publish like any other edit. The body leaves out the code, which only the column holds, so a draft can never change it (R6).
- KTD6. **The `Experience` type stays the one shape for viewer, editor and database** (M2 KTD3), extended with optional fields that default to today's behaviour:
  - `hidden` on text and reveals (R8);
  - `label` on reveals, default "Tap" (R9);
  - `rotation` on reveals, default 0 (R8);
  - `font` on text, default the current Droid Sans Bold, chosen from a short list of three.js typeface fonts with permissive licences (R9).
  A Zod schema mirrors the type and is the only check at every trust boundary: draft save, publish, setup, and the seed. Existing demo data stays valid unchanged.
- KTD7. **The viewer looks up the published body by code on every request**, at request time behind a Suspense boundary. A code that exists but was never published returns a "not published" result, which renders R14's page; an unknown code still calls `notFound()`. Rejected: a tagged `use cache` lookup invalidated on publish. On serverless hosting the default cache rarely survives between requests, and tag invalidation across instances needs extra coordination (Next.js `use-cache.md`, "Runtime caching considerations"), so it would save few queries and could serve an old version after publish, against R13. The viewer page no longer prerenders experience codes.
- KTD8. **Codes are generated on the server**: 10 characters drawn from the existing Crockford alphabet in `lib/experiences/codes.ts` using the platform's cryptographic random source, which gives 50 bits. A unique index guards them, and a collision retries with a new code. A code is never reused or changed.
- KTD9. **Frame setup is a short list of presets mapped by one pure function to `FrameGeometry`.**
  - Print sizes: 15×10 cm (6×4 in), 18×13 cm (7×5 in), 25×20 cm (10×8 in), A4, and 20×20 cm.
  - Orientation: landscape or portrait.
  - QR position: one of the four print corners, the mat below the photo, or beside the frame on the right.
  The QR symbol stays 30 mm with a 5 mm quiet zone, as measured in M1. The demo layouts are exactly "bottom-right corner" and "beside the frame" at 15×10 cm, so the existing demo data and tests anchor the function.
- KTD10. **The YouTube check uses YouTube's public oEmbed endpoint from the server.** The video ID is parsed from `watch`, `youtu.be`, `shorts`, `embed` and `live` links and must match `^[\w-]{11}$`. Then oEmbed answers: 200 means embeddable; 401 means embedding is off; 400 or 404 means missing or private. No API key and no quota. Rejected: the YouTube Data API, which needs a key and a quota project.
- KTD11. **The editor is a front view of the photo's plane in millimetres**, the same coordinates the viewer uses. Elements are DOM nodes moved by pointer events (mouse, touch and pen alike) and CSS transforms. Text shows as styled flat text; the 3D look is the preview's job (KTD13). All geometry lives in one pure module: drag, resize, rotate, snapping, keeping elements off the photo, and the safe boundary. No drag-and-drop library: the plane's units, rotation and the off-photo rule are specific enough that a library would mostly be worked around. The safe boundary is half the photo's width beyond its left and right edges and half its height beyond its top and bottom. That keeps the M2 demo layouts valid; tune it after the phone test.
- KTD12. **Autosave sends the whole draft with the version it was based on.** The server rejects a stale version (R11) and returns the current one. The editor keeps unsaved edits in memory and shows the state: saved, saving, not saved (retrying), or changed on another device. It never discards an edit because a save failed.
  - One save is in flight at a time; the next one carries the version the last reply returned.
  - A refused save whose draft already equals the server's current draft counts as saved, so a retry after a lost reply is not reported as a conflict.
  - A real conflict pauses autosave and shows a banner with two actions. "Load the other version" loads the server's draft and keeps the local draft available to copy from until the next save. "Keep my version" asks for confirmation, then saves the local draft over the current version.
  - Publishing from the editor first waits for the pending save, then sends the version the editor shows. The server publishes only if the row is still at that version, and otherwise answers as it does for a stale save (R13).
- KTD13. **The live preview reuses `lib/ar/text3d` with three.js**, showing a stand-in frame tilted about 25° with the video's YouTube thumbnail on the photo, not a live player, so the editor stays light and quiet. "Try in AR" is a route behind login that renders the existing `Viewer` with the draft, so no share tokens exist.
- KTD14. **QR files are generated on the server with the installed `qrcode` package**, both carrying `qrPayload(code)` unchanged. Both measure the symbol plus its quiet zone: 40 mm square for the 30 mm code. The SVG states that size in millimetres. The PNG is drawn at about 600 dpi and gets a `pHYs` resolution chunk computed from its pixel width and that printed width, because `qrcode` writes none and an image without one prints at whatever size the photo app picks. The printable sheet reuses `app/print/[code]` layout code, with guidance text for each QR position.
- KTD15. **Demo experiences are seeded, not coded.** The seed inserts each demo from `lib/experiences/demo.ts` as a published row with no owner, only when its code is missing. It never rewrites an existing row, so re-running it on every deploy (KTD16) changes nothing. No account can edit the demos. Rejected: claiming them for an account by email, which would hand the printed demo frames to whoever signs up with that address first, since sign-up confirms no email. `demo.ts` stays as the seed source and test fixture.
- KTD16. **Migrations and the seed run in the deploy build, before `next build`.** The viewer then never deploys ahead of its schema, and the demos exist before the first scan. A failed migration fails the deploy visibly. Each environment migrates its own database (KTD1).
- KTD17. **Creator pages read the session inside Suspense boundaries.** With Cache Components, a request-time read outside a boundary is a build error. They follow the Next.js "authentication with Cache Components" guide: one server-only `getCurrentUser` and narrow user objects.

### High-Level Technical Design

Components and data flow. The creator side writes drafts and publishes. The viewer reads only published bodies, on every request.

```mermaid
flowchart TB
  C[Creator browser] -->|sign up, log in| A[Better Auth route handler]
  C -->|editor, list, setup, publish| S[Studio pages and Server Actions]
  S --> D[Experience data access layer]
  A --> DB[(SQLite on Turso)]
  D --> DB
  V[Visitor phone] -->|/x/code| P[Viewer page]
  P -->|published body by code| DB
  S -->|QR SVG, PNG, print sheet| Q[qrcode]
  S -->|oEmbed check| Y[YouTube]
```

Experience lifecycle. Publishing copies the draft. Saving changes only the draft.

```mermaid
stateDiagram-v2
  [*] --> Unpublished: create (code assigned)
  Unpublished --> Unpublished: save draft
  Unpublished --> Published: publish
  Published --> Changed: save draft
  Changed --> Changed: save draft
  Changed --> Published: publish
```

Visitors see the "not published yet" page in `Unpublished` and the last published body in `Published` and `Changed`.

Data model. Better Auth owns `user`, `session`, `account`, `verification` and `rateLimit`; Storyglow owns `experiences`.

```mermaid
erDiagram
  user ||--o{ session : has
  user ||--o{ account : "has (password)"
  user ||--o{ experiences : owns
  experiences {
    text id PK
    text code UK "permanent"
    text owner_id FK "null for the demos"
    text name
    text draft "JSON body with its frame setup"
    text published "JSON, null until first publish"
    integer published_at
    int version
  }
```

### Output Structure

```text
app/
  (auth)/login/page.tsx, (auth)/signup/page.tsx
  api/auth/[...all]/route.ts
  studio/
    page.tsx                 # my experiences
    new/page.tsx             # frame setup + YouTube link
    [id]/page.tsx            # scene editor
    [id]/editor/*.tsx        # canvas, handles, properties panel, preview
    [id]/try/page.tsx        # draft in AR
    [id]/print/page.tsx      # printable sheet
    [id]/qr/route.ts         # SVG and PNG downloads
  x/[code]/not-published.tsx
lib/
  auth.ts, auth-client.ts, session.ts
  db/schema.ts, db/index.ts
  experiences/schema.ts, experiences/store.ts, experiences/frame-setup.ts
  editor/geometry.ts
  youtube.ts
drizzle/                     # generated migrations
scripts/seed.ts
proxy.ts
drizzle.config.ts
```

### System-Wide Impact

- **The viewer gains a database dependency.** Every scan reads the published body (KTD7).
- **The build writes the database** (migrations and the seed, KTD16). Local builds read `DATABASE_URL` from a gitignored `.env.local` inside the project, pointing at a local SQLite file (data-locality rule). The e2e checks pass a fresh SQLite file as `DATABASE_URL` in the process environment, because `next build` and `next start` run as production and never read `.env.test.local`.
- **New secrets:** `BETTER_AUTH_SECRET`, `DATABASE_URL` and `DATABASE_AUTH_TOKEN`, set in Vercel per environment and never prefixed `NEXT_PUBLIC_`.
- **The viewer bundle must not grow with editor code.** Editor and preview code lives under `app/studio/`; the viewer only gains the optional-field handling from KTD6 and the fonts a given experience uses.
- **Auth boundary:** all `/studio` routes and creator actions sit behind a session, with ownership checked in the data access layer (KTD4).

### Risks & Dependencies

| Risk | Mitigation |
|---|---|
| Better Auth's base URL and trusted origins differ on Vercel preview deployments, so logins fail there | Derive the base URL from Vercel's branch URL on previews; the owner's laptop and phone check signs up and logs in on the preview before merge |
| Turso has announced it is joining Supabase, so its free plan may change | The data layer is plain SQLite through Drizzle; moving to another SQLite host, or back to Postgres, changes the driver and migrations, not the app. Re-check the free plan before launch (M5) |
| Going over a monthly Turso limit blocks the databases until an upgrade | Limits count rows: 500 million reads and 10 million writes a month, far above expected use. Check usage in Turso's dashboard after the first weeks |
| Better Auth API churn between 1.6 and the 1.8 beta | Pin the version; read the docs for the pinned version only |
| A creator changes the frame setup after printing, so tracking no longer matches the print | The code's address never changes; the editor warns that a new frame setup needs a new printed layout (U8) |
| Extra typeface fonts add download weight to the viewer | Each font loads only when an experience uses it (U3) |

### Implementation Constraints

- Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code; follow `.claude/techstacks/nextjs.md`.
- Read the Better Auth and Drizzle docs for the pinned versions before using their APIs.
- Ponytail rules apply: the smallest complete change, with validation at trust boundaries and error handling that prevents data loss never cut.
- Secrets live only in gitignored files inside the project and in Vercel's environment settings (`.claude/rules/data-locality.md`).
- Update the matching project doc in the same unit that makes it stale (`.claude/rules/docs-maintenance.md`).

---

## Implementation Units

| U-ID | Title | Key files | Depends on |
|---|---|---|---|
| U1 | Database, schema and test harness | `lib/db/`, `drizzle.config.ts`, `drizzle/` | — |
| U2 | Creator accounts | `lib/auth.ts`, `app/(auth)/`, `app/api/auth/`, `proxy.ts` | U1 |
| U3 | Experience model additions | `lib/experiences/types.ts`, `lib/experiences/schema.ts`, `app/x/[code]/ar-stage.tsx`, `lib/ar/text3d.ts` | — |
| U4 | Experience store; viewer reads the database | `lib/experiences/store.ts`, `lib/experiences/index.ts`, `scripts/seed.ts`, `app/x/[code]/` | U1, U3 |
| U5 | YouTube link check | `lib/youtube.ts` | — |
| U6 | My experiences and new-experience setup | `app/studio/page.tsx`, `app/studio/new/`, `lib/experiences/frame-setup.ts` | U2, U4, U5 |
| U7 | Editor geometry | `lib/editor/geometry.ts` | U3 |
| U8 | Scene editor | `app/studio/[id]/` | U6, U7 |
| U9 | Live preview and try in AR | `app/studio/[id]/editor/preview.tsx`, `app/studio/[id]/try/` | U8 |
| U10 | Publish, not-published page and QR download | `app/studio/[id]/qr/`, `app/studio/[id]/print/`, `app/x/[code]/not-published.tsx` | U8 |
| U11 | Creator journey e2e and milestone docs | `tests/e2e/creator.e2e.ts`, `PLAN.md`, `CLAUDE.md` | U2–U10 |

### U1. Database, schema and test harness

- **Goal:** the app reaches its SQLite database in every environment: Turso when deployed, a local file in development, memory in tests.
- **Requirements:** R16, R18; KTD1, KTD2, KTD5, KTD16.
- **Dependencies:** none for local work. Before the first preview deployment, the owner creates the production and preview databases in Turso and sets `DATABASE_URL` and `DATABASE_AUTH_TOKEN` in Vercel's Production and Preview environments (KTD1).
- **Files:** `lib/db/schema.ts`, `lib/db/index.ts`, `drizzle.config.ts`, `drizzle/` (generated migrations), `package.json` (scripts and dependencies), `.env.example`, `tests/db/schema.test.ts`, `DATABASE.md`, `.claude/techstacks/README.md`, `.claude/architecture/adr/0006-database-and-auth.md`.
- **Approach:**
  1. Add Drizzle, drizzle-kit and `@libsql/client`; define the `experiences` table per KTD5. Better Auth's tables are generated in U2.
  2. `lib/db/index.ts` exports one server-only client built from `DATABASE_URL` and `DATABASE_AUTH_TOKEN`; tests swap in an in-memory database.
  3. Add migrate and seed scripts and run them before `next build` in the build script (KTD16).
  4. Record the database choice and its rejected alternatives in ADR 0006, the schema in `DATABASE.md`, and the stack rows in `.claude/techstacks/README.md`.
- **Test scenarios:**
  - The generated migrations apply cleanly to an empty in-memory SQLite database.
  - Inserting two experiences with the same code fails on the unique index.
  - `published` and `owner_id` accept null, and `version` defaults to 0.
- **Verification:** migrations apply in tests and to a local SQLite file; a Vercel preview build migrates the preview database, and the production database is untouched; `DATABASE.md` shows the table.

### U2. Creator accounts

- **Goal:** creators can sign up, log in and log out, with hashed passwords and rate-limited attempts.
- **Requirements:** R1, R2, R17; KTD3, KTD4, KTD17.
- **Dependencies:** U1.
- **Files:** `lib/auth.ts`, `lib/auth-client.ts`, `lib/session.ts`, `app/api/auth/[...all]/route.ts`, `app/(auth)/signup/page.tsx`, `app/(auth)/login/page.tsx`, `proxy.ts`, `lib/db/schema.ts` (Better Auth tables), `drizzle/`, `tests/auth/auth.test.ts`, `API.md`, `.claude/techstacks/README.md`, `.claude/architecture/adr/0006-database-and-auth.md`.
- **Approach:**
  1. Configure Better Auth with the Drizzle adapter, email and password with no verification step (R1), database rate limiting with stricter rules for sign-in and sign-up (R2), and the `nextCookies` plugin.
  2. `lib/session.ts` holds the one server-only `getCurrentUser`, which returns a narrow user object (KTD17).
  3. Build the sign-up and login forms as plain pages that post through `lib/auth-client.ts` to the auth route handler, so every attempt is rate-limited (KTD3). Log out from the studio header.
  4. `proxy.ts` redirects requests for `/studio` routes that carry no session cookie to `/login` (KTD4).
  5. Document the auth endpoints and the session cookie in `API.md`.
- **Patterns to follow:** Next.js `authentication-with-cache-components.md` steps 1–3; the plain screen style of `app/x/[code]/viewer.tsx`.
- **Test scenarios:**
  - Sign-up with a new email creates a user whose stored password is a hash, never the plain text.
  - Logging in with the right password returns a session; the wrong password is rejected with the same message as an unknown email.
  - Signing up with an email that already exists fails without creating a second account.
  - The sign-in attempt after the rate limit's cap within its window is refused when sent as an HTTP request to the auth route handler, with rate limiting switched on explicitly (Better Auth turns it off outside production) and counters on an in-memory SQLite database.
  - A request to `/studio` without a session cookie is redirected to `/login`.
- **Verification:** sign-up, login and logout work in the browser locally and on the preview; passwords in the database are hashes.

### U3. Experience model additions

- **Goal:** the `Experience` shape carries everything the editor sets, with one validation schema, and the viewer honours the new fields.
- **Requirements:** R8, R9; KTD6.
- **Dependencies:** none.
- **Files:** `lib/experiences/types.ts`, `lib/experiences/schema.ts`, `lib/ar/text3d.ts`, `app/x/[code]/ar-stage.tsx`, `public/fonts/` (added typeface files and their licence notices), `tests/experiences/schema.test.ts`, `tests/ar/text3d.test.ts`, `tests/experiences/demo.test.ts`.
- **Approach:**
  1. Add the optional fields from KTD6 to the types, with defaults matching M2 behaviour.
  2. Write the Zod schema with ranges that keep the viewer safe: text length, sizes, colours as CSS colours, and counts of elements.
  3. The viewer skips hidden elements, shows each reveal's label, rotates reveals, and loads only the fonts an experience uses.
- **Execution note:** write the schema tests first; the schema is the trust boundary for everything the editor sends.
- **Test scenarios:**
  - Both demo experiences pass the schema unchanged.
  - A body with an unknown font, a negative size, an 11-character code field or a script in a colour string is rejected.
  - A hidden text element produces no mesh, and a hidden reveal renders no button.
  - A reveal with no label shows "Tap"; one with a label shows it.
  - The synthetic-camera e2e keeps the M2 thresholds (photo within 2 px on still scenes).
- **Verification:** unit tests pass; the viewer looks the same for the demos.

### U4. Experience store; viewer reads the database

- **Goal:** experiences live in the database behind an owner-checked data access layer, and the viewer serves published bodies from it at the same addresses.
- **Requirements:** R6, R11, R13, R14, R16, R17; KTD4, KTD5, KTD7, KTD8, KTD15, KTD16.
- **Dependencies:** U1, U3.
- **Files:** `lib/experiences/store.ts`, `lib/experiences/codes.ts`, `lib/experiences/index.ts`, `scripts/seed.ts`, `app/x/[code]/page.tsx`, `app/print/[code]/page.tsx`, `tests/experiences/store.test.ts`, `tests/experiences/codes.test.ts`, `tests/e2e/synthetic-camera.e2e.ts`, `DATABASE.md`.
- **Approach:**
  1. The store's exported functions resolve the session themselves: create, list own, get own, save draft with version check, and publish at a given version (KTD12). Owner-free reads exist only for the viewer's published lookup.
  2. Add code generation to `codes.ts` (KTD8).
  3. Publishing copies `draft` to `published` in one transaction and stamps `published_at`, only when the row is still at the version sent.
  4. `findExperience` becomes the per-request published lookup (KTD7); the viewer and the demo print sheets use it, and `generateStaticParams` goes.
  5. The seed loads the demos per KTD15; the e2e setup seeds a fresh local SQLite file.
- **Test scenarios:**
  - Covers AE3. Creator B's get, save and publish calls with creator A's experience id behave as "not found" and leave A's row unchanged.
  - Covers AE4. Saving with version 3 when the row is at version 4 is refused and returns version 4; the row's draft is unchanged.
  - Publishing at version 3 when the row is at version 4 is refused, and `published` is unchanged.
  - Covers AE1. After a draft save on a published experience, the published lookup still returns the old body; after publish it returns the new one.
  - The published lookup of a created-but-unpublished experience returns "not published"; an unknown code returns nothing.
  - Generated codes match the code pattern, and a forced collision retries with a new code.
  - The seed run twice leaves exactly two unowned demo rows.
  - After a demo row's bodies are changed directly in the database, re-running the seed leaves them unchanged.
  - The synthetic-camera e2e passes against the seeded local database.
- **Verification:** `/x/511F16RNHD` and `/x/CFJCQZRNNQ` work on the preview, served from the database.

### U5. YouTube link check

- **Goal:** a pasted link becomes a validated, embeddable video ID, or a clear reason it cannot be used.
- **Requirements:** R5; KTD10.
- **Dependencies:** none.
- **Files:** `lib/youtube.ts`, `tests/youtube.test.ts`.
- **Approach:** a pure parser for the link shapes in KTD10, and a server-only check that calls oEmbed and maps its status to "ok", "embedding off" or "not found or private".
- **Test scenarios:**
  - `watch?v=`, `youtu.be/`, `shorts/`, `embed/` and `live/` links with extra parameters all yield the same 11-character ID.
  - A non-YouTube link, a playlist-only link and a malformed ID are rejected before any network call.
  - Covers AE6. oEmbed 401 maps to "embedding off".
  - oEmbed 404 or 400 maps to "not found or private"; a network failure maps to "could not check, try again" and saves nothing.
- **Verification:** unit tests pass with the network mocked.

### U6. My experiences and new-experience setup

- **Goal:** a logged-in creator sees their experiences and can start a new one from a frame setup and a YouTube link.
- **Requirements:** R3, R4, R5, R6; KTD9.
- **Dependencies:** U2, U4, U5.
- **Files:** `app/studio/page.tsx`, `app/studio/new/page.tsx`, `app/studio/actions.ts`, `lib/experiences/frame-setup.ts`, `tests/experiences/frame-setup.test.ts`.
- **Approach:**
  1. The list shows each experience's name, status (unpublished, published, changes not published) and links to edit, try, print and download.
  2. The new page offers the KTD9 choices plus a YouTube link and a name. Its Server Action re-checks the session, validates the setup, runs the YouTube check, and creates the experience with an empty element list.
- **Test scenarios:**
  - The "15×10 cm, landscape, bottom-right corner" setup yields demo 1's frame geometry, and "beside the frame" yields demo 2's.
  - A portrait setup swaps the photo's width and height, and each corner position keeps the QR code and its quiet zone inside the print.
  - The mat position puts the QR code below the photo, outside it.
  - Creating an experience with a refused YouTube link creates nothing and shows the reason.
  - The list shows only the logged-in creator's experiences.
- **Verification:** on the preview, a new account can create an experience and see it in the list with its permanent code.

### U7. Editor geometry

- **Goal:** all editor maths is pure, tested and shared by the editor UI.
- **Requirements:** R7, R8, R10; KTD11.
- **Dependencies:** U3.
- **Files:** `lib/editor/geometry.ts`, `tests/editor/geometry.test.ts`.
- **Approach:** functions over `Experience` elements in plane millimetres. They cover moving by a screen delta at a given zoom, resizing from a handle, rotating about the element's centre, snapping to the photo's edges and centre lines and to other elements within a threshold, pushing an element off the photo to the nearest outside position, and clamping to the safe boundary from KTD11.
- **Execution note:** implement test-first; each function is pure.
- **Test scenarios:**
  - Covers AE5. A text element dropped with its box overlapping the photo moves to the nearest position just outside the photo.
  - Dragging near the photo's vertical centre line snaps the element's centre to it; beyond the threshold it does not snap.
  - Resizing a text element from a corner handle changes its size and keeps the opposite corner fixed.
  - Rotating by a pointer angle sets the rotation, snapping to multiples of 15° when within 3°.
  - An element dragged beyond the safe boundary stops at the boundary.
  - The M2 demo layouts are already valid: no element moves when the rules run over them.
- **Verification:** unit tests pass.

### U8. Scene editor

- **Goal:** creators arrange text and tap boxes around the photo by drag and drop on desktop and phone, with every element control, and their work saves itself.
- **Requirements:** R4, R5, R7, R8, R9, R10, R11, R17; KTD11, KTD12.
- **Dependencies:** U6, U7.
- **Files:** `app/studio/[id]/page.tsx`, `app/studio/[id]/editor/canvas.tsx`, `app/studio/[id]/editor/properties.tsx`, `app/studio/[id]/editor/use-autosave.ts`, `app/studio/[id]/actions.ts`, `tests/e2e/creator.e2e.ts`.
- **Approach:**
  1. The canvas draws the frame, the photo covered by the video's thumbnail, the QR position, the elements and the guides, scaled to fit the screen. It turns off browser touch scrolling and pinch, so a finger on the canvas moves elements and the page scrolls outside it.
  2. Handles are at least 44 CSS px so they work with a finger (PRD ED-9).
  3. "Add text" and "Add tap box" buttons create an element that starts selected just above the photo (below it when that band is full), already valid under R10, with the wording "Your text" or the label "Tap".
  4. A properties panel edits the selected element: wording, font, size, colour, depth, alignment, rotation; or label and message; plus layer up and down within its kind, hide or show, and delete. Layering is order within text or within reveals, because 3D text and tap boxes sit on separate viewer layers. On desktop the panel sits beside the canvas; on narrow screens it is a bottom sheet that opens on selection, and the preview (U9) is a tab beside the canvas.
  5. A "Frame and video" panel reuses U6's controls to change the frame setup and the YouTube link (AE2). After a setup change, U7's off-photo and safe-boundary rules run over every element. For a published experience, the panel warns that a new frame setup needs a new printed layout, while the QR code's address stays the same.
  6. Autosave follows KTD12, through a Server Action that re-checks ownership and validates with the schema.
- **Test scenarios:**
  - On a laptop viewport, add a text element, drag it above the photo, change its wording and colour, and reload: the change is still there.
  - On a phone viewport with touch emulation, drag a tap box and rotate it with its handle.
  - Covers AE4. With the editor open in two pages, the second page's save after the first page's is refused with "changed on another device", and the first page's change survives.
  - When saving fails (network offline), the editor shows "not saved" and keeps the edit; when the network returns, it saves.
  - A save that reached the server but whose reply was lost, retried with the old version, is reported as saved, not as a change on another device.
  - In the conflict banner, "Keep my version" asks for confirmation and then saves over the other version; "Load the other version" shows the server's draft.
  - Switching the frame setup from 15×10 cm landscape to A4 leaves no element on the photo.
  - Hiding an element greys it in the editor; deleting removes it after the next save.
- **Verification:** the creator e2e passes on laptop and phone viewports.

### U9. Live preview and try in AR

- **Goal:** creators see their scene as visitors will before publishing: in 3D in the editor, and in AR on their phone.
- **Requirements:** R12, R17; KTD13.
- **Dependencies:** U8.
- **Files:** `app/studio/[id]/editor/preview.tsx`, `app/studio/[id]/try/page.tsx`, `tests/e2e/creator.e2e.ts`.
- **Approach:**
  1. The preview builds three.js meshes from `lib/ar/text3d` for the draft, on a stand-in frame tilted about 25°, with the YouTube thumbnail on the photo. It rebuilds when the draft changes.
  2. The try page loads the creator's own draft and renders the existing `Viewer` with it, so tracking, the video and the controls match what visitors get.
- **Test scenarios:**
  - Changing a text's wording updates the preview within a second.
  - The try page for the creator's own experience shows the viewer intro with the draft; for another creator's experience it is "not found".
  - The try page's draft shows changes that are not yet published, while `/x/<code>` still shows the published version.
- **Verification:** on the preview deployment, the owner opens the try link on a phone and sees the draft on the printed frame.

### U10. Publish, not-published page and QR download

- **Goal:** creators publish their draft and print a QR code that works, with guidance for their setup.
- **Requirements:** R6, R13, R14, R15; KTD7, KTD14.
- **Dependencies:** U8.
- **Files:** `app/studio/[id]/actions.ts` (publish), `app/studio/[id]/qr/route.ts`, `app/studio/[id]/print/page.tsx`, `app/print/[code]/page.tsx` (shared layout), `app/x/[code]/not-published.tsx`, `app/x/[code]/page.tsx`, `tests/experiences/qr.test.ts`, `tests/e2e/creator.e2e.ts`.
- **Approach:**
  1. Publish from the editor follows KTD12: the button is disabled while the editor is saving, not saved, or showing a conflict. Success shows "Published" with a link to `/x/<code>`; a failed publish shows an error. Publish from the list publishes the saved draft and says so. Either way the status changes to published and the "changes not published" state clears.
  2. The QR route serves SVG and PNG for the creator's own experience only, sized per KTD14.
  3. The print page shows the code at real size where the published setup puts it (the draft's setup before the first publish), with guidance for that position: placement, the white margin, and a photo edge that stands out. When the draft holds a newer setup that is not published yet, the page says so.
  4. The viewer renders the not-published page for R14.
- **Test scenarios:**
  - The SVG's width and height are 40 mm (the 30 mm symbol plus its quiet zone), and decoding it yields `qrPayload(code)`.
  - The PNG decodes to the same payload, and its `pHYs` chunk read back gives a printed width of 40 mm.
  - Publishing from the editor while a save is pending waits for it, so the published body contains the last edit.
  - Covers AE7. `/x/<code>` for an unpublished experience shows the not-published page with a noindex tag.
  - Covers AE2. After changing the setup and republishing, the same code's `/x/` page serves the new body.
  - The QR route for another creator's experience is "not found".
- **Verification:** before merge, the owner publishes on the preview and opens the experience through the preview's `/x/<code>` and try links. After merge, the owner creates, publishes and prints an experience on production, since a printed code always carries the production address, and scanning it opens the experience.

### U11. Creator journey e2e and milestone docs

- **Goal:** one automated run walks a new creator from sign-up to a published experience, and the project docs describe M3 as built.
- **Requirements:** R1, R3, R4, R6, R13, R16; Success Criteria.
- **Dependencies:** U2–U10.
- **Files:** `tests/e2e/creator.e2e.ts`, `vitest.e2e.config.mts`, `PLAN.md`, `CLAUDE.md`, `README.md`, `.claude/architecture/README.md`.
- **Approach:** the e2e signs up a random test account on a fresh local SQLite database, creates an experience, places a text element, publishes, and checks that the `/x/<code>` page serves it. Update the milestone row and next steps in `PLAN.md`, the status line in `CLAUDE.md`, and the system overview with the database and auth.
- **Test scenarios:**
  - The full journey passes against a production build.
  - Running it twice does not collide: each run uses a fresh account and experience.
- **Verification:** all checks in the Verification Contract pass; the docs name M3 as built and waiting for the owner's check.

---

## Verification Contract

| Check | Command | When |
|---|---|---|
| Lint | `npm run lint` | Every unit |
| Unit tests | `npm test` (Vitest; data-layer tests use an in-memory SQLite database) | Every unit |
| Production build | `npm run build` (runs migrations and the seed first, so it needs `DATABASE_URL`) | Every unit from U1 |
| Synthetic camera | `npm run test:e2e` against `npm run build && npx next start -p 3124`, with a fresh SQLite file passed as `DATABASE_URL` in the process environment to migrate, seed, build and start | U3, U4, U10 and before merge |
| Creator journey | `npm run test:e2e` (creator e2e) on the same server | U8–U11 and before merge |
| Laptop and phone | The owner's creator flow on the Vercel preview: sign up, log in, create, edit by touch, try in AR, publish, and open the preview's `/x/<code>`. Printing and scanning happen on production after the merge (U10) | Before asking the owner to merge |

The synthetic-camera thresholds stay the M2 ones: photo within 2 px on still scenes, at least 30 samples within 3 px through the step-back hold.

---

## Definition of Done

- Every unit's test scenarios exist and pass, and every check in the Verification Contract passes.
- R1–R18 are each covered by a unit, and AE1–AE7 by a named test.
- The two demo addresses work on the preview, served from the database.
- No secret is committed; `.env.example` lists every variable without values.
- `DATABASE.md`, `API.md`, `.claude/techstacks/README.md`, ADR 0006, `PLAN.md` and `CLAUDE.md` describe what was built.
- Code from abandoned attempts is removed from the diff.
- Password reset is the only open PRD item for M3, waiting on OQ1.

