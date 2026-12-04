# Skills Marketplace — Tech spec

Status: draft for review
Updated 2026-12-03: agent publish, GitHub sync ([design](../superpowers/specs/2026-12-03-agent-publish-and-github-sync-design.md)); design batch 4 review (admins share the sync actions, Resume syncing, publish source choice)
Updated 2026-12-04: local development sign-in with a personal Google account (§5.5)
Date: 2026-12-03
Implements: [PRD](./prd.md). Acceptance criteria are referenced by ID (for example AC-PUB-2).
Evidence: [plan assumptions fact check](../research/plan-assumptions-fact-check.md) (cited below as "fact check §X"), [public skill marketplaces](../research/public-skill-marketplaces.md).

## 1. Stack

| Concern | Choice | Version at time of writing |
| --- | --- | --- |
| Framework | Next.js App Router, Node.js runtime for all route handlers | `next` 16.5 |
| UI | React, Tailwind CSS | `tailwindcss` 4.3 |
| Client data | TanStack Query (hydrated from Server Components) | `@tanstack/react-query` 5.108 |
| Auth + DB | Supabase Auth (Google), Supabase Postgres | `@supabase/ssr` 0.12, `@supabase/supabase-js` 2.120 |
| Validation | Zod schemas shared by browser and server | `zod` 4.6 |
| Zip read/write | `fflate` in the browser (folder → zip); `yauzl` (read, streaming) and `yazl` (write, Unix modes) on the server | — |
| Frontmatter | `yaml` parser, core schema, no custom tags | — |
| Markdown | `react-markdown` + `remark-gfm`, no `rehype-raw` | — |
| Highlighting | `shiki`, server-side only | — |
| Hosting (pilot) | Vercel Hobby + Supabase Free | — |

Versions are recorded for the spec; pin exact versions in `package.json` at implementation time.

## 2. Architecture

```mermaid
flowchart LR
  Browser -->|session cookie| Next[Next.js on Vercel]
  CLI[npx skills / agent curl] -->|/dl/name/version/token.zip| Next
  Next -->|user JWT, RLS| PG[(Supabase Postgres)]
  Next -->|service role, server only| PG
  Google -->|OIDC| Auth[Supabase Auth]
  Auth -->|before-user-created hook| PG
  Cron[Vercel Cron daily] --> Next
```

- **Reads** in Server Components and route handlers use the user's Supabase client, so RLS applies.
- **Writes** go through route handlers. They check the session and role in code, then call Postgres functions with the service role. RLS has no insert, update or delete policies for client roles, so a leaked publishable key cannot write.
- **`/dl`** and **cron** use the service role. They never run with a user session.
- The service-role key exists only in server environment variables.

## 3. Routes

| Route | Auth | Purpose |
| --- | --- | --- |
| `/login` | public | Google sign-in button |
| `/auth/callback` | public | Code exchange, member upsert, token creation |
| `/` | member | Catalog (search, tags, Starred, sort in query string) |
| `/publish` | member | Publish a new skill |
| `/skills/[name]` | member | Skill page |
| `/skills/[name]/publish` | owner, maintainer | Publish a new version |
| `/skills/[name]/settings` | owner (+ admin for unpublish) | Tags, usage notes, maintainers, unpublish |
| `/skills/[name]/files/[...path]` | member | Read-only highlighted file view |
| `/me` | member | My skills, starred, install token rotate |
| `/admin`, `/admin/{reports,audit,unpublished,users,stats}` | admin | Admin area; 404 for others |
| `/guides/{claude-ai,claude-desktop,chatgpt}` | member | Non-terminal install guides |
| `/install.md` | public | Agent install playbook (§9.3) |
| `/dl/[name]/[version]/[file]` | token | Zip download; `version` is an integer or `latest`; `file` is `<token>.zip` |
| `/api/publish` | member session or publish token (§5.4) | Multipart publish (POST) |
| `/api/skills/[name]/...` | varies | Star, tags, notes, maintainers, unpublish, report, web zip download |
| `/api/admin/...` | admin | Restore, transfer, disable, resolve report |
| `/api/cron/daily` | `CRON_SECRET` | Keep-alive, purge, GitHub sync |
| `/cli/activate` | member | Approve or deny a CLI login (AC-CLI-1) |
| `/cli/infinum-skills.tgz` | public | CLI package tarball, no secrets |
| `/api/cli/device`, `/api/cli/token` | public, rate-limited | Device login (§5.4) |
| `/api/cli/logout` | publish token | `POST` revokes the calling token |
| `/api/cli/whoami` | publish token | `GET` returns the member's email and the token's `expires_at`; 401 when invalid |
| `/api/cli/activate` | member | `POST` Allow or Deny from `/cli/activate`; session and `Origin` checked like every mutating handler (not under the proxy exclusion) |
| `/api/me/cli-tokens/[id]` | member | `DELETE` revokes one of the member's publish tokens |
| `/publish/github` | member | Add skills from a GitHub repository (§11.1) |
| `/api/github/preview` | member | `POST` lists skill folders, licenses and problems for a repo or folder URL |
| `/api/github/add` | member | `POST` publishes the checked skills as version 1 with `channel = sync` |
| `/api/skills/[name]/sync` | owner or admin | `POST` Sync now (AC-SYNC-7) |
| `/api/skills/[name]/sync/stop` | owner or admin | `POST` Stop syncing (AC-SYNC-7) |
| `/api/skills/[name]/sync/resume` | owner or admin | `POST` Resume syncing (AC-SYNC-7) |

`/dl` has exactly three dynamic segments. The CLI's four `.well-known` probes add more segments, so they fall through to 404 (fact check §A1). No route may ever serve `/.well-known/agent-skills/*` or `/.well-known/skills/*` (AC-INS-8); a test asserts it.

Proxy (`proxy.ts`, formerly middleware) refreshes the Supabase session and redirects signed-out visitors, excluding `/login`, `/auth/callback`, `/install.md`, `/dl/*`, `/api/cron/*`, `/cli/infinum-skills.tgz`, `/api/cli/device`, `/api/cli/token`, `/api/cli/logout`, `/api/cli/whoami`, and `/api/publish` requests that carry `Authorization: Bearer`. A signed-out visitor redirected to `/login` returns to the original URL after sign-in (AC-AUTH-1). Proxy must not read request bodies.

