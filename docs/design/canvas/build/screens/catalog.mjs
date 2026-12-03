import { SKILLS, DEFAULT_STARRED, TEAM_TAGS } from '../data.mjs';
import {
  S, icon, avatar, sourceBadge, topBar, mobileMenuSheet, shell, rootOpen,
  themeProp, roleProp, stateProp, BASE_METHODS, BASE_CONSTS,
} from '../lib.mjs';

const LINKS = (m) => ({
  home: 'Main.dc.html',
  publish: m ? 'Publish-Mobile.dc.html' : 'Publish-Desktop.dc.html',
});

const LOGIC = () => `${BASE_CONSTS}
const SKILLS = ${JSON.stringify(SKILLS.map(({ name, desc, tags, stars, downloads, version, age, created, rel, abs, ownerName, ownerInitials, email, source }) => ({ name, desc, tags, stars, downloads, version, age, created, rel, abs, ownerName, ownerInitials, email, source })))};
const DEFAULT_STARRED = ${JSON.stringify(DEFAULT_STARRED)};
const TEAM = ${JSON.stringify(TEAM_TAGS)};
const EXTRA = (function () {
  const seen = [];
  SKILLS.forEach((s) => s.tags.forEach((t) => { if (TEAM.indexOf(t) < 0 && seen.indexOf(t) < 0) seen.push(t); }));
  return seen.sort();
})();
const KEYS = ['menu', 'themeChoice', 'tags', 'query', 'starredOnly', 'starred', 'sort', 'popover', 'sheet', 'showMore', 'tagQuery', 'retried'];
const PAGE = 12;
const PRESET = {
  'no-results': { query: 'kubernetes', tags: ['ios'] },
  'end-of-list': { tags: ['design'] },
  'tag-popover': { tags: ['design', 'figma'], popover: true },
  'filters-sheet': { tags: ['frontend'], sheet: true },
  'starred-empty': { starredOnly: true, starred: [] },
};
const SORTERS = {
  updated: (a, b) => a.age - b.age,
  newest: (a, b) => a.created - b.created,
  stars: (a, b) => (b.stars - a.stars) || (a.age - b.age),
  downloads: (a, b) => (b.downloads - a.downloads) || (a.age - b.age),
};

class Component extends DCLogic {
${BASE_METHODS}
  renderVals() {
    const p = this.props;
    const key0 = p.state || 'success';
    const live = this._live(key0);
    const eff = live.retried ? 'success' : key0;
    const pre = PRESET[key0] || {};
    const pick = (k, d) => (live[k] !== undefined ? live[k] : (pre[k] !== undefined ? pre[k] : d));
    const top = this._top(p, key0, live, ['avatar-menu', 'menu-sheet']);

    const tags = pick('tags', []);
    const query = pick('query', '');
    const starredOnly = pick('starredOnly', false);
    const starred = pick('starred', DEFAULT_STARRED);
    const sort = pick('sort', 'updated');
    const popover = pick('popover', false);
    const sheet = pick('sheet', false);
    const showMore = pick('showMore', false);
    const tagQuery = pick('tagQuery', '').toLowerCase();

    const toggleTag = (t) => () => {
      const next = tags.indexOf(t) >= 0 ? tags.filter((x) => x !== t) : tags.concat([t]);
      this._upd(key0, { tags: next });
    };
    const toggleStar = (name) => () => {
      const next = starred.indexOf(name) >= 0 ? starred.filter((x) => x !== name) : starred.concat([name]);
      this._upd(key0, { starred: next });
    };

    const q = query.trim().toLowerCase();
    let list = SKILLS.filter((s) => {
      if (tags.length && !s.tags.some((t) => tags.indexOf(t) >= 0)) return false;
      if (starredOnly && starred.indexOf(s.name) < 0) return false;
      if (q) {
        const hay = (s.name + ' ' + s.desc + ' ' + s.ownerName + ' ' + s.email + ' ' + s.tags.join(' ') + ' ' + s.source).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    list = list.slice().sort(SORTERS[sort] || SORTERS.updated);

    const cards = list.slice(0, PAGE).map((s) => {
      const on = starred.indexOf(s.name) >= 0;
      const was = DEFAULT_STARRED.indexOf(s.name) >= 0;
      return {
        name: s.name,
        desc: s.desc,
        version: 'v' + s.version,
        rel: s.rel,
        abs: s.abs,
        ownerName: s.ownerName,
        ownerInitials: s.ownerInitials,
        downloads: s.downloads,
        stars: s.stars + (on ? 1 : 0) - (was ? 1 : 0),
        starred: on,
        notStarred: !on,
        pressed: on,
        starLabel: (on ? 'Unstar ' : 'Star ') + s.name,
        toggle: toggleStar(s.name),
        tagList: s.tags.map((t) => ({ t: t })),
        hasSource: !!s.source,
        source: s.source,
        sourceLabel: 'Synced from GitHub: ' + s.source,
      };
    });

    const isLoading = eff === 'loading';
    const isError = eff === 'error';
    const isEmpty = eff === 'empty';
    const ready = !isLoading && !isError && !isEmpty;
    const starredEmpty = ready && list.length === 0 && starredOnly && starred.length === 0;
    const noResults = ready && list.length === 0 && !starredEmpty;
    const hasCards = ready && list.length > 0;
    const parts = [];
    if (query.trim()) parts.push('\\u201c' + query.trim() + '\\u201d');
    if (tags.length) parts.push((tags.length > 1 ? 'tags ' : 'tag ') + tags.join(', '));
    if (starredOnly) parts.push('Starred only');
    const filterCount = tags.length + (query.trim() ? 1 : 0) + (starredOnly ? 1 : 0);

    return Object.assign({}, top, {
      isEmpty: isEmpty,
      notEmpty: !isEmpty,
      isLoading: isLoading,
      isError: isError,
      hasCards: hasCards,
      noResults: noResults,
      starredEmpty: starredEmpty,
      cards: cards,
      footerLoading: hasCards && list.length > PAGE,
      footerEnd: hasCards && list.length <= PAGE,
      resultLabel: list.length + (list.length === 1 ? ' skill' : ' skills'),
      totalLabel: SKILLS.length + ' live skills',
      noResultsText: parts.length ? 'Nothing matches ' + parts.join(' with ') + '.' : 'Nothing matches.',
      query: query,
      hasQuery: !!query.trim(),
      removeQuery: () => this._upd(key0, { query: '' }),
      setQuery: (e) => this._upd(key0, { query: e.target.value }),
      sort: sort,
      setSort: (e) => this._upd(key0, { sort: e.target.value }),
      starredOnly: starredOnly,
      starredLabel: starredOnly ? 'On' : 'Off',
      starredStyle: starredOnly ? CHIP_ON : CHIP_OFF,
      toggleStarredOnly: () => this._upd(key0, { starredOnly: !starredOnly }),
      tagChips: TEAM.map((t) => ({ label: t, pressed: tags.indexOf(t) >= 0, style: tags.indexOf(t) >= 0 ? CHIP_ON : CHIP_OFF, toggle: toggleTag(t) })),
      extraChips: EXTRA.map((t) => ({ label: t, pressed: tags.indexOf(t) >= 0, style: tags.indexOf(t) >= 0 ? CHIP_ON : CHIP_OFF, toggle: toggleTag(t) })),
      extraRows: EXTRA.filter((t) => t.indexOf(tagQuery) >= 0).map((t) => ({ label: t, checked: tags.indexOf(t) >= 0, toggle: toggleTag(t) })),
      extraNone: EXTRA.filter((t) => t.indexOf(tagQuery) >= 0).length === 0,
      tagQuery: pick('tagQuery', ''),
      setTagQuery: (e) => this._upd(key0, { tagQuery: e.target.value }),
      moreLabel: tags.filter((t) => TEAM.indexOf(t) < 0).length ? 'More tags (' + tags.filter((t) => TEAM.indexOf(t) < 0).length + ')' : 'More tags',
      popover: popover,
      togglePopover: () => this._upd(key0, { popover: !popover }),
      activeChips: tags.map((t) => ({ label: t, aria: 'Remove tag ' + t, remove: toggleTag(t) })),
      hasActive: tags.length > 0 || !!query.trim(),
      clearAll: () => this._upd(key0, { tags: [], query: '', starredOnly: false }),
      sheet: sheet,
      toggleSheet: () => this._upd(key0, { sheet: !sheet }),
      showMore: showMore,
      toggleMore: () => this._upd(key0, { showMore: !showMore }),
      filterCount: filterCount,
      hasFilterCount: filterCount > 0,
      showResultsLabel: 'Show ' + list.length + (list.length === 1 ? ' skill' : ' skills'),
      sortLabel: ({ updated: 'Recently updated', newest: 'Newest', stars: 'Most stars', downloads: 'Most downloads' })[sort],
      retry: () => this._upd(key0, { retried: true }),
    });
  }
}`;

