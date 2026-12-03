import { APP, TOKEN, DETAIL } from '../data.mjs';
import {
  S, icon, avatar, sourceBadge, topBar, mobileMenuSheet, toast, shell, rootOpen,
  themeProp, roleProp, stateProp, BASE_METHODS, BASE_CONSTS,
} from '../lib.mjs';

const LINKS = (m) => ({
  home: 'Main.dc.html',
  publish: m ? 'Publish-Mobile.dc.html' : 'Publish-Desktop.dc.html',
});

const TAB_ON = 'flex:1;min-height:36px;padding:0 8px;border:1px solid var(--color-border-strong);border-radius:var(--radius-sm);background:var(--color-surface-raised);color:var(--color-text);font:600 13px/16px var(--font-sans);cursor:pointer;white-space:nowrap;';
const TAB_OFF = 'flex:1;min-height:36px;padding:0 8px;border:1px solid transparent;border-radius:var(--radius-sm);background:transparent;color:var(--color-text-muted);font:500 13px/16px var(--font-sans);cursor:pointer;white-space:nowrap;';

const LOGIC = () => `${BASE_CONSTS}
const TAB_ON = ${JSON.stringify(TAB_ON)};
const TAB_OFF = ${JSON.stringify(TAB_OFF)};
const APP = ${JSON.stringify(APP)};
const TOKEN = ${JSON.stringify(TOKEN)};
const MASK = '\\u2022\\u2022\\u2022\\u2022\\u2022\\u2022';
const DETAIL = ${JSON.stringify(DETAIL)};
const DEFAULT_STARRED = ['figma-diff', 'release-notes'];
const AGENTS = [
  { id: 'claude-code', label: 'Claude Code' },
  { id: 'cursor', label: 'Cursor' },
  { id: 'codex', label: 'Codex' },
  { id: 'gemini-cli', label: 'Gemini CLI' },
  { id: 'github-copilot', label: 'GitHub Copilot' },
];
const KEYS = ['menu', 'themeChoice', 'tab', 'agents', 'copied', 'failed', 'reveal', 'openVersion', 'report', 'reason', 'sent', 'starred', 'syncLeft', 'syncToast'];
// Sync status callout copy (brief section 6, AC-SYNC-5). {sha} {reason} {v} are filled in below.
const SYNC_STATUS = {
  blocked: { title: 'Sync blocked', text: 'The upstream change {sha} was not published: {reason}.', after: 'The daily sync tries again after the folder changes upstream. Sync now tries again right away.' },
  source_missing: { title: 'Source missing', text: 'The skill folder or its repository is no longer on GitHub.', after: 'Syncing resumes if the folder comes back.' },
  license_changed: { title: 'License changed', text: 'The upstream license is no longer one of the allowed licenses, so new versions are not published.', after: 'Once the license is allowed again, the next upstream change or Sync now resumes syncing.' },
  owner_inactive: { title: 'Sync paused', text: 'The owner\u2019s account is disabled, so new upstream versions are not published.', after: 'Syncing resumes when the owner is active again or an admin transfers ownership.' },
};
const SAMPLE_REASON = 'The usage notes tell people to paste their API key into the prompt.';

class Component extends DCLogic {
${BASE_METHODS}
  renderVals() {
    const p = this.props;
    const st = p.state || 'success';
    const iv = p.installView || 'agent-prompt';
    const skillKey = p.skill || 'figma-diff';
    const key0 = st + ':' + iv + ':' + skillKey;
    const live = this._live(key0);
    const top = this._top(p, key0, live, []);
    const role = p.role || 'member';
    const d = DETAIL[skillKey] || DETAIL['figma-diff'];

    const tab = live.tab || (iv.indexOf('command') === 0 ? 'command' : iv === 'download-zip' ? 'zip' : 'prompt');
    const agents = live.agents || (iv === 'command-all-agents' ? AGENTS.map((a) => a.id) : iv === 'command-no-agents' ? [] : ['claude-code', 'cursor']);
    const copied = live.copied !== undefined ? live.copied : iv === 'copied';
    const failed = live.failed !== undefined ? live.failed : iv === 'copy-failed';
    const reveal = !!live.reveal;
    const report = live.report !== undefined ? live.report : st === 'report-dialog';
    const reason = live.reason !== undefined ? live.reason : (st === 'report-dialog' ? SAMPLE_REASON : '');
    const sent = live.sent !== undefined ? live.sent : st === 'report-sent';
    const openVersion = live.openVersion !== undefined ? live.openVersion : 0;
    const starredNow = live.starred !== undefined ? live.starred : DEFAULT_STARRED.indexOf(d.name) >= 0;
    const starBase = d.stars - (DEFAULT_STARRED.indexOf(d.name) >= 0 ? 1 : 0);

    const urlFull = APP + '/dl/' + d.name + '/latest/' + TOKEN + '.zip';
    const urlMasked = APP + '/dl/' + d.name + '/latest/' + MASK + '.zip';
    const flags = agents.length ? AGENTS.filter((a) => agents.indexOf(a.id) >= 0).map((a) => ' -a ' + a.id).join('') : '';
    const promptFull = 'Follow ' + APP + '/install.md to install the skill "' + d.name + '" from ' + urlFull;
    const promptMasked = 'Follow ' + APP + '/install.md to install the skill "' + d.name + '" from ' + urlMasked;
    const cmdFull = 'npx skills add "' + urlFull + '" -g' + flags;
    const cmdMasked = 'npx skills add "' + urlMasked + '" -g' + flags;

    const copyNow = (text) => () => {
      try { if (typeof navigator !== 'undefined' && navigator.clipboard) Promise.resolve(navigator.clipboard.writeText(text)).catch(function () {}); } catch (e) { /* mock */ }
      this._upd(key0, { copied: true, failed: false });
      clearTimeout(this._t);
      this._t = setTimeout(() => this._upd(key0, { copied: false }), 2000);
    };
    const tabSet = (t) => () => this._upd(key0, { tab: t, copied: false, failed: false });
    const tabObj = (t) => ({ sel: tab === t, style: tab === t ? TAB_ON : TAB_OFF, set: tabSet(t) });
    const toggleAgent = (id) => () => {
      const next = agents.indexOf(id) >= 0 ? agents.filter((x) => x !== id) : agents.concat([id]);
      this._upd(key0, { agents: next });
    };
    const noAgents = tab === 'command' && agents.length === 0;

    const strip = (s) => String(s).replace(/\`/g, '');
    const versions = d.versions.map((v, i) => ({
      v: 'v' + v.v,
      date: v.date,
      publisher: v.publisher,
      changelog: v.changelog,
      open: openVersion === i,
      expanded: openVersion === i,
      toggle: () => this._upd(key0, { openVersion: openVersion === i ? -1 : i }),
      pinned: 'npx skills add "' + APP + '/dl/' + d.name + '/' + v.v + '/' + (reveal ? TOKEN : MASK) + '.zip" -g -a claude-code -a cursor',
      copyPinned: copyNow('npx skills add "' + APP + '/dl/' + d.name + '/' + v.v + '/' + TOKEN + '.zip" -g -a claude-code -a cursor'),
      zipLabel: 'Download zip (' + 'v' + v.v + ')',
      hasCommit: !!v.sha,
      sha: v.sha || '',
      commitUrl: v.commitUrl || '',
      commitLabel: v.sha ? 'Upstream commit ' + v.sha + ' on GitHub' : '',
    }));
    const blocks = (arr) => (arr || []).map((b) => ({ isH: b.kind === 'h', isP: b.kind === 'p', isLi: b.kind === 'li', isCode: b.kind === 'code', text: strip(b.text) }));
    const nWarn = d.warnings.length;
    const reasonLen = reason.length;

    // GitHub-synced skill (AC-SYNC-5..8)
    const src = d.source || null;
    const sync = d.sync || null;
    const isSynced = !!src;
    const status = sync ? sync.status : 'ok';
    const st0 = SYNC_STATUS[status];
    const syncLeft = live.syncLeft !== undefined ? live.syncLeft : 4;
    const callout = st0 ? {
      title: st0.title,
      text: st0.text.replace('{sha}', sync.blockedSha || '').replace('{reason}', sync.reason || ''),
      lastGood: 'v' + d.version + ' is the last good version and is still installable. ' + st0.after,
      checked: 'Last checked ' + sync.checkedRel + '.',
    } : { title: '', text: '', lastGood: '', checked: '' };

    return Object.assign({}, top, {
      isLoading: st === 'loading',
      isNotFound: st === 'not-found',
      isPage: st !== 'loading' && st !== 'not-found',
      name: d.name,
      description: d.description,
      version: 'v' + d.version,
      dateAbs: d.abs,
      dateRel: d.rel,
      zipLabel: 'Download zip (v' + d.version + ', ' + d.zipSize + ')',
      tagList: d.tags.map((t) => ({ t: t })),
      badge: d.badge,
      badgeReason: d.claudeReason || '',
      hasWarnings: nWarn > 0,
      warningsLabel: nWarn + (nWarn === 1 ? ' warning' : ' warnings'),
      warnings: d.warnings.map((w) => ({ rule: w.rule, where: w.where, text: strip(w.text), snippet: w.snippet })),
      hasUsage: !!d.usage,
      noUsage: !d.usage,
      usage: blocks(d.usage),
      body: blocks(d.body),
      frontmatter: d.frontmatter.map((r) => ({ k: r[0], v: r[1] })),
      files: d.files.map((f) => ({ path: f.path, size: f.size, isText: f.text, isBinary: !f.text })),
      fileCount: d.files.length + (d.files.length === 1 ? ' file' : ' files'),
      versions: versions,
      versionCount: d.versions.length + (d.versions.length === 1 ? ' version' : ' versions'),
      ownerName: d.ownerName,
      ownerEmail: d.ownerEmail,
      ownerInitials: d.ownerInitials,
      hasMaintainers: d.maintainerList.length > 0,
      noMaintainers: d.maintainerList.length === 0,
      maintainers: d.maintainerList,
      stars: starBase + (starredNow ? 1 : 0),
      starred: starredNow,
      notStarred: !starredNow,
      starLabel: starredNow ? 'Starred' : 'Star',
      toggleStar: () => this._upd(key0, { starred: !starredNow }),
      downloads: d.downloads,
      showPublishVersion: !isSynced && (role === 'owner' || role === 'maintainer'),
      showSettings: role === 'owner' || role === 'admin',
      showActions: (!isSynced && role === 'maintainer') || role === 'owner' || role === 'admin',
      isSynced: isSynced,
      sourceRepo: src ? src.repo : '',
      sourceUrl: src ? src.folderUrl : '',
      sourceRepoUrl: src ? src.repoUrl : '',
      sourceLicense: src ? src.license : '',
      syncOk: isSynced && status === 'ok',
      checkedRel: sync ? sync.checkedRel : '',
      checkedAbs: sync ? sync.checkedAbs : '',
      syncCallout: isSynced && status !== 'ok',
      callout: callout,
      showSyncNow: (role === 'owner' || role === 'admin') && status !== 'owner_inactive',
      showTransfer: role === 'admin' && status === 'owner_inactive',
      syncNowDisabled: syncLeft <= 0,
      syncNowLeft: syncLeft + ' of 5 left today',
      syncNow: () => this._upd(key0, { syncLeft: Math.max(0, syncLeft - 1), syncToast: true }),
      syncToast: !!live.syncToast,
      syncToastText: src ? 'Checking ' + src.repo + ' for changes to ' + d.name : '',
      // install panel
      tabs: { prompt: tabObj('prompt'), command: tabObj('command'), zip: tabObj('zip') },
      tabPrompt: tab === 'prompt',
      tabCommand: tab === 'command',
      tabZip: tab === 'zip',
      tabHasLink: tab !== 'zip',
      shownText: tab === 'command' ? (reveal ? cmdFull : cmdMasked) : (reveal ? promptFull : promptMasked),
      revealLabel: reveal ? 'Hide' : 'Show',
      revealPressed: reveal,
      toggleReveal: () => this._upd(key0, { reveal: !reveal }),
      copyLabel: copied ? 'Copied' : 'Copy',
      copyDisabled: noAgents,
      noAgents: noAgents,
      copy: copyNow(tab === 'command' ? cmdFull : promptFull),
      agents: AGENTS.map((a) => ({ label: a.label, checked: agents.indexOf(a.id) >= 0, toggle: toggleAgent(a.id) })),
      copiedToast: copied,
      failedToast: failed,
      closeFailed: () => this._upd(key0, { failed: false }),
      // report
      reportOpen: report,
      openReport: () => this._upd(key0, { report: true }),
      closeReport: () => this._upd(key0, { report: false }),
      reason: reason,
      setReason: (e) => this._upd(key0, { reason: e.target.value.slice(0, 1000) }),
      reasonCount: reasonLen + ' / 1000',
      reasonInvalid: reasonLen === 0,
      sendReport: () => this._upd(key0, { report: false, reason: '', sent: true }),
      sentToast: sent,
    });
  }
}`;

