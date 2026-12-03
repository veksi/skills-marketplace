// CLI activate /cli/activate (brief 7.12, AC-CLI-1).
import { ACTIVATE, CLI_LOGIN } from '../data.mjs';
import {
  S, icon, topBar, mobileMenuSheet, shell, rootOpen, h1, copyCommand,
  LINKS, boardFile, viewportH, framePreview,
  themeProp, roleProp, stateProp, BASE_METHODS, BASE_CONSTS, COPY_METHOD,
} from '../lib.mjs';

const activateLogic = () => `${BASE_CONSTS}
const A = ${JSON.stringify(ACTIVATE)};
const LOGIN = ${JSON.stringify(CLI_LOGIN)};
const KEYS = ['menu', 'themeChoice', 'view', 'copied', 'failed'];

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
${rootOpen(`min-height:${viewportH(m)}px`)}
${topBar(m, LINKS(m))}
<main style="display:flex;justify-content:center;padding:${m ? '32px 16px 56px' : '96px 24px 120px'}">

<sc-if value="{{ isPending }}" hint-placeholder-val="{{ true }}">
<section aria-labelledby="act-h" style="${card}">
  ${eyebrow}
  ${h1(m, 'Sign in the CLI', 'margin:0', 'act-h')}
  <p style="margin:0;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">Check that this code matches the one in your terminal.</p>
  <div aria-label="Code" style="padding:20px 12px;border:1px solid var(--color-border-strong);border-radius:var(--radius-md);background:var(--color-surface);text-align:center;font:600 ${m ? 32 : 40}px/1.2 var(--font-mono);letter-spacing:0.08em">{{ code }}</div>
  <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--color-border);border-radius:var(--radius-md);font:400 14px/20px var(--font-sans)">
    ${icon('laptop', 18, 'color:var(--color-text-muted)')}<span style="color:var(--color-text-muted)">Machine</span><span style="margin-left:auto;font-family:var(--font-mono);overflow-wrap:anywhere">{{ host }}</span>
  </div>
  <p style="margin:0;font:500 16px/24px var(--font-sans)">{{ question }}</p>
  <p style="margin:0;font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">The CLI can only publish new versions. It can&rsquo;t download skills, change settings or publish new skills. Access lasts 30 days. You can revoke it any time in <a href="${boardFile('MeCliSessions', m)}" style="color:var(--color-accent)">CLI sessions</a>.</p>
  <div style="display:flex;gap:8px;margin-top:4px;${m ? 'flex-direction:column-reverse' : 'justify-content:flex-end'}">
    <button type="button" onClick="{{ deny }}" style="${S.btn};${m ? '' : 'min-width:112px'}">Deny</button>
    <button type="button" onClick="{{ allow }}" style="${S.btnPrimary};${m ? '' : 'min-width:112px'}">Allow</button>
  </div>
</section>
</sc-if>

<sc-if value="{{ isApproved }}" hint-placeholder-val="{{ false }}">
<section role="status" aria-labelledby="ok-h" style="${card}">
  ${icon('circle-check', 32, 'color:var(--color-success)')}
  ${h1(m, 'CLI signed in', 'margin:0', 'ok-h')}
  <p style="margin:0;font:500 16px/24px var(--font-sans)">You can return to your terminal.</p>
  <p style="margin:0;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ approvedNote }}</p>
  <a href="${boardFile('MeCliSessions', m)}" style="${S.btn};align-self:flex-start">Manage CLI sessions</a>
</section>
</sc-if>

<sc-if value="{{ isDenied }}" hint-placeholder-val="{{ false }}">
<section role="status" aria-labelledby="no-h" style="${card}">
  ${icon('circle-x', 32, 'color:var(--color-text-muted)')}
  ${h1(m, 'Access denied', 'margin:0', 'no-h')}
  <p style="margin:0;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ deniedNote }}</p>
  <a href="Main.dc.html" style="${S.btn};align-self:flex-start">Back to the catalog</a>
</section>
</sc-if>

<sc-if value="{{ isExpired }}" hint-placeholder-val="{{ false }}">
<section role="alert" aria-labelledby="exp-h" style="${card}">
  ${icon('clock', 32, 'color:var(--color-warning)')}
  ${h1(m, 'Code expired', 'margin:0', 'exp-h')}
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
      preview: framePreview(m),
      body: activateBody(m),
      logic: activateLogic(),
    }),
  };
}
