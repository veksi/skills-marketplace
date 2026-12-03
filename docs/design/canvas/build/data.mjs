// Static mock data (brief section 8). All people and skills are invented.

export const APP = 'https://skills.infinum.com';
// 43 characters, base64url alphabet (matches the real token shape).
export const TOKEN = 'Xk3J9qT2mV7vLw0pRz8NcYb5HdUe1AfGs4oXiVt6WnM';
if (TOKEN.length !== 43) throw new Error(`TOKEN must be 43 chars, got ${TOKEN.length}`);

export const TEAM_TAGS = ['ios', 'android', 'frontend', 'backend', 'design', 'pm', 'po', 'management', 'hr'];

export const PEOPLE = {
  ana: { name: 'Ana Horvat', email: 'ana.horvat@infinum.com', initials: 'AH' },
  iva: { name: 'Iva Babić', email: 'iva.babic@infinum.com', initials: 'IB' },
  luka: { name: 'Luka Perić', email: 'luka.peric@infinum.com', initials: 'LP' },
  marko: { name: 'Marko Kovač', email: 'marko.kovac@infinum.com', initials: 'MK' },
  petra: { name: 'Petra Novak', email: 'petra.novak@infinum.com', initials: 'PN' },
  tomislav: { name: 'Tomislav Jurić', email: 'tomislav.juric@infinum.com', initials: 'TJ' },
  maja: { name: 'Maja Knežević', email: 'maja.knezevic@infinum.com', initials: 'MK' },
  filip: { name: 'Filip Radić', email: 'filip.radic@infinum.com', initials: 'FR' },
  sara: { name: 'Sara Vuković', email: 'sara.vukovic@infinum.com', initials: 'SV' },
  nikola: { name: 'Nikola Matić', email: 'nikola.matic@infinum.com', initials: 'NM' },
};

// age = days since last update, created = days since first publish (today is 3 Dec 2026)
const S = (name, desc, tags, owner, stars, downloads, version, age, created) => ({
  name, desc, tags, owner, stars, downloads, version, age, created,
});

