// Runs every board in every tweak state and reports console errors and horizontal overflow.
//   node preview/sweep.mjs
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const canvas = JSON.parse(readFileSync(join(root, 'project/canvas.json'), 'utf8'));
let bad = 0;
for (const file of canvas.order) {
  const html = readFileSync(join(root, 'project', file), 'utf8');
  const props = JSON.parse(/data-props='([^']*)'/.exec(html)[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  const states = props.state.options;
  for (const theme of ['light', 'dark']) {
    for (const state of states) {
      const q = `state=${state}&theme=${theme}`;
      const out = `${file.replace('.dc.html', '')}__${state}__${theme}.png`;
      const r = spawnSync('node', [join(root, 'preview/shot.mjs'), `${file}?${q}`, String(canvas.boards[file].w), out], { encoding: 'utf8' });
      const line = r.stdout.trim();
      const flag = /ERRORS/.test(line) || /scrollWidth=(\d+)/.test(line) && Number(/scrollWidth=(\d+)/.exec(line)[1]) > canvas.boards[file].w || r.status !== 0;
      if (flag) { bad++; console.log('!!', file, q, line, r.stderr.slice(0, 300)); }
    }
  }
  console.log('done', file);
}
console.log(bad ? `${bad} problem(s)` : 'sweep clean');
