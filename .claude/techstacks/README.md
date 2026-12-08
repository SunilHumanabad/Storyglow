# Tech stack

Last updated: 2026-12-08

Status: framework, hosting and the AR stack chosen; the rest is open. Record each choice here when it is made, with an ADR in `.claude/architecture/adr/` for the significant ones.

| Layer | Choice | Version | Why | Notes file |
|---|---|---|---|---|
| App framework (frontend and server) | Next.js, App Router | 16.5.0 | Owner's choice: one codebase for editor, viewer and server ([ADR 0002](../architecture/adr/0002-use-nextjs.md)) | [nextjs.md](nextjs.md) |
| UI library | React | 19.3.1 | Comes with Next.js | |
| Language | TypeScript | 5.9.3 | create-next-app default; owner agreed | |
| AR: QR decoding | jsQR | 1.4.0 | Pure JS; read once, then every 10th frame ([ADR 0005](../architecture/adr/0005-ar-libraries-and-video-anchoring.md)) | |
| AR: tracking | Own code (homography, edge snapping, signatures) | – | No upload-free AR SDK fits ([ADR 0004](../architecture/adr/0004-track-photo-by-qr-and-printed-edges.md)) | `lib/ar/` |
| AR: 3D rendering | three.js | 0.187.0 | Extruded 3D text, WebGL ([ADR 0005](../architecture/adr/0005-ar-libraries-and-video-anchoring.md)) | |
| AR: video | YouTube embed in a CSS `matrix3d` layer | – | Only permitted way to show YouTube; stays on the photo ([ADR 0005](../architecture/adr/0005-ar-libraries-and-video-anchoring.md)) | |
| QR generation | qrcode | 1.5.4 | AR-2; the printable SVG and PNG (600 dpi, with a `pHYs` chunk added so it prints at 40 mm) | `lib/experiences/qr.ts` |
| Styling | Tailwind CSS | 4.3.3 | create-next-app default | [nextjs.md](nextjs.md) (scan exclusions) |
| Linting | ESLint with eslint-config-next | 10.16.0 / 16.5.0 | create-next-app default | |
| UI component kit | TBD | | | |
| Database | SQLite: Turso (free) when deployed, a local file in development and tests | libSQL client 0.18.0 | Free, never sleeps, row-based limits; no disk needed on Vercel ([ADR 0006](../architecture/adr/0006-database-and-auth.md)) | [DATABASE.md](../../DATABASE.md) |
| ORM and migrations | Drizzle ORM and drizzle-kit | 0.45.4 / 0.31.11 | Small and SQL-shaped; `npm run build` applies migrations before `next build` | `lib/db/`, `drizzle.config.ts` |
| Auth | Better Auth: email and password, salted scrypt hashes, database sessions and rate limits | 1.7.29 | Built-in password login and rate limiting, data in our own database ([ADR 0006](../architecture/adr/0006-database-and-auth.md)); password reset waits for an email service | `lib/auth.ts`, [API.md](../../API.md) |
| Validation | Zod | 4.6.7 | One schema checks experience bodies at every trust boundary | `lib/experiences/schema.ts` |
| Storage / media | TBD | | | |
| AI / LLM | None: the PRD has no AI features | | | |
| Hosting / deploy | Vercel, Hobby plan (free) | | Owner's choice ([ADR 0003](../architecture/adr/0003-host-on-vercel-hobby.md)) | |
| Email (password resets) | TBD: free tier | | PRD ED-7 | |
| Testing | Vitest, node environment; puppeteer-core with the machine's Chrome for the synthetic-camera check | 5.1.2 | Runs the TypeScript tracking math directly, no browser needed; data-layer tests run the real migrations on a fresh SQLite file per test file; `npm test` runs `tests/**/*.test.ts`, `npm run test:e2e` runs `tests/e2e/` against a production server; pngjs 5 (dev only, the copy qrcode already uses) decodes the QR PNG in tests | `vitest.config.mts`, `vitest.e2e.config.mts` |

For each technology that needs more than a row, add a file in this folder (copy [_template.md](_template.md)) and link it from the table.

## Tooling already in place

| Tool | Version |
|---|---|
| Node.js | 26.13.0 |
| Python | 3.14.4 |
| PHP | 8.5.4 |
| GCC | 15.2.0 |
| Rust | not installed (needed for fast-anything porting) |
| Docker | not installed (needed for PentAGI) |