const RAW = [
  S('figma-diff', 'Compare a Figma frame with the implemented screen and list every visual difference with a suggested fix.', ['design', 'frontend', 'figma'], 'iva', 48, 312, 4, 2, 120),
  S('swiftui-review', 'Review SwiftUI views for state handling, accessibility labels and preview coverage before a pull request.', ['ios', 'review'], 'marko', 31, 204, 6, 1, 160),
  S('compose-migration', 'Guide the move from XML layouts to Jetpack Compose one screen at a time, keeping the app shippable.', ['android', 'migration'], 'petra', 27, 171, 3, 5, 90),
  S('nextjs-route-audit', 'Audit App Router routes for caching, loading states and error boundaries and report what is missing.', ['frontend', 'review'], 'luka', 39, 266, 5, 3, 110),
  S('api-contract-check', 'Compare an OpenAPI spec with the implemented endpoints and report drift in paths, types and status codes.', ['backend', 'testing'], 'tomislav', 22, 143, 2, 8, 70),
  S('sprint-retro-notes', 'Turn raw retrospective comments into themes, patterns and a short list of action items with owners.', ['pm', 'management'], 'maja', 19, 98, 2, 6, 60),
  S('prd-writer', 'Draft a product requirements document from a short brief, with goals, scope, non-goals and open questions.', ['po', 'pm', 'planning'], 'sara', 44, 289, 7, 4, 150),
  S('user-story-splitter', 'Split an epic into small, testable stories with acceptance criteria written in plain language.', ['po', 'planning'], 'sara', 26, 187, 3, 9, 85),
  S('interview-scorecard', 'Build a structured interview scorecard from a job description, with questions mapped to each competency.', ['hr', 'hiring'], 'filip', 15, 76, 2, 12, 55),
  S('onboarding-checklist', 'Create a first-30-days onboarding plan for a new hire, tailored to the role and the team.', ['hr', 'management', 'onboarding'], 'filip', 21, 133, 4, 7, 100),
  S('release-notes', 'Write customer-facing release notes from merged pull requests, grouped by feature, fix and breaking change.', ['pm', 'frontend', 'release'], 'ana', 52, 341, 10, 1, 200),
  S('rails-upgrade-helper', 'Plan a Rails version upgrade: deprecations to fix first, gems to bump and tests to run in each step.', ['backend', 'migration'], 'tomislav', 12, 64, 2, 21, 95),
  S('postgres-migration-review', 'Review a SQL migration for locks, missing indexes and unsafe defaults before it runs in production.', ['backend', 'review'], 'nikola', 34, 219, 5, 3, 130),
  S('accessibility-audit', 'Check a page against WCAG 2.2 AA and list failing criteria with the element and a concrete fix.', ['frontend', 'design', 'accessibility'], 'iva', 58, 402, 6, 2, 170),
  S('design-token-sync', 'Keep Tailwind theme variables in sync with design tokens exported from Figma and report any drift.', ['design', 'frontend', 'tokens'], 'luka', 29, 176, 3, 10, 80),
  S('snapshot-test-writer', 'Write snapshot tests for iOS screens across dynamic type sizes, dark mode and right-to-left layouts.', ['ios', 'testing'], 'marko', 17, 92, 2, 14, 65),
  S('gradle-build-doctor', 'Find why an Android Gradle build is slow and propose caching and configuration changes in order of impact.', ['android', 'performance'], 'petra', 24, 158, 4, 6, 105),
  S('one-on-one-prep', 'Prepare a one-on-one from past notes, open action items and recent feedback, with three suggested topics.', ['management'], 'maja', 33, 211, 3, 5, 75),
  S('okr-drafter', 'Draft objectives and measurable key results from a team goal and challenge any that are not measurable.', ['management', 'pm', 'planning'], 'maja', 18, 104, 2, 16, 50),
  S('stakeholder-update', 'Write a short stakeholder update from a status list: what shipped, what is at risk and what is needed.', ['pm'], 'ana', 25, 167, 3, 4, 88),
  S('estimate-sanity-check', 'Sanity-check a delivery estimate against similar past work and flag the assumptions most likely to break.', ['po', 'pm'], 'sara', 9, 41, 1, 30, 30),
  S('copy-tone-check', 'Check interface copy against the product voice guide and rewrite lines that sound off-brand.', ['design', 'pm'], 'iva', 14, 82, 2, 18, 66),
  S('incident-postmortem', 'Turn an incident timeline into a blameless postmortem with contributing factors and follow-up actions.', ['backend', 'management', 'postmortem'], 'nikola', 28, 149, 3, 11, 92),
  S('changelog-curator', 'Keep CHANGELOG.md tidy: merge duplicate entries, fix wording and move items to the right release.', ['frontend', 'release'], 'luka', 11, 58, 2, 24, 72),
  S('kotlin-coroutines-review', 'Review Kotlin coroutine code for leaked scopes, wrong dispatchers and missing cancellation handling.', ['android', 'backend', 'review'], 'petra', 20, 119, 3, 9, 83),
  S('swift-concurrency-migration', 'Migrate completion-handler code to async/await and actors, and surface data races the compiler can see.', ['ios', 'migration'], 'marko', 37, 245, 5, 4, 125),
  S('design-qa-checklist', 'Walk through a build against the design spec and produce a QA checklist grouped by screen and state.', ['design'], 'iva', 16, 97, 2, 13, 58),
  S('job-ad-rewriter', 'Rewrite a job ad in inclusive, plain language and remove requirements that are not actually needed.', ['hr', 'hiring'], 'filip', 13, 69, 2, 20, 62),
  S('performance-budget', 'Set a performance budget for a web page and check a build against it, with the heaviest assets first.', ['frontend', 'performance'], 'luka', 23, 138, 3, 8, 77),
  S('deploy-helper', 'Walk a deploy step by step: pre-checks, migration, rollout and verification, with rollback commands ready.', ['backend', 'management'], 'tomislav', 8, 47, 4, 2, 40),
  // GitHub-synced (brief section 8): curated from mattpocock/skills
  S('tdd', 'Build features test-first in a red-green-refactor loop: one failing test, the smallest change that passes, then clean up.', ['backend', 'frontend', 'testing'], 'luka', 41, 233, 5, 1, 64),
  S('grill-me', 'Interview the user relentlessly about a plan or design until every branch of the decision tree is resolved.', ['pm', 'po', 'planning'], 'sara', 22, 118, 3, 3, 64),
  S('handoff', 'Write a handoff note for the next agent session: what was done, what is left, and the files that matter.', ['management', 'pm'], 'nikola', 12, 57, 2, 5, 64),
];

