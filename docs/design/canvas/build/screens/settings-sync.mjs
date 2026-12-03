// Skill settings: GitHub source (brief 7.7, AC-SYNC-7).
import { DETAIL } from '../data.mjs';
import { SYNC_LOGIC } from '../sync.mjs';
import {
  S, icon, sourceBadge, topBar, mobileMenuSheet, toast, shell, rootOpen, h1, crumbs, dialog,
  LINKS, boardFile, viewportH, framePreview,
  themeProp, stateProp, BASE_METHODS, BASE_CONSTS,
} from '../lib.mjs';

const syncSkill = (k) => {
  const d = DETAIL[k];
  return { name: d.name, version: d.version, ...d.source, sync: d.sync, lastSha: d.versions[0].sha };
};

const settingsLogic = () => `${BASE_CONSTS}
${SYNC_LOGIC}
const OK = ${JSON.stringify(syncSkill('synced-ok'))};
const BLOCKED = ${JSON.stringify(syncSkill('synced-blocked'))};
const KEYS = ['menu', 'themeChoice', 'left', 'dialog', 'stopped', 'toast', 'toastKind'];
// Owners and admins both see Sync now and Stop syncing (decided 2026-12-03).

class Component extends DCLogic {
${BASE_METHODS}
  renderVals() {
    const p = this.props;
    const st = p.state || 'ok';
    const live = this._live(st);
    const top = this._top(p, st, live, []);
    const d = st === 'blocked' ? BLOCKED : OK;
    const blocked = d.sync.status === 'blocked';
    const left = live.left !== undefined ? live.left : (st === 'sync-now-used-up' ? 0 : SYNC.limit - SYNC.usedToday);
    const dialog = live.dialog !== undefined ? live.dialog : st === 'stop-syncing-dialog';
    const stopped = live.stopped !== undefined ? live.stopped : st === 'stopped';
    const toastText = live.toast || '';
    const toastInfo = !!toastText && live.toastKind === 'info';
    const callout = syncCallout(d.sync, d.version);
    return Object.assign({}, top, {
      name: d.name,
      repo: d.repo,
      repoUrl: d.repoUrl,
      path: d.path,
      folderUrl: d.folderUrl,
      license: d.license,
      checkedRel: d.sync.checkedRel,
      checkedAbs: d.sync.checkedAbs,
      isOk: !blocked,
      isBlocked: blocked,
      statusOk: 'Up to date. v' + d.version + ' matches commit ' + d.lastSha + '.',
      blockedTitle: callout.title,
      blockedText: callout.text,
      blockedAfter: callout.lastGood,
      syncing: !stopped,
      stopped: stopped,
      stoppedText: d.name + ' is no longer synced from ' + d.repo + '. It stays at v' + d.version + ' until its owner or a maintainer publishes a new version on the web or with the CLI.',
      resumeText: 'Resume to follow ' + d.repo + ' again. The next upstream change is published as a new version after the usual checks.',
      resume: () => this._upd(st, { left: left, stopped: false, dialog: false, toast: 'Syncing resumed. The next daily sync checks ' + d.repo + '.', toastKind: 'success' }),
      leftLabel: syncLeftLabel(left),
      usedUp: left <= 0,
      syncNow: () => this._upd(st, { left: Math.max(0, left - 1), toast: syncCheckingText(d.repo, d.name), toastKind: 'info' }),
      openStop: () => this._upd(st, { left: left, dialog: true, toast: '' }),
      dialogOpen: dialog && !stopped,
      dialogText: d.name + ' freezes at its current version, v' + d.version + '. Future versions come only from its owner and maintainers, on the web or with the CLI. You can resume syncing later from this page.',
      cancel: () => this._upd(st, { left: left, dialog: false }),
      confirmStop: () => this._upd(st, { left: left, dialog: false, stopped: true, toast: 'Stopped syncing ' + d.name, toastKind: 'success' }),
      toastOn: !!toastText,
      toastText: toastText,
      toastInfo: toastInfo,
      toastDone: !!toastText && !toastInfo,
    });
  }
}`;

