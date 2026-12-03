# Skills Marketplace — PRD

Status: draft for review
Updated 2026-12-03: agent publish, GitHub sync ([design](../superpowers/specs/2026-12-03-agent-publish-and-github-sync-design.md))
Updated 2026-12-03: publish source choice, admin sync actions, resume syncing (design batch 4 review)
Date: 2026-12-03
Inputs: decision record confirmed 2026-12-03 (grilling Q1–Q57), [public skill marketplaces](../research/public-skill-marketplaces.md), [plan assumptions fact check](../research/plan-assumptions-fact-check.md)
Companion: [tech spec](./tech-spec.md)

## Problem

Employees build AI agent skills (folders with `SKILL.md`) for Claude Code, Cursor, claude.ai and other agents. Sharing happens in show-and-tell sessions or ad-hoc chat posts. There is no single place to find a skill, read what it does, see who owns it, or install it in one step, and no way to know a newer version exists.

## Goal

An internal web catalog where any employee signs in with the company Google account, publishes a skill, and any other employee finds it and leaves with it installed in one visit, without asking the author.

## Users

| User | Typical agent | What they need |
| --- | --- | --- |
| Developers (iOS, Android, frontend, backend) | Claude Code, Cursor, Codex, Gemini CLI, Copilot | Terminal command or agent prompt; updates |
| Designers | Cursor, Claude Desktop | Agent prompt or zip upload guide |
| PM, PO, management, HR | claude.ai, Claude Desktop, ChatGPT | Zip download plus upload guide; no terminal |
| Authors (any of the above) | — | Publish a folder or zip fast; see validation problems before going live |
| Admins (email allowlist) | — | Unpublish, restore, transfer, disable users, handle reports, see adoption |

## Pilot

- Runs on free tiers (Vercel Hobby, Supabase Free) until the team approves the tool. No end date and no pass/fail targets.
- Admin stats page shows adoption so the approval decision has data.
- On approval: move to paid plans or other hosting.

## Scope — v1

1. Google sign-in restricted to the company Workspace domain.
2. Publish a skill (folder or zip), with validation, automated checks, tags, usage notes and changelog.
3. Versioning: app-assigned integers, latest 10 kept, version history.
4. Catalog: search, tag filter, Starred filter, four sorts.
5. Skill page: metadata, rendered `SKILL.md`, file viewer, warnings and badges, version history.
6. Install: Agent prompt, CLI command and zip download, with per-user install tokens; guides for claude.ai, Claude Desktop and ChatGPT.
7. Ownership: owner plus up to 3 co-maintainers; admin transfer.
8. Stars, unique download counts.
9. Soft-delete unpublish with 30-day restore; report button; audit log.
10. Admin area: reports, audit log, unpublished skills, users, stats.
11. Agent publish: a CLI with browser login, run by the author's agent, publishes a new version of an existing skill.
12. GitHub-synced skills: any member adds skills from a public GitHub repository; a daily job publishes upstream changes after the normal checks.

## Non-goals — v1

- Public catalog, multiple companies, or a second Workspace domain configured through the UI.
- Review queue, drafts, or approval before go-live.
- Comments, reactions, email or chat notifications.
- Claude Code marketplace file, force-install, Cursor team-marketplace sync, Codex workspace import.
- Git repository as storage; Supabase Storage buckets.
- Install telemetry beyond counting zip downloads.
- Non-English UI.
- Publishing a new skill name from chat or the CLI.
- Private GitHub repositories and other git hosts.
- Tool types other than skills (hooks, MCP servers, plugins).
- An MCP server for publishing.
- Notifications when a sync is blocked or a new version lands.

## Roles and permissions

