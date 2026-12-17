/* Probe: can we talk CDP over WebSocket from Node? (uses project's ws package) */
const { spawn } = require('child_process');
const Ws = require('ws');

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=old', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9336', '--user-data-dir=/tmp/cdp-probe3', '--no-first-run', 'about:blank'],
    { stdio: 'ignore' });
  let url;
  for (let i = 0; i < 20 && !url; i++) {
    await sleep(400);
    try {
      const l = await (await fetch('http://127.0.0.1:9336/json/list')).json();
      url = l.find(t => t.type === 'page').webSocketDebuggerUrl;
    } catch (e) { /* wait */ }
  }
  console.log('ws url found:', Boolean(url));
  const ws = new Ws(url);
  ws.on('open', () => {
    console.log('OPEN ok');
    ws.send(JSON.stringify({ id: 1, method: 'Browser.getVersion' }));
    ws.send(JSON.stringify({ id: 2, method: 'Page.enable' }));
    ws.send(JSON.stringify({ id: 3, method: 'Runtime.enable' }));
  });
  let n = 0;
  ws.on('message', m => {
    n += 1;
    const j = JSON.parse(m);
    console.log('MSG', n, j.id, j.method || '', j.result ? 'result' : '', j.error ? 'error' : '');
    if (n >= 3) { console.log('ALL RECEIVED'); c.kill(); process.exit(0); }
  });
  ws.on('error', e => {
    console.log('ERR', e.message);
    c.kill();
    process.exit(1);
  });
  setTimeout(() => {
    console.log('timeout');
    c.kill();
    process.exit(2);
  }, 8000);
})();
