# Storyglow: Database

Last updated: 2026-12-05
Status: no database yet

## Overview

| Item | Value |
|---|---|
| Engine | TBD |
| Hosting | TBD |
| Migration tool | TBD |
| ORM or query layer | TBD |
| Backups | TBD |

## Entity relationship diagram

Generate with `archify` (ERD) once the schema exists and save it to `.claude/architecture/diagrams/`. TBD.

## Tables

Copy this block for each table.

### `table_name`

Purpose: TBD

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | TBD | No | | Primary key |
| `created_at` | timestamp | No | now() | |
| `updated_at` | timestamp | No | now() | |

- **Indexes:** TBD
- **Relations:** TBD
- **Constraints:** TBD

## Data rules

- Personal data and where it lives: TBD
- Retention and deletion: TBD
- Soft vs. hard deletes: TBD
- Multi-tenancy or row-level security: TBD

## Migrations

| Date | Migration | Change |
|---|---|---|
| | | |

## Seed and test data

No database yet. The two demo experiences are hand-written in `lib/experiences/demo.ts`; their shape (photo size, QR rectangle, video, text and reveal elements, all in mm on the photo's plane) is the `Experience` type in `lib/experiences/types.ts`, which the database will store in M3.
