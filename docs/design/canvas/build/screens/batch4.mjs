// Batch 4: agent publish + GitHub-synced skills (brief sections 7.7, 7.8, 7.12, 7.13).
// Four board pairs: CLI activate, Add from GitHub, Me CLI sessions, Settings GitHub source.
import {
  TEAM_TAGS, DETAIL, CLI_LOGIN, CLI_SESSIONS, ACTIVATE,
  GH_PREVIEW, GH_REFUSED, GH_NO_SKILLS, GH_MISSING, GH_PARTIAL,
} from '../data.mjs';
import {
  S, icon, sourceBadge, sourceChoice, topBar, mobileMenuSheet, toast, shell, rootOpen,
  themeProp, roleProp, stateProp, BASE_METHODS, BASE_CONSTS,
} from '../lib.mjs';

const LINKS = (m) => ({
  home: 'Main.dc.html',
  publish: m ? 'Publish-Mobile.dc.html' : 'Publish-Desktop.dc.html',
});
const board = (base, m) => `${base}-${m ? 'Mobile' : 'Desktop'}.dc.html`;

const crumbs = (items) => `
<nav aria-label="Breadcrumb" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">
  ${items
    .map(([label, href, mono]) =>
      href
        ? `<a href="${href}" style="color:var(--color-text-muted)${mono ? ';font-family:var(--font-mono)' : ''}">${label}</a>`
        : `<span aria-current="page" style="color:var(--color-text)${mono ? ';font-family:var(--font-mono)' : ''}">${label}</span>`)
    .join(icon('chevron-right', 14))}
</nav>`;

const h1 = (m, text, extra = '') => `<h1 style="${S.h1};${m ? 'font-size:24px;line-height:32px;' : ''}${extra}">${text}</h1>`;

const scrimDialog = (m, cond, labelId, inner) => `
<sc-if value="{{ ${cond} }}" hint-placeholder-val="{{ false }}">
<div style="position:absolute;left:0;right:0;top:0;height:${m ? 844 : 900}px;z-index:50;display:flex;align-items:${m ? 'flex-end' : 'center'};justify-content:center;background:var(--color-scrim)">
  <div role="dialog" aria-modal="true" aria-labelledby="${labelId}" style="width:${m ? '100%' : '480px'};padding:24px;border:1px solid var(--color-border-strong);border-radius:${m ? '16px 16px 0 0' : 'var(--radius-lg)'};background:var(--color-surface-raised)">
    ${inner}
  </div>
</div>
</sc-if>`;

const copyCommand = (textHole, copyHole, labelHole) => `
<div style="display:flex;align-items:stretch;gap:8px;flex-wrap:wrap">
  <code class="mono-wrap" style="flex:1;min-width:0;padding:10px 12px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-surface);font:400 13px/20px var(--font-mono)">{{ ${textHole} }}</code>
  <button type="button" onClick="{{ ${copyHole} }}" style="${S.btn};min-width:96px">${icon('copy', 16)}{{ ${labelHole} }}</button>
</div>`;

// Shared logic: a copy button with a 2 s "Copied" state.
const COPY_METHOD = `
  _copy(key, text) {
    return () => {
      try { if (typeof navigator !== 'undefined' && navigator.clipboard) Promise.resolve(navigator.clipboard.writeText(text)).catch(function () {}); } catch (e) { /* mock */ }
      this._upd(key, { copied: true });
      clearTimeout(this._t);
      this._t = setTimeout(() => this._upd(key, { copied: false }), 2000);
    };
  }`;