## 4. Data model

```sql
create extension if not exists pg_trgm;

-- Config that the auth hook must read inside Postgres. Seeded by migration.
create table allowed_domains (
  domain text primary key check (domain = lower(domain))
);

create table members (
  user_id      uuid primary key references auth.users on delete cascade,
  email        text not null unique,
  name         text not null,
  avatar_url   text,
  hd           text not null,
  last_seen_at timestamptz not null default now(),
  disabled_at  timestamptz,
  created_at   timestamptz not null default now()
);

create table install_tokens (
  token      text primary key,            -- 32 random bytes, base64url, 43 chars
  user_id    uuid not null references members on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index install_tokens_one_active on install_tokens (user_id) where revoked_at is null;

-- Survives purge so the version counter continues (AC-VER-4).
create table skill_names (
  name         text primary key,
  last_version int not null default 0
);

create table skills (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null unique references skill_names,  -- unique until purge (AC-PUB-8)
  owner_id           uuid not null references members,
  author_name        text not null,     -- denormalized from owner for search
  author_email       text not null,
  description        text not null,
  usage_notes        text check (char_length(usage_notes) <= 10000),
  tags               text[] not null default '{}' check (cardinality(tags) <= 5),
  latest_version     int not null,
  first_published_at timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  star_count         int not null default 0,
  download_count     int not null default 0,
  unpublished_at     timestamptz,
  unpublished_by     uuid references members
);
create index skills_live_updated on skills (updated_at desc) where unpublished_at is null;
create index skills_tags on skills using gin (tags);
create index skills_search on skills using gin
  ((name || ' ' || description || ' ' || author_name || ' ' || author_email) gin_trgm_ops);

create table skill_maintainers (
  skill_id uuid references skills on delete cascade,
  user_id  uuid references members,
  primary key (skill_id, user_id)
);

create table skill_versions (
  id            uuid primary key default gen_random_uuid(),
  skill_id      uuid not null references skills on delete cascade,
  version       int not null,
  changelog     text check (char_length(changelog) <= 500),
  skill_md      text not null,          -- full file, for rendering
  frontmatter   jsonb not null,
  warnings      jsonb not null default '[]',
  badges        jsonb not null default '[]',
  zip           bytea not null,         -- built once at publish (§6.6)
  zip_sha256    text not null,
  zip_size      int not null,
  unpacked_size int not null,
  file_count    int not null,
  published_by  uuid not null references members,
  created_at    timestamptz not null default now(),
  unique (skill_id, version)
);

create table skill_files (
  version_id uuid references skill_versions on delete cascade,
  path       text not null,             -- relative to skill root, '/' separators
  size       int not null,
  mode       int not null,              -- 0644 or 0755
  is_text    boolean not null,
  content    bytea not null,
  primary key (version_id, path)
);

create table stars (
  skill_id   uuid references skills on delete cascade,
  user_id    uuid references members on delete cascade,
  created_at timestamptz not null default now(),
  primary key (skill_id, user_id)
);

create table download_events (
  skill_id uuid references skills on delete cascade,
  user_id  uuid references members on delete cascade,
  day      date not null,               -- UTC
  version  int not null,
  channel  text not null check (channel in ('url', 'web')),
  primary key (skill_id, user_id, day)  -- AC-DL-1
);

create table reports (
  id          bigint generated always as identity primary key,
  skill_id    uuid references skills on delete cascade,
  reporter_id uuid not null references members,
  reason      text not null check (char_length(reason) between 1 and 1000),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references members
);

create table audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references members,   -- null for cron
  action     text not null,             -- publish, version, unpublish, restore, purge, transfer,
                                        -- maintainers, tags, notes, user_disable, user_enable, token_rotate,
                                        -- cli_login, cli_token_revoke, sync_blocked, sync_now, sync_stop, sync_resume
  skill_name text,
  target_id  uuid,
  details    jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table rate_limits (
  key          text not null,           -- e.g. 'publish:<user_id>', 'dl:<token>'
  window_start timestamptz not null,
  count        int not null,
  primary key (key, window_start)
);

-- Agent publish (§5.4)
create table cli_device_requests (
  device_code_hash text primary key,    -- SHA-256 of device_code
  user_code        text not null unique, -- 8 chars shown as ABCD-EFGH
  hostname         text not null,
  status           text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  user_id          uuid references members,
  expires_at       timestamptz not null, -- created_at + 10 minutes
  created_at       timestamptz not null default now()
);

create table publish_tokens (
  id           uuid primary key default gen_random_uuid(),
  token_hash   text not null unique,    -- SHA-256 of the 43-char token; plain value only in the CLI
  user_id      uuid not null references members on delete cascade,
  hostname     text not null,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null,    -- created_at + 30 days
  last_used_at timestamptz,
  revoked_at   timestamptz
);

-- GitHub sync (§11.1)
alter table skills add column source text not null default 'internal'
  check (source in ('internal', 'github'));

alter table skill_versions
  add column channel text not null default 'web' check (channel in ('web', 'cli', 'sync')),
  add column source_commit text;        -- upstream commit SHA for channel = 'sync'

create table skill_sources (
  skill_id        uuid primary key references skills on delete cascade,
  repo            text not null,        -- 'owner/name'
  ref             text not null,        -- tracked branch
  path            text not null,        -- skill folder inside the repo
  license_spdx    text not null,
  last_tree_sha   text not null,
  last_commit_sha text not null,
  last_checked_at timestamptz not null default now(),
  status          text not null default 'ok'
    check (status in ('ok', 'blocked', 'source_missing', 'license_changed', 'owner_inactive')),
  status_detail   text,
  sync_now_count  int not null default 0,
  sync_now_day    date,                 -- UTC day sync_now_count applies to
  stopped_at      timestamptz           -- set by Stop syncing, cleared by Resume syncing
);
```

The `alter table` statements keep the original definitions above unchanged in this document; migrations may fold the columns into the `create table` statements.

