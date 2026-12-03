import { PUBLISH, DETAIL, SKILLS, TEAM_TAGS } from '../data.mjs';
import {
  S, icon, topBar, mobileMenuSheet, toast, shell, rootOpen,
  themeProp, roleProp, stateProp, BASE_METHODS, BASE_CONSTS,
} from '../lib.mjs';

const LINKS = (m) => ({
  home: 'Main.dc.html',
  publish: m ? 'Publish-Mobile.dc.html' : 'Publish-Desktop.dc.html',
});

// Dataset per mode: what the "dropped" skill looks like.
function dataset(mode) {
  if (mode === 'new') {
    const taken = SKILLS.find((s) => s.name === 'release-notes');
    return {
      name: PUBLISH.name,
      description: PUBLISH.description,
      willPublish: 'Will publish as version 1',
      files: PUBLISH.files,
      zip: `${PUBLISH.totalFiles} files, ${PUBLISH.zipSize} zipped`,
      warnings: PUBLISH.warnings,
      errors: PUBLISH.errors,
      serverErrors: PUBLISH.serverErrorsNew,
      takenName: taken.name,
      takenDescription: taken.desc,
      takenFiles: PUBLISH.files.map((f) => ({ ...f, path: f.path.replace('incident-timeline', 'release-notes') })),
    };
  }
  const d = DETAIL['figma-diff'];
  const files = [{ path: 'figma-diff/', size: '', dir: true }, ...d.files.map((f) => ({ path: `figma-diff/${f.path}`, size: f.size, text: f.text }))];
  return {
    name: d.name,
    description: d.description,
    willPublish: `Will publish as version ${d.version + 1}`,
    files,
    zip: `${d.files.length} files, ${d.zipSize} zipped`,
    warnings: d.warnings,
    errors: PUBLISH.errors.map((e) => ({ ...e, text: e.text.replace('incident-timeline-v2', 'figma-diff-v2').replace('incident-timeline', 'figma-diff'), snippet: e.snippet.replace('incident-timeline', 'figma-diff') })),
    serverErrors: PUBLISH.serverErrorsVersion,
    takenName: d.name,
    takenDescription: d.description,
    takenFiles: files,
  };
}

