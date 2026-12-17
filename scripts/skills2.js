const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = [];
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9372', `--user-data-dir=/tmp/cdp-sk2-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 40 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9372/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map();
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); } });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(4000);
  await ev(`document.getElementById('skills').scrollIntoView({block:'center'})`); await sleep(2500);
  out.push('rect=' + await ev(`JSON.stringify(document.getElementById('skills').getBoundingClientRect())`));
  out.push('cardsVisible=' + await ev(`[...document.querySelectorAll('.skill-card')].slice(0,4).map(c=>getComputedStyle(c).opacity+'/'+Math.round(c.getBoundingClientRect().width)).join(' ')`));
  out.push('gridStyle=' + await ev(`getComputedStyle(document.querySelector('.skills__grid')).gridTemplateColumns + ' | ' + getComputedStyle(document.querySelector('.skills__grid')).display`));
  out.push('revealCls=' + await ev(`[...document.querySelectorAll('.skill-card')].map(c=>c.className).slice(0,3).join(' || ')`));
  out.push('blockRect=' + await ev(`JSON.stringify(document.querySelector('#skills.resume-block').getBoundingClientRect())`));
  fs.writeFileSync(path.join(ROOT, '.qa', 'skills2.log'), out.join('\n'));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(path.join(ROOT, '.qa', 'skills2.log'), 'ERR ' + e.stack); process.exit(1); });