Counters on `skills` are maintained by the Postgres functions that write stars and downloads, inside the same transaction.

### 4.1 RLS

```sql
create function is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from members
    where user_id = auth.uid() and disabled_at is null
  );
$$;
```

| Table | `select` policy for `authenticated` | Writes |
| --- | --- | --- |
| `members` | `is_member()` | none |
| `skills` | `is_member() and unpublished_at is null` | none |
| `skill_maintainers`, `skill_versions`, `skill_files`, `skill_sources` | `is_member()` and parent skill live | none |
| `stars` | `is_member()` | none |
| `install_tokens` | `user_id = auth.uid()` | none |
| `download_events`, `reports`, `audit_log`, `rate_limits`, `allowed_domains`, `skill_names`, `cli_device_requests`, `publish_tokens` | none | none |

`skill_versions.zip` and `skill_files.content` have column `select` revoked from `authenticated`; file content is read by server code with the service role after an RLS-checked existence query.

RLS never reads `user_metadata`, which users can edit (fact check §C1). Membership is a row only server code writes.

## 5. Authentication

### 5.1 Sign-in flow

1. `/login` calls `signInWithOAuth({ provider: 'google', options: { queryParams: { hd: NEXT_PUBLIC_GOOGLE_HD, prompt: 'select_account' } } })`, where `NEXT_PUBLIC_GOOGLE_HD` is the primary domain. `hd` here only narrows the account chooser (fact check §C1). When the variable is unset (local development, §5.5), `/login` leaves `hd` out.
2. Supabase runs the **Before User Created** hook (Postgres function, available on Free; fact check §C1):

   ```sql
   -- returns {} to allow, or {"error": {"http_code": 403, "message": "..."}} to reject
   hd := event->'user'->'user_metadata'->'custom_claims'->>'hd';
   if hd is null or not exists (select 1 from allowed_domains where domain = lower(hd)) then
     return jsonb_build_object('error', jsonb_build_object(
       'http_code', 403, 'message', 'Only company Google accounts can sign in.'));
   end if;
   return '{}'::jsonb;
   ```

3. `/auth/callback` exchanges the code, then, server-side with the service role:
   - re-reads the user's Google identity and requires `custom_claims.hd` in `allowed_domains` (defence in depth for existing users);
   - rejects if `members.disabled_at` is set (signs out, shows message; AC-AUTH-4);
   - upserts `members` (name, email, avatar, `hd`, `last_seen_at = now()`);
   - creates an install token if the member has no active one.

4. Proxy re-checks membership on each request via a cached `is_member()` call (60-second per-session cache) so a disabled user is signed out on the next request.

**Launch gate (AC-AUTH-2):** before relying on step 2, sign up once with a company account and once with a personal Gmail account on the real project and log the hook payload. The docs do not confirm that `custom_claims.hd` is present in the hook payload for Google sign-ups (fact check §C1, "Not confirmed"). If it is absent:
- fall back in the hook to the email domain plus `user_metadata.email_verified = true` and `app_metadata.provider = 'google'`;
- keep the `hd` check in `/auth/callback`, which reads the stored identity, so non-Workspace accounts on the same domain still fail there.

### 5.2 Admins

`ADMIN_EMAILS` (comma-separated) is read only by server code. Admin route handlers and pages check the session email against it and return 404 otherwise (AC-AUTH-5).

### 5.3 Domain allowlist location

The record says the domain allowlist lives in server config. The Postgres hook cannot read Vercel environment variables, so the allowlist is the `allowed_domains` table, seeded and changed only by migration. It is still a config change, made in the repo; there is no UI.

### 5.4 CLI device login and publish tokens

The CLI (`infinum-skills`, served at `/cli/infinum-skills.tgz`, run with `npx -y https://<app>/cli/infinum-skills.tgz <command>`) authenticates with a publish token obtained through a device login. Commands: `login`, `logout`, `whoami`, `publish <dir> --changelog <text> --confirm-no-confidential [--json]` (AC-CLI-2, AC-CLI-3, AC-CLI-6). Its validators and zipper are the shared modules from §6.1.

Device login (AC-CLI-1):

1. `POST /api/cli/device` with `{ hostname }` → `{ device_code, user_code, verification_url, interval, expires_in: 600 }`. Stores `cli_device_requests` with the hashed `device_code`.
2. The CLI opens `/cli/activate?code=<user_code>` and prints the URL and code.
3. `/cli/activate` (member session) shows the code, the hostname and "Allow the Infinum Skills CLI on <hostname> to publish new versions of skills you own or maintain?" with Allow / Deny. Allow sets `status = approved`, `user_id`; Deny sets `denied`.
4. The CLI polls `POST /api/cli/token` with `device_code` every `interval` seconds. On `approved` the server inserts `publish_tokens` and returns the plain token once, then deletes the request row. `denied` or expiry returns an error; the CLI exits with code 2.

Publish tokens (AC-CLI-5):

- 32 random bytes, base64url; stored as SHA-256. The CLI keeps the plain value in `~/.config/infinum-skills/credentials.json`, mode `0600`, and never prints it.
- Valid when not revoked, `expires_at > now()`, the member is not disabled, and `last_seen_at` (web sign-in) is within 90 days. One token per machine; a member may hold several.
- Accepted only by `POST /api/publish` (`mode = version` only), `/api/cli/logout` and `/api/cli/whoami`. Every other route ignores `Authorization` and uses the session; `/dl` accepts install tokens only. `whoami` calls the server, so a revoked or expired token shows as signed out.
- Bearer requests skip the `Origin` check (§12) because they carry no cookies. Cookie-authenticated requests never read `Authorization`.
- Revoked by `logout`, by `DELETE /api/me/cli-tokens/[id]`, and for all of a member's tokens on disable. `last_used_at` updates on each publish.
- Audit: `cli_login` on approval, `cli_token_revoke` on revoke.

### 5.5 Local development sign-in

Developers can sign in with a personal Google account on a local stack, before the company Workspace setup is in place. Production stays strict: the bypass lives only in local files and settings, and the app refuses to start if it is configured anywhere else.

A personal Gmail account has no `hd` claim, so §5.1 blocks it in four places. Locally:

