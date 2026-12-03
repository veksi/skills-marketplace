/*
 * LOCAL PREVIEW ONLY. Never send this file to the canvas: the Design canvas
 * serves its own support.js. This shim renders the subset of the .dc.html
 * format the mocks use (holes, sc-for, sc-if, dc-import, events, DCLogic)
 * so the artboards can be opened from a local web server and screenshotted.
 * Top-level props come from the query string, e.g. Main.dc.html?state=loading&theme=dark
 */
(function () {
  var hide = document.createElement('style');
  hide.textContent = 'x-dc{display:none!important}';
  document.head.appendChild(hide);

  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; draw(); });
  }

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch) {
      var next = typeof patch === 'function' ? patch(this.state, this.props) : patch;
      this.state = Object.assign({}, this.state, next);
      schedule();
    }
    forceUpdate() { schedule(); }
    renderVals() { return {}; }
  }
  window.DCLogic = DCLogic;

  var files = {};
  function parseFile(text) {
    var doc = new DOMParser().parseFromString(text, 'text/html');
    var xdc = doc.querySelector('x-dc');
    var helm = xdc.querySelector('helmet');
    var sc = doc.querySelector('script[data-dc-script]');
    var Cls = new Function('DCLogic', sc.textContent + '\n;return Component;')(DCLogic);
    if (helm) helm.remove();
    return { tpl: xdc, helm: helm, Cls: Cls };
  }
  function load(name) {
    if (files[name]) return files[name];
    var x = new XMLHttpRequest();
    x.open('GET', name + '.dc.html', false);
    x.send();
    var f = parseFile(x.responseText);
    files[name] = f;
    if (f.helm) Array.from(f.helm.childNodes).forEach(function (n) { document.head.appendChild(document.importNode(n, true)); });
    return f;
  }

  var WHOLE = /^\s*\{\{([^}]+)\}\}\s*$/;
  var ANY = /\{\{([^}]+)\}\}/g;
  var BOOL = { disabled: 1, checked: 1, readonly: 1, hidden: 1, open: 1, selected: 1, required: 1, multiple: 1 };
  function lit(p) {
    p = p.trim();
    if (p === 'true') return [true];
    if (p === 'false') return [false];
    if (p === 'null') return [null];
    if (/^-?\d+(\.\d+)?$/.test(p)) return [+p];
    if (/^(['"]).*\1$/.test(p)) return [p.slice(1, -1)];
    return null;
  }
  function get(scope, p) {
    var l = lit(p);
    if (l) return l[0];
    var v = scope;
    var keys = p.trim().split('.');
    for (var i = 0; i < keys.length; i++) { if (v == null) return undefined; v = v[keys[i]]; }
    return v;
  }
  function interp(s, scope) {
    return s.replace(ANY, function (_, p) { var v = get(scope, p); return v == null ? '' : String(v); });
  }

  var instances = {};
  var mounted = [];
  function renderAll(parent, nodes, scope, ctx, path) {
    nodes.forEach(function (n, i) { renderNode(parent, n, scope, ctx, path + '.' + i); });
  }
  function renderNode(parent, n, scope, ctx, path) {
    if (n.nodeType === 3) { parent.appendChild(document.createTextNode(interp(n.nodeValue, scope))); return; }
    if (n.nodeType !== 1) return;
    var tag = n.localName;
    if (tag === 'sc-for') {
      var lm = (n.getAttribute('list') || '').match(WHOLE);
      var list = (lm && get(scope, lm[1])) || [];
      var as = n.getAttribute('as') || 'item';
      list.forEach(function (it, j) {
        var s = Object.assign({}, scope); s[as] = it; s.$index = j;
        renderAll(parent, Array.from(n.childNodes), s, ctx, path + '#' + j);
      });
      return;
    }
    if (tag === 'sc-if') {
      var m = (n.getAttribute('value') || '').match(WHOLE);
      if (m && get(scope, m[1])) renderAll(parent, Array.from(n.childNodes), scope, ctx, path);
      return;
    }
    if (tag === 'dc-import') {
      var props = {};
      Array.from(n.attributes).forEach(function (a) {
        if (a.name === 'name' || a.name.indexOf('hint-') === 0) return;
        var k = a.name.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); });
        var mm = a.value.match(WHOLE);
        props[k] = mm ? get(scope, mm[1]) : interp(a.value, scope);
      });
      var wrap = document.createElement('div');
      wrap.style.display = 'contents';
      parent.appendChild(wrap);
      mount(n.getAttribute('name'), props, wrap, ctx + '/' + path);
      return;
    }
    var ns = n.namespaceURI;
    var el = ns && ns !== 'http://www.w3.org/1999/xhtml' ? document.createElementNS(ns, n.localName) : document.createElement(tag);
    Array.from(n.attributes).forEach(function (a) {
      var name = a.name;
      var m2 = a.value.match(WHOLE);
      if (name.indexOf('on') === 0 && m2) {
        var fn = get(scope, m2[1]);
        if (typeof fn !== 'function') return;
        var ev = name.slice(2);
        if (ev === 'change') {
          var t = (n.getAttribute('type') || '').toLowerCase();
          ev = (tag === 'select' || t === 'checkbox' || t === 'radio' || t === 'file') ? 'change' : 'input';
        }
        el.addEventListener(ev, fn);
        return;
      }
      if (m2) {
        var v = get(scope, m2[1]);
        if (BOOL[name]) { if (v) { el.setAttribute(name, ''); if (name === 'checked') el.checked = true; } return; }
        if (v == null || (v === false && name.indexOf('aria-') !== 0)) return;
        el.setAttribute(name, String(v));
        if (name === 'value') el.value = String(v);
        return;
      }
      var val = interp(a.value, scope);
      el.setAttribute(name, val);
      if (name === 'value' && (tag === 'input' || tag === 'textarea')) el.value = val;
    });
    el.__p = ctx + '|' + path;
    if (tag === 'textarea') el.value = interp(n.textContent, scope);
    else renderAll(el, Array.from(n.childNodes), scope, ctx, path);
    parent.appendChild(el);
  }
  function mount(name, props, container, key) {
    var f = load(name);
    var inst = instances[key];
    if (!inst) { inst = new f.Cls(props); inst.state = inst.state || {}; instances[key] = inst; inst.__new = true; }
    else inst.props = props;
    var vals = inst.renderVals() || {};
    renderAll(container, Array.from(f.tpl.childNodes), vals, key, '');
    if (inst.__new) { inst.__new = false; mounted.push(inst); }
  }

  var root, mainName, topProps;
  function draw() {
    var ae = document.activeElement;
    var ap = ae && ae.__p;
    var ss, se;
    try { ss = ae.selectionStart; se = ae.selectionEnd; } catch (e) { }
    var sy = window.scrollY;
    root.innerHTML = '';
    mounted = [];
    mount(mainName, topProps, root, 'root');
    mounted.forEach(function (i) { if (i.componentDidMount) setTimeout(function () { i.componentDidMount(); }); });
    if (ap) {
      var all = root.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        if (all[i].__p === ap) { all[i].focus(); try { all[i].setSelectionRange(ss, se); } catch (e) { } break; }
      }
    }
    window.scrollTo(0, sy);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var live = document.querySelector('x-dc');
    if (live) live.remove();
    mainName = decodeURIComponent(location.pathname.split('/').pop().replace(/\.dc\.html$/, ''));
    topProps = {};
    new URLSearchParams(location.search).forEach(function (v, k) {
      var l = lit(v);
      topProps[k] = l && typeof l[0] !== 'string' ? l[0] : v;
    });
    root = document.createElement('div');
    document.body.appendChild(root);
    draw();
  });
})();
