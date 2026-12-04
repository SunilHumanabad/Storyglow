# Keep the project docs current

Update the matching doc in the same change that makes it stale. A change is not done while its doc is out of date.

| When you change | Update |
|---|---|
| Scope, requirements, users, success metrics | `PRD.md` (confirm requirement changes with the user first) |
| Tokens, colors, type, spacing, components, motion | `DESIGN.md` |
| An endpoint, payload, auth rule or error code | `API.md` |
| A table, column, index, relation or migration | `DATABASE.md` |
| A milestone's status, or a new milestone | `PLAN.md` |
| A subagent, or an AI agent inside the product | `AGENTS.md` |
| An MCP server (add, remove, reconfigure) | `MCP.md` and `.mcp.json` |
| A significant architecture choice | A new ADR in `.claude/architecture/adr/`; also `.claude/architecture/README.md` if the overview changed |
| A library, framework, service or version | `.claude/techstacks/` |
| A feature plan | `.claude/plan/plans/YYYY-MM-DD-<slug>.md`, linked from `PLAN.md` |
| The repository: remote, access, branch or commit conventions | `REPO.md` |

- Each root doc has a `Last updated:` line near the top. Set it to today's date when you edit the doc.
- Write what is true now. Mark unknowns `TBD`; never invent facts to fill a section.
- impeccable's `init` writes `PRODUCT.md` (product context for design work). Keep it consistent with `PRD.md`; `PRD.md` wins on scope and requirements.
- compound-engineering writes plans to `.claude/plan/plans/` and learnings to `.claude/plan/solutions/`, as set in `.compound-engineering/config.yaml` (read from the git root).
