# Storyglow

**Every frame holds a story.**

Storyglow turns printed photo frames into interactive AR memories. A creator links a YouTube video, 3D text and interactive elements to a frame through a QR code. Anyone who scans the code opens the experience in their phone's browser, with no app to install, and sees the content anchored to the frame.

Status: early development. The viewer works: a frame's QR code opens `/x/<code>`, which tracks the photo and pins the video and 3D text to it. Creators sign up at `/signup`, build an experience in the studio's scene editor (mouse or touch), try it in AR, publish it and print its QR code. Two demo experiences have printable test sheets at `/print/<code>`.

## Run it

Needs Node.js 20.9 or newer. Copy `.env.example` to `.env.local` and set `BETTER_AUTH_SECRET`; the database is a local SQLite file.

```sh
npm install
npm run build    # applies the database migrations, then builds
npm run dev      # http://localhost:3000
npm run lint
npm test         # unit tests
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

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, SQLite (Turso when deployed) through Drizzle, Better Auth. Hosted on Vercel at https://storyglow-zeta.vercel.app.