// ---------- markup pieces ----------
const skeletonCard = `
<div style="${S.card}padding:20px;display:flex;flex-direction:column;gap:12px;background:var(--color-surface-raised)" aria-hidden="true">
  <div class="skel" style="height:20px;width:55%"></div>
  <div class="skel" style="height:14px;width:100%"></div>
  <div class="skel" style="height:14px;width:80%"></div>
  <div style="display:flex;gap:8px"><div class="skel" style="height:24px;width:56px"></div><div class="skel" style="height:24px;width:72px"></div></div>
  <div class="skel" style="height:24px;width:40%;margin-top:4px"></div>
</div>`;

const skillCard = (m) => `
<sc-for list="{{ cards }}" as="c" hint-placeholder-count="${m ? 4 : 12}">
<article class="card" style="${S.card}position:relative;display:flex;flex-direction:column;gap:12px;padding:20px;min-width:0">
  <div style="display:flex;align-items:flex-start;gap:12px">
    <div style="flex:1;min-width:0">
      <h3 style="margin:0;font:500 15px/22px var(--font-mono);overflow-wrap:anywhere"><a class="card-link" href="${m ? 'Skill-Mobile.dc.html' : 'Skill-Desktop.dc.html'}">{{ c.name }}</a></h3>
      <div style="margin-top:2px;font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ c.version }} &middot; updated <time title="{{ c.abs }}">{{ c.rel }}</time></div>
    </div>
    <button type="button" class="star" aria-pressed="{{ c.pressed }}" aria-label="{{ c.starLabel }}" onClick="{{ c.toggle }}" style="display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 10px;border-radius:var(--radius-full);border:1px solid var(--color-border-strong);background:var(--color-bg);color:var(--color-text);font:500 13px/16px var(--font-sans);cursor:pointer">
      <sc-if value="{{ c.starred }}" hint-placeholder-val="{{ false }}">${icon('star', 14, '', true)}</sc-if>
      <sc-if value="{{ c.notStarred }}" hint-placeholder-val="{{ true }}">${icon('star', 14)}</sc-if>
      {{ c.stars }}
    </button>
  </div>
  <sc-if value="{{ c.hasSource }}" hint-placeholder-val="{{ false }}"><div title="{{ c.sourceLabel }}" style="display:flex;margin-top:-4px">${sourceBadge('{{ c.source }}')}</div></sc-if>
  <p style="margin:0;min-height:40px;font:400 14px/20px var(--font-sans);color:var(--color-text-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">{{ c.desc }}</p>
  <div style="display:flex;flex-wrap:wrap;gap:6px">
    <sc-for list="{{ c.tagList }}" as="t" hint-placeholder-count="2"><span style="${S.pill}">{{ t.t }}</span></sc-for>
  </div>
  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding-top:12px;border-top:1px solid var(--color-border)">
    <div style="display:flex;align-items:center;gap:8px;min-width:0">
      ${avatar('{{ c.ownerInitials }}', 24)}
      <span style="font:500 13px/18px var(--font-sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ c.ownerName }}</span>
    </div>
    <span style="display:inline-flex;align-items:center;gap:6px;font:400 13px/18px var(--font-sans);color:var(--color-text-muted);white-space:nowrap" title="Downloads">${icon('download', 14)}{{ c.downloads }}</span>
  </div>
</article>
</sc-for>`;

