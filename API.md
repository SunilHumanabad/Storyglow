# Storyglow: API

Last updated: 2026-12-09
Status: creator account endpoints and the QR download in place (M3, branch `feat/m3-creator-core`); creator data changes (saving drafts, publishing) go through Server Actions, not public endpoints

## Overview

| Item | Value |
|---|---|
| Style | Better Auth's JSON endpoints under `/api/auth` for accounts; Next.js Server Actions for everything a creator changes |
| Base URL | https://storyglow-zeta.vercel.app in production; Vercel preview URLs; `http://localhost:<port>` locally |
| Format | JSON |
| Versioning | None: the site's own pages are the only callers |
| Machine-readable spec | None |

The public, permanent address is the viewer page `/x/<code>` (and `/X/<CODE>`, which printed QR codes carry), not an API. It must never change.

## Authentication

- Creators sign up and log in with email and password (Better Auth, `lib/auth.ts`). Passwords are stored only as salted scrypt hashes.
- A successful login sets the HTTP-only cookie `better-auth.session_token` (prefixed `__Secure-` over HTTPS). Sessions last 7 days and are stored in the `session` table.
- Viewers never log in.
- Server code reads the logged-in creator with `getCurrentUser()` (`lib/session.ts`). `proxy.ts` only redirects requests for `/studio` without a session cookie to `/login`; every page and Server Action checks the session itself.
- Better Auth accepts requests, origins and redirect targets only from this app's own hosts: `storyglow-zeta.vercel.app`, the running deployment's own Vercel addresses (`VERCEL_URL` and `VERCEL_BRANCH_URL`, which Vercel sets when system environment variables are exposed, its default), and `localhost:*` off Vercel. No `storyglow-*` wildcard, because anyone can name a Vercel project that. It checks the `Origin` of state-changing requests in every environment, tests included.

## Conventions

- Dates and times: ISO 8601, UTC.
- Rate limits: counted per client address (`x-forwarded-for`) and stored in the `rate_limit` table. `POST /api/auth/sign-in/email`: 5 a minute. `POST /api/auth/sign-up/email`: 3 a minute. Other auth routes: Better Auth's default of 100 per 10 seconds. Over the limit: `429`. A count resets only once a full minute passes after the last allowed request, so steady retries less than a minute apart stay refused. Locally every request counts against the same address. Only requests through `/api/auth` are limited, so the forms must call it (through `lib/auth-client.ts`) rather than calling Better Auth from a Server Action.

## Errors

Better Auth's error body: `{ "code": "<CODE>", "message": "<text>" }`.

| HTTP status | Code | Meaning |
|---|---|---|
| 401 | `INVALID_EMAIL_OR_PASSWORD` | Wrong password or unknown email; the two are answered the same way |
| 422 | `USER_ALREADY_EXISTS…` | Sign-up with an email that already has an account |
| 400 | `PASSWORD_TOO_SHORT` | Password under 8 characters |
| 429 | | Rate limit reached |

## Endpoints

### `POST /api/auth/sign-up/email`

- **Purpose:** create a creator account and log in.
- **Auth:** none.
- **Request:** `{ "name": "Asha", "email": "asha@example.com", "password": "at least 8 characters" }`
- **Response:** `200` with the user and the session cookie.
- **Errors:** `422` email taken, `400` password too short, `429`.
- **PRD:** ED-6.

### `POST /api/auth/sign-in/email`

- **Purpose:** log in.
- **Auth:** none.
- **Request:** `{ "email": "asha@example.com", "password": "…" }`
- **Response:** `200` with the user and the session cookie.
- **Errors:** `401`, `429`.
- **PRD:** ED-6.

### `GET /api/auth/get-session`

- **Purpose:** the current session and user, or `null`.
- **Auth:** session cookie.
- **PRD:** ED-6.

### `POST /api/auth/sign-out`

- **Purpose:** end the session. The studio's sign-out button calls it through a Server Action.
- **Auth:** session cookie.
- **PRD:** ED-6.

Better Auth serves its other routes under `/api/auth` as well; the app uses only the four above.

### `GET /studio/<id>/qr`

- **Purpose:** download the experience's QR code for printing: the symbol (30 mm) inside its white margin, 40 mm square, carrying the address in capitals (`HTTPS://STORYGLOW-ZETA.VERCEL.APP/X/<CODE>`).
- **Auth:** session cookie; only the experience's creator.
- **Request:** `?format=png` for a PNG at about 600 dpi whose `pHYs` chunk makes it print at 40 mm; otherwise an SVG sized `40mm`.
- **Response:** `200`, `image/svg+xml` or `image/png`, as an attachment named `storyglow-<CODE>.svg` or `.png`.
- **Errors:** `404` for an unknown id or another creator's experience. Without a session, a redirect to `/login`.
- **PRD:** AR-2, AR-8.

## Webhooks and events

None.

## Change log

| Date | Change | Breaking? |
|---|---|---|
| 2026-12-04 | File created | No |
| 2026-12-06 | Creator account endpoints (Better Auth) | No |
| 2026-12-08 | QR download for creators | No |
| 2026-12-09 | Auth trusts only this deployment's own hosts, not any `storyglow-*.vercel.app` | No |