// =====================================================================
// CLI activate /cli/activate (brief 7.12, AC-CLI-1)
// =====================================================================
const activateLogic = () => `${BASE_CONSTS}
const A = ${JSON.stringify(ACTIVATE)};
const LOGIN = ${JSON.stringify(CLI_LOGIN)};
const KEYS = ['menu', 'themeChoice', 'view', 'copied'];

class Component extends DCLogic {
${BASE_METHODS}
${COPY_METHOD}
  renderVals() {
    const p = this.props;
    const st = p.state || 'pending';
    const live = this._live(st);
    const top = this._top(p, st, live, []);
    const view = live.view || st;
    return Object.assign({}, top, {
      isPending: view === 'pending',
      isApproved: view === 'approved',
      isDenied: view === 'denied',
      isExpired: view === 'expired',
      code: A.code,
      host: A.host,
      question: 'Allow the Infinum Skills CLI on ' + A.host + ' to publish new versions of skills you own or maintain?',
      approvedNote: 'The CLI on ' + A.host + ' can publish new versions until 2 Jan 2027.',
      deniedNote: 'The CLI on ' + A.host + ' was not signed in and got no access. You can close this tab.',
      allow: () => this._upd(st, { view: 'approved' }),
      deny: () => this._upd(st, { view: 'denied' }),
      loginCmd: LOGIN,
      copyLogin: this._copy(st, LOGIN),
      copyLabel: live.copied ? 'Copied' : 'Copy',
    });
  }
}`;

const activateBody = (m) => {
  const card = `${S.card}width:100%;max-width:480px;padding:${m ? 24 : 32}px;display:flex;flex-direction:column;gap:16px`;
  const eyebrow = `<div style="display:flex;align-items:center;gap:8px;font:500 13px/18px var(--font-sans);color:var(--color-text-muted)">${icon('terminal', 16)}Infinum Skills CLI</div>`;
  return `
${rootOpen(`min-height:${m ? 844 : 900}px`)}
${topBar(m, LINKS(m))}
<main style="display:flex;justify-content:center;padding:${m ? '32px 16px 56px' : '96px 24px 120px'}">

<sc-if value="{{ isPending }}" hint-placeholder-val="{{ true }}">
<section aria-labelledby="act-h" style="${card}">
  ${eyebrow}
  ${h1(m, 'Sign in the CLI', 'margin:0').replace('<h1 ', '<h1 id="act-h" ')}
  <p style="margin:0;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">Check that this code matches the one in your terminal.</p>
  <div aria-label="Code" style="padding:20px 12px;border:1px solid var(--color-border-strong);border-radius:var(--radius-md);background:var(--color-surface);text-align:center;font:600 ${m ? 32 : 40}px/1.2 var(--font-mono);letter-spacing:0.08em">{{ code }}</div>
  <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--color-border);border-radius:var(--radius-md);font:400 14px/20px var(--font-sans)">
    ${icon('laptop', 18, 'color:var(--color-text-muted)')}<span style="color:var(--color-text-muted)">Machine</span><span style="margin-left:auto;font-family:var(--font-mono);overflow-wrap:anywhere">{{ host }}</span>
  </div>
  <p style="margin:0;font:500 16px/24px var(--font-sans)">{{ question }}</p>
  <p style="margin:0;font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">The CLI can only publish new versions. It can&rsquo;t download skills, change settings or publish new skills. Access lasts 30 days. You can revoke it any time in <a href="${board('MeCliSessions', m)}" style="color:var(--color-accent)">CLI sessions</a>.</p>
  <div style="display:flex;gap:8px;margin-top:4px;${m ? 'flex-direction:column-reverse' : 'justify-content:flex-end'}">
    <button type="button" onClick="{{ deny }}" style="${S.btn};${m ? '' : 'min-width:112px'}">Deny</button>
    <button type="button" onClick="{{ allow }}" style="${S.btnPrimary};${m ? '' : 'min-width:112px'}">Allow</button>
  </div>
</section>
</sc-if>

<sc-if value="{{ isApproved }}" hint-placeholder-val="{{ false }}">
<section role="status" aria-labelledby="ok-h" style="${card}">
  ${icon('circle-check', 32, 'color:var(--color-success)')}
  ${h1(m, 'CLI signed in', 'margin:0').replace('<h1 ', '<h1 id="ok-h" ')}
  <p style="margin:0;font:500 16px/24px var(--font-sans)">You can return to your terminal.</p>
  <p style="margin:0;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ approvedNote }}</p>
  <a href="${board('MeCliSessions', m)}" style="${S.btn};align-self:flex-start">Manage CLI sessions</a>
</section>
</sc-if>

<sc-if value="{{ isDenied }}" hint-placeholder-val="{{ false }}">
<section role="status" aria-labelledby="no-h" style="${card}">
  ${icon('circle-x', 32, 'color:var(--color-text-muted)')}
  ${h1(m, 'Access denied', 'margin:0').replace('<h1 ', '<h1 id="no-h" ')}
  <p style="margin:0;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ deniedNote }}</p>
  <a href="Main.dc.html" style="${S.btn};align-self:flex-start">Back to the catalog</a>
</section>
</sc-if>

<sc-if value="{{ isExpired }}" hint-placeholder-val="{{ false }}">
<section role="alert" aria-labelledby="exp-h" style="${card}">
  ${icon('clock', 32, 'color:var(--color-warning)')}
  ${h1(m, 'Code expired', 'margin:0').replace('<h1 ', '<h1 id="exp-h" ')}
  <p style="margin:0;font:500 16px/24px var(--font-sans)">This code has expired. Run login again.</p>
  <p style="margin:0;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">Codes work for 10 minutes. Run this in your terminal to get a new one:</p>
  ${copyCommand('loginCmd', 'copyLogin', 'copyLabel')}
</section>
</sc-if>

</main>
${m ? mobileMenuSheet() : ''}
</div>`;
};