| Action | Any member | Maintainer | Owner | Admin |
| --- | --- | --- | --- | --- |
| Read catalog, skill pages, files | ✓ | ✓ | ✓ | ✓ |
| Download / install | ✓ | ✓ | ✓ | ✓ |
| Star, report | ✓ | ✓ | ✓ | ✓ |
| Publish a new skill name | ✓ | ✓ | ✓ | ✓ |
| Publish a new version | | ✓ | ✓ | |
| Publish a new version from the CLI | | ✓ | ✓ | |
| Add a skill from GitHub | ✓ | ✓ | ✓ | ✓ |
| Edit tags, usage notes, maintainers | | | ✓ | |
| Sync now, Stop syncing, Resume syncing | | | ✓ | ✓ |
| Unpublish | | | ✓ | ✓ (any skill) |
| Restore within 30 days, transfer owner, disable user, view reports, audit log, stats | | | | ✓ |

Synced skills get new versions only from the sync; owners and maintainers cannot publish versions to them.

## Acceptance criteria

Each criterion is testable. IDs are referenced by the tech spec and tests.

### Access

- **AC-AUTH-1** A Google account whose ID token `hd` claim is on the domain allowlist can sign in and lands on the catalog, or on the page that sent them to sign in (for example `/cli/activate?code=…`).
- **AC-AUTH-2** A personal Gmail account, or a Workspace account from another domain, is rejected at sign-up and sees an "Only <company> accounts can sign in" message. No user row and no member row are created. Verified by a manual test before launch.
- **AC-AUTH-3** Every page except `/login`, `/install.md` and `/cli/infinum-skills.tgz` redirects a signed-out visitor to `/login`. `/dl/...` is token-authenticated, not session-authenticated. `/api/cli/*` and bearer-authenticated `POST /api/publish` use publish tokens or the device flow, not the session. The one exception is `POST /api/cli/activate`, which the signed-in member sends from `/cli/activate`.
- **AC-AUTH-4** A user disabled by an admin is signed out on the next request, cannot sign in again, and their install token stops working.
- **AC-AUTH-5** An admin is any member whose email is in the `ADMIN_EMAILS` config. Admin pages return 404 for non-admins.

### Publish

- **AC-PUB-1** An author can publish by dropping a folder, choosing a folder, or choosing a `.zip`. The folder or zip may hold `SKILL.md` at its root or inside one top-level folder.
- **AC-PUB-2** Upload is rejected when the zip is over 2 MB, the unpacked files exceed 5 MB, there are more than 500 files, or any entry is a symlink, encrypted, absolute, contains `..`, or sits under `.git/` or `node_modules/`. `__MACOSX/`, `.DS_Store` and `Thumbs.db` are dropped silently.
- **AC-PUB-3** `SKILL.md` must start with YAML frontmatter. `name` must be 1–64 characters of lowercase letters, digits and hyphens, not starting or ending with a hyphen, without `--`. `description` must be 1–1024 characters. When the upload has a top-level folder, its name must equal `name`.
- **AC-PUB-4** Accepted frontmatter keys are the Agent Skills spec keys plus the documented Claude Code and Cursor keys listed in the tech spec. Any other key fails the publish with the key named in the error. For synced skills, unknown keys are warnings (AC-SYNC-6).
- **AC-PUB-5** A likely secret (private key block or a known token format) fails the publish and names the file and line.
- **AC-PUB-6** The form and the skill page show warnings, without blocking, for: hidden Unicode characters, `curl … | sh` or `wget … | sh`, `allowed-tools` containing `bash` or `shell`, a `hooks` frontmatter key, and a `SKILL.md` estimated over 5,000 tokens.
- **AC-PUB-7** Publish requires ticking "Contains no credentials, customer data, or confidential figures."
- **AC-PUB-8** A new name that already exists, including a soft-deleted skill inside its 30-day window, is rejected with "Name is taken".
- **AC-PUB-9** Publishing a new version requires being owner or maintainer and a changelog note of 1–500 characters.
- **AC-PUB-10** A failed publish stores nothing; the live version is unchanged.
- **AC-PUB-11** Validation errors appear on the form before upload when they can be checked in the browser, and again from the server.
- **AC-PUB-12** The form states that every signed-in employee can read the skill and that anyone holding an install URL can download it.

