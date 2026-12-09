# Storyglow

Storyglow turns printed photo frames into interactive AR memories: a creator links a YouTube video, 3D text and interactions to a frame through a QR code, and viewers open it in their phone's browser with the frame as the AR anchor. Creators never upload a photo.

Status: PRD v0.8. One release (1.0) once everything is built. Next.js 16 app at the repo root; hosted on Vercel Hobby (free) at https://storyglow-zeta.vercel.app. Creators log in with email and password; viewers never log in. M1 spike done: the QR code locates the photo once, the photo's printed edges track it, and the YouTube video stays on the photo (ADR 0004, 0005). M2, the viewer core, is built on branch `feat/m2-viewer-core` and waits for the owner's phone check: QR codes open `/x/<code>` (`app/x/`), tracking lives in `lib/ar/`. M3, the creator core, is built on branch `feat/m3-creator-core` (on top of M2) and waits for the Turso databases and the owner's check: SQLite through Drizzle (`lib/db/`), Better Auth accounts (`lib/auth.ts`), the studio at `/studio` (`app/studio/`, editor logic in `lib/editor/`), experiences stored as draft and published versions (`lib/experiences/store.ts`; two demos with test sheets at `/print/<code>`). Password reset waits for an email service. See [PLAN.md](PLAN.md).

## App code

- Next.js 16.5 App Router, React 19, TypeScript, Tailwind CSS 4, ESLint. Routes live in `app/`, static files in `public/`.
- `npm run dev`, `npm run build`, `npm run lint`, `npm test` (unit tests). Run build, lint and tests before calling app work done.
- `npm run test:e2e`: the synthetic-camera check of the viewer and the creator's journey in headless Chrome. It needs a production server on a fresh database: `rm -f e2e.db* && export DATABASE_URL=file:e2e.db && npm run build && npx next start -p 3124`. Run it after changing `lib/ar/`, `app/x/`, `app/studio/` or `lib/editor/`.
- Next.js 16 differs from your training data: read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code. Notes and gotchas: `.claude/techstacks/nextjs.md`.

## Ground rules

- All project data stays in this folder: skills, CLIs, their state, plans and notes. See `.claude/rules/data-locality.md`.
- Update the matching project doc in the same change that makes it stale. See `.claude/rules/docs-maintenance.md`.
- Several skills overlap; pick one with `.claude/rules/skill-routing.md`.
- Ponytail mode is always on (`.claude/rules/ponytail.md`): the smallest complete change, nothing unrequested.

## Project docs

| File | Holds |
|---|---|
| [PRD.md](PRD.md) | Problem, users, goals, scope, requirements, success metrics |
| [DESIGN.md](DESIGN.md) | Design tokens and visual rules. impeccable, hallmark and ui-ux-pro-max read it |
| [API.md](API.md) | Endpoints, auth, request and response contracts, errors |
| [DATABASE.md](DATABASE.md) | Schema, relations, indexes, migrations, retention |
| [PLAN.md](PLAN.md) | Roadmap, milestones, status. Detailed plans live in `.claude/plan/plans/` |
| [AGENTS.md](AGENTS.md) | AI agents: coding subagents and agents inside the product |
| [MCP.md](MCP.md) | MCP servers the project uses and their config |
| [REPO.md](REPO.md) | GitHub repository (`SunilHumanabad/Storyglow`), push access, setup commands, conventions |
| [README.md](README.md) | Public overview for the GitHub repository |

## `.claude/` layout

| Folder | Holds |
|---|---|
| `skills/` | 61 vendored skills, listed in `references/skills-catalog.md` |
| `agents/` | Subagents (impeccable reviewers and producers) |
| `commands/` | Slash commands: `/fast`, and the diagram-design commands |
| `rules/` | Rules loaded into every session |
| `references/` | Skill catalog, lock file, reference material |
| `architecture/` | System overview, diagrams, decision records (ADRs) |
| `techstacks/` | The chosen stack: versions, conventions, why each was picked |
| `plan/` | Feature plans (`plans/`) and captured learnings (`solutions/`) |
| `tools/` | Local CLIs, PentAGI compose files, the sync script |

## Local tools

- `agent-desktop` and `fast-anything` live in `.claude/tools/node_modules/.bin/`. A SessionStart hook puts that folder on PATH and sets `AGENT_DESKTOP_HOME=.claude/tools/state/agent-desktop`. If a command is not found, call it by full path with that variable set.
- The impeccable engine sits beside its skill in `.claude/skills/impeccable/scripts/bin/`.
- graphify uses the graphify CLI installed on this machine; its output goes to `graphify-out/`.
- To update every skill and CLI, run `.claude/tools/sync-skills.sh`, then restart Claude Code.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