// ---------- pieces ----------
const linkBtn = (href, label, ic) =>
  `<a href="${href}" style="${S.btn}">${ic ? icon(ic, 16) : ''}${label}</a>`;

const headerBlock = (m) => `
<div style="padding:${m ? '16px 16px 0' : '32px 0 0'}">
  <nav aria-label="Breadcrumb" style="display:flex;align-items:center;gap:6px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">
    <a href="Main.dc.html" style="color:var(--color-text-muted)">Skills</a>${icon('chevron-right', 14)}<span aria-current="page" style="color:var(--color-text);font-family:var(--font-mono)">{{ name }}</span>
  </nav>
  <div style="display:flex;${m ? 'flex-direction:column;' : ''}align-items:${m ? 'stretch' : 'flex-start'};justify-content:space-between;gap:16px;margin-top:16px">
    <div style="min-width:0;flex:1">
      <h1 style="margin:0;font:600 ${m ? 24 : 30}px/${m ? 32 : 38}px var(--font-mono);letter-spacing:-0.01em;overflow-wrap:anywhere">{{ name }}</h1>
      <div style="margin-top:6px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ version }} &middot; updated <time title="{{ dateAbs }}">{{ dateRel }}</time></div>
      <sc-if value="{{ isSynced }}" hint-placeholder-val="{{ false }}">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:4px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">
        <span>Synced from <a href="{{ sourceRepoUrl }}" style="color:var(--color-text);font-family:var(--font-mono)">{{ sourceRepo }}</a> &middot; {{ sourceLicense }}</span>
        <sc-if value="{{ syncOk }}" hint-placeholder-val="{{ false }}"><span>&middot; Checked <time title="{{ checkedAbs }}">{{ checkedRel }}</time></span></sc-if>
      </div>
      </sc-if>
      <p style="margin:12px 0 0;max-width:720px;font:400 ${m ? 16 : 18}px/${m ? 24 : 28}px var(--font-sans)">{{ description }}</p>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:16px">
        <sc-if value="{{ isSynced }}" hint-placeholder-val="{{ false }}"><a href="{{ sourceUrl }}" title="Source folder on GitHub" style="display:inline-flex;text-decoration:none">${sourceBadge('{{ sourceRepo }}', 'min-height:28px')}</a></sc-if>
        <sc-if value="{{ hasWarnings }}" hint-placeholder-val="{{ true }}">
          <a href="#warnings" style="display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 10px;border-radius:var(--radius-full);border:1px solid var(--color-warning);background:var(--color-warning-surface);color:var(--color-warning);font:600 12px/16px var(--font-sans);text-decoration:none">${icon('triangle-alert', 14)}{{ warningsLabel }}</a>
        </sc-if>
        <sc-if value="{{ badge }}" hint-placeholder-val="{{ true }}">
          <span class="tipwrap"><button type="button" aria-describedby="claude-tip" style="${S.pill};min-height:28px;cursor:help">Won&rsquo;t upload to claude.ai</button><span role="tooltip" id="claude-tip" class="tip">{{ badgeReason }}</span></span>
        </sc-if>
      </div>
    </div>
    <sc-if value="{{ showActions }}" hint-placeholder-val="{{ false }}">
    <div style="display:flex;flex-wrap:wrap;gap:8px;${m ? '' : 'flex:none'}">
      <sc-if value="{{ showPublishVersion }}" hint-placeholder-val="{{ false }}"><a href="${m ? 'PublishVersion-Mobile.dc.html' : 'PublishVersion-Desktop.dc.html'}" style="${S.btnPrimary}">${icon('upload', 16)}Publish new version</a></sc-if>
      <sc-if value="{{ showSettings }}" hint-placeholder-val="{{ false }}"><a href="${m ? 'SettingsSync-Mobile.dc.html' : 'SettingsSync-Desktop.dc.html'}" style="${S.btn}">Settings</a></sc-if>
    </div>
    </sc-if>
  </div>
  <sc-if value="{{ syncCallout }}" hint-placeholder-val="{{ false }}">
  <div role="status" style="display:flex;${m ? 'flex-direction:column;' : ''}align-items:flex-start;gap:12px;margin-top:20px;max-width:880px;padding:16px;border:1px solid var(--color-warning);border-radius:var(--radius-md);background:var(--color-warning-surface)">
    <div style="display:flex;gap:10px;flex:1;min-width:0">
      ${icon('triangle-alert', 18, 'margin-top:1px;color:var(--color-warning)')}
      <div style="min-width:0">
        <div style="font:600 14px/20px var(--font-sans);color:var(--color-warning)">{{ callout.title }}</div>
        <p style="margin:4px 0 0;font:400 14px/20px var(--font-sans);overflow-wrap:anywhere">{{ callout.text }}</p>
        <p style="margin:4px 0 0;font:400 14px/20px var(--font-sans)">{{ callout.lastGood }}</p>
        <p style="margin:4px 0 0;font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ callout.checked }}</p>
      </div>
    </div>
    <sc-if value="{{ showSyncNow }}" hint-placeholder-val="{{ false }}">
    <div style="display:flex;flex-direction:column;align-items:${m ? 'flex-start;padding-left:28px' : 'flex-end'};gap:4px;flex:none">
      <button type="button" onClick="{{ syncNow }}" disabled="{{ syncNowDisabled }}" style="${S.btn};min-height:36px">${icon('refresh-cw', 16)}Sync now</button>
      <span style="font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">{{ syncNowLeft }}</span>
    </div>
    </sc-if>
    <sc-if value="{{ showTransfer }}" hint-placeholder-val="{{ false }}">
    <div style="flex:none;${m ? 'padding-left:28px' : ''}"><a href="${m ? 'SettingsSync-Mobile.dc.html' : 'SettingsSync-Desktop.dc.html'}" style="${S.btn};min-height:36px">Transfer ownership</a></div>
    </sc-if>
  </div>
  </sc-if>
</div>`;