const LOGIC = (mode) => `${BASE_CONSTS}
const MODE = ${JSON.stringify(mode)};
const D = ${JSON.stringify(dataset(mode))};
const TEAM = ${JSON.stringify(TEAM_TAGS)};
const KEYS = ['menu', 'themeChoice', 'tags', 'usage', 'changelog', 'confirm'];
const USAGE_SAMPLE = ${JSON.stringify(PUBLISH.usageSample)};
const CHANGELOG_SAMPLE = ${JSON.stringify('Check Figma color and spacing variables, not only raw values.')};
const WITH_FILES = ['passed', 'failed', 'uploading', 'rejected', 'success'];

class Component extends DCLogic {
${BASE_METHODS}
  renderVals() {
    const p = this.props;
    const st = p.state || 'empty';
    const live = this._live(st);
    const top = this._top(p, st, live, []);
    const isNew = MODE === 'new';
    const hasFiles = WITH_FILES.indexOf(st) >= 0;
    const locked = st === 'uploading' || st === 'success';

    const tags = live.tags !== undefined ? live.tags : (hasFiles && isNew ? ['design', 'frontend'] : []);
    const usage = live.usage !== undefined ? live.usage : (hasFiles && isNew ? USAGE_SAMPLE : '');
    const changelog = live.changelog !== undefined ? live.changelog : (hasFiles && !isNew ? CHANGELOG_SAMPLE : '');
    const confirm = live.confirm !== undefined ? live.confirm : (st === 'uploading' || st === 'success');

    const taken = isNew && st === 'rejected';
    const name = taken ? D.takenName : D.name;
    const description = taken ? D.takenDescription : D.description;
    const files = (taken ? D.takenFiles : D.files).map((f) => ({
      path: f.path.replace(/^[^/]+\\//, ''),
      size: f.size,
      isDir: !!f.dir,
      isText: !f.dir && f.text,
      isBinary: !f.dir && !f.text,
      indent: f.dir ? 0 : (f.path.split('/').length - 2) * 16 + 16,
      label: f.dir ? f.path : f.path.split('/').slice(1).join('/'),
    }));

    const finding = (f, kind) => ({
      rule: f.rule,
      where: f.where,
      text: String(f.text).replace(/\`/g, ''),
      snippet: f.snippet,
      hasSnippet: !!f.snippet,
      hasWhere: !!f.where,
      isError: kind === 'error',
      isWarning: kind === 'warning',
      box: kind === 'error'
        ? 'padding:16px;border:1px solid var(--color-danger);border-radius:var(--radius-md);background:var(--color-danger-surface)'
        : 'padding:16px;border:1px solid var(--color-warning);border-radius:var(--radius-md);background:var(--color-warning-surface)',
      color: kind === 'error' ? 'var(--color-danger)' : 'var(--color-warning)',
    });
    let findings = [];
    let verdict = 'passed';
    if (st === 'failed') {
      verdict = 'failed';
      findings = D.errors.map((f) => finding(f, 'error')).concat(D.warnings.map((f) => finding(f, 'warning')));
    } else if (st === 'rejected') {
      verdict = 'rejected';
      findings = D.serverErrors.map((f) => finding(f, 'error'));
    } else if (hasFiles) {
      findings = D.warnings.map((f) => finding(f, 'warning'));
    }
    const nErr = D.errors.length;
    const nWarn = D.warnings.length;

    const tagToggle = (t) => () => {
      const next = tags.indexOf(t) >= 0 ? tags.filter((x) => x !== t) : (tags.length < 5 ? tags.concat([t]) : tags);
      this._upd(st, { tags: next });
    };
    const canPublish = st === 'passed' && confirm && (isNew || changelog.trim().length > 0);

    let publishHint = '';
    if (st === 'empty' || st === 'dragging' || st === 'reading') publishHint = 'Add your skill first.';
    else if (st === 'failed') publishHint = 'Fix the problems above, then add the skill again.';
    else if (st === 'rejected') publishHint = 'Nothing was stored. Fix the problem and add the skill again.';
    else if (st === 'passed' && !confirm) publishHint = 'Tick the confirmation to publish.';
    else if (st === 'passed' && !isNew && !changelog.trim()) publishHint = 'Add a changelog note to publish.';

    return Object.assign({}, top, {
      isNew: isNew,
      isVersion: !isNew,
      dzEmpty: st === 'empty',
      dzDragging: st === 'dragging',
      dzReading: st === 'reading',
      dzLoaded: hasFiles,
      hasFiles: hasFiles,
      locked: locked,
      name: name,
      description: description,
      willPublish: D.willPublish,
      zipSummary: D.zip,
      files: files,
      findings: findings,
      hasFindings: findings.length > 0,
      verdictPassed: hasFiles && verdict === 'passed',
      verdictFailed: verdict === 'failed',
      verdictRejected: verdict === 'rejected',
      passedSummary: nWarn ? 'Pre-check passed with ' + nWarn + (nWarn === 1 ? ' warning' : ' warnings') + '. You can still publish.' : 'Pre-check passed. No problems found.',
      failedSummary: 'Fix ' + nErr + ' problems before publishing',
      checkedInBrowser: verdict === 'failed' || verdict === 'passed',
      rejectedNote: isNew ? 'Nothing was stored. Choose another name and add the skill again.' : 'Nothing was stored. The live version is unchanged.',
      // fields
      tagChips: TEAM.map((t) => ({
        label: t,
        pressed: tags.indexOf(t) >= 0,
        style: tags.indexOf(t) >= 0 ? CHIP_ON : CHIP_OFF,
        toggle: tagToggle(t),
        disabled: locked || (tags.length >= 5 && tags.indexOf(t) < 0),
      })),
      selectedTags: tags.map((t) => ({ label: t, aria: 'Remove tag ' + t, remove: tagToggle(t) })),
      hasSelectedTags: tags.length > 0,
      noSelectedTags: tags.length === 0,
      tagCount: tags.length + ' / 5',
      usage: usage,
      setUsage: (e) => this._upd(st, { usage: e.target.value.slice(0, 10000) }),
      usageCount: usage.length.toLocaleString('en-US') + ' / 10,000',
      changelog: changelog,
      setChangelog: (e) => this._upd(st, { changelog: e.target.value.slice(0, 500) }),
      changelogCount: changelog.length + ' / 500',
      confirm: confirm,
      toggleConfirm: () => this._upd(st, { confirm: !confirm }),
      canPublish: canPublish,
      cannotPublish: !canPublish,
      isUploading: st === 'uploading',
      notUploading: st !== 'uploading',
      publishHint: publishHint,
      hasHint: !!publishHint,
      publishNew: () => this._upd(st, {}),
      successToast: st === 'success',
      successText: 'Published ' + name + ' v' + (isNew ? 1 : ${dataset('version').willPublish.replace(/\D/g, '') || 5}),
    });
  }
}`;

