# PentAGI

[vxcontrol/pentagi](https://github.com/vxcontrol/pentagi): autonomous AI agents for penetration testing, run as a Docker compose stack.

Use it only against systems you own or have written permission to test, such as Storyglow's own staging deployment.

## Files

| File | Source |
|---|---|
| `docker-compose.yml` | Upstream `docker-compose.yml` |
| `.env.example` | Upstream `.env.example` |
| `example.*.provider.yml` | Upstream provider configs. The compose file mounts all three, so they must exist |

`.env` holds your API keys. It is gitignored; never commit it.

## Setup

1. Install Docker Engine with the compose plugin (or Podman). This machine has neither yet. PentAGI needs at least 2 vCPU, 4 GB RAM and 20 GB of disk.
2. Create your config:

   ```sh
   cd .claude/tools/pentagi
   cp .env.example .env
   ```

3. In `.env`, set at least one LLM provider key (for example `ANTHROPIC_API_KEY` or `OPEN_AI_KEY`) and change `COOKIE_SIGNING_SALT`.
4. Start it:

   ```sh
   docker compose up -d
   ```

5. Open <https://localhost:8443>. By default it listens on 127.0.0.1 only (`PENTAGI_LISTEN_IP`, `PENTAGI_LISTEN_PORT`).

Optional stacks for observability, Langfuse and the Graphiti knowledge graph are in the upstream repo (`docker-compose-*.yml`). The upstream README covers the interactive installer and every setting.

## Update

`.claude/tools/sync-skills.sh` re-downloads these files from upstream `main`. It never touches `.env`. Then run `docker compose pull && docker compose up -d`.
