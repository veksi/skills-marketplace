# Push prompt, batch 4 — paste into Claude Code (web, with `Artifact` tool)

> **Superseded (2026-12-03).** Batch 4 is built and published. The batch 4 review changed the rules below: admins can also Sync now and Stop syncing, Stop syncing can be resumed (SettingsSync has a `stopped` state), and Publish starts with "Your own skill" or "Public skill from GitHub" instead of an "Add from GitHub" link. The brief, PRD and tech spec are authoritative. Kept as a record.

Prerequisite: the updated `docs/` (brief, PRD, tech spec, `docs/superpowers/`) is pushed to branch `cursor/skills-marketplace-prd-tech-spec` on `veksi/skills-marketplace`. If it is not, stop and tell me.

Unlike batch 1, this session builds the new artboards (the batch 1 boards were prebuilt locally) and then pushes everything.

---

```
Extend the Infinum Skills Claude Design canvas with batch 4 (agent publish + GitHub-synced skills), then publish it into the existing canvas artifact. Reuse the existing build pipeline and visual language. Do NOT redesign batch 1 beyond the additions listed below.

SOURCE
Repo veksi/skills-marketplace, branch cursor/skills-marketplace-prd-tech-spec, folder docs/design/canvas/.
Read first, in order:
1. docs/design/brief.md — source of truth. New for this batch: §6 rows "Source badge" and "Sync status callout"; §7.2 (synced card badge); §7.3 "Synced skill" bullet; §7.6 "Add from GitHub" link; §7.7 "Synced skill" bullet; §7.8 "CLI sessions" bullet; §7.12 CLI activate; §7.13 Add from GitHub; §8 new mock data bullets; §10 batch 4.
2. docs/superpowers/specs/2026-12-03-agent-publish-and-github-sync-design.md — why and the rules behind the screens.
3. docs/specs/prd.md, sections "Agent publish (CLI)" and "GitHub-synced skills" — AC-CLI-1..7, AC-SYNC-1..8.
4. docs/design/canvas/README.md — build, lint, preview, sweep commands. Edit build/ sources only, never project/*.dc.html by hand.

BUILD (in docs/design/canvas/, Node 24)
A. Mock data in build/data.mjs, per brief §8:
   - synced skills from mattpocock/skills (MIT): tdd (ok), grill-me (blocked, "Possible secret in SKILL.md:42", last good version 3), handoff (owner_inactive);
   - one maintainer with CLI sessions vedran-mbp (last used today) and vedran-studio;
   - an Add from GitHub preview for mattpocock/skills: about 12 folders, two under in-progress/, one whose name is taken.
B. Changes to batch 1 boards:
   - Main + Catalog-Mobile: Source badge (GitHub icon + owner/repo) on synced cards.
   - Skill-Desktop + Skill-Mobile: extend the `skill` tweak with synced-ok, synced-blocked, owner-inactive. Header line "Synced from <owner/repo> · <license>" + "Checked <relative time>"; Sync status callout when not ok (Sync now only for role=owner); "Publish new version" hidden; version rows link the upstream commit with the "Synced from …" changelog. Install panel unchanged.
   - Publish-Desktop + Publish-Mobile: "Add from GitHub" link near the drop zone (new skill only; not on PublishVersion boards).
C. New boards, desktop 1440 + mobile 390, light required (theme tweak must still work in dark without errors), each with a `state` tweak covering every state in the brief:
   - CliActivate-Desktop / CliActivate-Mobile — brief §7.12. States: pending, approved, denied, expired.
   - AddFromGitHub-Desktop / AddFromGitHub-Mobile — brief §7.13. States: empty, loading, no-skills, private-or-missing, all-refused, preview (default), partial-success, success.
   - MeCliSessions-Desktop / MeCliSessions-Mobile — only the CLI sessions section of /me (brief §7.8; the rest of /me is batch 2). States: list (default), empty, revoke-dialog, revoked-toast.
   - SettingsSync-Desktop / SettingsSync-Mobile — only the "GitHub source" section of skill settings (brief §7.7; the rest of settings is batch 2). States: ok (default), blocked, sync-now-used-up ("0 of 5 left today"), stop-syncing-dialog.
   Use the same top bar, tokens, components and copy rules as batch 1. Exact copy from the brief is verbatim (activation sentence, "This skill is synced from GitHub", "Synced from <owner/repo>@<short sha>: <commit subject>", the Add from GitHub note).
D. Add the new boards to canvas.json below the batch 1 boards (Main stays first), update build/sizes.json, then run:
   node build/build.mjs && node build/lint.mjs && node preview/serve.mjs 4173 (background) && node preview/sweep.mjs
   Fix every lint failure, console error and overflow the sweep reports. Take screenshots of every new board and changed state with preview/shot.mjs.
E. Commit build/ and project/ changes on a new branch design/canvas-batch-4 and push it. Do not open a PR and do not touch docs outside docs/design/canvas/.

PUBLISH
1. Design system. The canvas is artifact dde17e95-4485-4c92-9e87-8087a6887113. The Infinum DS is already installed there (project/ds/infinumdesignsystem_663c2f/, from artifact 1785e94c-523d-43b1-95ba-feb44003f162), and canvas.json carries its designSystems record. Do not reinstall.
2. Tokens. canvas/tokens/tokens.css is final. Do not change values. Re-use the existing /_blob asset if tokens.css is unchanged, otherwise upload it as an asset -> /_blob/<id>.
3. In every artboard replace <link rel="stylesheet" href="./tokens.css"> with two lines: <link rel="stylesheet" href="ds/infinumdesignsystem_663c2f/tokens.css"> then <link rel="stylesheet" href="/_blob/<id>">. No other edits to built artboards.
4. Send files ONE AT A TIME: write one, send it, then the next. Order: Main.dc.html first, then the other batch 1 boards, then the 8 new boards, canvas.json last. Do not verify between sends. Do not batch.
5. Send canvas.json exactly as built. Remove any .dc.html on the canvas that it does not list (same call as canvas.json). Title: "Infinum Skills · Batches 1 + 4: Catalog, Skill page, Publish, CLI, GitHub sync".
6. Constraints: write only under project/. No emoji, no shadows, no gradients, no iframes, no data: URIs. Keep {{ dotted.lookup }} holes only (no expressions). Dark mode stays a `theme` tweak.
NEVER send: build/, preview/, tokens/tokens.json, tokens/theme.css, any support.js, README, PUSH_PROMPT*.

AFTER PUSH (only now verify)
- Screenshot every artboard, default state, light; batch 1 boards also dark.
- Spot-check: Skill `skill` tweak synced-ok / synced-blocked / owner-inactive with role member and owner; every state of the 4 new board pairs; Catalog card badge on desktop and mobile.
- Report: screenshots; which brief sections and AC-CLI / AC-SYNC criteria are covered by which board and state; anything the brief or PRD does not define (ask, don't guess); anything you changed vs the brief and why; the branch name and commit.
Known gaps, do not "fix": `#` anchors to batch 2/3 screens (Me and Settings beyond the new sections, file viewer, Login, Admin, Guides); tooltip needs hover; no per-browser tab memory; placeholder origin https://skills.infinum.com and install token; invented people/skills.
```
