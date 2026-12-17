const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = [];
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9351', `--user-data-dir=/tmp/cdp-early-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 40 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9351/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map();
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); } });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable');
  // Snapshot exactly what compute() would see at module-evaluation time.
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__trace = [];
    window.__io = { created: 0, opts: [] };
    const RealIO = window.IntersectionObserver;
    window.IntersectionObserver = function (cb, opts) {
      window.__io.created++; window.__io.opts.push(JSON.stringify(opts));
      return new RealIO((entries, obs) => {
        window.__trace.push('io@' + Math.round(performance.now()) + ' ' + entries.map(e => (e.target.id || e.target.nodeName) + (e.isIntersecting ? '+' : '-')).join(','));
        return cb(entries, obs);
      }, opts);
    };
  ` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(5000);
  const trace = await ev('JSON.stringify(window.__trace)');
  const opts = await ev('JSON.stringify(window.__io.opts)');
  const active = await ev(`(document.querySelector('.nav__link.is-active')||{}).textContent`);
  out.push('active=' + active, 'observerOpts=' + opts, 'trace=' + trace);
  fs.writeFileSync(path.join(ROOT, '.qa', 'early.log'), out.join('\n'));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(path.join(ROOT, '.qa', 'early.log'), 'ERR ' + e.stack); process.exit(1); });