// GitHub-synced skills (brief section 8, AC-SYNC-*). Absent = internal skill.
const UPSTREAM = { repo: 'mattpocock/skills', license: 'MIT' };
export const SOURCE = {
  tdd: { repo: UPSTREAM.repo, path: 'skills/engineering/tdd', license: UPSTREAM.license },
  'grill-me': { repo: UPSTREAM.repo, path: 'skills/engineering/grill-me', license: UPSTREAM.license },
  handoff: { repo: UPSTREAM.repo, path: 'skills/engineering/handoff', license: UPSTREAM.license },
};

export const SKILLS = RAW.map((s) => ({
  ...s,
  source: SOURCE[s.name] ? SOURCE[s.name].repo : '',
  ownerName: PEOPLE[s.owner].name,
  ownerInitials: PEOPLE[s.owner].initials,
  email: PEOPLE[s.owner].email,
}));

export const DEFAULT_STARRED = ['figma-diff', 'accessibility-audit', 'release-notes', 'swiftui-review'];

const fmt = (days) => {
  const d = new Date(Date.UTC(2026, 11, 3 - days));
  return `${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const rel = (days) => (days === 0 ? 'today' : days === 1 ? 'yesterday' : days < 30 ? `${days} days ago` : `${Math.round(days / 30)} month ago`);
SKILLS.forEach((s) => {
  s.rel = rel(s.age);
  s.abs = fmt(s.age);
});

// ---------- Skill page datasets (4 variants, brief section 8) ----------
const p = (text) => ({ kind: 'p', text });
const h = (text) => ({ kind: 'h', text });
const li = (text) => ({ kind: 'li', text });
const code = (text) => ({ kind: 'code', text });

const ver = (v, days, who, changelog) => ({ v, date: fmt(days), publisher: PEOPLE[who].name, changelog });
// Synced version: changelog per AC-SYNC-5, plus the upstream commit link (AC-SYNC-8).
const sver = (v, days, who, sha, subject) => ({
  ...ver(v, days, who, `Synced from ${UPSTREAM.repo}@${sha}: ${subject}`),
  sha,
  commitUrl: `https://github.com/${UPSTREAM.repo}/commit/${sha}`,
});