1. **OAuth client.** Use a separate Google OAuth client in a personal Google Cloud project: user type External, publishing status Testing, with each developer's Gmail address added as a test user. Its redirect URI is the local Supabase Auth callback, `http://127.0.0.1:54321/auth/v1/callback`. `supabase/config.toml` enables Google under `[auth.external.google]` and reads the client ID and secret with `env(...)`, so they stay out of the repo. The company OAuth client is not changed.
2. **`/login`.** `NEXT_PUBLIC_GOOGLE_HD` is unset, so the account chooser shows every account.
3. **Before User Created hook.** `supabase/seed.sql` creates a `dev_allowed_emails` table, inserts the developers' addresses, and replaces the hook function with one that also lets through an address in that table. Supabase applies the seed only to the local database (`supabase db reset`), never to the hosted project, which keeps the strict hook from `supabase/migrations/`.
4. **`/auth/callback`.** When the `hd` check fails, the callback accepts the user if their email is in `DEV_ALLOWED_EMAILS` and `APP_URL` is `http://localhost` or `http://127.0.0.1` on any port. It stores the email domain in `members.hd`.

Guard: on startup, the server throws if `DEV_ALLOWED_EMAILS` is set and either `APP_URL` is not local or `VERCEL_ENV` is set. A unit test covers the guard and the callback rule.

The local stack needs a container runtime for the Supabase CLI. Use Rancher Desktop or Podman; Docker Desktop is not licensed for this.

The bypass does not replace the AC-AUTH-2 launch gate (§5.1). That test runs on the hosted project with the strict hook and checks that a personal Gmail account is rejected.

## 6. Publish pipeline

### 6.1 Client

- Inputs: drag-and-drop folder, folder picker (`webkitdirectory`), or `.zip`.
- A folder is zipped in the browser with `fflate`, skipping `.git/`, `node_modules/`, `__MACOSX/`, `.DS_Store`, `Thumbs.db`.
- Shared Zod and frontmatter validators run in the browser first for instant errors (AC-PUB-11). The server repeats every check.
- Form fields: tags (chips with the nine suggestions plus free text), usage notes (Markdown, ≤ 10,000 chars), changelog (required for v2+, ≤ 500 chars), confidentiality checkbox (AC-PUB-7). The form shows the access notice (AC-PUB-12).
- Submit as `multipart/form-data` to `POST /api/publish` with `mode = new | version` and, for `version`, the `name`.

A route handler, not a Server Action, takes the upload: Server Actions default to a 1 MB body limit including multipart overhead (fact check §B2). The 2 MB cap plus form fields sits under Vercel's 4.5 MB request limit (fact check §B1).

### 6.2 Server limits and unpacking

Order matters; fail fast and store nothing (AC-PUB-10).

1. The caller is a non-disabled member, authenticated by session (`channel = web`) or publish token (`channel = cli`, §5.4); or the GitHub sync acting for the skill's owner (`channel = sync`, §11.1). `channel` comes only from this step and is never read from the request. Rate limit 20 publishes per user per hour for `web` and `cli`; `sync` is limited by §11.1 instead.
2. `Content-Length` and actual bytes ≤ 2 MB.
3. Open with `yauzl` in lazy-entry mode. Reject the upload if any entry:
   - is a symlink (Unix mode `S_IFLNK` in the upper 16 bits of the external attributes) or another non-regular type;
   - is encrypted, or compressed with a method other than stored or deflate;
   - has an absolute path, a `..` segment, a backslash, a NUL, or a control character;
   - sits under `.git/` or `node_modules/` at any depth;
   - collides case-insensitively with another path.
4. Drop `__MACOSX/`, `.DS_Store` and `Thumbs.db` entries.
5. Count inflated bytes while streaming, without trusting header sizes. Abort past 5 MB total, or past 500 entries.
6. Find the root: `SKILL.md` at the zip root, or exactly one top-level directory containing `SKILL.md`. Anything else is rejected. If the root is a directory, its name must equal the frontmatter `name` (AC-PUB-3).

### 6.3 Frontmatter rules

- The file must begin with `---\n` at byte 0, with an optional BOM stripped. Parse with `yaml` using the core schema.
- Required: `name` and `description`, with the spec constraints in AC-PUB-3.
- Accepted keys (AC-PUB-4):

