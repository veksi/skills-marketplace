# Skills Marketplace — Design brief

Status: confirmed 2026-12-03 (design grilling Q1–Q26)
Updated 2026-12-03: agent publish, GitHub sync ([design](../superpowers/specs/2026-12-03-agent-publish-and-github-sync-design.md))
Updated 2026-12-03: batch 4 review: publish source choice, admin sync actions, resume syncing
Implements: [PRD](../specs/prd.md), [tech spec](../specs/tech-spec.md). Acceptance criteria are referenced by ID.
Medium: Claude Design canvas artifact, Infinum theme (artifact `dde17e95-4485-4c92-9e87-8087a6887113`). Not Figma.

## 1. Goal of the mocks

High-fidelity, clickable mocks of every v1 screen and state, realistic for Next.js App Router + Tailwind CSS 4 + TanStack Query. They are the reference for M2–M5. No real logic, no Supabase, static mock data only.

## 2. Principles

1. **Leave with it installed.** The Install panel is the most important surface on the site. It is visible without scrolling on every skill page, on desktop and mobile.
2. **No terminal required.** A PM or HR user must be able to finish on the Download zip tab and a guide. Copy avoids jargon outside the Command tab.
3. **Trust is visible.** Owner, maintainers, warnings, badges, files and versions are shown before install, never hidden behind clicks.
4. **The token is personal.** Every block that contains an install URL masks the token and says not to share it.
5. **Quiet by default.** Brand accent for primary actions and focus only. Amber for warnings, red for blocking errors and destructive actions. Everything else neutral.

## 3. Frames and states

- Frames: **desktop 1440 px** (content max width about 1280 px, centered) and **mobile 390 px**. No tablet frames; layout switches at Tailwind `md`.
- Every screen has a **state toggle** in the canvas chrome: success, loading (skeletons), empty, error, plus screen-specific states listed in §7.
- **Light** on every screen. **Dark** on batch 1 (Catalog, Skill page + Install panel, Publish) and Login.
- Main screens link to each other (card → skill page → file viewer, Publish → skill page, avatar menu → Me / Admin).

## 4. Visual language