const copyBlock = `
<div>
  <div class="mono-wrap" style="padding:12px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-surface);font:400 13px/20px var(--font-mono)">{{ shownText }}</div>
  <div style="display:flex;align-items:center;gap:8px;margin-top:8px">
    <button type="button" aria-pressed="{{ revealPressed }}" onClick="{{ toggleReveal }}" style="${S.btnGhost};min-height:36px;padding:0 10px">${icon('eye', 16)}{{ revealLabel }} token</button>
    <button type="button" onClick="{{ copy }}" disabled="{{ copyDisabled }}" style="${S.btnPrimary};margin-left:auto;min-width:96px">${icon('copy', 16)}{{ copyLabel }}</button>
  </div>
  <sc-if value="{{ noAgents }}" hint-placeholder-val="{{ false }}"><p style="${S.hint};color:var(--color-danger)">Choose at least one agent</p></sc-if>
</div>`;

const installPanel = (m) => `
<section id="install" aria-labelledby="install-h" style="${S.card}padding:20px;display:flex;flex-direction:column;gap:16px;background:var(--color-surface-raised)">
  <h2 id="install-h" style="${S.h2}">Install</h2>
  <sc-if value="{{ hasWarnings }}" hint-placeholder-val="{{ true }}">
    <a href="#warnings" style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:var(--radius-md);background:var(--color-warning-surface);color:var(--color-warning);font:500 13px/18px var(--font-sans)">${icon('triangle-alert', 16)}Review warnings before installing</a>
  </sc-if>
  <div role="tablist" aria-label="Install method" style="display:flex;gap:4px;padding:4px;border-radius:var(--radius-md);background:var(--color-surface);border:1px solid var(--color-border)">
    <button type="button" role="tab" aria-selected="{{ tabs.prompt.sel }}" onClick="{{ tabs.prompt.set }}" style="{{ tabs.prompt.style }}">Agent prompt</button>
    <button type="button" role="tab" aria-selected="{{ tabs.command.sel }}" onClick="{{ tabs.command.set }}" style="{{ tabs.command.style }}">Command</button>
    <button type="button" role="tab" aria-selected="{{ tabs.zip.sel }}" onClick="{{ tabs.zip.set }}" style="{{ tabs.zip.style }}">Download zip</button>
  </div>

  <sc-if value="{{ tabPrompt }}" hint-placeholder-val="{{ true }}">
  <div role="tabpanel" aria-label="Agent prompt" style="display:flex;flex-direction:column;gap:12px">
    <p style="margin:0;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">Paste this into your AI agent. It reads the instructions, asks before replacing anything, and installs the skill for you.</p>
    ${copyBlock}
  </div>
  </sc-if>

  <sc-if value="{{ tabCommand }}" hint-placeholder-val="{{ false }}">
  <div role="tabpanel" aria-label="Command" style="display:flex;flex-direction:column;gap:12px">
    <fieldset style="margin:0;padding:0;border:0;min-width:0">
      <legend style="padding:0;margin:0 0 4px;font:500 13px/18px var(--font-sans);color:var(--color-text-muted)">Install for</legend>
      <div style="display:flex;flex-wrap:wrap;gap:0 16px">
        <sc-for list="{{ agents }}" as="a" hint-placeholder-count="5">
          <label style="display:inline-flex;align-items:center;gap:8px;min-height:32px;cursor:pointer;font:400 14px/20px var(--font-sans)"><input type="checkbox" checked="{{ a.checked }}" onChange="{{ a.toggle }}" style="width:16px;height:16px;margin:0;accent-color:var(--color-accent)">{{ a.label }}</label>
        </sc-for>
      </div>
    </fieldset>
    ${copyBlock}
    <ul style="margin:0;padding:0 0 0 18px;display:flex;flex-direction:column;gap:4px;font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">
      <li>Requires Node.js 22.20 or newer.</li>
      <li>Tested on macOS and Linux.</li>
      <li>This command skips your agent&rsquo;s review step.</li>
      <li><code style="font:400 12px/16px var(--font-mono)">npx skills update -g</code> fetches newer versions.</li>
    </ul>
  </div>
  </sc-if>

  <sc-if value="{{ tabZip }}" hint-placeholder-val="{{ false }}">
  <div role="tabpanel" aria-label="Download zip" style="display:flex;flex-direction:column;gap:12px">
    <p style="margin:0;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">No terminal needed. Download the zip, then upload it in your app.</p>
    <a href="#download" style="${S.btnPrimary};width:100%">${icon('download', 16)}{{ zipLabel }}</a>
    <div style="display:flex;flex-direction:column;border-top:1px solid var(--color-border)">
      <a href="#guide-claude-ai" style="display:flex;align-items:center;justify-content:space-between;min-height:44px;border-bottom:1px solid var(--color-border);text-decoration:none;font:500 14px/20px var(--font-sans)">How to upload to claude.ai${icon('chevron-right', 16)}</a>
      <a href="#guide-claude-desktop" style="display:flex;align-items:center;justify-content:space-between;min-height:44px;border-bottom:1px solid var(--color-border);text-decoration:none;font:500 14px/20px var(--font-sans)">How to upload in Claude Desktop / Cowork${icon('chevron-right', 16)}</a>
      <a href="#guide-chatgpt" style="display:flex;align-items:center;justify-content:space-between;min-height:44px;text-decoration:none;font:500 14px/20px var(--font-sans)">How to upload to ChatGPT${icon('chevron-right', 16)}</a>
    </div>
  </div>
  </sc-if>

  <sc-if value="{{ tabHasLink }}" hint-placeholder-val="{{ true }}">
  <p style="margin:0;display:flex;align-items:flex-start;gap:8px;font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">${icon('lock', 14, 'margin-top:2px')}<span>This link contains your personal install token. Don&rsquo;t share it. <a href="#me" style="color:var(--color-accent)">Rotate token</a></span></p>
  </sc-if>
</section>`;

