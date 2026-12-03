# Push prompt — paste into Claude Code (web, with `Artifact` tool)

Prerequisite: `docs/design/canvas/` is pushed to branch `cursor/skills-marketplace-prd-tech-spec` on `veksi/skills-marketplace`. If it is not, stop and tell me.

---

```
Publish a prebuilt Claude Design canvas into the Infinum Skills design canvas. Files are already built, linted and screenshot-swept locally. Do NOT redesign, do NOT regenerate. Just install the design system, wire tokens, upload, report.

SOURCE
Repo veksi/skills-marketplace, branch cursor/skills-marketplace-prd-tech-spec, folder docs/design/canvas/.
Read first: docs/design/brief.md, docs/design/canvas/README.md. Context only: docs/specs/prd.md, docs/specs/tech-spec.md.

FILES TO PUBLISH (under project/ of the canvas)
- canvas/project/Main.dc.html            (Catalog desktop, MUST stay first artboard)
- canvas/project/Catalog-Mobile.dc.html
- canvas/project/Skill-Desktop.dc.html
- canvas/project/Skill-Mobile.dc.html
- canvas/project/Publish-Desktop.dc.html
- canvas/project/Publish-Mobile.dc.html
- canvas/project/PublishVersion-Desktop.dc.html
- canvas/project/PublishVersion-Mobile.dc.html
- canvas/project/canvas.json             (send LAST)
- canvas/tokens/tokens.css               (upload as an ASSET, not a project file)
NEVER send: build/, preview/, tokens/tokens.json, tokens/theme.css, any support.js, README, PUSH_PROMPT.

STEPS
1. Design system. The canvas is artifact dde17e95-4485-4c92-9e87-8087a6887113. The Infinum DS is already installed there (project/ds/infinumdesignsystem_663c2f/, from artifact 1785e94c-523d-43b1-95ba-feb44003f162), and canvas/project/canvas.json already carries its designSystems record. Do not reinstall.
2. Tokens. canvas/tokens/tokens.css already has the final Infinum values (light + dark, contrast checked). Do not change values.
3. Upload canvas/tokens/tokens.css as an asset -> /_blob/<id> (re-use the existing asset if tokens.css is unchanged). In every artboard replace the line <link rel="stylesheet" href="./tokens.css"> with two lines: <link rel="stylesheet" href="ds/infinumdesignsystem_663c2f/tokens.css"> (loads the Neue Haas fonts) then <link rel="stylesheet" href="/_blob/<id>">. No other edits to artboards.
4. Send files ONE AT A TIME: write one, send it, then the next. Order: Main.dc.html first, the other 7 artboards, canvas.json last. Do not verify between sends. Do not batch.
5. Send canvas.json exactly as built. Remove any .dc.html on the canvas that it does not list (same call as canvas.json). Title: "Infinum Skills · Batch 1: Catalog, Skill page, Publish".
6. Constraints: write only under project/. No emoji, no shadows, no gradients, no iframes, no data: URIs. Keep {{ dotted.lookup }} holes only (no expressions). Dark mode stays a `theme` tweak.

AFTER PUSH (only now verify)
- Screenshot each artboard light + dark, default state.
- Spot-check tweaks: Catalog state (loading, empty, error, no-results), Skill installView (all 7), skill dataset (4), Publish state (empty ... success), role (member/admin).
- Report: screenshots; which brief acceptance criteria (brief.md sections) are covered; what the PRD does not define; anything you changed vs the source files and why.
Known gaps, do not "fix": `#` anchors to Batch 2/3 screens; tooltip needs hover; no per-browser tab memory; placeholder origin https://skills.infinum.com and install token; invented people/skills.
```
