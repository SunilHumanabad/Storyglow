# 0001. Vendor Claude Code skills and tools into the project

Date: 2026-12-04
Status: Accepted

## Context

The project uses eleven third-party agent tools: archify, graphify, compound engineering, ponytail, agent-desktop, PentAGI, impeccable, UI/UX Pro Max, diagram design, hallmark and fast-anything. The requirement is that everything the project needs or produces stays inside the project folder.

Their documented installs put files outside the project:

- Claude Code marketplace plugins are cached in `~/.claude/plugins`.
- `npx skills add -g`, `npm -g` and `brew` write to the user's home or system folders.
- ponytail's hooks keep state in `~/.claude` and `~/.config/ponytail`.
- agent-desktop keeps state in `~/.agent-desktop`, and impeccable downloads its engine to `~/.impeccable`.

## Options considered

1. **Project-scoped marketplace plugins**: one line each in `.claude/settings.json` and easy updates, but the plugin files still live in `~/.claude/plugins`.
2. **Vendor copies through a script**: clone each upstream repo, copy its skills, agents and commands into `.claude/`, install CLIs into `.claude/tools/`, and point state into the project. Everything is local and inspectable, but updates are manual.

## Decision

Option 2. `.claude/tools/sync-skills.sh` installs and updates everything; `.claude/references/skills-lock.json` records the upstream commits.

## Consequences

- Updating means running the sync script and restarting Claude Code; there is no `/plugin update`.
- ponytail runs without its hooks. Its ruleset is always on through `.claude/rules/ponytail.md`, but levels do not persist across turns and there is no status line.
- Plugin namespaces are gone, so `compound-engineering:ce-plan` is plain `ce-plan`.
- `.claude/skills/` holds about 85 MB of vendored skills, and `.claude/tools/node_modules/` about 36 MB.
- The graphify CLI remains the machine-wide install (`~/.local/bin/graphify`); only its skill is vendored. Revisit if graphify versions need to differ between projects.
- PentAGI needs Docker, which this machine does not have yet; only its compose files are vendored.