const sideMeta = `
<section aria-label="About this skill" style="display:flex;flex-direction:column;gap:20px">
  <div style="${S.card}padding:20px;display:flex;flex-direction:column;gap:16px">
    <div>
      <div style="font:500 12px/16px var(--font-sans);color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.04em">Owner</div>
      <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
        ${avatar('{{ ownerInitials }}', 32)}
        <div style="min-width:0"><div style="font:500 14px/20px var(--font-sans)">{{ ownerName }}</div><div style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted);overflow-wrap:anywhere">{{ ownerEmail }}</div></div>
      </div>
    </div>
    <div>
      <div style="font:500 12px/16px var(--font-sans);color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.04em">Maintainers</div>
      <sc-if value="{{ noMaintainers }}" hint-placeholder-val="{{ false }}"><div style="margin-top:8px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">None</div></sc-if>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
        <sc-for list="{{ maintainers }}" as="mt" hint-placeholder-count="2">
          <div style="display:flex;align-items:center;gap:10px">${avatar('{{ mt.initials }}', 28)}<span style="font:400 14px/20px var(--font-sans)">{{ mt.name }}</span></div>
        </sc-for>
      </div>
    </div>
  </div>
  <div style="display:flex;flex-direction:column;gap:16px">
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
      <div style="padding:12px;border:1px solid var(--color-border);border-radius:var(--radius-md)"><div style="font:600 20px/28px var(--font-sans)">{{ stars }}</div><div style="font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">Stars</div></div>
      <div style="padding:12px;border:1px solid var(--color-border);border-radius:var(--radius-md)"><div style="font:600 20px/28px var(--font-sans)">{{ downloads }}</div><div style="font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">Downloads</div></div>
      <div style="padding:12px;border:1px solid var(--color-border);border-radius:var(--radius-md)"><div style="font:600 20px/28px var(--font-sans)">{{ version }}</div><div style="font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">Latest</div></div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px">
      <sc-for list="{{ tagList }}" as="t" hint-placeholder-count="3"><span style="${S.pill}">{{ t.t }}</span></sc-for>
    </div>
    <div style="display:flex;gap:8px">
      <button type="button" aria-pressed="{{ starred }}" onClick="{{ toggleStar }}" style="${S.btn};flex:1">
        <sc-if value="{{ starred }}" hint-placeholder-val="{{ false }}">${icon('star', 16, '', true)}</sc-if>
        <sc-if value="{{ notStarred }}" hint-placeholder-val="{{ true }}">${icon('star', 16)}</sc-if>
        {{ starLabel }}
      </button>
      <button type="button" aria-haspopup="dialog" onClick="{{ openReport }}" style="${S.btn};flex:1">${icon('flag', 16)}Report</button>
    </div>
  </div>
</section>`;

