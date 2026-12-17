const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = [];
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=9344`, `--user-data-dir=/tmp/cdp-spy-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
  let url; for (let i = 0; i < 40 && !url; i++) { await sleep(300); try { url = (await (await fetch('http://127.0.0.1:9344/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {} }
  const ws = new Ws(url); await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map();
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); } });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  // Wrap IntersectionObserver before the app boots, so we can count callbacks.
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__io = { created: 0, cbs: 0, hit: [] };
    const RealIO = window.IntersectionObserver;
    window.IntersectionObserver = function (cb, opts) {
      window.__io.created++; window.__io.opts = JSON.stringify(opts);
      const wrapped = (entries, obs) => {
        window.__io.cbs++;
        entries.forEach(e => { if (e.isIntersecting) window.__io.hit.push((e.target.id || e.target.nodeName + '.' + (e.target.className || '')) + '@' + Math.round(e.intersectionRatio * 100)); });
        return cb(entries, obs);
      };
      const inst = new RealIO(wrapped, opts);
      const realObserve = inst.observe.bind(inst), realDisc = inst.disconnect.bind(inst);
      inst.observe = t => { realObserve(t); return undefined; };
      inst.disconnect = () => { window.__io.disconnected = (window.__io.disconnected || 0) + 1; return realDisc(); };
      return inst;
    };
  ` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:4123/' }); await sleep(4500);
  for (const y of [0, 1200, 2500, 6700]) {
    await ev(`window.scrollTo({top:${y},behavior:'instant'})`); await sleep(1000);
    out.push(`${y} cbs=${await ev('window.__io.cbs')} hit=${await ev('JSON.stringify(window.__io.hit)')} active=${await ev(`(document.querySelector('.nav__link.is-active')||{}).textContent`)}`);
  }
  fs.writeFileSync(path.join(ROOT, '.qa', 'spy.log'), out.join('\n'));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(path.join(ROOT, '.qa', 'spy.log'), 'ERR ' + e.stack); process.exit(1); });
