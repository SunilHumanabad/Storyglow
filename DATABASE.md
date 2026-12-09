# Storyglow: Database

Last updated: 2026-12-06
Status: in use (M3, branch `feat/m3-creator-core`): accounts and experiences; the viewer reads published experiences from it

## Overview

| Item | Value |
|---|---|
| Engine | SQLite (libSQL) |
| Hosting | Turso free plan when deployed: a production and a preview database. A local file (`local.db`) in development, a fresh temporary file per test file in tests |
| Migration tool | drizzle-kit: `npx drizzle-kit generate` writes SQL to `drizzle/`; `npm run build` applies pending migrations before `next build` |
| ORM or query layer | Drizzle ORM over `@libsql/client` (`lib/db/`) |
| Backups | Turso's point-in-time restore (1 day on the free plan) |

Connection settings: `DATABASE_URL` (`file:local.db` locally, `libsql://…` on Turso) and `DATABASE_AUTH_TOKEN` (Turso only). See `.env.example`. The decision is [ADR 0006](.claude/architecture/adr/0006-database-and-auth.md).

## Entity relationship diagram

Not generated yet. Generate with `archify` (ERD) and save it to `.claude/architecture/diagrams/`.

## Tables

### `experiences`

Purpose: one row per experience. Visitors see the published body; the creator edits the draft until they publish it again.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | text | No | random UUID | Primary key |
| `code` | text | No | | The code in the printed QR address. Permanent: never changed or reused |
| `owner_id` | text | Yes | | The creator's account; null for the two demo frames |
| `name` | text | No | | The creator's name for the experience |
| `draft` | text (JSON) | No | | The experience body being edited |
| `published` | text (JSON) | Yes | | The body visitors see; null until the first publish |
| `published_at` | integer (ms) | Yes | | |
| `version` | integer | No | 0 | Bumped on every draft save; a save based on an older version is refused |
| `created_at` | integer (ms) | No | now | |
| `updated_at` | integer (ms) | No | now | |

- **Indexes:** unique on `code`.
- **Relations:** `owner_id` holds a `user.id` (no foreign key: the demo rows have none).
- **Constraints:** none beyond the unique code. Writes go through `lib/experiences/store.ts`, which filters every query by the logged-in creator and checks `version` on every draft save and publish.

### `user`, `session`, `account`, `verification`, `rate_limit`

Purpose: creator accounts, owned by Better Auth (`lib/auth.ts`); the column names are snake_case, the Drizzle property names are the field names Better Auth expects.

- `user`: `id`, `name`, `email` (unique), `email_verified`, `image`, timestamps.
- `session`: `id`, `token` (unique), `expires_at`, `ip_address`, `user_agent`, `user_id` → `user.id` (cascade), timestamps.
- `account`: one row per way of logging in; for email and password, `password` holds the salted scrypt hash. `user_id` → `user.id` (cascade).
- `verification`: one-time tokens (unused until password reset exists).
- `rate_limit`: `key` (unique), `count`, `last_request`: login and sign-up attempt counters.

## Data rules

- Personal data and where it lives: TBD
- Retention and deletion: TBD
- Soft vs. hard deletes: TBD
- Multi-tenancy or row-level security: TBD

## Migrations

| Date | Migration | Change |
|---|---|---|
| 2026-12-06 | `0000_init` | `experiences` table |
| 2026-12-06 | `0001_accounts` | Better Auth tables and the `rate_limit` table |
| 2026-12-06 | `0002_demo-frames` | Inserts the two demo frames (`INSERT OR IGNORE`, never rewritten) |

## Seed and test data

The two demo frames are published, unowned rows inserted by the `0002_demo-frames` migration from the bodies in `lib/experiences/demo.ts` (regenerate the SQL if those change; a test checks they match); their shape (photo size, QR rectangle, video, text and reveal elements, all in mm on the photo's plane) is the `Experience` type in `lib/experiences/types.ts`. Tests run the real migrations on a fresh SQLite file per test file (`tests/setup-env.ts`, `tests/db/migrate.ts`).