const sectionHead = (m) => (id, title, extra = '') =>
  `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:12px"><h2 id="${id}" style="${S.h2}">${title}</h2>${m && id === 'warnings' ? '' : extra}</div>`;

const mdBlocks = (list) => `
<sc-for list="{{ ${list} }}" as="b" hint-placeholder-count="4">
  <sc-if value="{{ b.isH }}" hint-placeholder-val="{{ false }}"><h3 style="margin:20px 0 6px;font:600 16px/24px var(--font-sans)">{{ b.text }}</h3></sc-if>
  <sc-if value="{{ b.isP }}" hint-placeholder-val="{{ true }}"><p style="margin:0 0 10px;font:400 15px/24px var(--font-sans)">{{ b.text }}</p></sc-if>
  <sc-if value="{{ b.isLi }}" hint-placeholder-val="{{ false }}"><div style="display:flex;gap:10px;margin:0 0 6px;font:400 15px/24px var(--font-sans)"><span aria-hidden="true" style="flex:none;width:6px;height:6px;margin-top:9px;border-radius:var(--radius-full);background:var(--color-text-muted)"></span><span style="min-width:0">{{ b.text }}</span></div></sc-if>
  <sc-if value="{{ b.isCode }}" hint-placeholder-val="{{ false }}"><pre style="margin:6px 0 10px;padding:12px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-surface);font:400 13px/20px var(--font-mono);white-space:pre-wrap;overflow-wrap:anywhere">{{ b.text }}</pre></sc-if>
</sc-for>`;

