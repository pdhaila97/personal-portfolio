const { spawn } = require('child_process');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=new', '--remote-debugging-port=9335', '--user-data-dir=/tmp/cdp-probe2', '--no-first-run', 'about:blank'],
    { stdio: ['ignore', 'pipe', 'pipe'] });
  let err = '';
  c.stderr.on('data', d => (err += d));
  for (let i = 0; i < 20; i++) {
    await sleep(500);
    try {
      const r = await fetch('http://127.0.0.1:9335/json/list');
      const t = await r.text();
      console.log('list:', t.slice(0, 400));
      c.kill();
      process.exit(0);
    } catch (e) { /* keep waiting */ }
  }
  console.log('never responded. stderr:', err.slice(0, 800));
  c.kill();
  process.exit(1);
})();
