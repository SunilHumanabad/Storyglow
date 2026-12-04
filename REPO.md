# Storyglow: Repository

Last updated: 2026-12-04

| Item | Value |
|---|---|
| GitHub username (owner) | `SunilHumanabad` |
| Repository | [SunilHumanabad/Storyglow](https://github.com/SunilHumanabad/Storyglow) |
| Description | Every frame holds a story. |
| Visibility | Public |
| Clone (HTTPS) | `https://github.com/SunilHumanabad/Storyglow.git` |
| Clone (SSH) | `git@github.com:SunilHumanabad/Storyglow.git` |
| Default branch | `main` |
| Created | 2026-12-04 |
| Local folder | Git repository on `main`, tracking `origin/main`. First pushed 2026-12-04 |

## Deployment

| Item | Value |
|---|---|
| Host | Vercel, Hobby plan, connected to this repository |
| Production | https://storyglow-zeta.vercel.app (deploys `main`; also the QR domain, so never rename the Vercel project) |
| Previews | Every other pushed branch gets its own HTTPS URL, listed in Vercel and on the branch's commits in GitHub |

## Access

The GitHub CLI on this machine has two accounts. `SunilHumanabad` (active, admin on this repository) is the one that pushes; git gets its credentials through `gh auth git-credential`. The other account, `Unplex-Web`, can read but not push. If a push is refused, check `gh auth status` and run `gh auth switch` to make `SunilHumanabad` active.

## GitHub quick setup

As GitHub shows it for this repository.

**Create a new repository on the command line:**

```sh
echo "# Storyglow" >> README.md
git init
git add README.md
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/SunilHumanabad/Storyglow.git
git push -u origin main
```

**Push an existing repository from the command line:**

```sh
git remote add origin https://github.com/SunilHumanabad/Storyglow.git
git branch -M main
git push -u origin main
```

## First push from this folder

This folder already has files, so use the "existing repository" path after a first commit:

```sh
git init
git add .
git status          # check nothing secret is staged
git commit -m "Project setup: Claude tooling, docs, PRD v0.1"
git branch -M main
git remote add origin https://github.com/SunilHumanabad/Storyglow.git
git push -u origin main
```

The repository is public, so everything committed is visible to anyone. `.gitignore` keeps out `.env` files, `.claude/settings.local.json`, the local CLIs in `.claude/tools/node_modules/`, agent-desktop's state, and the impeccable engine binary. Recreate those after cloning with `.claude/tools/sync-skills.sh`.

The vendored skills in `.claude/skills/` are MIT or Apache-2.0 licensed. Their license and NOTICE files are kept in `.claude/references/licenses/` so the repository may redistribute them.

## Conventions

| Item | Rule |
|---|---|
| Branches | `main` stays deployable; other naming TBD |
| Commits | TBD |
| Pull requests | TBD |
| Releases and tags | TBD |

Agree these before a second contributor joins, and record them here.
