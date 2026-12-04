# Storyglow: API

Last updated: 2026-12-04
Status: no API yet

## Overview

| Item | Value |
|---|---|
| Style | TBD (REST, GraphQL, RPC) |
| Base URL | TBD (local, staging, production) |
| Format | TBD (JSON) |
| Versioning | TBD (for example `/v1` path prefix) |
| Machine-readable spec | TBD (for example `openapi.yaml`) |

## Authentication

How clients authenticate, token lifetime, refresh, and scopes or roles. TBD.

## Conventions

- Naming: TBD
- Pagination: TBD
- Dates and times: TBD (ISO 8601, UTC)
- Idempotency: TBD
- Rate limits: TBD

## Errors

| HTTP status | Code | Meaning |
|---|---|---|
| 400 | `validation_error` | TBD |
| 401 | `unauthenticated` | TBD |
| 403 | `forbidden` | TBD |
| 404 | `not_found` | TBD |
| 500 | `internal_error` | TBD |

Error body shape: TBD.

## Endpoints

Copy this block for each endpoint, grouped by resource.

### `METHOD /path`

- **Purpose:** TBD
- **Auth:** TBD
- **Request:** parameters and body schema, with an example
- **Response:** status codes and body schema, with an example
- **Errors:** codes specific to this endpoint
- **PRD:** requirement IDs it serves

## Webhooks and events

TBD.

## Change log

| Date | Change | Breaking? |
|---|---|---|
| 2026-12-04 | File created | No |
