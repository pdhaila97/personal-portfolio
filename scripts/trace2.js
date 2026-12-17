const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9356', `--user-data-dir=/tmp/cdp-tr2-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 40 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9356/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map(); const logs = [];
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); }
    if (m.method === 'Runtime.consoleAPICalled') logs.push(`${Math.round(m.params.timestamp)} ${m.params.type}: ${m.params.args.map(a => a.value).join(' ')}`); });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const t0 = performance.now();
    const sched = [];
    window.__sched = sched;
    // Record every rAF and timer that ever runs, with times
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(t => { sched.push('raf@' + Math.round(t)); return cb(t); });
    const st = window.setTimeout;
    window.setTimeout = (fn, d, ...a) => st(() => { sched.push('timeout' + d + '@' + Math.round(performance.now())); return fn(...a); }, d);
  ` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(6000);
  const r = await send('Runtime.evaluate', { expression: 'JSON.stringify(window.__sched)', returnByValue: true });
  fs.writeFileSync(path.join(ROOT, '.qa', 'trace2.log'), r.result.result.value + '\n---console---\n' + logs.join('\n'));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(path.join(ROOT, '.qa', 'trace2.log'), 'ERR ' + e.stack); process.exit(1); });
