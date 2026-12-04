# 0002. Use Next.js as the application framework

Date: 2026-12-04
Status: Accepted

## Context

Storyglow needs three things on the web: a creator editor (an interactive app), viewer pages opened from a QR scan in a phone browser, and a backend to save drafts, publish experiences and serve them to viewers. The project owner chose Next.js.

## Options considered

1. **Next.js** (owner's choice): one codebase for the editor, the viewer pages and the server code.

No alternatives were evaluated; this was the owner's decision.

## Decision

Build Storyglow with Next.js 16 (16.5.0 is the current stable release), using the App Router, on React 19.

## Consequences

- One deployable app: the editor, the viewer route opened by the QR code, and server code (Route Handlers or Server Actions) for drafts, publishing and QR generation. No separate API server for MVP.
- Everything that touches the camera, WebGL or frame tracking runs only in the browser. Those components are `"use client"`, and their modules load with `next/dynamic` and `ssr: false`, so the server never imports them.
- The viewer route must stay small: the editor's code must not reach the viewer's bundle.
- Phones only grant camera access on HTTPS, including during development. Testing on a real phone needs an HTTPS dev server or a tunnel.
- The M1 spike builds its prototypes as Next.js client pages, so it also proves the AR approach works inside the framework.
- Still open: TypeScript, styling, database and ORM, auth and hosting. Record each in `.claude/techstacks/` when chosen.
- Next.js needs Node 20.9 or newer; this machine has Node 26.13.
