// Headless Chrome screenshot + height measure for the local preview. Never uploaded.
//   node preview/shot.mjs "<path>?state=loading&theme=dark" <width> <out.png> [--click "css"]... [--eval "js"] [--top px] [--from px]
//   node preview/shot.mjs --all            screenshots every board in its default state, writes build/sizes.json
// Needs: Node 22+, Google Chrome, the preview server running on :4173.
// SHOT_TIMEOUT (ms, default 60000) caps each screenshot; past it, Chrome is killed and the run exits 1.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.BASE || 'http://localhost:4173/';
const PORT = 9333;
const shots = join(here, 'shots');
mkdirSync(shots, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TIMEOUT = Number(process.env.SHOT_TIMEOUT || 60000);
let chrome;
let watchdog;
// (Re)starts the deadline for the next step, so a hung page or CDP call cannot stall the run (or sweep.mjs).
function arm(label) {
  clearTimeout(watchdog);
  watchdog = setTimeout(() => {
    console.error(`shot.mjs: timed out after ${TIMEOUT} ms on ${label}`);
    chrome?.kill('SIGKILL');
    process.exit(1);
  }, TIMEOUT);
}

async function launch() {
  chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/mocks-chrome',
    '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank',
  ], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  chrome.kill();
  throw new Error('Chrome did not start');
}

async function session() {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } else events.push(d);
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, (d) => (d.error ? rej(new Error(`${method}: ${d.error.message}`)) : res(d.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send('Page.enable'); await send('Runtime.enable');
  return { send, events, close: () => { ws.close(); fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`).catch(() => {}); } };
}

async function shoot(s, path, width, out, { clicks = [], evals = [], viewport = 900, top = 0, from = 0 } = {}) {
  s.events.length = 0;
  await s.send('Emulation.setDeviceMetricsOverride', { width, height: viewport, deviceScaleFactor: 1, mobile: false });
  await s.send('Page.navigate', { url: BASE + path.replace(/^\//, '') });
  for (let i = 0; i < 40; i++) {
    const r = await s.send('Runtime.evaluate', { expression: `!!document.getElementById('dc-mount') && document.getElementById('dc-mount').children.length > 0`, returnByValue: true });
    if (r.result.value) break;
    await sleep(100);
  }
  await sleep(500);
  for (const c of clicks) {
    await s.send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(c)}).click()` });
    await sleep(150);
  }
  for (const e of evals) {
    const r = await s.send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
    console.log('eval:', JSON.stringify(r.result.value));
    await sleep(150);
  }
  const h = (await s.send('Runtime.evaluate', {
    expression: `Math.ceil(document.getElementById('dc-mount').firstElementChild.getBoundingClientRect().height)`, returnByValue: true,
  })).result.value;
  const w = (await s.send('Runtime.evaluate', { expression: 'document.documentElement.scrollWidth', returnByValue: true })).result.value;
  await s.send('Emulation.setDeviceMetricsOverride', { width, height: Math.max(h, viewport), deviceScaleFactor: 1, mobile: false });
  await sleep(150);
  const clip = top ? { x: 0, y: from, width, height: Math.min(top, Math.max(h - from, 100)), scale: 1 } : undefined;
  const png = await s.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, ...(clip ? { clip } : {}) });
  writeFileSync(out, Buffer.from(png.data, 'base64'));
  const errs = s.events
    .filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'))
    .map((e) => (e.params.exceptionDetails ? e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text : e.params.args.map((a) => a.value || a.description).join(' ')));
  return { height: h, scrollWidth: w, errors: errs.filter((m) => !/fonts\.googleapis|ERR_/.test(m)) };
}

const args = process.argv.slice(2);
arm('Chrome start');
await launch();
const s = await session();
try {
  if (args[0] === '--all') {
    const canvas = JSON.parse(readFileSync(join(root, 'project/canvas.json'), 'utf8'));
    const sizes = {};
    for (const file of canvas.order) {
      const b = canvas.boards[file];
      arm(file);
      const r = await shoot(s, file, b.w, join(shots, file.replace('.dc.html', '.png')));
      sizes[file] = r.height;
      console.log(file.padEnd(34), `${b.w}x${r.height}`, r.scrollWidth > b.w ? `OVERFLOW-X scrollWidth=${r.scrollWidth}` : '', r.errors.length ? 'ERRORS ' + r.errors.join(' | ') : '');
    }
    writeFileSync(join(root, 'build/sizes.json'), JSON.stringify(sizes, null, 2) + '\n');
  } else {
    const [path, width, out] = args;
    const clicks = [], evals = [];
    let top = 0, from = 0;
    for (let i = 3; i < args.length; i++) {
      if (args[i] === '--click') clicks.push(args[++i]);
      else if (args[i] === '--eval') evals.push(args[++i]);
      else if (args[i] === '--top') top = Number(args[++i]);
      else if (args[i] === '--from') from = Number(args[++i]);
    }
    arm(path);
    const r = await shoot(s, path, Number(width), join(shots, out), { clicks, evals, top, from });
    console.log(`${out}: height=${r.height} scrollWidth=${r.scrollWidth}`, r.errors.length ? 'ERRORS ' + r.errors.join(' | ') : '');
  }
} finally {
  clearTimeout(watchdog);
  s.close();
  chrome.kill();
}