| Group | Keys |
| --- | --- |
| Agent Skills spec | `name`, `description`, `license`, `compatibility` (≤ 500 chars), `metadata` (string → string map), `allowed-tools` (string) |
| Claude Code | `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `disallowed-tools`, `model`, `effort`, `context`, `agent`, `background`, `hooks`, `paths`, `shell` |
| Cursor / Grok Build | `paths`, `disable-model-invocation`, `icon`, `color`, `globs`, `when-to-use` |

  Sources: [Agent Skills spec](https://agentskills.io/specification), [Claude Code skills](https://code.claude.com/docs/en/skills), [Agents Window skills](https://docs.grok.com/build/agents-window/skills.md), [Terminal UI](https://docs.grok.com/build/features/skills-plugins-marketplaces.md). The list lives in one module so new vendor keys need one change.

- Badge `claude-ai-incompatible` when any non-spec key is present or `description` is over 200 characters (AC-PAGE-4; fact check §D1).
- For `channel = sync`, a key outside the table is a warning naming the key, not an error (AC-SYNC-6).

### 6.4 Name checks

- `mode = new`: reject if a `skills` row with that name exists, including soft-deleted rows (AC-PUB-8).
- `mode = version`: the skill must exist and be live, the caller must be owner or maintainer, the frontmatter `name` must equal the skill name, and a changelog is required (AC-PUB-9).
- `mode = version` on a skill with `source = 'github'` is refused with "This skill is synced from GitHub" unless `channel = sync` (AC-CLI-4, AC-SYNC-6).
- A publish token with `mode = new` is refused with a message to publish new skills on the web (AC-CLI-4).

### 6.5 Scanners

Scanners run on every text file. A file counts as text if it decodes as UTF-8 without NUL bytes.

| Check | Result | Rule |
| --- | --- | --- |
| Private key | **block** | `-----BEGIN [A-Z ]*PRIVATE KEY-----` |
| Known tokens | **block** | AWS access key `AKIA[0-9A-Z]{16}`, GitHub `gh[pousr]_[A-Za-z0-9]{36,}` and `github_pat_…`, Slack `xox[abprs]-…`, Google API `AIza[0-9A-Za-z_-]{35}`, Stripe `sk_live_…`, OpenAI and Anthropic `sk-…` / `sk-ant-…`, Supabase JWT whose payload has `"role":"service_role"` |
| Other JWT | warn | Three base64url segments whose first decodes to JSON with `alg`; docs often contain sample JWTs, so this does not block |
| Hidden Unicode | warn | U+200B–U+200D, U+2060, U+FEFF (except a leading BOM), U+202A–U+202E, U+2066–U+2069, U+E0000–U+E007F |
| Pipe to shell | warn | `(curl|wget)[^\n|]*\|\s*(sudo\s+)?(ba|z)?sh` |
| Pre-approved shell | warn | `allowed-tools` contains `bash` or `shell` (case-insensitive) |
| Frontmatter hooks | warn | `hooks` key present; Claude Code runs hook commands |
| Large body | warn | `SKILL.md` over 5,000 tokens, estimated at characters ÷ 4 |
| Outside reference | warn | Synced skills only: a relative Markdown link in `SKILL.md` that resolves outside the skill root; message "references files outside the skill folder" with the paths (AC-SYNC-4) |

Each finding records file, line, rule id and a redacted snippet. A blocking finding returns 422 and names the file and line. Warnings are saved in `skill_versions.warnings`, shown on the form result, and shown on the skill page.

### 6.6 Building the served zip

- One top-level folder named `<name>/` (AC-INS-9; fact check §A2, §D1).
- Entries are sorted by path. Every entry gets the fixed timestamp 1980-01-01 00:00, deflate level 9, and "version made by" set to Unix. The same files therefore always give the same bytes and the same SHA-256, and `npx skills update` sees no false change (fact check §A6).
- File modes:
  - an entry that had the Unix execute bit in the upload gets `0755`;
  - browser folder uploads carry no modes, so a file under `scripts/` whose first bytes are `#!` also gets `0755`;
  - everything else gets `0644`.

  The CLI keeps the execute bit only when the zip stores Unix modes (fact check §A4).
- Built with `yazl`, stored in `skill_versions.zip` with its SHA-256 and size.

### 6.7 Transaction

The route handler calls one Postgres function, `publish_version(payload jsonb)`, with the service role. File contents travel base64-encoded. The payload carries `channel` (`web`, `cli` or `sync`) and, for `sync`, `source_commit`; both are stored on `skill_versions`. The function, in one transaction:

1. `insert … on conflict do nothing` into `skill_names`, then `select … for update` to lock the counter.
2. `mode = new`: insert the `skills` row; the unique name constraint fails a race. `mode = version`: update `latest_version`, `description` and `updated_at`.
3. Increment `last_version`; insert `skill_versions` and its `skill_files`.
4. Delete versions with `version <= new_version - 10` (AC-VER-2).
5. Set tags and usage notes on a new skill.
6. Insert an `audit_log` row (`publish` or `version`) with `details.channel`; this is the only audit row for a successful publish on any channel.
7. Return name and version.

Response 201 → client invalidates the `['skills']` queries and navigates to `/skills/<name>`.

## 7. Catalog and search

One SQL function serves the list:

```
search_skills(q text, tags text[], starred boolean, sort text, cursor jsonb, page_size int default 24)
```

- `q`: `ilike '%' || q || '%'` on the trigram-indexed expression when `length(q) >= 2`, ranked by `similarity()` for tie-breaks inside the chosen sort.
- `tags`: `skills.tags && $tags` (any of; AC-CAT-3).
- `starred`: `exists` against `stars` for `auth.uid()`.
- Sorts, with keyset cursors:

| Sort | Order |
| --- | --- |
| `updated` (default) | `updated_at desc, id` |
| `newest` | `first_published_at desc, id` |
| `stars` | `star_count desc, updated_at desc, id` |
| `downloads` | `download_count desc, updated_at desc, id` |

- Returns an `is_starred` flag per row for the current user.
- Runs as `security invoker`, so RLS applies.

The tag filter's options come from `select distinct unnest(tags) from skills where unpublished_at is null`.

Client: `useInfiniteQuery(['skills', params])`, seeded by the Server Component with `HydrationBoundary`. URL query string is the source of truth for params (AC-CAT-6). Search input debounced 250 ms.

Star toggle: `POST`/`DELETE /api/skills/[name]/star`, which calls `toggle_star` (inserts or deletes the row and adjusts `star_count` in the same transaction). Optimistic update in TanStack Query with rollback on error (AC-STAR-1).

## 8. Skill page and file viewer

- Server Component loads skill, latest version metadata, maintainers, version list, file list (`path`, `size`, `is_text`) and the current user's token.
- Markdown (`SKILL.md` body without frontmatter, usage notes):
  - `react-markdown` with `remark-gfm`, no raw HTML;
  - links get `rel="noopener noreferrer nofollow"`;
  - `img` is rendered as a link to its `src`, so no remote images load (AC-PAGE-2).
- Frontmatter is shown as a key/value table.
- `/skills/[name]/files/[...path]?v=<version>`: text files ≤ 200 KB are highlighted with `shiki` on the server, picking the language from the extension. Larger or binary files show only metadata (AC-PAGE-3).
- Warnings and badges come from `skill_versions.warnings` / `badges`.
- Pages are dynamic and per-user. Each page fetch is one or two SQL round trips.

## 9. Install surfaces

### 9.1 URLs

```
https://<app>/dl/<name>/latest/<token>.zip      # copy blocks (AC-INS-2, AC-INS-3)
https://<app>/dl/<name>/<version>/<token>.zip   # version history
```

- The token sits in the path, not the query string: the CLI skips the lock file for query-string URLs, which breaks `check` and `update` (fact check §A6).
- The accepted cost: the token is written in plaintext to `~/.agents/.skill-lock.json` and printed by `skills list` and `skills update`.
- Per-user tokens make that revocable (AC-TOK-2, AC-TOK-3).