export const DETAIL = {
  'figma-diff': {
    name: 'figma-diff',
    skillIndex: 'figma-diff',
    owner: 'iva',
    maintainers: ['luka', 'maja'],
    usage: [
      p('Share a Figma frame link and the URL of the running screen. The skill opens both, compares spacing, type, color and component usage, and lists each difference as a short, fixable item.'),
      li('Works best on one screen at a time.'),
      li('Needs the Figma MCP server connected in your agent.'),
      li('Run it before design QA, not after.'),
    ],
    badge: false,
    warnings: [
      {
        rule: 'Pre-approved shell',
        where: 'SKILL.md:4',
        text: '`allowed-tools` pre-approves bash, so the agent can run shell commands without asking.',
        snippet: 'allowed-tools: Bash(npx playwright:*), Read, Grep',
      },
    ],
    body: [
      h('When to use'),
      p('Use this skill when a screen has been built and you need to know how far it is from the Figma design.'),
      h('Steps'),
      li('Read the Figma frame with the Figma MCP server and note layout, spacing, type styles and colors.'),
      li('Open the running screen with Playwright at the same width as the frame.'),
      li('Compare element by element and group differences by severity.'),
      li('Output one line per difference: where, expected, actual, suggested fix.'),
      h('Output format'),
      code('[spacing] Card gap is 16px, design says 24px (components/Card.tsx:42)'),
    ],
    frontmatter: [
      ['name', 'figma-diff'],
      ['description', 'Compare a Figma frame with the implemented screen and list every visual difference with a suggested fix.'],
      ['allowed-tools', 'Bash(npx playwright:*), Read, Grep'],
      ['license', 'MIT'],
    ],
    files: [
      { path: 'SKILL.md', size: '3.1 KB', text: true },
      { path: 'references/severity-guide.md', size: '1.4 KB', text: true },
      { path: 'references/output-examples.md', size: '2.2 KB', text: true },
    ],
    versions: [
      ver(4, 2, 'iva', 'Group differences by severity and add a spacing-only mode.'),
      ver(3, 19, 'luka', 'Handle auto-layout frames with hidden layers.'),
      ver(2, 61, 'iva', 'Add Playwright screenshots to the output.'),
      ver(1, 120, 'iva', 'First version.'),
    ],
    zipSize: '8 KB',
  },
  'deploy-helper': {
    name: 'deploy-helper',
    skillIndex: 'deploy-helper',
    owner: 'tomislav',
    maintainers: ['nikola'],
    usage: [
      p('Tell the agent which service you are deploying and to which environment. It lists the pre-checks, runs the steps one at a time and waits for your confirmation between them.'),
    ],
    badge: true,
    claudeReason: 'Uses vendor-only frontmatter keys: allowed-tools, hooks.',
    warnings: [
      { rule: 'Hidden Unicode', where: 'scripts/rollback.sh:14', text: 'The file contains a zero-width space (U+200B) that is invisible in most editors.', snippet: 'kubectl rollout undo deploy/api[U+200B] --to-revision=3' },
      { rule: 'Pipe to shell', where: 'SKILL.md:31', text: 'Downloads a script and pipes it straight into a shell.', snippet: 'curl -fsSL https://example.internal/setup | sh' },
      { rule: 'Pre-approved shell', where: 'SKILL.md:4', text: '`allowed-tools` pre-approves bash, so the agent can run shell commands without asking.', snippet: 'allowed-tools: Bash, Read' },
      { rule: 'Frontmatter hooks', where: 'SKILL.md:6', text: 'The `hooks` key makes Claude Code run commands on events.', snippet: 'hooks: { PostToolUse: [...] }' },
      { rule: 'Large body', where: 'SKILL.md', text: 'SKILL.md is estimated at 6,400 tokens. Agents load it whole, so it uses a lot of context.', snippet: '25,600 characters ÷ 4' },
    ],
    body: [
      h('Before you start'),
      p('Confirm the target environment and that the pipeline is green on the commit you are about to deploy.'),
      h('Steps'),
      li('Run the pre-checks in scripts/precheck.sh and stop on any failure.'),
      li('Apply database migrations and wait for them to finish.'),
      li('Roll out to 10% of traffic and verify the health dashboard.'),
      li('Continue to 100% or run scripts/rollback.sh.'),
    ],
    frontmatter: [
      ['name', 'deploy-helper'],
      ['description', 'Walk a deploy step by step: pre-checks, migration, rollout and verification, with rollback commands ready.'],
      ['allowed-tools', 'Bash, Read'],
      ['hooks', '{ PostToolUse: [ … ] }'],
      ['model', 'sonnet'],
    ],
    files: [
      { path: 'SKILL.md', size: '25.6 KB', text: true },
      { path: 'scripts/precheck.sh', size: '1.8 KB', text: true },
      { path: 'scripts/rollback.sh', size: '0.9 KB', text: true },
      { path: 'assets/rollout-diagram.png', size: '184 KB', text: false },
    ],
    versions: [
      ver(4, 2, 'tomislav', 'Add rollback script and pre-check for pending migrations.'),
      ver(3, 15, 'tomislav', 'Split rollout into 10% and 100% steps.'),
      ver(2, 28, 'nikola', 'Add verification checklist.'),
      ver(1, 40, 'tomislav', 'First version.'),
    ],
    zipSize: '171 KB',
  },
  'release-notes': {
    name: 'release-notes',
    skillIndex: 'release-notes',
    owner: 'ana',
    maintainers: ['petra'],
    usage: [
      p('Point the agent at a release tag or a date range. It reads merged pull requests, groups them and drafts the notes in the voice from the style guide.'),
      li('Add `breaking` or `customer-facing` labels to pull requests for better grouping.'),
      li('Review the draft: the skill never publishes anything.'),
    ],
    badge: false,
    warnings: [],
    body: [
      h('Output'),
      p('A Markdown file with three sections: New, Improved and Fixed. Breaking changes get their own section at the top.'),
      h('Style'),
      li('Write for customers, not engineers.'),
      li('One sentence per change, present tense.'),
    ],
    frontmatter: [
      ['name', 'release-notes'],
      ['description', 'Write customer-facing release notes from merged pull requests, grouped by feature, fix and breaking change.'],
      ['license', 'MIT'],
    ],
    files: [
      { path: 'SKILL.md', size: '2.4 KB', text: true },
      { path: 'references/style-guide.md', size: '1.9 KB', text: true },
    ],
    versions: [
      ver(10, 1, 'ana', 'Support monorepos: group notes by package.'),
      ver(9, 9, 'petra', 'Skip dependency bumps by default.'),
      ver(8, 17, 'ana', 'Add a breaking-changes section.'),
      ver(7, 33, 'ana', 'Read pull request labels.'),
      ver(6, 49, 'petra', 'Fix wrong grouping for squash merges.'),
      ver(5, 71, 'ana', 'Add style guide reference.'),
      ver(4, 96, 'ana', 'Support date ranges.'),
      ver(3, 130, 'petra', 'Shorter default output.'),
      ver(2, 168, 'ana', 'Group by feature, fix and change.'),
      ver(1, 200, 'ana', 'First version.'),
    ],
    zipSize: '5 KB',
  },
  'estimate-sanity-check': {
    name: 'estimate-sanity-check',
    skillIndex: 'estimate-sanity-check',
    owner: 'sara',
    maintainers: [],
    usage: null,
    badge: false,
    warnings: [],
    body: [
      h('What it does'),
      p('Reads a delivery estimate and compares it with similar past work in the repository history.'),
      h('Steps'),
      li('List the assumptions behind the estimate.'),
      li('Find comparable work and note how long it took.'),
      li('Flag the three assumptions most likely to break.'),
    ],
    frontmatter: [
      ['name', 'estimate-sanity-check'],
      ['description', 'Sanity-check a delivery estimate against similar past work and flag the assumptions most likely to break.'],
    ],
    files: [{ path: 'SKILL.md', size: '1.6 KB', text: true }],
    versions: [ver(1, 30, 'sara', 'First version.')],
    zipSize: '2 KB',
  },
  // ---- GitHub-synced (AC-SYNC-5..8). Keyed by the `skill` tweak value. ----
  'synced-ok': {
    name: 'tdd',
    skillIndex: 'tdd',
    owner: 'luka',
    maintainers: ['tomislav'],
    usage: [
      p('Ask for a feature or a bug fix and say "use tdd". The agent writes one failing test, makes it pass with the smallest change, then refactors before the next test.'),
      li('Works in any language with a test runner the agent can call.'),
      li('Curated from GitHub by Luka. Updates arrive automatically after the usual checks.'),
    ],
    badge: false,
    warnings: [
      { rule: 'Files outside the skill folder', where: 'SKILL.md:18', text: 'SKILL.md references files outside the skill folder. They are not part of this skill: ../../shared/testing-principles.md', snippet: 'See [testing principles](../../shared/testing-principles.md).' },
    ],
    body: [
      h('When to use'),
      p('Use this skill for new behaviour or a bug fix where a test can describe the expected result.'),
      h('Loop'),
      li('Red: write one test that fails for the right reason.'),
      li('Green: make the smallest change that passes it.'),
      li('Refactor: clean up with the tests green, then pick the next test.'),
    ],
    frontmatter: [
      ['name', 'tdd'],
      ['description', 'Build features test-first in a red-green-refactor loop: one failing test, the smallest change that passes, then clean up.'],
    ],
    files: [
      { path: 'SKILL.md', size: '3.4 KB', text: true },
      { path: 'LICENSE', size: '1.1 KB', text: true },
    ],
    versions: [
      sver(5, 1, 'luka', '3f9c2e1', 'Tighten the refactor step'),
      sver(4, 12, 'luka', 'b72d0a4', 'Add guidance for flaky tests'),
      sver(3, 27, 'luka', '51e8c9f', 'Prefer integration tests at module boundaries'),
      sver(2, 41, 'luka', 'e04a7b3', 'Clarify when to stop refactoring'),
      sver(1, 64, 'luka', '9ac13d2', 'Add tdd skill'),
    ],
    zipSize: '3 KB',
    sync: { status: 'ok', checkedRel: '3 hours ago', checkedAbs: '3 Dec 2026, 06:12 UTC' },
  },
  'synced-blocked': {
    name: 'grill-me',
    skillIndex: 'grill-me',
    owner: 'sara',
    maintainers: [],
    usage: [
      p('Describe the plan or design you want stress-tested. The agent asks one question at a time and keeps going until every open decision has an answer.'),
    ],
    badge: false,
    warnings: [],
    body: [
      h('What it does'),
      p('Interviews you about a plan, one question at a time, walking each branch of the decision tree until nothing is left open.'),
      h('Rules'),
      li('Ask one question at a time and wait for the answer.'),
      li('Offer a recommended answer with each question.'),
      li('Stop only when every branch is resolved.'),
    ],
    frontmatter: [
      ['name', 'grill-me'],
      ['description', 'Interview the user relentlessly about a plan or design until every branch of the decision tree is resolved.'],
    ],
    files: [
      { path: 'SKILL.md', size: '1.2 KB', text: true },
      { path: 'LICENSE', size: '1.1 KB', text: true },
    ],
    versions: [
      sver(3, 3, 'sara', 'c41f8e0', 'Offer a recommended answer with each question'),
      sver(2, 30, 'sara', '7d2b6a9', 'Ask one question at a time'),
      sver(1, 64, 'sara', '9ac13d2', 'Add grill-me skill'),
    ],
    zipSize: '2 KB',
    sync: { status: 'blocked', reason: 'Possible secret in SKILL.md:42', blockedSha: 'a8e5f17', checkedRel: '3 hours ago', checkedAbs: '3 Dec 2026, 06:12 UTC' },
  },
  'owner-inactive': {
    name: 'handoff',
    skillIndex: 'handoff',
    owner: 'nikola',
    maintainers: ['maja'],
    usage: null,
    badge: false,
    warnings: [
      { rule: 'Unknown frontmatter key', where: 'SKILL.md:4', text: 'The key `argument-hint` is not in the accepted list. Synced skills keep unknown keys as a warning.', snippet: 'argument-hint: [focus area]' },
    ],
    body: [
      h('Output'),
      p('A Markdown note the next session can read first: goal, what changed, what is left, open questions and the files that matter.'),
      h('Steps'),
      li('Summarise the goal of the session in one sentence.'),
      li('List what was done and what is left, in order.'),
      li('Name the files and commands the next session needs.'),
    ],
    frontmatter: [
      ['name', 'handoff'],
      ['description', 'Write a handoff note for the next agent session: what was done, what is left, and the files that matter.'],
      ['argument-hint', '[focus area]'],
    ],
    files: [
      { path: 'SKILL.md', size: '1.8 KB', text: true },
      { path: 'LICENSE', size: '1.1 KB', text: true },
    ],
    versions: [
      sver(2, 5, 'nikola', 'f19b3c6', 'Add open questions section'),
      sver(1, 64, 'nikola', '9ac13d2', 'Add handoff skill'),
    ],
    zipSize: '2 KB',
    sync: { status: 'owner_inactive', checkedRel: '3 hours ago', checkedAbs: '3 Dec 2026, 06:12 UTC' },
  },
};

