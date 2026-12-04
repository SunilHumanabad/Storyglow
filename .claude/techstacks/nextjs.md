# Next.js

Version: 16.5.0 (current stable on 2026-12-04), with React 19.3.1. To be pinned in `package.json` when the app is scaffolded.
Chosen: 2026-12-04, see [ADR 0002](../architecture/adr/0002-use-nextjs.md)

## Why this

The project owner's choice. It gives one codebase for the creator editor, the viewer pages opened from QR codes, and the server code that saves and serves experiences.

## How we use it

- **App Router.** Planned routes, to be confirmed when built:
  - the viewer route that QR codes point to: a short, stable path holding an unguessable experience ID
  - the creator editor and preview
  - server code for drafts, publishing, the YouTube link check and QR generation
- **Client-only AR.** Camera, WebGL and tracking code lives in `"use client"` components and loads with `next/dynamic(..., { ssr: false })`. Never import it from a Server Component.
- **Keep the viewer small.** Viewers arrive on mobile data; editor code must not reach the viewer bundle.
- **Secrets** stay in server-only environment variables. Only variables prefixed `NEXT_PUBLIC_` reach the browser, so never give a secret that prefix.

## Commands

```sh
# Scaffold (not done yet; choose TypeScript, styling and the src/ layout first)
npx create-next-app@latest

npm run dev     # dev server
npm run build   # production build
npm run start   # serve the production build
```

## Gotchas

- Camera access needs HTTPS, even in development. To test on a phone, run the dev server over HTTPS (check `next dev --help` for the HTTPS option) and trust its certificate on the phone, or push and open the Vercel preview URL, which is HTTPS already.
- In the App Router, `ssr: false` is only allowed inside a Client Component.
- A QR code is printed for good, so the viewer route's URL shape must never change. Treat it as a public API.

## Docs

- Official docs: <https://nextjs.org/docs>