- **Theme:** Infinum theme as defined in the artifact above. Take colors, type and radii from it; do not invent a second palette.
- **Tokens:** express the theme as Tailwind 4 `@theme` CSS variables with light and dark values, using semantic names so implementation can copy them:
  `--color-bg`, `--color-surface`, `--color-surface-raised`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-accent`, `--color-accent-contrast`, `--color-success`, `--color-warning`, `--color-warning-surface`, `--color-danger`, `--color-danger-surface`, `--color-focus`, plus radius, spacing and type scale.
- **Theme switch:** System / Light / Dark segmented control in the avatar menu. Default System. Choice remembered per browser. (Addition to PRD scope, decided Q5/Q15.)
- **Icons:** Lucide, unless the Infinum theme ships its own set.
- **Density:** comfortable for user screens (16 px body, catalog grid 3 columns desktop / 1 column mobile). Compact for admin tables (14 px, tight rows).
- **Code:** monospace blocks for commands, prompts, frontmatter values, file content.

## 5. Layout and navigation

- **Top bar** on every signed-in page: "Infinum Skills" text wordmark (left) · Guides link · primary **Publish** button · avatar menu (Me, Admin for admins only, theme switch, Sign out).
- **Mobile:** wordmark, Publish icon button, avatar; links move into a menu sheet behind the avatar.
- **Admin area:** second row of tabs — Reports, Audit log, Unpublished, Users, Stats.
- **Skill page:** two columns on desktop. Main column: description, warnings, How to use, rendered `SKILL.md`, frontmatter table, files, version history. Right column, sticky: Install panel, then owner and maintainers, counts, tags, Star, Report. Mobile: one column with Install panel directly after the header.
- No sidebar anywhere.

## 6. Components

| Component | Notes |
| --- | --- |
| Top bar, avatar menu, mobile menu sheet | §5 |
| Skill card | Name, 2-line description, owner avatar + name, tags, star button with count, download count, `v4`, relative date with absolute date on hover. Whole card links to the skill except the star button |
| Search input | Debounced; matches partial words in name, description, owner, tags and, for synced skills, the GitHub repo |
| Tag filter | Chip row of the nine team tags + "More tags" popover with search, multi-select, any-of. Active tags as removable chips with "Clear all". Mobile: inside Filters bottom sheet |
| Starred toggle, Sort select | Sorts: Recently updated (default), Newest, Most stars, Most downloads |
| Install panel | Tabs, copy blocks, agent checkboxes, notes, token warning (§7.4) |
| Copy block | Monospace, masked token with Show toggle, Copy button with "Copied" state for 2 s plus toast |
| Warning callout | Amber, rule name, file:line, redacted snippet |
| Badge / pill | Neutral pill with tooltip, used for "Won't upload to claude.ai" |
| Tag chip input | Suggestions `ios`, `android`, `frontend`, `backend`, `design`, `pm`, `po`, `management`, `hr`; free text; max 5; normalized to lowercase-hyphen, 1–30 chars |
| Drop zone | Drag folder or zip; Choose folder; Choose .zip. Mobile: Choose .zip only |
| Validation panel | Blocking errors (red) and warnings (amber), each with file and line |
| File tree / file list | Path, size, text vs binary icon |
| Markdown renderer | GFM, no raw HTML, remote images shown as links |
| Code viewer | Line numbers, syntax highlight, light and dark |
| Version row | Version, date, publisher, changelog; expands to pinned command + Download zip |
| Dialog | Confirm and danger variants; danger requires typing the skill name |
| Toast | Bottom-right desktop, bottom-center mobile, max 3. Success auto-dismiss 4 s; errors persist with Retry where useful; `aria-live` |
| Data table | Admin lists with filters and row actions |
| Charts | Bar charts for installs per week and skills per team tag |
| Skeletons, empty states, error states | Every list and page |
| Source badge | Neutral pill with the GitHub icon and `owner/repo`, on synced skill cards and the skill page header (AC-SYNC-8) |
| Sync status callout | Amber callout on synced skills when the status is `blocked`, `source_missing`, `license_changed` or `owner_inactive`: reason, last good version, and Sync now for the owner and admins. For `owner_inactive` there is no Sync now; admins get "Transfer ownership" instead (AC-SYNC-5, AC-SYNC-7) |
| Publish source choice | "What are you publishing?" above the publish flow: two option cards, "Your own skill" ("Made at Infinum. Upload a folder or .zip, and you publish its new versions.") and "Public skill from GitHub" ("Made by someone else. It updates automatically when its authors change it."). Each links to its route; the current one is selected (`aria-current`). Not shown when publishing a new version (AC-SYNC-1) |

## 7. Screens

### 7.1 Login `/login` — AC-AUTH-1, AC-AUTH-2, AC-AUTH-3, AC-AUTH-4

- Default: wordmark, one-line purpose, "Sign in with Google".
- Rejected account: "Only Infinum accounts can sign in." with "Try another account".
- Disabled user: "Your account has been disabled. Contact the Infinum Skills admins."
- Loading (redirecting to Google), generic error.

### 7.2 Catalog `/` — AC-CAT-1–6, AC-STAR-1

- Search, tag filter, Starred toggle, sort; all reflected in the URL.
- Grid of skill cards, 24 per page, infinite scroll with a loading row at the end.
- Synced skills show the Source badge on their card (AC-SYNC-8).
- States: loading skeleton grid; **empty catalog** ("No skills yet", one sentence on what a skill is — a folder with `SKILL.md` —, "Publish the first skill" button, link to Anthropic's public `skill-creator` example); **no results** (echoes the active query and filters, "Clear filters"); Starred with nothing starred; error with Retry; end of list.

### 7.3 Skill page `/skills/[name]` — AC-PAGE-1, AC-PAGE-2, AC-PAGE-4, AC-PAGE-5, AC-PUB-6, AC-VER-3, AC-STAR-1

- Header: name, description, tags, owner (name + email), maintainers, star button with count, download count, `v<N>` and date, badges, warnings summary ("3 warnings", amber) linking to the warnings section.
- Header actions by role: owner sees "Publish new version" and "Settings"; maintainer sees "Publish new version"; admin sees "Settings" (Unpublish and Transfer only); others see neither.
- Warnings section: one callout per finding — hidden Unicode, `curl … | sh`, `allowed-tools` with bash/shell, `hooks` key, `SKILL.md` over 5,000 tokens. Secrets never appear here because they block publishing.
- "Won't upload to claude.ai" pill with tooltip naming the reason (description over 200 characters, or vendor-only keys by name).
- How to use (usage notes, Markdown), rendered `SKILL.md` body, frontmatter key/value table.
- File list linking to the file viewer. Version history (§6 Version row).
- Report button → dialog with required reason (1–1000 chars, counter) → toast "Report sent to admins".
- States: loading, not found (404 page, also for unpublished skills), no usage notes, no warnings, a skill with every warning and the badge, a skill with 10 versions.
- Synced skill (AC-SYNC-5–8): header line "Synced from <owner/repo> · <license>" with the Source badge and "Checked <relative time>"; Sync status callout when not `ok`; "Publish new version" hidden for everyone; version rows link the upstream commit and show the `Synced from …` changelog. States: synced ok, synced blocked (secret found upstream, last good version still installable), owner inactive.

### 7.4 Install panel (inside the Skill page) — AC-INS-1–4, AC-TOK-1, AC-VER-3

- Tabs: **Agent prompt** (default), **Command**, **Download zip**. Last tab remembered per browser.
- Agent prompt copy text: `Follow https://<app>/install.md to install the skill "<name>" from https://<app>/dl/<name>/latest/<token>.zip`
- Command: `npx skills add "https://<app>/dl/<name>/latest/<token>.zip" -g -a claude-code -a cursor`, rebuilt live from checkboxes — Claude Code and Cursor checked; Codex, Gemini CLI, GitHub Copilot unchecked. No `-y`. Notes: requires Node.js 22.20+; tested on macOS and Linux; this command skips the agent's review step; `npx skills update -g` fetches newer versions.
- Download zip: primary "Download zip (v<N>, <size>)" button; links to the claude.ai, Claude Desktop / Cowork and ChatGPT guides.
- Token: displayed URLs mask the token (`…/latest/••••••.zip`) with a Show toggle; Copy always copies the full value. Fixed line under the copy block: "This link contains your personal install token. Don't share it." with a "Rotate token" link to `/me`.
- When the skill has warnings: "Review warnings before installing" link to the warnings section.
- States: each tab, copied (button + toast), copy failed (toast with "Select the text manually"), command with zero agents checked (Copy disabled, hint "Choose at least one agent"), all five agents.

