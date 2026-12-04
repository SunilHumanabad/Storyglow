#!/bin/sh
# SessionStart hook: expose this project's local CLIs to Claude's Bash tool and keep
# their state inside the project. Claude Code sources $CLAUDE_ENV_FILE before each Bash command.
[ -n "${CLAUDE_ENV_FILE:-}" ] || exit 0
dir="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
mkdir -p "$dir/.claude/tools/state/agent-desktop" && chmod 700 "$dir/.claude/tools/state/agent-desktop"
{
  printf 'export PATH="%s/.claude/tools/node_modules/.bin:$PATH"\n' "$dir"
  printf 'export AGENT_DESKTOP_HOME="%s/.claude/tools/state/agent-desktop"\n' "$dir"
} >> "$CLAUDE_ENV_FILE"
