# Tools

Local CLIs and helper scripts. Nothing here is installed globally.

| Path | What |
|---|---|
| `sync-skills.sh` | Installs or updates every vendored skill, agent, command and CLI. Run it, then restart Claude Code |
| `session-env.sh` | SessionStart hook: puts `node_modules/.bin` on PATH and sets `AGENT_DESKTOP_HOME` |
| `package.json`, `node_modules/` | agent-desktop and fast-anything, installed with `npm install --prefix .claude/tools` |
| `state/agent-desktop/` | agent-desktop's state folder (must stay mode 700) |
| `pentagi/` | PentAGI Docker compose stack; see its README |
| `https-proxy.mjs` | HTTPS front for a local server, so phones on the same Wi-Fi can use the camera. Certificate in `.certs/` (gitignored); usage in the file's header |

## Manual use outside Claude Code

```sh
export PATH="$PWD/.claude/tools/node_modules/.bin:$PATH"
export AGENT_DESKTOP_HOME="$PWD/.claude/tools/state/agent-desktop"
agent-desktop status
fast-anything doctor
```

npm 12 blocks install scripts until they are approved. agent-desktop's postinstall downloads its native binary from the project's GitHub release and checks its digest; it is approved in `package.json` (`allowScripts`), and the sync script re-approves it after each update.
