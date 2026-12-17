const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const OUT = path.join(ROOT, '.qa'); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old --disable-software-rasterizer --disable-lcd-text', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9339', '--user-data-dir=/tmp/cdp-shot', 'about:blank'], { stdio: 'ignore' });
  let url;
  for (let i = 0; i < 25 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9339/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map();
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); } });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable');
  const [w, h] = (process.env.SIZE || '1440x900').split('x').map(Number);
  const theme = process.env.THEME;
  if (theme) {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('psd-theme','${theme}')}catch(e){}` });
  }
  const scheme = process.env.SCHEME || 'dark';
  const steps = (process.env.STEPS || '0').split(',');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(4500);
  if (scheme === 'light') await ev("try{localStorage.setItem('psd-theme','light')}catch(e){}; document.documentElement.dataset.theme='light'; 'ok'");
  await sleep(900);
  await ev('document.documentElement.style.scrollBehavior="auto"');
  for (const st of steps) {
    const y = st.startsWith('#') ? await ev(`(() => { const e = document.querySelector('${st}'); return e ? Math.round(e.getBoundingClientRect().top + scrollY) - 10 : 0; })()`) : Number(st);
    await ev(`window.scrollTo({top:${y},behavior:'instant'})`); await sleep(1300);
    if (st === steps[0] && process.env.OPEN_PALETTE) { await ev("document.querySelector('.nav__palette')?.click()"); await sleep(600); }
    const name = `${process.env.NAME || 'shot'}-${y}${process.env.OPEN_PALETTE ? '-palette' : ''}.png`;
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(r.result.data, 'base64'));
    fs.appendFileSync(path.join(OUT, 'shots.log'), name + '\n');
  }
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.appendFileSync(path.join(OUT, 'shots.log'), 'ERR ' + e.stack + '\n'); process.exit(1); });
