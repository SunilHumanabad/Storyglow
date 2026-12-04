# 0003. Host on Vercel's free Hobby plan

Date: 2026-12-04
Status: Accepted

## Context

Storyglow is free (PRD decision) and built with Next.js (ADR 0002). It needs HTTPS for camera access, preview builds that can be tested on real phones, and a host that costs nothing while the project has no revenue.

## Options considered

1. **Vercel Hobby** (owner's choice): free, built by the makers of Next.js, HTTPS and preview deployments for every push out of the box.

No alternatives were evaluated; this was the owner's decision.

## Decision

Deploy the Next.js app on Vercel's Hobby plan, connected to the GitHub repository `SunilHumanabad/Storyglow`.

## Consequences

- Every push gets an HTTPS preview URL. The M1 spike can use these to test the camera on real phones, without a local HTTPS setup.
- The Hobby plan is for personal, non-commercial use and has usage limits (bandwidth, function duration, builds); check Vercel's current terms. Revenue, ads or heavy traffic would mean upgrading to a paid plan.
- Vercel hosts the app but not the data. The database, email (for password resets) and any file storage must come from services with free tiers that work from Vercel's serverless functions. Each choice gets recorded in `.claude/techstacks/`.
- Server code runs as short-lived serverless functions: no long-running processes, no local disk that persists.
- QR codes are printed permanently, so the domain matters more than the host. A `vercel.app` address ties every printed frame to Vercel; a custom domain keeps them working on any host. This is open question 1 in PRD.md.
