// Add from GitHub /publish/github (brief 7.13, AC-SYNC-1..4).
import { TEAM_TAGS, GH_PREVIEW, GH_REFUSED, GH_NO_SKILLS, GH_MISSING, GH_PARTIAL } from '../data.mjs';
import {
  S, icon, sourceChoice, topBar, mobileMenuSheet, toast, shell, rootOpen, h1, crumbs,
  LINKS, boardFile, viewportH, framePreview,
  themeProp, roleProp, stateProp, BASE_METHODS, BASE_CONSTS,
} from '../lib.mjs';

const ghLogic = () => `${BASE_CONSTS}
const PREVIEW = ${JSON.stringify(GH_PREVIEW)};
const REFUSED = ${JSON.stringify(GH_REFUSED)};
const NO_SKILLS = ${JSON.stringify(GH_NO_SKILLS)};
const MISSING = ${JSON.stringify(GH_MISSING)};
const PARTIAL = ${JSON.stringify(GH_PARTIAL)};
const TEAM = ${JSON.stringify(TEAM_TAGS)};
const KEYS = ['menu', 'themeChoice', 'view', 'url', 'checked', 'tags', 'usage', 'confirm'];
const URLS = { empty: '', loading: PREVIEW.url, 'no-skills': NO_SKILLS.url, 'private-or-missing': MISSING.url, 'all-refused': REFUSED.url, preview: PREVIEW.url, 'partial-success': PREVIEW.url, success: PREVIEW.url };
const blocking = (s) => s.problem === 'taken' || s.problem === 'license';
const PROBLEM_LABEL = { taken: () => 'Name is taken', license: (s) => 'License not allowed: ' + s.license, unfinished: () => 'Marked unfinished upstream' };
const DEFAULT_CHECKED = PREVIEW.skills.filter((s) => !s.problem).map((s) => s.name);
const CHECKED = { preview: DEFAULT_CHECKED, success: PARTIAL.added, 'all-refused': [] };
const TAGS = { preview: ['backend', 'frontend'], success: ['backend', 'frontend'], 'all-refused': [] };

class Component extends DCLogic {
${BASE_METHODS}
  renderVals() {
    const p = this.props;
    const st = p.state || 'preview';
    const live = this._live(st);
    const top = this._top(p, st, live, []);
    const view = live.view || st;
    const keep = (o) => Object.assign({ view: view }, o);
    const url = live.url !== undefined ? live.url : URLS[st];
    const D = view === 'all-refused' ? REFUSED : PREVIEW;
    const checked = live.checked || CHECKED[view] || DEFAULT_CHECKED;
    const tags = live.tags || TAGS[view] || [];
    const usage = live.usage !== undefined ? live.usage : '';
    const confirm = live.confirm !== undefined ? live.confirm : view === 'success';
    const locked = view === 'success';

    const toggle = (name) => () => {
      const next = checked.indexOf(name) >= 0 ? checked.filter((x) => x !== name) : checked.concat([name]);
      this._upd(st, keep({ checked: next }));
    };
    const rows = D.skills.map((s) => {
      const isBlocking = blocking(s);
      const on = !isBlocking && checked.indexOf(s.name) >= 0;
      return {
        name: s.name,
        desc: s.desc,
        path: s.path,
        license: s.license,
        checked: on,
        disabled: isBlocking || locked,
        toggle: toggle(s.name),
        aria: 'Add ' + s.name,
        isBlocking: isBlocking,
        isUnfinished: s.problem === 'unfinished',
        problem: s.problem ? PROBLEM_LABEL[s.problem](s) : '',
        nameStyle: isBlocking ? 'color:var(--color-text-muted)' : 'color:var(--color-text)',
      };
    });
    const nSel = rows.filter((r) => r.checked).length;
    const nOk = rows.filter((r) => !r.isBlocking).length;
    const hasList = view === 'preview' || view === 'all-refused' || view === 'success';
    const allRefused = nOk === 0;
    const canAdd = view === 'preview' && nSel > 0 && confirm;

    const tagToggle = (t) => () => {
      const next = tags.indexOf(t) >= 0 ? tags.filter((x) => x !== t) : (tags.length < 5 ? tags.concat([t]) : tags);
      this._upd(st, keep({ tags: next }));
    };
    let hint = '';
    if (view === 'empty' || view === 'private-or-missing' || view === 'no-skills') hint = 'Paste a GitHub URL and find skills first.';
    else if (view === 'loading') hint = 'Reading the repository.';
    else if (view === 'all-refused') hint = 'None of these skills can be added.';
    else if (view === 'preview' && nSel === 0) hint = 'Select at least one skill.';
    else if (view === 'preview' && !confirm) hint = 'Tick the confirmation to add.';

    return Object.assign({}, top, {
      url: url,
      setUrl: (e) => this._upd(st, keep({ url: e.target.value })),
      find: () => this._upd(st, { view: 'preview', url: url || PREVIEW.url }),
      isLoading: view === 'loading',
      notLoading: view !== 'loading',
      isMissing: view === 'private-or-missing',
      urlInvalid: view === 'private-or-missing',
      urlStyle: view === 'private-or-missing' ? 'border-color:var(--color-danger)' : '',
      missingUrl: MISSING.url,
      noSkills: view === 'no-skills',
      noSkillsRepo: NO_SKILLS.repo,
      hasList: hasList,
      repo: D.repo,
      rows: rows,
      foundLabel: rows.length + ' skills found in ' + D.repo,
      selectedLabel: allRefused ? 'None can be added' : nSel + ' selected',
      allRefused: view === 'all-refused',
      showFields: hasList,
      isPartial: view === 'partial-success',
      partialTitle: 'Added ' + PARTIAL.added.length + ' of ' + (PARTIAL.added.length + PARTIAL.failed.length) + ' skills',
      added: PARTIAL.added.map((n) => ({ name: n, label: n + ' v1' })),
      failed: PARTIAL.failed,
      retry: () => this._upd(st, { view: 'preview' }),
      tagChips: TEAM.map((t) => ({ label: t, pressed: tags.indexOf(t) >= 0, style: tags.indexOf(t) >= 0 ? CHIP_ON : CHIP_OFF, toggle: tagToggle(t), disabled: locked || allRefused || (tags.length >= 5 && tags.indexOf(t) < 0) })),
      selectedTags: tags.map((t) => ({ label: t, aria: 'Remove tag ' + t, remove: tagToggle(t) })),
      tagCount: tags.length + ' / 5',
      fieldsLocked: locked || allRefused,
      usage: usage,
      setUsage: (e) => this._upd(st, keep({ usage: e.target.value.slice(0, 10000) })),
      usageCount: usage.length.toLocaleString('en-US') + ' / 10,000',
      confirm: confirm,
      toggleConfirm: () => this._upd(st, keep({ confirm: !confirm })),
      addLabel: 'Add ' + nSel + (nSel === 1 ? ' skill' : ' skills'),
      cannotAdd: !canAdd,
      add: () => this._upd(st, { view: 'success', checked: checked, tags: tags, confirm: true }),
      hint: hint,
      hasHint: !!hint,
      showAddBar: view !== 'partial-success',
      successToast: view === 'success',
      successText: 'Added ' + nSel + (nSel === 1 ? ' skill' : ' skills') + ' from ' + D.repo,
    });
  }
}`;

