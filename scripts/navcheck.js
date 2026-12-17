const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9354', '--user-data-dir=/tmp/cdp-nav-1371', 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 25 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9354/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map();
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); } });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(4000);
  const log = [];
  for (const y of [0, 1184, 2454, 4000, 6699]) {
    await ev(`window.scrollTo({top:${y},behavior:'instant'})`);
    await sleep(900);
    log.push(`${y} -> ${await ev(`(document.querySelector('.nav__link.is-active')||{}).textContent`)} tops=${await ev(`['home','about','resume','contact'].map(id => { const e = document.getElementById(id); return id + ':' + Math.round(e.getBoundingClientRect().top); }).join(' ')`)} fonts=${await ev(`document.fonts.status`)}`);
  }
  fs.writeFileSync(path.join(ROOT, '.qa', 'nav.log'), log.join('\n'));
  ws.close(); chrome.kill(); process.exit(0);
})();
