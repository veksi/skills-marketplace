/*
 * LOCAL PREVIEW SHIM. Not part of the canvas and never uploaded.
 *
 * The Claude Design canvas runtime ("support.js") is provided by Claude. This file is a
 * small stand-in that renders the same .dc.html subset (holes, <sc-if>, <sc-for>, events,
 * <helmet>, DCLogic with state) so the artboards can be opened and screenshotted locally.
 * It is an approximation: the real runtime is the source of truth.
 *
 * Tweaks come from the query string, e.g. ?state=loading&theme=dark&skill=deploy-helper
 */
(function () {
  class DCLogic {
    constructor(props) {
      this.props = props || {};
      this.state = {};
      this._rerender = null;
    }
    setState(o) {
      const next = typeof o === 'function' ? o(this.state) : o;
      this.state = Object.assign({}, this.state, next);
      if (this._rerender) this._rerender();
    }
    forceUpdate() {
      if (this._rerender) this._rerender();
    }
    renderVals() {
      return {};
    }
  }
  window.DCLogic = DCLogic;

  const missing = new Set();
  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    let cur = scope;
    const first = path.split('.')[0];
    if (!(first in scope) && !/^\$/.test(first)) missing.add(path);
    for (const part of path.split('.')) {
      if (cur == null) return undefined;
      cur = cur[part];
    }
    return cur;
  }

  const HOLE = /\{\{([^}]*)\}\}/g;
  function interp(str, scope) {
    const whole = /^\s*\{\{([^}]*)\}\}\s*$/.exec(str);
    if (whole) return lookup(whole[1], scope);
    return str.replace(HOLE, (_, p) => {
      const v = lookup(p, scope);
      return v == null ? '' : String(v);
    });
  }

  const EVENTS = { onClick: 'click', onInput: 'input', onChange: 'change', onKeyDown: 'keydown', onFocus: 'focus', onBlur: 'blur' };
  const PROPS = new Set(['checked', 'value', 'disabled', 'selected', 'readOnly']);

  function build(node, scope, parent) {
    if (node.nodeType === 3) {
      parent.appendChild(document.createTextNode(node.nodeValue.replace(HOLE, (_, p) => {
        const v = lookup(p, scope);
        return v == null ? '' : String(v);
      })));
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.localName;
    if (tag === 'sc-if') {
      if (interp(node.getAttribute('value') || '', scope)) node.childNodes.forEach((c) => build(c, scope, parent));
      return;
    }
    if (tag === 'sc-for') {
      const list = interp(node.getAttribute('list') || '', scope) || [];
      const as = node.getAttribute('as') || 'item';
      list.forEach((item, i) => {
        const s = Object.assign({}, scope, { [as]: item, $index: i });
        node.childNodes.forEach((c) => build(c, s, parent));
      });
      return;
    }
    const el = document.createElementNS(node.namespaceURI, node.localName);
    const deferred = [];
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name;
      if (name.startsWith('hint-')) continue;
      const ev = Object.keys(EVENTS).find((k) => k.toLowerCase() === name.toLowerCase());
      if (ev) {
        const fn = interp(attr.value, scope);
        if (typeof fn === 'function') {
          let type = EVENTS[ev];
          if (ev === 'onChange' && node.localName === 'input' && /^(text|search|)$/.test(node.getAttribute('type') || '')) type = 'input';
          if (ev === 'onChange' && node.localName === 'textarea') type = 'input';
          el.addEventListener(type, fn);
        }
        continue;
      }
      const val = interp(attr.value, scope);
      if (PROPS.has(name) && el.namespaceURI === 'http://www.w3.org/1999/xhtml') {
        deferred.push([name, val]);
        continue;
      }
      if (name.startsWith('aria-')) {
        el.setAttribute(name, String(val));
        continue;
      }
      if (val === false || val == null) continue;
      el.setAttribute(name, val === true ? '' : String(val));
    }
    node.childNodes.forEach((c) => build(c, scope, el));
    parent.appendChild(el);
    for (const [n, v] of deferred) {
      if (n === 'readOnly') el.readOnly = !!v;
      else if (n === 'value') el.value = v == null ? '' : v;
      else el[n] = !!v;
    }
  }

  function parseProps(script) {
    const raw = JSON.parse(script.getAttribute('data-props') || '{}');
    const q = new URLSearchParams(location.search);
    const props = {};
    for (const [k, def] of Object.entries(raw)) {
      if (k.startsWith('$')) continue;
      let v = def.default;
      if (q.has(k)) {
        v = q.get(k);
        if (def.editor === 'boolean') v = v === 'true';
        if (def.editor === 'int') v = parseInt(v, 10);
      }
      props[k] = v;
    }
    return { props, preview: raw.$preview };
  }

  function focusSnapshot() {
    const a = document.activeElement;
    if (!a || a === document.body) return null;
    const all = Array.from(document.querySelectorAll('input,textarea,select,button,a'));
    return { index: all.indexOf(a), start: a.selectionStart, end: a.selectionEnd };
  }
  function restoreFocus(s) {
    if (!s || s.index < 0) return;
    const el = Array.from(document.querySelectorAll('input,textarea,select,button,a'))[s.index];
    if (!el) return;
    el.focus();
    try { if (s.start != null) el.setSelectionRange(s.start, s.end); } catch (e) { /* not a text field */ }
  }

  function init() {
    const dc = document.querySelector('x-dc');
    const script = document.querySelector('script[data-dc-script]');
    if (!dc || !script) return;
    dc.querySelectorAll('helmet').forEach((h) => {
      Array.from(h.children).forEach((c) => document.head.appendChild(c.cloneNode(true)));
      h.remove();
    });
    const { props, preview } = parseProps(script);
    const Component = new Function('DCLogic', script.textContent + '\nreturn Component;')(DCLogic);
    const logic = new Component(props);
    const template = dc.cloneNode(true);
    dc.remove();
    const mount = document.createElement('div');
    mount.id = 'dc-mount';
    document.body.appendChild(mount);
    function render() {
      const snap = focusSnapshot();
      missing.clear();
      const vals = logic.renderVals();
      const frag = document.createDocumentFragment();
      template.childNodes.forEach((c) => build(c, vals, frag));
      mount.replaceChildren(frag);
      if (missing.size) { console.error('unresolved holes: ' + Array.from(missing).join(', ')); missing.clear(); }
      restoreFocus(snap);
      window.__dcPreview = preview;
    }
    logic._rerender = render;
    render();
    window.__dcRender = render;
    if (typeof logic.componentDidMount === 'function') logic.componentDidMount();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