const mainSections = (m) => {
  const sectionHead_ = sectionHead(m);
  return `
<div style="display:flex;flex-direction:column;gap:${m ? 32 : 40}px;min-width:0">
  <sc-if value="{{ hasWarnings }}" hint-placeholder-val="{{ true }}">
  <section aria-labelledby="warnings">
    ${sectionHead_('warnings', 'Warnings', '<span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">Found by automated checks when this version was published</span>')}
    <div style="display:flex;flex-direction:column;gap:12px">
      <sc-for list="{{ warnings }}" as="w" hint-placeholder-count="2">
      <div role="note" style="padding:16px;border:1px solid var(--color-warning);border-radius:var(--radius-md);background:var(--color-warning-surface)">
        <div style="display:flex;align-items:center;gap:8px;color:var(--color-warning);font:600 14px/20px var(--font-sans)">${icon('triangle-alert', 16)}<span>{{ w.rule }}</span><span style="margin-left:auto;font:400 12px/16px var(--font-mono);color:var(--color-text-muted)">{{ w.where }}</span></div>
        <p style="margin:8px 0 0;font:400 14px/20px var(--font-sans)">{{ w.text }}</p>
        <pre style="margin:8px 0 0;padding:8px 12px;border:1px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-bg);font:400 12px/18px var(--font-mono);white-space:pre-wrap;overflow-wrap:anywhere">{{ w.snippet }}</pre>
      </div>
      </sc-for>
    </div>
  </section>
  </sc-if>

  <section aria-labelledby="usage">
    ${sectionHead_('usage', 'How to use')}
    <sc-if value="{{ hasUsage }}" hint-placeholder-val="{{ true }}">${mdBlocks('usage')}</sc-if>
    <sc-if value="{{ noUsage }}" hint-placeholder-val="{{ false }}"><p style="margin:0;color:var(--color-text-muted)">The owner hasn&rsquo;t added usage notes yet. Open <code style="font:400 13px/20px var(--font-mono)">SKILL.md</code> below to see what this skill does.</p></sc-if>
  </section>

  <section aria-labelledby="skillmd">
    ${sectionHead_('skillmd', 'SKILL.md')}
    <div style="border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden">
      <div style="padding:20px ${m ? 16 : 24}px 12px">${mdBlocks('body')}</div>
      <div style="border-top:1px solid var(--color-border);background:var(--color-surface);padding:16px ${m ? 16 : 24}px">
        <div style="margin-bottom:8px;font:500 12px/16px var(--font-sans);color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.04em">Frontmatter</div>
        <sc-for list="{{ frontmatter }}" as="r" hint-placeholder-count="3">
          <div style="display:grid;grid-template-columns:${m ? 'minmax(0,110px)' : 'minmax(0,160px)'} minmax(0,1fr);gap:12px;padding:8px 0;border-top:1px solid var(--color-border);font:400 13px/20px var(--font-sans)">
            <span style="font-family:var(--font-mono);color:var(--color-text-muted);overflow-wrap:anywhere">{{ r.k }}</span>
            <span style="font-family:var(--font-mono);overflow-wrap:anywhere">{{ r.v }}</span>
          </div>
        </sc-for>
      </div>
    </div>
  </section>

  <section aria-labelledby="files">
    ${sectionHead_('files', 'Files', '<span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ fileCount }}</span>')}
    <div style="border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden">
      <sc-for list="{{ files }}" as="f" hint-placeholder-count="3">
      <a href="#file-viewer" class="navlink" style="display:flex;align-items:center;gap:10px;min-height:44px;padding:0 16px;border-top:1px solid var(--color-border);text-decoration:none;color:var(--color-text)">
        <sc-if value="{{ f.isText }}" hint-placeholder-val="{{ true }}">${icon('file-text', 16, 'color:var(--color-text-muted)')}</sc-if>
        <sc-if value="{{ f.isBinary }}" hint-placeholder-val="{{ false }}">${icon('file', 16, 'color:var(--color-text-muted)')}</sc-if>
        <span style="flex:1;min-width:0;font:400 13px/20px var(--font-mono);overflow-wrap:anywhere">{{ f.path }}</span>
        <sc-if value="{{ f.isBinary }}" hint-placeholder-val="{{ false }}"><span style="${S.pill}">Binary</span></sc-if>
        <span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted);white-space:nowrap">{{ f.size }}</span>
      </a>
      </sc-for>
    </div>
  </section>

  <section aria-labelledby="versions">
    ${sectionHead_('versions', 'Version history', '<span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ versionCount }}</span>')}
    <div style="border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden">
      <sc-for list="{{ versions }}" as="v" hint-placeholder-count="4">
      <div style="border-top:1px solid var(--color-border)">
        <div style="display:flex;align-items:flex-start">
        <button type="button" aria-expanded="{{ v.expanded }}" onClick="{{ v.toggle }}" style="display:flex;align-items:flex-start;gap:12px;flex:1;min-width:0;min-height:56px;padding:12px 16px;border:0;background:transparent;text-align:left;cursor:pointer">
          ${icon('chevron-right', 16, 'margin-top:3px;color:var(--color-text-muted)')}
          <span style="flex:1;min-width:0">
            <span style="display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px"><span style="font:600 14px/20px var(--font-mono)">{{ v.v }}</span><span style="font:400 13px/20px var(--font-sans);color:var(--color-text-muted)">{{ v.date }} &middot; {{ v.publisher }}</span></span>
            <span style="display:block;margin-top:2px;font:400 14px/20px var(--font-sans);overflow-wrap:anywhere">{{ v.changelog }}</span>
          </span>
        </button>
        <sc-if value="{{ v.hasCommit }}" hint-placeholder-val="{{ false }}">
        <a href="{{ v.commitUrl }}" aria-label="{{ v.commitLabel }}" title="{{ v.commitLabel }}" style="flex:none;display:inline-flex;align-items:center;gap:4px;min-height:32px;margin:12px 12px 0 0;padding:0 8px;border:1px solid var(--color-border);border-radius:var(--radius-sm);color:var(--color-text-muted);text-decoration:none;font:400 12px/16px var(--font-mono)">${icon('git-commit', 14)}{{ v.sha }}</a>
        </sc-if>
        </div>
        <sc-if value="{{ v.open }}" hint-placeholder-val="{{ false }}">
        <div style="padding:0 16px 16px 44px;display:flex;flex-direction:column;gap:8px">
          <div style="font:500 12px/16px var(--font-sans);color:var(--color-text-muted)">Pinned to this version</div>
          <div class="mono-wrap" style="padding:10px 12px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-surface);font:400 12px/18px var(--font-mono)">{{ v.pinned }}</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" onClick="{{ v.copyPinned }}" style="${S.btn};min-height:36px">${icon('copy', 16)}Copy command</button>
            <a href="#download" style="${S.btn};min-height:36px">${icon('download', 16)}{{ v.zipLabel }}</a>
          </div>
        </div>
        </sc-if>
      </div>
      </sc-for>
    </div>
  </section>
</div>`;
};