export function cliActivateBoard(m) {
  return {
    html: shell({
      title: `CLI activate, ${m ? 'mobile' : 'desktop'}`,
      props: { ...themeProp, ...roleProp, ...stateProp(['pending', 'approved', 'denied', 'expired'], 'pending') },
      preview: m ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      body: activateBody(m),
      logic: activateLogic(),
    }),
  };
}

// =====================================================================
// Me: CLI sessions (brief 7.8, AC-CLI-5)
// =====================================================================
const sessionsLogic = () => `${BASE_CONSTS}
const SESS = ${JSON.stringify(CLI_SESSIONS)};
const LOGIN = ${JSON.stringify(CLI_LOGIN)};
const KEYS = ['menu', 'themeChoice', 'hosts', 'dialog', 'revoked', 'copied'];

class Component extends DCLogic {
${BASE_METHODS}
${COPY_METHOD}
  renderVals() {
    const p = this.props;
    const st = p.state || 'list';
    const live = this._live(st);
    const top = this._top(p, st, live, []);
    const all = SESS.map((s) => s.host);
    const hosts = live.hosts || (st === 'empty' ? [] : st === 'revoked-toast' ? all.filter((h) => h !== 'vedran-studio') : all);
    const dialog = live.dialog !== undefined ? live.dialog : (st === 'revoke-dialog' ? 'vedran-studio' : '');
    const revoked = live.revoked !== undefined ? live.revoked : (st === 'revoked-toast' ? 'vedran-studio' : '');
    const rows = SESS.filter((s) => hosts.indexOf(s.host) >= 0).map((s) => ({
      host: s.host,
      created: s.created,
      lastUsed: s.lastUsed,
      lastUsedAbs: s.lastUsedAbs,
      expires: s.expires,
      aria: 'Revoke ' + s.host,
      revoke: () => this._upd(st, { hosts: hosts, dialog: s.host, revoked: '' }),
    }));
    return Object.assign({}, top, {
      rows: rows,
      hasRows: rows.length > 0,
      noRows: rows.length === 0,
      countLabel: rows.length + (rows.length === 1 ? ' machine' : ' machines'),
      dialogOpen: !!dialog,
      dialogHost: dialog,
      dialogText: 'The CLI on ' + dialog + ' stops working right away. To publish from that machine again, run login there.',
      cancel: () => this._upd(st, { hosts: hosts, dialog: '' }),
      confirm: () => this._upd(st, { hosts: hosts.filter((h) => h !== dialog), dialog: '', revoked: dialog }),
      toastOn: !!revoked,
      toastText: 'Revoked ' + revoked,
      loginCmd: LOGIN,
      copyLogin: this._copy(st, LOGIN),
      copyLabel: live.copied ? 'Copied' : 'Copy',
    });
  }
}`;

