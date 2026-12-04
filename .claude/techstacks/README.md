# Tech stack

Last updated: 2026-12-04

Status: framework and hosting chosen; the rest is open. The AR libraries wait for the M1 spike. Record each choice here when it is made, with an ADR in `.claude/architecture/adr/` for the significant ones.

| Layer | Choice | Version | Why | Notes file |
|---|---|---|---|---|
| App framework (frontend and server) | Next.js, App Router | 16.5.0 | Owner's choice: one codebase for editor, viewer and server ([ADR 0002](../architecture/adr/0002-use-nextjs.md)) | [nextjs.md](nextjs.md) |
| UI library | React | 19.3.1 | Comes with Next.js | |
| Language | TypeScript | 5.9.3 | create-next-app default; owner agreed | |
| AR: tracking, 3D text, video anchoring | TBD after the M1 spike | | | |
| Styling | Tailwind CSS | 4.3.3 | create-next-app default | [nextjs.md](nextjs.md) (scan exclusions) |
| Linting | ESLint with eslint-config-next | 10.16.0 / 16.5.0 | create-next-app default | |
| UI component kit | TBD | | | |
| Database | TBD: free tier, reachable from Vercel serverless functions | | | |
| Auth | TBD: creator email and password login, with password reset; free | | PRD ED-6, ED-7 | |
| Storage / media | TBD | | | |
| AI / LLM | None: the PRD has no AI features | | | |
| Hosting / deploy | Vercel, Hobby plan (free) | | Owner's choice ([ADR 0003](../architecture/adr/0003-host-on-vercel-hobby.md)) | |
| Email (password resets) | TBD: free tier | | PRD ED-7 | |
| Testing | TBD | | | |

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
