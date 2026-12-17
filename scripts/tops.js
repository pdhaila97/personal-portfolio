const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = [];
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9358', `--user-data-dir=/tmp/cdp-tops-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 40 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9358/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map(); const logs = [];
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'log') logs.push(m.params.args.map(a => a.value).join(' ')); });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const probe = () => console.log(Math.round(performance.now()) + 'ms active=' + ((document.querySelector('.nav__link.is-active')||{}).textContent) + ' tops=' + ['home','about','resume','contact'].map(i => { const e = document.getElementById(i); return e ? i + ':' + Math.round(e.getBoundingClientRect().top) : i + ':?'; }).join(' ') + ' sh=' + document.documentElement.scrollHeight);
    [300, 900, 1200, 2000, 3000].forEach(t => setTimeout(probe, t));
  ` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(4000);
  fs.writeFileSync(path.join(ROOT, '.qa', 'tops.log'), logs.join('\n'));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(path.join(ROOT, '.qa', 'tops.log'), 'ERR ' + e.stack); process.exit(1); });