### 7.5 File viewer `/skills/[name]/files/[...path]` — AC-PAGE-3

- Breadcrumb back to the skill, file tree, version switcher (`?v=`).
- Text file under 200 KB: highlighted, line numbers, Copy.
- Binary or larger file: path, size, "Preview not available" — no download from here.
- States: loading, file not found, old version selected.

### 7.6 Publish `/publish` and new version `/skills/[name]/publish` — AC-PUB-1–12, AC-VER-1

- New skill only: the Publish source choice (§6) sits under the page heading "Publish a skill", with "Your own skill" selected. "Public skill from GitHub" opens `/publish/github` (§7.13). This keeps in-house skills and skills from GitHub apart from the first step.
- One page, top to bottom: drop zone → pre-check panel → parsed preview (name, description, file tree, "Will publish as version 1" or "version N") → fields → Publish.
- Fields: tag chip input with the nine suggestions (new skill only), usage notes (Markdown, ≤ 10,000 chars, new skill only), changelog (required for version 2+, 1–500 chars, counter), checkbox "Contains no credentials, customer data, or confidential figures.", access notice "Every signed-in Infinum employee can read this skill. Anyone holding an install URL can download it."
- Publish disabled while the browser check has blocking errors or the checkbox is unticked.
- Error examples (each names file and line where applicable): zip over 2 MB; unpacked over 5 MB; over 500 files; symlink / `..` / absolute path / `.git/` / `node_modules/`; no `SKILL.md` at root or in one top-level folder; missing frontmatter; invalid `name`; `description` too long; folder name ≠ `name`; unknown frontmatter key named; secret found at `scripts/deploy.sh:12`; "Name is taken"; not owner or maintainer (new version).
- States: empty, dragging over, reading files, pre-check passed with warnings, pre-check failed, uploading, server rejected (server errors replace the pre-check panel; nothing stored), success (toast "Published <name> v<N>" and redirect to the skill page), new-version variant with name locked and changelog required. Mobile shows "Choose .zip" only.

