// Shared building blocks for the .dc.html generator.
// Output is plain Design Component markup: inline styles, <sc-if>/<sc-for>, {{ holes }}.

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- Lucide icons (24x24, stroke 2) ----------
const ICONS = {
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  'file-text': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
  sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
  'circle-alert': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
  'external-link': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
  'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
  'git-commit': '<circle cx="12" cy="12" r="3"/><line x1="3" x2="9" y1="12" y2="12"/><line x1="15" x2="21" y1="12" y2="12"/>',
  'circle-x': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
  'clock': '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
};

export const icon = (name, size = 16, style = '', filled = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;${style}">${ICONS[name]}</svg>`;

// ---------- Style constants ----------
export const S = {
  btn: 'display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 16px;border-radius:var(--radius-md);border:1px solid var(--color-border-strong);background:var(--color-surface-raised);color:var(--color-text);font:500 14px/20px var(--font-sans);text-decoration:none;cursor:pointer;white-space:nowrap;',
  btnPrimary:
    'display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 16px;border-radius:var(--radius-md);border:1px solid var(--color-accent);background:var(--color-accent);color:var(--color-accent-contrast);font:500 14px/20px var(--font-sans);text-decoration:none;cursor:pointer;white-space:nowrap;',
  btnDanger:
    'display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 16px;border-radius:var(--radius-md);border:1px solid var(--color-danger);background:var(--color-danger-surface);color:var(--color-danger);font:500 14px/20px var(--font-sans);text-decoration:none;cursor:pointer;white-space:nowrap;',
  btnGhost:
    'display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 12px;border-radius:var(--radius-md);border:1px solid transparent;background:transparent;color:var(--color-text);font:500 14px/20px var(--font-sans);text-decoration:none;cursor:pointer;white-space:nowrap;',
  input:
    'height:40px;width:100%;padding:0 12px;border:1px solid var(--color-border-strong);border-radius:var(--radius-md);background:var(--color-bg);color:var(--color-text);font:400 14px/20px var(--font-sans);',
  chipOn:
    'display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border-radius:var(--radius-full);border:1px solid var(--color-text);background:var(--color-text);color:var(--color-bg);font:500 13px/16px var(--font-sans);white-space:nowrap;cursor:pointer;',
  chipOff:
    'display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border-radius:var(--radius-full);border:1px solid var(--color-border-strong);background:var(--color-bg);color:var(--color-text);font:500 13px/16px var(--font-sans);white-space:nowrap;cursor:pointer;',
  pill:
    'display:inline-flex;align-items:center;min-height:24px;padding:0 8px;border-radius:var(--radius-full);border:1px solid var(--color-border);background:var(--color-surface);color:var(--color-text-muted);font:500 12px/16px var(--font-sans);white-space:nowrap;',
  segOn:
    'flex:1;min-height:32px;padding:0 10px;border:1px solid var(--color-text);border-radius:var(--radius-sm);background:var(--color-text);color:var(--color-bg);font:500 13px/16px var(--font-sans);cursor:pointer;',
  segOff:
    'flex:1;min-height:32px;padding:0 10px;border:1px solid var(--color-border-strong);border-radius:var(--radius-sm);background:var(--color-bg);color:var(--color-text);font:500 13px/16px var(--font-sans);cursor:pointer;',
  card: 'border:1px solid var(--color-border);border-radius:var(--radius-lg);background:var(--color-surface-raised);',
  h1: 'margin:0;font:600 28px/36px var(--font-sans);letter-spacing:-0.01em;',
  h2: 'margin:0;font:600 20px/28px var(--font-sans);',
  h3: 'margin:0;font:600 16px/24px var(--font-sans);',
  muted: 'color:var(--color-text-muted);',
  mono: 'font-family:var(--font-mono);',
  label: 'display:block;margin:0 0 6px;font:500 14px/20px var(--font-sans);',
  hint: 'margin:6px 0 0;font:400 13px/18px var(--font-sans);color:var(--color-text-muted);',
  pillDanger:
    'display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:0 8px;border-radius:var(--radius-full);border:1px solid var(--color-danger);background:var(--color-danger-surface);color:var(--color-danger);font:500 12px/16px var(--font-sans);white-space:nowrap',
  pillWarn:
    'display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:0 8px;border-radius:var(--radius-full);border:1px solid var(--color-warning);background:var(--color-warning-surface);color:var(--color-warning);font:500 12px/16px var(--font-sans);white-space:nowrap',
};

// ---------- Boards and frames ----------
/** File name of one member of a board pair, e.g. boardFile('Skill', true) = 'Skill-Mobile.dc.html'. */
export const boardFile = (base, m) => `${base}-${m ? 'Mobile' : 'Desktop'}.dc.html`;
/** Top bar links on every board. */
export const LINKS = (m) => ({ home: 'Main.dc.html', publish: boardFile('Publish', m) });
/** Viewport height of a frame: overlays, dialogs and the root min-height use it. */
export const viewportH = (m) => (m ? 844 : 900);
/** Default $preview size. build.mjs replaces the height with the board's measured height. */
export const framePreview = (m) => ({ width: m ? 390 : 1440, height: viewportH(m) });

export const HELMET_CSS = `body{margin:0}
*,*::before,*::after{box-sizing:border-box}
a{color:inherit}
button,input,select,textarea{font:inherit;color:inherit}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--color-focus);outline-offset:2px}
button:hover:not(:disabled),a.hoverable:hover{filter:brightness(0.97)}
button:disabled{opacity:0.5;cursor:not-allowed}
.navlink:hover{background:var(--color-surface)}
.card:hover{border-color:var(--color-border-strong)}
.card-link{color:inherit;text-decoration:none}
.card-link::after{content:"";position:absolute;inset:0;border-radius:var(--radius-lg)}
.card-link:focus-visible{outline:none}
.card:focus-within{outline:2px solid var(--color-focus);outline-offset:2px}
.card .star{position:relative;z-index:1}
.tipwrap{position:relative;display:inline-flex}
.tip{display:none;position:absolute;left:0;top:calc(100% + 6px);z-index:30;width:280px;padding:10px 12px;border:1px solid var(--color-border-strong);border-radius:var(--radius-md);background:var(--color-surface-raised);color:var(--color-text);font:400 13px/18px var(--font-sans);white-space:normal}
.tipwrap:hover .tip,.tipwrap:focus-within .tip{display:block}
.mono-wrap{overflow-wrap:anywhere;word-break:break-all}
@media (prefers-reduced-motion:no-preference){@keyframes dcpulse{0%,100%{opacity:1}50%{opacity:0.5}}.skel{animation:dcpulse 1.6s ease-in-out infinite}}
.skel{background:var(--color-border);border-radius:var(--radius-sm)}
::placeholder{color:var(--color-text-muted);opacity:1}`;

/** Source badge (brief section 6): neutral pill, GitHub icon + owner/repo. repoExpr is a hole or text. */
export const sourceBadge = (repoExpr, extra = '') =>
  `<span style="${S.pill};gap:6px;color:var(--color-text);${extra}">${icon('github', 12)}<span style="font-family:var(--font-mono)">${repoExpr}</span></span>`;

/**
 * Publish source picker (decided 2026-12-03): "Your own skill" (/publish) or
 * "Public skill from GitHub" (/publish/github). Links styled as two option cards.
 * selected: 'own' | 'github'.
 */
export function sourceChoice(m, selected) {
  const opt = (key, href, ic, title, text) => {
    const on = key === selected;
    const style = `flex:1;min-width:0;display:flex;align-items:flex-start;gap:12px;padding:${m ? '14px 16px' : '16px 20px'};border-radius:var(--radius-lg);text-decoration:none;color:var(--color-text);${on ? 'border:2px solid var(--color-text);background:var(--color-surface);' : 'border:1px solid var(--color-border-strong);margin:1px;background:var(--color-bg);'}`;
    const dot = `<span aria-hidden="true" style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin-top:3px;border-radius:var(--radius-full);border:${on ? '5px solid var(--color-text)' : '1.5px solid var(--color-border-strong)'};background:var(--color-bg)"></span>`;
    return `<a href="${href}" class="hoverable"${on ? ' aria-current="page"' : ''} style="${style}">${dot}<span style="min-width:0"><span style="display:flex;align-items:center;gap:8px;font:600 15px/22px var(--font-sans)">${icon(ic, 16)}${title}</span><span style="display:block;margin-top:2px;font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">${text}</span></span></a>`;
  };
  return `
<nav aria-label="What are you publishing?" style="margin-top:20px">
  <div style="margin:0 0 8px;font:500 14px/20px var(--font-sans)">What are you publishing?</div>
  <div style="display:flex;${m ? 'flex-direction:column;' : ''}gap:12px">
    ${opt('own', boardFile('Publish', m), 'upload', 'Your own skill', 'Made at Infinum. Upload a folder or .zip, and you publish its new versions.')}
    ${opt('github', boardFile('AddFromGitHub', m), 'github', 'Public skill from GitHub', 'Made by someone else. It updates automatically when its authors change it.')}
  </div>
</nav>`;
}

// ---------- Artboard shell ----------
export function shell({ title, props, preview, body, logic }) {
  const dataProps = JSON.stringify({ ...props, $preview: preview })
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&#39;');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="./tokens.css">
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap">
<style>
${HELMET_CSS}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='${dataProps}'>
${logic}
</script>
</body>
</html>
`;
}

export const themeProp = {
  theme: { editor: 'enum', options: ['light', 'dark'], default: 'light', section: 'Appearance' },
};
export const roleProp = {
  role: { editor: 'enum', options: ['member', 'maintainer', 'owner', 'admin'], default: 'member', section: 'Viewer' },
};
export const stateProp = (options, def = 'success') => ({
  state: { editor: 'enum', options, default: def, section: 'State' },
});

// ---------- Shared markup ----------
export const avatar = (initialsExpr, size = 28) =>
  `<span aria-hidden="true" style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:var(--radius-full);border:1px solid var(--color-border-strong);background:var(--color-surface);color:var(--color-text);font:600 ${size <= 24 ? 10 : 12}px/1 var(--font-sans);letter-spacing:0.02em">${initialsExpr}</span>`;

const menuLinks = (m) => `
<a href="#me" class="navlink" style="display:flex;align-items:center;min-height:40px;padding:0 12px;border-radius:var(--radius-md);color:var(--color-text);text-decoration:none;font:500 14px/20px var(--font-sans)">Me</a>
${m ? `<a href="#guides" class="navlink" style="display:flex;align-items:center;min-height:40px;padding:0 12px;border-radius:var(--radius-md);color:var(--color-text);text-decoration:none;font:500 14px/20px var(--font-sans)">Guides</a>` : ''}
<sc-if value="{{ showAdmin }}" hint-placeholder-val="{{ false }}">
<a href="#admin" class="navlink" style="display:flex;align-items:center;min-height:40px;padding:0 12px;border-radius:var(--radius-md);color:var(--color-text);text-decoration:none;font:500 14px/20px var(--font-sans)">Admin</a>
</sc-if>
<div style="padding:8px 12px 4px">
  <div style="margin:0 0 8px;font:500 12px/16px var(--font-sans);color:var(--color-text-muted)" id="theme-label">Theme</div>
  <div role="group" aria-labelledby="theme-label" style="display:flex;gap:6px">
    <button type="button" aria-pressed="{{ themeSystem.pressed }}" onClick="{{ themeSystem.set }}" style="{{ themeSystem.style }}">System</button>
    <button type="button" aria-pressed="{{ themeLight.pressed }}" onClick="{{ themeLight.set }}" style="{{ themeLight.style }}">Light</button>
    <button type="button" aria-pressed="{{ themeDark.pressed }}" onClick="{{ themeDark.set }}" style="{{ themeDark.style }}">Dark</button>
  </div>
</div>
<div style="height:1px;margin:8px 0;background:var(--color-border)"></div>
<a href="#login" class="navlink" style="display:flex;align-items:center;min-height:40px;padding:0 12px;border-radius:var(--radius-md);color:var(--color-text);text-decoration:none;font:500 14px/20px var(--font-sans)">Sign out</a>`;

const userBlock = `
<div style="display:flex;align-items:center;gap:12px;padding:8px 12px 12px">
  ${avatar('AH', 36)}
  <div style="min-width:0">
    <div style="font:600 14px/20px var(--font-sans)">Ana Horvat</div>
    <div style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted);overflow-wrap:anywhere">ana.horvat@infinum.com</div>
  </div>
</div>`;

/** Top bar. m = mobile. Needs the holes produced by BASE_METHODS._top(). */
export function topBar(m, links) {
  const L = links;
  if (!m) {
    return `
<header style="position:relative;z-index:20;border-bottom:1px solid var(--color-border);background:var(--color-bg)">
  <div style="position:relative;max-width:1280px;margin:0 auto;padding:0 24px;height:64px;display:flex;align-items:center;gap:24px">
    <a href="${L.home}" style="color:var(--color-text);text-decoration:none;font:600 18px/24px var(--font-sans);letter-spacing:-0.01em">Infinum Skills</a>
    <nav aria-label="Main" style="margin-left:auto;display:flex;align-items:center;gap:8px">
      <a href="#guides" class="navlink" style="display:inline-flex;align-items:center;min-height:40px;padding:0 12px;border-radius:var(--radius-md);color:var(--color-text);text-decoration:none;font:500 14px/20px var(--font-sans)">Guides</a>
      <a href="${L.publish}" style="${S.btnPrimary}">${icon('plus', 16)}Publish</a>
      <button type="button" aria-label="Account menu" aria-haspopup="true" aria-expanded="{{ menuOpen }}" onClick="{{ toggleMenu }}" style="display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 8px 0 4px;border-radius:var(--radius-full);border:1px solid var(--color-border);background:var(--color-bg);cursor:pointer">
        ${avatar('AH', 28)}${icon('chevron-down', 16, 'color:var(--color-text-muted)')}
      </button>
    </nav>
    <sc-if value="{{ menuOpen }}" hint-placeholder-val="{{ false }}">
    <div role="menu" aria-label="Account" style="position:absolute;right:24px;top:60px;width:288px;padding:8px;border:1px solid var(--color-border-strong);border-radius:var(--radius-lg);background:var(--color-surface-raised);z-index:30">
      ${userBlock}
      <div style="height:1px;margin:0 0 8px;background:var(--color-border)"></div>
      ${menuLinks(false)}
    </div>
    </sc-if>
  </div>
</header>`;
  }
  return `
<header style="position:relative;z-index:20;border-bottom:1px solid var(--color-border);background:var(--color-bg)">
  <div style="height:56px;padding:0 16px;display:flex;align-items:center;gap:12px">
    <a href="${L.home}" style="color:var(--color-text);text-decoration:none;font:600 17px/24px var(--font-sans);letter-spacing:-0.01em">Infinum Skills</a>
    <div style="margin-left:auto;display:flex;align-items:center;gap:8px">
      <a href="${L.publish}" aria-label="Publish a skill" style="${S.btnPrimary};padding:0;width:40px">${icon('plus', 18)}</a>
      <button type="button" aria-label="Open menu" aria-haspopup="dialog" aria-expanded="{{ menuOpen }}" onClick="{{ toggleMenu }}" style="display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;padding:0;border-radius:var(--radius-full);border:1px solid var(--color-border);background:var(--color-bg);cursor:pointer">
        ${avatar('AH', 28)}
      </button>
    </div>
  </div>
</header>`;
}

/** Page heading. id is optional, for aria-labelledby. */
export const h1 = (m, text, extra = '', id = '') =>
  `<h1${id ? ` id="${id}"` : ''} style="${S.h1};${m ? 'font-size:24px;line-height:32px;' : ''}${extra}">${text}</h1>`;

/** Breadcrumb. items: [label, href?, mono?]; the item without href is the current page. */
export const crumbs = (items) => `
<nav aria-label="Breadcrumb" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">
  ${items
    .map(([label, href, mono]) =>
      href
        ? `<a href="${href}" style="color:var(--color-text-muted)${mono ? ';font-family:var(--font-mono)' : ''}">${label}</a>`
        : `<span aria-current="page" style="color:var(--color-text)${mono ? ';font-family:var(--font-mono)' : ''}">${label}</span>`)
    .join(icon('chevron-right', 14))}
</nav>`;

/** Command in a code box with a copy button. Arguments are hole names. */
export const copyCommand = (textHole, copyHole, labelHole) => `
<div style="display:flex;align-items:stretch;gap:8px;flex-wrap:wrap">
  <code class="mono-wrap" style="flex:1;min-width:0;padding:10px 12px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-surface);font:400 13px/20px var(--font-mono)">{{ ${textHole} }}</code>
  <button type="button" onClick="{{ ${copyHole} }}" style="${S.btn};min-width:96px">${icon('copy', 16)}{{ ${labelHole} }}</button>
</div>`;

/** Modal dialog over a scrim: centered on desktop, bottom sheet on mobile. cond = hole name. */
export const dialog = (m, cond, labelId, inner) => `
<sc-if value="{{ ${cond} }}" hint-placeholder-val="{{ false }}">
<div style="position:absolute;left:0;right:0;top:0;height:${viewportH(m)}px;z-index:50;display:flex;align-items:${m ? 'flex-end' : 'center'};justify-content:center;background:var(--color-scrim)">
  <div role="dialog" aria-modal="true" aria-labelledby="${labelId}" style="width:${m ? '100%' : '480px'};padding:24px;border:1px solid var(--color-border-strong);border-radius:${m ? '16px 16px 0 0' : 'var(--radius-lg)'};background:var(--color-surface-raised)">
    ${inner}
  </div>
</div>
</sc-if>`;

/** Mobile menu sheet (overlay inside the 844px viewport). */
export const mobileMenuSheet = () => `
<sc-if value="{{ menuOpen }}" hint-placeholder-val="{{ false }}">
<div style="position:absolute;left:0;right:0;top:0;height:844px;z-index:50;display:flex;flex-direction:column;justify-content:flex-end;background:var(--color-scrim)">
  <div role="dialog" aria-modal="true" aria-label="Menu" style="padding:12px 12px 24px;border-radius:16px 16px 0 0;border:1px solid var(--color-border-strong);border-bottom:0;background:var(--color-surface-raised)">
    <div style="display:flex;align-items:center;justify-content:flex-end;padding:0 4px 4px">
      <button type="button" aria-label="Close menu" onClick="{{ toggleMenu }}" style="${S.btnGhost};padding:0;width:40px">${icon('x', 18)}</button>
    </div>
    ${userBlock}
    <div style="height:1px;margin:0 0 8px;background:var(--color-border)"></div>
    ${menuLinks(true)}
  </div>
</div>
</sc-if>`;

/** Toast. m = mobile. variant: success | error | info. cond = hole name. */
export function toast(m, cond, variant, textHole, action = '') {
  const color = variant === 'error' ? 'var(--color-danger)' : variant === 'info' ? 'var(--color-text-muted)' : 'var(--color-success)';
  const ic = variant === 'error' ? 'circle-alert' : variant === 'info' ? 'info' : 'circle-check';
  const pos = m ? 'left:16px;right:16px;top:764px' : 'right:24px;top:812px;width:380px';
  return `
<sc-if value="{{ ${cond} }}" hint-placeholder-val="{{ false }}">
<div role="${variant === 'error' ? 'alert' : 'status'}" aria-live="${variant === 'error' ? 'assertive' : 'polite'}" style="position:absolute;${pos};z-index:60;display:flex;align-items:center;gap:12px;padding:12px 16px;border:1px solid var(--color-border-strong);border-radius:var(--radius-md);background:var(--color-surface-raised);color:var(--color-text);font:500 14px/20px var(--font-sans)">
  ${icon(ic, 20, `color:${color}`)}
  <span style="flex:1;min-width:0">${textHole}</span>
  ${action}
</div>
</sc-if>`;
}

// ---------- Logic: methods shared by every artboard ----------
export const BASE_METHODS = `
  _live(key) { const s = this.state || {}; return s._for === key ? s : {}; }
  _upd(key, o) {
    const clear = {};
    KEYS.forEach((k) => { clear[k] = undefined; });
    this.setState(Object.assign(clear, this._live(key), o, { _for: key }));
  }
  _top(p, key, live, menuKeys) {
    const role = p.role || 'member';
    const menuOpen = live.menu !== undefined ? live.menu : menuKeys.indexOf(key) >= 0;
    const choice = live.themeChoice || 'system';
    const theme = choice === 'system' ? (p.theme || 'light') : choice;
    const seg = (v) => ({
      pressed: choice === v,
      style: choice === v ? SEG_ON : SEG_OFF,
      set: () => this._upd(key, { themeChoice: v }),
    });
    return {
      theme: theme,
      menuOpen: menuOpen,
      toggleMenu: () => this._upd(key, { menu: !menuOpen }),
      showAdmin: role === 'admin',
      themeSystem: seg('system'),
      themeLight: seg('light'),
      themeDark: seg('dark'),
    };
  }
`;

// Logic: copy-to-clipboard handler with a 2 s "Copied" state. Needs copied/failed in KEYS.
export const COPY_METHOD = `
  _copy(key, text) {
    return () => {
      try { if (typeof navigator !== 'undefined' && navigator.clipboard) Promise.resolve(navigator.clipboard.writeText(text)).catch(function () {}); } catch (e) { /* mock */ }
      this._upd(key, { copied: true, failed: false });
      clearTimeout(this._t);
      this._t = setTimeout(() => this._upd(key, { copied: false }), 2000);
    };
  }`;

export const BASE_CONSTS = `const SEG_ON = ${JSON.stringify(S.segOn)};
const SEG_OFF = ${JSON.stringify(S.segOff)};
const CHIP_ON = ${JSON.stringify(S.chipOn)};
const CHIP_OFF = ${JSON.stringify(S.chipOff)};`;

// Root element every artboard uses. Extra style is appended (e.g. min-height).
export const rootOpen = (extra = '') =>
  `<div data-theme="{{ theme }}" style="position:relative;width:100%;background:var(--color-bg);color:var(--color-text);font:400 16px/24px var(--font-sans);${extra}">`;
