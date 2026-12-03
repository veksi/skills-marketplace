# Infinum Skills design canvas, batches 1 and 4

Claude Design canvas (`.dc.html`) for Catalog, Skill page + Install panel, Publish (new skill, new version), and batch 4: CLI activate, Add from GitHub, CLI sessions, GitHub sync settings. Spec: `../brief.md`.

## Layout

| Path | What | Upload? |
|---|---|---|
| `project/` | 16 artboards + `canvas.json` (the payload) | yes |
| `tokens/tokens.json` | token source of truth | no |
| `tokens/tokens.css` | plain CSS vars, light + dark | yes, as asset |
| `tokens/theme.css` | Tailwind 4 `@theme` variant | optional |
| `build/` | generators, mock data, lint | no |
| `preview/` | local runtime shim, server, screenshot and sweep tools | no |

Artboards: `Main` (Catalog desktop, must stay first), `Catalog-Mobile`, `Skill-Desktop`, `Skill-Mobile`, `Publish-Desktop`, `Publish-Mobile`, `PublishVersion-Desktop`, `PublishVersion-Mobile`; batch 4: `CliActivate`, `AddFromGitHub`, `MeCliSessions`, `SettingsSync`, each `-Desktop` and `-Mobile`.
Dark mode = `theme` tweak on every board. Other tweaks: `role`, `state`; Skill also `skill` (including `synced-ok`, `synced-blocked`, `owner-inactive`) and `installView`.

## Commands (Node 24, run in this folder)

```sh
node build/build.mjs               # regenerate tokens/ and project/
node build/lint.mjs                # static rules check
node preview/serve.mjs 4173        # then open http://localhost:4173
node preview/shot.mjs ...          # headless Chrome screenshots (needs Google Chrome; flags in file header)
node preview/shot.mjs --all        # measure every board, writes build/sizes.json
node preview/sweep.mjs             # every board x tweak option x theme; flags console errors and overflow
```

Edit `build/` sources, never `project/*.dc.html` by hand.

## Tokens

Values in `tokens/tokens.json` come from the Infinum Design system, installed on the canvas (artifact `dde17e95-4485-4c92-9e87-8087a6887113`) at `project/ds/infinumdesignsystem_663c2f/`. The DS has no dark theme, so dark values are derived; `tokens.json` `$note` lists every value not taken from the DS. Contrast: text 4.5:1, UI 3:1, both themes.

Fonts: Neue Haas Grotesk loads on the canvas through the DS `tokens.css`. Locally it falls back to Helvetica.

## Known gaps

- Links to Batch 2/3 screens (file viewer, Me, Login, Admin, Guides) are `#` anchors. Skill Settings links to the SettingsSync board, which shows only the GitHub source section.
- Tooltip (claude.ai badge) needs hover; no screenshot state.
- Active-tab memory per browser is not modelled.
- App origin `https://skills.infinum.com` and the install token are placeholders.
- Users and skills are invented.

## Push

Use `PUSH_PROMPT.md`: paste into a Claude Code web session that has the `Artifact` tool.
