# Agent publish and GitHub sync — Spec integration Implementation Plan

> **Superseded (2026-12-03).** This plan is done. Its copy-ready text predates the design batch 4 review: AC-SYNC-7 now lets admins Sync now, Stop syncing and Resume syncing, and Publish starts with a source choice instead of an "Add from GitHub" link. Use the PRD, tech spec and brief, not the text below.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fold the approved agent-publish and GitHub-sync design into the PRD, tech spec and design brief, so the milestones that build them have testable acceptance criteria, routes, tables and screens.

**Architecture:** Documentation only. No app code exists yet (M0–M1 are unbuilt), so code plans for these features are written when their milestones (M1b, M5b below) start. Each task edits one document; cross-references use the AC IDs fixed in Task 1.

**Tech Stack:** Markdown. Existing docs style: plain sentences, tables for enumerable facts, AC IDs in bold.

**Spec:** `docs/superpowers/specs/2026-12-03-agent-publish-and-github-sync-design.md` (cited below as "design §N").

## Global Constraints

- Where the design and existing docs disagree, the design wins.
- Do not reopen decisions in the design: CLI with device login; soft confirmation; synced copy; any employee curates; folder license first; updates only from chat.
- AC IDs added: `AC-CLI-1`–`AC-CLI-7`, `AC-SYNC-1`–`AC-SYNC-8`. Use these exact IDs everywhere.
- Keep each doc's status line as "draft for review" and add "Updated 2026-12-03: agent publish, GitHub sync" under it.
- Copy fixed by the design is quoted verbatim: the confirmation question "Does this skill contain no credentials, customer data, or confidential figures?", the CLI refusal "This skill is synced from GitHub", the version changelog format `Synced from <owner/repo>@<short sha>: <commit subject>`.
- Don't edit `docs/design/canvas/` or `docs/design/mocks/`; mocks for the new screens are a later batch.

## Review Focus

- A publish token presented to `/dl`, star, settings or admin routes must be rejected (design §5.4) — Task 1 AC-CLI-5 and Task 2 §12 row must both say so.
- A curator who is disabled: syncing pauses with `owner_inactive` and resumes after admin transfer — Task 1 AC-SYNC-5 and Task 3 skill-page callout.
- An upstream folder that was fine and later adds a secret: no new version, last good version stays installable — Task 1 AC-SYNC-5.
- A synced skill name that collides with an internal skill: add fails "Name is taken", no rename — Task 1 AC-SYNC-3.
- CLI run against an installed copy (`~/.agents/skills/...`) instead of the author's folder: the `publish-skill` instructions stop and say so — Task 1 AC-CLI-7.

---

### Task 1: PRD

**Files:**
- Modify: `docs/specs/prd.md` (Goal, Scope — v1, Non-goals — v1, Roles and permissions, Acceptance criteria, Risks, Open items)

**Interfaces:**
- Produces: AC IDs and their one-line meanings, referenced by Tasks 2 and 3.

- [ ] **Step 1: Scope and non-goals**

Add to "Scope — v1":
`11. Agent publish: a CLI with browser login, run by the author's agent, publishes a new version of an existing skill.`
`12. GitHub-synced skills: any member adds skills from a public GitHub repository; a daily job publishes upstream changes after the normal checks.`

Edit Non-goals: keep "Git repository as storage"; add "Publishing a new skill name from chat or the CLI", "Private GitHub repositories and other git hosts", "Tool types other than skills (hooks, MCP servers, plugins)", "Notifications when a sync is blocked". Remove nothing else.

- [ ] **Step 2: Roles table**

Add rows: "Publish a new version from the CLI" (Maintainer ✓, Owner ✓); "Add a skill from GitHub" (all four ✓); "Sync now, Stop syncing" (Owner ✓). Add a sentence under the table: "Synced skills get new versions only from the sync; owners and maintainers cannot publish versions to them."

- [ ] **Step 3: Acceptance criteria — new section "### Agent publish (CLI)"**