### 9.2 `/dl` handler

1. Parse `file` as `<token>.zip`. Look up the token with the service role. It must not be revoked, its member must not be disabled, and `last_seen_at` must be within 90 days. Otherwise 404 (AC-TOK-4).
2. Rate limit: 120 requests per token per minute.
3. Resolve the skill by name, which must be live, and the version: `latest` maps to `latest_version`; an integer must exist. Otherwise 404.
4. Call `record_download(skill_id, user_id, version, 'url')`: insert into `download_events … on conflict do nothing`, and increment `skills.download_count` only when a row was inserted (AC-DL-1).
5. Stream `zip` as a `ReadableStream`. Streaming avoids Vercel's 4.5 MB buffered-response limit (fact check §B1). Headers:

   ```
   Content-Type: application/zip
   Content-Disposition: attachment; filename="<name>-v<version>.zip"
   Content-Length: <zip_size>
   ETag: "<zip_sha256>"
   Cache-Control: private, no-store
   Referrer-Policy: no-referrer
   X-Robots-Tag: noindex
   ```

   `no-store` stops a CDN from serving revoked or unpublished content and from skipping counts.

The web download (`/api/skills/[name]/versions/[version]/zip`) uses the session instead of a token and records with channel `web`.

### 9.3 `/install.md`

The file is static, public, contains no token, and is served as `text/markdown` with `Cache-Control: public, max-age=300`. It is versioned in the repo at `app/install.md/route.ts`, reading `content/install.md`. Draft:

```markdown
# Install a skill from <Company> Skills

You were given a skill name and a download URL from <app>. Install only that skill.

1. Identify which agent you are and its user-level skills folder:
   Claude Code `~/.claude/skills/`, Cursor `~/.cursor/skills/` or `~/.agents/skills/`,
   Codex `~/.agents/skills/`, Gemini CLI `~/.gemini/skills/`, GitHub Copilot `~/.copilot/skills/`.
   If you are not sure, ask the user before continuing.
2. If a folder with the skill's name already exists there, show the user what would be
   replaced and ask before replacing it.
3. If Node.js 22.20 or newer is available, run:
   `npx skills add "<URL>" -g -a <your agent id>`
   Agent ids: claude-code, cursor, codex, gemini-cli, github-copilot.
   Otherwise download the zip with `curl -fsSL "<URL>" -o <temp>.zip`, and unzip it so that
   `<skills folder>/<name>/SKILL.md` exists. The zip contains one folder named after the skill.
4. Before finishing, read SKILL.md. Tell the user if the skill has a scripts/ folder,
   pre-approves bash or shell in allowed-tools, or defines hooks. Do not run any script.
5. Confirm SKILL.md and every file the zip contained are in place, then report the
   installed path and the version shown in the zip file name or response headers.
6. Do not paste the download URL anywhere else; it contains the user's personal token.
```

### 9.4 Command tab

- The command is built in the browser from checkboxes: `npx skills add "<latest url>" -g -a claude-code -a cursor [-a codex] [-a gemini-cli] [-a github-copilot]`.
- With both default agents, the CLI writes one canonical copy to `~/.agents/skills/<name>` and symlinks `~/.claude/skills/<name>` to it (fact check §A3, §A10). Cursor reads both folders, so it sees the same files.
- No `-y`: the CLI then prints `overwrites: …` and asks `Proceed with installation?` (fact check §A5).
- The tab notes:
  - Node.js 22.20+ is required;
  - tested on macOS and Linux;
  - this command skips the agent's review step;
  - `npx skills update -g` fetches newer versions.

### 9.5 Guides

The guides are static MDX pages, each listing the steps and its source link:

- **claude.ai**: Customize → Skills → "+" → Create skill → Upload a skill, with the downloaded zip. Code execution must be on. The badge explains the 200-character description and the six-key rule. Team/Enterprise owners can provision a skill for the whole organization under Organization settings → Plugins & skills (fact check §D1).
- **Claude Desktop / Cowork**: these use claude.ai account skills, so they follow the claude.ai guide. Signed-in Claude Code 2.1.273+ syncs account skills too (fact check §D3).
- **ChatGPT** (Business, Enterprise, Edu): Plugins → Skills → Add → Upload from your computer. Marked "format not yet confirmed" until tested (fact check §D2).

## 10. Ownership, lifecycle and admin

| Operation | Route → function | Rules |
| --- | --- | --- |
| Edit tags | `PATCH /api/skills/[name]` → `update_skill_meta` | Owner. Tags normalized: trim, lowercase, whitespace → `-`, 1–30 chars, ≤ 5, deduplicated |
| Edit usage notes | same | Owner, ≤ 10,000 chars |
| Maintainers | `PUT /api/skills/[name]/maintainers` | Owner. ≤ 3 existing members, not the owner |
| Unpublish | `POST /api/skills/[name]/unpublish` | Owner or admin. Sets `unpublished_at`, `unpublished_by` |
| Restore | `POST /api/admin/skills/[name]/restore` | Admin, within 30 days. Clears `unpublished_at` |
| Transfer | `POST /api/admin/skills/[name]/transfer` | Admin. New owner must be a member. Updates `author_*`. Removes the new owner from maintainers if present |
| Disable / enable user | `POST /api/admin/users/[id]/disable` | Admin. Sets `disabled_at`, revokes the active install token and all publish tokens. Enable creates a new install token at next sign-in |
| Rotate token | `POST /api/me/token/rotate` | Member. Revokes the old token and inserts a new one in one transaction |
| Report | `POST /api/skills/[name]/report` | Member. Reason 1–1000 chars; 10 reports per user per day |
| Resolve report | `POST /api/admin/reports/[id]/resolve` | Admin |
| Sync now | `POST /api/skills/[name]/sync` | Owner or admin, on a synced skill that is not stopped and not `owner_inactive`. Runs §11.1 daily sync steps 2–4 for this skill and always fetches the current tree, even when it matches `last_tree_sha`, so a change that failed before is checked again. 5 per skill per UTC day, shared between the owner and admins (`skill_sources.sync_now_count`); the sixth call is refused with "You can sync again after 00:00 UTC." |
| Stop syncing | `POST /api/skills/[name]/sync/stop` | Owner or admin. Sets `skill_sources.stopped_at = now()` and `source = 'internal'`, and keeps the row; owner and maintainers publish from then on |
| Resume syncing | `POST /api/skills/[name]/sync/resume` | Owner or admin, on a stopped skill. Clears `stopped_at`, sets `source = 'github'` and `status = 'ok'`; `last_tree_sha` stays, so the next run that sees a different tree publishes it as a new version on top of any versions published while stopped |
| Revoke CLI token | `DELETE /api/me/cli-tokens/[id]` | Member, own tokens. Sets `revoked_at` |

