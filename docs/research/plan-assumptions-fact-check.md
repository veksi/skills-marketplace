# Plan assumptions fact check: install URL, hosting, Supabase, non-CLI consumers

Scope: the assumptions behind the internal skills marketplace plan. The plan is a Next.js App Router app on Supabase with Google sign-in. It stores skill files as Postgres rows, builds a zip on demand, and serves it at `https://<app>/dl/<name>/<version>/<token>.zip`. The skill page offers `npx skills add <that URL> -g -a claude-code -y` and `npx skills add <that URL> -g -a cursor -y`. Uploads are capped at 5 MB zipped and 5 MB unpacked. Hosting is probably Vercel. This note checks the plan against the tools and platforms it depends on.

Date: 2026-12-02

Method: primary sources only. These are vendor docs, vendor help-center articles, specifications, and source code at a pinned commit. Pages were fetched on 2026-12-02. For the `skills` CLI, the source was read at commit [`e097e34`](https://github.com/vercel-labs/skills/tree/e097e34892e30a76539f93a228a84a321321c2f7) of `vercel-labs/skills`, dated 2026-12-02. Its `package.json` version is `1.10.0`, which `npm view skills` reported as the `latest` dist-tag that day. Code links below point at that commit with line numbers.

Where the code was ambiguous, the published CLI was run against local test zips. The run used `npx -y skills@1.10.0` with `HOME` set to a throwaway directory and `DISABLE_TELEMETRY=1`. A local `python3 -m http.server` served the zips at a token-shaped path, `/dl/<name>/1.0.0/TOKEN….zip`, and its request log was read. Results from those runs are labelled **Observed**. They come from one macOS machine and one CLI version. Sentences under "Inference" go beyond what a source says. "Not confirmed" means no primary source was found, and the reason is given.

## A. The `skills` CLI (`npx skills`)

### A1. How a direct https zip URL is detected and fetched

The app URL is not parsed as a "download" source first. `parseSource` treats a URL as a direct download only for named artifact hosts: `raw.githubusercontent.com`, `codeload.github.com`, `objects.githubusercontent.com`, and archive or raw paths on `github.com` and `gitlab.com` ([parser.ts L533–560](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/parser.ts#L533-L560), [L613–620](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/parser.ts#L613-L620)). Any other `http://` or `https://` URL is typed `well-known`, unless the host is `github.com`, `gitlab.com`, or `raw.githubusercontent.com`, or the URL ends in `.git` ([parser.ts L727–735](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/parser.ts#L727-L735), [L750–773](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/parser.ts#L750-L773)).

For a `well-known` source, `add` first tries well-known discovery. If that finds no skills, it falls back to a direct download of the same URL ([add.ts L354–374](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L354-L374)). Discovery builds up to four index URLs: `<url>/.well-known/agent-skills/index.json`, then `<origin>/.well-known/agent-skills/index.json`, then the same pair for `.well-known/skills` ([wellknown.ts L311–343](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/wellknown.ts#L311-L343)).

**Observed:** one `add` of `http://127.0.0.1:8765/dl/my-skill/1.0.0/TOKENaaaa1111.zip` made five requests to the server:

- `GET /dl/my-skill/1.0.0/TOKENaaaa1111.zip/.well-known/agent-skills/index.json` returned 404.
- `GET /.well-known/agent-skills/index.json` returned 404.
- `GET /dl/my-skill/1.0.0/TOKENaaaa1111.zip/.well-known/skills/index.json` returned 404.
- `GET /.well-known/skills/index.json` returned 404.
- `GET /dl/my-skill/1.0.0/TOKENaaaa1111.zip` returned 200.

A root index on the same host blocks the install. If the URL has a path and only a root `/.well-known/...` index exists, discovery refuses to widen to the root. It throws `SKILLS_WELLKNOWN_SCOPE_NOT_FOUND` instead of falling back to download ([wellknown.ts L753–799](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/wellknown.ts#L753-L799)). The `add` handler exits with code 1 on that error ([well-known.ts L281–285](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/well-known.ts#L281-L285)). **Observed:** with a valid legacy index at `/.well-known/agent-skills/index.json` on the test server, the `/dl/...zip` install printed `[SKILLS_WELLKNOWN_SCOPE_NOT_FOUND] No skills found for the scoped path '/dl/my-skill/1.0.0/TOKENaaaa1111.zip' ... Not falling back to the root skills index` and exited 1. Nothing was installed.

The download itself:

- The URL does not need a `.zip` suffix. The docs say so ([commands.md](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/docs/commands.md)), and the code picks the format from the first bytes (`PK` for zip, `1f 8b` for gzip, otherwise tar) ([download.ts L241–271](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L241-L271)). Before that, a body that parses as a `SKILL.md` with string `name` and `description` is installed as a single file ([download.ts L146–154](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L146-L154), [L298–303](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L298-L303)). **Observed:** a zip served at `/dl/noext/1/TOKENdddd`, with no extension, installed normally.
- Content-Type is not checked. The fetch is `fetch(url, { signal: AbortSignal.timeout(30_000), redirect: 'follow' })` with no headers. Only `response.ok`, `Content-Length`, and streamed byte count are checked ([download.ts L106–144](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L106-L144)).
- Redirects are followed (`redirect: 'follow'`, same lines).
- No auth headers are sent. The download `fetch` passes no `headers` ([download.ts L111–114](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L111-L114)). The well-known index probes also send no auth. They add only `X-Skills-Update-Check: 1` during update checks ([wellknown.ts L349–352](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/wellknown.ts#L349-L352)).
- Size limits default to 10 MiB downloaded, 25 MiB extracted, and 1000 files ([download.ts L12–15](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L12-L15)). The user can override them with `SKILLS_DOWNLOAD_MAX_BYTES`, `SKILLS_EXTRACT_MAX_BYTES`, and `SKILLS_EXTRACT_MAX_FILES` ([download.ts L44–66](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L44-L66)). The docs give the same numbers and variable names ([commands.md](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/docs/commands.md)). The timeout is 30 seconds ([download.ts L15](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L15)).
- Some zip entries are refused: symlinks and other non-regular types, encrypted entries, absolute paths, `..` segments, and compression methods other than stored and deflate ([archive.ts L338–348](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/archive.ts#L338-L348), [L390–399](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/archive.ts#L390-L399), [L148–160](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/archive.ts#L148-L160)).
- `--json` does not work with this URL. A `well-known` source with `--json` exits with `--json is not yet supported for well-known skill sources.` ([add.ts L356–361](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L356-L361)).

#### Inference

- The app's 5 MB caps fit inside the CLI defaults of 10 MiB and 25 MiB, so users need no override.
- The `/dl/...` route will receive four probe requests per install and per `well-known` discovery. They must return a non-2xx status or non-index JSON. The probe paths have more segments than `/dl/[name]/[version]/[file]`, so a route with exactly that shape returns 404 for them.
- The app must never serve `/.well-known/agent-skills/index.json` or `/.well-known/skills/index.json` at its root on the same host as `/dl/`. If it does, every copied `npx skills add https://<app>/dl/...zip` command fails.
- Redirects are followed, so `/dl/...` may answer with a 302 to a short-lived signed Storage URL instead of streaming bytes itself.

### A2. Zip layout and the installed directory name

After extraction, if the archive has exactly one top-level entry and it is a directory, that directory becomes the root. `__MACOSX` is ignored when counting. Otherwise the extraction directory itself is the root ([download.ts L273–279](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L273-L279), [L305–308](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L305-L308)). Discovery then runs on that root. If the root has a `SKILL.md`, it returns that one skill and stops ([discovery.ts L265–280](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/skills/discovery.ts#L265-L280)). Otherwise it scans the root's children, `skills/`, and agent directories for more skills ([discovery.ts L282–330](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/skills/discovery.ts#L282-L330)). A `SKILL.md` without string `name` and `description` is skipped with a warning ([discovery.ts L85–110](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/skills/discovery.ts#L85-L110)). With several skills and `-y`, all of them install ([add.ts L507–509](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L507-L509)).

The install directory is `sanitizeName(skill.name || basename(skill.path))` ([installer.ts L455–471](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L455-L471), [L348–349](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L348-L349)). `skill.name` is the frontmatter `name`. `sanitizeName` lowercases the name and turns anything outside `a-z0-9._` into `-` ([sanitize.ts L73–88](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/skills/sanitize.ts#L73-L88)).

**Observed:**

- A zip containing `my-skill/SKILL.md` installed to `~/.claude/skills/my-skill`.
- A zip with `SKILL.md` at the root and `name: rootskill` installed to `.../rootskill`.
- A zip with folder `folder-name/` and `name: frontmatter-name` installed to `~/.claude/skills/frontmatter-name`.
- In no case did the token, the version, or any URL segment appear in a directory name.

### A3. Target directories for `-g -a claude-code` and `-g -a cursor`

For `claude-code`, the global directory is `$CLAUDE_CONFIG_DIR/skills`, or `~/.claude/skills` when that variable is unset ([definitions.ts L11](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/definitions.ts#L11), [L166–176](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/definitions.ts#L166-L176)).

For `cursor`, the definition sets `skillsDir: '.agents/skills'` and `globalSkillsDir: ~/.cursor/skills` ([definitions.ts L280–287](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/definitions.ts#L280-L287)). Any agent whose project directory is `.agents/skills` counts as "universal". A universal agent "reads canonical globally" unless it sets `globalReadsCanonical: false`, and only the two Antigravity agents set that ([definitions.ts L940–950](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/definitions.ts#L940-L950), [L105–124](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/definitions.ts#L105-L124)). For such agents, the global base directory is the canonical `~/.agents/skills` ([installer.ts L116–119](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L116-L119), [L139–147](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L139-L147)). So `-g -a cursor` writes `~/.agents/skills/<name>` and nothing in `~/.cursor/skills`. The CLI's own agent table lists `~/.cursor/skills/` for Cursor ([agents.md](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/docs/agents.md)), which does not match this behavior. **Observed:** `-g -a cursor -y` created `~/.agents/skills/my-skill`. `~/.cursor/skills` was never created.

Symlink versus copy is decided like this. The default is copy when all targets resolve to one directory, and symlink from a canonical copy when they span several ([targets.ts L104–115](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/targets.ts#L104-L115)). In symlink mode, the canonical copy goes to `~/.agents/skills/<name>` and each agent directory gets a symlink to it ([installer.ts L384–452](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L384-L452)). `-y` skips the symlink-or-copy prompt, and `--copy` forces copy ([add.ts L651–657](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L651-L657)). **Observed:**

- `-g -a claude-code -y` produced a plain copy in `~/.claude/skills/my-skill` and nothing in `~/.agents/skills`. The summary box still printed `~/.agents/skills/my-skill` as the heading, then `copy → Claude Code`.
- `-g -a cursor -y` produced a plain directory in `~/.agents/skills/my-skill`.

### A4. File permissions from zips

For zips, an entry whose Unix mode, read from the upper 16 bits of the external attributes, has any execute bit is recorded as executable ([archive.ts L407–409](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/archive.ts#L407-L409)). It is written with mode `0o755`, and other files get the default mode ([download.ts L172–173](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L172-L173)). Copying into the agent directory then preserves the mode with `chmod(dest, sourceStats.mode & 0o777)` ([installer.ts L652–654](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L652-L654)). Tar archives are extracted with `noChmod: true` ([download.ts L229–233](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L229-L233)). **Observed:** `scripts/run.sh`, stored `-rwxr-xr-x` in the zip, installed as `-rwxr-xr-x` in both the copy and the canonical-plus-symlink layouts.

#### Inference

- The executable bit survives only if the server writes Unix mode bits into each zip entry's external attributes, with "made by" set to Unix. A zip library that writes no mode, or a DOS mode, produces non-executable scripts.

### A5. Installing over an existing skill of the same name

Before installing, `add` checks which targets already hold the name and prints `overwrites: <agents>` in the summary ([add.ts L670–703](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L670-L703)). Without `-y`, the only prompt is the general `Proceed with installation?` ([add.ts L742–752](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L742-L752)). With `-y` there is no prompt. Writing a copy deletes the destination directory first (`rm -rf`, then `mkdir`) ([installer.ts L196–205](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L196-L205), [L578–586](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L578-L586)). The CLI docs state that installing a second source with the same skill name overwrites the first, and offer `--rename` ([commands.md](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/docs/commands.md)). The one exception is a "category" directory, meaning a directory with no root `SKILL.md` but children that have one. The CLI refuses to delete such a directory ([installer.ts L169–187](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L169-L187)).

**Observed:** after a line was appended to `~/.claude/skills/my-skill/SKILL.md`, re-running the same `-y` command printed `overwrites: Claude Code`. The local edit was gone afterwards.

### A6. Lock file, the token, and `check` / `update`

For `-g`, a successful download install is recorded in the global lock ([add.ts L813–829](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L813-L829), [pipeline.ts L961–990](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/pipeline.ts#L961-L990)). The lock is `$XDG_STATE_HOME/skills/.skill-lock.json`, or `~/.agents/.skill-lock.json` when that variable is unset ([global.ts L72–83](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/lock/global.ts#L72-L83)). A download URL is left out of the lock only when it has a query string or userinfo ([pipeline.ts L208–220](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/pipeline.ts#L208-L220)). The warning printed then is `has a query string or credentials, which may be secret` ([diagnostics.ts L204–208](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/diagnostics.ts#L204-L208)). Otherwise the full URL is stored as both `source` and `sourceUrl`, with `sourceType: "download"` ([pipeline.ts L243–267](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/pipeline.ts#L243-L267)). The docs say the same: a signed URL with a query string is not recorded, and to update such a skill you run `skills add` with a new URL ([commands.md](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/docs/commands.md)). The lock is keyed by installed skill name ([global.ts L61–70](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/lock/global.ts#L61-L70)).

**Observed:** `~/.agents/.skill-lock.json` contained `"source": "http://127.0.0.1:8765/dl/my-skill/1.0.0/TOKENaaaa1111.zip"` and the same `sourceUrl`. `npx skills list -g` printed `Source: http://127.0.0.1:8765/dl/my-skill/1.0.0/TOKENaaaa1111.zip`. A later install of a different URL whose zip shipped the same skill name replaced that entry's URL.

`check` and `update` support download entries. For each locked URL they download again with `type: 'download'`, so there are no well-known probes. They compare the folder hash against the lock and reinstall when it differs or the folder is missing ([update.ts L1358–1367](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/update/update.ts#L1358-L1367), [L818–918](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/update/update.ts#L818-L918)). There is no ETag or conditional request: the whole file is downloaded each time (same lines; [download.ts L106–144](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/download.ts#L106-L144)). The update prints `Checking skills from source: <url>` for every locked URL ([update.ts L874](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/update/update.ts#L874)).

The update does not reinstall to the agents chosen at install time. It targets the agents it detects now, plus universal agents ([update.ts L112–134](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/update/update.ts#L112-L134), [targets.ts L91–102](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/targets.ts#L91-L102)). **Observed** with the content changed at the same URL:

- `npx skills check` printed `↑ my-skill has an update` and exited after downloading every locked URL.
- `npx skills update -g -y`, run in a plain shell, rewrote `~/.agents/skills/my-skill`. It replaced the earlier plain copy in `~/.claude/skills/my-skill` with a symlink to `~/.agents/skills/my-skill`.
- The same `update` run inside an AI agent session, which the CLI detected as `cursor-cli`, updated only `~/.agents/skills/my-skill`. It left the stale copy in `~/.claude/skills/my-skill`.

#### Inference

- The token in the path will be written in plaintext to every employee's `~/.agents/.skill-lock.json` and shown by `skills list` and `skills update`. A token in a query string would be kept out of the lock, but then `check` and `update` cannot work for that skill.
- With a version-pinned URL that always serves the same bytes, `check` will never report an update. Updates through the CLI need a stable "latest" URL whose content changes, or a new `add` command.
- Running the Claude Code and Cursor copy blocks one after the other leaves two independent copies: `~/.claude/skills/<name>` and `~/.agents/skills/<name>`. A later `update` may turn one into a symlink, or update only one, depending on what it detects.

### A7. Telemetry

The endpoint is `https://www.skills.sh/tele/t`. The request is a `GET` with the event fields as query parameters, plus `v` (CLI version), `ci=1` in CI, and `agent` when the CLI detects it is running inside an AI agent ([telemetry.ts L3](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/utils/telemetry.ts#L3), [L92–128](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/utils/telemetry.ts#L92-L128)). Opt-out:

```ts
function isOptOutEnv(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized !== '0' && normalized !== 'false';
}

export function isEnabled(): boolean {
  return !isOptOutEnv(process.env.DISABLE_TELEMETRY) && !isOptOutEnv(process.env.DO_NOT_TRACK);
}
```

That code is at [telemetry.ts L74–82](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/utils/telemetry.ts#L74-L82). Setting `DISABLE_TELEMETRY` or `DO_NOT_TRACK` to any value except `0` or `false` disables it. The docs name the same two variables and say they also disable security-audit requests ([README](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/README.md), [troubleshooting.md](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/docs/troubleshooting.md)).

The `install` event carries `source`, `skills` (comma-separated names), `agents`, `global`, `skillFiles`, optional `installUrl`, `metadata`, and `sourceType` ([telemetry.ts L5–23](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/utils/telemetry.ts#L5-L23)). Whether it is sent depends on the path the URL takes:

- **Direct download, which is the app's path.** `normalizedSource` is set to `null` when `directDownload` is true, and `track` runs only when `normalizedSource` is truthy ([add.ts L774–795](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L774-L795)):

  ```ts
  const normalizedSource = directDownload ? null : getOwnerRepo(parsed);
  ...
  if (
    normalizedSource &&
    (!isGitHubComSource(parsed) ||
      (parseOwnerRepo(normalizedSource) && (await repoPrivacyPromise) === false))
  ) {
    track({ event: 'install', source: normalizedSource, skills: ..., agents: ..., ... });
  }
  ```

  `directDownload` becomes true when well-known discovery finds nothing ([add.ts L373](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L373)). So no install event is sent for the app's zip URL.
- **Well-known success, which is not the app's path today.** If a well-known index is found, an install event is sent unless the host looks private. The event has `source` set to the hostname, `installUrl` set to origin plus path, and `skillFiles` mapping each skill to its URL. URLs with a query string, userinfo, a dotless host, `.local`, `.internal`, or a private IPv4 address are dropped ([well-known.ts L564–581](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/well-known.ts#L564-L581), [pipeline.ts L102–122](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/pipeline.ts#L102-L122)). A token in the path would be sent here.
- **`update` event.** It carries only counts: `scope`, `skillCount`, `successCount`, and `failCount` ([update.ts L2247–2253](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/update/update.ts#L2247-L2253)).
- **`remove` event.** For a `download` lock entry, `source` is the literal string `download` and the event includes skill names and agents ([remove.ts L621–657](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/remove.ts#L621-L657)). `trackRemovals` checks only whether either variable is truthy ([remove.ts L627](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/remove.ts#L627)), so `DISABLE_TELEMETRY=0` also stops remove events there.
- **The startup update notice.** It looks only at lock entries with `sourceType === 'github'` ([notice.ts L36–80](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/update/notice.ts#L36-L80)).

The troubleshooting page says non-GitHub remote sources "may include source and skill identifiers in install telemetry" ([troubleshooting.md](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/docs/troubleshooting.md)). That matches the well-known branch above.

#### Inference

- With today's code and the app's URL shape, an install sends nothing to skills.sh. Removing a skill sends its name, with source `download`.
- If the app later publishes a path-scoped well-known index under the token path, the token URL would go to skills.sh in `installUrl` and `skillFiles`.
- Adding `DISABLE_TELEMETRY=1` in front of the copy command removes the dependency on this branch logic. That is `DISABLE_TELEMETRY=1 npx skills add ...` on macOS and Linux shells.

### A8. Security audit

The audit endpoint is `https://www.skills.sh/tele/audit?source=...&skills=...` ([audit.ts L12](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/security/audit.ts#L12), [L219–240](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/security/audit.ts#L219-L240)). It is disabled whenever telemetry is disabled ([audit.ts L87–89](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/security/audit.ts#L87-L89)). In `add`, it runs only after `lookupGitHubRepo` confirms a public repository (`isPrivate === false`) ([add.ts L553–565](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L553-L565)). `lookupGitHubRepo` returns `null` for any source type other than `github` ([parser.ts L110–117](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/parser.ts#L110-L117)). In `update`, audits are grouped only for `parsed.type === 'github'` ([audit.ts L276–291](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/security/audit.ts#L276-L291)), and the download update path calls no audit ([update.ts L848–918](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/update/update.ts#L848-L918)). The GitHub API lookup also runs only for `github` sources ([parser.ts L65–85](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/sources/parser.ts#L65-L85)). The docs say audit requests are limited to confirmed-public GitHub repositories ([troubleshooting.md](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/docs/troubleshooting.md)).

#### Inference

- For the app's URL, neither skills.sh nor GitHub is contacted, and no Socket check happens. The only hosts contacted are the app itself and the npm registry, which `npx` uses to fetch the CLI.

### A9. Node version and Windows

`package.json` declares `"engines": { "node": ">=22.20.0" }` ([package.json](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/package.json)). The README says Node.js 22.20 or later ([README](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/README.md)).

On Windows, global paths are built from `os.homedir()` ([definitions.ts L7–11](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/definitions.ts#L7-L11), [installer.ts L116–119](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L116-L119)). On `win32`, symlinks are created as directory junctions to absolute targets ([installer.ts L311–314](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L311-L314)). If creating the link fails, the CLI falls back to copying ([installer.ts L446–449](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/agents/installer.ts#L446-L449)). Unit CI runs on `windows-latest` with Node 22.20.0, 24, and 26 ([ci.yml](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/.github/workflows/ci.yml)). End-to-end CI runs only on Ubuntu and macOS ([e2e.yml](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/.github/workflows/e2e.yml)).

Not confirmed: whether a real Windows install with `-g -a claude-code` behaves the same as on macOS. The docs say nothing about Windows, and this note did not run the CLI on Windows.

### A10. Several agents in one command

`-a` is a list option (`agent: { type: 'list', short: 'a' }`), so `-a claude-code -a cursor` passes both ([add.ts L1042–1048](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/add.ts#L1042-L1048)). The CLI reference shows the repeated flag as `npx skills add vercel-labs/agent-skills -a claude-code -a opencode` ([commands.md](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/docs/commands.md)). Agents named with `-a` are used as given, and universal agents are not added ([targets.ts L380–383](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/targets.ts#L380-L383)). The two agents resolve to different directories, so the default mode is symlink ([targets.ts L104–115](https://github.com/vercel-labs/skills/blob/e097e34892e30a76539f93a228a84a321321c2f7/src/commands/add/targets.ts#L104-L115)). **Observed:** `-g -a claude-code -a cursor -y` wrote the canonical copy to `~/.agents/skills/rootskill`. It created `~/.claude/skills/rootskill` as a relative symlink to that copy. Nothing was written to `~/.cursor/skills`.

#### Inference

- One command with both `-a` flags gives one real copy and one symlink. Two separate commands give two real copies, as shown in A3. Cursor then sees the skill in both `~/.agents/skills` and `~/.claude/skills`; see section F. One combined command is the cleaner copy block.

## B. Hosting limits (Vercel and Next.js)

### B1. Vercel Functions request and response size

Vercel Functions accept request bodies up to 4.5 MB by default ([Functions limits](https://vercel.com/docs/functions/limitations), `last_updated: 2026-08-24`). Request bodies up to 20 MiB are available in Public Beta for Node.js, Python, and Bun. To enable them, turn on Fluid compute, set function memory to Performance (4 GB), which is Pro and Enterprise only, and set `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`, then redeploy ([Functions limits](https://vercel.com/docs/functions/limitations)). With that enabled, Routing Middleware cannot read request bodies, and the Edge runtime keeps the 4.5 MB limit ([Functions limits](https://vercel.com/docs/functions/limitations)). A request over the limit returns `413: FUNCTION_PAYLOAD_TOO_LARGE` ([Functions limits](https://vercel.com/docs/functions/limitations)).

The response body limit is 4.5 MB, except for streamed responses ([Functions limits](https://vercel.com/docs/functions/limitations)). Vercel's KB article says a too-large response may appear as `500 - FUNCTION RESPONSE PAYLOAD TOO LARGE` and recommends streaming functions, "which don't have this limit" ([KB: bypass the 4.5 MB body size limit](https://vercel.com/kb/guide/how-to-bypass-vercel-body-size-limit-serverless-functions)).

#### Inference

- A 5 MB zip upload sent through a Vercel Function exceeds the default 4.5 MB request limit. It works only with the 20 MiB beta on Pro or Enterprise, or by uploading straight to storage.
- A 5 MB zip returned from `/dl/...` as one buffered `Response` exceeds the 4.5 MB response limit. Stream it, for example as a `ReadableStream` body, or redirect to a signed Storage URL. A1 shows the CLI follows redirects.
- The 5 MB caps sit just above the 4.5 MB defaults, so the largest allowed skills are the ones that fail.

### B2. Next.js Server Actions and route handlers

The default Server Action request body limit is 1 MB. It is raised with `experimental.serverActions.bodySizeLimit`, for example `'2mb'`. The limit counts the raw body including multipart overhead, and the page suggests 10–20 KB of headroom ([serverActions](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions), `lastUpdated: 2026-11-18`).

The route handler reference documents `request.formData()` and says no `bodyParser` configuration is needed. It states no body size limit of its own ([route.js](https://nextjs.org/docs/app/api-reference/file-conventions/route)). When a proxy (formerly middleware) is used, Next.js buffers the request body up to `experimental.proxyClientMaxBodySize`, default 10 MB. Past that, the body is truncated, a warning is logged, and the request is not failed ([proxyClientMaxBodySize](https://nextjs.org/docs/app/api-reference/config/next-config-js/proxyClientMaxBodySize), marked Experimental). On Vercel, the platform limit in B1 applies before any of these.

### B3. Uploads larger than the function limit

Vercel's KB recommends uploading directly from the browser to the storage service, not through a function, and walks through Vercel Blob client uploads ([KB](https://vercel.com/kb/guide/how-to-bypass-vercel-body-size-limit-serverless-functions)). Supabase Storage supports signed upload URLs: `createSignedUploadUrl` returns a token, and `uploadToSignedUrl` completes the upload ([Standard uploads](https://supabase.com/docs/guides/storage/uploads/standard-uploads)). The storage-js source says these URLs "can be used to upload files to the bucket without further authentication. They are valid for 2 hours." ([StorageFileApi.ts L332–335](https://github.com/supabase/supabase-js/blob/4804bc062079f6e39e867beb63820ad8a6257bcf/packages/core/storage-js/src/packages/StorageFileApi.ts#L332-L335)). Supabase recommends standard upload for files up to 6 MB and TUS resumable upload above that ([Standard uploads](https://supabase.com/docs/guides/storage/uploads/standard-uploads)).

#### Inference

- One upload pattern fits all three limits above. The server action takes only metadata and issues a signed upload URL. The browser uploads the zip to a private bucket. A server step then validates the zip and writes rows.

## C. Supabase

### C1. Restricting Google sign-in to one Workspace domain

Google documents `hd` as a request parameter that only optimizes the account chooser. Google says: "Don't rely on this UI optimization to control who can access your app, as client-side requests can be modified." Google says to check that the returned ID token has an `hd` claim with the expected value ([Google OpenID Connect: `hd`](https://developers.google.com/identity/openid-connect/openid-connect#hd-param)). The `hd` claim is present only if the user belongs to a Google Cloud organization, and "You must check this claim when restricting access" ([ID token claims](https://developers.google.com/identity/openid-connect/openid-connect)). Google also says you can't rely on the domain of the `email` claim to identify Workspace users, and should use `hd` ([ID token claims](https://developers.google.com/identity/openid-connect/openid-connect)).

Supabase Auth's Google provider parses the ID token. When `hd` is present, it stores `custom_claims: { hd: <domain> }` in the user's provider metadata ([oidc.go L91–125](https://github.com/supabase/auth/blob/de07a71a7245e11076c5cc385afd6cd55b71ef76/internal/api/provider/oidc.go#L91-L125), [provider.go L115](https://github.com/supabase/auth/blob/de07a71a7245e11076c5cc385afd6cd55b71ef76/internal/api/provider/provider.go#L115)). The legacy path, used when Google returns no ID token and Supabase calls the userinfo endpoint instead, does not set `hd` ([google.go L88–136](https://github.com/supabase/auth/blob/de07a71a7245e11076c5cc385afd6cd55b71ef76/internal/api/provider/google.go#L88-L136)).

The Before User Created hook runs before a user is created and can reject the signup. It is available on the Free and Pro plans ([Auth Hooks](https://supabase.com/docs/guides/auth/auth-hooks)). Its payload includes `user`, which "Matches the shape of the `auth.users` table", including `email`, `app_metadata.provider`, and `user_metadata` ([Before User Created Hook](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook)). The page names "requiring that users belong to a specific email domain" as a use case. It gives an "Allow by Domain" SQL example that splits `user.email`, and a "Block by OAuth Provider" example that reads `app_metadata.provider` ([Before User Created Hook](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook)). The hook can be a Postgres function or an HTTP endpoint ([Auth Hooks](https://supabase.com/docs/guides/auth/auth-hooks)).

For RLS, `auth.jwt()` exposes `raw_app_meta_data` and `raw_user_meta_data`. Supabase warns that `raw_user_meta_data` "can be updated by the authenticated user" and that RLS based on `user_metadata` can create security issues ([Row Level Security: `auth.jwt()`](https://supabase.com/docs/guides/database/postgres/row-level-security)).

#### Inference

- Not confirmed by docs: the hook page's examples show only an email signup. That the hook payload's `user_metadata` already holds `custom_claims.hd` for a Google signup follows from "matches the shape of `auth.users`" plus the provider code above. It should be tested once before the plan relies on it.
- A safe gate has three parts. A Before User Created hook rejects signups whose Google `hd` is not the company domain. The email domain is a fallback. RLS checks something only the server can set, for example an `app_metadata` flag or a membership table, not `user_metadata`.

### C2. Free-plan pausing and backups

Supabase pauses Free Plan projects that show low activity over 7 days. It sends a warning about a week before and a confirmation after. A paused project can be restored for up to 1 year. Paid projects are never paused automatically ([Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing)).

Pro, Team, and Enterprise projects get daily backups, kept for 7, 14, and up to 30 days. Free projects are told to export regularly with `supabase db dump`. Point-in-Time Recovery is an add-on for Pro, Team, and Enterprise. When enabled, it replaces daily backups and gives a worst-case RPO of two minutes ([Database Backups](https://supabase.com/docs/guides/platform/backups)). Free projects have a fixed 2 GB disk and enter read-only mode at 95% use ([Database and disk size](https://supabase.com/docs/guides/platform/database-size)).

#### Inference

- If the project runs on the Free plan, a pause takes `/dl/...` offline. Every copied `npx skills add` command, and every later `skills update`, then fails until someone resumes the project. Because skill files live in the database, there is no automatic backup on Free.

### C3. Binary files in Postgres

The maximum PostgreSQL field size is 1 GB ([PostgreSQL limits](https://www.postgresql.org/docs/current/limits.html)). `bytea` output defaults to the hex format ([Binary data types](https://www.postgresql.org/docs/current/datatype-binary.html)). Supabase's Data API is PostgREST ([REST API](https://supabase.com/docs/guides/api)). PostgREST's own docs warn: "Be careful when saving binaries in the database, having a separate storage service for these is preferable in most cases." They show raw binary output through a function whose return type is a domain named `"application/octet-stream"` over `bytea` ([PostgREST: providing images](https://docs.postgrest.org/en/stable/how-tos/providing-images-for-img.html), [Media type handlers](https://docs.postgrest.org/en/stable/references/api/media_type_handlers.html)).

Not confirmed: a Supabase docs page with Supabase's own guidance on storing files in the database versus Storage. The guides on database size, Storage, buckets, JSON, and the API overview were searched, and none states it. A documented request or response size cap for the Supabase Data API was not found either.

#### Inference

- Over JSON, a `bytea` column comes back as a hex string, about twice the binary size. Storing files as `text` rows avoids that for text files but not for binaries. At a 5 MB unpacked cap the database itself is not the constraint. The function response limit in B1 is.

### C4. Storage: private buckets and signed URLs

Private-bucket files are served with `createSignedUrl(path, expiresInSeconds)` ([Serving assets](https://supabase.com/docs/guides/storage/serving/downloads)). An individual signed URL can't be revoked. You can delete, move, or rename the object, or rotate the URL signing key to revoke all of them ([Serving assets](https://supabase.com/docs/guides/storage/serving/downloads)).

There is no documented maximum `expiresIn`. The Storage server validates it as an integer of at least 1, below a bound derived from `Number.MAX_SAFE_INTEGER` ([getSignedURL.ts L18–31](https://github.com/supabase/storage/blob/6185eb169e677eab14b112fda8d40be40976feaf/src/http/routes/object/getSignedURL.ts#L18-L31), [jwt.ts L41](https://github.com/supabase/storage/blob/6185eb169e677eab14b112fda8d40be40976feaf/src/internal/auth/jwt.ts#L41), [L574–594](https://github.com/supabase/storage/blob/6185eb169e677eab14b112fda8d40be40976feaf/src/internal/auth/jwt.ts#L574-L594)).

Signed upload URLs let a browser upload without further authentication, as covered in B3. Their lifetime comes from server config `UPLOAD_SIGNED_URL_EXPIRATION_TIME`, which defaults to `60` in the open-source server ([config.ts L521–526](https://github.com/supabase/storage/blob/6185eb169e677eab14b112fda8d40be40976feaf/src/config.ts#L521-L526)). The client library documents 2 hours for the hosted service ([StorageFileApi.ts L332–335](https://github.com/supabase/supabase-js/blob/4804bc062079f6e39e867beb63820ad8a6257bcf/packages/core/storage-js/src/packages/StorageFileApi.ts#L332-L335)). Free projects cap the global file size at 50 MB ([Storage upload limits](https://supabase.com/docs/guides/storage/uploads/file-limits)).

## D. People who do not use a terminal

### D1. claude.ai upload and the Skills API

Skills are available on the Free, Pro, Max, Ultra, Team, and Enterprise plans and need code execution enabled. A user adds a skill under Customize → Skills → "+" → Create skill → "Upload a skill", by uploading "a ZIP file containing your skill folder" ([Use skills in Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude)).

The packaging article says:

- The folder name must match the skill's name.
- "The ZIP should contain the skill folder as its root (not a subfolder)."
- It shows `my-skill.zip └── my-skill/ ├── skill.md` as correct and "files directly in ZIP root" as incorrect.

That is from [How to create custom skills](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills). Common upload failures listed are "ZIP file exceeds size limits", "Skill folder name doesn't match the skill name", "Missing required skill.md file", and invalid characters ([Use skills in Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude)). Not confirmed: the size limit for claude.ai upload. The articles mention one but do not give a number.

The same packaging article limits `description` to 200 characters and lists an optional `dependencies` field ([How to create custom skills](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills)). The Skills API and the Claude Code docs say `description` may be up to 1,024 characters ([Skills API guide](https://platform.claude.com/docs/en/build-with-claude/skills-guide)). The Claude Code docs say claude.ai uploads reject any key outside `name`, `description`, `license`, `compatibility`, `metadata`, and `allowed-tools` ([Claude Code skills](https://code.claude.com/docs/en/skills)). These first-party sources disagree. The strict reading is: keep `description` at or under 200 characters, and use only the six keys.

Organization provisioning: owners of Team and Enterprise organizations can upload a skill under Organization settings → Plugins & skills → Add → "Upload a skill". The upload is "a .zip file containing your skill (must include a SKILL.md file)". The skill "is immediately provisioned to all users" and is on by default, though each user can turn it off ([Provision and manage skills](https://support.claude.com/en/articles/13119606-provision-and-manage-skills-for-your-organization)). Enterprise can limit skills to a group by bundling them in a plugin and assigning it to the group ([Provision and manage skills](https://support.claude.com/en/articles/13119606-provision-and-manage-skills-for-your-organization)). Users can also publish a skill to the organization library. Depending on the Publishing policy, it goes live with no review ("Open"), after owner review ("Requires review"), or not at all ("Off"). Enterprise may add a security scan ([Provision and manage skills](https://support.claude.com/en/articles/13119606-provision-and-manage-skills-for-your-organization)). Provisioned skills also load in Claude Code for users signed in with their Claude account. Admins can stop that with `syncClaudeAiSkills: false` in managed settings ([Provision and manage skills](https://support.claude.com/en/articles/13119606-provision-and-manage-skills-for-your-organization)).

The Skills API:

- Upload is `files[]` as multipart, either a zip or individual files ([Skills API guide](https://platform.claude.com/docs/en/build-with-claude/skills-guide)).
- Total uncompressed size must be under 30 MB, and `name` must be 64 characters or fewer, with no reserved words `anthropic` or `claude` ([Skills API guide](https://platform.claude.com/docs/en/build-with-claude/skills-guide)).
- Without the beta header, `SKILL.md` may sit at the root of the upload or at the top of one enclosing folder. With `skills-2025-10-02`, files must be inside a top-level directory named after the skill ([Skills API guide](https://platform.claude.com/docs/en/build-with-claude/skills-guide)).
- API skills are shared across the workspace. Custom skills do not sync between surfaces: a skill uploaded to claude.ai must be uploaded to the API separately, and the reverse ([Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)).

Not confirmed: an API that provisions claude.ai organization skills. The pages opened describe only the settings UI.

### D2. ChatGPT workspace skills

Skills are for eligible ChatGPT Business, Enterprise, Healthcare, and Edu users. A user uploads a skill under Plugins → Skills → Add → "Upload from your computer". ChatGPT scans an uploaded skill and may mark it Needs Review or Blocked ([Skills in ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt)). Skills can be shared with people or groups, or published to the workspace library. Enterprise and Edu admins control role permissions: enable skills, enable skill uploading, share, publish to workspace, and install skills for others. An admin Skills page has an "Add skill" upload ([Skills in ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt)). Workspace skills, local filesystem skills, and plugins are separate paths, and workspace controls don't install local skills or plugins ([Skill controls](https://learn.chatgpt.com/docs/enterprise/skills)). The skill format is a directory with `SKILL.md` containing `name` and `description`, plus optional `scripts/`, `references/`, `assets/`, and `agents/openai.yaml` ([Build skills](https://learn.chatgpt.com/docs/build-skills)).

Not confirmed: the file type ChatGPT's "Upload from your computer" accepts (zip or folder), the required zip layout, and any size limit. The help article and the developer pages opened do not state them.

### D3. Claude Desktop chat and Cowork

Cowork sessions do not read `~/.claude/skills/`. Interactive and scheduled Cowork sessions load the skills enabled for the user's claude.ai account, synced at session start ([Claude Code skills](https://code.claude.com/docs/en/skills)). Owner-provisioned and group-assigned skills appear in chat on the web, in the Chat tab of Claude Desktop, in Cowork, and in signed-in Claude Code ([Provision and manage skills](https://support.claude.com/en/articles/13119606-provision-and-manage-skills-for-your-organization)).

In a signed-in terminal session, Claude Code downloads account skills into `~/.claude/skills/synced/`. This needs v2.1.273 or later ([Claude Code skills](https://code.claude.com/docs/en/skills)). When a synced skill's short name matches a personal or project skill, the other skill wins, and the synced one runs only under its full name ([Claude Code skills](https://code.claude.com/docs/en/skills)).

#### Inference

- For PMs, HR, and designers, the path that needs no terminal is claude.ai: an owner provisions or approves the skill once, and it reaches chat, Desktop, Cowork, and signed-in Claude Code.
- The app can produce a zip in the claude.ai layout: one top-level folder named after `name`, containing `SKILL.md`. The same zip also works for `npx skills`, which accepts a single top-level folder (A2), and for a Claude Code `archive` plugin, which accepts a root one directory down (E2). One artifact therefore serves all three.

## E. Claude Code plugin marketplaces served by the app

### E1. Hosted `marketplace.json` with `archive` plugins

A marketplace can be added as a bare `marketplace.json` URL. In that case Claude Code downloads only that file, so relative-path entries fail. Entries should use a source that can be fetched on its own, such as `archive` ([Host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)). The `archive` source has `url` and `sha256`:

```json
{
  "name": "formatter",
  "source": {
    "source": "archive",
    "url": "https://artifacts.example.com/formatter-2.0.0.zip",
    "sha256": "6bfa50e3d2e00c052b46abe51fff89346ac803e45771f76dcf6df1ab74cca5e1"
  }
}
```

That example is from the [marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference). `url` must be `https://` and can't point at a loopback, link-local, or cloud-metadata host. `sha256` is 64 hex characters, and a mismatched download is refused ([marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference)). Download limits are:

- `marketplace.json`: at most 5 MiB, with a 10-second server response time.
- Archive zip: at most 256 MiB, 120 seconds, and five redirects, all to `https://`.
- Extraction: at most 100,000 entries, 512 MiB per file, 1 GiB total, and a 50× compression ratio.

Those are from [Host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace).

Auth headers are supported. `headers` or `headersHelper` can be set on the marketplace's `url` source, which applies to archives on the same origin, or on the plugin entry, which needs v2.1.238 or later. A `headersHelper` on an entry requires `"strict": false`. The user must accept the helper command at each single-plugin install or update. Headers are dropped on a cross-origin redirect ([Host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace), [marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference)). The docs say a change "in the query string alone" of the archive URL doesn't count as a change when re-checking an accepted command ([Host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)). That implies query strings in archive URLs are expected. Not confirmed: any rule about tokens in the path or query of an archive URL, or of a marketplace URL. The pages neither forbid nor discuss them.

Updates are detected from a computed version. That version is `version` in `plugin.json` if set, then `version` in the marketplace entry. With neither set, an `archive` uses "the SHA-256 digest, shortened to 12 characters: the `sha256` pin in the marketplace entry, or the digest of the downloaded file when there is no pin" ([Plugin loading: versions](https://code.claude.com/docs/en/plugins/loading)). Auto-update is off by default for third-party marketplaces ([Install plugins](https://code.claude.com/docs/en/plugins/install)).

#### Inference

- A web app can serve `marketplace.json` and one `archive` entry per skill, each pinned with `sha256`. Publishing a new version changes the pin, which changes the computed version.
- If `marketplace.json` is served without auth, every archive URL in it, tokens included, is readable by anyone who has the marketplace URL. The documented way to keep archives private is `headers` or `headersHelper`, not a secret in the URL.

### E2. Plugin layout inside the zip

"The manifest is optional. Without it, Claude Code loads the components it finds in the standard layout," and the plugin name comes from the marketplace entry ([Plugin manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference)). "A plugin with `SKILL.md` at its root, no `skills/`, and no `skills` key loads as a single skill" ([Plugin manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference)). For an archive, "the plugin root may be at the top of the zip or one directory down" ([marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference)). Plugin skills are namespaced as `/plugin-name:skill-name` ([Claude Code skills](https://code.claude.com/docs/en/skills)).

#### Inference

- A zip of `my-skill/SKILL.md`, with no `.claude-plugin/plugin.json`, should load as a one-skill plugin, invoked as `/my-skill:my-skill` when the entry's `name` is `my-skill`. Not tested here.

## F. Cursor (docs now at docs.grok.com)

The Agents Window loads user skills from `~/.agents/skills/` and `~/.cursor/skills/`. "For compatibility", it also loads `~/.claude/skills/` and `~/.codex/skills/`, plus the project equivalents ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). The home-folder table says the editor and the legacy CLI read both `~/.cursor/skills/` and `~/.agents/skills/` ([Customize](https://docs.grok.com/build/agents-window/customize-cursor.md)). Hosted Cloud Agents read neither. A self-hosted worker lists `~/.cursor/skills/` in the `/` menu, but shows `~/.agents/skills/` only to the agent, not in the menu ([Customize](https://docs.grok.com/build/agents-window/customize-cursor.md)). Only `~/.cursor/skills/` syncs to Cloud Agents ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)).

Not confirmed: what Cursor does with two skills of the same `name` in different directories. The skills page, the skills help page, and the Customize page say nothing about duplicates or precedence.

**Observed**, from the skill list given to this agent session, which ran in the Cursor/Grok Build agent harness on this machine. This is a single observation, not documented behavior:

- `~/.cursor/skills/code-review` and `~/.agents/skills/code-review` are different directories with different `SKILL.md` contents. `~/.claude/skills/code-review` is a symlink to the `~/.agents` copy.
- The session listed `code-review` once, with the `~/.cursor/skills` path.
- Skills present in both `~/.claude/skills` (as a symlink) and `~/.agents/skills`, such as `tdd`, were listed once, with the `~/.claude/skills` path.

#### Inference

- Because `npx skills add ... -g -a cursor` writes to `~/.agents/skills` (A3), and Cursor also reads `~/.claude/skills`, the two copy blocks put two copies in front of Cursor. Which one wins is undocumented.
- A Cursor user who installs with `-a cursor` gets no Cloud Agent sync, because only `~/.cursor/skills/` syncs.

## Sources opened

Fetched 2026-12-02 unless noted. Code links are at the commits named.

skills CLI (`vercel-labs/skills` at `e097e34892e30a76539f93a228a84a321321c2f7`; npm `skills@1.10.0`):

- https://github.com/vercel-labs/skills (cloned)
- src/sources/parser.ts, src/sources/download.ts, src/sources/archive.ts, src/sources/wellknown.ts
- src/commands/add/add.ts, src/commands/add/well-known.ts, src/commands/add/pipeline.ts, src/commands/add/targets.ts
- src/commands/update/update.ts, src/commands/update/notice.ts, src/commands/remove.ts
- src/agents/definitions.ts, src/agents/installer.ts, src/skills/discovery.ts, src/skills/sanitize.ts
- src/lock/global.ts, src/utils/telemetry.ts, src/security/audit.ts, src/diagnostics.ts
- package.json, README.md, docs/commands.md, docs/agents.md, docs/troubleshooting.md, docs/api.md
- .github/workflows/ci.yml, .github/workflows/e2e.yml
- `npm view skills version dist-tags`

Vercel and Next.js:

- https://vercel.com/docs/functions/limitations
- https://vercel.com/docs/limits
- https://vercel.com/kb/guide/how-to-bypass-vercel-body-size-limit-serverless-functions
- https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions
- https://nextjs.org/docs/app/api-reference/config/next-config-js/proxyClientMaxBodySize (also requested as `.../middlewareClientMaxBodySize`, which answered with the same page)
- https://nextjs.org/docs/app/api-reference/file-conventions/route

Supabase, Google, PostgreSQL, PostgREST:

- https://supabase.com/docs/guides/auth/social-login/auth-google (redirected to `/social-sign-in/auth-google`)
- https://supabase.com/docs/guides/auth/auth-hooks
- https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/platform/free-project-pausing.md
- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/guides/platform/database-size.md
- https://supabase.com/docs/guides/storage/serving/downloads
- https://supabase.com/docs/guides/storage/uploads/standard-uploads
- https://supabase.com/docs/guides/storage/uploads/file-limits
- https://supabase.com/docs/guides/storage.md, https://supabase.com/docs/guides/storage/buckets/fundamentals.md, https://supabase.com/docs/guides/database/json.md, https://supabase.com/docs/guides/api.md
- https://supabase.com/llms.txt (https://supabase.com/llms-full.txt returned 404)
- https://supabase.com/docs/reference/javascript/storage-from-createsignedurl and `.../storage-from-createsigneduploadurl` (client-rendered HTML; not used)
- https://github.com/supabase/auth at `de07a71a7245e11076c5cc385afd6cd55b71ef76`: internal/api/provider/google.go, oidc.go, provider.go
- https://github.com/supabase/storage at `6185eb169e677eab14b112fda8d40be40976feaf`: src/http/routes/object/getSignedURL.ts, getSignedUploadURL.ts, src/internal/auth/jwt.ts, src/config.ts
- https://github.com/supabase/supabase-js at `4804bc062079f6e39e867beb63820ad8a6257bcf`: packages/core/storage-js/src/packages/StorageFileApi.ts
- https://developers.google.com/identity/openid-connect/openid-connect
- https://www.postgresql.org/docs/current/limits.html
- https://www.postgresql.org/docs/current/datatype-binary.html
- https://docs.postgrest.org/en/stable/references/api/media_type_handlers.html
- https://docs.postgrest.org/en/stable/how-tos/providing-images-for-img.html

Claude and Anthropic:

- https://support.claude.com/en/articles/12512180-using-skills-in-claude (redirected to `12512180-use-skills-in-claude`)
- https://support.claude.com/en/articles/12512198-creating-custom-skills (redirected to `12512198-how-to-create-custom-skills`)
- https://support.claude.com/en/articles/13119606-provision-and-manage-skills-for-your-organization
- https://platform.claude.com/docs/en/build-with-claude/skills-guide.md
- https://platform.claude.com/docs/en/api/beta/skills/create.md
- https://platform.claude.com/docs/en/api/skills/create.md
- https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview.md
- https://code.claude.com/docs/en/skills.md
- https://code.claude.com/docs/en/plugins/create-marketplace.md
- https://code.claude.com/docs/en/plugins/host-marketplace.md
- https://code.claude.com/docs/en/plugins/marketplace-reference.md
- https://code.claude.com/docs/en/plugins/manifest-reference.md (requested as `plugins-reference.md`)
- https://code.claude.com/docs/en/plugins/loading.md
- https://code.claude.com/docs/en/plugins/install.md
- https://code.claude.com/docs/en/plugins/publish.md
- https://code.claude.com/docs/en/plugins/security.md

OpenAI:

- https://help.openai.com/en/articles/20001066-skills-in-chatgpt
- https://learn.chatgpt.com/docs/enterprise/skills.md
- https://learn.chatgpt.com/docs/skills-and-plugins.md
- https://learn.chatgpt.com/docs/build-skills.md

Cursor / Grok Build docs:

- https://docs.grok.com/build/agents-window/skills.md
- https://docs.grok.com/build/agents-window/help/customization/skills.md
- https://docs.grok.com/build/agents-window/customize-cursor.md
- https://docs.grok.com/build/features/skills-plugins-marketplaces.md

Local runs (macOS, Node v24.22.1, `npx -y skills@1.10.0`, throwaway `HOME`, `DISABLE_TELEMETRY=1`, local `python3 -m http.server`):

- `add` with `-g -a claude-code -y`, with `-g -a cursor -y`, and with `-g -a claude-code -a cursor -y`
- Zips with a single top-level folder, with `SKILL.md` at the root, with folder and `name` that differ, and with no file extension
- Re-install over a local edit
- `check`, `update -g -y`, and `list -g`
- `add` with a root `/.well-known/agent-skills/index.json` present on the same host

Not opened, so not used: the claude.ai upload size limit (not found in the articles opened), the ChatGPT upload format, a Windows run of the CLI, and the before-user-created hook payload for a real Google signup.