Each a single testable sentence derived from design §5:
- **AC-CLI-1** `login` opens `/cli/activate?code=…`; after Allow, `whoami` prints the member's email. Deny or 10-minute expiry exits with code 2 and issues no token.
- **AC-CLI-2** `publish <dir> --changelog <text> --confirm-no-confidential` by an owner or maintainer creates version N+1 with the same checks, warnings and zip SHA-256 as a web publish of the same files; the audit log records `channel: cli`.
- **AC-CLI-3** Missing `--confirm-no-confidential` or a changelog outside 1–500 characters exits with code 1 and uploads nothing.
- **AC-CLI-4** A frontmatter `name` with no live skill is refused with a message to publish new skills on the web; a caller who is not owner or maintainer is refused; a synced skill is refused with "This skill is synced from GitHub".
- **AC-CLI-5** Publish tokens are stored hashed, work only on `POST /api/publish`, expire 30 days after issue, and stop working on `logout`, revoke from `/me`, member disable, or 90 days without web sign-in. `/dl`, star, settings and admin routes reject them.
- **AC-CLI-6** `--json` prints `{ ok, name, version, url, warnings[], errors[] }`; exit codes are 0 success, 1 validation or server rejection, 2 auth. No output ever contains the token.
- **AC-CLI-7** A `publish-skill` skill is live in the catalog. Its instructions: refuse to publish from an installed copy, show the drafted changelog for approval, ask "Does this skill contain no credentials, customer data, or confidential figures?" and pass `--confirm-no-confidential` only after an explicit yes, and report version, URL and every warning.

- [ ] **Step 4: Acceptance criteria — new section "### GitHub-synced skills"**

From design §6:
- **AC-SYNC-1** `/publish/github` accepts a public `github.com` repo URL or folder URL and lists every folder with a `SKILL.md`; folders under `in-progress`, `draft`, `wip` or `experimental` are listed unchecked with "marked unfinished upstream". Private or missing repos show an error.
- **AC-SYNC-2** The license is the skill folder's license file if present, else the repository license. Only MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0, CC-BY-4.0, Unlicense and 0BSD are accepted; anything else refuses that skill with the license named.
- **AC-SYNC-3** Each checked skill is published as version 1 through the normal checks with `channel: sync`; each succeeds or fails on its own and the result lists both. A taken name fails with "Name is taken"; there is no rename.
- **AC-SYNC-4** The served zip includes the repository license as `LICENSE` when the folder has none. A `SKILL.md` linking to files outside its folder shows the warning "references files outside the skill folder" with the paths.
- **AC-SYNC-5** The daily job creates a new version only when the folder's tree SHA changed and the checks pass, with changelog `Synced from <owner/repo>@<short sha>: <commit subject>`. Otherwise the last good version stays live and the status becomes `blocked`, `source_missing`, `license_changed` or `owner_inactive` (owner disabled; cleared by admin transfer).
- **AC-SYNC-6** On a synced skill, "Publish new version" is hidden; unknown frontmatter keys are warnings, not errors; secrets still block.
- **AC-SYNC-7** The owner can Sync now (5 per skill per UTC day) and Stop syncing; after Stop syncing the skill behaves like an internal one.
- **AC-SYNC-8** Cards show a GitHub badge with the repo; the skill page shows "Synced from <owner/repo> · <license>", the last check time or a status callout, and version rows link the upstream commit.

Edit **AC-PUB-4** by appending: "For synced skills, unknown keys are warnings (AC-SYNC-6)."

- [ ] **Step 5: Risks and open items**

Add risks rows: "Compromised or careless upstream repository" → "Same scanners as internal skills, last good version kept on failure, Sync now / Stop syncing, unpublish"; "Publish token stolen from a laptop" → "Hashed at rest, publish-only, 30-day expiry, revocable per machine on `/me`". Add open item: "Allowed license list (AC-SYNC-2) needs a legal glance before launch."

- [ ] **Step 6: Verify and commit**