// Enrich detail records with people and catalog numbers.
for (const d of Object.values(DETAIL)) {
  const s = SKILLS.find((x) => x.name === d.skillIndex);
  d.description = s.desc;
  d.tags = s.tags;
  d.stars = s.stars;
  d.downloads = s.downloads;
  d.version = s.version;
  d.rel = s.rel;
  d.abs = s.abs;
  d.ownerName = PEOPLE[d.owner].name;
  d.ownerEmail = PEOPLE[d.owner].email;
  d.ownerInitials = PEOPLE[d.owner].initials;
  d.maintainerList = d.maintainers.map((k) => ({ name: PEOPLE[k].name, initials: PEOPLE[k].initials }));
  d.versionCount = d.versions.length;
  const src = SOURCE[d.skillIndex];
  if (src) {
    d.source = { ...src, repoUrl: `https://github.com/${src.repo}`, folderUrl: `https://github.com/${src.repo}/tree/main/${src.path}` };
  }
}
if (DETAIL['release-notes'].versions.length !== 10) throw new Error('release-notes needs 10 versions');

// Pre-check findings used by the Publish mocks.
export const PUBLISH = {
  name: 'incident-timeline',
  description: 'Turn raw chat exports and monitoring alerts into an ordered incident timeline with gaps called out.',
  files: [
    { path: 'incident-timeline/', size: '', dir: true },
    { path: 'incident-timeline/SKILL.md', size: '2.8 KB', text: true },
    { path: 'incident-timeline/references/timeline-format.md', size: '1.2 KB', text: true },
    { path: 'incident-timeline/scripts/parse-export.py', size: '4.6 KB', text: true },
    { path: 'incident-timeline/assets/example.png', size: '96 KB', text: false },
  ],
  zipSize: '41 KB',
  totalFiles: 4,
  warnings: [
    { rule: 'Pre-approved shell', where: 'SKILL.md:4', text: '`allowed-tools` contains bash.', snippet: 'allowed-tools: Bash(python3:*), Read' },
    { rule: 'Large body', where: 'SKILL.md', text: 'SKILL.md is estimated at 5,300 tokens.', snippet: '21,200 characters ÷ 4' },
  ],
  errors: [
    { rule: 'Secret found', where: 'scripts/deploy.sh:12', text: 'A GitHub token was found. Remove it and rotate the token.', snippet: 'GITHUB_TOKEN=ghp_••••••••••••••••••••••••••••••••••••' },
    { rule: 'Unknown frontmatter key', where: 'SKILL.md:5', text: 'The key `tools-hint` is not accepted. Remove it or use `allowed-tools`.', snippet: 'tools-hint: python3' },
    { rule: 'Folder name must match', where: 'SKILL.md:2', text: 'The folder is `incident-timeline-v2` but `name` is `incident-timeline`.', snippet: 'name: incident-timeline' },
  ],
  serverErrorsNew: [
    { rule: 'Name is taken', where: 'SKILL.md:2', text: '`incident-timeline` already exists, or was unpublished less than 30 days ago. Choose another name.', snippet: 'name: incident-timeline' },
  ],
  serverErrorsVersion: [
    { rule: 'Not allowed', where: '', text: 'Only the owner or a maintainer can publish a new version of this skill.', snippet: '' },
  ],
  changelogSample: 'Group alerts by service and mark gaps longer than 10 minutes.',
  usageSample: 'Paste a chat export or alert list. The skill orders events by time and marks where the record has gaps.',
};