const sessionsBody = (m) => {
  const th = 'font:500 12px/16px var(--font-sans);color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.04em';
  const cols = 'grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) 96px';
  const desktopList = `
<div role="table" aria-label="CLI sessions" style="border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden">
  <div role="row" style="display:grid;${cols};gap:16px;align-items:center;padding:10px 16px;background:var(--color-surface)">
    <span role="columnheader" style="${th}">Machine</span><span role="columnheader" style="${th}">Created</span><span role="columnheader" style="${th}">Last used</span><span role="columnheader" style="${th}">Expires</span><span role="columnheader" style="${th};text-align:right">Action</span>
  </div>
  <sc-for list="{{ rows }}" as="r" hint-placeholder-count="2">
  <div role="row" style="display:grid;${cols};gap:16px;align-items:center;min-height:56px;padding:8px 16px;border-top:1px solid var(--color-border);font:400 14px/20px var(--font-sans)">
    <span role="cell" style="display:flex;align-items:center;gap:10px;min-width:0">${icon('laptop', 18, 'color:var(--color-text-muted)')}<span style="font-family:var(--font-mono);overflow-wrap:anywhere">{{ r.host }}</span></span>
    <span role="cell">{{ r.created }}</span>
    <span role="cell"><time title="{{ r.lastUsedAbs }}">{{ r.lastUsed }}</time></span>
    <span role="cell">{{ r.expires }}</span>
    <span role="cell" style="display:flex;justify-content:flex-end"><button type="button" aria-label="{{ r.aria }}" aria-haspopup="dialog" onClick="{{ r.revoke }}" style="${S.btn};min-height:36px;color:var(--color-danger)">Revoke</button></span>
  </div>
  </sc-for>
</div>`;
  const dlRow = (label, val) => `<div style="display:flex;justify-content:space-between;gap:12px;font:400 14px/20px var(--font-sans)"><span style="color:var(--color-text-muted)">${label}</span><span style="text-align:right">${val}</span></div>`;
  const mobileList = `
<div role="list" aria-label="CLI sessions" style="display:flex;flex-direction:column;gap:12px">
  <sc-for list="{{ rows }}" as="r" hint-placeholder-count="2">
  <div role="listitem" style="${S.card}padding:16px;display:flex;flex-direction:column;gap:8px">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px">${icon('laptop', 18, 'color:var(--color-text-muted)')}<span style="font:500 15px/22px var(--font-mono);overflow-wrap:anywhere">{{ r.host }}</span></div>
    ${dlRow('Created', '{{ r.created }}')}
    ${dlRow('Last used', '<time title="{{ r.lastUsedAbs }}">{{ r.lastUsed }}</time>')}
    ${dlRow('Expires', '{{ r.expires }}')}
    <button type="button" aria-label="{{ r.aria }}" aria-haspopup="dialog" onClick="{{ r.revoke }}" style="${S.btn};margin-top:8px;width:100%;color:var(--color-danger)">Revoke</button>
  </div>
  </sc-for>
</div>`;
  return `
${rootOpen(`min-height:${m ? 844 : 900}px`)}
${topBar(m, LINKS(m))}
<main style="max-width:880px;margin:0 auto;padding:${m ? '24px 16px 56px' : '40px 24px 80px'}">
  ${h1(m, 'Me')}
  <p style="margin:4px 0 32px;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">Ana Horvat &middot; ana.horvat@infinum.com</p>
  <section aria-labelledby="cli-h">
    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px">
      <h2 id="cli-h" style="${S.h2}">CLI sessions</h2>
      <sc-if value="{{ hasRows }}" hint-placeholder-val="{{ true }}"><span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ countLabel }}</span></sc-if>
    </div>
    <p style="margin:4px 0 16px;max-width:640px;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">Machines where the Infinum Skills CLI can publish new versions of skills you own or maintain. Each session ends 30 days after sign-in.</p>
    <sc-if value="{{ hasRows }}" hint-placeholder-val="{{ true }}">${m ? mobileList : desktopList}</sc-if>
    <sc-if value="{{ noRows }}" hint-placeholder-val="{{ false }}">
    <div style="display:flex;flex-direction:column;gap:12px;padding:${m ? 20 : 24}px;border:1px dashed var(--color-border-strong);border-radius:var(--radius-lg)">
      <h3 style="${S.h3}">No CLI sessions</h3>
      <p style="margin:0;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">Publish new versions of your skills straight from your AI agent: sign in the CLI once on your machine with this command.</p>
      ${copyCommand('loginCmd', 'copyLogin', 'copyLabel')}
    </div>
    </sc-if>
  </section>
</main>
${scrimDialog(m, 'dialogOpen', 'revoke-h', `
    <h2 id="revoke-h" style="${S.h2}">Revoke <span style="font-family:var(--font-mono)">{{ dialogHost }}</span>?</h2>
    <p style="margin:8px 0 0;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">{{ dialogText }}</p>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:24px">
      <button type="button" onClick="{{ cancel }}" style="${S.btn}">Cancel</button>
      <button type="button" onClick="{{ confirm }}" style="${S.btnDanger}">Revoke</button>
    </div>`)}
${toast(m, 'toastOn', 'success', '{{ toastText }}')}
${m ? mobileMenuSheet() : ''}
</div>`;
};