Run: `rg -o 'AC-(CLI|SYNC)-[0-9]+' docs/specs/prd.md | sort -u | wc -l`
Expected: `15`

```bash
git add docs/specs/prd.md
git commit -m "docs(prd): add agent publish and GitHub-synced skills"
```

---

### Task 2: Tech spec

**Files:**
- Modify: `docs/specs/tech-spec.md` (§3 Routes, §4 Data model, §4.1 RLS, §5 new §5.4, §6.3, §6.4, §10, §11, §12, §14, §15, §16)

**Interfaces:**
- Consumes: AC IDs from Task 1.
- Produces: route paths, table and column names, env var `GITHUB_TOKEN`, milestones M1b and M5b — used by Task 3 and by future code plans.

- [ ] **Step 1: §3 Routes**

Add rows: `/cli/activate` (member; approve a CLI login), `/cli/infinum-skills.tgz` (public; CLI package), `/api/cli/device` and `/api/cli/token` (public, rate-limited; device login), `/api/cli/logout` (publish token), `/api/me/cli-tokens/[id]` DELETE (member; revoke), `/publish/github` (member), `/api/github/preview` POST (member; list skills in a repo), `/api/github/add` POST (member), `/api/skills/[name]/sync` POST (owner; Sync now), `/api/skills/[name]/sync/stop` POST (owner). Change `/api/publish` auth to "member session or publish token". Extend the proxy exclusion list with `/cli/infinum-skills.tgz`, `/api/cli/*`, and `/api/publish` requests carrying `Authorization: Bearer`.

- [ ] **Step 2: §4 Data model**

Add SQL for, with columns exactly as design §5.6 and §6.2:
- `cli_device_requests` (`device_code_hash text pk`, `user_code text unique`, `hostname text`, `status text check in ('pending','approved','denied')`, `user_id uuid null references members`, `expires_at timestamptz`, `created_at`).
- `publish_tokens` (`id uuid pk`, `token_hash text unique`, `user_id uuid references members on delete cascade`, `hostname text`, `created_at`, `expires_at`, `last_used_at`, `revoked_at`).
- `skill_sources` (`skill_id uuid pk references skills on delete cascade`, `repo`, `ref`, `path`, `license_spdx`, `last_tree_sha`, `last_commit_sha`, `last_checked_at`, `status text check in ('ok','blocked','source_missing','license_changed','owner_inactive')`, `status_detail text`, `sync_now_count int`, `sync_now_day date`).
- `skills.source text not null default 'internal' check in ('internal','github')`.
- `skill_versions.channel text not null check in ('web','cli','sync')` and `skill_versions.source_commit text null`.
- `audit_log` action list gains `cli_login`, `cli_token_revoke`, `sync`, `sync_blocked`, `sync_stop`, `github_add`.

§4.1 RLS: `skill_sources` select for `is_member()` when parent skill is live; `cli_device_requests`, `publish_tokens` none.

- [ ] **Step 3: §5.4 Publish tokens (new subsection)**

Device flow and token rules from design §5.3–§5.4, referencing AC-CLI-1 and AC-CLI-5. State: bearer requests skip the `Origin` check; cookie requests never read `Authorization`.

- [ ] **Step 4: §6 publish pipeline**

§6.3: add "For `channel = sync`, unknown keys are warnings (AC-SYNC-6)" and the scanner row "Outside reference | warn | relative Markdown link in `SKILL.md` resolving outside the skill root (synced skills)". §6.4: `mode = version` refuses `skills.source = 'github'` unless `channel = sync` (AC-CLI-4). §6.7: `publish_version` payload gains `channel` and `source_commit`.

- [ ] **Step 5: §10, §11, new §11.1 GitHub sync**

§10 table: add Sync now, Stop syncing, CLI token revoke. §11 cron: step 4 "GitHub sync (§11.1)". §11.1: design §6.1–§6.3 condensed — tree-SHA change detection, license order, status transitions, oldest-first with time budget, `GITHUB_TOKEN`.

