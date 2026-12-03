// Static checks against the Design canvas authoring rules (Design SKILL.md + format.md).
//   node build/lint.mjs      exits 1 on any problem
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'project');
const problems = [];
const bad = (file, msg) => problems.push(`${file}: ${msg}`);

const canvas = JSON.parse(readFileSync(join(root, 'canvas.json'), 'utf8'));
const files = readdirSync(root).filter((f) => f.endsWith('.dc.html'));

// ---- canvas.json ----
if (canvas.v !== 3) bad('canvas.json', 'v must be 3');
if (!canvas.createdOnFiles?.at) bad('canvas.json', 'createdOnFiles missing');
if (canvas.order[0] !== 'Main.dc.html') bad('canvas.json', 'first artboard must be Main.dc.html');
for (const f of files) {
  if (!canvas.boards[f]) bad('canvas.json', `${f} has no boards entry`);
  if (!canvas.order.includes(f)) bad('canvas.json', `${f} missing from order`);
}
for (const [f, b] of Object.entries(canvas.boards)) {
  if (!existsSync(join(root, f))) bad('canvas.json', `boards entry ${f} has no file`);
  for (const k of ['w', 'h']) if (!(b[k] >= 40 && b[k] <= 8000)) bad(f, `${k}=${b[k]} out of 40..8000`);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.dc\.html$/.test(f)) bad(f, 'file name breaks the segment rules');
}
const stems = files.map((f) => f.replace('.dc.html', ''));
if (new Set(stems).size !== stems.length) bad('canvas.json', 'artboard stems are not unique');
// boards on the same row must not overlap
const bs = Object.entries(canvas.boards);
for (let i = 0; i < bs.length; i++)
  for (let j = i + 1; j < bs.length; j++) {
    const [fa, a] = bs[i], [fb, b] = bs[j];
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) bad('canvas.json', `${fa} overlaps ${fb}`);
  }

// ---- artboards ----
const VOID = new Set(['input', 'br', 'img', 'link', 'meta', 'hr']);
const SVG_INNER = new Set(['path', 'circle', 'line', 'polyline', 'polygon', 'rect']);
for (const f of files) {
  const html = readFileSync(join(root, f), 'utf8');
  if (!html.includes('<script src="./support.js"></script>')) bad(f, 'support.js head line missing or altered');
  const xdc = /<x-dc>([\s\S]*)<\/x-dc>/.exec(html);
  if (!xdc) { bad(f, 'no <x-dc> block'); continue; }
  const tpl = xdc[1];

  const sc = /<script type="text\/x-dc" data-dc-script data-props='([^']*)'>([\s\S]*?)<\/script>/.exec(html);
  if (!sc) { bad(f, 'logic script tag missing'); continue; }
  let props;
  try { props = JSON.parse(sc[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&')); } catch (e) { bad(f, 'data-props is not valid JSON'); continue; }
  const b = canvas.boards[f];
  if (b && (props.$preview.width !== b.w || props.$preview.height !== b.h)) bad(f, `$preview ${props.$preview.width}x${props.$preview.height} != frame ${b.w}x${b.h}`);
  if (!/class Component extends DCLogic/.test(sc[2])) bad(f, 'logic must be class Component extends DCLogic');
  if (/(^|\n)\s*(import|export)\s|\bfetch\(|innerHTML|appendChild|keydown|XMLHttpRequest|localStorage/.test(sc[2])) bad(f, 'logic uses a forbidden API');
  try { new Function('DCLogic', sc[2] + '\nreturn Component;'); } catch (e) { bad(f, 'logic does not parse: ' + e.message); }

  // forbidden content
  if (/\p{Extended_Pictographic}/u.test(html)) bad(f, 'emoji found');
  if (/box-shadow|gradient\(|background-clip/.test(html)) bad(f, 'shadow or gradient found');
  if (/<(iframe|object|embed)\b/.test(html)) bad(f, 'iframe/object/embed found');
  if (/url\(\s*data:|src="data:|href="data:/.test(html)) bad(f, 'data: URI found');
  if (/\sonclick=|\sonClick="[^{]/.test(tpl)) bad(f, 'event attribute must be a whole-value hole');

  // holes
  const tplNoCss = tpl.replace(/<helmet>[\s\S]*?<\/helmet>/g, '');
  const holes = tplNoCss.match(/\{\{[^}]*\}\}/g) || [];
  for (const h of holes) if (!/^\{\{\s*(\$?[A-Za-z_][\w$]*(\.[\w$]+)*|true|false)\s*\}\}$/.test(h)) bad(f, `hole is not a dotted lookup: ${h}`);
  if ((tplNoCss.match(/\{\{/g) || []).length !== (tplNoCss.match(/\}\}/g) || []).length) bad(f, 'unbalanced {{ }}');

  // control flow hints
  for (const m of tpl.matchAll(/<sc-if\b[^>]*>/g)) if (!/hint-placeholder-val=/.test(m[0])) bad(f, 'sc-if without hint-placeholder-val');
  for (const m of tpl.matchAll(/<sc-for\b[^>]*>/g)) if (!/hint-placeholder-count=/.test(m[0])) bad(f, 'sc-for without hint-placeholder-count');

  // tag balance (HTML only; svg shapes are self-closed)
  const stack = [];
  for (const m of tpl.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g)) {
    const [, close, tag, , selfClose] = m;
    const t = tag.toLowerCase();
    if (VOID.has(t) || SVG_INNER.has(t) || selfClose) continue;
    if (close) {
      const top = stack.pop();
      if (top !== t) { bad(f, `tag mismatch: </${t}> closes <${top}>`); break; }
    } else stack.push(t);
  }
  if (stack.length) bad(f, `unclosed tags: ${stack.join(', ')}`);

  // buttons
  for (const m of tpl.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    if (!/\btype="button"/.test(m[1])) bad(f, 'button without type="button"');
    const text = m[2].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').replace(/\{\{[^}]*\}\}/g, 'x').trim();
    if (!text && !/aria-label=/.test(m[1])) bad(f, 'icon-only button without aria-label');
  }
  for (const m of tpl.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const text = m[2].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').replace(/\{\{[^}]*\}\}/g, 'x').trim();
    if (!text && !/aria-label=/.test(m[1])) bad(f, 'icon-only link without aria-label');
  }
  // links between artboards
  for (const m of tpl.matchAll(/href="([^"#:]+\.dc\.html)"/g)) if (!existsSync(join(root, m[1]))) bad(f, `link to missing artboard ${m[1]}`);
  // real inputs need a label
  for (const m of tpl.matchAll(/<(input|textarea|select)\b([^>]*)>/g)) {
    if (/type="checkbox"/.test(m[2])) continue; // wrapped in <label>
    if (!/aria-label=|id="/.test(m[2])) bad(f, `${m[1]} without label or id`);
  }
}

if (problems.length) {
  console.log(problems.map((p) => '  - ' + p).join('\n'));
  console.log(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`lint clean: ${files.length} artboards + canvas.json`);
