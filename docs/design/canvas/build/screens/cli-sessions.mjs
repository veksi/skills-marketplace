// Me: CLI sessions (brief 7.8, AC-CLI-5).
import { CLI_SESSIONS, CLI_LOGIN } from '../data.mjs';
import {
  S, icon, topBar, mobileMenuSheet, toast, shell, rootOpen, h1, copyCommand, dialog,
  LINKS, viewportH, framePreview,
  themeProp, roleProp, stateProp, BASE_METHODS, BASE_CONSTS, COPY_METHOD,
} from '../lib.mjs';

const sessionsLogic = () => `${BASE_CONSTS}
const SESS = ${JSON.stringify(CLI_SESSIONS)};
const LOGIN = ${JSON.stringify(CLI_LOGIN)};
const KEYS = ['menu', 'themeChoice', 'hosts', 'dialog', 'revoked', 'copied', 'failed'];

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
${rootOpen(`min-height:${viewportH(m)}px`)}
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
${dialog(m, 'dialogOpen', 'revoke-h', `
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
      preview: framePreview(m),
      body: sessionsBody(m),
      logic: sessionsLogic(),
    }),
  };
}