- [ ] **Step 6: §12, §14, §15, §16**

§12 rows: "Stolen publish token", "Malicious upstream change". §14: `GITHUB_TOKEN` (server only; read-only public repos). §15 rows: "CLI end-to-end | Vitest spawning the built CLI against local app | AC-CLI-1–6"; "Sync | Vitest with a fixture GitHub API (recorded responses) | AC-SYNC-1–7". §16: add **M1b** "Agent publish: device login, publish tokens, CLI, `publish-skill` skill, `/me` CLI sessions | AC-CLI-1–7" after M1, and **M5b** "GitHub sync: add flow, daily sync, Sync now / Stop syncing, UI | AC-SYNC-1–8" after M5.

- [ ] **Step 7: Verify and commit**

Run: `rg -c 'AC-(CLI|SYNC)' docs/specs/tech-spec.md && rg -n 'M1b|M5b|GITHUB_TOKEN|skill_sources|publish_tokens' docs/specs/tech-spec.md`
Expected: non-zero count; each of the five terms appears at least once.

```bash
git add docs/specs/tech-spec.md
git commit -m "docs(tech-spec): add CLI publish tokens, GitHub sync, M1b/M5b"
```

---

### Task 3: Design brief

**Files:**
- Modify: `docs/design/brief.md` (§6 Components, §7 Screens, §8 Mock data, §10 Batches, §12 Decisions)

**Interfaces:**
- Consumes: AC IDs (Task 1), routes and statuses (Task 2).

- [ ] **Step 1: §7 edits to existing screens**

- §7.2 Catalog: skill card gains the GitHub badge (AC-SYNC-8).
- §7.3 Skill page: "Synced from <owner/repo> · <license>" line; amber status callout for `blocked`, `source_missing`, `license_changed`, `owner_inactive` with Sync now for the owner; header actions on synced skills hide "Publish new version"; version row shows the upstream commit link. New states: synced ok, synced blocked, owner inactive.
- §7.6 Publish: link "Add from GitHub" to `/publish/github`.
- §7.7 Settings (synced skill): Sync now (with remaining count) and Stop syncing with a confirm dialog explaining the skill freezes and future updates come only from its owner.
- §7.8 Me: "CLI sessions" list — hostname, created, last used, expires, Revoke; empty state explains `login` with the copyable command.

- [ ] **Step 2: §7 new screens**

- **§7.12 CLI activate `/cli/activate`** (AC-CLI-1): code shown large, hostname, the sentence "Allow the Infinum Skills CLI on <hostname> to publish new versions of skills you own or maintain?", Allow / Deny. States: pending, approved ("Return to your terminal"), denied, expired or unknown code.
- **§7.13 Add from GitHub `/publish/github`** (AC-SYNC-1–4): URL input → list of found skills with checkbox, name, description, path, license, per-row problems (license refused, name taken, unfinished upstream) → tags, usage notes, confidentiality checkbox → Add. States: empty, loading repo, no skills found, private or missing repo, all refused, partial success result, full success.

- [ ] **Step 3: §6, §8, §10, §12**

§6: add "Source badge" and "Sync status callout" rows. §8: add three synced mock skills from `mattpocock/skills` (`tdd`, `grill-me`, `handoff`), one `blocked`, one `owner_inactive`; one maintainer with two CLI sessions. §10: add "4. CLI activate, Add from GitHub, Me CLI sessions, synced variants of Catalog card, Skill page and Settings." §12: add a row "Agent publish & GitHub sync | See `docs/superpowers/specs/2026-12-03-agent-publish-and-github-sync-design.md`".

- [ ] **Step 4: Verify and commit**

Run: `rg -n '7\.12|7\.13|AC-SYNC|AC-CLI|Batch|4\. CLI activate' docs/design/brief.md`
Expected: both new screen headings, the batch 4 line, and at least one AC-CLI and AC-SYNC reference.

```bash
git add docs/design/brief.md
git commit -m "docs(brief): add CLI activate, Add from GitHub, synced skill states"
```
