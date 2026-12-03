// Runs every board in every tweak state and option (see queries) and reports console errors and horizontal overflow.
//   node preview/sweep.mjs
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const canvas = JSON.parse(readFileSync(join(root, 'project/canvas.json'), 'utf8'));
// Per board: every state, plus every option of each other enum tweak crossed with every role
// (role decides which actions show), each in both themes. Unnamed props keep their defaults.
function queries(props) {
  const enums = Object.keys(props).filter((k) => props[k] && props[k].editor === 'enum' && k !== 'theme');
  const roles = props.role ? props.role.options : [null];
  const sets = new Set();
  const add = (o) => sets.add(Object.entries(o).filter(([, v]) => v !== null).map(([k, v]) => `${k}=${v}`).join('&'));
  for (const state of props.state.options) add({ state });
  for (const k of enums.filter((k) => k !== 'state' && k !== 'role')) {
    for (const v of props[k].options) for (const role of roles) add({ role, [k]: v });
  }
  for (const role of roles) add({ role });
  return [...sets];
}
let bad = 0;
let runs = 0;
for (const file of canvas.order) {
  const html = readFileSync(join(root, 'project', file), 'utf8');
  const props = JSON.parse(/data-props='([^']*)'/.exec(html)[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  for (const theme of ['light', 'dark']) {
    for (const base of queries(props)) {
      const q = `${base ? base + '&' : ''}theme=${theme}`;
      const out = `${file.replace('.dc.html', '')}__${q.replace(/[=&]/g, '_')}.png`;
      const r = spawnSync('node', [join(root, 'preview/shot.mjs'), `${file}?${q}`, String(canvas.boards[file].w), out], { encoding: 'utf8' });
      runs++;
      const line = r.stdout.trim();
      const flag = /ERRORS/.test(line) || /scrollWidth=(\d+)/.test(line) && Number(/scrollWidth=(\d+)/.exec(line)[1]) > canvas.boards[file].w || r.status !== 0;
      if (flag) { bad++; console.log('!!', file, q, line, r.stderr.slice(0, 300)); }
    }
  }
  console.log('done', file);
}
console.log(`${runs} runs`);
console.log(bad ? `${bad} problem(s)` : 'sweep clean');
