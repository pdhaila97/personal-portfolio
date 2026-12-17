const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = [];
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9370', `--user-data-dir=/tmp/cdp-sk-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 40 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9370/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map(); const errs = [];
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); }
    if (m.method === 'Runtime.exceptionThrown') errs.push('EXC ' + (m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text).slice(0, 300));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('ERR ' + m.params.args.map(a => a.value || a.description).join(' ').slice(0, 300)); });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(4000);
  await ev(`document.getElementById('resume').scrollIntoView()`); await sleep(3000);
  out.push('hasSection#skills=' + await ev(`!!document.getElementById('skills')`));
  out.push('rail=' + await ev(`[...document.querySelectorAll('.rail__label')].map(e=>e.textContent).join('|')`));
  out.push('skillCards=' + await ev(`document.querySelectorAll('.skill-card').length`));
  out.push('suspenseDom=' + await ev(`document.getElementById('resume').innerHTML.length`));
  out.push('scripts=' + await ev(`[...document.scripts].map(s=>s.src.split('/').pop()).join(',')`));
  out.push(errs.join('\n') || '(no errors)');
  fs.writeFileSync(path.join(ROOT, '.qa', 'skills.log'), out.join('\n'));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(path.join(ROOT, '.qa', 'skills.log'), 'ERR ' + e.stack); process.exit(1); });