### Versions

- **AC-VER-1** The first publish of a name is version 1; each later publish adds 1. Authors never type a version.
- **AC-VER-2** Publishing version N deletes version N−10 and older. Their pinned URLs return 404.
- **AC-VER-3** The skill page lists every stored version with date, publisher, changelog note, and its pinned command.
- **AC-VER-4** The counter survives purge: a name purged at version 7 and later published again starts at version 8.

### Catalog

- **AC-CAT-1** The catalog lists live skills, 24 per page with infinite scroll: name, description (truncated to 2 lines), author, tags, star count, download count, latest version and its date.
- **AC-CAT-2** Text search matches name, description and author name or email, tolerating partial words (`figm` finds `figma-diff`).
- **AC-CAT-3** Tag filter lists every tag used by at least one live skill. Selecting tags keeps skills with any of them.
- **AC-CAT-4** Starred filter keeps skills the current user starred. Search, tags and Starred combine.
- **AC-CAT-5** Sorts: Recently updated (default), Newest, Most stars, Most downloads. Ties fall back to Recently updated.
- **AC-CAT-6** Search, filters and sort are reflected in the URL so a filtered view can be shared.

### Skill page

- **AC-PAGE-1** Shows name, description, owner (Google name and email), maintainers, tags, star count, download count, latest version and date, usage notes, warnings, badges, install tabs, file list and version history.
- **AC-PAGE-2** `SKILL.md` body and usage notes render as Markdown without raw HTML; scripts in Markdown cannot execute; remote images are shown as links.
- **AC-PAGE-3** Text files under 200 KB (any folder) open read-only with syntax highlighting. Binary files show path and size only.
- **AC-PAGE-4** "Won't upload to claude.ai" badge shows when vendor-only keys are present or `description` is over 200 characters.
- **AC-PAGE-5** Report button opens a form with a required reason (1–1000 characters).

### Install

- **AC-INS-1** Tabs: Agent prompt (default), Command, Download zip. The last tab picked is remembered per browser.
- **AC-INS-2** Agent prompt tab copies: `Follow https://<app>/install.md to install the skill "<name>" from https://<app>/dl/<name>/latest/<token>.zip`.
- **AC-INS-3** Command tab copies `npx skills add https://<app>/dl/<name>/latest/<token>.zip -g` followed by one `-a` per checked agent. Claude Code and Cursor are checked by default; Codex, Gemini CLI and GitHub Copilot are optional. No `-y`. The tab notes Node.js 22.20+ and that the command skips the agent's review step.
- **AC-INS-4** Download zip tab downloads the latest zip with the session, and links the claude.ai, Claude Desktop and ChatGPT guides.
- **AC-INS-5** Running the copied command on macOS installs the skill into `~/.agents/skills/<name>` and `~/.claude/skills/<name>`, with scripts that were executable still executable. Verified by an automated end-to-end test.
- **AC-INS-6** After a new version is published, `npx skills update -g` on a machine that installed via the latest URL updates the skill.
- **AC-INS-7** `/install.md` is reachable without sign-in and contains no token.
- **AC-INS-8** `/.well-known/agent-skills/index.json` and `/.well-known/skills/index.json` return 404, checked by a test.
- **AC-INS-9** Downloaded zips contain exactly one top-level folder named after the skill.

### Install tokens

- **AC-TOK-1** Each member has one active install token, created at first sign-in, shown only inside their own copy blocks.
- **AC-TOK-2** A member can rotate their token from their profile; old URLs stop working immediately.
- **AC-TOK-3** A token stops working when the member is disabled or has not signed in for 90 days; signing in again restores it.
- **AC-TOK-4** Invalid, revoked, or expired tokens and unknown skills or versions return 404 with no detail.

