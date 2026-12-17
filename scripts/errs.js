const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9364', `--user-data-dir=/tmp/cdp-err-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 40 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9364/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map(); const errs = [];
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); }
    if (m.method === 'Runtime.exceptionThrown') errs.push('EXC ' + (m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('ERR ' + m.params.args.map(a => a.value || a.description).join(' ').slice(0, 400));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errs.push('LOG ' + m.params.entry.text.slice(0, 300)); });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.addEventListener('error', e => console.log('WINDOW-ERROR ' + e.message + ' @' + (e.filename||'').split('/').pop() + ':' + e.lineno));
    window.addEventListener('unhandledrejection', e => console.log('UNHANDLED-REJECTION ' + (e.reason && (e.reason.stack || e.reason.message || e.reason))));
  ` });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  ws.on('message', d => { const m = JSON.parse(d); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'log' && /ERROR|REJECTION/.test(String(m.params.args[0].value))) errs.push('CONSOLE ' + m.params.args.map(a => a.value).join(' ').slice(0, 500)); });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(3000);
  await ev(`window.scrollTo({top:2454,behavior:'instant'})`); await sleep(1200);
  errs.push('activeAfterScroll=' + await ev(`(document.querySelector('.nav__link.is-active')||{}).textContent`));
  fs.writeFileSync(path.join(ROOT, '.qa', 'errs.log'), errs.length ? errs.join('\n') : '(no errors)');
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(path.join(ROOT, '.qa', 'errs.log'), 'ERR ' + e.stack); process.exit(1); });
