/* Minimal headless-Chrome screenshotter via CDP (no deps). */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = process.env.SHOT_URL || 'http://localhost:4123/';
const OUT = path.join(__dirname, '..', '.qa');
fs.mkdirSync(OUT, { recursive: true });

const LOG = path.join(OUT, 'run.log');
const tr = text => { try { fs.appendFileSync(LOG, text + '\n'); } catch (e) {} };
console.log = (...a) => tr(a.map(x => (typeof x === 'string' ? x : JSON.stringify(x, null, 1))).join(' '));
fs.writeFileSync(LOG, '');
tr('script loaded');

const PORT = 9333;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const chrome = spawn(CHROME, [
    '--headless=old', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PORT}`,
    '--force-device-scale-factor=1', '--user-data-dir=/tmp/cdp-profile-qa', 'about:blank',
  ], { stdio: 'ignore' });

  let wsUrl;
  for (let i = 0; i < 40 && !wsUrl; i++) {
    await sleep(250);
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find(t => t.type === 'page');
      if (page) wsUrl = page.webSocketDebuggerUrl;
    } catch (e) { /* retry */ }
  }
  tr('chrome probe done, url=' + Boolean(wsUrl));
  if (!wsUrl) { tr('chrome did not start'); chrome.kill(); process.exit(1); }

  const ws = new Ws(wsUrl);
  tr('waiting for ws open');
  ws.on('error', e => tr('ws error ' + e.message));
  await new Promise(r => ws.on('open', r));
  tr('ws open');
  let id = 0;
  const pending = new Map();
  const logs = [];
  ws.on('message', data => {
    const msg = JSON.parse(data);
    const rid = msg.id !== undefined ? Number(msg.id) : undefined;
    if (rid !== undefined && pending.has(rid)) { pending.get(rid)(msg); pending.delete(rid); }
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type))
      logs.push(`[console.${msg.params.type}] ${msg.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300)}`);
    if (msg.method === 'Runtime.exceptionThrown')
      logs.push(`[exception] ${(msg.params.exceptionDetails.exception || {}).description || msg.params.exceptionDetails.text}`);
    if (msg.method === 'Log.entryAdded' && ['error', 'warning'].includes(msg.params.entry.level))
      logs.push(`[log.${msg.params.entry.level}] ${msg.params.entry.text} ${msg.params.entry.url || ''}`.slice(0, 300));
  });
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const mid = ++id;
      pending.set(mid, res);
      const t = setTimeout(() => { pending.delete(mid); tr('TIMEOUT ' + method); rej(new Error('timeout ' + method)); }, 15000);
      const wrapped = msg => { clearTimeout(t); res(msg); };
      pending.set(mid, wrapped);
      ws.send(JSON.stringify({ id: mid, method, params }));
      tr('-> ' + method);
    });
  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    return r.result && r.result.result ? r.result.result.value : undefined;
  };

  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  tr('domains enabled');

  const devices = [
    { name: 'desktop', w: 1440, h: 900, mobile: false },
    { name: 'mobile', w: 390, h: 844, mobile: true },
  ];
  const scrollTargets = (process.env.SHOTS || 'hero,about,resume,resume2,contact').split(',');

  for (const d of devices) {
    await send('Emulation.setDeviceMetricsOverride', { width: d.w, height: d.h, deviceScaleFactor: 1, mobile: d.mobile });
    await send('Emulation.setEmitTouchEventsForMouse', d.mobile ? { enabled: true, configuration: 'mobile' } : {});
    tr('navigating ' + d.name);
    await send('Page.navigate', { url: URL });
    await sleep(5000);
    tr('navigated ' + d.name); // fonts + config fetch + hero animations
    await evaluate('document.documentElement.style.scrollBehavior="auto"; window.scrollTo(0,0);');
    await sleep(300);

    // Reveal computations + layout diagnostics
    const diag = await evaluate(`(() => {
      const docW = document.documentElement.clientWidth;
      const overflow = [...document.querySelectorAll('body *')]
        .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > docW + 1 || r.left < -1); })
        .slice(0, 12)
        .map(el => el.tagName.toLowerCase() + '.' + [...el.classList].join('.') + ' →right:' + Math.round(el.getBoundingClientRect().right));
      const sections = [...document.querySelectorAll('section[id], footer')].map(s => s.id || 'footer');
      return { docW, scrollH: document.documentElement.scrollHeight, overflow, sections,
               navH: document.querySelector('.nav__inner')?.getBoundingClientRect().height,
               boot: !!document.querySelector('.boot') };
    })()`);
    console.log(`\n== ${d.name} ${d.w}x${d.h} ==`);
    console.log(JSON.stringify(diag, null, 1));

    const shots = {
      hero: 0,
      about: () => evaluate(`document.getElementById('about').offsetTop - 60`),
      resume: () => evaluate(`document.getElementById('resume').offsetTop - 60`),
      resume2: () => evaluate(`document.getElementById('resume').offsetTop + window.innerHeight*1.2`),
      contact: () => evaluate(`document.getElementById('contact').offsetTop - 40`),
    };
    for (const t of scrollTargets) {
      if (!shots[t]) continue;
      const y = typeof shots[t] === 'function' ? await shots[t] : shots[t];
      await evaluate(`window.scrollTo(0, ${Math.max(0, y)});`);
      await sleep(1400);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const file = path.join(OUT, `${d.name}-${t}.png`);
      fs.writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
      console.log('shot', file);
    }
  }
  console.log('\n== console ==');
  console.log(logs.length ? [...new Set(logs)].join('\n') : '(clean)');
  ws.close();
  chrome.kill();
  process.exit(0);
}

process.on('unhandledRejection', e => { tr('UNHANDLED ' + (e && e.stack || e)); process.exit(1); });
process.on('exit', c => tr('exit code ' + c));
main().catch(e => { tr('FAILED ' + (e && e.stack || e)); process.exit(1); });