### Stars and downloads

- **AC-STAR-1** A member can star or unstar any live skill, including their own, from the list or the page. One star per member. The count updates immediately.
- **AC-DL-1** A download is counted at most once per member, per skill, per UTC day, across CLI, agent and web downloads.

### Ownership and lifecycle

- **AC-OWN-1** Owner can add or remove up to 3 maintainers by email of an existing member.
- **AC-OWN-2** Admin can transfer a skill to another member; the previous owner loses owner rights.
- **AC-LIFE-1** Unpublish (owner or admin) hides the skill from catalog and page and stops all downloads immediately.
- **AC-LIFE-2** An admin can restore an unpublished skill within 30 days, with its versions, stars, downloads and tags.
- **AC-LIFE-3** After 30 days the skill, its versions, files, stars and download history are deleted; the name becomes available.
- **AC-LIFE-4** Publish, new version, unpublish, restore, purge, transfer, maintainer change, tag change, user disable, and token rotation are written to the audit log with actor and time.

### Admin

- **AC-ADM-1** Reports list: skill, reporter, reason, date; admin can mark resolved.
- **AC-ADM-2** Audit log list with filter by skill name and actor.
- **AC-ADM-3** Unpublished list with days remaining and a Restore action.
- **AC-ADM-4** Users list with last sign-in and a Disable/Enable action.
- **AC-ADM-5** Stats: live skills, unique installers (all time and last 30 days), installs per week (last 12 weeks), skills per team tag, and the number of team tags with at least one live skill.

### Agent publish (CLI)

- **AC-CLI-1** `login` opens `/cli/activate?code=…`; after Allow, `whoami` prints the member's email. Deny or 10-minute expiry exits with code 2 and issues no token.
- **AC-CLI-2** `publish <dir> --changelog <text> --confirm-no-confidential` by an owner or maintainer creates version N+1 with the same checks, warnings and zip SHA-256 as a web publish of the same files; the audit log records `channel: cli`.
- **AC-CLI-3** Missing `--confirm-no-confidential` or a changelog outside 1–500 characters exits with code 1 and uploads nothing.
- **AC-CLI-4** A frontmatter `name` with no live skill is refused with a message to publish new skills on the web; a caller who is not owner or maintainer is refused; a synced skill is refused with "This skill is synced from GitHub".
- **AC-CLI-5** Publish tokens are stored hashed, work only on `POST /api/publish` and `/api/cli/*` (`logout`, `whoami`), expire 30 days after issue, and stop working on `logout`, revoke from `/me`, member disable, or 90 days without web sign-in. `/dl`, star, settings and admin routes reject them.
- **AC-CLI-6** `--json` prints `{ ok, name, version, url, warnings[], errors[] }`; exit codes are 0 success, 1 validation or server rejection, 2 auth. No output ever contains the token.
- **AC-CLI-7** A `publish-skill` skill is live in the catalog. Its instructions: refuse to publish from an installed copy (`~/.agents/skills`, `~/.claude/skills`), show the drafted changelog for approval, ask "Does this skill contain no credentials, customer data, or confidential figures?" and pass `--confirm-no-confidential` only after an explicit yes, and report version, URL and every warning.

### GitHub-synced skills

