const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9359', `--user-data-dir=/tmp/cdp-font-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 40 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9359/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map(); const logs = [];
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); }
    if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.args.map(a => a.value).join(' ')); });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  ws.on('message', d => { const m = JSON.parse(d); if (m.method === 'Network.requestWillBeSent' && /fonts\.(googleapis|gstatic)/.test(m.params.request.url)) logs.push('FONTREQ ' + Math.round(m.params.timestamp * 1000 % 1e6) + ' ' + m.params.request.url.slice(0, 90)); });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    document.addEventListener('DOMContentLoaded', () => console.log('DOMContentLoaded ' + Math.round(performance.now())));
    window.addEventListener('load', () => console.log('load ' + Math.round(performance.now())));
    requestAnimationFrame(() => { document.fonts.ready.then(() => console.log('fonts.ready ' + Math.round(performance.now()))); document.fonts.onloadingdone = () => console.log('fonts.loadingdone ' + Math.round(performance.now())); });
    document.fonts && document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => console.log('evt:loadingdone ' + Math.round(performance.now())));
  ` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(6000);
  const st = await send('Runtime.evaluate', { expression: 'document.fonts.status + " loaded:" + [...document.fonts].filter(f=>f.status==="loaded").map(f=>f.family+f.weight).join(",")', returnByValue: true });
  fs.writeFileSync(path.join(ROOT, '.qa', 'font.log'), st.result.result.value + '\n' + logs.join('\n'));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(path.join(ROOT, '.qa', 'font.log'), 'ERR ' + e.stack); process.exit(1); });