export function meCliSessionsBoard(m) {
  return {
    html: shell({
      title: `Me, CLI sessions, ${m ? 'mobile' : 'desktop'}`,
      props: { ...themeProp, ...roleProp, ...stateProp(['list', 'empty', 'revoke-dialog', 'revoked-toast'], 'list') },
      preview: m ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      body: sessionsBody(m),
      logic: sessionsLogic(),
    }),
  };
}

// =====================================================================
// Skill settings: GitHub source (brief 7.7, AC-SYNC-7)
// =====================================================================
const syncSkill = (k) => {
  const d = DETAIL[k];
  return { name: d.name, version: d.version, ...d.source, sync: d.sync, lastSha: d.versions[0].sha };
};

const settingsLogic = () => `${BASE_CONSTS}
const OK = ${JSON.stringify(syncSkill('synced-ok'))};
const BLOCKED = ${JSON.stringify(syncSkill('synced-blocked'))};
const KEYS = ['menu', 'themeChoice', 'left', 'dialog', 'stopped', 'toast'];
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
    const left = live.left !== undefined ? live.left : (st === 'sync-now-used-up' ? 0 : 4);
    const dialog = live.dialog !== undefined ? live.dialog : st === 'stop-syncing-dialog';
    const stopped = live.stopped !== undefined ? live.stopped : st === 'stopped';
    const toastText = live.toast || '';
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
      blockedTitle: 'Sync blocked',
      blockedText: 'The upstream change ' + d.sync.blockedSha + ' was not published: ' + d.sync.reason + '.',
      blockedAfter: 'v' + d.version + ' is the last good version and is still installable. The daily sync tries again after the folder changes upstream. Sync now tries again right away.',
      syncing: !stopped,
      stopped: stopped,
      stoppedText: d.name + ' is no longer synced from ' + d.repo + '. It stays at v' + d.version + ' until its owner or a maintainer publishes a new version on the web or with the CLI.',
      resumeText: 'Resume to follow ' + d.repo + ' again. The next upstream change is published as a new version after the usual checks.',
      resume: () => this._upd(st, { left: left, stopped: false, dialog: false, toast: 'Syncing resumed. The next daily sync checks ' + d.repo + '.' }),
      left: left + ' of 5 left today',
      usedUp: left <= 0,
      syncNow: () => this._upd(st, { left: Math.max(0, left - 1), toast: 'Checking ' + d.repo + ' for changes to ' + d.name }),
      openStop: () => this._upd(st, { left: left, dialog: true, toast: '' }),
      dialogOpen: dialog && !stopped,
      dialogText: d.name + ' freezes at its current version, v' + d.version + '. Future versions come only from its owner and maintainers, on the web or with the CLI. You can resume syncing later from this page.',
      cancel: () => this._upd(st, { left: left, dialog: false }),
      confirmStop: () => this._upd(st, { left: left, dialog: false, stopped: true, toast: 'Stopped syncing ' + d.name }),
      toastOn: !!toastText,
      toastText: toastText,
      toastInfo: !!toastText && toastText.indexOf('Checking') === 0,
      toastDone: !!toastText && toastText.indexOf('Checking') !== 0,
    });
  }
}`;