- **AC-SYNC-1** Publish starts with the choice "What are you publishing?": "Your own skill" (`/publish`, upload) or "Public skill from GitHub" (`/publish/github`), so in-house and synced skills go through separate flows. `/publish/github` accepts a public `github.com` repo URL or folder URL; a repo URL lists every folder with a `SKILL.md`, a folder URL lists only that folder; folders under `in-progress`, `draft`, `wip` or `experimental` are listed unchecked with "marked unfinished upstream". Private or missing repos show an error.
- **AC-SYNC-2** The license is the skill folder's license file if present, else the repository license. Only MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0, CC-BY-4.0, Unlicense and 0BSD are accepted; anything else refuses that skill with the license named.
- **AC-SYNC-3** Each checked skill is published as version 1 through the normal checks with `channel: sync`; each succeeds or fails on its own and the result lists both. A taken name fails with "Name is taken"; there is no rename.
- **AC-SYNC-4** The served zip includes the repository license as `LICENSE` when the folder has none. A `SKILL.md` linking to files outside its folder shows the warning "references files outside the skill folder" with the paths.
- **AC-SYNC-5** The daily job creates a new version only when the folder's tree SHA changed and the checks pass, with changelog `Synced from <owner/repo>@<short sha>: <commit subject>`; success sets the status to `ok`. Otherwise the last good version stays live and the status becomes `blocked`, `source_missing`, `license_changed` or `owner_inactive` (owner disabled; cleared once the owner is active again, by re-enable or admin transfer). A failed upstream change is not retried until the folder changes again or someone uses Sync now.
- **AC-SYNC-6** On a synced skill, "Publish new version" is hidden; unknown frontmatter keys are warnings, not errors; secrets still block.
- **AC-SYNC-7** The owner or an admin can Sync now (5 per skill per UTC day, shared between them), Stop syncing and Resume syncing. Sync now checks the current upstream folder, even a change that failed before. After Stop syncing the skill behaves like an internal one and keeps its GitHub source on record. Resume syncing follows the source again: the next upstream change is published as a new version through the normal checks, on top of any versions published while it was stopped.
- **AC-SYNC-8** Cards show a GitHub badge with the repo; the skill page shows "Synced from <owner/repo> · <license>", the last check time or a status callout, and version rows link the upstream commit.

### Operations

- **AC-OPS-1** A daily scheduled job keeps the Supabase project active and purges skills unpublished more than 30 days ago.
- **AC-OPS-2** A runbook documents the weekly `supabase db dump` export and project restore after a pause.

## Pilot metrics

Shown on the stats page (AC-ADM-5). No thresholds. Suggested reading for the approval meeting: growth of unique installers week over week, number of team tags with at least one live skill, and skills whose installers come from outside the author's team tag.

## Risks

| Risk | Impact | Mitigation in v1 |
| --- | --- | --- |
| Supabase Free pauses after 7 days of low activity | Every install URL fails | Daily job; owner gets pause warning email; restore runbook |
| Vercel Hobby is for personal, non-commercial use | Pilot may breach terms if it runs long | Move to paid plan at approval |
| Malicious or careless skill (no review queue) | Agent runs harmful instructions or scripts with the employee's privileges | Attribution, automated checks, file viewer, agent prompt that reviews before install, report button, fast unpublish |
| Install URL leaks (lock file, chat transcript, Slack) | Outsider downloads a skill | Per-user tokens, rotation, disable, 90-day expiry; confidentiality checkbox |
| `hd` claim not present in the Supabase hook payload | Domain gate fails open or blocks everyone | Launch-blocking manual test (AC-AUTH-2); fallback documented in tech spec |
| Skill name squatting | Good names taken by stale skills | Admin transfer and unpublish |
| Agents load duplicate skills (Cursor reads `~/.claude/skills`) | Same skill appears twice | Single command with one canonical copy plus symlink |
| Compromised or careless upstream repository | Harmful change reaches every installer of a synced skill | Same scanners as internal skills, last good version kept on failure, Sync now / Stop syncing, unpublish |
| Publish token stolen from a laptop | Attacker publishes versions as the author | Hashed at rest, publish-only, 30-day expiry, revocable per machine on `/me` |

## Open items

- ChatGPT upload format and claude.ai upload size limit are unconfirmed; guides say so until verified.
- `npx skills` on Windows is untested; command tab notes macOS/Linux as tested.
- Next step after this PRD and the tech spec: mocks and design, then implementation.
- Allowed license list (AC-SYNC-2) needs a legal glance before launch.