const ghBody = (m) => {
  const skillLink = boardFile('Skill', m);
  const stepHead = (n, title, id, right = '') => `
<div style="display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px;margin-bottom:12px">
  <h2 id="${id}" style="${S.h2}"><span style="color:var(--color-text-muted);font-weight:500;margin-right:8px">${n}</span>${title}</h2>${right}
</div>`;
  return `
${rootOpen(`min-height:${viewportH(m)}px`)}
${topBar(m, LINKS(m))}
<main style="max-width:880px;margin:0 auto;padding:${m ? '24px 16px 56px' : '40px 24px 80px'}">
  ${crumbs([['Skills', 'Main.dc.html'], ['Publish']])}
  ${h1(m, 'Publish a skill', 'margin-top:16px')}
  ${sourceChoice(m, 'github')}
  <p style="margin:24px 0 32px;max-width:640px;color:var(--color-text-muted)">Paste a public GitHub repository or one skill folder. Each skill you add is checked like any publish, and you become its curator: the owner who looks after it here.</p>

  <div style="display:flex;flex-direction:column;gap:${m ? 32 : 40}px">
    <section aria-labelledby="url-h">
      ${stepHead(1, 'Repository or folder', 'url-h')}
      <label for="gh-url" style="${S.label}">GitHub URL</label>
      <div style="display:flex;${m ? 'flex-direction:column;' : ''}gap:8px">
        <div style="position:relative;flex:1;min-width:0">
          <span style="position:absolute;left:12px;top:0;bottom:0;display:flex;align-items:center;color:var(--color-text-muted);pointer-events:none">${icon('github', 18)}</span>
          <input id="gh-url" type="text" placeholder="https://github.com/owner/repo" value="{{ url }}" onChange="{{ setUrl }}" aria-invalid="{{ urlInvalid }}" aria-describedby="gh-url-hint" style="${S.input}padding-left:40px;font-family:var(--font-mono);font-size:13px;{{ urlStyle }}">
        </div>
        <sc-if value="{{ notLoading }}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{ find }}" style="${S.btn}">${icon('search', 16)}Find skills</button></sc-if>
        <sc-if value="{{ isLoading }}" hint-placeholder-val="{{ false }}"><button type="button" disabled="{{ isLoading }}" aria-busy="true" style="${S.btn}"><span class="skel" style="display:inline-block;width:16px;height:16px;border-radius:var(--radius-full)"></span>Finding skills&hellip;</button></sc-if>
      </div>
      <p id="gh-url-hint" style="${S.hint}">A repository (github.com/owner/repo) lists every skill in it. A folder URL (&hellip;/tree/main/path) adds just that skill. Public repositories on github.com only.</p>
      <sc-if value="{{ isMissing }}" hint-placeholder-val="{{ false }}">
      <div role="alert" style="display:flex;gap:10px;margin-top:12px;padding:16px;border:1px solid var(--color-danger);border-radius:var(--radius-md);background:var(--color-danger-surface)">
        ${icon('circle-alert', 18, 'margin-top:1px;color:var(--color-danger)')}
        <div style="min-width:0">
          <div style="font:600 14px/20px var(--font-sans);color:var(--color-danger)">Can&rsquo;t read this repository</div>
          <p style="margin:4px 0 0;font:400 14px/20px var(--font-sans);overflow-wrap:anywhere">It is private, doesn&rsquo;t exist, or the URL is wrong. Only public repositories on github.com can be added.</p>
        </div>
      </div>
      </sc-if>
    </section>

    <sc-if value="{{ isLoading }}" hint-placeholder-val="{{ false }}">
    <section aria-labelledby="found-h" aria-busy="true">
      ${stepHead(2, 'Skills found', 'found-h')}
      <div role="status" style="display:flex;align-items:center;gap:10px;margin-bottom:12px;font:500 14px/20px var(--font-sans);color:var(--color-text-muted)"><span class="skel" style="display:inline-block;width:18px;height:18px;border-radius:var(--radius-full)"></span>Reading mattpocock/skills&hellip;</div>
      <div style="border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden" aria-hidden="true">
        ${[0, 1, 2, 3].map((i) => `<div style="display:flex;gap:12px;padding:16px;${i ? 'border-top:1px solid var(--color-border)' : ''}"><div class="skel" style="width:18px;height:18px"></div><div style="flex:1;display:flex;flex-direction:column;gap:8px"><div class="skel" style="height:16px;width:${[30, 22, 36, 26][i]}%"></div><div class="skel" style="height:14px;width:${[80, 70, 76, 64][i]}%"></div></div></div>`).join('')}
      </div>
    </section>
    </sc-if>

    <sc-if value="{{ noSkills }}" hint-placeholder-val="{{ false }}">
    <section aria-labelledby="none-h">
      ${stepHead(2, 'Skills found', 'none-h')}
      <div style="display:flex;flex-direction:column;gap:8px;padding:${m ? 20 : 24}px;border:1px dashed var(--color-border-strong);border-radius:var(--radius-lg)">
        <h3 style="${S.h3}">No skills found</h3>
        <p style="margin:0;color:var(--color-text-muted);font:400 14px/20px var(--font-sans);overflow-wrap:anywhere">There is no folder with a SKILL.md file in <span style="font-family:var(--font-mono);color:var(--color-text)">{{ noSkillsRepo }}</span>. Check the URL, or paste the URL of the skill folder itself.</p>
      </div>
    </section>
    </sc-if>

    <sc-if value="{{ hasList }}" hint-placeholder-val="{{ true }}">
    <section aria-labelledby="list-h">
      ${stepHead(2, 'Skills found', 'list-h', '<span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ foundLabel }} &middot; {{ selectedLabel }}</span>')}
      <sc-if value="{{ allRefused }}" hint-placeholder-val="{{ false }}">
      <div role="alert" style="display:flex;align-items:center;gap:8px;margin-bottom:12px;color:var(--color-danger);font:600 14px/20px var(--font-sans)">${icon('circle-alert', 18)}<span>None of these skills can be added. Each one is refused for the reason shown.</span></div>
      </sc-if>
      <div role="group" aria-labelledby="list-h" style="border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden">
        <sc-for list="{{ rows }}" as="r" hint-placeholder-count="12">
        <label style="display:flex;align-items:flex-start;gap:12px;padding:14px 16px;border-top:1px solid var(--color-border);margin-top:-1px;cursor:pointer">
          <input type="checkbox" checked="{{ r.checked }}" disabled="{{ r.disabled }}" onChange="{{ r.toggle }}" aria-label="{{ r.aria }}" style="flex:none;width:18px;height:18px;margin:1px 0 0;accent-color:var(--color-accent)">
          <span style="flex:1;min-width:0">
            <span style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px">
              <span style="font:500 14px/20px var(--font-mono);overflow-wrap:anywhere;{{ r.nameStyle }}">{{ r.name }}</span>
              <span style="${S.pill}">{{ r.license }}</span>
              <sc-if value="{{ r.isBlocking }}" hint-placeholder-val="{{ false }}"><span style="${S.pillDanger}">${icon('circle-alert', 12)}{{ r.problem }}</span></sc-if>
              <sc-if value="{{ r.isUnfinished }}" hint-placeholder-val="{{ false }}"><span style="${S.pillWarn}">${icon('triangle-alert', 12)}{{ r.problem }}</span></sc-if>
            </span>
            <span style="display:block;margin-top:2px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted);${m ? 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden' : 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis'}">{{ r.desc }}</span>
            <span style="display:block;margin-top:2px;font:400 12px/16px var(--font-mono);color:var(--color-text-muted);overflow-wrap:anywhere">{{ r.path }}</span>
          </span>
        </label>
        </sc-for>
      </div>
      <p style="${S.hint}">Folders under in-progress, draft, wip or experimental are left unticked. You can still add them.</p>
    </section>
    </sc-if>

    <sc-if value="{{ isPartial }}" hint-placeholder-val="{{ false }}">
    <section aria-labelledby="result-h">
      ${stepHead(2, 'Result', 'result-h')}
      <div role="status" style="display:flex;align-items:center;gap:8px;margin-bottom:12px;font:600 16px/24px var(--font-sans)">{{ partialTitle }}</div>
      <div style="border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden">
        <sc-for list="{{ added }}" as="a" hint-placeholder-count="3">
        <div style="display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 16px;border-top:1px solid var(--color-border);margin-top:-1px">
          ${icon('circle-check', 18, 'color:var(--color-success)')}
          <a href="${skillLink}" style="font:500 14px/20px var(--font-mono);color:var(--color-text);overflow-wrap:anywhere">{{ a.name }}</a>
          <span style="margin-left:auto;font:400 13px/18px var(--font-sans);color:var(--color-text-muted);white-space:nowrap">Published v1</span>
        </div>
        </sc-for>
        <sc-for list="{{ failed }}" as="f" hint-placeholder-count="1">
        <div style="display:flex;align-items:flex-start;gap:10px;padding:14px 16px;border-top:1px solid var(--color-border);background:var(--color-danger-surface)">
          ${icon('circle-alert', 18, 'margin-top:1px;color:var(--color-danger)')}
          <div style="min-width:0">
            <div style="font:500 14px/20px var(--font-mono);overflow-wrap:anywhere">{{ f.name }}</div>
            <div style="margin-top:2px;font:400 14px/20px var(--font-sans)">Not added: {{ f.reason }}</div>
          </div>
        </div>
        </sc-for>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px">
        <a href="Main.dc.html" style="${S.btnPrimary}">Go to the catalog</a>
        <button type="button" onClick="{{ retry }}" style="${S.btn}">Back to the list</button>
      </div>
    </section>
    </sc-if>

    <sc-if value="{{ showFields }}" hint-placeholder-val="{{ true }}">
    <section aria-labelledby="details-h">
      ${stepHead(3, 'Details for every skill you add', 'details-h')}
      <div style="display:flex;flex-direction:column;gap:24px">
        <div>
          <div style="display:flex;align-items:baseline;justify-content:space-between"><label for="gh-tags" style="${S.label}">Tags</label><span style="font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">{{ tagCount }}</span></div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-height:44px;padding:6px 8px;border:1px solid var(--color-border-strong);border-radius:var(--radius-md);background:var(--color-bg)">
            <sc-for list="{{ selectedTags }}" as="t" hint-placeholder-count="2">
              <span style="${S.pill};min-height:28px;padding:0 2px 0 10px;gap:2px;color:var(--color-text)">{{ t.label }}<button type="button" aria-label="{{ t.aria }}" onClick="{{ t.remove }}" disabled="{{ fieldsLocked }}" style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;background:transparent;cursor:pointer">${icon('x', 14)}</button></span>
            </sc-for>
            <input id="gh-tags" type="text" placeholder="Add a tag" disabled="{{ fieldsLocked }}" style="flex:1;min-width:96px;height:28px;padding:0 4px;border:0;outline:0;background:transparent;font:400 14px/20px var(--font-sans)">
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
            <sc-for list="{{ tagChips }}" as="c" hint-placeholder-count="9">
              <button type="button" aria-pressed="{{ c.pressed }}" onClick="{{ c.toggle }}" disabled="{{ c.disabled }}" style="{{ c.style }};min-height:28px;padding:0 10px;font-size:12px">{{ c.label }}</button>
            </sc-for>
          </div>
          <p style="${S.hint}">Applied to every skill you add. Lowercase, with hyphens. Up to 5.</p>
        </div>
        <div>
          <div style="display:flex;align-items:baseline;justify-content:space-between"><label for="gh-usage" style="${S.label}">Usage notes <span style="color:var(--color-text-muted);font-weight:400">(optional)</span></label><span style="font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">{{ usageCount }}</span></div>
          <textarea id="gh-usage" rows="4" disabled="{{ fieldsLocked }}" placeholder="Tell people when and how to use these skills. Markdown is supported." value="{{ usage }}" onChange="{{ setUsage }}" style="${S.input}height:104px;padding:10px 12px;resize:vertical"></textarea>
        </div>
        <label style="display:flex;align-items:flex-start;gap:12px;cursor:pointer;font:500 14px/20px var(--font-sans)">
          <input type="checkbox" checked="{{ confirm }}" onChange="{{ toggleConfirm }}" disabled="{{ fieldsLocked }}" style="flex:none;width:18px;height:18px;margin:1px 0 0;accent-color:var(--color-accent)">
          <span>Contains no credentials, customer data, or confidential figures.</span>
        </label>
        <div style="display:flex;flex-direction:column;gap:8px;padding:12px 16px;border-radius:var(--radius-md);background:var(--color-surface);border:1px solid var(--color-border);font:400 14px/20px var(--font-sans)">
          <div style="display:flex;align-items:flex-start;gap:10px">${icon('info', 18, 'margin-top:1px;color:var(--color-text-muted)')}<span>Every signed-in Infinum employee can read this skill. Anyone holding an install URL can download it.</span></div>
          <div style="display:flex;align-items:flex-start;gap:10px">${icon('refresh-cw', 18, 'margin-top:1px;color:var(--color-text-muted)')}<span>These skills update automatically when their authors change them on GitHub, after the same checks as any publish.</span></div>
        </div>
      </div>
    </section>
    </sc-if>

    <sc-if value="{{ showAddBar }}" hint-placeholder-val="{{ true }}">
    <div style="display:flex;${m ? 'flex-direction:column;align-items:stretch' : 'align-items:center'};gap:12px;padding-top:24px;border-top:1px solid var(--color-border)">
      <button type="button" onClick="{{ add }}" disabled="{{ cannotAdd }}" style="${S.btnPrimary};min-height:44px;padding:0 24px">{{ addLabel }}</button>
      <sc-if value="{{ hasHint }}" hint-placeholder-val="{{ false }}"><span style="font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ hint }}</span></sc-if>
    </div>
    </sc-if>
  </div>
</main>
${toast(m, 'successToast', 'success', '{{ successText }}', `<a href="Main.dc.html" style="color:var(--color-accent);font:500 14px/20px var(--font-sans);white-space:nowrap">View catalog</a>`)}
${m ? mobileMenuSheet() : ''}
</div>`;
};

export function addFromGitHubBoard(m) {
  return {
    html: shell({
      title: `Add from GitHub, ${m ? 'mobile' : 'desktop'}`,
      props: {
        ...themeProp,
        ...roleProp,
        ...stateProp(['empty', 'loading', 'no-skills', 'private-or-missing', 'all-refused', 'preview', 'partial-success', 'success'], 'preview'),
      },
      preview: framePreview(m),
      body: ghBody(m),
      logic: ghLogic(),
    }),
  };
}