const statePanels = (m) => `
<sc-if value="{{ isError }}" hint-placeholder-val="{{ false }}">
<div role="alert" style="margin-top:32px;display:flex;flex-direction:column;align-items:flex-start;gap:12px;padding:24px;border:1px solid var(--color-danger);border-radius:var(--radius-lg);background:var(--color-danger-surface)">
  <div style="display:flex;align-items:center;gap:8px;color:var(--color-danger)">${icon('circle-alert', 20)}<h2 style="${S.h3}">Couldn&rsquo;t load skills</h2></div>
  <p style="margin:0;color:var(--color-text)">Something went wrong while loading the catalog. Your filters are unchanged.</p>
  <button type="button" onClick="{{ retry }}" style="${S.btn}">Retry</button>
</div>
</sc-if>

<sc-if value="{{ isLoading }}" hint-placeholder-val="{{ false }}">
<div aria-busy="true" aria-label="Loading skills" style="margin-top:24px;display:grid;grid-template-columns:repeat(${m ? 1 : 3},minmax(0,1fr));gap:20px">
  ${skeletonCard}${skeletonCard}${skeletonCard}${m ? '' : skeletonCard + skeletonCard + skeletonCard + skeletonCard + skeletonCard + skeletonCard}
</div>
</sc-if>

<sc-if value="{{ noResults }}" hint-placeholder-val="{{ false }}">
<div style="margin-top:32px;display:flex;flex-direction:column;align-items:flex-start;gap:12px;padding:32px;border:1px dashed var(--color-border-strong);border-radius:var(--radius-lg)">
  <h2 style="${S.h2}">No skills found</h2>
  <p style="margin:0;color:var(--color-text-muted);overflow-wrap:anywhere">{{ noResultsText }}</p>
  <button type="button" onClick="{{ clearAll }}" style="${S.btn}">Clear filters</button>
</div>
</sc-if>

<sc-if value="{{ starredEmpty }}" hint-placeholder-val="{{ false }}">
<div style="margin-top:32px;display:flex;flex-direction:column;align-items:flex-start;gap:12px;padding:32px;border:1px dashed var(--color-border-strong);border-radius:var(--radius-lg)">
  <h2 style="${S.h2}">You haven&rsquo;t starred any skills yet</h2>
  <p style="margin:0;color:var(--color-text-muted)">Star a skill to find it here later. Starring also tells colleagues it is worth a look.</p>
  <button type="button" onClick="{{ toggleStarredOnly }}" style="${S.btn}">Browse all skills</button>
</div>
</sc-if>

<sc-if value="{{ hasCards }}" hint-placeholder-val="{{ true }}">
<div style="margin-top:16px;display:grid;grid-template-columns:repeat(${m ? 1 : 3},minmax(0,1fr));gap:${m ? 16 : 20}px">
${skillCard(m)}
</div>
<sc-if value="{{ footerLoading }}" hint-placeholder-val="{{ true }}">
<div aria-live="polite" style="margin-top:24px;display:flex;align-items:center;justify-content:center;gap:12px;min-height:56px;color:var(--color-text-muted);font:500 14px/20px var(--font-sans)">
  <span class="skel" style="display:inline-block;width:20px;height:20px;border-radius:var(--radius-full)"></span>Loading more skills&hellip;
</div>
</sc-if>
<sc-if value="{{ footerEnd }}" hint-placeholder-val="{{ false }}">
<div style="margin-top:24px;display:flex;align-items:center;justify-content:center;min-height:56px;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">You&rsquo;ve reached the end &middot; {{ resultLabel }}</div>
</sc-if>
</sc-if>`;

