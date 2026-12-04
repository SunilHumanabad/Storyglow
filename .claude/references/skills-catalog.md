# Installed skills and tools

Last updated: 2026-12-04. Exact commits are in [skills-lock.json](skills-lock.json). To update everything, run `.claude/tools/sync-skills.sh` and restart Claude Code.

Invoke a skill with `/<name>`, or describe the task and Claude picks it. For overlapping skills, see `.claude/rules/skill-routing.md`.

## Skills (61)

| Tool | Version | Source | Skills |
|---|---|---|---|
| archify | 3.3.4 | [tt-a1i/archify](https://github.com/tt-a1i/archify) | `archify`, `archify-pr` |
| graphify | 0.9.104 (CLI) | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | `graphify` |
| compound engineering | 3.40.0 | [EveryInc/compound-engineering-plugin](https://github.com/EveryInc/compound-engineering-plugin) | 39 skills, listed below |
| ponytail | 5.3.3 | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`; ruleset in `.claude/rules/ponytail.md` |
| agent-desktop | 1.4.0 | [vercel-labs/agent-desktop](https://github.com/vercel-labs/agent-desktop) | `agent-desktop`, `agent-desktop-linux` |
| impeccable | 4.13.1 (engine 0.1.35) | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | `impeccable`; 5 subagents in `.claude/agents/`; hooks in `.claude/settings.json` |
| UI/UX Pro Max | 2.15.0 | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | `ui-ux-pro-max`, `design`, `design-system`, `ui-styling`, `brand`, `banner-design`, `slides` |
| diagram design | 2.6.192 | [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) | `diagram-design`; 7 commands in `.claude/commands/diagram-design/` |
| hallmark | 2.0.0 | [Nutlope/hallmark](https://github.com/Nutlope/hallmark) | `hallmark` |
| fast-anything | 1.6.0 | [EL4CTEO/fast-anything](https://github.com/EL4CTEO/fast-anything) | `fast-anything`; `/fast` command |

### Compound engineering skills

| Stage | Skills |
|---|---|
| Orientation | `ce-help`, `ce-setup`, `ce-explain`, `wtf` |
| Ideas and scope | `ce-ideate`, `ce-brainstorm`, `ce-strategy`, `ce-pov`, `ce-prototype`, `ce-bakeoff` |
| Plan | `ce-plan`, `ce-doc-review` |
| Build | `ce-work`, `ce-worktree`, `ce-debug`, `ce-optimize`, `ce-simplify-code`, `ce-polish` |
| Test and review | `ce-code-review`, `ce-test-browser`, `ce-test-xcode`, `ce-dogfood` |
| Ship | `ce-commit`, `ce-commit-push-pr`, `ce-babysit-pr`, `ce-resolve-pr-feedback`, `ce-promote` |
| Learn | `ce-compound`, `ce-compound-refresh` (old name), `ce-retro`, `ce-retune` |
| Feedback and reporting | `ce-sweep`, `ce-riffrec-feedback-analysis`, `ce-product-pulse`, `ce-proof` |
| Writing and handoff | `ce-noslop`, `ce-handoff` |
| Autopilot | `lfg` (one request to an open PR), `afg` (scheduled autonomous runs) |

Most of these assume a git repository, and some assume GitHub.

## CLIs and services

| Tool | Where | Notes |
|---|---|---|
| agent-desktop 1.4.0 | `.claude/tools/node_modules/.bin/agent-desktop` | State in `.claude/tools/state/agent-desktop`. `agent-desktop status` reports permissions |
| fast-anything 1.6.0 | `.claude/tools/node_modules/.bin/fast-anything` | `fast-anything doctor`. Scanning works; porting needs Rust 1.85+ |
| impeccable engine 0.1.35 | `.claude/skills/impeccable/scripts/bin/linux-x64/` | Checksum verified at install |
| graphify 0.9.104 | `~/.local/bin/graphify` (machine install) | Version 0.9.126 is out; upgrading also affects other projects |
| PentAGI | `.claude/tools/pentagi/` | Docker compose stack; Docker is not installed yet. See its README |

## Differences from the upstream plugins

Plugins are vendored as plain project skills so nothing lands in `~/.claude`. That costs a few things:

- **ponytail:** no hooks, so no `lite`/`full`/`ultra` levels that persist across turns, no status line and no task board. The full ruleset is always on through `.claude/rules/ponytail.md`.
- **compound engineering:** skills have no plugin prefix. A reference to `compound-engineering:ce-plan` means `ce-plan`.
- **diagram-design:** its commands are project commands in `.claude/commands/diagram-design/` (shown as `diagram-design:<name>`). The sync script rewrites their `../skills/` links to `../../skills/` to match.
- **Updates:** re-run the sync script; there is no `/plugin update`.