// ---------- markup ----------
const stepHead = (n, title, right = '') => `
<div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:12px">
  <h2 style="${S.h2}"><span style="color:var(--color-text-muted);font-weight:500;margin-right:8px">${n}</span>${title}</h2>${right}
</div>`;

const dropZone = (m) => `
<sc-if value="{{ dzEmpty }}" hint-placeholder-val="{{ true }}">
<div style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:${m ? '28px 16px' : '48px 24px'};border:2px dashed var(--color-border-strong);border-radius:var(--radius-lg);text-align:center">
  ${icon('upload', 28, 'color:var(--color-text-muted)')}
  <div style="font:600 16px/24px var(--font-sans)">${m ? 'Choose a .zip file of your skill' : 'Drag a skill folder or .zip here'}</div>
  <div style="max-width:420px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">SKILL.md at the top level, or inside one folder. Zip up to 2 MB, 5 MB unpacked, 500 files at most.</div>
  <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;${m ? 'width:100%' : ''}">
    ${m ? '' : `<button type="button" style="${S.btn}">${icon('folder', 16)}Choose folder</button>`}
    <button type="button" style="${S.btn}${m ? ';width:100%' : ''}">${icon('archive', 16)}Choose .zip</button>
  </div>
</div>
</sc-if>

<sc-if value="{{ dzDragging }}" hint-placeholder-val="{{ false }}">
<div aria-live="polite" style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:${m ? '28px 16px' : '48px 24px'};border:2px dashed var(--color-accent);border-radius:var(--radius-lg);background:var(--color-surface);text-align:center">
  ${icon('upload', 28, 'color:var(--color-accent)')}
  <div style="font:600 16px/24px var(--font-sans)">Drop to add this skill</div>
  <div style="font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">Release to read the files in your browser. Nothing uploads yet.</div>
</div>
</sc-if>

<sc-if value="{{ dzReading }}" hint-placeholder-val="{{ false }}">
<div role="status" aria-live="polite" style="padding:${m ? '24px 16px' : '32px 24px'};border:1px solid var(--color-border);border-radius:var(--radius-lg)">
  <div style="display:flex;align-items:center;gap:12px;font:500 14px/20px var(--font-sans)"><span class="skel" style="display:inline-block;width:20px;height:20px;border-radius:var(--radius-full)"></span>Reading files&hellip;</div>
  <div style="margin-top:12px;height:6px;border-radius:var(--radius-full);background:var(--color-surface)"><div style="height:6px;width:60%;border-radius:var(--radius-full);background:var(--color-accent)"></div></div>
  <div style="margin-top:8px;font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">Checking SKILL.md, frontmatter and file types</div>
</div>
</sc-if>

<sc-if value="{{ dzLoaded }}" hint-placeholder-val="{{ false }}">
<div style="display:flex;align-items:center;gap:12px;padding:16px;border:1px solid var(--color-border);border-radius:var(--radius-lg)">
  ${icon('folder', 20, 'color:var(--color-text-muted)')}
  <div style="flex:1;min-width:0"><div style="font:500 14px/20px var(--font-mono);overflow-wrap:anywhere">{{ name }}/</div><div style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ zipSummary }}</div></div>
  <button type="button" disabled="{{ locked }}" style="${S.btn};min-height:36px">Replace</button>
</div>
</sc-if>`;

