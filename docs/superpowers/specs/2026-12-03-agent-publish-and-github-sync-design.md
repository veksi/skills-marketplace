# Agent publish and GitHub-synced skills — Design

Status: draft for approval
Date: 2026-12-03
Updated 2026-12-03: design batch 4 review. Admins share Sync now and Stop syncing with the owner, Stop syncing can be undone with Resume syncing, and `/publish` asks which kind of skill comes first.
Extends: [PRD](../../specs/prd.md), [tech spec](../../specs/tech-spec.md), [design brief](../../design/brief.md).
Precedence: this design is now part of the PRD, tech spec and brief (see the [superseded plan](../plans/2026-12-03-agent-publish-and-github-sync-docs.md)). Build from those documents. Where this document disagrees with them, the PRD and tech spec win.

## 1. Intent

Two additions to the v1 skills marketplace, both about keeping skills current with less effort.

1. **Agent publish.** An author who changed a skill locally can say to their agent, in chat, "publish the new version of `figma-diff`", and the new version goes live without opening the website.
2. **GitHub-synced skills.** Any employee can add a skill that lives in a public GitHub repository (for example a folder in [mattpocock/skills](https://github.com/mattpocock/skills)). The marketplace keeps a copy, checks upstream daily, and publishes a new version when the author changes it. Employees install and update it exactly like an internal skill.

Why: authors should not need a context switch to ship an update, and good public skills people already use should be findable and kept fresh in the same place as internal ones.

## 2. Goals, non-goals, anti-goals

Goals

- A new version of an existing skill can be published from any agent that can run a shell command, with the same checks and the same result as the web form.
- A public GitHub skill folder can be added to the catalog in one visit and then follows upstream without anyone touching it.
- Installers see no difference: same install panel, same `/dl` URLs, same `npx skills update -g`.

Non-goals (this phase)

- Publishing a **new** skill name from chat. First publish stays on the web (tags, usage notes, name check happen once).
- Private GitHub repositories, GitLab, or other git hosts.
- Hooks, MCP servers, plugins or other tool types (deferred to a later phase).
- An MCP server for publishing.
- Notifications (email, chat) when a sync is blocked or a new version lands.

Anti-goals (would be a failure even if it works)

- The CLI or the `publish-skill` skill makes it easy for the agent to confirm "no credentials or confidential data" without asking the author. The confirmation is an attestation, like the web checkbox; the agent instructions require asking, and the blocking secret scanner stays the enforced control (decided: soft control, no per-publish browser approval).
- Upstream content reaches Infinum laptops without passing the same scanners as internal skills.
- The install token (which leaks into `~/.agents/.skill-lock.json` and `skills list` output) can publish anything.

## 3. Constraints

- Pilot hosting is unchanged: Vercel Hobby (one cron run per day) and Supabase Free.
- The publish pipeline in tech spec §6 is the single path to a new version. Both features call it; neither reimplements it.
- `npx skills` names the installed folder from the frontmatter `name` (fact check, installer). The catalog name, the zip's top-level folder and the frontmatter `name` must stay equal.
- Upstream licenses must allow redistribution, and the license text must ship with the copy.

## 4. Approaches considered

### 4.1 Agent publish

| Approach | Trade-off | Decision |
| --- | --- | --- |
| **CLI with browser login**: `npx <app>/cli publish ./dir`, one-time `login` via the browser | Short-lived credential, nothing pasted into env or chat; zipping and checks reuse the web code, so errors match the site; usable without an agent. Cost: a package to build and serve | **Picked** |
| Personal publish key in an env var + `/publish.md` playbook, agent zips and `curl`s | Cheapest. Long-lived secret readable by any agent or skill on the machine; each agent zips differently | Rejected |
| MCP server with a `publish_skill` tool | Native tool call, but a folder in tool arguments is clumsy and MCP OAuth is a separate auth surface | Rejected |

### 4.2 GitHub skills

| Approach | Trade-off | Decision |
| --- | --- | --- |
| **Synced copy**: daily check, re-run publish checks, new version on change | Same install/update path, scanners run, unpublish is a kill switch, downloads counted. Updates land up to a day late | **Picked** |
| Live link: install straight from GitHub | Fully automatic, but upstream changes skip all checks and unpublishing here can't stop updates | Rejected |
| Synced copy with admin approval per change | Safest, but manual and contradicts the "no review queue" decision | Rejected |

Who can add a GitHub skill: **any employee** (picked over admins only). They become its owner ("curator").

## 5. Agent publish — design

### 5.1 Pieces

1. **CLI package** `infinum-skills` (my call on the name), served by the app as a tarball at a public route, run with `npx -y https://<app>/cli/infinum-skills.tgz <command>`. Public because it contains no secrets; it is built from the same repo so its validators are the shared Zod/frontmatter module from tech spec §6.1.
2. **Device login** between CLI and app.
3. **Publish tokens**: a new credential type, separate from install tokens.
4. **`publish-skill` skill**: published in the marketplace itself, installed like any skill. It teaches the agent when and how to run the CLI.
5. **UI**: a `/cli/activate` page and a "CLI sessions" section on `/me`.

### 5.2 CLI commands

| Command | Behavior |
| --- | --- |
| `login` | Starts device login (§5.3), stores the token in `~/.config/infinum-skills/credentials.json` with mode `0600` |
| `logout` | Revokes the token server-side and deletes the file |
| `whoami` | Prints the signed-in email and token expiry |
| `publish <dir> --changelog <text> --confirm-no-confidential [--json]` | Validates locally, zips like the web client (same skip list), uploads, prints result |

`publish` rules:

- `<dir>` holds `SKILL.md` at its root. Frontmatter `name` picks the target skill; it must already exist and be live (no new names this phase).
- `--changelog` is required, 1–500 characters (AC-PUB-9).
- `--confirm-no-confidential` is required; it is the CLI form of the AC-PUB-7 checkbox. Without it the CLI exits non-zero and prints the confirmation sentence.
- Local validation errors and warnings print before upload with file and line, like the web pre-check (AC-PUB-11).
- `--json` prints one machine-readable object: `{ ok, name, version, url, warnings[], errors[] }`. Exit code 0 on success, 1 on validation or server rejection, 2 on auth problems ("run login").
- Never prints the token.

### 5.3 Device login

1. CLI calls `POST /api/cli/device` → `{ device_code, user_code (8 chars, e.g. ABCD-EFGH), verification_url, interval, expires_in: 600 }`.
2. CLI opens `<app>/cli/activate?code=ABCD-EFGH` in the browser and prints the URL and code (for remote shells).
3. `/cli/activate` (member session required, normal proxy redirect to `/login` if signed out) shows: the code, the machine hostname the CLI sent, and "Allow the Infinum Skills CLI on <hostname> to publish new versions of skills you own or maintain?" with Allow / Deny.
4. CLI polls `POST /api/cli/token` with `device_code` every `interval` seconds until approved, denied or expired.
5. On approval the server issues a publish token.

### 5.4 Publish tokens

- 32 random bytes, base64url, sent as `Authorization: Bearer`. Stored **hashed** (SHA-256); only the CLI ever sees the plain value.
- Scope: publish new versions only (`mode = version`). Cannot download, star, edit settings or publish new names.
- Expire 30 days after issue (my call). Revoked on `logout`, from `/me`, when the member is disabled, or when the member has not signed in on the web for 90 days (same rule as install tokens, AC-TOK-3).
- Multiple active tokens per member (one per machine), each labelled with hostname and last-used time.
- Accepted only by `POST /api/publish` and `POST /api/cli/*`. Bearer-authenticated requests skip the `Origin` check (they carry no cookies); cookie-authenticated requests never accept a bearer token.
- Same rate limit as the web form: 20 publishes per user per hour.
- Audit log: `cli_login`, `cli_token_revoke`; `version` entries record `channel: web | cli | sync`.

### 5.5 `publish-skill` skill

Instructions for the agent, in order:

1. Find the skill folder the user means (the author's working folder, not the installed copy under `~/.agents/skills` or `~/.claude/skills`; if only an installed copy exists, say so and stop).
2. Run `whoami`; if not signed in, run `login` and tell the user to approve in the browser.
3. Draft a changelog from what changed (git diff if the folder is in a repo, otherwise a file comparison against the installed copy if present) and show it to the user for edit or approval.
4. Ask the user, verbatim: "Does this skill contain no credentials, customer data, or confidential figures?" Pass `--confirm-no-confidential` only after an explicit yes. Never infer it.
5. Run `publish ... --json`. Report the new version, the skill URL, and every warning. On errors, show them with file and line and offer to fix.

### 5.6 Server changes

- `POST /api/publish` accepts either a session (web) or a publish bearer token (CLI). Everything after authentication is the existing pipeline (tech spec §6.2–§6.7), unchanged.
- New tables: `cli_device_requests` (device_code hash, user_code, hostname, status, user_id, expires_at) and `publish_tokens` (token hash, user_id, hostname, created_at, expires_at, last_used_at, revoked_at). No client RLS access; server code only.
- `/cli/infinum-skills.tgz` and `/api/cli/device`, `/api/cli/token` are excluded from the proxy's session redirect.

## 6. GitHub-synced skills — design

### 6.1 Adding one

New page `/publish/github`. `/publish` first asks "What are you publishing?": "Your own skill" (made at Infinum, uploaded by its author) or "Public skill from GitHub" (made by someone else, kept in step with upstream), which opens this page.

1. Paste a URL: a repo (`https://github.com/mattpocock/skills`) or a folder (`…/tree/main/skills/engineering/tdd`).
2. The server reads the repo's default branch tree and lists every folder with a `SKILL.md` (name, description, path). For a folder URL, only that one. Folders under a path segment named `in-progress`, `draft`, `wip` or `experimental` are listed but unchecked and labelled "marked unfinished upstream" (my call).
3. The employee checks one or more skills, adds tags (same chip input) and optional usage notes that apply to all checked skills, ticks the confidentiality confirmation, and submits.
4. Each checked skill goes through the normal publish pipeline as a new skill (version 1), with `channel: sync`. Each succeeds or fails on its own; the result screen lists both.

Requirements checked at add time:

- Repository is public and on `github.com`.
- The skill's license allows redistribution (decided). The skill's license is, in order:
  1. a license file inside the skill folder (`LICENSE`, `LICENSE.txt`, `LICENSE.md`, `COPYING`);
  2. otherwise the repository's license as detected by GitHub.

  The license text is classified as an SPDX id (for example with GitHub's license detection on the repo, and a text match such as `licensee`-style fingerprints for folder files; the method is left to the builder). Allowed: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0, CC-BY-4.0, Unlicense, 0BSD (my call on the list). Anything else, including unrecognised or "all rights reserved" text, refuses the add with the reason named. Example: in `anthropics/skills` (no repo license) each folder's `LICENSE.txt` decides, so permissive ones are accepted and proprietary ones such as `docx` are refused.
- Frontmatter `name` is free in the catalog. If taken, the add fails with "Name is taken" (AC-PUB-8). No renaming (my call: rewriting `name` would break skills that refer to each other by name).

### 6.2 What is stored

- New table `skill_sources` (one row per synced skill): `skill_id`, `repo` (`owner/name`), `ref` (default branch name at add time), `path`, `license_spdx`, `last_tree_sha`, `last_commit_sha`, `last_checked_at`, `status` (`ok`, `blocked`, `source_missing`, `license_changed`, `owner_inactive`), `status_detail`, `sync_now_count` and `sync_now_day` (the Sync now limit), `stopped_at` (set by Stop syncing, cleared by Resume syncing).
- `skills` gains `source` (`internal` or `github`).
- The served zip contains the skill folder's files **plus**, when the folder has no license file of its own, the repository's license file copied as `LICENSE` at the skill root.
- Only the skill folder is copied. A `SKILL.md` that links to files outside its folder gets a new warning "references files outside the skill folder" listing the paths (relative links that resolve outside the folder).

### 6.3 Daily sync

Runs inside the existing `/api/cron/daily` (tech spec §11), after keep-alive and purge.

For each live synced skill that is not stopped:

0. If the owner is disabled, set `status = owner_inactive` and skip; syncs never publish under a disabled member. Re-enabling the owner, or an admin transfer (AC-OWN-2) to an active member, clears it and the next run syncs normally (my call).
1. Read the folder's tree SHA on the tracked branch (one GitHub API call per repo with a recursive tree, cached per run). If it equals `last_tree_sha`, record `last_checked_at` and stop.
2. Download the folder's files at that commit, re-check the license, and run the publish pipeline in `mode = version` with changelog `Synced from <owner/repo>@<short sha>: <subject of the latest commit touching the folder>` (truncated to 500 characters) and publisher = the owner.
3. Success → new version, `status = ok`. Blocking finding or validation error → no new version, `status = blocked` with the reason; the skill stays on its last good version. Folder or repo gone → `source_missing`. License no longer allowed → `license_changed`, no new version.
4. Next run retries blocked skills only when upstream has changed again.

Order of work: oldest `last_checked_at` first, and stop starting new skills when the run nears the function time limit; the rest wait for tomorrow (my call; keeps the job inside Hobby limits). A `GITHUB_TOKEN` (read-only, public repos) avoids the anonymous 60 requests/hour limit.

### 6.4 Rules that differ from internal skills

| Rule | Internal | GitHub-synced |
| --- | --- | --- |
| Who creates versions | Owner, maintainers (web or CLI) | Only the sync. "Publish new version" is hidden; the CLI refuses with "This skill is synced from GitHub" |
| Unknown frontmatter keys (AC-PUB-4) | Block | **Warning** (my call: upstream authors target other agents; blocking would stall syncs over harmless keys) |
| Secrets and other blocking scanners | Block | Block (sync stops, status `blocked`) |
| Confidentiality confirmation | Every publish | Once, by the curator at add time |
| Owner actions | Tags, notes, maintainers, unpublish | Same, plus **Sync now** (runs steps 1–3 for this skill; 5 per skill per day, shared with admins), **Stop syncing** (turns it into an internal skill that its owner and maintainers update via web or CLI; the source stays on record) and **Resume syncing** (follows the source again; the next upstream change becomes a new version on top of any published meanwhile). Admins can run all three |
| Version history row | Publisher + changelog | Also links the upstream commit |

### 6.5 UI

- Skill card: small "GitHub" badge with the repo name.
- Skill page header: "Synced from [owner/repo](link) · <license>" and sync status: "Checked <relative time>" or an amber callout for `blocked` / `source_missing` / `license_changed` / `owner_inactive` with the reason and, for the owner and admins, Sync now. On `owner_inactive` admins get Transfer ownership instead.
- `/publish/github`: steps in §6.1, with states for loading the repo, no skills found, license not allowed, private or missing repo, partial success.
- Admin audit log shows `channel` for every version.

## 7. Changes to existing documents (for the plan)

- PRD: scope items 11 (agent publish) and 12 (GitHub-synced skills); new acceptance criteria groups AC-CLI-* and AC-SYNC-* derived from §5 and §6; non-goals gain the items in §2; risks: upstream compromise (mitigated by scanners, Sync now/Stop syncing, unpublish), publish token theft (hashed, scoped, 30-day expiry, revocable).
- Tech spec: routes (`/cli/activate`, `/cli/infinum-skills.tgz`, `/api/cli/*`, `/publish/github`), data model (§5.6, §6.2), auth (§5.4), cron (§6.3), config (`GITHUB_TOKEN`), testing (CLI end-to-end against local app, sync against a fixture repo), milestones (agent publish after M1; GitHub sync after M5).
- Design brief: new screens `/cli/activate`, `/publish/github`; `/me` CLI sessions; skill card and page source badge and sync status; mocks for these in a later batch.

## 8. Left to the builder

- How the CLI is bundled (single-file build is fine) and how `npx` caches the tarball between runs.
- Exact GitHub API calls (trees vs contents vs tarball) as long as change detection uses the folder tree SHA.
- Polling interval and backoff details for device login within the stated bounds.
- How the license file is located when a repo has several.
- Wording of CLI output, apart from the confirmation sentence and the error/exit-code contract in §5.2.
- Proxy rules so bearer-authenticated `/api/publish` requests are not redirected to `/login`.
- Folder URLs pointing at a non-default branch: track that branch.
- Rate limits for adding many GitHub skills at once and for Sync now beyond the stated 5 per skill per day.
