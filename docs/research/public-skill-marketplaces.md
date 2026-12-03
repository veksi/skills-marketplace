# Public skill distribution and install mechanisms

Scope: first-party products, the Agent Skills format, and documented install commands for sharing AI agent skills, judged only for what an internal company catalog would have to interoperate with.

Date: 2026-12-02

Method: primary sources only. Each factual sentence below is tied to a page that owns the claim. Pages were fetched on 2026-12-02. Where a page names a product version or a docs date, that is quoted. Claims that could not be opened are omitted. The Agent Skills client showcase lists many more products than this note verifies; a listing there is not treated as an install specification.

## Agent Skills format

Agent Skills is an open format whose documentation lives at [agentskills.io](https://agentskills.io/) and whose source repository is [github.com/agentskills/agentskills](https://github.com/agentskills/agentskills/blob/main/README.md). The repository states that the format was originally developed by Anthropic and released as an open standard, that code in the repository is Apache 2.0, and that the documentation is CC-BY-4.0 ([README](https://github.com/agentskills/agentskills/blob/main/README.md)). The same overview says a skill is a folder with a `SKILL.md` file that includes at least `name` and `description`, and that skills may also bundle scripts, references, and templates ([overview](https://agentskills.io/)).

The specification’s minimum layout is a directory containing `SKILL.md`, with optional `scripts/`, `references/`, `assets/`, and any other files ([specification](https://agentskills.io/specification)). `SKILL.md` must be YAML frontmatter followed by Markdown ([specification](https://agentskills.io/specification)).

Frontmatter fields in the specification:

| Field | Required | Constraints the spec states |
| --- | --- | --- |
| `name` | Yes | 1–64 characters; lowercase letters, numbers, and hyphens; must not start or end with a hyphen; must not contain `--`; must match the parent directory name |
| `description` | Yes | 1–1024 characters; non-empty; what the skill does and when to use it |
| `license` | No | License name or a reference to a bundled license file |
| `compatibility` | No | 1–500 characters if present; environment requirements such as product, packages, or network |
| `metadata` | No | Map of string keys to string values; clients may store extra properties here |
| `allowed-tools` | No | Space-separated pre-approved tools; marked experimental, and support may vary by agent |

Those constraints are from the [specification](https://agentskills.io/specification). The spec’s own example puts `version: "1.0"` under `metadata`, next to `author`; `version` is not a top-level field ([specification](https://agentskills.io/specification)). The body has no format restrictions ([specification](https://agentskills.io/specification)). The spec recommends keeping `SKILL.md` under 500 lines and under 5,000 tokens, and keeping file references one level deep from `SKILL.md` ([specification](https://agentskills.io/specification)).

The specification does not define an install command, a registry, authentication, or a directory on disk. The client-implementation guide says the specification only defines what goes inside a skill directory, and that where to scan is up to the agent ([adding skills support](https://agentskills.io/client-implementation/adding-skills-support)). That guide recommends, as implementation advice rather than a spec requirement, a project path and a user path, and both a client-specific directory and `.agents/skills/` ([adding skills support](https://agentskills.io/client-implementation/adding-skills-support)). It also says project-level skills overriding user-level skills is a convention it observes across implementations, not a rule in the specification ([adding skills support](https://agentskills.io/client-implementation/adding-skills-support)).

Validation in the spec is `skills-ref validate ./my-skill`, which checks frontmatter and naming ([specification](https://agentskills.io/specification)).

### What an agent is specified to load

The specification’s progressive-disclosure model is three stages: at startup, load `name` and `description` (described as about 100 tokens); when the skill is activated, load the `SKILL.md` body; load files such as those in `scripts/`, `references/`, or `assets/` only when required ([specification](https://agentskills.io/specification)). The overview states the same three stages as discovery, activation, and execution ([overview](https://agentskills.io/)). The implementation guide tells client authors to discover subdirectories that contain a file named exactly `SKILL.md`, and to consider a trust check before loading project skills from a repository the user has not marked trusted ([adding skills support](https://agentskills.io/client-implementation/adding-skills-support)).

The client showcase at [agentskills.io/clients](https://agentskills.io/clients) describes itself as “Agent products that support the Agent Skills format.” Its JSON-LD `dateModified` on the HTML page fetched 2026-12-02 is `2026-08-09T20:36:26.133Z`. The Markdown export at [agentskills.io/clients.md](https://agentskills.io/clients.md) contained only the title and no product list. The HTML page embeds a client list with each product’s docs URL. This note follows only the docs that were opened, named in the sections below. A showcase entry is not evidence of an install command.

## Claude and Claude Code

Claude Code documents skills at [code.claude.com/docs/en/skills](https://code.claude.com/docs/en/skills). That page says Claude Code skills follow the Agent Skills open standard and extend it with invocation control, subagent execution, and dynamic context injection ([skills](https://code.claude.com/docs/en/skills)). A skill’s body loads only when it is used, unlike `CLAUDE.md` content ([skills](https://code.claude.com/docs/en/skills)). In a regular session, skill descriptions are loaded into context and full skill content loads when invoked ([skills](https://code.claude.com/docs/en/skills)).

### Where Claude Code loads a skill

| Location | Path | What the docs say loads it |
| --- | --- | --- |
| Enterprise | `.claude/skills/<skill-name>/SKILL.md` in the managed settings directory | All users on machines where the organization deploys it |
| Personal | `~/.claude/skills/<skill-name>/SKILL.md` | All projects on that machine, not Cowork or cloud sessions |
| Project | `.claude/skills/<skill-name>/SKILL.md` | Sessions in that repository; commit it to share with the team |
| Nested | `<subdir>/.claude/skills/<skill-name>/SKILL.md` | Sessions started in or below that subdirectory |
| Additional directory | `.claude/skills/` inside a directory passed with `--add-dir` | That session |
| Plugin | `<plugin>/skills/<skill-name>/SKILL.md` | Wherever the plugin is enabled, invoked as `/plugin-name:skill-name` |
| claude.ai account | Skills enabled on the account | Cowork, cloud sessions, and terminal sessions signed in with that account |

That table is from [Extend Claude with skills](https://code.claude.com/docs/en/skills). When two of enterprise, personal, and project skills share a name, enterprise wins over personal, and personal wins over project ([skills](https://code.claude.com/docs/en/skills)). A plugin skill still loads beside them because it is namespaced ([skills](https://code.claude.com/docs/en/skills)).

Claude Code’s frontmatter table says every field is optional and only `description` is recommended ([skills](https://code.claude.com/docs/en/skills)). If `name` is omitted, the command defaults to the directory name; if `name` is set, that becomes the command, and the directory name also invokes the skill ([skills](https://code.claude.com/docs/en/skills)). That is looser than the specification’s rule that `name` is required and must match the directory ([specification](https://agentskills.io/specification)). Claude Code also documents fields that are not in the spec, including `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `disallowed-tools`, `model`, `effort`, `context`, `agent`, `background`, `hooks`, `paths`, and `shell` ([skills](https://code.claude.com/docs/en/skills)). `allowed-tools` in Claude Code grants tools without a permission prompt for the turn that invokes the skill ([skills](https://code.claude.com/docs/en/skills)). `metadata` is not acted on by Claude Code ([skills](https://code.claude.com/docs/en/skills)). `license` and `compatibility` are accepted and not acted on ([skills](https://code.claude.com/docs/en/skills)).

The same page says claude.ai skill uploads, the Skills API, and `package_skill.py` from [anthropics/skills](https://github.com/anthropics/skills) allow only `name`, `description`, `license`, `compatibility`, `metadata`, and `allowed-tools` ([skills](https://code.claude.com/docs/en/skills)). An unexpected key fails packaging or upload with a hard error, and the page quotes: `Unexpected key(s) in SKILL.md frontmatter: argument-hint. Allowed properties are: allowed-tools, compatibility, description, license, metadata, name` ([skills](https://code.claude.com/docs/en/skills)). Claude Code-only body features such as dynamic context injection do not function in claude.ai chat or through the API ([skills](https://code.claude.com/docs/en/skills)).

Cowork and cloud sessions do not read `~/.claude/skills/` on the user’s machine; they load skills enabled for the claude.ai account ([skills](https://code.claude.com/docs/en/skills)). Terminal sessions signed in with that account download those skills into `~/.claude/skills/synced/` and refresh them while the session runs; the docs say this sync requires Claude Code v2.1.273 or later, and that Claude Code downloads synced skills and never uploads local edits ([skills](https://code.claude.com/docs/en/skills)).

### Claude Code plugins and marketplaces

A Claude Code plugin is a directory of skills, agents, hooks, MCP servers, or other components installed and loaded as one unit, usually with `.claude-plugin/plugin.json` ([plugins overview](https://code.claude.com/docs/en/plugins/overview)). A marketplace is a catalog that lists plugins and where to fetch each one ([plugins overview](https://code.claude.com/docs/en/plugins/overview)). The marketplace file is `.claude-plugin/marketplace.json`, and it requires `name`, `owner`, and a `plugins` array; each entry needs `name` and `source` ([create a marketplace](https://code.claude.com/docs/en/plugins/create-marketplace)).

Documented plugin sources include a relative path inside the marketplace, `github` (`owner/repo`), `git-subdir`, a git `url` on any host, an `archive` zip over HTTPS, `npm`, and a `command` that produces a directory on the installing machine ([create a marketplace](https://code.claude.com/docs/en/plugins/create-marketplace)). Git-based sources can be pinned with `ref` or `sha` ([create a marketplace](https://code.claude.com/docs/en/plugins/create-marketplace)). A relative path that contains `..` fails validation ([create a marketplace](https://code.claude.com/docs/en/plugins/create-marketplace)).

Anthropic publishes an official marketplace, repository [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official), marketplace name `claude-plugins-official`, which Claude Code adds on the first interactive terminal session unless policy blocks it ([Anthropic’s marketplaces](https://code.claude.com/docs/en/plugins/anthropic-marketplaces)). It also publishes a community marketplace, [anthropics/claude-plugins-community](https://github.com/anthropics/claude-plugins-community), marketplace name `claude-community`, which the user adds explicitly ([Anthropic’s marketplaces](https://code.claude.com/docs/en/plugins/anthropic-marketplaces)). The docs say most of the official marketplace comes from partners and other authors, that the catalog changes often, and that the web catalog is [claude.com/marketplace/plugins](https://claude.com/marketplace/plugins), which shows install counts and marks some plugins “Anthropic verified” ([Anthropic’s marketplaces](https://code.claude.com/docs/en/plugins/anthropic-marketplaces)). Anthropic does not review third-party marketplaces ([Anthropic’s marketplaces](https://code.claude.com/docs/en/plugins/anthropic-marketplaces)). The older `claude-code-plugins` marketplace in `anthropics/claude-code` is deprecated ([Anthropic’s marketplaces](https://code.claude.com/docs/en/plugins/anthropic-marketplaces)).

Anthropic’s directory on claude.ai is a separate catalog from those GitHub marketplaces ([Anthropic’s marketplaces](https://code.claude.com/docs/en/plugins/anthropic-marketplaces)). Publishing to it requires a paid claude.ai plan, a GitHub repository, and submission at [claude.ai/directory/manage](https://claude.ai/directory/manage) ([publish](https://code.claude.com/docs/en/plugins/publish)). The official marketplace `claude-plugins-official` does not take submissions through that portal ([publish](https://code.claude.com/docs/en/plugins/publish)). A plugin added from the directory on claude.ai reaches Claude Code as `@synced` ([publish](https://code.claude.com/docs/en/plugins/publish)).

A private marketplace is a repository that needs credentials to clone ([install](https://code.claude.com/docs/en/plugins/install)). Claude Code clones with git credentials already on the machine and does not prompt; `marketplace.json` has no field for a token ([host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)). Anyone who can clone the repository can install from it ([publish](https://code.claude.com/docs/en/plugins/publish)). For users without a git-host account, the docs describe a hosted `marketplace.json` URL, an `archive` zip pinned with `sha256`, or a directory on a shared filesystem ([host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)).

Organization rollout uses managed settings: `extraKnownMarketplaces` registers a marketplace and `enabledPlugins` force-enables `plugin-name@marketplace-name` ([organization plugins](https://code.claude.com/docs/en/plugins/org)). Users cannot override managed settings ([organization plugins](https://code.claude.com/docs/en/plugins/org)). `strictKnownMarketplaces` is an allowlist of marketplace sources, and an empty list blocks every source, including the official marketplace; `blockedMarketplaces` is a blocklist checked first ([organization plugins](https://code.claude.com/docs/en/plugins/org)). `strictPluginOnlyCustomization` can block skills, agents, hooks, and MCP servers from user and project sources ([organization plugins](https://code.claude.com/docs/en/plugins/org)). Setting `enabledPlugins` in a repository’s `.claude/settings.json` does not install the plugin; each contributor still runs the install command, unless the marketplace is a local directory or file with a relative-path source ([organization plugins](https://code.claude.com/docs/en/plugins/org)).

Versioning: if `plugin.json` sets `version` and later commits do not change it, `claude plugin update` reports that the plugin is already at that version and users keep the old copy ([publish](https://code.claude.com/docs/en/plugins/publish)). The docs say to increment `version` on every release or omit it so Claude Code uses the commit SHA ([publish](https://code.claude.com/docs/en/plugins/publish)). Users receive a new copy only when the computed version changes; that version comes from `plugin.json` first, then the marketplace entry ([host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)). Auto-update is on by default for official marketplace names except `knowledge-work-plugins` and `first-party-plugins`, and for marketplaces added from claude.ai; it is off by default for every other marketplace, including community, third-party, and local ones ([install](https://code.claude.com/docs/en/plugins/install)). `marketplace.json` has no field that turns auto-update on; a user or an admin does ([host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)).

Trust: an installed plugin can run hooks, monitors, mods, MCP and LSP servers, and executables on `PATH`, with the user’s privileges, and skills enter Claude’s context as instructions ([plugin security](https://code.claude.com/docs/en/plugins/security)). The install warning quoted in the docs says plugins can run code with access to files and shell, and that Anthropic does not control what is included and cannot verify it ([plugin security](https://code.claude.com/docs/en/plugins/security)). A marketplace that uses an official or community name but is not sourced from `github.com/anthropics/` is refused ([plugin security](https://code.claude.com/docs/en/plugins/security)). An archive whose `sha256` does not match is refused ([plugin security](https://code.claude.com/docs/en/plugins/security)).

The Claude API documents a separate Skills product: list a skill id on the Messages API, or upload custom skills through the Skills API or claude.ai settings ([Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)). That page’s feature metadata says API support is stable and that skill data is not Zero Data Retention eligible ([Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)). It describes the same three load levels: metadata at startup, `SKILL.md` when triggered, and bundled files as needed ([Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)). This note did not open the Skills API request reference, so it does not restate upload endpoints.

## Cursor, as currently published

On 2026-12-02, `https://cursor.com/docs/skills` returned HTTP 308 from Vercel to `https://docs.grok.com/build/agents-window/skills` (response `date: Wed, 02 Dec 2026`). `https://docs.cursor.com/context/rules` returned HTTP 308 to `https://cursor.com/docs`. `https://cursor.com/llms.txt` returned HTTP 308 to `https://docs.grok.com/llms.txt`. The destination index calls the docs “SpaceXSI Docs” and includes a section “Grok Build — Agents Window” ([llms.txt](https://docs.grok.com/llms.txt)). The skills page uses the product name Grok Build and still documents `.cursor/skills`, `.cursor-plugin/`, the legacy CLI name `cursor-agent`, and [cursor.com/marketplace](https://cursor.com/marketplace) ([Agent skills](https://docs.grok.com/build/agents-window/skills.md), [Plugins](https://docs.grok.com/build/agents-window/plugins.md)). This note uses the names printed on those pages.

### Agents Window skills

The Agents Window skills page says Agent Skills is an open standard, that a skill is a portable version-controlled package, and that skills can include scripts, templates, and references ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). At start, skills are discovered from skill directories and the agent decides when they are relevant; typing `/` in Agent chat can invoke a skill for one message ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)).

Documented load paths for the Agents Window are `.agents/skills/` and `.cursor/skills/` at project scope, and `~/.agents/skills/` and `~/.cursor/skills/` at user scope ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). For compatibility it also loads `.claude/skills/`, `.codex/skills/`, `~/.claude/skills/`, and `~/.codex/skills/` ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). It walks a skills root recursively for any `SKILL.md`; the skill’s identity is the folder that contains `SKILL.md`, not a category folder above it ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). A nested project `.cursor/skills/` or `.agents/skills/` is scoped to files under that directory ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)).

Required frontmatter on that page is `name` (lowercase letters, numbers, and hyphens, and it must match the parent folder) and `description` ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). Optional fields documented there are `paths`, `disable-model-invocation`, `icon`, `color`, and `metadata` ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). The legacy `globs` field is still accepted; new skills should use `paths` ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). Optional directories are `scripts/`, `references/`, and `assets/` ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)).

User skills in `~/.cursor/skills/` stay on the machine until the user turns on Sync Skills for Cloud Agents or publishes them to the team ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). Synced skills stay private to that user and are not shared with the team ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). Only `~/.cursor/skills/` syncs; `~/.agents/skills/` does not ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). On Teams and Enterprise, admins can turn that sync off for everyone under Team Settings, Security & Identity ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)).

The page states that skills are not imported on their own from a GitHub repository ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). To bring them in, package them in a plugin and publish through a marketplace: import the repository in Customize with From GitHub Repository, which requires `.cursor-plugin/marketplace.json`, or add it as a team marketplace, then install the plugin ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)).

### Plugins, team marketplaces, and the public marketplace

The plugins page says Grok Build supports the [Agent Plugins](https://agent-plugins.org) open standard and its own plugin format ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). An Agent Plugin has `plugin.json` at the plugin root; a Grok Build plugin has `.cursor-plugin/plugin.json` ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). The page says Grok Build does not expand the standard’s `${PLUGIN_ROOT}` and `${PLUGIN_DATA}` variables in `mcp.json`, and to use `${CURSOR_PLUGIN_ROOT}` ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)).

Install in the Agents Window is a UI flow: open Customize, find the plugin, select Install, and choose project or user scope ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Local development uses `~/.cursor/plugins/local/<plugin>` ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). On Enterprise, Allow local plugin imports is off by default and also controls Import from Disk ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). The only deeplink printed on that page is for MCP servers, `cursor://anysphere.cursor-deeplink/mcp/install?name=$NAME&config=$BASE64_ENCODED_CONFIG`, not for skills ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)).

[cursor.com/marketplace](https://cursor.com/marketplace) is described as the place to discover and install official plugins; plugins are Git repositories submitted through the Grok Build team and manually reviewed before listing ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Submission is at [cursor.com/marketplace/publish](https://cursor.com/marketplace/publish), and the repository must be public ([Plugins reference](https://docs.grok.com/build/agents-window/reference/plugins.md)). Marketplace security says every plugin is open source, manually reviewed, and not automatically updated from source; each update is reviewed again ([Marketplace security](https://docs.grok.com/build/agents-window/help/security-and-privacy/marketplace-security.md)). The same page says plugins are largely markdown and supporting files and that no binaries are shipped, and that plugins respect the MCP allowlist and blocklist ([Marketplace security](https://docs.grok.com/build/agents-window/help/security-and-privacy/marketplace-security.md)). The docs also point at [cursor.directory](https://cursor.directory) for community plugins and MCP servers ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). This note did not open cursor.directory, so it does not describe that site.

Team marketplaces are on Teams and Enterprise plans ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Teams plan: up to one imported team marketplace, and the Default marketplace does not count toward that limit; Enterprise: unlimited ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Import from a repository accepts GitHub, GitLab, Bitbucket, and Azure DevOps URLs ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Admins can restrict a marketplace to Organization Groups, which can sync from an identity provider through SCIM ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Per-plugin installation modes are Default Off, Default On, and Required ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). On a GitHub-imported marketplace, Serve from a synced copy lets members use the marketplace without GitHub access to the source repo; GitLab, Bitbucket, and Azure DevOps imports keep serving from the source ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Enable Auto Refresh on GitHub imports updates when the tracked branch changes, at most once every 10 minutes, and requires the Cursor GitHub App ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). A running Cloud Agent keeps the plugin versions it started with ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)).

Publishing a personal skill, on Teams and Enterprise, is Customize → Skills → open a skill from `~/.cursor/skills/` → Publish ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). The product packs that one skill into a plugin, stores a copy in a repository hosted for the team, and adds it to the Default marketplace ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Installs are opt-in; publishing does not install the skill for anyone else, and the author gets it automatically ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Publishing moves the skill out of `~/.cursor/skills/` into the plugin install folder; updates are Sync changes, and Unpublish returns the skill to the machine ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Admins can turn off Allow Members to Publish; the setting is on by default ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). Admins can later set the plugin to Default On or Required ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)).

A multi-plugin repository uses `.cursor-plugin/marketplace.json` ([Plugins reference](https://docs.grok.com/build/agents-window/reference/plugins.md)). Required marketplace fields are `name`, `owner`, and `plugins`; the file must be 10 MB or smaller ([Plugins reference](https://docs.grok.com/build/agents-window/reference/plugins.md)). Plugin entries can include `keywords`, `tags`, `category`, `version`, and component paths ([Plugins reference](https://docs.grok.com/build/agents-window/reference/plugins.md)). The reference’s skill frontmatter lists only `name` and `description`, and points to the skills page for the full schema ([Plugins reference](https://docs.grok.com/build/agents-window/reference/plugins.md)).

Rules are a different mechanism: `.mdc` files in `.cursor/rules`, user rules, team rules from the dashboard on Team and Enterprise plans, or `AGENTS.md` ([Rules](https://docs.grok.com/build/agents-window/rules.md)). A plain `.md` file in `.cursor/rules` is ignored by the rules system ([Rules](https://docs.grok.com/build/agents-window/rules.md)). Rules can be always applied, applied when the agent decides they are relevant, applied to glob-matched files, or applied only when @-mentioned ([Rules](https://docs.grok.com/build/agents-window/rules.md)).

### Terminal UI

The Terminal UI page is separate ([Skills, plugins, and marketplaces](https://docs.grok.com/build/features/skills-plugins-marketplaces.md)). It says Grok discovers skills from `./.grok/skills/` walked up to the repo root, `~/.grok/skills/`, an enabled plugin’s `skills/` directory, and extra paths in `~/.grok/config.toml` ([Terminal UI](https://docs.grok.com/build/features/skills-plugins-marketplaces.md)). It also reads `~/.agents/skills/` ([Terminal UI](https://docs.grok.com/build/features/skills-plugins-marketplaces.md)). `SKILL.md` frontmatter fields it documents include `name`, `description`, `when-to-use`, `paths`, `allowed-tools`, `argument-hint`, `user-invocable`, `disable-model-invocation`, and `metadata` ([Terminal UI](https://docs.grok.com/build/features/skills-plugins-marketplaces.md)). On that page, `allowed-tools` does not grant or restrict tools, and extra keys are ignored ([Terminal UI](https://docs.grok.com/build/features/skills-plugins-marketplaces.md)). It says it accepts `model`, `effort`, `license`, and `compatibility` and does not apply them ([Terminal UI](https://docs.grok.com/build/features/skills-plugins-marketplaces.md)). Marketplace sources come from `[[marketplace.sources]]` in `~/.grok/config.toml` and `~/.grok/plugins/known_marketplaces.json` ([Terminal UI](https://docs.grok.com/build/features/skills-plugins-marketplaces.md)). That page does not print a shell install command. It says Grok reads Claude Code marketplaces, plugins, skills, MCP servers, agents, hooks, and `CLAUDE.md` alongside `.grok/` with no extra setup ([Terminal UI](https://docs.grok.com/build/features/skills-plugins-marketplaces.md)). The Agents Window skills page says `~/.agents/skills/` is the only directory both the Agents Window and the Terminal UI read ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)).

## OpenAI: ChatGPT and Codex

`https://developers.openai.com/codex/skills/` redirected, on 2026-12-02, to [learn.chatgpt.com/docs/build-skills](https://learn.chatgpt.com/docs/build-skills). That page says skills extend ChatGPT and Codex, build on the open agent skills standard, and are the authoring format; plugins distribute skills and connectors through a universal plugin directory shared by ChatGPT and Codex ([Build skills](https://learn.chatgpt.com/docs/build-skills)). Standalone skills are available in the ChatGPT desktop app, Codex CLI, and the IDE extension; skills bundled in plugins are also available in Chat and Work on the web, desktop, and mobile ([Build skills](https://learn.chatgpt.com/docs/build-skills)).

ChatGPT and Codex start with each skill’s name and description, then load the full `SKILL.md` when they decide to use the skill ([Build skills](https://learn.chatgpt.com/docs/build-skills)). In Codex the initial list also includes each skill’s file path, uses at most 2% of the context window or 8,000 characters when the window is unknown, shortens descriptions first, and may omit some skills ([Build skills](https://learn.chatgpt.com/docs/build-skills)). A skill directory requires `SKILL.md` with `name` and `description`, and may include `scripts/`, `references/`, `assets/`, and optional `agents/openai.yaml` ([Build skills](https://learn.chatgpt.com/docs/build-skills)). Explicit invocation is `@` in ChatGPT, and `/skills` or `$` in Codex CLI or the IDE extension; implicit invocation matches `description` ([Build skills](https://learn.chatgpt.com/docs/build-skills)).

Codex local locations ([Build skills](https://learn.chatgpt.com/docs/build-skills)):

| Scope | Location |
| --- | --- |
| `REPO` | `$CWD/.agents/skills`, parent `.agents/skills` inside a Git repository, and `$REPO_ROOT/.agents/skills` |
| `USER` | `$HOME/.agents/skills` |
| `ADMIN` | `/etc/codex/skills` |
| `SYSTEM` | Bundled with Codex, including `skill-creator` and `skill-installer` |

If two skills share the same `name`, Codex does not merge them; both can appear in skill selectors ([Build skills](https://learn.chatgpt.com/docs/build-skills)). Codex follows symlinked skill folders ([Build skills](https://learn.chatgpt.com/docs/build-skills)). `[[skills.config]]` in `~/.codex/config.toml` can disable a skill by absolute `path` or by `name` without deleting it ([Build skills](https://learn.chatgpt.com/docs/build-skills)).

Curated local installs use the bundled installer inside Codex, for example `$skill-installer linear` ([Build skills](https://learn.chatgpt.com/docs/build-skills)). The same page says you can prompt the installer to download skills from other repositories, and that Codex detects newly installed skills automatically, with a restart if one does not appear ([Build skills](https://learn.chatgpt.com/docs/build-skills)). It says to prefer plugins for reusable distribution of your own skills ([Build skills](https://learn.chatgpt.com/docs/build-skills)).

The repository [openai/skills](https://github.com/openai/skills/blob/main/README.md) labels itself deprecated and points authors to the OpenAI Plugins repository and a build-plugins guide. Its README still shows `$skill-installer gh-address-comments` and a natural-language install of a GitHub directory URL, then says to restart Codex ([openai/skills README](https://github.com/openai/skills/blob/main/README.md)). Because that file says the repository is deprecated, this note does not treat those URL examples as the current install specification. The current build-skills page does not print a URL-shaped installer command ([Build skills](https://learn.chatgpt.com/docs/build-skills)).

Plugins are browsed and installed from a Plugins tab on the web and in the ChatGPT desktop app: search or browse, open details, select the plus button ([Plugins](https://learn.chatgpt.com/docs/plugins)). The directory tabs named there are OpenAI, the workspace name, and Personal ([Plugins](https://learn.chatgpt.com/docs/plugins)). In Codex CLI the documented entry is to run `codex`, then `/plugins`, and install from the plugin browser; the page does not show a non-interactive `codex plugin install` shell command ([Plugins](https://learn.chatgpt.com/docs/plugins)). Workspace admins import a GitHub marketplace under Admin; public and private GitHub repositories are supported, and the admin’s GitHub account must be able to read the marketplace and every repository it references ([Import and sync plugins from GitHub](https://learn.chatgpt.com/docs/enterprise/plugin-management)). Supported marketplace files are `.agents/plugins/marketplace.json`, `.claude-plugin/marketplace.json`, and a standalone `.claude-plugin/plugin.json` ([plugin management](https://learn.chatgpt.com/docs/enterprise/plugin-management)). Entries can reference native plugins with `.codex-plugin/plugin.json`, Claude-compatible plugins, Agent Plugins 1.0 packages, or supported skill packages ([plugin management](https://learn.chatgpt.com/docs/enterprise/plugin-management)). A branch receives later updates; a fixed commit keeps the selected version; new marketplaces check for updates daily, and Sync now is available ([plugin management](https://learn.chatgpt.com/docs/enterprise/plugin-management)). Workspace installation settings named on that page are `AVAILABLE`, `INSTALLED_BY_DEFAULT`, `NOT_AVAILABLE`, `ON_INSTALL`, and `ON_USE`, and import does not apply those from the repository ([plugin management](https://learn.chatgpt.com/docs/enterprise/plugin-management)). Workspace import currently only supports GitHub repositories ([plugin management](https://learn.chatgpt.com/docs/enterprise/plugin-management)).

Skill controls says ChatGPT workspace skills, local filesystem skills, and plugin-packaged skills have separate lifecycle and access controls, and that ChatGPT workspace controls do not install local filesystem skills or plugins ([Skill controls](https://learn.chatgpt.com/docs/enterprise/skills)).

## Gemini CLI

Gemini CLI documents Agent Skills as based on the Agent Skills open standard ([Agent Skills](https://geminicli.com/docs/cli/skills.md)). At session start it injects the name and description of enabled skills; activation calls `activate_skill`; the user sees a confirmation prompt with the skill name, purpose, and directory path; after approval the `SKILL.md` body and folder structure are added to the conversation and the skill directory is added to allowed file paths ([Agent Skills](https://geminicli.com/docs/cli/skills.md)).

Discovery order, lowest precedence to highest, is built-in skills, extension skills, user skills in `~/.gemini/skills/` or `~/.agents/skills/`, then workspace skills in `.gemini/skills/` or `.agents/skills/` ([Agent Skills](https://geminicli.com/docs/cli/skills.md)). A higher-precedence location wins on name collision; within user or workspace, `.agents/skills/` wins over `.gemini/skills/` ([Agent Skills](https://geminicli.com/docs/cli/skills.md)).

The terminal command is `gemini skills install <git-url-or-local-directory>`, with `--scope user` (default) or `--scope workspace`, `--path` for a subdirectory of a Git repository, and `--consent` to skip the install confirmation ([Agent Skills](https://geminicli.com/docs/cli/skills.md)). The documented example is `gemini skills install https://github.com/user/repo.git --consent` ([Agent Skills](https://geminicli.com/docs/cli/skills.md)). Uninstall is `gemini skills uninstall my-skill --scope workspace` ([Agent Skills](https://geminicli.com/docs/cli/skills.md)). In a session, `/skills link <path>` links a local directory, and `/skills reload` refreshes discovery ([Agent Skills](https://geminicli.com/docs/cli/skills.md)).

A getting-started page says skills under the workspace `.gemini/skills/` load only when that folder is trusted, via `/trust`, and that user skills under `~/.gemini/skills/` are not affected by that trust check ([Get started with Agent Skills](https://geminicli.com/docs/cli/tutorials/skills-getting-started/)). That page also says `SKILL.md` is discovered at the skills-directory root or one directory deep, that the filename must be exactly `SKILL.md`, and that a missing `name` or `description`, or any text before the opening `---`, causes the file to be skipped ([getting started](https://geminicli.com/docs/cli/tutorials/skills-getting-started/)). It says the skill name comes from the `name` field, not the directory name, and that the characters `: \ / < > * ? " |` in the name are replaced with `-` ([getting started](https://geminicli.com/docs/cli/tutorials/skills-getting-started/)). That last rule differs from the specification’s requirement that `name` match the parent directory and contain only lowercase letters, digits, and hyphens ([specification](https://agentskills.io/specification)).

## GitHub Copilot and VS Code

GitHub’s docs say agent skills are folders of instructions, scripts, and resources, and that the Agent Skills specification is an open standard ([About agent skills](https://docs.github.com/en/copilot/concepts/customizations/agent-skills)). The concepts URL used by the Agent Skills showcase, `docs.github.com/en/copilot/concepts/agents/about-agent-skills`, redirected on 2026-12-02 to that customizations URL. Copilot can use skills in the GitHub Copilot app, Copilot CLI, Copilot cloud agent, Copilot code review, and agent mode in Visual Studio Code, Visual Studio, and JetBrains, with IDE support depending on version ([About agent skills](https://docs.github.com/en/copilot/concepts/customizations/agent-skills)).

Project skill directories are `.github/skills`, `.claude/skills`, or `.agents/skills` ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). Personal skill directories are `~/.copilot/skills` or `~/.agents/skills` ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). `SKILL.md` requires `name` and `description`; `license` is optional; `allowed-tools` can pre-approve tools, and the page warns that pre-approving `shell` or `bash` removes the confirmation step ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). Manual install is download the skill directory and move it into one of those locations ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)).

`gh skill` is documented as public preview and requires GitHub CLI 2.90.0 or later ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). The page says skills are not verified by GitHub and may contain prompt injections, hidden instructions, or malicious scripts, and to inspect with `gh skill preview` first ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). Commands printed there:

- `gh skill search TOPIC`
- `gh skill preview OWNER/REPOSITORY SKILL`
- `gh skill install OWNER/REPOSITORY`
- `gh skill install OWNER/REPOSITORY SKILL`
- `gh skill install OWNER/REPOSITORY SKILL@TAG` or `@SHA`
- `gh skill install OWNER/REPOSITORY SKILL --pin v1.2.0`
- `gh skill install OWNER/REPOSITORY SKILL --agent claude-code --scope user`
- `gh skill update`, `gh skill update SKILL`, `gh skill update --all`
- `gh skill publish`, plus `--dry-run` and `--fix`

`@VERSION` and `--pin` are mutually exclusive ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). By default, skills install for Copilot at project scope; `--agent` selects a host and `--scope` selects scope ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). Install writes provenance into `SKILL.md` frontmatter, including source repository, ref, and tree SHA, and `gh skill update` uses that metadata ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). Pinned skills are skipped by update ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). `gh skill publish` validates against the Agent Skills specification and checks remote settings such as tag protection, secret scanning, and code scanning ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)).

VS Code’s page says Agent Skills follow agentskills.io, and that install of an individual skill is through the Customization Marketplace, which it marks Preview ([Use Agent Skills in VS Code](https://code.visualstudio.com/docs/agent-customization/agent-skills)). Marketplace discovery is enabled by default; an experimental GitHub Feed requires a harness that provides marketplace search, and local sessions do not provide that source ([VS Code skills](https://code.visualstudio.com/docs/agent-customization/agent-skills)). The page does not print a shell install command. It says VS Code does not overwrite an existing skill at the selected destination, tracks the directory of each marketplace-installed skill, and can Repair missing packaged files without changing files the user edited ([VS Code skills](https://code.visualstudio.com/docs/agent-customization/agent-skills)). Copilot reads `name` and `description` at discovery and loads the `SKILL.md` body when it chooses the skill or the user types `/skill-name` ([VS Code skills](https://code.visualstudio.com/docs/agent-customization/agent-skills)).

## Agent Plugins specification

[agent-plugins.org](https://agent-plugins.org/) describes Agent Plugins 1.0.0 as an open, vendor-neutral package for Agent Skills and MCP servers. A plugin directory has required `plugin.json`, optional `skills/` in the Agent Skills format, optional `mcp.json`, and reverse-domain folders for client-specific behavior ([Agent Plugins](https://agent-plugins.org/)). The page says distribution, installation, permissions, user experience, and client-specific capabilities remain under each client’s control ([Agent Plugins](https://agent-plugins.org/)). It says the initial Technical Steering Committee includes core maintainers from Amazon, Cursor, Microsoft, OpenAI, and Vercel ([Agent Plugins](https://agent-plugins.org/)). The specification repository is [github.com/agentplugins/agent-plugins-spec](https://github.com/agentplugins/agent-plugins-spec).

## Public directories that are themselves the product

### skills.sh and the skills CLI

[skills.sh/about](https://www.skills.sh/about) says skills.sh is the open directory for AI agent skills, operated by Vercel, and that it indexes every public skill that ships through the open skills CLI and ranks them by anonymous install telemetry. A skill page shows the source repo, install count, originating organization, agents the skill is most-used on, and security audit results from partners ([About](https://www.skills.sh/about)). Rankings are anonymous, deduplicated install counts from users who opt in; the site says it tracks which skills are installed and on which agents, and not personal information or session content ([About](https://www.skills.sh/about)). Every indexed skill goes through routine security audits by partner providers; skills that fail every partner audit are excluded; the site says it cannot guarantee quality or security and asks people to review `SKILL.md` before installing ([About](https://www.skills.sh/about)).

The CLI repository is [vercel-labs/skills](https://github.com/vercel-labs/skills), MIT licensed, and its README says it requires Node.js 22.20 or later ([README](https://github.com/vercel-labs/skills/blob/main/README.md)). The install command printed there is `npx skills add vercel-labs/agent-skills`, with `--skill` and `-a` to choose a skill and an agent, and `-g` for a global install ([README](https://github.com/vercel-labs/skills/blob/main/README.md)). The CLI reference documents these source shapes ([commands](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)):

- `owner/repo`
- `owner/repo@v1.2.3` to pin a release tag or full commit, together with `--skill`
- `https://github.com/owner/repo`
- a GitHub tree URL that points at one skill directory
- a GitLab URL, an Azure Repos URL, any git URL, and a local path
- a direct `https://` URL to one `SKILL.md` or to a `.zip`, `.tar`, `.tar.gz`, or `.tgz` archive

Private repositories use the same `npx skills add` command and the authentication already configured for that URL: Git credentials, then GitHub CLI, then SSH for GitHub shorthand and HTTPS ([commands](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)). Optional `GITHUB_TOKEN` or `GH_TOKEN` can be set for GitHub API access ([commands](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)). Project scope is the default and writes under the agent’s project skills directory; `-g` writes the global directory ([commands](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)). Install methods are symlink, recommended, or copy ([commands](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)). A lock file, `skills-lock.json`, records the source; `npx skills check` and `npx skills update` use it; `npx skills install` restores it ([commands](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)). Updates from public GitHub repositories are checked against skills.sh security audits, and a medium-or-higher finding, a Socket alert, or a warn/fail status prompts before install unless `-y`, a non-interactive run, or `--bypass-audit` applies ([commands](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)).

The CLI’s own agent table says, among other rows, that `claude-code` uses `.claude/skills/` and `~/.claude/skills/`, `cursor` uses `.agents/skills/` and `~/.cursor/skills/`, `codex` uses `.agents/skills/` and `~/.agents/skills/`, `gemini-cli` uses `.agents/skills/` and `~/.gemini/skills/`, `github-copilot` uses `.agents/skills/` and `~/.copilot/skills/`, and `grok` uses `.grok/skills/` and `~/.grok/skills/` ([Supported agents](https://github.com/vercel-labs/skills/blob/main/docs/agents.md)). That table is the CLI’s install targets. It is not a statement by those vendors that these are their only skill directories. The same file includes a compatibility matrix the CLI maintains, including a claim that `context: fork` is Claude Code-only among the columns it lists ([Supported agents](https://github.com/vercel-labs/skills/blob/main/docs/agents.md)). Treat that matrix as the CLI project’s claim.

The directory’s public API is documented at [skills.sh/docs/api](https://www.skills.sh/docs/api). Endpoints shown there are `GET /api/v1/skills`, `GET /api/v1/skills/search`, `GET /api/v1/skills/curated`, `GET /api/v1/skills/{source}/{skill}`, and `GET /api/v1/skills/audit/{source}/{skill}`. Search has a `q` parameter, minimum 2 characters, and an `owner` filter. The documented authentication is a Vercel OIDC bearer token (`Authorization: Bearer` or `x-vercel-oidc-token`); the page says every authenticated request is logged with team, project, and environment from the verified token, and that the raw token is not stored. This note did not find, on that page, a documented anonymous key or a non-Vercel login. Example response fields include `id`, `slug`, `name`, `source`, `installs`, `sourceType`, `installUrl`, and `url`. The curated endpoint is described as skills from companies that build the technology the skill is about. The numbers in the example JSON are sample payloads on that page, not measurements made for this note.

There is no documented skills.sh flow, on the pages opened, for a private company catalog or for publishing a skill by filling in a web form. Indexing is of public skills that ship through the CLI ([About](https://www.skills.sh/about)).

### mcp.so and Smithery

[mcp.so/skills](https://mcp.so/skills), fetched 2026-12-02, titles itself “Skills — Reusable Capabilities for AI Agents” and says it lists Claude Skills, Codex Skills, and reusable Agent Skills with install commands, source repositories, use cases, and security information. The page shows category filters and the labels All, Official, Featured, Verified, and Most popular, plus Sign In and Submit in the navigation. Its FAQ, on that same page, says skills commonly include a `SKILL.md` file and that installation paths differ between products. The only `npx skills` strings found in the fetched HTML were inside a listed skill’s own summary, not a marketplace-wide install protocol. This note did not open a publish or account flow, so it does not state how an author publishes there, whether listings are reviewed, or whether a private organization scope exists.

[smithery.ai](https://www.smithery.ai/), fetched 2026-12-02, titles itself “Smithery · MCP servers, now part of Arcade” and describes discovering MCP servers that connect agents to tools. The fetched homepage HTML had no occurrence of “skill”. It is a real MCP directory. It is not, on that page, an Agent Skills registry.

## Copy-paste and one-command install

This is the part a catalog can put on a button. Only commands printed by the vendor, or by the skills CLI that owns `npx skills`, are listed. A UI click with no command string is listed as UI, not invented as a shell command.

### Claude Code

Shell install of a plugin, user scope by default ([install](https://code.claude.com/docs/en/plugins/install)):

```bash
claude plugin install commit-commands@claude-plugins-official
claude plugin install formatter@your-org --scope project
```

Scopes are `user` (`~/.claude/settings.json`), `project` (`.claude/settings.json`), and `local` (`.claude/settings.local.json`) ([install](https://code.claude.com/docs/en/plugins/install)). Inside a session, `/plugin install commit-commands@claude-plugins-official` does not install immediately; it opens the plugin details so the user picks a scope ([install](https://code.claude.com/docs/en/plugins/install)).

Add a marketplace, then install ([install](https://code.claude.com/docs/en/plugins/install), [host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)):

| Source shape | Command the docs print |
| --- | --- |
| GitHub `owner/repo` | `/plugin marketplace add your-org/your-marketplace` or the same with `claude plugin marketplace add` |
| Pin a branch or tag | append `#ref`, for example `your-org/plugins#v1.2.0` |
| Git URL on any host | `/plugin marketplace add https://gitlab.example.com/your-group/your-marketplace.git#v1.0.0` |
| Local directory or the JSON file | `/plugin marketplace add ./my-marketplace` |
| Hosted `marketplace.json` | `/plugin marketplace add https://example.com/marketplace.json` |
| Shared filesystem | `/plugin marketplace add /Volumes/shared/claude-plugins` |
| claude.ai marketplace | `claude plugin marketplace add --claudeai claudeai-organization-library` |

`owner/repo` always means github.com; other hosts need a full URL ([host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)).

One command that adds the marketplace and installs the plugin ([install](https://code.claude.com/docs/en/plugins/install), [publish](https://code.claude.com/docs/en/plugins/publish)):

```bash
claude plugin install deploy-helper --marketplace your-org/plugins
```

The docs say the shell form requires Claude Code v2.1.292 or later, and the in-session form `/plugin install deploy-helper --marketplace your-org/your-marketplace` requires v2.1.275 or later ([publish](https://code.claude.com/docs/en/plugins/publish)). A plugin found on [claude.com/marketplace](https://claude.com/marketplace) has a Claude Code button that copies `claude plugin install <name>@claude-plugins-official` ([install](https://code.claude.com/docs/en/plugins/install)).

Update and remove ([install](https://code.claude.com/docs/en/plugins/install)):

```bash
claude plugin update deploy-helper@your-marketplace
claude plugin marketplace update <name>
claude plugin marketplace remove <name>
```

There is no command that updates every plugin at once; updating a marketplace’s listing with no name refreshes listings and leaves installed plugins at their current versions ([install](https://code.claude.com/docs/en/plugins/install)).

A skill that is not a plugin is installed by placing the directory at `~/.claude/skills/<skill-name>/SKILL.md` or `.claude/skills/<skill-name>/SKILL.md` ([skills](https://code.claude.com/docs/en/skills)). One session can also start with `claude --plugin-dir ./deploy-helper` ([publish](https://code.claude.com/docs/en/plugins/publish)).

### Cursor / Grok Build

No shell one-liner for installing a skill or plugin was printed on the Agents Window skills or plugins pages opened for this note. The documented install is Customize → Install, project or user scope ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). A GitHub repository is imported as a marketplace only when it contains `.cursor-plugin/marketplace.json` ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)). Team sharing of one personal skill is the Publish button, not a command ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)). The Terminal UI documents marketplace sources in config files and does not print an install command ([Terminal UI](https://docs.grok.com/build/features/skills-plugins-marketplaces.md)). Copying a folder into `.cursor/skills/`, `.agents/skills/`, `~/.cursor/skills/`, or `~/.agents/skills/` is how a skill is discovered without a marketplace ([Agent skills](https://docs.grok.com/build/agents-window/skills.md)).

### Codex and ChatGPT

Inside Codex, the documented curated install is `$skill-installer linear` ([Build skills](https://learn.chatgpt.com/docs/build-skills)). Plugin install on the web and desktop is the Plugins directory plus button ([Plugins](https://learn.chatgpt.com/docs/plugins)). In Codex CLI it is `/plugins` inside `codex` ([Plugins](https://learn.chatgpt.com/docs/plugins)). A workspace admin imports a GitHub repository that contains `.agents/plugins/marketplace.json` or `.claude-plugin/marketplace.json` ([plugin management](https://learn.chatgpt.com/docs/enterprise/plugin-management)). A local skill is a directory under `.agents/skills` or `$HOME/.agents/skills` ([Build skills](https://learn.chatgpt.com/docs/build-skills)). This note did not find a current OpenAI shell command of the form `codex plugin install name@marketplace`.

### Gemini CLI

```bash
gemini skills install https://github.com/user/repo.git --consent
gemini skills install https://github.com/user/repo.git --scope workspace --path sub/dir
gemini skills uninstall my-skill --scope workspace
```

Those flags are from [Gemini CLI Agent Skills](https://geminicli.com/docs/cli/skills.md). A local directory is also an install source on that page. In a session, `/skills link <path> [--scope user|workspace]` links a local directory ([Agent Skills](https://geminicli.com/docs/cli/skills.md)).

### GitHub Copilot

```bash
gh skill install github/awesome-copilot documentation-writer
gh skill install github/awesome-copilot documentation-writer@v1.2.0
gh skill install OWNER/REPOSITORY SKILL --agent claude-code --scope user
```

Those are from [Adding agent skills for GitHub Copilot](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills). The page says the command is public preview. The fallback with no CLI is to copy the skill directory into `.github/skills`, `.claude/skills`, `.agents/skills`, `~/.copilot/skills`, or `~/.agents/skills` ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)).

### skills CLI, not an agent vendor

```bash
npx skills add owner/repo --skill skill-name -a claude-code -a cursor -y
npx skills add owner/repo@v1.2.3 --skill skill-name
npx skills add https://github.com/owner/repo/tree/main/skills/skill-name
npx skills add ./my-local-skills
npx skills add acme/private-skills
```

Those shapes are from the [skills CLI reference](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) and [README](https://github.com/vercel-labs/skills/blob/main/README.md). `-y` is the non-interactive flag in the reference examples. This command writes files into agent directories. It does not call `claude plugin install` or the Gemini installer.

### What is not a universal URL

There is no URL shape in the Agent Skills specification that every agent installs from ([specification](https://agentskills.io/specification)). Agent Plugins explicitly leaves installation to each client ([Agent Plugins](https://agent-plugins.org/)). A catalog that shows one command per agent is matching what the vendors already document. A catalog that shows one command for every agent is not.

## Implications for an internal marketplace

### Sourced

- The portable package the vendors share is a directory with `SKILL.md`, not a registry record. Required spec fields are `name` and `description`; `name` must match the directory; version, if stored in the spec’s example, sits in `metadata` ([specification](https://agentskills.io/specification)).
- Claude Code will load a skill that uses only those spec fields, and will reject the same file on a claude.ai upload if it contains Claude Code-only frontmatter keys ([skills](https://code.claude.com/docs/en/skills)).
- Claude Code’s copy-paste install is `claude plugin marketplace add <source>` plus `claude plugin install <plugin>@<marketplace>`, or one `claude plugin install <plugin> --marketplace <source>` on the versions named above ([install](https://code.claude.com/docs/en/plugins/install)). The marketplace source can be a private git repository, a `marketplace.json` URL, or a filesystem path ([host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)).
- Claude Code will not download a plugin just because `.claude/settings.json` enables it, except for a local marketplace whose plugins use relative paths ([organization plugins](https://code.claude.com/docs/en/plugins/org)).
- Claude Code updates a cached plugin when its computed version changes, or when `version` is omitted and the commit changes; a third-party marketplace does not auto-update until a user or admin turns that on ([publish](https://code.claude.com/docs/en/plugins/publish), [install](https://code.claude.com/docs/en/plugins/install)).
- An organization can force Claude Code marketplaces and plugins with `extraKnownMarketplaces` and `enabledPlugins`, and can allowlist marketplace sources with `strictKnownMarketplaces` ([organization plugins](https://code.claude.com/docs/en/plugins/org)).
- The Agents Window does not import a bare skill repository; it imports a plugin marketplace that has `.cursor-plugin/marketplace.json`, or a teammate publishes one personal skill from `~/.cursor/skills/` into the team’s Default marketplace ([Agent skills](https://docs.grok.com/build/agents-window/skills.md), [Plugins](https://docs.grok.com/build/agents-window/plugins.md)). That publish is opt-in for teammates unless an admin sets Default On or Required ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)).
- The public Grok Build marketplace requires a public Git repository, open source, and a manual review of each update ([Marketplace security](https://docs.grok.com/build/agents-window/help/security-and-privacy/marketplace-security.md), [Plugins reference](https://docs.grok.com/build/agents-window/reference/plugins.md)). Team marketplaces are a separate, plan-gated path and can be limited to Organization Groups ([Plugins](https://docs.grok.com/build/agents-window/plugins.md)).
- Codex distribution for other people is a plugin in the ChatGPT/Codex directory or a GitHub marketplace a workspace admin imports; local skills are folders under `.agents/skills` ([Build skills](https://learn.chatgpt.com/docs/build-skills), [plugin management](https://learn.chatgpt.com/docs/enterprise/plugin-management)). The admin import accepts a Claude marketplace file as well as a Codex one ([plugin management](https://learn.chatgpt.com/docs/enterprise/plugin-management)).
- Gemini CLI’s copy-paste install is `gemini skills install <git-url-or-local-path>` with an explicit scope, and it asks for consent unless `--consent` is passed ([Agent Skills](https://geminicli.com/docs/cli/skills.md)).
- GitHub’s copy-paste install is `gh skill install OWNER/REPOSITORY SKILL`, with an optional `@TAG` or `@SHA`, and `--agent` can target a host other than Copilot ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)). GitHub says those skills are not verified ([Adding agent skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)).
- The skills CLI’s copy-paste install is `npx skills add <source> --skill <name> -a <agent>`, including private git remotes that the developer can already clone, and it records a lock file ([commands](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)).
- skills.sh ranks public CLI installs and drops a skill that fails every partner audit; it tells people to read `SKILL.md` anyway ([About](https://www.skills.sh/about)).
- Smithery’s own homepage describes MCP servers, not Agent Skills ([Smithery](https://www.smithery.ai/)).
- Name collision rules differ by product. Claude Code prefers enterprise over personal over project ([skills](https://code.claude.com/docs/en/skills)). Gemini CLI prefers workspace over user ([Agent Skills](https://geminicli.com/docs/cli/skills.md)). Codex shows both skills ([Build skills](https://learn.chatgpt.com/docs/build-skills)). The specification does not pick a winner ([adding skills support](https://agentskills.io/client-implementation/adding-skills-support)).

### Inference

Labeled as inference. These are not features a source claimed.

- Inference: a useful internal page is a catalog record plus one copyable command per agent the company actually runs, using the command shapes in the section above, rather than a single “install” button that pretends every agent shares a protocol.
- Inference: the smallest package that stays valid for Claude Code, the Agents Window, Codex, Gemini CLI, and Copilot is a spec-compliant folder, `name` matching the directory, `description` saying when to use it, and no Claude Code-only frontmatter. Usage notes for humans can live outside `SKILL.md`, because agents load the body only after activation and a long body costs context at that moment.
- Inference: for Claude Code, the command worth copying is `claude plugin install <name> --marketplace <git source>`, aimed at a private git marketplace the company already controls, because that path already has versions, private auth via git credentials, org force-install, and an allowlist. A second command that only copies a folder into `~/.claude/skills` has no update channel in the docs.
- Inference: for the Agents Window, a `.cursor-plugin/marketplace.json` in a private git host matches the documented team-marketplace import, and a one-skill plugin matches the product’s own “one skill, one plugin” publish behavior. A bare `SKILL.md` download does not match the documented GitHub import.
- Inference: for Gemini CLI and for people who want a file drop, `gemini skills install <url> --scope user` and `npx skills add <url> --skill <name> -a <agent> -y` are the commands that already accept a git URL. Pinning a tag or commit matters, because several of these tools otherwise follow a branch.
- Inference: do not copy skills.sh’s public install-count ranking, partner-audit exclusion, or Vercel OIDC read API as the company’s trust model. The company’s trust decision is who may publish, which the Claude and team-marketplace docs already model as an admin allowlist and an opt-in or required install.
- Inference: do not copy the public Grok Build marketplace rule that every plugin is open source and manually reviewed by the vendor. An internal catalog’s plugins are private, and that public rule would block them.
- Inference: do not treat Smithery or a generic MCP directory as the skills catalog. MCP install links and skill folders are different objects in the Cursor/Grok Build docs.
- Inference: staleness should be visible in the catalog even when the agent does not phone home. Claude Code skips updates when `version` is unchanged, third-party auto-update is off, and a Cloud Agent keeps the plugins it started with. A page that shows the git ref or version the command installs gives an employee something the agent will not show them later.
- Inference: Google sign-in for the web app is separate from install. None of the install commands opened here take a Google token. They use git credentials, a Claude account, a ChatGPT workspace, GitHub CLI auth, or no account at all for a local path. The catalog can require company login to read the page and still hand the employee a command their agent already knows how to run.
- Inference: description quality is the discovery mechanism agents actually use. Search tags on a website do not enter the agent’s startup list. The spec and the vendor pages all match activation to `description`. A catalog description that never gets copied into `SKILL.md` will not make the agent select the skill.

## Sources opened

Fetched 2026-12-02 unless noted. Redirects are listed as the URL requested and the URL that answered.

Agent Skills:

- https://agentskills.io/
- https://agentskills.io/llms.txt
- https://agentskills.io/specification
- https://agentskills.io/specification.md
- https://agentskills.io/clients
- https://agentskills.io/clients.md
- https://agentskills.io/client-implementation/adding-skills-support.md
- https://github.com/agentskills/agentskills
- https://raw.githubusercontent.com/agentskills/agentskills/main/README.md

Claude:

- https://code.claude.com/docs/llms.txt
- https://code.claude.com/docs/en/skills.md
- https://code.claude.com/docs/en/plugins/overview.md
- https://code.claude.com/docs/en/plugins/install.md
- https://code.claude.com/docs/en/plugins/anthropic-marketplaces.md
- https://code.claude.com/docs/en/plugins/security.md
- https://code.claude.com/docs/en/plugins/org.md
- https://code.claude.com/docs/en/plugins/create-marketplace
- https://code.claude.com/docs/en/plugins/host-marketplace.md
- https://code.claude.com/docs/en/plugins/publish
- https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview

Cursor / Grok Build docs:

- https://cursor.com/docs/skills (HTTP 308 to the next URL)
- https://docs.grok.com/build/agents-window/skills.md
- https://docs.grok.com/llms.txt
- https://docs.grok.com/build/agents-window/plugins.md
- https://docs.grok.com/build/agents-window/reference/plugins.md
- https://docs.grok.com/build/agents-window/rules.md
- https://docs.grok.com/build/agents-window/customize-cursor.md
- https://docs.grok.com/build/features/skills-plugins-marketplaces.md
- https://docs.grok.com/build/agents-window/help/customization/skills.md
- https://docs.grok.com/build/agents-window/help/customization/plugins.md
- https://docs.grok.com/build/agents-window/help/security-and-privacy/marketplace-security.md
- https://docs.cursor.com/context/rules (HTTP 308 to https://cursor.com/docs; that destination was not fetched as a document)
- https://cursor.com/llms.txt (HTTP 308 to https://docs.grok.com/llms.txt)

OpenAI:

- https://developers.openai.com/codex/skills/ (redirected to https://learn.chatgpt.com/docs/build-skills)
- https://learn.chatgpt.com/docs/build-skills.md
- https://learn.chatgpt.com/llms.txt
- https://learn.chatgpt.com/docs/plugins.md
- https://learn.chatgpt.com/docs/enterprise/plugin-management.md
- https://learn.chatgpt.com/docs/enterprise/skills.md
- https://learn.chatgpt.com/docs/skills-and-plugins.md
- https://raw.githubusercontent.com/openai/skills/main/README.md

Gemini CLI:

- https://geminicli.com/docs/cli/skills.md
- https://geminicli.com/docs/cli/tutorials/skills-getting-started/

GitHub and VS Code:

- https://docs.github.com/en/copilot/concepts/agents/about-agent-skills (redirected to the customizations URL below)
- https://docs.github.com/en/copilot/concepts/customizations/agent-skills
- https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills
- https://code.visualstudio.com/docs/copilot/customization/agent-skills (redirected to the next URL)
- https://code.visualstudio.com/docs/agent-customization/agent-skills.md

Agent Plugins, skills.sh, and the other directories:

- https://agent-plugins.org/
- https://www.skills.sh/about
- https://www.skills.sh/docs
- https://www.skills.sh/docs/api
- https://github.com/vercel-labs/skills
- https://raw.githubusercontent.com/vercel-labs/skills/main/README.md
- https://raw.githubusercontent.com/vercel-labs/skills/main/docs/commands.md
- https://raw.githubusercontent.com/vercel-labs/skills/main/docs/agents.md
- https://raw.githubusercontent.com/vercel-labs/skills/main/docs/api.md
- https://mcp.so/skills
- https://smithery.ai/ (redirected to https://www.smithery.ai/)
- https://www.smithery.ai/

Not opened, so not used: the Skills API request reference, cursor.directory, the Agent Plugins normative specification text beyond the homepage, and any client on the agentskills.io showcase other than the products named above.
