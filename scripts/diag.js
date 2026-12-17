/* Diagnostic: layout state at several scroll positions, desktop + mobile. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Ws = require(require.resolve('ws', { paths: [ROOT] }));
const OUT = path.join(ROOT, '.qa');
const LOG = path.join(OUT, 'diag.log');
const tr = t => fs.appendFileSync(LOG, t + '\n');
fs.writeFileSync(LOG, '');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=old', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=9338`,
    '--user-data-dir=/tmp/cdp-diag', 'about:blank'], { stdio: 'ignore' });
  let url;
  for (let i = 0; i < 25 && !url; i++) {
    await sleep(300);
    try { url = (await (await fetch('http://127.0.0.1:9338/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl; } catch (e) {}
  }
  const ws = new Ws(url);
  await new Promise(r => ws.on('open', r));
  let id = 0; const pend = new Map();
  ws.on('message', d => { const m = JSON.parse(d); if (m.id && pend.has(Number(m.id))) { pend.get(Number(m.id))(m); pend.delete(Number(m.id)); } });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable');

  for (const d of [{ n: 'desktop', w: 1440, h: 900 }, { n: 'mobile', w: 390, h: 844 }]) {
    await send('Emulation.setDeviceMetricsOverride', { width: d.w, height: d.h, deviceScaleFactor: 1, mobile: d.n === 'mobile' });
    await send('Page.navigate', { url: 'http://localhost:4123/' });
    await sleep(4500);
    await ev('document.documentElement.style.scrollBehavior="auto"');
    const info = await ev(`(() => {
      const r = s => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return {top: Math.round(b.top + scrollY), h: Math.round(b.height), opacity: getComputedStyle(el).opacity}; };
      return {
        body: getComputedStyle(document.body).fontFamily.slice(0, 40),
        hero: r('#home'), cta: r('.hero__cta'), stats: r('.hero__stats'),
        about: r('#about'), resume: r('#resume'), contact: r('#contact'),
        aboutFacts: r('.about__facts'), resumeRail: r('.resume__rail'),
        sections: [...document.querySelectorAll('.resume-block')].map(s => s.id + ':' + Math.round(s.getBoundingClientRect().top + scrollY)),
        heroCopy: r('.hero__copy'),
      };
    })()`);
    tr(`\n== ${d.n} ==\n${JSON.stringify(info, null, 1)}`);
    tr('hero parts: ' + JSON.stringify(await ev(`(() => {
      const q = s => document.querySelector(s);
      const m = el => el ? { t: Math.round(el.getBoundingClientRect().top + scrollY), h: Math.round(el.getBoundingClientRect().height) } : null;
      return { stage: m(q('.hero__stage')), portraitWrap: m(q('.hero__portrait-wrap')),
               title: m(q('.hero__title')), role: m(q('.hero__role')), lead: m(q('.hero__lead')),
               status: m(q('.hero__status')), ctaColor: getComputedStyle(q('.hero__cta')).color };
    })()`)));
    tr('rail: ' + JSON.stringify(await ev(`[...document.querySelectorAll('.rail__link')].map(a => a.textContent + ' | ' + a.innerText)`)));
    for (const target of ['#home', '#about', '#resume', '#contact']) {
      const y = await ev(`(() => { const e = document.querySelector('${target}'); return e ? e.getBoundingClientRect().top + scrollY - 20 : 0; })()`);
      await ev(`window.scrollTo({top: ${Math.round(y)}, behavior: 'instant'}); 'ok'`);
      await sleep(1200);
      tr(`${target} want=${Math.round(y)} got=${await ev('Math.round(scrollY)')}`);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(OUT, `${d.n}-${target.slice(1)}.png`), Buffer.from(shot.result.data, 'base64'));
      tr(`shot ${d.n}-${target.slice(1)} @ ${Math.round(y)} activeNav=${await ev(`(document.querySelector('.nav__link.is-active')||{}).textContent`)}`);
    }
  }
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { tr('ERR ' + e.stack); process.exit(1); });
