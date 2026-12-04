# Which skill to use

Several installed skills overlap. Pick by task:

| Task | Use | Notes |
|---|---|---|
| Design a new page, site or screen from scratch | `hallmark` | Never on an existing design unless the user names Hallmark |
| Critique, audit, polish, animate or redesign existing UI; write DESIGN.md | `impeccable` | Its hooks check UI edits automatically |
| Look up styles, palettes, font pairings, stack-specific UI rules | `ui-ux-pro-max` | The bundle also has `design`, `design-system`, `ui-styling`, `brand`, `banner-design`, `slides` |
| Diagram the system from code: architecture, flow, sequence, ERD, state; one-page explainers | `archify` | `archify-pr` explains a branch or PR visually |
| Editorial or branded diagrams (54 types); import draw.io, Mermaid, Excalidraw, PlantUML | `diagram-design` | Its commands are in `.claude/commands/diagram-design/` |
| Questions about how the codebase fits together | `graphify` | Build the graph with `/graphify` once code exists |
| Idea → plan → build → review → captured learning | `ce-brainstorm` → `ce-plan` → `ce-work` → `ce-code-review` → `ce-compound` | `ce-help` names the next step; `lfg` runs the whole chain hands-off |
| Debug a failure | `ce-debug` | |
| Keep changes minimal | `ponytail` (always on, via rule) | `ponytail-review`, `ponytail-audit`, `ponytail-debt` for reviews |
| Drive a desktop app's GUI | `agent-desktop` | Linux setup and troubleshooting: `agent-desktop-linux` |
| Make a slow app faster by porting hot functions to Rust | `fast-anything` (`/fast`) | Scanning works now; porting needs Rust (rustup) |
| Penetration-test Storyglow's own deployment | PentAGI (`.claude/tools/pentagi/`) | Only against systems the user owns or has written permission to test |

Save diagrams to `.claude/architecture/diagrams/` unless the user names another place.

`DESIGN.md` at the project root is the one design source for impeccable, hallmark and ui-ux-pro-max. Whichever skill changes the design updates that file.
