#!/usr/bin/env bash
# Install or update every vendored Claude Code skill, agent, command and CLI for this project.
# Everything lands inside this project's .claude/ folder; nothing is installed globally.
#
#   .claude/tools/sync-skills.sh          clone the upstream repos into a temp dir, then copy
#   .claude/tools/sync-skills.sh <dir>    reuse clones already in <dir> (one folder per repo name)
#
# After a run: restart Claude Code, then update .claude/references/skills-catalog.md if
# a skill was added, renamed or removed upstream.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
C="$ROOT/.claude"
SK="$C/skills"
TOOLS="$C/tools"
SRC="${1:-}"
if [ -z "$SRC" ]; then
  SRC="$(mktemp -d)"
  trap 'rm -rf "$SRC"' EXIT
fi

REPOS=(
  tt-a1i/archify
  EveryInc/compound-engineering-plugin
  DietrichGebert/ponytail
  vercel-labs/agent-desktop
  pbakaus/impeccable
  nextlevelbuilder/ui-ux-pro-max-skill
  cathrynlavery/diagram-design
  Nutlope/hallmark
  EL4CTEO/fast-anything
)

for r in "${REPOS[@]}"; do
  d="$SRC/${r#*/}"
  if [ ! -d "$d/.git" ]; then
    echo "clone $r"
    git clone --depth 1 -q "https://github.com/$r.git" "$d"
  fi
done

# put <from> <to>: replace <to> with a fresh copy of <from>
put() {
  [ -e "$1" ] || { echo "missing upstream path: $1" >&2; exit 1; }
  rm -rf "$2"
  mkdir -p "$(dirname "$2")"
  cp -R "$1" "$2"
}

# put_all <dir>: copy every sub-folder of <dir> into .claude/skills/
put_all() {
  local d
  for d in "$1"/*/; do put "${d%/}" "$SK/$(basename "$d")"; done
}

mkdir -p "$SK" "$C/agents" "$C/commands" "$C/rules" "$C/references"

# Upstream license and NOTICE files: MIT and Apache-2.0 require them when redistributing
rm -rf "$C/references/licenses"
for r in "${REPOS[@]}"; do
  n="${r#*/}"
  mkdir -p "$C/references/licenses/$n"
  find "$SRC/$n" -maxdepth 1 -type f \( -iname 'LICENSE*' -o -iname 'NOTICE*' -o -iname 'THIRD_PARTY*' \) \
    -exec cp {} "$C/references/licenses/$n/" \;
done

# archify: architecture/flow/ERD diagrams and one-page explainers
put "$SRC/archify/archify"    "$SK/archify"
put "$SRC/archify/archify-pr" "$SK/archify-pr"

# compound engineering: brainstorm -> plan -> work -> review -> compound
put_all "$SRC/compound-engineering-plugin/skills"

# ponytail: skills + the always-on ruleset as a project rule.
# Its plugin hooks are left out on purpose: they write state to ~/.claude and ~/.config.
put_all "$SRC/ponytail/skills"
put "$SRC/ponytail/AGENTS.md" "$C/rules/ponytail.md"

# agent-desktop: core + Linux skills (the CLI itself is in .claude/tools/node_modules)
put "$SRC/agent-desktop/skills/agent-desktop"       "$SK/agent-desktop"
put "$SRC/agent-desktop/skills/agent-desktop-linux" "$SK/agent-desktop-linux"

# impeccable: skill + subagents. Keep an already-downloaded engine across the refresh.
keep=""
if [ -d "$SK/impeccable/scripts/bin" ]; then
  keep="$(mktemp -d)"
  cp -R "$SK/impeccable/scripts/bin" "$keep/"
fi
put "$SRC/impeccable/.claude/skills/impeccable" "$SK/impeccable"
if [ -n "$keep" ]; then
  cp -R "$keep/bin" "$SK/impeccable/scripts/"
  rm -rf "$keep"