const precheck = `
<sc-if value="{{ hasFiles }}" hint-placeholder-val="{{ true }}">
<section aria-labelledby="precheck-h">
  <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
    <h2 id="precheck-h" style="${S.h2}"><span style="color:var(--color-text-muted);font-weight:500;margin-right:8px">2</span>${'Pre-check'}</h2>
  </div>
  <sc-if value="{{ verdictPassed }}" hint-placeholder-val="{{ true }}">
    <div role="status" style="display:flex;align-items:center;gap:8px;margin-bottom:12px;color:var(--color-success);font:600 14px/20px var(--font-sans)">${icon('circle-check', 18)}<span style="color:var(--color-text)">{{ passedSummary }}</span></div>
  </sc-if>
  <sc-if value="{{ verdictFailed }}" hint-placeholder-val="{{ false }}">
    <div role="alert" style="display:flex;align-items:center;gap:8px;margin-bottom:12px;color:var(--color-danger);font:600 14px/20px var(--font-sans)">${icon('circle-alert', 18)}<span>{{ failedSummary }}</span></div>
  </sc-if>
  <sc-if value="{{ verdictRejected }}" hint-placeholder-val="{{ false }}">
    <div role="alert" style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:8px;color:var(--color-danger);font:600 14px/20px var(--font-sans)">${icon('circle-alert', 18)}<span>The server rejected this upload</span></div><div style="margin-top:4px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ rejectedNote }}</div></div>
  </sc-if>
  <div style="display:flex;flex-direction:column;gap:12px">
    <sc-for list="{{ findings }}" as="f" hint-placeholder-count="2">
    <div style="{{ f.box }}">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;color:{{ f.color }};font:600 14px/20px var(--font-sans)">
        <sc-if value="{{ f.isError }}" hint-placeholder-val="{{ false }}">${icon('circle-alert', 16)}</sc-if>
        <sc-if value="{{ f.isWarning }}" hint-placeholder-val="{{ true }}">${icon('triangle-alert', 16)}</sc-if>
        <span>{{ f.rule }}</span>
        <sc-if value="{{ f.hasWhere }}" hint-placeholder-val="{{ true }}"><span style="margin-left:auto;font:400 12px/16px var(--font-mono);color:var(--color-text-muted)">{{ f.where }}</span></sc-if>
      </div>
      <p style="margin:8px 0 0;font:400 14px/20px var(--font-sans);color:var(--color-text)">{{ f.text }}</p>
      <sc-if value="{{ f.hasSnippet }}" hint-placeholder-val="{{ true }}"><pre style="margin:8px 0 0;padding:8px 12px;border:1px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-bg);font:400 12px/18px var(--font-mono);white-space:pre-wrap;overflow-wrap:anywhere">{{ f.snippet }}</pre></sc-if>
    </div>
    </sc-for>
  </div>
  <sc-if value="{{ checkedInBrowser }}" hint-placeholder-val="{{ true }}"><p style="${S.hint}">Checked in your browser. The server repeats every check when you publish.</p></sc-if>
</section>
</sc-if>`;

const preview = (m) => `
<sc-if value="{{ hasFiles }}" hint-placeholder-val="{{ true }}">
<section aria-labelledby="preview-h">
  ${stepHead(3, 'Preview').replace('<h2 ', '<h2 id="preview-h" ')}
  <div style="${S.card}overflow:hidden">
    <div style="padding:20px">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px">
        <div style="font:600 18px/24px var(--font-mono);overflow-wrap:anywhere">{{ name }}</div>
        <span style="${S.pill}">{{ willPublish }}</span>
        <sc-if value="{{ isVersion }}" hint-placeholder-val="{{ false }}"><span style="${S.pill};gap:6px">${icon('lock', 12)}Name locked</span></sc-if>
      </div>
      <p style="margin:8px 0 0;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ description }}</p>
    </div>
    <div style="border-top:1px solid var(--color-border);background:var(--color-surface);padding:8px 0">
      <sc-for list="{{ files }}" as="f" hint-placeholder-count="5">
        <div style="display:flex;align-items:center;gap:10px;min-height:32px;padding:0 16px 0 {{ f.indent }}px">
          <sc-if value="{{ f.isDir }}" hint-placeholder-val="{{ false }}">${icon('folder', 16, 'color:var(--color-text-muted)')}</sc-if>
          <sc-if value="{{ f.isText }}" hint-placeholder-val="{{ true }}">${icon('file-text', 16, 'color:var(--color-text-muted)')}</sc-if>
          <sc-if value="{{ f.isBinary }}" hint-placeholder-val="{{ false }}">${icon('file', 16, 'color:var(--color-text-muted)')}</sc-if>
          <span style="flex:1;min-width:0;font:400 13px/20px var(--font-mono);overflow-wrap:anywhere">{{ f.label }}</span>
          <sc-if value="{{ f.isBinary }}" hint-placeholder-val="{{ false }}"><span style="${S.pill}">Binary</span></sc-if>
          <span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted);white-space:nowrap">{{ f.size }}</span>
        </div>
      </sc-for>
    </div>
  </div>
</section>
</sc-if>`;