const skeletonPage = (m) => `
<div aria-busy="true" aria-label="Loading skill" style="padding:${m ? '24px 16px' : '32px 0'}">
  <div class="skel" style="height:16px;width:160px"></div>
  <div class="skel" style="height:36px;width:${m ? '70%' : '320px'};margin-top:20px"></div>
  <div class="skel" style="height:16px;width:140px;margin-top:12px"></div>
  <div class="skel" style="height:20px;width:100%;max-width:640px;margin-top:20px"></div>
  <div class="skel" style="height:20px;width:80%;max-width:520px;margin-top:8px"></div>
  <div style="display:${m ? 'flex;flex-direction:column' : 'grid;grid-template-columns:minmax(0,1fr) 384px'};gap:${m ? 24 : 48}px;margin-top:32px">
    <div style="${m ? 'order:2;' : ''}display:flex;flex-direction:column;gap:20px">
      <div class="skel" style="height:24px;width:140px"></div>
      <div class="skel" style="height:16px;width:100%"></div><div class="skel" style="height:16px;width:92%"></div><div class="skel" style="height:16px;width:60%"></div>
      <div class="skel" style="height:180px;width:100%;margin-top:12px"></div>
      <div class="skel" style="height:24px;width:100px;margin-top:12px"></div>
      <div class="skel" style="height:44px;width:100%"></div><div class="skel" style="height:44px;width:100%"></div>
    </div>
    <div style="${m ? 'order:1;' : ''}display:flex;flex-direction:column;gap:16px">
      <div class="skel" style="height:24px;width:80px"></div>
      <div class="skel" style="height:40px;width:100%"></div>
      <div class="skel" style="height:96px;width:100%"></div>
      <div class="skel" style="height:40px;width:100%"></div>
    </div>
  </div>
</div>`;