const emptyCatalog = `
<div style="display:flex;flex-direction:column;align-items:flex-start;gap:16px;max-width:560px;margin:${'48px'} 0">
  <h1 style="${S.h1}">No skills yet</h1>
  <p style="margin:0;color:var(--color-text-muted)">A skill is a folder with a <code style="font:400 14px/20px var(--font-mono);padding:1px 6px;border-radius:var(--radius-sm);background:var(--color-surface);border:1px solid var(--color-border)">SKILL.md</code> file that teaches your AI agent how to do one job well. Published skills show up here for everyone at Infinum.</p>
  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px">
    <a href="__PUBLISH__" style="${S.btnPrimary}">Publish the first skill</a>
    <a href="https://github.com/anthropics/skills/tree/main/skills/skill-creator" style="display:inline-flex;align-items:center;gap:6px;min-height:40px;color:var(--color-text);font:500 14px/20px var(--font-sans)">See Anthropic&rsquo;s skill-creator example${icon('external-link', 14)}</a>
  </div>
</div>`;

const searchBox = `
<div style="position:relative;flex:1;min-width:0">
  <span style="position:absolute;left:12px;top:0;bottom:0;display:flex;align-items:center;color:var(--color-text-muted);pointer-events:none">${icon('search', 18)}</span>
  <input type="text" aria-label="Search skills" placeholder="Search by name, description or author" value="{{ query }}" onChange="{{ setQuery }}" style="${S.input}padding-left:40px">
</div>`;