const fields = (m) => `
<section aria-labelledby="details-h">
  ${stepHead(4, 'Details').replace('<h2 ', '<h2 id="details-h" ')}
  <div style="display:flex;flex-direction:column;gap:24px">

    <sc-if value="{{ isNew }}" hint-placeholder-val="{{ true }}">
    <div>
      <div style="display:flex;align-items:baseline;justify-content:space-between"><label for="tag-input" style="${S.label}">Tags</label><span style="font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">{{ tagCount }}</span></div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-height:44px;padding:6px 8px;border:1px solid var(--color-border-strong);border-radius:var(--radius-md);background:var(--color-bg)">
        <sc-for list="{{ selectedTags }}" as="t" hint-placeholder-count="2">
          <span style="${S.pill};min-height:28px;padding:0 2px 0 10px;gap:2px;color:var(--color-text)">{{ t.label }}<button type="button" aria-label="{{ t.aria }}" onClick="{{ t.remove }}" disabled="{{ locked }}" style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;background:transparent;cursor:pointer">${icon('x', 14)}</button></span>
        </sc-for>
        <input id="tag-input" type="text" placeholder="Add a tag" disabled="{{ locked }}" style="flex:1;min-width:96px;height:28px;padding:0 4px;border:0;outline:0;background:transparent;font:400 14px/20px var(--font-sans)">
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
        <sc-for list="{{ tagChips }}" as="c" hint-placeholder-count="9">
          <button type="button" aria-pressed="{{ c.pressed }}" onClick="{{ c.toggle }}" disabled="{{ c.disabled }}" style="{{ c.style }};min-height:28px;padding:0 10px;font-size:12px">{{ c.label }}</button>
        </sc-for>
      </div>
      <p style="${S.hint}">Pick from the team tags or type your own. Lowercase, with hyphens. Up to 5.</p>
    </div>

    <div>
      <div style="display:flex;align-items:baseline;justify-content:space-between"><label for="usage" style="${S.label}">Usage notes <span style="color:var(--color-text-muted);font-weight:400">(optional)</span></label><span style="font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">{{ usageCount }}</span></div>
      <textarea id="usage" rows="5" disabled="{{ locked }}" placeholder="Tell people when and how to use this skill. Markdown is supported." value="{{ usage }}" onChange="{{ setUsage }}" style="${S.input}height:128px;padding:10px 12px;resize:vertical"></textarea>
    </div>
    </sc-if>

    <sc-if value="{{ isVersion }}" hint-placeholder-val="{{ false }}">
    <div>
      <div style="display:flex;align-items:baseline;justify-content:space-between"><label for="changelog" style="${S.label}">Changelog <span style="color:var(--color-danger);font-weight:500">(required)</span></label><span style="font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">{{ changelogCount }}</span></div>
      <textarea id="changelog" rows="3" disabled="{{ locked }}" placeholder="What changed in this version?" value="{{ changelog }}" onChange="{{ setChangelog }}" style="${S.input}height:96px;padding:10px 12px;resize:vertical"></textarea>
      <p style="${S.hint}">1 to 500 characters. People see this in the version history.</p>
    </div>
    </sc-if>

    <label style="display:flex;align-items:flex-start;gap:12px;cursor:pointer;font:500 14px/20px var(--font-sans)">
      <input type="checkbox" checked="{{ confirm }}" onChange="{{ toggleConfirm }}" disabled="{{ locked }}" style="flex:none;width:18px;height:18px;margin:1px 0 0;accent-color:var(--color-accent)">
      <span>Contains no credentials, customer data, or confidential figures.</span>
    </label>

    <div style="display:flex;align-items:flex-start;gap:10px;padding:12px 16px;border-radius:var(--radius-md);background:var(--color-surface);border:1px solid var(--color-border);font:400 14px/20px var(--font-sans)">
      ${icon('info', 18, 'margin-top:1px;color:var(--color-text-muted)')}
      <span>Every signed-in Infinum employee can read this skill. Anyone holding an install URL can download it.</span>
    </div>
  </div>
</section>`;