const settingsBody = (m) => {
  const row = (label, val) => `
  <div style="display:grid;grid-template-columns:${m ? 'minmax(0,1fr)' : '160px minmax(0,1fr)'};gap:${m ? 2 : 16}px;padding:12px 0;border-top:1px solid var(--color-border);font:400 14px/20px var(--font-sans)">
    <dt style="color:var(--color-text-muted)">${label}</dt><dd style="margin:0;min-width:0;overflow-wrap:anywhere">${val}</dd>
  </div>`;
  return `
${rootOpen(`min-height:${m ? 844 : 900}px`)}
${topBar(m, LINKS(m))}
<main style="max-width:880px;margin:0 auto;padding:${m ? '24px 16px 56px' : '40px 24px 80px'}">
  ${crumbs([['Skills', 'Main.dc.html'], ['{{ name }}', board('Skill', m), true], ['Settings']])}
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
          <span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ left }}</span>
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
${scrimDialog(m, 'dialogOpen', 'stop-h', `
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
        role: { editor: 'enum', options: ['owner', 'admin'], default: 'owner', section: 'Viewer' },
        ...stateProp(['ok', 'blocked', 'sync-now-used-up', 'stop-syncing-dialog', 'stopped'], 'ok'),
      },
      preview: m ? { width: 390, height: 1100 } : { width: 1440, height: 900 },
      body: settingsBody(m),
      logic: settingsLogic(),
    }),
  };
}

// =====================================================================
// Add from GitHub /publish/github (brief 7.13, AC-SYNC-1..4)
// =====================================================================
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
        problem: s.problem === 'taken' ? 'Name is taken' : s.problem === 'license' ? 'License not allowed: ' + s.license : s.problem === 'unfinished' ? 'Marked unfinished upstream' : '',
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
  const skillLink = board('Skill', m);
  const stepHead = (n, title, id, right = '') => `
<div style="display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px;margin-bottom:12px">
  <h2 id="${id}" style="${S.h2}"><span style="color:var(--color-text-muted);font-weight:500;margin-right:8px">${n}</span>${title}</h2>${right}
</div>`;
  const pillDanger = `display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:0 8px;border-radius:var(--radius-full);border:1px solid var(--color-danger);background:var(--color-danger-surface);color:var(--color-danger);font:500 12px/16px var(--font-sans);white-space:nowrap`;
  const pillWarn = `display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:0 8px;border-radius:var(--radius-full);border:1px solid var(--color-warning);background:var(--color-warning-surface);color:var(--color-warning);font:500 12px/16px var(--font-sans);white-space:nowrap`;
  return `
${rootOpen(`min-height:${m ? 844 : 900}px`)}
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
              <sc-if value="{{ r.isBlocking }}" hint-placeholder-val="{{ false }}"><span style="${pillDanger}">${icon('circle-alert', 12)}{{ r.problem }}</span></sc-if>
              <sc-if value="{{ r.isUnfinished }}" hint-placeholder-val="{{ false }}"><span style="${pillWarn}">${icon('triangle-alert', 12)}{{ r.problem }}</span></sc-if>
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
      preview: m ? { width: 390, height: 3000 } : { width: 1440, height: 2200 },
      body: ghBody(m),
      logic: ghLogic(),
    }),
  };
}