const sortSelect = (w) => `
<select aria-label="Sort by" value="{{ sort }}" onChange="{{ setSort }}" style="${S.input}${w}cursor:pointer">
  <option value="updated">Recently updated</option>
  <option value="newest">Newest</option>
  <option value="stars">Most stars</option>
  <option value="downloads">Most downloads</option>
</select>`;

const activeRow = `
<sc-if value="{{ hasActive }}" hint-placeholder-val="{{ false }}">
<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px">
  <span style="font:500 13px/18px var(--font-sans);color:var(--color-text-muted)">Active filters</span>
  <sc-if value="{{ hasQuery }}" hint-placeholder-val="{{ false }}">
    <span style="${S.pill};min-height:32px;padding:0 4px 0 12px;gap:4px;color:var(--color-text)">Search: &ldquo;{{ query }}&rdquo;<button type="button" aria-label="Remove search" onClick="{{ removeQuery }}" style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;background:transparent;cursor:pointer">${icon('x', 14)}</button></span>
  </sc-if>
  <sc-for list="{{ activeChips }}" as="a" hint-placeholder-count="2">
    <span style="${S.pill};min-height:32px;padding:0 4px 0 12px;gap:4px;color:var(--color-text)">{{ a.label }}<button type="button" aria-label="{{ a.aria }}" onClick="{{ a.remove }}" style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;background:transparent;cursor:pointer">${icon('x', 14)}</button></span>
  </sc-for>
  <button type="button" onClick="{{ clearAll }}" style="${S.btnGhost};min-height:32px;padding:0 8px;color:var(--color-accent)">Clear all</button>
</div>
</sc-if>`;

