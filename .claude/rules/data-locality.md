# Data locality

Everything this project needs or produces stays inside the project folder.

- Skills go in `.claude/skills/`, subagents in `.claude/agents/`, slash commands in `.claude/commands/`. Never in `~/.claude/`.
- The app's own dependencies go in the root `package.json` (`npm install <pkg>`). Agent CLIs go in `.claude/tools/` (`npm install --prefix .claude/tools <pkg>`). Do not use `npm -g`, `pip --user`, `brew` or `cargo install` for this project.
- Point tool state and caches into the project. `AGENT_DESKTOP_HOME` is `.claude/tools/state/agent-desktop`, and the impeccable engine lives beside its skill.
- Do not install marketplace plugins: Claude Code caches their files in `~/.claude/plugins`. Vendor the plugin's skills instead, by adding it to `.claude/tools/sync-skills.sh`.
- Tool output folders inside the project are fine: `graphify-out/`, `.archify/`, `.impeccable/`.
- Save project knowledge (decisions, learnings, notes) in the project docs, `.claude/architecture/adr/` or `.claude/plan/solutions/`. Do not keep it only in memory stored outside the project.
- Secrets live in gitignored files inside the project, such as `.claude/tools/pentagi/.env`. Never print them or copy them anywhere else.
- Known exception: the graphify CLI is this machine's existing install (`~/.local/bin/graphify`). The project keeps its own copy of the graphify skill in `.claude/skills/graphify/`.