fi
for f in "$SRC/impeccable/.claude/agents"/*.md; do put "$f" "$C/agents/$(basename "$f")"; done

# ui-ux-pro-max: the full bundle (ui-ux-pro-max, design, design-system, ui-styling, brand, banner-design, slides)
put_all "$SRC/ui-ux-pro-max-skill/.claude/skills"

# diagram-design: skill + its slash commands
put "$SRC/diagram-design/skills/diagram-design" "$SK/diagram-design"
put "$SRC/diagram-design/commands"              "$C/commands/diagram-design"
# The commands sit one folder deeper here than upstream (keeps the diagram-design: prefix); fix their links
sed -i 's#](\.\./skills/#](../../skills/#g' "$C/commands/diagram-design/"*.md

# hallmark: anti-AI-slop design for new pages
put "$SRC/hallmark/skills/hallmark" "$SK/hallmark"

# fast-anything: skill + /fast command (the CLI is in .claude/tools/node_modules)
put "$SRC/fast-anything/skills/fast-anything" "$SK/fast-anything"
put "$SRC/fast-anything/commands/fast.md"     "$C/commands/fast.md"

# graphify: copy the skill that ships with the installed graphify CLI, so skill and CLI match
if command -v graphify >/dev/null 2>&1; then
  gpy="$(head -1 "$(command -v graphify)" | sed 's/^#!//')"
  gpkg="$("$gpy" -c 'import graphify, os; print(os.path.dirname(graphify.__file__))')"
  gver="$("$gpy" -c 'import importlib.metadata as m; print(m.version("graphifyy"))')"
  mkdir -p "$SK/graphify"
  cp "$gpkg/skill.md" "$SK/graphify/SKILL.md"
  if [ -d "$HOME/.claude/skills/graphify/references" ]; then
    put "$HOME/.claude/skills/graphify/references" "$SK/graphify/references"
  fi
  printf '%s' "$gver" > "$SK/graphify/.graphify_version"
  mkdir -p "$C/references/licenses/graphify"
  cp "$gpkg/../graphifyy-$gver.dist-info/licenses/"* "$C/references/licenses/graphify/" 2>/dev/null || true
else
  echo "graphify CLI not found; skipped the graphify skill (install: pipx install graphifyy)" >&2
fi

# impeccable engine: download the pinned binary next to the skill, verified against its checksum file
fetch_impeccable_engine() {
  local dir="$SK/impeccable/scripts" os arch asset ver sum dest
  case "$(uname -s)" in Linux) os=linux ;; Darwin) os=darwin ;; *) echo "impeccable engine: unsupported OS"; return 0 ;; esac
  case "$(uname -m)" in x86_64|amd64) arch=x64 ;; arm64|aarch64) arch=arm64 ;; *) echo "impeccable engine: unsupported CPU"; return 0 ;; esac
  asset="impeccable-$os-$arch"
  ver="$(tr -d '[:space:]' < "$dir/VERSION")"
  sum="$(awk -v v="$ver" -v a="$asset" '$1 == v && $2 == a { print $3 }' "$dir/engine-checksums.txt")"
  [ -n "$sum" ] || { echo "impeccable engine: no checksum for $asset $ver" >&2; return 1; }
  dest="$dir/bin/$os-$arch/impeccable"
  if [ -x "$dest" ] && echo "$sum  $dest" | sha256sum -c --quiet - >/dev/null 2>&1; then
    echo "impeccable engine $ver already present"
    return 0
  fi
  rm -rf "$dir/bin"
  mkdir -p "$(dirname "$dest")"
  curl -fsSL "https://github.com/pbakaus/impeccable/releases/download/engine-v$ver/$asset" -o "$dest.part"
  echo "$sum  $dest.part" | sha256sum -c --quiet -
  chmod +x "$dest.part"
  mv "$dest.part" "$dest"
  echo "impeccable engine $ver ($asset) downloaded and verified"
}
fetch_impeccable_engine

# Node CLIs: agent-desktop, fast-anything -> .claude/tools/node_modules/.bin
# agent-desktop's postinstall downloads its native binary from its GitHub release and checks
# the digest; npm 12 blocks install scripts until the package is approved, so approve and rebuild.
npm install --prefix "$TOOLS" --no-fund --no-audit agent-desktop@latest @el4cteo/fast-anything@latest
(cd "$TOOLS" && npm install-scripts approve agent-desktop >/dev/null && npm rebuild agent-desktop >/dev/null)
mkdir -p "$TOOLS/state/agent-desktop" && chmod 700 "$TOOLS/state/agent-desktop"

# PentAGI: compose stack files only (needs Docker). Never touches an existing .env.
PG="$TOOLS/pentagi"
mkdir -p "$PG"
base="https://raw.githubusercontent.com/vxcontrol/pentagi/main"
curl -fsSL "$base/docker-compose.yml" -o "$PG/docker-compose.yml"
curl -fsSL "$base/.env.example"       -o "$PG/.env.example"
curl -fsSL "$base/examples/configs/custom-openai.provider.yml"   -o "$PG/example.custom.provider.yml"
curl -fsSL "$base/examples/configs/ollama-llama318b.provider.yml" -o "$PG/example.ollama.provider.yml"
curl -fsSL "$base/examples/configs/bedrock.provider.yml"         -o "$PG/example.bedrock.provider.yml"
mkdir -p "$C/references/licenses/pentagi"
for f in LICENSE NOTICE EULA.md; do curl -fsSL "$base/$f" -o "$C/references/licenses/pentagi/$f"; done

# Lock file: what was installed, from which commit
version_of() {
  local d="$1" f
  for f in "$d/.claude-plugin/plugin.json" "$d/archify/package.json" "$d/npm/package.json" "$d/package.json"; do
    if [ -f "$f" ]; then
      node -e 'const v = require(process.argv[1]).version; if (v) { console.log(v); process.exit(0) } process.exit(1)' "$f" && return 0
    fi
  done
  echo ""
}
{
  echo "{"
  echo "  \"generated\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\","
  echo "  \"sources\": {"
  for r in "${REPOS[@]}"; do
    d="$SRC/${r#*/}"
    printf '    "%s": { "version": "%s", "commit": "%s", "date": "%s" },\n' \
      "$r" "$(version_of "$d")" "$(git -C "$d" rev-parse HEAD)" "$(git -C "$d" log -1 --format=%cs)"
  done
  printf '    "Graphify-Labs/graphify (pip: graphifyy)": { "version": "%s" },\n' "$(cat "$SK/graphify/.graphify_version" 2>/dev/null || echo missing)"
  printf '    "vxcontrol/pentagi": { "version": "main (compose files only)" }\n'
  echo "  }"
  echo "}"
} > "$C/references/skills-lock.json"

echo "done: $(find "$SK" -mindepth 2 -maxdepth 2 -name SKILL.md | wc -l) skills in $SK"
