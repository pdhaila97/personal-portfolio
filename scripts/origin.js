const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = [];
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=9350`, `--user-data-dir=/tmp/cdp-orig-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 40 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9350/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map(); const events = [];
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); } if (m.method) events.push(m); });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:4123/' });
  const samples = [];
  for (const t of [250, 500, 1000, 2000, 3000, 4500, 6000]) { await sleep(t - (samples.length ? [250,500,1000,2000,3000,4500,6000][samples.length-1] : 0)); samples.push(t + 'ms:' + await ev(`(document.querySelector('.nav__link.is-active')||{}).textContent + '/' + Math.round(document.documentElement.scrollHeight)`)); }
  const active0 = await ev(`(document.querySelector('.nav__link.is-active')||{}).textContent`);
  await send('Performance.enable', {});
  await ev(`window.scrollTo({top:2500,behavior:'instant'})`); await sleep(1500);
  await ev(`window.scrollTo({top:0,behavior:'instant'})`); await sleep(1500);
  const activeBack = await ev(`(document.querySelector('.nav__link.is-active')||{}).textContent`);
  const idx = events.map((e, i) => [e, i]).filter(([e]) => e.method === 'Profiler.start') // noop
  fs.writeFileSync(path.join(ROOT, '.qa', 'origin.log'), `initial=${active0} afterBackToTop=${activeBack}\n` + samples.join('\n') + '\n' + `rafProbe=${await ev('typeof requestAnimationFrame')} scrollY=${await ev('scrollY')}\n`);
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(path.join(ROOT, '.qa', 'origin.log'), 'ERR ' + e.stack); process.exit(1); });