Every row in the table writes `audit_log` in the same transaction (AC-LIFE-4).

Stats (AC-ADM-5) are SQL views over `skills`, `download_events` and `members`. "Teams" are the nine suggested team tags (`ios`, `android`, `frontend`, `backend`, `design`, `pm`, `po`, `management`, `hr`), because members carry no team field.

## 11. Scheduled job

`vercel.json` cron runs `/api/cron/daily` once a day (Hobby allows daily cron jobs). The handler checks `Authorization: Bearer ${CRON_SECRET}`, then:

1. Runs `select count(*) from skills` as database activity (AC-OPS-1). Supabase does not define "low activity", so the pause-warning email to the project owner stays the fallback (fact check §C2).
2. Purges skills with `unpublished_at < now() - interval '30 days'`: deletes the `skills` rows (cascades versions, files, stars, downloads, reports, maintainers) and writes `audit_log` `purge`. `skill_names` rows stay (AC-LIFE-3, AC-VER-4).
3. Deletes `rate_limits` rows older than one day.
4. Runs the GitHub sync (§11.1).

### 11.1 GitHub sync

Adding (`/publish/github`, AC-SYNC-1–3):

- `/publish` starts with "What are you publishing?": "Your own skill" keeps the upload form, "Public skill from GitHub" opens `/publish/github` (AC-SYNC-1).

- Input: a `github.com` repo or folder URL of a public repository. `POST /api/github/preview` reads the tracked branch tree (default branch, or the branch in a folder URL) and returns every folder with a `SKILL.md` for a repo URL, or only that folder for a folder URL: name, description, path, license, and problems (license refused, name taken, unfinished upstream). Folders under a path segment `in-progress`, `draft`, `wip` or `experimental` come back unchecked with "marked unfinished upstream".
- License (AC-SYNC-2): a license file in the skill folder (`LICENSE`, `LICENSE.txt`, `LICENSE.md`, `COPYING`) decides; otherwise the repository license detected by GitHub. Allowed SPDX ids: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0, CC-BY-4.0, Unlicense, 0BSD. Unrecognised text counts as not allowed.
- `POST /api/github/add` publishes each checked skill through §6 as `mode = new`, `channel = sync`, with the shared tags, usage notes and the curator's confidentiality confirmation; inserts `skill_sources`. Each skill succeeds or fails on its own. Version 1 gets `source_commit` and the changelog `Synced from <owner/repo>@<short sha>: <commit subject>`, the same as later synced versions.
- Packing: the sync builds the §6.2 input itself. The folder's files go under one top-level directory named after the frontmatter `name` (so AC-PUB-3 holds even when the upstream folder is named differently), plus the repository license as `LICENSE` when the folder has none (AC-SYNC-4). Only the skill folder is copied. Tree entries with mode `120000` (symlink) or `160000` (submodule) are blocking errors; `100755` sets the execute bit (§6.6). All §6.2 limits apply.

Daily sync (AC-SYNC-5), over rows with `stopped_at is null`, oldest `last_checked_at` first:

1. Owner disabled → `status = owner_inactive`, skip. If the status is `owner_inactive` and the owner is active again (re-enabled, or a new owner after admin transfer), set `ok` and continue.
2. Read the folder's tree SHA on `ref` (one recursive tree call per repo per run). Unchanged → update `last_checked_at`, done.
3. Fetch the folder at that commit, re-run the license rule, then publish through §6 with `mode = version`, `channel = sync`, `source_commit`, publisher = owner, changelog `Synced from <owner/repo>@<short sha>: <commit subject>` truncated to 500 characters. Success writes `status = ok`, `status_detail = null`, `last_tree_sha`, `last_commit_sha`, `last_checked_at`.
4. Failure leaves the latest version unchanged and sets `blocked` (with the finding) or `license_changed`, and still writes `last_tree_sha` (the tree that failed), so that tree is not retried; the next change upstream is. `source_missing` (folder, branch or repo gone) keeps `last_tree_sha` and is checked again every run. Each new failure writes one `sync_blocked` audit row.
5. Stop starting new skills when the run nears the function time limit; the rest wait for the next run.

`GITHUB_TOKEN` (§14) authenticates GitHub API calls to avoid the anonymous rate limit.

## 12. Security summary