const notFound = (m) => `
<div style="max-width:560px;margin:0 auto;padding:${m ? '64px 16px' : '120px 24px'};text-align:left">
  <div style="font:500 14px/20px var(--font-sans);color:var(--color-text-muted)">404</div>
  <h1 style="${S.h1};margin-top:8px">Page not found</h1>
  <p style="margin:12px 0 24px;color:var(--color-text-muted)">This page doesn&rsquo;t exist, or you don&rsquo;t have access to it.</p>
  <a href="Main.dc.html" style="${S.btn}">Back to the catalog</a>
</div>`;

const reportDialog = (m) => `
<sc-if value="{{ reportOpen }}" hint-placeholder-val="{{ false }}">
<div style="position:absolute;left:0;right:0;top:0;height:${m ? 844 : 900}px;z-index:50;display:flex;align-items:${m ? 'flex-end' : 'center'};justify-content:center;background:var(--color-scrim)">
  <div role="dialog" aria-modal="true" aria-labelledby="report-h" style="width:${m ? '100%' : '480px'};padding:24px;border:1px solid var(--color-border-strong);border-radius:${m ? '16px 16px 0 0' : 'var(--radius-lg)'};background:var(--color-surface-raised)">
    <h2 id="report-h" style="${S.h2}">Report <span style="font-family:var(--font-mono)">{{ name }}</span></h2>
    <p style="margin:8px 0 16px;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">Tell the admins what is wrong. They will look at it and may unpublish the skill.</p>
    <label for="reason" style="${S.label}">Reason (required)</label>
    <textarea id="reason" rows="4" maxlength="1000" value="{{ reason }}" onChange="{{ setReason }}" style="${S.input}height:112px;padding:10px 12px;resize:vertical"></textarea>
    <div style="display:flex;justify-content:flex-end;margin-top:4px;font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">{{ reasonCount }}</div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">
      <button type="button" onClick="{{ closeReport }}" style="${S.btn}">Cancel</button>
      <button type="button" onClick="{{ sendReport }}" disabled="{{ reasonInvalid }}" style="${S.btnPrimary}">Send report</button>
    </div>
  </div>
</div>
</sc-if>`;

const body = (m) => `
${rootOpen(`min-height:${m ? 844 : 900}px`)}
${topBar(m, LINKS(m))}
<sc-if value="{{ isPage }}" hint-placeholder-val="{{ true }}">
<div style="${m ? '' : 'max-width:1280px;margin:0 auto;padding:0 24px 80px'}">
  ${headerBlock(m)}
  ${
    m
      ? `<div style="padding:24px 16px 48px;display:flex;flex-direction:column;gap:32px">
    ${installPanel(true)}
    ${mainSections(true)}
    ${sideMeta}
  </div>`
      : `<div style="display:grid;grid-template-columns:minmax(0,1fr) 384px;gap:48px;align-items:start;margin-top:32px">
    ${mainSections(false)}
    <aside aria-label="Install and details" style="position:sticky;top:24px;display:flex;flex-direction:column;gap:24px">
      ${installPanel(false)}
      ${sideMeta}
    </aside>
  </div>`
  }
</div>
</sc-if>
<sc-if value="{{ isLoading }}" hint-placeholder-val="{{ false }}"><div style="${m ? '' : 'max-width:1280px;margin:0 auto;padding:0 24px'}">${skeletonPage(m)}</div></sc-if>
<sc-if value="{{ isNotFound }}" hint-placeholder-val="{{ false }}">${notFound(m)}</sc-if>
${reportDialog(m)}
${toast(m, 'copiedToast', 'success', 'Copied to clipboard')}
${toast(m, 'failedToast', 'error', 'Couldn&rsquo;t copy. Select the text manually.', `<button type="button" onClick="{{ closeFailed }}" aria-label="Dismiss" style="${S.btnGhost};padding:0;width:32px;min-height:32px">${icon('x', 16)}</button>`)}
${toast(m, 'sentToast', 'success', 'Report sent to admins')}
${toast(m, 'syncToast', 'info', '{{ syncToastText }}')}
${m ? mobileMenuSheet() : ''}
</div>`;

export function skillBoard(m) {
  const states = ['success', 'loading', 'not-found', 'report-dialog', 'report-sent'];
  const install = ['agent-prompt', 'command', 'command-all-agents', 'command-no-agents', 'download-zip', 'copied', 'copy-failed'];
  return {
    html: shell({
      title: m ? 'Skill page, mobile' : 'Skill page, desktop',
      props: {
        ...themeProp,
        ...roleProp,
        ...stateProp(states),
        skill: { editor: 'enum', options: ['figma-diff', 'deploy-helper', 'release-notes', 'estimate-sanity-check', 'synced-ok', 'synced-blocked', 'owner-inactive'], default: 'figma-diff', section: 'Skill' },
        installView: { editor: 'enum', options: install, default: 'agent-prompt', section: 'Install panel' },
      },
      preview: m ? { width: 390, height: 4200 } : { width: 1440, height: 2600 },
      body: body(m),
      logic: LOGIC(),
    }),
  };
}
