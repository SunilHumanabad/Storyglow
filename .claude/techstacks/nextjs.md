# Next.js

Version: 16.5.0, with React 19.3.1, pinned in `package.json`. Scaffolded 2026-12-04 with create-next-app (TypeScript, Tailwind CSS 4, ESLint, App Router, no `src/` folder, `@/*` import alias).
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
npm run dev     # dev server
npm run build   # production build
npm run start   # serve the production build
npm run lint    # ESLint
npm test        # unit tests (Vitest)
npm run test:e2e  # synthetic-camera check; needs `npx next start -p 3124` on a production build
```

## Gotchas

- Next.js 16 differs from older versions. Before writing Next.js code, read the matching guide in `node_modules/next/dist/docs/` (the managed block in `AGENTS.md` says the same).
- `next dev` maintains two marked blocks in `AGENTS.md`. Leave the `BEGIN:nextjs-*` / `END:nextjs-*` markers intact.
- Keep the vendored tooling out of the app's tools: `app/globals.css` has `@source not` lines for `.claude/` and other tool folders (without them Tailwind scanned the vendored skills and the CSS grew from 15 KB to 63 KB); `eslint.config.mjs` and `tsconfig.json` exclude the same folders.
- `next.config.ts` enables `cacheComponents` and `partialPrefetching` (create-next-app 16.5 defaults). Read the docs on both before adding data fetching.

- Camera access needs HTTPS, even in development. To test on a phone, run the dev server over HTTPS (check `next dev --help` for the HTTPS option) and trust its certificate on the phone, or push and open the Vercel preview URL, which is HTTPS already.
- In the App Router, `ssr: false` is only allowed inside a Client Component.
- A QR code is printed for good, so the viewer route's URL shape must never change. Treat it as a public API. QR codes carry it in capitals (`/X/<CODE>`); a rewrite in `next.config.ts` serves that as `/x/<code>`.
- With Cache Components, `dynamicParams` is unavailable: `generateStaticParams` prerenders the known codes, any other code renders on demand, and the page must call `notFound()` itself. The first request for an unknown code returns status 200 (the shell has already streamed) with the not-found page and a noindex tag; later requests get a cached 404.
- `useSearchParams()` in a prerendered page needs a Suspense boundary. The viewer reads `location.search` when "Start camera" is tapped instead.

## Docs

- Official docs: <https://nextjs.org/docs>