const publishBar = (m) => `
<div style="display:flex;${m ? 'flex-direction:column;align-items:stretch' : 'align-items:center'};gap:12px;padding-top:24px;border-top:1px solid var(--color-border)">
  <sc-if value="{{ notUploading }}" hint-placeholder-val="{{ true }}">
    <button type="button" onClick="{{ publishNew }}" disabled="{{ cannotPublish }}" style="${S.btnPrimary};min-height:44px;padding:0 24px">Publish</button>
  </sc-if>
  <sc-if value="{{ isUploading }}" hint-placeholder-val="{{ false }}">
    <button type="button" disabled="{{ isUploading }}" aria-busy="true" style="${S.btnPrimary};min-height:44px;padding:0 24px"><span class="skel" style="display:inline-block;width:16px;height:16px;border-radius:var(--radius-full);background:var(--color-accent-contrast);opacity:0.6"></span>Publishing&hellip;</button>
  </sc-if>
  <sc-if value="{{ hasHint }}" hint-placeholder-val="{{ false }}"><span style="font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ publishHint }}</span></sc-if>
</div>`;

const body = (m, mode) => {
  const isNew = mode === 'new';
  const next = m ? 'Skill-Mobile.dc.html' : 'Skill-Desktop.dc.html';
  return `
${rootOpen(`min-height:${m ? 844 : 900}px`)}
${topBar(m, LINKS(m))}
<main style="max-width:880px;margin:0 auto;padding:${m ? '24px 16px 56px' : '40px 24px 80px'}">
  <nav aria-label="Breadcrumb" style="display:flex;align-items:center;gap:6px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">
    <a href="Main.dc.html" style="color:var(--color-text-muted)">Skills</a>${icon('chevron-right', 14)}${isNew ? '<span aria-current="page" style="color:var(--color-text)">Publish</span>' : `<a href="${next}" style="color:var(--color-text-muted);font-family:var(--font-mono)">figma-diff</a>${icon('chevron-right', 14)}<span aria-current="page" style="color:var(--color-text)">New version</span>`}
  </nav>
  <h1 style="${S.h1};margin-top:16px;${m ? 'font-size:24px;line-height:32px' : ''}">${isNew ? 'Publish a skill' : 'Publish a new version of <span style="font-family:var(--font-mono)">figma-diff</span>'}</h1>
  <p style="margin:8px 0 32px;max-width:640px;color:var(--color-text-muted)">${isNew ? 'Add a skill folder or .zip. Your browser checks it first, so most problems show up before anything uploads.' : 'Add the updated skill folder or .zip. The version number is assigned for you.'}</p>

  <div style="display:flex;flex-direction:column;gap:${m ? 32 : 40}px">
    <section aria-labelledby="add-h">
      ${stepHead(1, 'Add your skill').replace('<h2 ', '<h2 id="add-h" ')}
      ${dropZone(m)}
      ${isNew ? `<p style="margin:12px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">${icon('github', 16)}<span>Is the skill in a public GitHub repository?</span><a href="${m ? 'AddFromGitHub-Mobile.dc.html' : 'AddFromGitHub-Desktop.dc.html'}" style="color:var(--color-accent);font-weight:500">Add from GitHub</a></p>` : ''}
    </section>
    ${precheck}
    ${preview(m)}
    ${fields(m)}
    ${publishBar(m)}
  </div>
</main>
${toast(m, 'successToast', 'success', '{{ successText }}', `<a href="${next}" style="color:var(--color-accent);font:500 14px/20px var(--font-sans);white-space:nowrap">View skill</a>`)}
${m ? mobileMenuSheet() : ''}
</div>`;
};

export function publishBoard(m, mode) {
  const states = ['empty', 'dragging', 'reading', 'passed', 'failed', 'uploading', 'rejected', 'success'];
  return {
    html: shell({
      title: `${mode === 'new' ? 'Publish a new skill' : 'Publish a new version'}, ${m ? 'mobile' : 'desktop'}`,
      props: { ...themeProp, ...roleProp, ...stateProp(states, 'passed') },
      preview: m ? { width: 390, height: 3000 } : { width: 1440, height: 2000 },
      body: body(m, mode),
      logic: LOGIC(mode),
    }),
  };
}