// ---------- Batch 4: agent publish + GitHub sync (brief sections 7.7, 7.8, 7.12, 7.13, 8) ----------
export const CLI_LOGIN = `npx -y ${APP}/cli/infinum-skills.tgz login`;

// One maintainer's CLI sessions (publish tokens). Today is 3 Dec 2026; tokens expire 30 days after issue.
export const CLI_SESSIONS = [
  { host: 'vedran-mbp', created: fmt(23), lastUsed: 'Today, 09:41', lastUsedAbs: '3 Dec 2026, 09:41', expires: fmt(-7) },
  { host: 'vedran-studio', created: fmt(8), lastUsed: '6 days ago', lastUsedAbs: fmt(6), expires: fmt(-22) },
];

export const ACTIVATE = { code: 'ABCD-EFGH', host: 'vedran-mbp' };

// Add from GitHub preview for mattpocock/skills: 12 folders, two under in-progress/, one name taken.
// Folder names and descriptions are mock data.
const gh = (name, path, desc, problem = '') => ({ name, path, desc, license: UPSTREAM.license, problem });
export const GH_PREVIEW = {
  repo: UPSTREAM.repo,
  url: `https://github.com/${UPSTREAM.repo}`,
  skills: [
    gh('design-an-interface', 'skills/engineering/design-an-interface', 'Sketch several very different designs for a module interface, then compare them.'),
    gh('request-refactor-plan', 'skills/engineering/request-refactor-plan', 'Plan a refactor as a series of tiny commits, each leaving the code working.'),
    gh('triage-issue', 'skills/engineering/triage-issue', 'Explore the codebase to find the root cause of a bug and file an issue with a fix plan.'),
    gh('write-a-prd', 'skills/engineering/write-a-prd', 'Turn a conversation about a feature into a product requirements document with user stories.'),
    gh('prd-to-issues', 'skills/engineering/prd-to-issues', 'Break a PRD into independently grabbable issues, each a thin vertical slice.'),
    gh('improve-codebase-architecture', 'skills/engineering/improve-codebase-architecture', 'Find places where modules can be made deeper and easier to test, and propose the refactors.'),
    gh('setup-pre-commit', 'skills/engineering/setup-pre-commit', 'Set up pre-commit hooks for formatting, linting and type checks in a JavaScript project.'),
    gh('git-guardrails', 'skills/engineering/git-guardrails', 'Stop the agent from running destructive git commands such as force pushes and hard resets.'),
    gh('edit-article', 'skills/writing/edit-article', 'Edit an article for structure, clarity and flow, section by section.'),
    gh('release-notes', 'skills/writing/release-notes', 'Draft release notes from the commits since the last tag.', 'taken'),
    gh('obsidian-vault', 'skills/in-progress/obsidian-vault', 'Search and write notes in an Obsidian vault with wikilinks.', 'unfinished'),
    gh('scaffold-exercises', 'skills/in-progress/scaffold-exercises', 'Create exercise folders with problem and solution files for a course.', 'unfinished'),
  ],
};
if (GH_PREVIEW.skills.length !== 12) throw new Error('GH_PREVIEW needs 12 folders');

// "Every skill refused" example: a different (invented) repository.
export const GH_REFUSED = {
  repo: 'octo-example/agent-skills',
  url: 'https://github.com/octo-example/agent-skills',
  skills: [
    { name: 'pdf-forms', path: 'pdf-forms', desc: 'Fill in PDF forms from structured data and flatten the result.', license: 'GPL-3.0', problem: 'license' },
    { name: 'slide-builder', path: 'slide-builder', desc: 'Build a slide deck from an outline using the company template.', license: 'None', problem: 'license' },
    { name: 'figma-diff', path: 'figma-diff', desc: 'Compare two Figma versions and list what changed.', license: 'MIT', problem: 'taken' },
  ],
};

export const GH_NO_SKILLS = { url: 'https://github.com/octo-example/dotfiles', repo: 'octo-example/dotfiles' };
export const GH_MISSING = { url: 'https://github.com/mattpocock/skilz' };

// Partial success: 4 checked, 3 added, 1 failed.
export const GH_PARTIAL = {
  added: ['design-an-interface', 'request-refactor-plan', 'triage-issue'],
  failed: [{ name: 'improve-codebase-architecture', reason: 'Unpacked size is 6.2 MB. The limit is 5 MB.' }],
};
