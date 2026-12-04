# Storyglow: Agents

Last updated: 2026-12-04

This file has two jobs. It gives instructions to any coding agent that reads `AGENTS.md` (Codex, Cursor, Copilot and others), and it lists the AI agents this project uses or ships.

## Instructions for coding agents

Follow the same rules as Claude Code:

- [CLAUDE.md](CLAUDE.md) maps the project and its docs.
- `.claude/rules/` holds the working rules: data locality, keeping docs current, skill routing, and the ponytail ruleset (smallest complete change).
- `.claude/skills/` uses the Agent Skills format (`SKILL.md` per folder). Agents that support skills can load them from there.
- Keep everything inside this folder. Install nothing globally.

The two blocks below are managed by Next.js: `next dev` rewrites them in place. Leave the markers intact.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Coding subagents

Claude Code subagents in `.claude/agents/`, all from impeccable:

| Agent | Use for |
|---|---|
| `impeccable-asset-producer` | Producing clean, reusable raster assets from approved mock references |
| `impeccable-documenter` | Writing DESIGN.md and its sidecar from a finished build |
| `impeccable-finish-reviewer` | Reviewing a finished build against its direction and comp; returns ordered fixes |
| `impeccable-manual-edit-applier` | Applying batched copy edits from impeccable's live mode to source |
| `impeccable-motion-reviewer` | Reviewing captured motion for timing, continuity and reduced-motion behavior |

Several skills also start their own reviewer and research agents (compound engineering's `ce-code-review` and `ce-plan`, `ponytail-audit`). Those are defined inside the skills, not here.

## Agents inside the product

Status: none. The PRD describes no AI features. If one is added, give it a row here and a section with the details below.

| Agent | Purpose | Model | Status |
|---|---|---|---|
| TBD | | | |

For each agent, record:

- **Purpose:** the user problem it solves (PRD requirement IDs)
- **Model and settings:** model ID, temperature or effort, context limits
- **Inputs and outputs:** what it receives and returns, including the schema
- **Tools:** which tools or MCP servers it can call, with what permissions
- **Guardrails:** content policy, rate limits, cost ceiling, fallback behavior
- **Evaluation:** how quality is measured, and where the eval set lives