const settingsBody = (m) => {
  const row = (label, val) => `
  <div style="display:grid;grid-template-columns:${m ? 'minmax(0,1fr)' : '160px minmax(0,1fr)'};gap:${m ? 2 : 16}px;padding:12px 0;border-top:1px solid var(--color-border);font:400 14px/20px var(--font-sans)">
    <dt style="color:var(--color-text-muted)">${label}</dt><dd style="margin:0;min-width:0;overflow-wrap:anywhere">${val}</dd>
  </div>`;
  return `
${rootOpen(`min-height:${viewportH(m)}px`)}
${topBar(m, LINKS(m))}
<main style="max-width:880px;margin:0 auto;padding:${m ? '24px 16px 56px' : '40px 24px 80px'}">
  ${crumbs([['Skills', 'Main.dc.html'], ['{{ name }}', boardFile('Skill', m), true], ['Settings']])}
  ${h1(m, 'Settings for <span style="font-family:var(--font-mono)">{{ name }}</span>', 'margin-top:16px;overflow-wrap:anywhere')}
  <div style="height:32px"></div>

  <section aria-labelledby="gh-h" style="${S.card}padding:${m ? 16 : 24}px">
    <div style="display:flex;align-items:center;gap:10px">${icon('github', 20)}<h2 id="gh-h" style="${S.h2}">GitHub source</h2></div>

    <sc-if value="{{ syncing }}" hint-placeholder-val="{{ true }}">
    <p style="margin:8px 0 16px;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">This skill is synced from GitHub. The daily sync publishes a new version when the folder changes upstream, after the same checks as any publish.</p>
    <dl style="margin:0">
      ${row('Repository', `<a href="{{ repoUrl }}" style="display:inline-flex;text-decoration:none">${sourceBadge('{{ repo }}')}</a>`)}
      ${row('Path', `<a href="{{ folderUrl }}" style="font-family:var(--font-mono)">{{ path }}</a>`)}
      ${row('License', '{{ license }}')}
      ${row('Status', `<sc-if value="{{ isOk }}" hint-placeholder-val="{{ true }}"><span style="display:inline-flex;align-items:flex-start;gap:6px">${icon('circle-check', 16, 'margin-top:2px;color:var(--color-success)')}<span>{{ statusOk }}</span></span></sc-if><sc-if value="{{ isBlocked }}" hint-placeholder-val="{{ false }}"><span style="display:inline-flex;align-items:center;gap:6px;color:var(--color-warning);font-weight:600">${icon('triangle-alert', 16)}Blocked</span></sc-if>`)}
      ${row('Last checked', '<time title="{{ checkedAbs }}">{{ checkedRel }}</time>')}
    </dl>

    <sc-if value="{{ isBlocked }}" hint-placeholder-val="{{ false }}">
    <div role="status" style="display:flex;gap:10px;margin-top:8px;padding:16px;border:1px solid var(--color-warning);border-radius:var(--radius-md);background:var(--color-warning-surface)">
      ${icon('triangle-alert', 18, 'margin-top:1px;color:var(--color-warning)')}
      <div style="min-width:0">
        <div style="font:600 14px/20px var(--font-sans);color:var(--color-warning)">{{ blockedTitle }}</div>
        <p style="margin:4px 0 0;font:400 14px/20px var(--font-sans)">{{ blockedText }}</p>
        <p style="margin:4px 0 0;font:400 14px/20px var(--font-sans)">{{ blockedAfter }}</p>
      </div>
    </div>
    </sc-if>

    <div style="display:flex;${m ? 'flex-direction:column;' : ''}gap:${m ? 20 : 32}px;margin-top:20px;padding-top:20px;border-top:1px solid var(--color-border)">
      <div style="flex:1;min-width:0">
        <h3 style="${S.h3}">Sync now</h3>
        <p style="margin:4px 0 12px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">Check GitHub for changes now instead of waiting for the daily sync.</p>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px">
          <button type="button" onClick="{{ syncNow }}" disabled="{{ usedUp }}" style="${S.btn}">${icon('refresh-cw', 16)}Sync now</button>
          <span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ leftLabel }}</span>
        </div>
        <sc-if value="{{ usedUp }}" hint-placeholder-val="{{ false }}"><p style="${S.hint}">You can sync again after 00:00 UTC.</p></sc-if>
      </div>
      <div style="flex:1;min-width:0">
        <h3 style="${S.h3}">Stop syncing</h3>
        <p style="margin:4px 0 12px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">Keep the skill at its current version and publish new versions yourself.</p>
        <button type="button" aria-haspopup="dialog" onClick="{{ openStop }}" style="${S.btn}">Stop syncing</button>
      </div>
    </div>
    </sc-if>

    <sc-if value="{{ stopped }}" hint-placeholder-val="{{ false }}">
    <p style="margin:8px 0 0;font:400 14px/20px var(--font-sans)">{{ stoppedText }}</p>
    <div style="margin-top:20px;padding-top:20px;border-top:1px solid var(--color-border)">
      <h3 style="${S.h3}">Resume syncing</h3>
      <p style="margin:4px 0 12px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ resumeText }}</p>
      <button type="button" onClick="{{ resume }}" style="${S.btn}">${icon('refresh-cw', 16)}Resume syncing</button>
    </div>
    </sc-if>
  </section>
</main>
${dialog(m, 'dialogOpen', 'stop-h', `
    <h2 id="stop-h" style="${S.h2}">Stop syncing <span style="font-family:var(--font-mono)">{{ name }}</span>?</h2>
    <p style="margin:8px 0 0;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">{{ dialogText }}</p>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:24px">
      <button type="button" onClick="{{ cancel }}" style="${S.btn}">Cancel</button>
      <button type="button" onClick="{{ confirmStop }}" style="${S.btnPrimary}">Stop syncing</button>
    </div>`)}
${toast(m, 'toastInfo', 'info', '{{ toastText }}')}
${toast(m, 'toastDone', 'success', '{{ toastText }}')}
${m ? mobileMenuSheet() : ''}
</div>`;
};

export function settingsSyncBoard(m) {
  return {
    html: shell({
      title: `Skill settings, GitHub source, ${m ? 'mobile' : 'desktop'}`,
      props: {
        ...themeProp,
        // Only owners and admins reach this page; they see the same section (admins also get the Admin menu link).
        role: { editor: 'enum', options: ['owner', 'admin'], default: 'owner', section: 'Viewer' },
        ...stateProp(['ok', 'blocked', 'sync-now-used-up', 'stop-syncing-dialog', 'stopped'], 'ok'),
      },
      preview: framePreview(m),
      body: settingsBody(m),
      logic: settingsLogic(),
    }),
  };
}