const desktopBody = () => `
${rootOpen('min-height:900px')}
${topBar(false, LINKS(false))}
<main style="max-width:1280px;margin:0 auto;padding:32px 24px 64px">
  <sc-if value="{{ isEmpty }}" hint-placeholder-val="{{ false }}">${emptyCatalog.replace('__PUBLISH__', LINKS(false).publish)}</sc-if>
  <sc-if value="{{ notEmpty }}" hint-placeholder-val="{{ true }}">
  <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:24px">
    <div>
      <h1 style="${S.h1}">Skills</h1>
      <p style="margin:4px 0 0;color:var(--color-text-muted)">Find a skill, see who owns it, and install it in one visit.</p>
    </div>
    <div style="font:400 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ totalLabel }}</div>
  </div>
  <div style="display:flex;align-items:center;gap:12px">
    ${searchBox}
    <button type="button" aria-pressed="{{ starredOnly }}" onClick="{{ toggleStarredOnly }}" style="{{ starredStyle }};min-height:40px;padding:0 16px">${icon('star', 16)}Starred</button>
    ${sortSelect('width:220px;flex:none;')}
  </div>
  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:16px">
    <sc-for list="{{ tagChips }}" as="c" hint-placeholder-count="9">
      <button type="button" aria-pressed="{{ c.pressed }}" onClick="{{ c.toggle }}" style="{{ c.style }}">{{ c.label }}</button>
    </sc-for>
    <div style="position:relative">
      <button type="button" aria-haspopup="dialog" aria-expanded="{{ popover }}" onClick="{{ togglePopover }}" style="${S.chipOff};border-style:dashed">{{ moreLabel }}${icon('chevron-down', 14)}</button>
      <sc-if value="{{ popover }}" hint-placeholder-val="{{ false }}">
      <div role="dialog" aria-label="More tags" style="position:absolute;left:0;top:calc(100% + 8px);z-index:25;width:320px;padding:12px;border:1px solid var(--color-border-strong);border-radius:var(--radius-lg);background:var(--color-surface-raised)">
        <div style="font:600 14px/20px var(--font-sans);margin-bottom:8px">More tags</div>
        <input type="text" aria-label="Search tags" placeholder="Search tags" value="{{ tagQuery }}" onChange="{{ setTagQuery }}" style="${S.input}">
        <div style="margin-top:8px;max-height:220px;overflow:auto">
          <sc-for list="{{ extraRows }}" as="r" hint-placeholder-count="6">
            <label style="display:flex;align-items:center;gap:10px;min-height:36px;padding:0 8px;border-radius:var(--radius-sm);cursor:pointer;font:400 14px/20px var(--font-sans)"><input type="checkbox" checked="{{ r.checked }}" onChange="{{ r.toggle }}" style="width:16px;height:16px;margin:0;accent-color:var(--color-accent)">{{ r.label }}</label>
          </sc-for>
          <sc-if value="{{ extraNone }}" hint-placeholder-val="{{ false }}"><div style="padding:8px;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">No tags match.</div></sc-if>
        </div>
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--color-border);font:400 12px/16px var(--font-sans);color:var(--color-text-muted)">Skills with any selected tag are shown.</div>
      </div>
      </sc-if>
    </div>
  </div>
  ${activeRow}
  <sc-if value="{{ hasCards }}" hint-placeholder-val="{{ true }}"><div style="margin-top:20px;font:500 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ resultLabel }}</div></sc-if>
  ${statePanels(false)}
  </sc-if>
</main>
</div>`;

