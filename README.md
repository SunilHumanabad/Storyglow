# Storyglow

**Every frame holds a story.**

Storyglow turns printed photo frames into interactive AR memories. A creator links a YouTube video, 3D text and interactive elements to a frame through a QR code. Anyone who scans the code opens the experience in their phone's browser, with no app to install, and sees the content anchored to the frame.

Status: early development. The app is a fresh Next.js scaffold; the first milestone is an AR feasibility spike.

## Run it

Needs Node.js 20.9 or newer.

```sh
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint
```

Phones only allow camera access over HTTPS, so test AR on a phone through a Vercel preview deployment.

## Docs

| File | What |
|---|---|
| [PRD.md](PRD.md) | Product requirements and decisions |
| [PLAN.md](PLAN.md) | Roadmap and status |
| [DESIGN.md](DESIGN.md) | Design system |
| [API.md](API.md) | API |
| [DATABASE.md](DATABASE.md) | Data model |
| [AGENTS.md](AGENTS.md) | Instructions for coding agents |
| [MCP.md](MCP.md) | MCP servers |
| [REPO.md](REPO.md) | Repository details and conventions |
| [.claude/architecture/](.claude/architecture/) | Architecture overview and decision records |

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. Hosted on Vercel at https://storyglow-zeta.vercel.app.