### 7.7 Skill settings `/skills/[name]/settings` — AC-OWN-1, AC-OWN-2, AC-LIFE-1

- Tags (chip input), usage notes, maintainers (add by member email, up to 3, remove; owner can't be added; unknown email error).
- Admin-only section "Transfer ownership": pick member by email → confirm dialog.
- Danger zone: Unpublish → danger dialog, type the skill name. Text: the skill disappears from the catalog and downloads stop immediately; an admin can restore it within 30 days; after 30 days the skill, its versions and stats are deleted and the name becomes available.
- States: saved toast, validation errors, max maintainers reached, admin view vs owner view.
- Synced skill (AC-SYNC-7), same for owner and admin: section "GitHub source" with repo, path, license, status, last checked, "Sync now" with remaining count ("4 of 5 left today"; when used up, disabled with "You can sync again after 00:00 UTC."), and "Stop syncing" → confirm dialog: the skill freezes at its current version, future versions come only from its owner and maintainers, and syncing can be resumed later from this page.
- After Stop syncing the section says the skill is no longer synced and offers "Resume syncing": the next upstream change is published as a new version after the usual checks. States: ok, blocked, Sync now used up, stop syncing dialog, stopped.

### 7.8 Me `/me` — AC-TOK-2, AC-STAR-1

- My skills (owner and maintainer, with role label), My starred skills, each with empty states.
- Install token: "Created <date>" — the token itself is never shown here (AC-TOK-1). Explains that rotating breaks every existing install URL and installed-skill updates. Rotate → confirm dialog → toast.
- CLI sessions (AC-CLI-5): one row per machine — hostname, created, last used, expires, Revoke (confirm → toast). Empty state: one sentence on publishing new versions from an agent and the copyable `npx -y https://skills.infinum.com/cli/infinum-skills.tgz login` command.

### 7.9 Admin `/admin/*` — AC-ADM-1–5, AC-LIFE-2, AC-AUTH-4, AC-AUTH-5, AC-LIFE-4

- Reports: skill, reporter, reason, date; Mark resolved; open / resolved filter.
- Audit log: action, skill, actor, channel (web, CLI, sync; for publish and version rows), time, details; filter by skill name and actor.
- Unpublished: skill, unpublished by, date, days remaining; Restore with confirm.
- Users: name, email, last sign-in, status; Disable / Enable with confirm.
- Stats: live skills, unique installers (all time, last 30 days), installs per week (12 weeks, bar chart), skills per team tag (bar chart), team tags with at least one live skill, database size.
- Non-admins get the 404 page. Each list has empty, loading, error states.

### 7.10 Guides `/guides/{claude-ai,claude-desktop,chatgpt}` — AC-INS-4

- Numbered steps with source link. claude.ai: Customize → Skills → "+" → Create skill → Upload a skill; code execution must be on; explains the claude.ai badge. Claude Desktop / Cowork: follows the claude.ai guide. ChatGPT: Plugins → Skills → Add → Upload from your computer, with a visible "Format not yet confirmed" notice.

### 7.11 404 and toasts

- 404: plain message, link back to the catalog. Used for unknown pages, unpublished skills and admin pages for non-admins.
- Toast gallery: success, error with Retry, info; stacked.

### 7.12 CLI activate `/cli/activate` — AC-CLI-1

- Centered card: the code large in monospace (`ABCD-EFGH`), hostname, the sentence "Allow the Infinum Skills CLI on <hostname> to publish new versions of skills you own or maintain?", Allow (primary) and Deny.
- Under the sentence, one muted line on what the CLI can do: publish new versions only, not download skills, change settings or publish new skills; access lasts 30 days and can be revoked in CLI sessions (link to `/me`).
- States: pending; approved ("You can return to your terminal.", the token's expiry date, "Manage CLI sessions" link); denied; expired or unknown code ("This code has expired. Run login again.").

### 7.13 Add from GitHub `/publish/github` — AC-SYNC-1–4

- Same heading as Publish, "Publish a skill", with the Publish source choice (§6) and "Public skill from GitHub" selected.
- One page, top to bottom: URL input (repo or folder) → list of found skills → shared fields → Add. The intro says each added skill is checked like any publish and that the person adding it becomes its curator, the owner who looks after it here.
- Found-skill row: checkbox, name, 1-line description, path, license pill, problem if any: "License not allowed: <id>", "Name is taken", "Marked unfinished upstream" (unchecked by default, can be checked). Rows with a blocking problem can't be checked.
- Shared fields: tag chip input, usage notes, confidentiality checkbox, access notice (same as §7.6). Note: "These skills update automatically when their authors change them on GitHub, after the same checks as any publish."
- States: empty; loading repository; no skills found; private or missing repository; every skill refused; partial success (result list: published with links, failed with reasons); full success (toast "Added 3 skills from mattpocock/skills", redirect to the catalog).
- Mobile: same flow in one column.

## 8. Mock data

- About 30 invented skills across the nine team tags, including `figma-diff` (AC-CAT-2). Invented people with `@infinum.com` emails.
- One skill with every warning and the claude.ai badge; one with 10 versions and changelogs; one with a `scripts/` folder and a binary file; one with no usage notes.
- App origin in copy blocks: `https://skills.infinum.com` as a placeholder (real domain not decided). Token example: 43-character base64url string.
- Three synced skills from `mattpocock/skills` (MIT): `tdd` (status ok), `grill-me` (status `blocked`, reason "Possible secret in SKILL.md:42", last good version 3), `handoff` (status `owner_inactive`).
- One maintainer with two CLI sessions (`vedran-mbp`, `vedran-studio`), one of them last used today.
- Add from GitHub preview for `mattpocock/skills`: a dozen skill folders including two under `in-progress/` and one whose name is taken.

## 9. Accessibility — WCAG 2.2 AA

Contrast 4.5:1 text, 3:1 UI. Visible focus rings. Targets ≥ 24 px. Tabs, checkboxes, dialogs, popovers and the tag input fully keyboard operable. Toasts use `aria-live`. Respect reduced motion. Check both themes.

## 10. Batches

1. Catalog, Skill page + Install panel, Publish (new and new version).
2. File viewer, Skill settings, Me, Login, 404 + toasts.
3. Admin (five pages), Guides (three pages).
4. CLI activate, Add from GitHub, Me CLI sessions, synced variants of Catalog card, Skill page and Settings.

After each batch: screenshots, the acceptance criteria covered, and a list of anything the PRD does not define.

## 11. Acceptance criteria without UI

Not mocked because they have no screen: AC-INS-5–9, AC-TOK-3, AC-TOK-4, AC-DL-1, AC-VER-2, AC-VER-4, AC-LIFE-3, AC-OPS-1–2. AC-LIFE-4 is visible through the audit log.

## 12. Decisions not in the PRD (made in design grilling)

| # | Decision |
| --- | --- |
| Q5, Q15 | Light and dark themes, user-switchable (System / Light / Dark) in the avatar menu |
| Q9 | Token masked in copy blocks with Show toggle; warning links to Rotate token |
| Q16 | Tag filter: team-tag chips + "More tags" popover; mobile Filters sheet |
| Q18 | Empty-catalog copy and link to Anthropic's `skill-creator` |
| Q19 | Header actions by role |
| Q20 | Admin transfer lives in Skill settings |
| Q21 | Warnings summary in header and hint in Install panel |
| Q22 | Pinned command per version inside an expandable row; file viewer version switcher |
| Q23 | Single-page publish flow with parsed preview; mobile zip only |
| Q24 | `/me` never shows the token |
| Q25 | Unpublish requires typing the skill name |
| Q26 | Disabled message has no contact detail |
| Agent publish & GitHub sync | See `docs/superpowers/specs/2026-12-03-agent-publish-and-github-sync-design.md` |
| Batch 4 review | Publish starts with "Your own skill" or "Public skill from GitHub" so in-house and synced skills stay apart (labels avoid "public/private": every skill is readable by all employees). Admins get "Transfer ownership" in the `owner_inactive` callout. Admin Sync now / Stop syncing and Resume syncing are in the PRD (AC-SYNC-7) |

## 13. Open items

- Production domain (placeholder `skills.infinum.com`).
- ChatGPT upload format and claude.ai size limit (PRD open items); guides show the notice until verified.
