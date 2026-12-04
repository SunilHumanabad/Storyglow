# Storyglow: MCP servers

Last updated: 2026-12-04

Model Context Protocol servers this project uses. Project servers are configured in `.mcp.json` at the project root, which Claude Code asks you to approve on first use. Keep this file and `.mcp.json` in step.

## Configured

None yet. `.mcp.json` does not exist.

| Server | Purpose | Transport | Config | Secrets |
|---|---|---|---|---|
| | | | | |

## Available from installed tools

These can be added to `.mcp.json` when needed:

| Server | What it gives | How to start |
|---|---|---|
| graphify | `query_graph`, `get_node`, `get_neighbors`, `get_community`, `god_nodes`, `graph_stats`, `shortest_path` over `graphify-out/graph.json` | Build the graph with `/graphify`, then run `<python> -m graphify.serve graphify-out/graph.json` (stdio), where `<python>` is the path in `graphify-out/.graphify_python` |
| fast-anything | `fast_scan`, `fast_port`, `fast_verify`, `fast_enable`, `fast_bench`, `fast_report`, `fast_languages`, `fast_doctor` | `.claude/tools/node_modules/.bin/fast-anything mcp` (stdio) |

## Adding a server

1. Add it to `.mcp.json`:

   ```json
   {
     "mcpServers": {
       "example": {
         "command": "node",
         "args": [".claude/tools/node_modules/example-mcp/dist/index.js"],
         "env": { "EXAMPLE_API_KEY": "${EXAMPLE_API_KEY}" }
       }
     }
   }
   ```

2. Install its package into `.claude/tools/` rather than globally, so it stays in the project.
3. Reference secrets as `${VAR}` from the environment; never write their values in `.mcp.json`.
4. Add a row to the Configured table above.