| Threat | Control |
| --- | --- |
| Outsider signs in | Hook rejects by `hd`; callback re-checks; RLS requires member row (§5). The local sign-in bypass exists only in `seed.sql` and local settings, and the server refuses to start with it elsewhere (§5.5) |
| Disabled user keeps access | Proxy membership check; token revoked; 90-day expiry |
| Leaked publishable key writes data | No client write policies |
| Leaked install URL | Per-user token, rotation, disable, expiry, `no-store`, `noindex`, 404 on any failure |
| Zip slip, zip bomb, symlink, case collisions | §6.2 |
| Stored XSS from Markdown or file names | No raw HTML; file names rendered as text; viewer escapes via shiki |
| Secrets in uploads | Blocking scanner §6.5 |
| Prompt injection or malicious scripts | Warnings, file viewer, agent playbook asks the agent to report scripts and not run them, report button, unpublish |
| CSRF on route handlers | `SameSite=Lax` session cookies; mutating handlers require `Origin` to equal `APP_URL` |
| Abuse and scraping | `rate_limits` on publish, `/dl`, reports |
| Service-role exposure | Server-only module (`import 'server-only'`); never in client bundles; checked by a build test |
| Stolen publish token | Stored hashed; publish-only scope; 30-day expiry; per-machine revoke on `/me`; revoked on disable; rejected by `/dl`, star, settings and admin routes (§5.4) |
| Malicious upstream change in a synced skill | Same scanners as internal publishes; failure keeps the last good version; Sync now, Stop syncing and unpublish (§11.1) |
| Response headers | CSP `default-src 'self'` with nonces for Next scripts, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` (`no-referrer` on `/dl`) |

## 13. Performance

- **Writes:** every user action is one SQL function call. No cascading client queries.
- **Download path:** a token lookup, a skill/version lookup and `record_download`, then a stream of a pre-built zip. No zip building at request time.
- **Catalog:** keyset pagination, a trigram GIN index, a tags GIN index and stored counters. No `count(*)` per request.
- **Zip bytes:** read with a direct column select returning base64 from a Postgres function (≈ 1.33× rather than hex's 2×; fact check §C3). The 2 MB zip cap keeps this small.
- **Highlighting** runs on the server; the client bundle has no shiki or markdown parser for the file viewer.
- **Database budget:** Supabase Free has a 2 GB database limit (fact check §C2). Worst case per skill is 10 versions × (files ≤ 5 MB + zip ≤ ~2 MB). Expected skills are tens of KB. The stats page shows total database size so the limit is visible.

## 14. Configuration

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client + server | Anon/publishable key |
| `SUPABASE_SECRET_KEY` | server only | Service role |
| `APP_URL` | server | Canonical origin for URLs and Origin checks |
| `ADMIN_EMAILS` | server only | Admin allowlist |
| `CRON_SECRET` | server only | Cron auth |
| `GITHUB_TOKEN` | server only | GitHub API for sync; read-only access to public repositories |
| `NEXT_PUBLIC_GOOGLE_HD` | client | Primary company domain, sent as `hd` to narrow the Google account chooser. Unset locally (§5.5) |
| `DEV_ALLOWED_EMAILS` | server only, local only | Comma-separated personal Google accounts allowed to sign in on a local stack (§5.5). The server refuses to start if it is set outside local development |

Domain allowlist: `allowed_domains` table via migration (§5.3). Supabase migrations, the hook function and RLS live in `supabase/migrations/`. The Google OAuth client and the Supabase project already exist. Local development uses its own OAuth client and `supabase/seed.sql` (§5.5).

## 15. Testing

| Layer | Tool | Covers |
| --- | --- | --- |
| Unit | Vitest | Local sign-in guard and callback rule (§5.5), frontmatter validation, tag normalization, scanners (fixtures per rule), zip reader limits (zip bomb, slip, symlink, case collision fixtures), deterministic zip builder (same input → same SHA-256, modes) |
| Database | pgTAP or Vitest against local Supabase | RLS per table and role, `publish_version` atomicity and pruning, `record_download` idempotency, purge |
| End-to-end UI | Playwright against local Supabase | Publish → catalog → page → star → unpublish → restore |
| End-to-end install | Vitest script running `npx -y skills@<pinned> add <local /dl url> -g -a claude-code -a cursor` with a temp `HOME` | AC-INS-5 (paths, symlink, exec bit), AC-INS-6 (publish v2 then `skills update -g`), AC-INS-9 |
| Route guard | Vitest + `fetch` | `/.well-known/agent-skills/index.json` and `/.well-known/skills/index.json` → 404; the four CLI probe paths under `/dl` → 404 (AC-INS-8) |
| CLI end-to-end | Vitest spawning the built CLI against the local app | AC-CLI-1–6 (device login with an auto-approve test hook, publish, refusals, exit codes, token never in output) |
| Sync | Vitest with recorded GitHub API responses | AC-SYNC-1–7 (preview, license rule, add, unchanged tree, new version, blocked, source missing, license changed, owner inactive, Sync now limit shared by owner and admins, Stop syncing, Resume syncing publishing the next upstream change) |
| Manual launch gate | Checklist | AC-AUTH-2 hook test with company and Gmail accounts; claude.ai upload of a downloaded zip; ChatGPT upload attempt |

CI runs unit, database and route-guard tests on every push; the install end-to-end test runs on pull requests.

## 16. Milestones

| # | Deliverable | Acceptance criteria |
| --- | --- | --- |
| M0 | Repo scaffold, Supabase migrations, auth hook, sign-in, members, proxy | AC-AUTH-1–5 |
| M1 | Publish pipeline: upload, validation, scanners, zip build, `publish_version` | AC-PUB-1–12, AC-VER-1–2, AC-VER-4 |
| M1b | Agent publish: device login, publish tokens, CLI, `publish-skill` skill, `/me` CLI sessions | AC-CLI-1–7 |
| M2 | Catalog and skill page, file viewer, version history | AC-CAT-1–6, AC-PAGE-1–5, AC-VER-3 |
| M3 | Install: tokens, `/dl`, tabs, `install.md`, guides, install end-to-end test | AC-INS-1–9, AC-TOK-1–4, AC-DL-1 |
| M4 | Stars, tags editing, maintainers | AC-STAR-1, AC-OWN-1 |
| M5 | Lifecycle and admin: unpublish, restore, transfer, reports, audit, users, stats, cron | AC-OWN-2, AC-LIFE-1–4, AC-ADM-1–5, AC-OPS-1–2 |
| M5b | GitHub sync: add flow, daily sync, Sync now / Stop syncing, UI | AC-SYNC-1–8 |
| M6 | Hardening and pilot launch: security headers, rate limits, launch gate checklist, runbook | §12, manual gates |

Design and mocks come before M2; M0–M1 can start in parallel because they have little UI.

## 17. Open items

- Confirm `custom_claims.hd` in the hook payload (launch gate, §5.1).
- Confirm ChatGPT upload format and claude.ai upload size limit; update guides.
- Run the install end-to-end test on Windows once; until then the command tab says "tested on macOS and Linux".
- Limits chosen in this spec and not covered by the decision record. Change any before M1:
  - 500 files per skill;
  - 10,000-character usage notes;
  - 20 publishes per hour;
  - 120 downloads per token per minute;
  - 10 reports per day;
  - 24 skills per catalog page.