const mobileBody = () => `
${rootOpen('min-height:844px')}
${topBar(true, LINKS(true))}
<main style="padding:20px 16px 48px">
  <sc-if value="{{ isEmpty }}" hint-placeholder-val="{{ false }}">${emptyCatalog.replace('__PUBLISH__', LINKS(true).publish).replace('margin:48px 0', 'margin:24px 0')}</sc-if>
  <sc-if value="{{ notEmpty }}" hint-placeholder-val="{{ true }}">
  <h1 style="margin:0;font:600 24px/32px var(--font-sans);letter-spacing:-0.01em">Skills</h1>
  <p style="margin:4px 0 16px;color:var(--color-text-muted);font:400 14px/20px var(--font-sans)">Find a skill, see who owns it, and install it in one visit.</p>
  <button type="button" aria-haspopup="dialog" onClick="{{ toggleSheet }}" style="${S.btn};width:100%;justify-content:space-between;padding:0 16px">
    <span style="display:inline-flex;align-items:center;gap:10px">${icon('sliders', 18)}Filters
      <sc-if value="{{ hasFilterCount }}" hint-placeholder-val="{{ false }}"><span style="display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 6px;border-radius:var(--radius-full);background:var(--color-text);color:var(--color-bg);font:600 12px/1 var(--font-sans)">{{ filterCount }}</span></sc-if>
    </span>
    <span style="font:400 13px/18px var(--font-sans);color:var(--color-text-muted)">{{ sortLabel }}</span>
  </button>
  ${activeRow}
  <sc-if value="{{ hasCards }}" hint-placeholder-val="{{ true }}"><div style="margin-top:16px;font:500 14px/20px var(--font-sans);color:var(--color-text-muted)">{{ resultLabel }}</div></sc-if>
  ${statePanels(true)}
  </sc-if>
</main>

<sc-if value="{{ sheet }}" hint-placeholder-val="{{ false }}">
<div style="position:absolute;left:0;right:0;top:0;height:844px;z-index:50;display:flex;flex-direction:column;justify-content:flex-end;background:var(--color-scrim)">
  <div role="dialog" aria-modal="true" aria-label="Filters" style="display:flex;flex-direction:column;max-height:780px;border-radius:16px 16px 0 0;border:1px solid var(--color-border-strong);border-bottom:0;background:var(--color-surface-raised)">
    <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 16px 8px">
      <h2 style="${S.h2}">Filters</h2>
      <button type="button" aria-label="Close filters" onClick="{{ toggleSheet }}" style="${S.btnGhost};padding:0;width:40px">${icon('x', 18)}</button>
    </div>
    <div style="overflow:auto;padding:8px 16px 16px;display:flex;flex-direction:column;gap:20px">
      <div>
        <label style="${S.label}" for="m-search">Search</label>
        <div style="position:relative">
          <span style="position:absolute;left:12px;top:0;bottom:0;display:flex;align-items:center;color:var(--color-text-muted);pointer-events:none">${icon('search', 18)}</span>
          <input id="m-search" type="text" placeholder="Search by name, description or author" value="{{ query }}" onChange="{{ setQuery }}" style="${S.input}padding-left:40px">
        </div>
      </div>
      <div>
        <div style="${S.label}">Tags</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <sc-for list="{{ tagChips }}" as="c" hint-placeholder-count="9">
            <button type="button" aria-pressed="{{ c.pressed }}" onClick="{{ c.toggle }}" style="{{ c.style }}">{{ c.label }}</button>
          </sc-for>
          <button type="button" aria-expanded="{{ showMore }}" onClick="{{ toggleMore }}" style="${S.chipOff};border-style:dashed">{{ moreLabel }}${icon('chevron-down', 14)}</button>
        </div>
        <sc-if value="{{ showMore }}" hint-placeholder-val="{{ false }}">
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid var(--color-border)">
          <sc-for list="{{ extraChips }}" as="c" hint-placeholder-count="6">
            <button type="button" aria-pressed="{{ c.pressed }}" onClick="{{ c.toggle }}" style="{{ c.style }}">{{ c.label }}</button>
          </sc-for>
        </div>
        <div style="${S.hint}">Skills with any selected tag are shown.</div>
        </sc-if>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
        <span style="font:500 14px/20px var(--font-sans)">Starred only</span>
        <button type="button" role="switch" aria-checked="{{ starredOnly }}" aria-label="Starred only" onClick="{{ toggleStarredOnly }}" style="{{ starredStyle }};min-height:32px;padding:0 14px">${icon('star', 14)}{{ starredLabel }}</button>
      </div>
      <div>
        <label style="${S.label}" for="m-sort">Sort by</label>
        <select id="m-sort" value="{{ sort }}" onChange="{{ setSort }}" style="${S.input}cursor:pointer">
          <option value="updated">Recently updated</option>
          <option value="newest">Newest</option>
          <option value="stars">Most stars</option>
          <option value="downloads">Most downloads</option>
        </select>
      </div>
    </div>
    <div style="display:flex;gap:12px;padding:12px 16px 24px;border-top:1px solid var(--color-border)">
      <button type="button" onClick="{{ clearAll }}" style="${S.btn};flex:1">Clear all</button>
      <button type="button" onClick="{{ toggleSheet }}" style="${S.btnPrimary};flex:2">{{ showResultsLabel }}</button>
    </div>
  </div>
</div>
</sc-if>
${mobileMenuSheet()}
</div>`;

export function catalogBoard(m) {
  const states = m
    ? ['success', 'loading', 'empty', 'error', 'no-results', 'starred-empty', 'end-of-list', 'filters-sheet', 'menu-sheet']
    : ['success', 'loading', 'empty', 'error', 'no-results', 'starred-empty', 'end-of-list', 'tag-popover', 'avatar-menu'];
  let body = m ? mobileBody() : desktopBody();
  // desktop menu lives in topBar(); mobile sheet is appended in mobileBody()
  return {
    html: shell({
      title: m ? 'Catalog, mobile' : 'Catalog, desktop',
      props: { ...themeProp, ...roleProp, ...stateProp(states) },
      preview: m ? { width: 390, height: 2400 } : { width: 1440, height: 1800 },
      body,
      logic: LOGIC(),
    }),
  };
}
